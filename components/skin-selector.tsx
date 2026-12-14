"use client";

import { useId, useSyncExternalStore } from "react";

import {
  DEFAULT_SKIN,
  SKINS,
  readSkin,
  subscribeSkin,
  writeSkin,
  type SkinId,
} from "@/lib/games/skins";

/** Skin activa. En servidor/hidratación es `classic`; luego pasa a la guardada. */
export function useSkin(): SkinId {
  return useSyncExternalStore(subscribeSkin, readSkin, () => DEFAULT_SKIN);
}

export function SkinSelector() {
  const skin = useSkin();
  const labelId = useId();

  // Flechas mueven y seleccionan (patrón radiogroup). `createInput()` ignora
  // las teclas con el foco dentro de un radiogroup, así que no mueven la nave.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const step = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
    const i = SKINS.findIndex((s) => s.id === skin);
    const next = SKINS[(i + step + SKINS.length) % SKINS.length];
    writeSkin(next.id);
    e.currentTarget
      .querySelector<HTMLButtonElement>(`[data-skin="${next.id}"]`)
      ?.focus();
  };

  return (
    <div className="skin-selector">
      <span className="skin-selector-label" id={labelId}>
        Skin
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="skin-options"
        onKeyDown={onKeyDown}
      >
        {SKINS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={skin === s.id}
            tabIndex={skin === s.id ? 0 : -1}
            data-skin={s.id}
            title={s.description}
            className="skin-option"
            onClick={() => writeSkin(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
