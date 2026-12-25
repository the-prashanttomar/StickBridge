import { expect, test } from "vitest";
import * as C from "./config";
import { GameModel, judgeLanding, rightEdge } from "./GameModel";

const FRAME = 1 / 60;

/** Runs frames until the condition holds; throws if the game stalls. */
function runUntil(game: GameModel, done: () => boolean, frame = FRAME): void {
  for (let i = 0; i < 2000; i++) {
    if (done()) return;
    game.update(frame);
  }
  throw new Error(`stalled in ${game.phase}`);
}

/** Plays one turn with an exact stick length. */
function playTurn(game: GameModel, length: number): void {
  game.press();
  game.stickLength = length;
  game.release();
  runUntil(game, () => game.phase === "waiting" || game.phase === "over");
}

const centreLength = (game: GameModel): number =>
  game.next.x + game.next.width / 2 - rightEdge(game.current);

test("landing rules, including both exact edges", () => {
  expect(judgeLanding(1.99, 2, 1)).toBe("short");
  expect(judgeLanding(2, 2, 1)).toBe("hit");
  expect(judgeLanding(2.5, 2, 1)).toBe("perfect");
  expect(judgeLanding(3, 2, 1)).toBe("hit");
  expect(judgeLanding(3.01, 2, 1)).toBe("long");
});

test("scores 1 for a landing and 2 for the centre", () => {
  const game = new GameModel();
  game.start();
  playTurn(game, centreLength(game) - game.next.width / 2 + 0.01);
  expect(game.score).toBe(1);
  playTurn(game, centreLength(game));
  expect(game.score).toBe(3);
  expect(game.playerX).toBeCloseTo(rightEdge(game.current) - C.PLAYER_EDGE_OFFSET);
});

test("too short and too long end the run, and restart resets it", () => {
  for (const length of [0, C.STICK_MAX_LENGTH]) {
    const game = new GameModel();
    game.start();
    playTurn(game, centreLength(game));
    playTurn(game, length);
    expect(game.phase).toBe("over");
    expect(game.score).toBe(2);
    game.start();
    expect([game.phase, game.score, game.playerY]).toEqual(["waiting", 0, 0]);
  }
});

test("input is ignored outside its phase and cancel keeps the run alive", () => {
  const game = new GameModel();
  game.press();
  expect(game.phase).toBe("title");
  game.start();
  game.release();
  expect(game.phase).toBe("waiting");
  game.press();
  game.update(FRAME);
  game.cancel();
  expect([game.phase, game.stickLength]).toEqual(["waiting", 0]);
  game.press();
  game.release();
  game.press();
  expect(game.phase).toBe("tipping");
});

test("growth matches at 60Hz and 144Hz and stops at the maximum", () => {
  const grow = (hz: number, seconds: number): number => {
    const game = new GameModel();
    game.start();
    game.press();
    for (let i = 0; i < hz * seconds; i++) game.update(1 / hz);
    return game.stickLength;
  };
  expect(grow(60, 0.5)).toBeCloseTo(grow(144, 0.5));
  expect(grow(60, 10)).toBe(C.STICK_MAX_LENGTH);
});

test("every pillar is reachable and can be overshot across 200 perfect turns", () => {
  const game = new GameModel();
  game.start();
  for (let i = 0; i < 200; i++) {
    const gap = game.next.x - rightEdge(game.current);
    expect(gap).toBeGreaterThan(2 * C.PLAYER_HALF_WIDTH);
    expect(gap + game.next.width).toBeLessThan(C.STICK_MAX_LENGTH);
    playTurn(game, centreLength(game));
  }
  expect(game.score).toBe(400);
  expect(game.pillars.length).toBe(C.MAX_PILLARS);
});
