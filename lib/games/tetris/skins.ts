import type { SkinId } from "../skins";
import { COLORS, GRID_LINE } from "./constants";

export interface TetrisSkin {
  background: string;
  /** Índice 0 = vacío (null). 1..7 = I, O, T, S, Z, J, L. */
  colors: (string | null)[];
  gridLine: string;
  /** Franja de brillo superior de cada bloque; null = bloque plano. */
  blockHighlight: string | null;
  /** Opacidad de la pieza fantasma. */
  ghostAlpha: number;
  separator: string;
  label: string;
  value: string;
  overlayVeil: string;
  overlayTitle: string;
  overlaySub: string;
  /** Radio de shadowBlur; 0 = sin glow. */
  glow: number;
}

export const TETRIS_SKINS: Record<SkinId, TetrisSkin> = {
  // Valores idénticos a los que había hardcodeados
  classic: {
    background: "#000",
    colors: COLORS,
    gridLine: GRID_LINE,
    blockHighlight: "rgba(255,255,255,0.12)",
    ghostAlpha: 0.2,
    separator: "rgba(255,255,255,0.25)",
    label: "rgba(255,255,255,0.55)",
    value: "#fff",
    overlayVeil: "rgba(0,0,0,0.7)",
    overlayTitle: "#fff",
    overlaySub: "rgba(255,255,255,0.7)",
    glow: 0,
  },
  neon: {
    background: "#05020f",
    colors: [
      null,
      "#00f5ff", // I cian
      "#b6ff00", // O lima
      "#ff2bd6", // T magenta
      "#39ff88", // S verde eléctrico
      "#ff3b6b", // Z rosa fuerte
      "#4d7cff", // J azul eléctrico
      "#ffb000", // L ámbar
    ],
    gridLine: "rgba(0,245,255,0.10)",
    blockHighlight: null,
    ghostAlpha: 0.3,
    separator: "rgba(255,43,214,0.6)",
    label: "rgba(0,245,255,0.75)",
    value: "#b6ff00",
    overlayVeil: "rgba(5,2,15,0.78)",
    overlayTitle: "#ff2bd6",
    overlaySub: "rgba(0,245,255,0.85)",
    glow: 12,
  },
  // Verde fósforo tipo Game Boy: 4 tonos, bloques planos, sin glow
  retro: {
    background: "#0f380f",
    colors: [
      null,
      "#9bbc0f", // I
      "#8bac0f", // O
      "#306230", // T
      "#8bac0f", // S
      "#306230", // Z
      "#9bbc0f", // J
      "#8bac0f", // L
    ],
    gridLine: "rgba(155,188,15,0.12)",
    blockHighlight: null,
    ghostAlpha: 0.35,
    separator: "#306230",
    label: "#8bac0f",
    value: "#9bbc0f",
    overlayVeil: "rgba(15,56,15,0.85)",
    overlayTitle: "#9bbc0f",
    overlaySub: "#8bac0f",
    glow: 0,
  },
};
