"use client";

import { useEffect, useRef, useState } from "react";

import { ScoreSubmit } from "@/components/score-submit";
import { useSkin } from "@/components/skin-selector";
import { HEIGHT, WIDTH, startTetris } from "@/lib/games/tetris/engine";

type FinishedGame = { id: number; score: number };

export function TetrisGame() {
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
    return startTetris(canvas, {
      getSkin: () => skinRef.current,
      onGameOver: (score) => {
        gamesPlayed.current += 1;
        setFinished({ id: gamesPlayed.current, score });
      },
    });
  }, []);

  // El motor reinicia con Espacio tras GAME OVER: al hacerlo se oculta el formulario.
  // Las pulsaciones dentro del campo del alias no cuentan (el motor las ignora igual).
  const hasForm = finished !== null;
  useEffect(() => {
    if (!hasForm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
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
    <>
      <div className="crt crt-tall">
        <div className="crt-screen">
          <canvas
            ref={canvasRef}
            className="tetris-canvas"
            width={WIDTH}
            height={HEIGHT}
            aria-label="Juego Tetris"
          />
        </div>
        <div className="crt-bottom">
          <span className="led">PIEZAS</span>
          <span>1 JUGADOR</span>
        </div>
      </div>

      {finished ? (
        <ScoreSubmit
          key={finished.id}
          gameSlug="tetris"
          score={finished.score}
          onSkip={() => setFinished(null)}
        />
      ) : null}
    </>
  );
}
