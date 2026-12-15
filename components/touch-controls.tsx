"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  START_CODE,
  pressKey,
  releaseAll,
  releaseKey,
} from "@/lib/games/virtual-input";

export type Direction = "up" | "down" | "left" | "right";

export type TouchLayout = {
  arrows: Partial<Record<Direction, string>>; // dirección → KeyboardEvent.code
  diagonals?: boolean; // solo Asteroids
  buttons: { label: "A" | "B"; code: string; name: string }[];
};

const DIRECTIONS: Direction[] = ["up", "down", "left", "right"];
/** Triángulo de cada flecha, en una caja de 24×24. */
const ARROW_PATHS: Record<Direction, string> = {
  up: "M12 4 L20 16 L4 16 Z",
  down: "M4 8 L20 8 L12 20 Z",
  left: "M16 4 L16 20 L4 12 Z",
  right: "M8 4 L20 12 L8 20 Z",
};
/** Orden en pantalla, como en el modelo: B a la izquierda y A a la derecha. */
const BUTTONS = ["B", "A"] as const;
/** Las casillas de la cruz 3×3 empiezan a un tercio del radio desde el centro. */
const CELL_EDGE = 1 / 3;
/** Zona muerta en el centro de la cruz, en fracción del radio. */
const DEAD_ZONE = 0.2;
/** tan(22,5°): con diagonales, la cruz se reparte en 8 sectores iguales. */
const DIAGONAL_RATIO = 0.414;
/** Ventaja que necesita el otro eje para robar la dirección (evita temblores). */
const AXIS_HYSTERESIS = 1.2;

/** Flechas activas según dónde está el pulgar respecto al centro (en radios). */
function readArrows(
  dx: number,
  dy: number,
  layout: TouchLayout,
  previous: Direction[],
): Direction[] {
  const { arrows, diagonals } = layout;
  // La casilla de una flecha atenuada no responde
  const cell: Direction | null =
    Math.abs(dx) < CELL_EDGE && Math.abs(dy) > CELL_EDGE
      ? dy < 0
        ? "up"
        : "down"
      : Math.abs(dy) < CELL_EDGE && Math.abs(dx) > CELL_EDGE
        ? dx < 0
          ? "left"
          : "right"
        : null;
  if (cell && !arrows[cell]) return [];
  // Sin eje vertical (Arkanoid) solo cuenta a qué lado está el pulgar
  if (!arrows.up && !arrows.down) dy = 0;
  if (Math.hypot(dx, dy) < DEAD_ZONE) return [];

  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  let horizontal: boolean;
  let vertical: boolean;
  if (diagonals) {
    horizontal = ax > ay * DIAGONAL_RATIO;
    vertical = ay > ax * DIAGONAL_RATIO;
  } else {
    if (previous.length === 0) horizontal = ax >= ay;
    else if (previous[0] === "left" || previous[0] === "right")
      horizontal = ax * AXIS_HYSTERESIS >= ay;
    else horizontal = ax > ay * AXIS_HYSTERESIS;
    vertical = !horizontal;
  }

  const next: Direction[] = [];
  if (horizontal) next.push(dx < 0 ? "left" : "right");
  if (vertical) next.push(dy < 0 ? "up" : "down");
  return next.filter((d) => arrows[d]);
}

/**
 * Flechas y botones en pantalla. Emiten teclas sintéticas, así que los motores
 * no distinguen entre mando y teclado.
 */
