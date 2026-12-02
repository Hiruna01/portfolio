"use client";

import { useId, useRef, useSyncExternalStore } from "react";
import { isDarkTheme, subscribeTheme, switchTheme } from "@/lib/theme";

interface ThemeToggleProps {
  className?: string;
}

/**
 * The theme switch: one small icon that morphs between a sun and a moon ("Eclipse", after web.dev's
 * theme switch guide). In the dark theme the sun's rays pull in and a shadow slides across the disc,
 * leaving a crescent. The morph is CSS on the site theme (`.eclipse` in globals.css, keyed to
 * <html data-theme>), so it is right from the first paint; the page follows with the circular
 * reveal from the button (switchTheme in lib/theme.ts).
 */
export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const isDark = useSyncExternalStore(subscribeTheme, isDarkTheme, () => false);
  const ref = useRef<HTMLButtonElement>(null);
  const mask = `eclipse-${useId().replace(/:/g, "")}`;
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  function toggle() {
    const box = ref.current?.getBoundingClientRect();
    switchTheme(box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: window.innerWidth, y: 0 });
  }

  return (
    <button
      ref={ref}
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`eclipse grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-strong transition-colors hover:bg-chip ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <mask id={mask}>
          <rect width="24" height="24" fill="#fff" />
          {/* The shadow: out of frame in the light theme, over the disc in the dark. */}
          <circle className="eclipse-shadow" cx="17" cy="8" r="7" fill="#000" />
        </mask>
        <circle className="eclipse-disc" cx="12" cy="12" r="9" fill="currentColor" mask={`url(#${mask})`} />
        <g className="eclipse-rays" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6 6 6M18 18l1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4" />
        </g>
      </svg>
    </button>
  );
}
