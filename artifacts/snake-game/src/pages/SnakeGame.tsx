import { useEffect, useRef, useState, useCallback } from "react";

const GRID_SIZE = 20;
const CELL_SIZE = 24;
const INITIAL_SPEED = 150;

type Point = { x: number; y: number };
type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

function randomPoint(snake: Point[]): Point {
  let point: Point;
  do {
    point = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
  } while (snake.some((s) => s.x === point.x && s.y === point.y));
  return point;
}

type GameState = "idle" | "playing" | "paused" | "gameover";

export default function SnakeGame() {
  const initialSnake: Point[] = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];

  const [snake, setSnake] = useState<Point[]>(initialSnake);
  const [food, setFood] = useState<Point>({ x: 15, y: 10 });
  const [direction, setDirection] = useState<Direction>("RIGHT");
  const [gameState, setGameState] = useState<GameState>("idle");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    return parseInt(localStorage.getItem("snakeHighScore") || "0", 10);
  });

  const directionRef = useRef<Direction>("RIGHT");
  const snakeRef = useRef<Point[]>(initialSnake);
  const foodRef = useRef<Point>({ x: 15, y: 10 });
  const gameStateRef = useRef<GameState>("idle");
  const scoreRef = useRef(0);
  const gameLoopRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopGame = useCallback(() => {
    if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current);
      gameLoopRef.current = null;
    }
  }, []);

  const resetGame = useCallback(() => {
    stopGame();
    const newSnake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    const newFood = randomPoint(newSnake);
    snakeRef.current = newSnake;
    foodRef.current = newFood;
    directionRef.current = "RIGHT";
    scoreRef.current = 0;

    setSnake(newSnake);
    setFood(newFood);
    setDirection("RIGHT");
    setScore(0);
    setGameState("idle");
    gameStateRef.current = "idle";
  }, [stopGame]);

  const tick = useCallback(() => {
    if (gameStateRef.current !== "playing") return;

    const currentSnake = snakeRef.current;
    const currentDir = directionRef.current;
    const head = currentSnake[0];

    let newHead: Point;
    switch (currentDir) {
      case "UP":    newHead = { x: head.x, y: head.y - 1 }; break;
      case "DOWN":  newHead = { x: head.x, y: head.y + 1 }; break;
      case "LEFT":  newHead = { x: head.x - 1, y: head.y }; break;
      case "RIGHT": newHead = { x: head.x + 1, y: head.y }; break;
    }

    if (
      newHead.x < 0 || newHead.x >= GRID_SIZE ||
      newHead.y < 0 || newHead.y >= GRID_SIZE ||
      currentSnake.some((s) => s.x === newHead.x && s.y === newHead.y)
    ) {
      const finalScore = scoreRef.current;
      stopGame();
      setGameState("gameover");
      gameStateRef.current = "gameover";
      setHighScore((prev) => {
        const newHigh = Math.max(prev, finalScore);
        localStorage.setItem("snakeHighScore", String(newHigh));
        return newHigh;
      });
      return;
    }

    const ate = newHead.x === foodRef.current.x && newHead.y === foodRef.current.y;
    const newSnake = ate
      ? [newHead, ...currentSnake]
      : [newHead, ...currentSnake.slice(0, -1)];

    snakeRef.current = newSnake;
    setSnake([...newSnake]);

    if (ate) {
      const newFood = randomPoint(newSnake);
      foodRef.current = newFood;
      setFood(newFood);
      scoreRef.current += 10;
      setScore(scoreRef.current);
    }
  }, [stopGame]);

  const startGame = useCallback(() => {
    resetGame();
    const newSnake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    const newFood = randomPoint(newSnake);
    snakeRef.current = newSnake;
    foodRef.current = newFood;
    directionRef.current = "RIGHT";
    scoreRef.current = 0;
    setSnake(newSnake);
    setFood(newFood);
    setDirection("RIGHT");
    setScore(0);
    setGameState("playing");
    gameStateRef.current = "playing";
  }, [resetGame]);

  useEffect(() => {
    if (gameState === "playing") {
      stopGame();
      gameLoopRef.current = setInterval(tick, INITIAL_SPEED);
    }
    return () => {};
  }, [gameState, tick, stopGame]);

  const togglePause = useCallback(() => {
    if (gameStateRef.current === "playing") {
      setGameState("paused");
      gameStateRef.current = "paused";
      stopGame();
    } else if (gameStateRef.current === "paused") {
      setGameState("playing");
      gameStateRef.current = "playing";
      gameLoopRef.current = setInterval(tick, INITIAL_SPEED);
    }
  }, [tick, stopGame]);

  useEffect(() => {
    const OPPOSITE: Record<Direction, Direction> = {
      UP: "DOWN", DOWN: "UP", LEFT: "RIGHT", RIGHT: "LEFT",
    };

    const handleKey = (e: KeyboardEvent) => {
      const gs = gameStateRef.current;

      if (e.key === " " || e.key === "Escape") {
        e.preventDefault();
        if (gs === "idle" || gs === "gameover") {
          startGame();
        } else if (gs === "playing" || gs === "paused") {
          togglePause();
        }
        return;
      }

      const map: Record<string, Direction> = {
        ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT",
        w: "UP", s: "DOWN", a: "LEFT", d: "RIGHT",
        W: "UP", S: "DOWN", A: "LEFT", D: "RIGHT",
      };

      const newDir = map[e.key];
      if (newDir && gs === "playing") {
        e.preventDefault();
        if (newDir !== OPPOSITE[directionRef.current]) {
          directionRef.current = newDir;
          setDirection(newDir);
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [startGame, togglePause]);

  const gridPx = GRID_SIZE * CELL_SIZE;

  const getCellColor = (i: number, total: number) => {
    const ratio = i / total;
    if (i === 0) return "#4ade80";
    return `hsl(${142 - ratio * 30}, ${75 - ratio * 15}%, ${45 - ratio * 10}%)`;
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-950 select-none">
      <div className="flex flex-col items-center gap-6">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-widest text-green-400 uppercase mb-1">
            Snake
          </h1>
          <p className="text-gray-500 text-sm">Classic arcade game</p>
        </div>

        <div className="flex gap-8 text-center">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Score</p>
            <p className="text-2xl font-bold text-white tabular-nums">{score}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Best</p>
            <p className="text-2xl font-bold text-yellow-400 tabular-nums">{highScore}</p>
          </div>
        </div>

        <div
          className="relative border-2 border-gray-700 rounded-lg overflow-hidden bg-gray-900"
          style={{ width: gridPx, height: gridPx }}
        >
          {Array.from({ length: GRID_SIZE }).map((_, row) =>
            Array.from({ length: GRID_SIZE }).map((_, col) => (
              <div
                key={`${row}-${col}`}
                className="absolute"
                style={{
                  left: col * CELL_SIZE,
                  top: row * CELL_SIZE,
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  borderRight: "1px solid rgba(255,255,255,0.03)",
                  borderBottom: "1px solid rgba(255,255,255,0.03)",
                }}
              />
            ))
          )}

          {snake.map((cell, i) => (
            <div
              key={`snake-${i}`}
              className="absolute rounded-sm transition-none"
              style={{
                left: cell.x * CELL_SIZE + 1,
                top: cell.y * CELL_SIZE + 1,
                width: CELL_SIZE - 2,
                height: CELL_SIZE - 2,
                backgroundColor: getCellColor(i, snake.length),
                boxShadow: i === 0 ? "0 0 8px rgba(74,222,128,0.6)" : undefined,
              }}
            />
          ))}

          <div
            className="absolute rounded-sm"
            style={{
              left: food.x * CELL_SIZE + 2,
              top: food.y * CELL_SIZE + 2,
              width: CELL_SIZE - 4,
              height: CELL_SIZE - 4,
              backgroundColor: "#f87171",
              boxShadow: "0 0 8px rgba(248,113,113,0.8)",
            }}
          />

          {(gameState === "idle" || gameState === "gameover") && (
            <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4">
              {gameState === "gameover" && (
                <div className="text-center">
                  <p className="text-red-400 text-xl font-bold">Game Over</p>
                  <p className="text-white text-3xl font-bold mt-1">{score}</p>
                  {score === highScore && score > 0 && (
                    <p className="text-yellow-400 text-sm mt-1">New High Score!</p>
                  )}
                </div>
              )}
              {gameState === "idle" && (
                <div className="text-center">
                  <p className="text-green-400 text-lg font-semibold">Ready to play?</p>
                </div>
              )}
              <button
                onClick={startGame}
                className="px-6 py-2 bg-green-500 hover:bg-green-400 text-black font-bold rounded-md text-sm transition-colors"
              >
                {gameState === "gameover" ? "Play Again" : "Start Game"}
              </button>
            </div>
          )}

          {gameState === "paused" && (
            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-3">
              <p className="text-white text-xl font-bold">Paused</p>
              <button
                onClick={togglePause}
                className="px-6 py-2 bg-green-500 hover:bg-green-400 text-black font-bold rounded-md text-sm transition-colors"
              >
                Resume
              </button>
            </div>
          )}
        </div>

        <div className="text-center text-xs text-gray-600 space-y-1">
          <p>Arrow keys or WASD to move</p>
          <p>Space to start / pause</p>
        </div>

        {gameState === "playing" && (
          <button
            onClick={togglePause}
            className="px-4 py-1.5 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 rounded text-sm transition-colors"
          >
            Pause
          </button>
        )}
      </div>
    </div>
  );
}
