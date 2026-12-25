import * as C from "./config";

export type Phase = "title" | "waiting" | "growing" | "tipping" | "walking" | "falling" | "over" | "advancing";
export type GameEvent = "start" | "grow" | "cancel" | "release" | "stickLanded" | "score" | "perfect" | "fall" | "over";
export type Landing = "short" | "hit" | "perfect" | "long";

export interface Pillar { id: number; x: number; width: number }

type Listener = (event: GameEvent) => void;

const FLAT_ANGLE = Math.PI / 2;

/** Where a stick of this length lands. Both pillar edges count as safe. */
export function judgeLanding(length: number, gap: number, width: number): Landing {
  if (length < gap) return "short";
  if (length > gap + width) return "long";
  return Math.abs(length - gap - width / 2) <= C.PERFECT_HALF_WIDTH ? "perfect" : "hit";
}

/** Right edge of a pillar; `x` is its left edge. */
export const rightEdge = (pillar: Pillar): number => pillar.x + pillar.width;

/** Game rules and state. Knows nothing about React, drawing or the DOM. */
export class GameModel {
  public phase: Phase = "title";
  public score = 0;
  public pillars: Pillar[] = [];
  /** 0 = next pillar still hidden below, 1 = fully risen. */
  public pillarRise = 1;
  public playerX = 0;
  public playerY = 0;
  public stickX = 0;
  public stickLength = 0;
  /** 0 = upright, PI / 2 = lying flat. */
  public stickAngle = 0;

  private landing: Landing = "short";
  private walkTargetX = 0;
  private fallSpeed = 0;
  private tipProgress = 0;
  private nextId = 0;
  private readonly listeners = new Set<Listener>();
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
    this.reset();
  }

  public get current(): Pillar { return this.pillars[this.pillars.length - 2]; }
  public get next(): Pillar { return this.pillars[this.pillars.length - 1]; }

  /** Registers a listener and returns its unsubscribe function. */
  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  /** Begins a fresh run from the title or game-over screen. */
  public start(): void {
    if (this.phase !== "title" && this.phase !== "over") return;
    this.reset();
    this.phase = "waiting";
    this.emit("start");
  }

  /** Starts growing the stick; ignored unless the player is waiting. */
  public press(): void {
    if (this.phase !== "waiting") return;
    this.stickX = rightEdge(this.current);
    this.stickLength = 0;
    this.stickAngle = 0;
    this.phase = "growing";
    this.emit("grow");
  }

  /** Lets the stick tip over. */
  public release(): void {
    if (this.phase !== "growing") return;
    this.tipProgress = 0;
    this.phase = "tipping";
    this.emit("release");
  }

  /** Drops an interrupted press (tab switch, cancelled touch) without costing the run. */
  public cancel(): void {
    if (this.phase !== "growing") return;
    this.stickLength = 0;
    this.phase = "waiting";
    this.emit("cancel");
  }

  /** Advances the simulation by real elapsed seconds. */
  public update(elapsedSeconds: number): void {
    const dt = Math.min(elapsedSeconds, C.MAX_FRAME_SECONDS);
    switch (this.phase) {
      case "growing":
        this.stickLength = Math.min(this.stickLength + C.STICK_GROW_SPEED * dt, C.STICK_MAX_LENGTH);
        break;
      case "tipping": this.tip(dt); break;
      case "walking": this.walk(dt); break;
      case "falling": this.fall(dt); break;
      case "advancing": this.advance(dt); break;
      default: break; // title, waiting and over are idle
    }
  }

  private tip(dt: number): void {
    this.tipProgress = Math.min(this.tipProgress + dt / C.STICK_TIP_SECONDS, 1);
    this.stickAngle = FLAT_ANGLE * this.tipProgress ** 2;
    if (this.tipProgress < 1) return;

    this.landing = judgeLanding(this.stickLength, this.next.x - this.stickX, this.next.width);
    this.walkTargetX = this.getWalkTarget();
    this.phase = "walking";
    this.emit("stickLanded");
  }

  /** Walk to the far edge on success, otherwise to a spot where the fall clears both pillars. */
  private getWalkTarget(): number {
    const stickEnd = this.stickX + this.stickLength;
    if (this.landing === "long") return stickEnd + C.PLAYER_HALF_WIDTH;
    if (this.landing === "short") {
      const clearOfCurrent = this.stickX + C.PLAYER_HALF_WIDTH;
      const clearOfNext = this.next.x - C.PLAYER_HALF_WIDTH;
      return Math.min(Math.max(stickEnd, clearOfCurrent), clearOfNext);
    }
    return rightEdge(this.next) - C.PLAYER_EDGE_OFFSET;
  }

  private walk(dt: number): void {
    this.playerX = Math.min(this.playerX + C.WALK_SPEED * dt, this.walkTargetX);
    if (this.playerX < this.walkTargetX) return;

    if (this.landing === "short" || this.landing === "long") {
      this.fallSpeed = 0;
      this.phase = "falling";
      this.emit("fall");
      return;
    }
    this.arrive(this.landing === "perfect");
  }

  private arrive(isPerfect: boolean): void {
    this.score += C.LAND_POINTS + (isPerfect ? C.PERFECT_BONUS : 0);
    this.pillars = [...this.pillars, this.createNextPillar(this.next)].slice(-C.MAX_PILLARS);
    this.pillarRise = 0;
    this.phase = "advancing";
    this.emit(isPerfect ? "perfect" : "score");
  }

  private fall(dt: number): void {
    this.fallSpeed += C.GRAVITY * dt;
    this.playerY -= this.fallSpeed * dt;
    if (this.landing === "short") {
      this.stickAngle = Math.min(this.stickAngle + C.STICK_DROP_SPEED * dt, Math.PI);
    }
    if (this.playerY > -C.FALL_DEPTH) return;
    this.phase = "over";
    this.emit("over");
  }

  private advance(dt: number): void {
    this.pillarRise = Math.min(this.pillarRise + dt / C.PILLAR_RISE_SECONDS, 1);
    if (this.pillarRise === 1) this.phase = "waiting";
  }

  private reset(): void {
    const first: Pillar = { id: this.nextId++, x: -C.FIRST_PILLAR_WIDTH, width: C.FIRST_PILLAR_WIDTH };
    this.score = 0;
    this.pillars = [first, this.createNextPillar(first)];
    this.pillarRise = 1;
    this.playerX = rightEdge(first) - C.PLAYER_EDGE_OFFSET;
    this.playerY = 0;
    this.stickX = rightEdge(first);
    this.stickLength = 0;
    this.stickAngle = 0;
  }

  /** Pillars narrow and gaps vary more as the score rises. */
  private createNextPillar(previous: Pillar): Pillar {
    const difficulty = Math.min(this.score / C.HARDEST_SCORE, 1);
    const gap = this.pick(C.EASY_GAP, C.HARD_GAP, difficulty);
    const width = this.pick(C.EASY_WIDTH, C.HARD_WIDTH, difficulty);
    return { id: this.nextId++, x: rightEdge(previous) + gap, width };
  }

  private pick(easy: C.Range, hard: C.Range, difficulty: number): number {
    const min = easy.min + (hard.min - easy.min) * difficulty;
    const max = easy.max + (hard.max - easy.max) * difficulty;
    return min + (max - min) * this.random();
  }

  private emit(event: GameEvent): void {
    this.listeners.forEach((listener) => listener(event));
  }
}

/** The single game instance shared by the canvas and the HUD. */
export const game = new GameModel();
