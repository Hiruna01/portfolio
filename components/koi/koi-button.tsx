"use client";

import { Fish, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getPond, getServerPond, pondChanged, resetPond, subscribePond, updatePond } from "@/lib/pond-store";
import { PondControls } from "./pond-controls";

/**
 * The small fish in the chat page's bottom-left corner. It opens a card with every setting of the
 * koi pond behind the page. Changes apply at once and are remembered in this browser only; Reset
 * goes back to the site's defaults (set by the admin at /admin/pond).
 */
export function KoiButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const settings = useSyncExternalStore(subscribePond, getPond, getServerPond);
  const changed = useSyncExternalStore(subscribePond, pondChanged, () => false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // Close on Escape or a click outside the card.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div ref={root} data-koi-no-feed className={`fixed bottom-4 left-4 z-30 sm:bottom-5 sm:left-5 ${className}`}>
      {open && (
        <div
          id="koi-card"
          role="dialog"
          aria-label="Koi pond settings"
          className="koi-card absolute bottom-[calc(100%+10px)] left-0 flex max-h-[min(560px,calc(100dvh-110px))] w-[272px] flex-col rounded-[16px] border border-line bg-bg/95 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.25)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2 border-b border-dashed border-dash px-4 py-2.5">
            <p className="text-[13.5px] font-medium text-strong">Koi pond</p>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={resetPond}
                disabled={!changed}
                title="Back to the site's pond"
                className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-[12px] text-soft transition-colors hover:text-strong disabled:cursor-default disabled:opacity-40 disabled:hover:text-soft"
              >
                <RotateCcw className="size-3" strokeWidth={1.75} aria-hidden="true" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid size-6 cursor-pointer place-items-center rounded-full text-soft transition-colors hover:bg-chip hover:text-strong"
              >
                <X className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="overflow-y-auto overscroll-contain px-4 pb-4 pt-3 [scrollbar-width:thin]">
            <PondControls value={settings} onChange={updatePond} />
            <p className="mt-4 text-[11.5px] leading-snug text-soft">Saved in this browser only.</p>
          </div>
        </div>
      )}
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? "koi-card" : undefined}
        aria-label={open ? "Close koi pond settings" : "Koi pond settings"}
        title="Koi pond settings"
        className={`grid size-8 cursor-pointer place-items-center rounded-full border border-line bg-bg/80 text-soft backdrop-blur-sm transition-colors hover:text-strong ${
          open ? "text-strong" : ""
        }`}
      >
        <Fish className="size-4" strokeWidth={1.6} aria-hidden="true" />
      </button>
    </div>
  );
}
