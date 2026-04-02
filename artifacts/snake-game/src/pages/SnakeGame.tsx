import { useEffect, useRef, useState, useCallback } from "react";

const GRID = 20;
const CELL = 24;
const SPEED = 150;

type Point = { x: number; y: number };
type Dir = "UP" | "DOWN" | "LEFT" | "RIGHT";
type State = "idle" | "playing" | "paused" | "over";

const OPP: Record<Dir, Dir> = { UP: "DOWN", DOWN: "UP", LEFT: "RIGHT", RIGHT: "LEFT" };

function rnd(snake: Point[]): Point {
  let p: Point;
  do {
    p = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
  } while (snake.some(s => s.x === p.x && s.y === p.y));
  return p;
}

const INIT_SNAKE: Point[] = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<State>("idle");
  const snakeRef = useRef<Point[]>([...INIT_SNAKE]);
  const foodRef = useRef<Point>({ x: 15, y: 10 });
  const dirRef = useRef<Dir>("RIGHT");
  const nextDirRef = useRef<Dir>("RIGHT");
  const scoreRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [uiState, setUiState] = useState<State>("idle");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() =>
    parseInt(localStorage.getItem("snakeHi") || "0", 10)
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = GRID * CELL;
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = "rgba(255,255,255,0.03)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(size, i * CELL); ctx.stroke();
    }

    const snake = snakeRef.current;
    snake.forEach((seg, i) => {
      const ratio = i / snake.length;
      const l = 45 - ratio * 10;
      ctx.fillStyle = i === 0 ? "#4ade80" : `hsl(142,${75 - ratio * 15}%,${l}%)`;
      if (i === 0) {
        ctx.shadowBlur = 8;
        ctx.shadowColor = "rgba(74,222,128,0.7)";
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.roundRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2, 3);
      ctx.fill();
    });

    ctx.shadowBlur = 10;
    ctx.shadowColor = "rgba(248,113,113,0.9)";
    ctx.fillStyle = "#f87171";
    const f = foodRef.current;
    ctx.beginPath();
    ctx.roundRect(f.x * CELL + 2, f.y * CELL + 2, CELL - 4, CELL - 4, 3);
    ctx.fill();
    ctx.shadowBlur = 0;
  }, []);

  const stop = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }, []);

  const tick = useCallback(() => {
    if (stateRef.current !== "playing") return;
    dirRef.current = nextDirRef.current;
    const head = snakeRef.current[0];
    const d = dirRef.current;
    const nh: Point = {
      x: head.x + (d === "LEFT" ? -1 : d === "RIGHT" ? 1 : 0),
      y: head.y + (d === "UP" ? -1 : d === "DOWN" ? 1 : 0),
    };

    if (nh.x < 0 || nh.x >= GRID || nh.y < 0 || nh.y >= GRID ||
        snakeRef.current.some(s => s.x === nh.x && s.y === nh.y)) {
      stop();
      stateRef.current = "over";
      setUiState("over");
      const final = scoreRef.current;
      setHighScore(prev => {
        const hi = Math.max(prev, final);
        localStorage.setItem("snakeHi", String(hi));
        return hi;
      });
      draw();
      return;
    }

    const ate = nh.x === foodRef.current.x && nh.y === foodRef.current.y;
    const newSnake = ate
      ? [nh, ...snakeRef.current]
      : [nh, ...snakeRef.current.slice(0, -1)];
    snakeRef.current = newSnake;

    if (ate) {
      foodRef.current = rnd(newSnake);
      scoreRef.current += 10;
      setScore(scoreRef.current);
    }

    draw();
  }, [stop, draw]);

  const startGame = useCallback(() => {
    stop();
    const snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    snakeRef.current = snake;
    foodRef.current = rnd(snake);
    dirRef.current = "RIGHT";
    nextDirRef.current = "RIGHT";
    scoreRef.current = 0;
    setScore(0);
    stateRef.current = "playing";
    setUiState("playing");
    draw();
    timerRef.current = setInterval(tick, SPEED);
  }, [stop, draw, tick]);

  const togglePause = useCallback(() => {
    if (stateRef.current === "playing") {
      stop();
      stateRef.current = "paused";
      setUiState("paused");
    } else if (stateRef.current === "paused") {
      stateRef.current = "playing";
      setUiState("playing");
      timerRef.current = setInterval(tick, SPEED);
    }
  }, [stop, tick]);

  const changeDir = useCallback((d: Dir) => {
    if (stateRef.current !== "playing") return;
    if (d !== OPP[dirRef.current]) nextDirRef.current = d;
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const gs = stateRef.current;
      if (e.key === " " || e.key === "Escape") {
        e.preventDefault();
        if (gs === "idle" || gs === "over") startGame();
        else togglePause();
        return;
      }
      const map: Record<string, Dir> = {
        ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT",
        w: "UP", s: "DOWN", a: "LEFT", d: "RIGHT",
        W: "UP", S: "DOWN", A: "LEFT", D: "RIGHT",
      };
      const nd = map[e.key];
      if (nd) { e.preventDefault(); changeDir(nd); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [startGame, togglePause, changeDir]);

  useEffect(() => () => stop(), [stop]);

  const gridPx = GRID * CELL;

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center bg-gray-950 select-none"
      tabIndex={0}
      style={{ outline: "none" }}
    >
      <div className="flex flex-col items-center gap-5">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-widest text-green-400 uppercase">Snake</h1>
          <p className="text-gray-500 text-xs mt-1">Classic arcade game</p>
        </div>

        <div className="flex gap-10 text-center">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Score</p>
            <p className="text-2xl font-bold text-white tabular-nums">{score}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Best</p>
            <p className="text-2xl font-bold text-yellow-400 tabular-nums">{highScore}</p>
          </div>
        </div>

        <div className="relative border-2 border-gray-800 rounded-lg overflow-hidden" style={{ width: gridPx, height: gridPx }}>
          <canvas ref={canvasRef} width={gridPx} height={gridPx} />

          {(uiState === "idle" || uiState === "over") && (
            <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4">
              {uiState === "over" && (
                <div className="text-center">
                  <p className="text-red-400 text-xl font-bold">Game Over</p>
                  <p className="text-white text-3xl font-bold mt-1">{score}</p>
                  {score > 0 && score >= highScore && (
                    <p className="text-yellow-400 text-sm mt-1">New High Score!</p>
                  )}
                </div>
              )}
              {uiState === "idle" && (
                <p className="text-green-400 text-lg font-semibold">Ready to play?</p>
              )}
              <button
                onClick={startGame}
                className="px-8 py-2.5 bg-green-500 hover:bg-green-400 active:bg-green-600 text-black font-bold rounded-lg text-sm transition-colors cursor-pointer"
              >
                {uiState === "over" ? "Play Again" : "Start Game"}
              </button>
            </div>
          )}

          {uiState === "paused" && (
            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-3">
              <p className="text-white text-xl font-bold">Paused</p>
              <button
                onClick={togglePause}
                className="px-8 py-2.5 bg-green-500 hover:bg-green-400 text-black font-bold rounded-lg text-sm transition-colors cursor-pointer"
              >
                Resume
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <button
            onPointerDown={() => changeDir("UP")}
            className="w-12 h-12 bg-gray-800 hover:bg-gray-700 active:bg-gray-600 text-white rounded-lg flex items-center justify-center text-xl font-bold transition-colors cursor-pointer border border-gray-700"
            aria-label="Up"
          >▲</button>
          <div className="flex gap-1.5">
            <button
              onPointerDown={() => changeDir("LEFT")}
              className="w-12 h-12 bg-gray-800 hover:bg-gray-700 active:bg-gray-600 text-white rounded-lg flex items-center justify-center text-xl font-bold transition-colors cursor-pointer border border-gray-700"
              aria-label="Left"
            >◀</button>
            <button
              onPointerDown={() => uiState === "playing" ? togglePause() : uiState === "paused" ? togglePause() : startGame()}
              className="w-12 h-12 bg-gray-800 hover:bg-gray-700 active:bg-gray-600 text-gray-400 rounded-lg flex items-center justify-center text-xs font-bold transition-colors cursor-pointer border border-gray-700"
              aria-label="Pause"
            >{uiState === "paused" ? "▶" : "⏸"}</button>
            <button
              onPointerDown={() => changeDir("RIGHT")}
              className="w-12 h-12 bg-gray-800 hover:bg-gray-700 active:bg-gray-600 text-white rounded-lg flex items-center justify-center text-xl font-bold transition-colors cursor-pointer border border-gray-700"
              aria-label="Right"
            >▶</button>
          </div>
          <button
            onPointerDown={() => changeDir("DOWN")}
            className="w-12 h-12 bg-gray-800 hover:bg-gray-700 active:bg-gray-600 text-white rounded-lg flex items-center justify-center text-xl font-bold transition-colors cursor-pointer border border-gray-700"
            aria-label="Down"
          >▼</button>
        </div>

        <p className="text-xs text-gray-600">Arrow keys / WASD · Space to pause</p>
      </div>
    </div>
  );
}
