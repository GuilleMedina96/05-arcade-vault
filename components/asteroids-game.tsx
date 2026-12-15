"use client";

import { useEffect, useRef, useState } from "react";

import { GameConsole, isTouchDevice } from "@/components/game-console";
import { ScoreSubmit } from "@/components/score-submit";
import { useSkin } from "@/components/skin-selector";
import type { TouchLayout } from "@/components/touch-controls";
import { HEIGHT, WIDTH, startAsteroids } from "@/lib/games/asteroids/engine";
import { START_CODE } from "@/lib/games/virtual-input";

type FinishedGame = { id: number; score: number };

const TOUCH_LAYOUT: TouchLayout = {
  arrows: {
    up: "ArrowUp",
    down: "ArrowDown", // frenar
    left: "ArrowLeft",
    right: "ArrowRight",
  },
  diagonals: true, // girar y propulsar a la vez
  buttons: [{ label: "A", code: "Space", name: "Disparar" }],
};

export function AsteroidsGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gamesPlayed = useRef(0);
  const [finished, setFinished] = useState<FinishedGame | null>(null);

  // La skin vive en una ref: el motor la lee cada fotograma sin reiniciar la partida
  const skin = useSkin();
  const skinRef = useRef(skin);
  useEffect(() => {
    skinRef.current = skin;
  }, [skin]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return startAsteroids(canvas, {
      getSkin: () => skinRef.current,
      touch: isTouchDevice(),
      onGameOver: (score) => {
        gamesPlayed.current += 1;
        setFinished({ id: gamesPlayed.current, score });
      },
    });
  }, []);

  // El motor reinicia con Espacio o START tras GAME OVER: al hacerlo se oculta el formulario.
  // Las pulsaciones dentro del campo del alias no cuentan (el motor las ignora igual).
  const hasForm = finished !== null;
  useEffect(() => {
    if (!hasForm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.code !== "Space" && e.code !== START_CODE) || e.repeat) return;
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement
      )
        return;
      setFinished(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasForm]);

  return (
    <GameConsole
      layout={TOUCH_LAYOUT}
      panel={
        finished ? (
          <ScoreSubmit
            key={finished.id}
            gameSlug="asteroids"
            score={finished.score}
            onSkip={() => setFinished(null)}
          />
        ) : null
      }
    >
      <div className="crt">
        <div className="crt-screen">
          <canvas
            ref={canvasRef}
            className="asteroids-canvas"
            width={WIDTH}
            height={HEIGHT}
            aria-label="Juego Asteroids"
          />
        </div>
        <div className="crt-bottom">
          <span className="led">ROCAS</span>
          <span>1 JUGADOR</span>
        </div>
      </div>
    </GameConsole>
  );
}
