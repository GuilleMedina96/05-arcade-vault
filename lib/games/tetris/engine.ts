import {
  clearLines,
  collide,
  createBoard,
  ghostY,
  lineScore,
  merge,
  randomPiece,
  tryRotate,
  type Piece,
} from "./board";
import {
  BASE_DROP_INTERVAL,
  BLOCK,
  BOARD_W,
  COLS,
  DROP_STEP,
  HEIGHT,
  MIN_DROP_INTERVAL,
  PANEL_W,
  ROWS,
  WIDTH,
} from "./constants";
import { createInput } from "../input";
import { START_CODE } from "../virtual-input";
import { setGlow, type SkinId } from "../skins";
import { TETRIS_SKINS, type TetrisSkin } from "./skins";

export { HEIGHT, WIDTH };

// "ready": solo en táctil, la partida espera a START al cargar la página
type GameState = "ready" | "playing" | "paused" | "gameover";

interface Game {
  board: number[][]; // ROWS × COLS; 0 = vacío, 1..7 = color
  current: Piece;
  next: Piece;
  score: number;
  lines: number;
  level: number;
  dropInterval: number; // ms
  dropAccum: number; // ms
  state: GameState;
}

// Auto-repetición de ← → ↓ al mantener la tecla (el original usaba la del SO)
const REPEAT_DELAY = 170; // ms
const REPEAT_RATE = 50; // ms
const REPEAT_KEYS = ["ArrowLeft", "ArrowRight", "ArrowDown"] as const;
const ALL_KEYS = [
  ...REPEAT_KEYS,
  "ArrowUp",
  "KeyX",
  "Space",
  START_CODE,
] as const;

/**
 * Arranca el juego sobre el canvas y devuelve la función que lo detiene
 * (cancelAnimationFrame + retirada de listeners).
 * `onGameOver(score)` se invoca una sola vez por partida, al no caber la pieza nueva.
 */
