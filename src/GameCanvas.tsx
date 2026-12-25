import { useEffect, useRef } from "react";
import { drawGame } from "./draw";
import { game, rightEdge } from "./game/GameModel";
import { useHoldInput } from "./useHoldInput";

/** How far the view centre sits ahead of the current pillar. */
const CAMERA_AHEAD = 2.1;
const CAMERA_EASE = 5;
const MAX_PIXEL_RATIO = 2;

/** Runs the game loop and draws it on a full-size canvas. */
export function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useHoldInput(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let cameraX = CAMERA_AHEAD;
    let lastTime = performance.now();
    let frameId = 0;

    const resize = (): void => {
      const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
    };
    const runFrame = (time: number): void => {
      const seconds = Math.max(0, time - lastTime) / 1000;
      lastTime = time;
      game.update(seconds);

      const goalX = rightEdge(game.current) + CAMERA_AHEAD;
      const isRestart = goalX < cameraX;
      cameraX = isRestart ? goalX : cameraX + (goalX - cameraX) * (1 - Math.exp(-CAMERA_EASE * seconds));
      drawGame(ctx, game, cameraX, canvas.width, canvas.height);
      frameId = requestAnimationFrame(runFrame);
    };

    resize();
    window.addEventListener("resize", resize);
    frameId = requestAnimationFrame(runFrame);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frameId);
    };
  }, []);

  return <canvas className="play-area" ref={canvasRef} />;
}
