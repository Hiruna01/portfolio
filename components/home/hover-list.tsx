"use client";

import { useEffect, useRef, useState } from "react";
import { finePointer, found, prefersReducedMotion } from "@/components/eggs/registry";

export type PointerCardContent = { media: React.ReactNode; body: React.ReactNode };

/**
 * A list of `.row`s with a highlight that slides to the row under the pointer, and, when `cards` is
 * given, a card that follows the pointer showing the row's preview (rows name theirs in `data-card`).
 * As on the reference, the card sits beside the pointer, centred on it, flips to the left near the
 * right edge, and trails it: each frame closes a fifth of the gap (a twentieth in slow motion, Shift
 * over the projects, an Easter egg). Under reduced motion it keeps up at once.
 */
export function HoverList({ children, cards, slowEgg = false }: { children: React.ReactNode; cards?: Record<string, PointerCardContent>; slowEgg?: boolean }) {
  const list = useRef<HTMLUListElement>(null);
  const highlight = useRef<HTMLLIElement>(null);
  const current = useRef<HTMLElement | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const [key, setKey] = useState<string | null>(null);
  const withCards = !!cards;
  const keys = useRef<string[]>([]);
  useEffect(() => {
    keys.current = Object.keys(cards ?? {});
  });

  function light(row: HTMLElement | null) {
    const bar = highlight.current;
    if (row === current.current || !bar) return;
    current.current?.removeAttribute("data-on");
    current.current = row;
    if (!row) {
      bar.style.opacity = "0";
      return;
    }
    row.dataset.on = "";
    const first = bar.style.opacity !== "1";
    // The first row lights in place; after that the highlight slides between rows.
    if (first) bar.style.transition = "opacity 160ms";
    // Measured up to the list: while a row is still rising in, its own <li> is the offset parent.
    let top = 0;
    for (let el: HTMLElement | null = row; el && el !== list.current; el = el.offsetParent as HTMLElement | null) top += el.offsetTop;
    bar.style.top = `${top}px`;
    bar.style.height = `${row.offsetHeight}px`;
    bar.style.opacity = "1";
    if (first) requestAnimationFrame(() => (bar.style.transition = ""));
  }

  // The card's motion, outside React: a frame loop that runs only while the card is catching up.
  useEffect(() => {
    const root = list.current;
    const el = card.current;
    if (!withCards || !root || !el || !finePointer()) return;
    const target = { x: 0, y: 0 };
    const at = { x: 0, y: 0 };
    let frame = 0;
    let shown = false;

    const draw = () => {
      frame = 0;
      const slow = document.documentElement.dataset.slow !== undefined;
      const ease = prefersReducedMotion() ? 1 : slow ? 0.05 : 0.2;
      at.x += (target.x - at.x) * ease;
      at.y += (target.y - at.y) * ease;
      el.style.translate = `${at.x}px ${at.y}px`;
      if (Math.abs(target.x - at.x) + Math.abs(target.y - at.y) > 0.5) frame = requestAnimationFrame(draw);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const row = (event.target as Element).closest<HTMLElement>("[data-card]");
      const name = row?.dataset.card && keys.current.includes(row.dataset.card) ? row.dataset.card : null;
      const width = el.offsetWidth;
      const right = event.clientX + 24 + width < window.innerWidth - 16;
      target.x = right ? event.clientX + 24 : event.clientX - 24 - width;
      target.y = Math.min(Math.max(12, event.clientY - el.offsetHeight / 2), window.innerHeight - el.offsetHeight - 12);
      if (!shown && name) {
        // Appears where the pointer is, then trails it.
        at.x = target.x;
        at.y = target.y;
        el.style.translate = `${at.x}px ${at.y}px`;
        shown = true;
      }
      setKey(name);
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const onLeave = () => {
      shown = false;
      setKey(null);
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("click", onLeave);
    window.addEventListener("scroll", onLeave, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("click", onLeave);
      window.removeEventListener("scroll", onLeave);
    };
  }, [withCards]);

  // Slow motion: Shift held over the projects.
  useEffect(() => {
    if (!slowEgg) return;
    const root = document.documentElement;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Shift") return;
      if (event.type === "keyup") delete root.dataset.slow;
      else if (list.current?.matches(":hover")) {
        root.dataset.slow = "";
        found("slow");
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, [slowEgg]);

  const content = key && cards ? cards[key] : null;

  return (
    <>
      <ul
        ref={list}
        className="rows"
        onPointerOver={(event) => {
          if (event.pointerType !== "mouse") return;
          light((event.target as Element).closest<HTMLElement>(".row"));
          if (slowEgg && event.shiftKey) {
            document.documentElement.dataset.slow = "";
            found("slow");
          }
        }}
        onPointerLeave={() => light(null)}
      >
        <li ref={highlight} className="row-highlight" aria-hidden="true" />
        {children}
      </ul>
      {cards && (
        <div ref={card} className="pointer-card" data-open={content ? "" : undefined} aria-hidden="true">
          <div className="pointer-card-media">
            {Object.entries(cards).map(([name, c]) => (
              <div key={name} style={{ opacity: name === key ? 1 : 0 }}>
                {c.media}
              </div>
            ))}
          </div>
          {content && <div className="px-2 pt-2.5 pb-1.5 text-[14px] leading-5">{content.body}</div>}
        </div>
      )}
    </>
  );
}