export function startTetris(
  canvas: HTMLCanvasElement,
  options?: {
    onGameOver?: (score: number) => void;
    /** Devuelve la skin activa; se consulta en cada fotograma. */
    getSkin?: () => SkinId;
    /** Táctil: espera a START al cargar y muestra textos sin teclas. */
    touch?: boolean;
  },
): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const input = createInput();
  const touch = options?.touch ?? false;
  // En el móvil el canvas se reduce: los avisos necesitan letra más grande
  const subSize = touch ? 22 : 14;
  const subLine = touch ? 30 : 20;
  const held: Record<string, number> = {}; // ms que lleva pulsada cada tecla
  const nextRepeat: Record<string, number> = {}; // ms para la próxima repetición
  let game = createGame(touch);

  // ── Estado ────────────────────────────────────────────────────────────────
  /** `waitForStart`: la pieza no cae hasta pulsar START (solo al cargar en táctil). */
  function createGame(waitForStart = false): Game {
    const g: Game = {
      board: createBoard(),
      current: randomPiece(),
      next: randomPiece(),
      score: 0,
      lines: 0,
      level: 1,
      dropInterval: BASE_DROP_INTERVAL,
      dropAccum: 0,
      state: waitForStart ? "ready" : "playing",
    };
    return g;
  }

  function endGame() {
    game.state = "gameover";
    options?.onGameOver?.(game.score);
  }

  function spawn() {
    const g = game;
    g.current = g.next;
    g.next = randomPiece();
    if (collide(g.board, g.current.shape, g.current.x, g.current.y)) endGame();
  }

  function lockPiece() {
    const g = game;
    merge(g.board, g.current);
    const cleared = clearLines(g.board);
    if (cleared) {
      g.score += lineScore(cleared, g.level);
      g.lines += cleared;
      g.level = Math.floor(g.lines / 10) + 1;
      g.dropInterval = Math.max(
        MIN_DROP_INTERVAL,
        BASE_DROP_INTERVAL - (g.level - 1) * DROP_STEP,
      );
    }
    spawn();
  }

  function softDrop() {
    const g = game;
    if (!collide(g.board, g.current.shape, g.current.x, g.current.y + 1)) {
      g.current.y++;
      g.score += 1;
    } else {
      lockPiece();
    }
  }

  function hardDrop() {
    const g = game;
    const gy = ghostY(g.board, g.current);
    g.score += (gy - g.current.y) * 2;
    g.current.y = gy;
    lockPiece();
  }

  function move(dx: number) {
    const g = game;
    if (!collide(g.board, g.current.shape, g.current.x + dx, g.current.y))
      g.current.x += dx;
  }

  // ── Entrada ───────────────────────────────────────────────────────────────
  function drainInput() {
    for (const code of ALL_KEYS) input.pressed(code);
    for (const code of REPEAT_KEYS) held[code] = 0;
  }

  /** true si la acción debe dispararse este fotograma (pulsación o repetición). */
  function fires(code: (typeof REPEAT_KEYS)[number], dt: number): boolean {
    if (!input.keys[code]) {
      held[code] = 0;
      return false;
    }
    if (input.pressed(code)) {
      held[code] = 0;
      nextRepeat[code] = REPEAT_DELAY;
      return true;
    }
    held[code] = (held[code] ?? 0) + dt;
    if (held[code] < (nextRepeat[code] ?? REPEAT_DELAY)) return false;
    nextRepeat[code] = (nextRepeat[code] ?? REPEAT_DELAY) + REPEAT_RATE;
    return true;
  }

  // ── Update ────────────────────────────────────────────────────────────────
  function update(dt: number) {
    const g = game;

    const pauseKey = input.pressed("KeyP");
    const pauseRequest = input.pauseRequested();

    if (g.state === "ready") {
      const space = input.pressed("Space");
      const start = input.pressed(START_CODE);
      drainInput();
      if (space || start) g.state = "playing";
      return;
    }

    let toggled = false;
    if (pauseKey && g.state !== "gameover") {
      g.state = g.state === "paused" ? "playing" : "paused";
      toggled = true;
    }
    if (pauseRequest && g.state === "playing") {
      g.state = "paused";
      toggled = true;
    }
    if (toggled) {
      drainInput();
      return;
    }

    if (g.state === "gameover") {
      const space = input.pressed("Space");
      const restart = input.pressed(START_CODE) || space;
      drainInput();
      if (restart) game = createGame();
      return;
    }

    // En pausa no se mueve nada ni se acumula tiempo; se descartan pulsaciones
    if (g.state === "paused") {
      drainInput();
      return;
    }

    input.pressed(START_CODE); // START no hace nada durante la partida

    if (fires("ArrowLeft", dt)) move(-1);
    if (fires("ArrowRight", dt)) move(1);
    if (input.pressed("ArrowUp") || input.pressed("KeyX")) {
      tryRotate(g.board, g.current);
    }
    if (fires("ArrowDown", dt)) {
      softDrop();
      g.dropAccum = 0;
    }
    if (game.state === "playing" && input.pressed("Space")) {
      hardDrop();
      g.dropAccum = 0;
    }
    if (game.state !== "playing") return;

    // Gravedad (en ms, como el original)
    g.dropAccum += dt;
    if (g.dropAccum >= g.dropInterval) {
      g.dropAccum = 0;
      if (!collide(g.board, g.current.shape, g.current.x, g.current.y + 1)) {
        g.current.y++;
      } else {
        lockPiece();
      }
    }
  }

  // ── Draw ──────────────────────────────────────────────────────────────────
  function drawBlock(
    c: CanvasRenderingContext2D,
    skin: TetrisSkin,
    x: number,
    y: number,
    colorIndex: number,
    alpha = 1,
  ) {
    if (!colorIndex) return;
    const color = skin.colors[colorIndex] ?? "#fff";
    c.globalAlpha = alpha;
    c.fillStyle = color;
    if (skin.glow > 0) {
      c.save();
      setGlow(c, color, skin.glow);
      c.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, BLOCK - 2);
      c.restore();
    } else {
      c.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, BLOCK - 2);
    }
    if (skin.blockHighlight) {
      c.fillStyle = skin.blockHighlight;
      c.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, 4);
    }
    c.globalAlpha = 1;
  }

  function drawGrid(c: CanvasRenderingContext2D, skin: TetrisSkin) {
    c.strokeStyle = skin.gridLine;
    c.lineWidth = 0.5;
    for (let col = 1; col < COLS; col++) {
      c.beginPath();
      c.moveTo(col * BLOCK, 0);
      c.lineTo(col * BLOCK, ROWS * BLOCK);
      c.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      c.beginPath();
      c.moveTo(0, r * BLOCK);
      c.lineTo(BOARD_W, r * BLOCK);
      c.stroke();
    }
  }

  function drawBoard(c: CanvasRenderingContext2D, skin: TetrisSkin) {
    const g = game;
    drawGrid(c, skin);

    for (let r = 0; r < ROWS; r++)
      for (let col = 0; col < COLS; col++)
        drawBlock(c, skin, col, r, g.board[r][col]);

    const { current } = g;
    const gy = ghostY(g.board, current);
    for (let r = 0; r < current.shape.length; r++)
      for (let col = 0; col < current.shape[r].length; col++)
        if (current.shape[r][col])
          drawBlock(
            c,
            skin,
            current.x + col,
            gy + r,
            current.shape[r][col],
            skin.ghostAlpha,
          );

    for (let r = 0; r < current.shape.length; r++)
      for (let col = 0; col < current.shape[r].length; col++)
        drawBlock(
          c,
          skin,
          current.x + col,
          current.y + r,
          current.shape[r][col],
        );
  }

  function drawPanel(c: CanvasRenderingContext2D, skin: TetrisSkin) {
    const g = game;
    const cx = BOARD_W + PANEL_W / 2;

    // Separador del tablero
    c.strokeStyle = skin.separator;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(BOARD_W + 0.5, 0);
    c.lineTo(BOARD_W + 0.5, HEIGHT);
    c.stroke();

    c.textAlign = "center";
    c.textBaseline = "alphabetic";

    const stat = (label: string, value: string, y: number) => {
      c.fillStyle = skin.label;
      c.font = `${touch ? 18 : 12}px monospace`;
      c.fillText(label, cx, y);
      c.save();
      c.fillStyle = skin.value;
      setGlow(c, skin.value, skin.glow);
      c.font = `bold ${touch ? 26 : 22}px monospace`;
      c.fillText(value, cx, y + (touch ? 28 : 26));
      c.restore();
    };
    stat("PUNTOS", g.score.toLocaleString("es-ES"), 40);
    stat("LÍNEAS", String(g.lines), 108);
    stat("NIVEL", String(g.level), 176);

    // Pieza siguiente (caja de 4×4 bloques centrada en el panel)
    c.fillStyle = skin.label;
    c.font = `${touch ? 18 : 12}px monospace`;
    c.fillText("SIGUIENTE", cx, 252);
    const shape = g.next.shape;
    const offX = Math.floor((4 - shape[0].length) / 2);
    const offY = Math.floor((4 - shape.length) / 2);
    const boxX = cx - (4 * BLOCK) / 2;
    const boxY = 266;
    c.save();
    c.translate(boxX, boxY);
    for (let r = 0; r < shape.length; r++)
      for (let col = 0; col < shape[r].length; col++)
        drawBlock(c, skin, offX + col, offY + r, shape[r][col]);
    c.restore();
  }

  function drawOverlay(
    c: CanvasRenderingContext2D,
    skin: TetrisSkin,
    title: string,
    sub: string,
  ) {
    c.fillStyle = skin.overlayVeil;
    c.fillRect(0, 0, BOARD_W, HEIGHT);
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.save();
    c.fillStyle = skin.overlayTitle;
    setGlow(c, skin.overlayTitle, skin.glow);
    c.font = "bold 36px monospace";
    c.fillText(title, BOARD_W / 2, HEIGHT / 2 - 14);
    c.restore();
    c.font = `${subSize}px monospace`;
    c.fillStyle = skin.overlaySub;
    sub.split("\n").forEach((line, i) => {
      c.fillText(
        line,
        BOARD_W / 2,
        HEIGHT / 2 + 18 + (subSize - 14) + i * subLine,
      );
    });
  }

  function draw(c: CanvasRenderingContext2D) {
    // La skin se lee en cada fotograma: cambiarla no reinicia la partida
    const skin = TETRIS_SKINS[options?.getSkin?.() ?? "classic"];
    c.fillStyle = skin.background;
    c.fillRect(0, 0, WIDTH, HEIGHT);

    drawBoard(c, skin);
    drawPanel(c, skin);

    if (game.state === "ready")
      drawOverlay(c, skin, "PULSA START", "PARA EMPEZAR");
    else if (game.state === "paused")
      drawOverlay(
        c,
        skin,
        "PAUSA",
        touch ? "PULSA PAUSA\nPARA SEGUIR" : "P PARA CONTINUAR",
      );
    else if (game.state === "gameover")
      drawOverlay(
        c,
        skin,
        "GAME OVER",
        `PUNTOS: ${game.score.toLocaleString("es-ES")}\n${touch ? "PULSA START" : "ESPACIO PARA REINICIAR"}`,
      );
  }

  // ── Bucle principal ───────────────────────────────────────────────────────
  let lastTime: number | null = null;
  let rafId = 0;

  function loop(ts: number) {
    // dt en ms, limitado a 50 para no dar saltos al volver a la pestaña
    const dt = lastTime === null ? 0 : Math.min(ts - lastTime, 50);
    lastTime = ts;
    update(dt);
    draw(ctx!);
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(rafId);
    input.destroy();
  };
}
