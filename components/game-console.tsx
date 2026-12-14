"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { SkinSelector } from "@/components/skin-selector";
import { TouchControls, type TouchLayout } from "@/components/touch-controls";
import { releaseAll, requestPause } from "@/lib/games/virtual-input";

const TOUCH_QUERY = "(pointer: coarse)";

/** Solo en el cliente: para leerlo dentro de efectos (p. ej. al arrancar el motor). */
export function isTouchDevice(): boolean {
  return window.matchMedia(TOUCH_QUERY).matches;
}

function subscribeTouch(onChange: () => void) {
  const query = window.matchMedia(TOUCH_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Suelta los mandos y pausa la partida. No se reanuda sola. */
function pauseGame() {
  releaseAll();
  requestPause();
}

type Props = {
  layout: TouchLayout;
  /** Formulario de puntuación; en modo consola se superpone al juego. */
  panel: React.ReactNode;
  /** El monitor con su canvas. */
  children: React.ReactNode;
};

/**
 * Envuelve monitor, mandos y formulario. En táctil ocupa toda la ventana hasta
 * pulsar SALIR. El paso entre modos es solo CSS: el canvas no se vuelve a montar
 * y la partida sigue. En escritorio los contenedores son `display: contents`.
 */
export function GameConsole({ layout, panel, children }: Props) {
  const touch = useSyncExternalStore(
    subscribeTouch,
    isTouchDevice,
    () => false,
  );
  const [exited, setExited] = useState(false);
  const active = touch && !exited;

  // La página de detrás no debe desplazarse mientras el modo consola la tapa
  useEffect(() => {
    if (!active) return;
    document.documentElement.classList.add("console-open");
    return () => document.documentElement.classList.remove("console-open");
  }, [active]);

  // Pausa automática: ocultar la pestaña o la app, bloquear o girar el móvil
  useEffect(() => {
    if (!touch) return;
    const onVisibility = () => {
      if (document.hidden) pauseGame();
    };
    const orientation = window.matchMedia("(orientation: portrait)");
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", pauseGame);
    orientation.addEventListener("change", pauseGame);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", pauseGame);
      orientation.removeEventListener("change", pauseGame);
    };
  }, [touch]);

  return (
    <>
      {touch && exited ? (
        <button
          type="button"
          className="btn console-play"
          onClick={() => setExited(false)}
        >
          JUGAR
        </button>
      ) : null}

      <div className="console" data-mode={exited ? "page" : "console"}>
        <div className="console-bar">
          <button
            type="button"
            className="console-exit"
            onClick={() => {
              pauseGame();
              setExited(true);
            }}
          >
            SALIR
          </button>
          {/* La cabecera de la página queda tapada: las skins se eligen aquí */}
          {active && !panel ? <SkinSelector /> : null}
        </div>

        <div className="console-screen">{children}</div>

        {active ? <TouchControls layout={layout} /> : null}

        {panel ? <div className="console-panel">{panel}</div> : null}
      </div>
    </>
  );
}
