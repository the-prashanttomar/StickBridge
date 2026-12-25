import { useEffect, type RefObject } from "react";
import { game } from "./game/GameModel";

const HOLD_KEY = "Space";

/** Maps mouse, touch and Space holds on the play area to the game. Only one input can hold at a time. */
export function useHoldInput(areaRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const controller = new AbortController();
    const { signal } = controller;
    let holder: number | typeof HOLD_KEY | null = null;

    const press = (source: number | typeof HOLD_KEY): void => {
      if (holder !== null) return;
      holder = source;
      game.press();
    };
    const release = (source: number | typeof HOLD_KEY): void => {
      if (holder !== source) return;
      holder = null;
      game.release();
    };
    const cancel = (): void => {
      holder = null;
      game.cancel();
    };

    area.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      area.setPointerCapture(event.pointerId); // still get pointerup outside the window
      press(event.pointerId);
    }, { signal });
    area.addEventListener("pointerup", (event) => release(event.pointerId), { signal });
    area.addEventListener("pointercancel", (event) => {
      if (holder === event.pointerId) cancel();
    }, { signal });
    area.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });

    window.addEventListener("keydown", (event) => {
      if (event.code !== HOLD_KEY || event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (!event.repeat) press(HOLD_KEY);
    }, { signal });
    window.addEventListener("keyup", (event) => {
      if (event.code === HOLD_KEY) release(HOLD_KEY);
    }, { signal });
    window.addEventListener("blur", cancel, { signal });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancel();
    }, { signal });

    return () => {
      controller.abort();
      cancel();
    };
  }, [areaRef]);
}
