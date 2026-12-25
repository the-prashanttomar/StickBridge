import { PERFECT_HALF_WIDTH } from "./game/config";
import type { GameModel, Pillar } from "./game/GameModel";

/** World area that must always be visible, whatever the screen shape. */
const VIEW_WIDTH = 7.6;
const VIEW_HEIGHT = 9;
/** World height shown at the middle of the screen; pillar tops are at 0. */
const VIEW_CENTRE_Y = 1.6;

const STICK_THICKNESS = 0.08;
const MARK_HEIGHT = 0.1;

const HILL_SPACING = 3;
const HILL_PARALLAX = 0.3;
const HILL_HEIGHTS = [2.6, 1.4, 2];

const COLORS = {
  hill: "#d98c9b",
  pillar: "#3d405b",
  mark: "#e63946",
  stick: "#8d5524",
  ninja: "#1d1e2c",
  skin: "#ffd9b8",
};

type Context = CanvasRenderingContext2D;

/** Draws one frame. World units are scaled to fit, with canvas y pointing down. */
export function drawGame(ctx: Context, game: GameModel, cameraX: number, width: number, height: number): void {
  const scale = Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT);
  const groundY = height / 2 + VIEW_CENTRE_Y * scale;
  const bottom = (height - groundY) / scale;

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, groundY);
  ctx.scale(scale, scale);
  drawHills(ctx, cameraX * HILL_PARALLAX, width / scale / 2, bottom);
  ctx.translate(-cameraX, 0);
  game.pillars.forEach((pillar) => {
    const hidden = pillar === game.next ? (1 - game.pillarRise) ** 3 : 0;
    drawPillar(ctx, pillar, hidden * bottom, bottom);
  });
  drawStick(ctx, game);
  drawNinja(ctx, game);
  ctx.restore();
}

/** Background hills, scrolling slower than the pillars. */
function drawHills(ctx: Context, scrollX: number, halfWidth: number, bottom: number): void {
  const first = Math.floor((scrollX - halfWidth) / HILL_SPACING) - 1;
  const last = Math.ceil((scrollX + halfWidth) / HILL_SPACING) + 1;
  ctx.fillStyle = COLORS.hill;
  for (let i = first; i <= last; i++) {
    const x = i * HILL_SPACING - scrollX;
    ctx.beginPath();
    ctx.moveTo(x - HILL_SPACING, bottom);
    ctx.lineTo(x, -HILL_HEIGHTS[Math.abs(i % HILL_HEIGHTS.length)]);
    ctx.lineTo(x + HILL_SPACING, bottom);
    ctx.fill();
  }
}

/** A pillar with its red bonus mark. */
function drawPillar(ctx: Context, pillar: Pillar, top: number, bottom: number): void {
  ctx.fillStyle = COLORS.pillar;
  ctx.fillRect(pillar.x, top, pillar.width, bottom);
  ctx.fillStyle = COLORS.mark;
  ctx.fillRect(pillar.x + pillar.width / 2 - PERFECT_HALF_WIDTH, top, PERFECT_HALF_WIDTH * 2, MARK_HEIGHT);
}

/** The stick, pivoting on the edge of the pillar it was grown from. */
function drawStick(ctx: Context, game: GameModel): void {
  ctx.save();
  ctx.translate(game.stickX, 0);
  ctx.rotate(game.stickAngle);
  ctx.fillStyle = COLORS.stick;
  ctx.fillRect(-STICK_THICKNESS, -game.stickLength, STICK_THICKNESS, game.stickLength);
  ctx.restore();
}

/** The ninja, facing right, with the feet at the player position. */
function drawNinja(ctx: Context, game: GameModel): void {
  const step = game.phase === "walking" ? Math.sin(game.playerX * 8) * 0.08 : 0;
  ctx.save();
  ctx.translate(game.playerX, -game.playerY);
  ctx.fillStyle = COLORS.ninja;
  ctx.fillRect(-0.13 + step, -0.2, 0.1, 0.2);
  ctx.fillRect(0.03 - step, -0.2, 0.1, 0.2);
  ctx.beginPath();
  ctx.roundRect(-0.2, -0.75, 0.4, 0.6, 0.12);
  ctx.fill();
  ctx.fillStyle = COLORS.skin;
  ctx.fillRect(0, -0.58, 0.2, 0.1);
  ctx.fillStyle = COLORS.ninja;
  ctx.fillRect(0.1, -0.56, 0.05, 0.06);
  ctx.fillStyle = COLORS.mark;
  ctx.fillRect(-0.2, -0.67, 0.4, 0.08);
  ctx.fillRect(-0.34, -0.65, 0.16, 0.05);
  ctx.restore();
}
