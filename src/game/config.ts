/** All gameplay tunables. Distances are world units, speeds are units per second. */

export const STICK_GROW_SPEED = 3.6;
/** Must stay above the widest possible gap + pillar, so overshooting is always possible. */
export const STICK_MAX_LENGTH = 5.6;
export const STICK_TIP_SECONDS = 0.35;
/** How fast a too-short stick keeps swinging down once the player drops, in radians per second. */
export const STICK_DROP_SPEED = 5;

export const WALK_SPEED = 4.5;
export const GRAVITY = 25;
export const FALL_DEPTH = 12;

export const PLAYER_HALF_WIDTH = 0.2;
/** Distance between the player's centre and the pillar edge they wait at. */
export const PLAYER_EDGE_OFFSET = 0.25;

/** Seconds for the next pillar to rise into place. */
export const PILLAR_RISE_SECONDS = 0.45;
export const FIRST_PILLAR_WIDTH = 1.6;
/** Current pillar, next pillar and two behind for scenery. */
export const MAX_PILLARS = 4;

export const PERFECT_HALF_WIDTH = 0.12;
export const LAND_POINTS = 1;
export const PERFECT_BONUS = 1;

/** Score at which difficulty stops rising. */
export const HARDEST_SCORE = 30;
export interface Range { min: number; max: number }
export const EASY_WIDTH: Range = { min: 1, max: 1.6 };
export const HARD_WIDTH: Range = { min: 0.5, max: 0.9 };
export const EASY_GAP: Range = { min: 1.4, max: 2.4 };
export const HARD_GAP: Range = { min: 0.8, max: 3.2 };

/** Longest simulated frame, so a stalled tab cannot make the game jump. */
export const MAX_FRAME_SECONDS = 0.05;