export function TouchControls({ layout }: { layout: TouchLayout }) {
  const [dirs, setDirs] = useState<Direction[]>([]);
  const [down, setDown] = useState<string[]>([]);
  const dirsRef = useRef<Direction[]>([]);
  const arrowsPointer = useRef<number | null>(null);
  /** Dedo → botón que mantiene (multitáctil: A se pulsa sin soltar las flechas). */
  const buttonPointers = useRef(
    new Map<number, { id: string; code: string }>(),
  );

  const resetAll = useCallback(() => {
    releaseAll();
    arrowsPointer.current = null;
    buttonPointers.current.clear();
    dirsRef.current = [];
    setDirs([]);
    setDown([]);
  }, []);

  // Sin foco no llegará el pointerup; al desmontar no puede quedar nada pulsado
  useEffect(() => {
    window.addEventListener("blur", resetAll);
    return () => {
      window.removeEventListener("blur", resetAll);
      releaseAll();
    };
  }, [resetAll]);

  // ── Flechas ───────────────────────────────────────────────────────────────
  // La cruz entera es una sola superficie: se puede deslizar de una flecha a otra
  function setArrows(next: Direction[]) {
    const previous = dirsRef.current;
    if (next.join() === previous.join()) return;
    for (const d of previous)
      if (!next.includes(d)) releaseKey(layout.arrows[d]!);
    for (const d of next)
      if (!previous.includes(d)) pressKey(layout.arrows[d]!);
    dirsRef.current = next;
    setDirs(next);
  }

  function moveArrows(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== arrowsPointer.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const radius = box.width / 2;
    const dx = (e.clientX - box.left - radius) / radius;
    const dy = (e.clientY - box.top - box.height / 2) / radius;
    setArrows(readArrows(dx, dy, layout, dirsRef.current));
  }

  function grabArrows(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    if (arrowsPointer.current !== null) return;
    arrowsPointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    moveArrows(e);
  }

  function dropArrows(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== arrowsPointer.current) return;
    arrowsPointer.current = null;
    setArrows([]);
  }

  // ── Botones ───────────────────────────────────────────────────────────────
  function releaseButton(e: React.PointerEvent) {
    const button = buttonPointers.current.get(e.pointerId);
    if (!button) return;
    buttonPointers.current.delete(e.pointerId);
    // Con dos dedos en el mismo botón, solo suelta el último
    for (const other of buttonPointers.current.values())
      if (other.id === button.id) return;
    releaseKey(button.code);
    setDown((ids) => ids.filter((id) => id !== button.id));
  }

  function pressButton(e: React.PointerEvent<HTMLButtonElement>) {
    const { id, code } = e.currentTarget.dataset as {
      id: string;
      code: string;
    };
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    buttonPointers.current.set(e.pointerId, { id, code });
    pressKey(code);
    setDown((ids) => (ids.includes(id) ? ids : [...ids, id]));
  }

  const buttonHandlers = {
    type: "button" as const,
    onPointerDown: pressButton,
    onPointerUp: releaseButton,
    onLostPointerCapture: releaseButton,
    onPointerCancel: resetAll,
  };
  const buttonData = (id: string, code: string) => ({
    "data-id": id,
    "data-code": code,
    "data-down": down.includes(id) || undefined,
  });

  return (
    <div className="touch-controls" onContextMenu={(e) => e.preventDefault()}>
      <div
        className="touch-pad"
        role="group"
        aria-label="Flechas"
        onPointerDown={grabArrows}
        onPointerMove={moveArrows}
        onPointerUp={dropArrows}
        onLostPointerCapture={dropArrows}
        onPointerCancel={resetAll}
      >
        {DIRECTIONS.map((d) => (
          <span
            key={d}
            className={`touch-arrow touch-arrow-${d}`}
            data-down={dirs.includes(d) || undefined}
            data-disabled={!layout.arrows[d] || undefined}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24">
              <path d={ARROW_PATHS[d]} fill="currentColor" />
            </svg>
          </span>
        ))}
        <span className="touch-hub" aria-hidden="true">
          <span className="touch-gem" />
        </span>
      </div>

      <div className="touch-actions">
        {BUTTONS.map((label) => {
          const button = layout.buttons.find((b) => b.label === label);
          return (
            <button
              key={label}
              {...buttonHandlers}
              {...(button ? buttonData(label, button.code) : null)}
              className={`touch-button touch-button-${label.toLowerCase()}`}
              aria-label={button?.name ?? `${label}, sin uso`}
              disabled={!button}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="touch-system">
        <button
          {...buttonHandlers}
          {...buttonData("PAUSA", "KeyP")}
          className="touch-pill touch-pill-pause"
        >
          PAUSA
        </button>
        <button
          {...buttonHandlers}
          {...buttonData("START", START_CODE)}
          className="touch-pill touch-pill-start"
        >
          START
        </button>
      </div>
    </div>
  );
}
