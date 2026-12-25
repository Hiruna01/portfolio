"use client";

import { useEffect, useRef, useState } from "react";
import { finePointer } from "@/components/eggs/registry";
import { OPEN_DELAY_MS } from "@/lib/globe";

/**
 * A link in a sentence with a card that opens under it (`.preview-card` in globals.css): after a
 * short pause under the pointer, at once on keyboard focus, or on a tap on a touch screen (a link is followed instead). The card is
 * nudged sideways to stay inside the window. `onOpen` is told the moment the pointer arrived, so a
 * globe inside can time its flight from it.
 */
export function Preview({
  trigger,
  card,
  up = false,
  className = "",
  onOpen,
  onClose,
}: {
  trigger: React.ReactNode;
  card: React.ReactNode;
  up?: boolean;
  className?: string;
  onOpen?: (startedAt: number) => void;
  onClose?: () => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  const callbacks = useRef({ onOpen, onClose });
  useEffect(() => {
    callbacks.current = { onOpen, onClose };
  });

  const show = (delay: number) => {
    window.clearTimeout(timer.current);
    const startedAt = performance.now() - (OPEN_DELAY_MS - delay);
    timer.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el || el.dataset.open !== undefined) return;
      el.style.setProperty("--preview-shift", "0px");
      const box = el.querySelector(".card")?.getBoundingClientRect();
      if (box) {
        const over = box.right - (window.innerWidth - 16);
        const under = 16 - box.left;
        if (over > 0) el.style.setProperty("--preview-shift", `${-over}px`);
        else if (under > 0) el.style.setProperty("--preview-shift", `${under}px`);
      }
      setOpen(true);
      callbacks.current.onOpen?.(startedAt);
    }, delay);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    if (ref.current?.dataset.open === undefined) return;
    setOpen(false);
    callbacks.current.onClose?.();
  };

  // A tap elsewhere closes a card opened by a tap.
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) hide();
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  });

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <span
      ref={ref}
      className={`preview ${up ? "preview-up" : ""} ${className}`}
      data-open={open ? "" : undefined}
      onPointerEnter={(event) => event.pointerType === "mouse" && show(OPEN_DELAY_MS)}
      onPointerLeave={(event) => {
        // Not while the reader is dragging the globe inside the card.
        if (event.pointerType === "mouse" && !ref.current?.querySelector("[data-dragging]")) hide();
      }}
      onFocus={(event) => (event.target as Element).matches(":focus-visible") && show(0)}
      onBlur={(event) => {
        if (!ref.current?.contains(event.relatedTarget as Node)) hide();
      }}
      onClick={(event) => {
        // A tap opens the card, except on a link, which simply goes where it points.
        if (finePointer() || (event.target as Element).closest(".card, a")) return;
        event.preventDefault();
        if (open) hide();
        else show(0);
      }}
    >
      {trigger}
      <span className="preview-card" aria-hidden={!open}>
        <span className="card">{card}</span>
      </span>
    </span>
  );
}
