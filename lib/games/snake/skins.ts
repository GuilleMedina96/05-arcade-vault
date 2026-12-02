import type { SkinId } from "../skins";

export interface SnakeSkin {
  background: string;
  grid: string;
  head: string;
  /** Colores alternos del cuerpo (segmentos pares / impares). */
  bodyEven: string;
  bodyOdd: string;
  /** Radio de esquina de la cabeza y del cuerpo (0 = cuadrados). */
  headRadius: number;
  bodyRadius: number;
  eyeWhite: string;
  eyePupil: string;
  /** Cuadrados en vez de círculos para los ojos. */
  squareEyes: boolean;
  /**
   * Fruta: "sprites" usa fruits.png tal cual; "pixel" dibuja una manzana
   * plana con `fruitColor` (sin sprites).
   */
  fruitStyle: "sprites" | "pixel";
  fruitColor: string;
  /** Color del brillo de la fruta; solo se usa si `glow` > 0. */
  fruitGlow: string;
  hud: string;
  overlayVeil: string;
  readyVeil: string;
  overlayTitle: string;
  overlaySub: string;
  /** Radio de shadowBlur; 0 = sin glow. */
  glow: number;
}

export const SNAKE_SKINS: Record<SkinId, SnakeSkin> = {
  // Valores idénticos a los que había hardcodeados
  classic: {
    background: "#07080f",
    grid: "rgba(0, 245, 255, 0.06)",
    head: "#6dffb8",
    bodyEven: "#00d974",
    bodyOdd: "#00ff88",
    headRadius: 10,
    bodyRadius: 6,
    eyeWhite: "#fff",
    eyePupil: "#0a0a0f",
    squareEyes: false,
    fruitStyle: "sprites",
    fruitColor: "#fff",
    fruitGlow: "#fff",
    hud: "#fff",
    overlayVeil: "rgba(0, 0, 0, 0.65)",
    readyVeil: "rgba(0, 0, 0, 0.35)",
    overlayTitle: "#fff",
    overlaySub: "rgba(255,255,255,0.7)",
    glow: 0,
  },
  // Serpiente cian/lima con glow; las frutas conservan su sprite con halo magenta
  neon: {
    background: "#05020f",
    grid: "rgba(0, 245, 255, 0.08)",
    head: "#b6ff00",
    bodyEven: "#00f5ff",
    bodyOdd: "#00c8d6",
    headRadius: 10,
    bodyRadius: 6,
    eyeWhite: "#fff",
    eyePupil: "#05020f",
    squareEyes: false,
    fruitStyle: "sprites",
    fruitColor: "#ff2bd6",
    fruitGlow: "#ff2bd6",
    hud: "#00f5ff",
    overlayVeil: "rgba(5, 2, 15, 0.78)",
    readyVeil: "rgba(5, 2, 15, 0.45)",
    overlayTitle: "#ff2bd6",
    overlaySub: "rgba(0,245,255,0.85)",
    glow: 12,
  },
  // Verde fósforo: bloques cuadrados, fruta plana, sin glow
  retro: {
    background: "#041a07",
    grid: "rgba(51, 255, 102, 0.07)",
    head: "#aaffbb",
    bodyEven: "#33ff66",
    bodyOdd: "#22cc4a",
    headRadius: 0,
    bodyRadius: 0,
    eyeWhite: "#041a07",
    eyePupil: "#041a07",
    squareEyes: true,
    fruitStyle: "pixel",
    fruitColor: "#aaffbb",
    fruitGlow: "#aaffbb",
    hud: "#33ff66",
    overlayVeil: "rgba(4, 26, 7, 0.85)",
    readyVeil: "rgba(4, 26, 7, 0.5)",
    overlayTitle: "#33ff66",
    overlaySub: "#22cc4a",
    glow: 0,
  },
};
