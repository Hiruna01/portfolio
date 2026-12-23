"use client";

import { useSyncExternalStore } from "react";
import type { AIState } from "../ai-core";
import { Face } from "./face";
import type { Pose } from "./types";

export { DEFAULT_SIZE, MAX_SIZE, MIN_SIZE, POSES } from "./data";
export type { EyeShape, Outcome, Pose } from "./types";

const STATE_POSE: Record<AIState, Pose> = {
  done: "done",
  error: "blocked",
  idle: "idle",
  listening: "listening",
  streaming: "speaking",
  thinking: "thinking",
};

export interface AIOrbFaceProps {
  /** Coarse AI state, mapped to a pose. */
  state?: AIState;
  /** Agent pose. Overrides `state`. */
  pose?: Pose;
  /** Pixels, or any CSS length. */
  size?: number | string;
  /** Whether the eyes follow a mouse pointer (idle, listening and speaking only). */
  gaze?: boolean;
  className?: string;
  /** Without a label the face is decorative and hidden from assistive technology. */
  "aria-label"?: string;
}

const reducedQuery = "(prefers-reduced-motion: reduce)";
function subscribeReduced(onChange: () => void) {
  const query = matchMedia(reducedQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * SmoothUI's AI Orb Face (MIT, see ../LICENSE and ../README.md): an orb with two eyes that act out the
 * agent's state and follow the pointer. Only the current renderer is kept, so it needs no `motion`.
 */
export default function AIOrbFace({ pose, state = "idle", size = 168, gaze, className, "aria-label": ariaLabel }: AIOrbFaceProps) {
  const reduce = useSyncExternalStore(
    subscribeReduced,
    () => matchMedia(reducedQuery).matches,
    () => false,
  );
  return <Face ariaLabel={ariaLabel} className={className} gaze={gaze} pose={pose ?? STATE_POSE[state]} reducedMotion={reduce} size={size} />;
}
