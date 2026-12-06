"use client";

import { defaultPondSettings, readPondSettings, type PondSettings } from "./schemas";

// The koi pond's settings in the browser: the site-wide defaults the admin saved, with this visitor's
// own changes from the fish button on top. Only the visitor's changes are kept, in localStorage, so a
// new default from the admin still reaches every setting they have not touched.

const KEY = "koi-pond";

let defaults: PondSettings = defaultPondSettings;
let overrides: Partial<PondSettings> = {};
let current: PondSettings = defaultPondSettings;
let loaded = false;
const listeners = new Set<() => void>();

function recompute() {
  current = readPondSettings(overrides, defaults);
  for (const listener of listeners) listener();
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (stored && typeof stored === "object") overrides = stored as Partial<PondSettings>;
  } catch {}
}

function save() {
  try {
    if (Object.keys(overrides).length) localStorage.setItem(KEY, JSON.stringify(overrides));
    else localStorage.removeItem(KEY);
  } catch {}
}

/** Called by the pond with the admin's saved settings. */
export function setPondDefaults(next: PondSettings) {
  load();
  defaults = next;
  recompute();
}

export function subscribePond(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getPond = () => current;
export const getServerPond = () => defaultPondSettings;

/** True when this visitor has changed anything from the site's defaults. */
export const pondChanged = () => Object.keys(overrides).length > 0;

/** Applies a visitor's change. A value equal to the site's default is dropped from their copy. */
export function updatePond(change: Partial<PondSettings>) {
  load();
  const next: Record<string, unknown> = { ...overrides, ...change };
  for (const key of Object.keys(change) as (keyof PondSettings)[]) {
    if (JSON.stringify(next[key]) === JSON.stringify(defaults[key])) delete next[key];
  }
  overrides = next as Partial<PondSettings>;
  save();
  recompute();
}

/** Back to the site's defaults. */
export function resetPond() {
  overrides = {};
  save();
  recompute();
}
