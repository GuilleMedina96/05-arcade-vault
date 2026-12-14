"use client";

import { useEffect, useRef, useState } from "react";

import { GameConsole, isTouchDevice } from "@/components/game-console";
import { ScoreSubmit } from "@/components/score-submit";
import { useSkin } from "@/components/skin-selector";
import type { TouchLayout } from "@/components/touch-controls";
import { HEIGHT, WIDTH, startArkanoid } from "@/lib/games/arkanoid/engine";
import { START_CODE } from "@/lib/games/virtual-input";

type FinishedGame = { id: number; score: number };

const TOUCH_LAYOUT: TouchLayout = {
  arrows: { left: "ArrowLeft", right: "ArrowRight" },
  buttons: [{ label: "A", code: "Space", name: "Saque" }],
};

export function ArkanoidGame() {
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
    return startArkanoid(canvas, {
      getSkin: () => skinRef.current,
      touch: isTouchDevice(),
      onGameOver: (score) => {
        gamesPlayed.current += 1;
        setFinished({ id: gamesPlayed.current, score });
      },
    });
  }, []);

  // El motor reinicia con Espacio o START tras GAME OVER o victoria: al hacerlo se oculta el formulario.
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
            gameSlug="arkanoid"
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
            className="arkanoid-canvas"
            width={WIDTH}
            height={HEIGHT}
            aria-label="Juego Arkanoid"
          />
        </div>
        <div className="crt-bottom">
          <span className="led">BLOQUES</span>
          <span>1 JUGADOR</span>
        </div>
      </div>
    </GameConsole>
  );
}
