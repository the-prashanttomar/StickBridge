import { STICK_GROW_SPEED, STICK_MAX_LENGTH } from "./game/config";
import type { GameEvent } from "./game/GameModel";

interface Tone { from: number; to: number; seconds: number; type?: OscillatorType; delay?: number }

const VOLUME = 0.12;
const SILENT = 0.0001;
const GROW_FROM_HZ = 180;
const GROW_TO_HZ = 720;

const EFFECTS: Partial<Record<GameEvent, readonly Tone[]>> = {
  stickLanded: [{ from: 160, to: 70, seconds: 0.12, type: "square" }],
  score: [{ from: 520, to: 660, seconds: 0.14 }],
  perfect: [
    { from: 660, to: 660, seconds: 0.1 },
    { from: 880, to: 880, seconds: 0.1, delay: 0.09 },
    { from: 1320, to: 1320, seconds: 0.2, delay: 0.18 },
  ],
  fall: [{ from: 600, to: 80, seconds: 0.8, type: "triangle" }],
};

let context: AudioContext | undefined;
let growTone: OscillatorNode | undefined;
let isMuted = false;

/** Plays one gliding tone that fades out and frees itself when finished. */
function playTone(tone: Tone): OscillatorNode {
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  const start = context.currentTime + (tone.delay ?? 0);
  const end = start + tone.seconds;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = tone.type ?? "sine";
  oscillator.frequency.setValueAtTime(tone.from, start);
  oscillator.frequency.linearRampToValueAtTime(tone.to, end);
  gain.gain.setValueAtTime(VOLUME, start);
  gain.gain.exponentialRampToValueAtTime(SILENT, end);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(end);
  return oscillator;
}

/** Cuts the rising tone that plays while the stick grows. */
function stopGrowTone(): void {
  growTone?.stop();
  growTone = undefined;
}

/** Plays the effect that belongs to a game event. */
export function playSound(event: GameEvent): void {
  stopGrowTone();
  if (isMuted) return;
  if (event === "grow") {
    const seconds = STICK_MAX_LENGTH / STICK_GROW_SPEED;
    growTone = playTone({ from: GROW_FROM_HZ, to: GROW_TO_HZ, seconds, type: "triangle" });
    return;
  }
  EFFECTS[event]?.forEach(playTone);
}

/** Turns all sound on or off. */
export function setMuted(muted: boolean): void {
  isMuted = muted;
  if (muted) stopGrowTone();
}
