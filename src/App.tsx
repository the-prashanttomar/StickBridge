import { useEffect, useState } from "react";
import { loadBest, saveBest } from "./bestScore";
import { game, type GameEvent } from "./game/GameModel";
import { GameCanvas } from "./GameCanvas";
import { playSound, setMuted } from "./sound";

type Screen = "title" | "playing" | "over";
interface Hud { screen: Screen; score: number; best: number; isNewBest: boolean; isPerfect: boolean }

/** Works out what the HUD shows after a game event. */
function nextHud(hud: Hud, event: GameEvent, score: number): Hud {
  switch (event) {
    case "start": return { ...hud, screen: "playing", score, isNewBest: false, isPerfect: false };
    case "grow": return { ...hud, isPerfect: false };
    case "score":
    case "perfect": {
      const isNewBest = hud.isNewBest || score > hud.best;
      return { ...hud, score, best: Math.max(hud.best, score), isNewBest, isPerfect: event === "perfect" };
    }
    case "over": return { ...hud, screen: "over" };
    default: return hud;
  }
}

export default function App() {
  const [isMuted, setIsMuted] = useState(false);
  const [hud, setHud] = useState<Hud>(() => ({
    screen: "title", score: 0, best: loadBest(), isNewBest: false, isPerfect: false,
  }));

  useEffect(() => game.subscribe((event) => {
    playSound(event);
    const { score } = game;
    setHud((current) => nextHud(current, event, score));
  }), []);
  useEffect(() => { if (hud.isNewBest) saveBest(hud.best); }, [hud.best, hud.isNewBest]);
  useEffect(() => setMuted(isMuted), [isMuted]);

  return (
    <main className="game">
      <GameCanvas />

      {hud.screen !== "title" && <output className="score" aria-label="Score">{hud.score}</output>}
      <p className="best">Best {hud.best}</p>
      <button
        type="button" className="mute" aria-pressed={isMuted} aria-label="Mute sound"
        onMouseDown={(event) => event.preventDefault() /* keep Space for the game, not this button */}
        onClick={() => setIsMuted(!isMuted)}
      >
        {isMuted ? "🔇" : "🔊"}
      </button>
      {hud.isPerfect && <p className="perfect" key={hud.score}>Perfect! +2</p>}

      {hud.screen === "title" && (
        <section className="panel">
          <h1>Stick Bridge</h1>
          <p>Hold to grow the stick. Release to drop it.<br />Land on the red mark for a bonus point.</p>
          <button type="button" autoFocus onClick={() => game.start()}>Play</button>
        </section>
      )}
      {hud.screen === "over" && (
        <section className="panel">
          <h2>Game over</h2>
          <p>{hud.isNewBest ? "New best score!" : `Score ${hud.score}`}</p>
          <button type="button" autoFocus onClick={() => game.start()}>Play again</button>
        </section>
      )}
    </main>
  );
}
