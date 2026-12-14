// Entrada de los mandos táctiles: emite `KeyboardEvent` sintéticos en `window`,
// de modo que `createInput` los lee igual que un teclado real.

/** Código de START; ningún teclado físico lo genera. */
export const START_CODE = "VirtualStart";

/** Evento que pide pausar (no alterna, a diferencia de la tecla P). */
export const PAUSE_EVENT = "av:pause";

/** Códigos que los mandos mantienen pulsados ahora mismo. */
const held = new Set<string>();

/** Emite `keydown`; si el código ya está pulsado no hace nada. */
export function pressKey(code: string): void {
  if (held.has(code)) return;
  held.add(code);
  window.dispatchEvent(new KeyboardEvent("keydown", { code }));
}

/** Emite `keyup` solo si el código estaba pulsado desde los mandos. */
export function releaseKey(code: string): void {
  if (!held.delete(code)) return;
  window.dispatchEvent(new KeyboardEvent("keyup", { code }));
}

/** Suelta todo lo que siga pulsado. */
export function releaseAll(): void {
  for (const code of [...held]) releaseKey(code);
}

/** Pide a los motores que pausen la partida. */
export function requestPause(): void {
  window.dispatchEvent(new Event(PAUSE_EVENT));
}
