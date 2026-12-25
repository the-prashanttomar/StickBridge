const STORAGE_KEY = "stick-bridge-best";

/** Reads the saved best score; 0 when missing, corrupt or storage is blocked. */
export function loadBest(): number {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
  } catch {
    return 0;
  }
}

/** Saves the best score. */
export function saveBest(score: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Storage can be blocked (private mode); the best score then lasts for this visit only.
  }
}
