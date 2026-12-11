import type { SkinId } from "../skins";

export interface AsteroidsSkin {
  background: string;
  ship: string;
  asteroid: string;
  bullet: string;
  /** Componentes "r,g,b" de las partículas (el alfa lo pone el motor). */
  particleRgb: string;
  powerUp: string;
  flame: string;
  hud: string;
  hudAccent: string;
  overlay: string;
  overlaySub: string;
  /** Radio de shadowBlur; 0 = sin glow. */
  glow: number;
  /** Multiplicador del grosor de trazo (1 = original). */
  lineScale: number;
  /** true = las balas se dibujan cuadradas en vez de circulares. */
  squareBullets: boolean;
}

export const ASTEROIDS_SKINS: Record<SkinId, AsteroidsSkin> = {
  // Valores idénticos a los que había hardcodeados
  classic: {
    background: "#000",
    ship: "#fff",
    asteroid: "#fff",
    bullet: "#fff",
    particleRgb: "255,255,255",
    powerUp: "#0ff",
    flame: "rgba(255, 130, 0, 0.85)",
    hud: "#fff",
    hudAccent: "#0ff",
    overlay: "#fff",
    overlaySub: "rgba(255,255,255,0.65)",
    glow: 0,
    lineScale: 1,
    squareBullets: false,
  },
  neon: {
    background: "#05020f",
    ship: "#00f5ff",
    asteroid: "#ff2bd6",
    bullet: "#b6ff00",
    particleRgb: "182,255,0",
    powerUp: "#b6ff00",
    flame: "rgba(255, 43, 214, 0.9)",
    hud: "#00f5ff",
    hudAccent: "#b6ff00",
    overlay: "#ff2bd6",
    overlaySub: "rgba(0,245,255,0.8)",
    glow: 12,
    lineScale: 1.3,
    squareBullets: false,
  },
  // Verde fósforo monocromo, sin glow, trazo grueso
  retro: {
    background: "#041a07",
    ship: "#33ff66",
    asteroid: "#22cc4a",
    bullet: "#aaffbb",
    particleRgb: "51,255,102",
    powerUp: "#aaffbb",
    flame: "#aaffbb",
    hud: "#33ff66",
    hudAccent: "#aaffbb",
    overlay: "#33ff66",
    overlaySub: "#22cc4a",
    glow: 0,
    lineScale: 2,
    squareBullets: true,
  },
};
