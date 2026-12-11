// Infraestructura común de skins. Sin dependencias de React: la usan los motores
// y el selector. Cada juego define su propio `Record<SkinId, <Game>Skin>`.

export type SkinId = "classic" | "neon" | "retro";

export const DEFAULT_SKIN: SkinId = "classic";
export const SKIN_STORAGE_KEY = "av-skin";
/** Evento propio para sincronizar selector y juego en la misma pestaña. */
export const SKIN_EVENT = "av-skin-change";

export const SKINS: { id: SkinId; label: string; description: string }[] = [
  { id: "classic", label: "Clásico", description: "El aspecto original" },
  { id: "neon", label: "Neón", description: "Fondo oscuro y brillo saturado" },
  { id: "retro", label: "Retro", description: "Fósforo CRT, formas planas" },
];

export function isSkinId(value: unknown): value is SkinId {
  return SKINS.some((s) => s.id === value);
}

/** Lee la preferencia guardada. En servidor o ante error devuelve `classic`. */
export function readSkin(): SkinId {
  if (typeof window === "undefined") return DEFAULT_SKIN;
  try {
    const v = window.localStorage.getItem(SKIN_STORAGE_KEY);
    return isSkinId(v) ? v : DEFAULT_SKIN;
  } catch {
    return DEFAULT_SKIN;
  }
}

/** Guarda la preferencia y avisa a los suscriptores. */
export function writeSkin(id: SkinId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SKIN_STORAGE_KEY, id);
  } catch {
    // localStorage no disponible: la skin solo vale para esta sesión
  }
  window.dispatchEvent(new Event(SKIN_EVENT));
}

export function subscribeSkin(callback: () => void): () => void {
  window.addEventListener(SKIN_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SKIN_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** Activa (blur > 0) o desactiva el glow del contexto. Usar dentro de save/restore. */
export function setGlow(
  ctx: CanvasRenderingContext2D,
  color: string,
  blur: number,
): void {
  if (blur <= 0) return;
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}
