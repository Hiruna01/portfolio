export type Pose =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "paused"
  | "review"
  | "done"
  | "blocked"
  // Added for this site: sparkle eyes and a bounce, and heart eyes with a heartbeat.
  | "excited"
  | "love";

/** The poses a turn can end on. */
export type Outcome = "done" | "review" | "blocked";

/** Left eye height, right eye height, x offset, y offset, half the spacing. */
export type EyeShape = readonly [number, number, number, number, number];
