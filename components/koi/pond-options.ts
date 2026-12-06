import type { KoiPondOptions } from "koi-pond";
import type { PondSettings } from "@/lib/schemas";

/** The library's options for a set of pond settings. An empty variety list means all of them. */
export function pondOptions(settings: PondSettings): KoiPondOptions {
  return { ...settings, varieties: settings.varieties.length ? [...settings.varieties] : "all" };
}

/** Only the options that differ between two sets, so `pond.set` does no needless work. */
export function changedOptions(before: PondSettings, after: PondSettings): KoiPondOptions | null {
  const a = pondOptions(before) as Record<string, unknown>;
  const b = pondOptions(after) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(b)) if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) out[key] = b[key];
  return Object.keys(out).length ? (out as KoiPondOptions) : null;
}

/** The koi ink (the library's default blue, lighter in dark mode), read from the stylesheet so the koi follow the theme. */
export function inkColour() {
  return getComputedStyle(document.documentElement).getPropertyValue("--koi").trim() || "#1a42e2";
}
