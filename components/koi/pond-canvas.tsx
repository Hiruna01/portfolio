"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { KoiPond } from "koi-pond";
import { getPond, setPondDefaults, subscribePond } from "@/lib/pond-store";
import type { PondSettings } from "@/lib/schemas";
import { changedOptions, inkColour, pondOptions } from "./pond-options";

// The fade over the reading column is the .pond class in globals.css.
// The dithered koi pond behind every public page (koi-pond, WebGL2). It lives in the root layout,
// so the same pond keeps swimming as the visitor moves between pages. It sits under everything and
// ignores the pointer: the library only reads the pointer's position from the window, so the fish
// react while the page stays clickable. The admin area has no pond.
// Its settings are the admin's defaults with the visitor's own changes on top (lib/pond-store.ts),
// changed live from the fish button on the chat page.
export function PondCanvas({ defaults }: { defaults: PondSettings }) {
  const hidden = usePathname().startsWith("/admin");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // New defaults from the admin reach a swimming pond through the store, like a visitor's change.
  useEffect(() => setPondDefaults(defaults), [defaults]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (hidden || !canvas) return;
    let pond: KoiPond | null = null;
    let cancelled = false;
    let applied = getPond();

    // Loaded in the browser only: the library touches the document as soon as it starts.
    import("koi-pond").then(({ createKoiPond }) => {
      if (cancelled) return;
      applied = getPond();
      pond = createKoiPond({ ...pondOptions(applied), canvas, ink: inkColour(), background: "transparent" });
    });

    // A visitor's change from the fish button, applied to the swimming pond without restarting it.
    const unsubscribe = subscribePond(() => {
      const next = getPond();
      const change = changedOptions(applied, next);
      applied = next;
      if (change) pond?.set(change);
    });

    // The theme toggle changes data-theme on <html>; repaint the koi in the new colour.
    const observer = new MutationObserver(() => pond?.set({ ink: inkColour() }));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      cancelled = true;
      observer.disconnect();
      unsubscribe();
      pond?.destroy();
    };
  }, [hidden]);

  if (hidden) return null;
  return (
    <div aria-hidden="true" className="pond pointer-events-none fixed inset-0 -z-10">
      <canvas ref={canvasRef} className="block size-full" />
    </div>
  );
}
