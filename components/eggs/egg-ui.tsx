"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { EGGS, foundEggs, noEggs, subscribeEggs, toggleEggs } from "./registry";

/** "Found an egg: …", for a moment at the bottom of the window. */
export function EggToast() {
  const [toast, setToast] = useState<{ key: number; name: string; out: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const onFound = (event: Event) => {
      const egg = EGGS.find((e) => e.id === (event as CustomEvent<string>).detail);
      if (!egg) return;
      timers.current.forEach(window.clearTimeout);
      const key = Date.now();
      setToast({ key, name: egg.name, out: false });
      timers.current = [
        window.setTimeout(() => setToast((t) => (t?.key === key ? { ...t, out: true } : t)), 2600),
        window.setTimeout(() => setToast((t) => (t?.key === key ? null : t)), 2920),
      ];
    };
    window.addEventListener("egg:found", onFound);
    return () => {
      window.removeEventListener("egg:found", onFound);
      timers.current.forEach(window.clearTimeout);
    };
  }, []);
  if (!toast) return null;
  return (
    <div key={toast.key} className="egg-toast" role="status" data-out={toast.out ? "" : undefined}>
      <span className="egg-shape" aria-hidden="true" />
      <span>
        Found an egg: <b className="font-medium">{toast.name}</b>
      </span>
    </div>
  );
}

/** The eggs found so far, in the footer. Hidden until the first one. */
export function EggCounter() {
  const ids = useSyncExternalStore(subscribeEggs, foundEggs, noEggs);
  if (!ids.length) return null;
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        toggleEggs();
      }}
      className="meta inline-flex cursor-pointer items-center gap-2 transition-colors hover:text-strong max-sm:-my-3 max-sm:py-3"
      title="Small surprises hidden around this page. Open the list for hints."
    >
      <span className="egg-shape" style={{ "--done": ids.length / EGGS.length } as React.CSSProperties} aria-hidden="true" />
      {ids.length} of {EGGS.length} Easter eggs found
    </button>
  );
}

/** Every egg: hints for the ones still hidden, then the ones found. Opened from the counter, or by typing "eggs". */
export function EggsPanel() {
  const ids = useSyncExternalStore(subscribeEggs, foundEggs, noEggs);
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const toggle = () => setOpen((o) => !o);
    const away = (event: MouseEvent) => {
      if (!panel.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("eggs:toggle", toggle);
    document.addEventListener("click", away);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("eggs:toggle", toggle);
      document.removeEventListener("click", away);
      window.removeEventListener("keydown", escape);
    };
  }, []);

  if (!open) return null;
  const hidden = EGGS.filter((egg) => !ids.includes(egg.id));
  const got = EGGS.filter((egg) => ids.includes(egg.id));
  return (
    <div
      ref={panel}
      role="dialog"
      aria-label="Easter eggs"
      className="eggs-panel fixed right-[max(20px,calc(50%-20rem))] bottom-14 z-[60] max-h-[min(520px,calc(100dvh-120px))] w-[340px] overflow-auto rounded-[18px] bg-raise p-1.5 shadow-[var(--shadow-float)] max-sm:right-4 max-sm:left-4 max-sm:w-auto"
    >
      <h3 className="mx-2 mt-1.5 mb-2 flex justify-between text-[14px] font-medium text-strong">
        Easter eggs
        <span className="meta">
          {ids.length}/{EGGS.length}
        </span>
      </h3>
      <ol>
        {[...hidden, ...got].map((egg, i) => {
          const done = ids.includes(egg.id);
          return (
            <li key={egg.id} className={`grid grid-cols-[22px_1fr] gap-1 rounded-[10px] px-2 py-[7px] text-[13.5px] leading-[1.45] ${done ? "bg-hover" : ""}`}>
              <span className="text-soft tabular-nums">{done ? "✓" : i + 1}</span>
              <span>
                {done && <b className="block font-medium text-strong">{egg.name}</b>}
                {egg.hint}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
