"use client";

import { useEffect, useRef } from "react";
import { sceneToday, type SceneId } from "@/lib/scenes";
import { isDarkTheme, subscribeTheme } from "@/lib/theme";
import { Frame, type Scene } from "./engine";

// Each scene is its own chunk, so a visitor downloads only the one on show.
const load: Record<SceneId, () => Promise<{ default: Scene }>> = {
  rings: () => import("./art/rings"),
  fuji: () => import("./art/fuji"),
  fjord: () => import("./art/fjord"),
  giza: () => import("./art/giza"),
  rome: () => import("./art/rome"),
  shanshui: () => import("./art/shanshui"),
  atlantis: () => import("./art/atlantis"),
  santorini: () => import("./art/santorini"),
};

const FRAME_MS = 80; // about 12 frames a second, which suits pixel art
const STILL_AT = 12; // the moment shown when nothing moves

type Props = {
  part: "hero" | "foot";
  /** One scene, or several that take turns by the day. */
  scenes: SceneId[];
  timeZone: string;
  grey?: boolean;
  moving?: boolean;
  /** Fixes day or night; otherwise it follows the site's theme. */
  night?: boolean;
  /** The size of one pixel, for small previews. */
  px?: number;
};

/**
 * A scene drawn on a canvas that fills its parent. It loads when it first comes near the window,
 * moves only while it is there, and holds one still frame for visitors who prefer reduced motion.
 */
export function SceneCanvas({ part, scenes, timeZone, grey = false, moving = true, night, px }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const list = scenes.join();

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const moves = () => moving && !reduced.matches;
    let frame: Frame | null = null;
    let scene: Scene | null = null;
    let asked = false;
    let gone = false;
    let near = false;
    let raf = 0;
    let last = 0;

    const draw = () => {
      if (!near || !frame || !scene) return;
      frame.draw(scene, { night: night ?? isDarkTheme(), grey, t: moves() ? performance.now() / 1000 + 20 : STILL_AT });
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < FRAME_MS) return;
      last = now;
      draw();
    };
    const run = () => {
      cancelAnimationFrame(raf);
      draw();
      if (near && scene && moves()) raf = requestAnimationFrame(tick);
    };

    const nearby = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        run();
        if (!near || asked) return;
        asked = true;
        load[sceneToday(list.split(",") as SceneId[], timeZone)]()
          .then((art) => {
            if (gone) return;
            scene = art.default;
            frame = new Frame(canvas, part, px);
            run();
            canvas.dataset.ready = "";
          })
          .catch(() => {}); // the page is complete without its art
      },
      { rootMargin: "200px" },
    );
    nearby.observe(host);
    const resized = new ResizeObserver(draw);
    resized.observe(host);
    const unsubscribe = subscribeTheme(draw);
    reduced.addEventListener("change", run);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      nearby.disconnect();
      resized.disconnect();
      unsubscribe();
      reduced.removeEventListener("change", run);
    };
  }, [part, list, timeZone, grey, moving, night, px]);

  // Tells the chat launcher when the footer's picture is behind it (globals.css).
  useEffect(() => {
    const host = ref.current?.parentElement;
    if (part !== "foot" || !host) return;
    const root = document.documentElement;
    const observer = new IntersectionObserver(([entry]) => root.toggleAttribute("data-scene-near", entry.isIntersecting), { rootMargin: "0px 0px -72px 0px" });
    observer.observe(host);
    return () => {
      observer.disconnect();
      root.removeAttribute("data-scene-near");
    };
  }, [part]);

  return <canvas ref={ref} className="scene-canvas" />;
}
