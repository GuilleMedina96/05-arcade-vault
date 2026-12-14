import { PAUSE_EVENT } from "./virtual-input";

export interface Input {
  /** Teclas mantenidas, por `KeyboardEvent.code`. */
  keys: Record<string, boolean>;
  /** Devuelve true una sola vez por pulsación (consume el evento). */
  pressed: (code: string) => boolean;
  /** true una sola vez tras recibir PAUSE_EVENT; el motor pausa (no alterna). */
  pauseRequested: () => boolean;
  /** Retira los listeners registrados. */
  destroy: () => void;
}

const GAME_KEYS = new Set([
  "Space",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

export function createInput(): Input {
  const keys: Record<string, boolean> = {};
  const justPressed: Record<string, boolean> = {};
  let pausePending = false;

  const onKeyDown = (e: KeyboardEvent) => {
    // Escribir en un campo de texto (p. ej. el alias) no debe controlar el juego
    const target = e.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement
    )
      return;
    // Tampoco los controles de grupos de radio (selector de skin)
    if (target instanceof Element && target.closest('[role="radiogroup"]'))
      return;
    // Evita que Espacio y las flechas desplacen la página
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!keys[e.code]) justPressed[e.code] = true;
    keys[e.code] = true;
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.code] = false;
  };
  // Al perder el foco no llegará el keyup: se vacían las teclas pulsadas
  const onBlur = () => {
    for (const code of Object.keys(keys)) keys[code] = false;
    for (const code of Object.keys(justPressed)) justPressed[code] = false;
  };

  const onPause = () => {
    pausePending = true;
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener(PAUSE_EVENT, onPause);

  return {
    keys,
    pressed(code) {
      const val = !!justPressed[code];
      justPressed[code] = false;
      return val;
    },
    pauseRequested() {
      const val = pausePending;
      pausePending = false;
      return val;
    },
    destroy() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener(PAUSE_EVENT, onPause);
    },
  };
}
