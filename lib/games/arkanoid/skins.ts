import type { SkinId } from "../skins";
import { TOUGH_DAMAGE_SHADE } from "./constants";
import type { BlockColor } from "./levels";

export interface ArkanoidSkin {
  /** true = dibuja con el spritesheet original; false = formas vectoriales con la paleta. */
  useSprites: boolean;
  background: string;
  /** Colores de bloque (solo si `useSprites` es false). */
  blockColors: Record<BlockColor, string>;
  paddle: string;
  ball: string;
  ballShape: "circle" | "square";
  /** Radio de esquina de bloques y pala (0 = esquinas rectas). */
  cornerRadius: number;
  /** Sombreado de un bloque resistente ya golpeado. */
  damageShade: string;
  hud: string;
  overlayVeil: string;
  overlayTitle: string;
  overlaySub: string;
  /** Radio de shadowBlur; 0 = sin glow. */
  glow: number;
}

export const ARKANOID_SKINS: Record<SkinId, ArkanoidSkin> = {
  // Aspecto original: sprites del spritesheet y los mismos colores de texto
  classic: {
    useSprites: true,
    background: "#000",
    blockColors: {
      red: "#e53935",
      yellow: "#fdd835",
      cyan: "#26c6da",
      magenta: "#ab47bc",
      hotpink: "#ec407a",
      green: "#43a047",
      gray: "#9e9e9e",
    },
    paddle: "#fff",
    ball: "#fff",
    ballShape: "circle",
    cornerRadius: 0,
    damageShade: TOUGH_DAMAGE_SHADE,
    hud: "#fff",
    overlayVeil: "rgba(0, 0, 0, 0.65)",
    overlayTitle: "#fff",
    overlaySub: "rgba(255,255,255,0.7)",
    glow: 0,
  },
  neon: {
    useSprites: false,
    background: "#05020f",
    blockColors: {
      red: "#ff2b6b",
      yellow: "#b6ff00",
      cyan: "#00f5ff",
      magenta: "#ff2bd6",
      hotpink: "#ff6ec7",
      green: "#39ff88",
      gray: "#9aa4ff",
    },
    paddle: "#00f5ff",
    ball: "#b6ff00",
    ballShape: "circle",
    cornerRadius: 4,
    damageShade: "rgba(5, 2, 15, 0.55)",
    hud: "#00f5ff",
    overlayVeil: "rgba(5, 2, 15, 0.78)",
    overlayTitle: "#ff2bd6",
    overlaySub: "rgba(0,245,255,0.85)",
    glow: 12,
  },
  // Verde fósforo: 4 tonos, bloques planos y bola cuadrada
  retro: {
    useSprites: false,
    background: "#041a07",
    blockColors: {
      red: "#33ff66",
      yellow: "#aaffbb",
      cyan: "#22cc4a",
      magenta: "#33ff66",
      hotpink: "#aaffbb",
      green: "#22cc4a",
      gray: "#1a8c35",
    },
    paddle: "#aaffbb",
    ball: "#aaffbb",
    ballShape: "square",
    cornerRadius: 0,
    damageShade: "rgba(4, 26, 7, 0.55)",
    hud: "#33ff66",
    overlayVeil: "rgba(4, 26, 7, 0.85)",
    overlayTitle: "#33ff66",
    overlaySub: "#22cc4a",
    glow: 0,
  },
};
