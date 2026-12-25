"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { found, peekChat } from "@/components/eggs/registry";

/**
 * "Outside of work, I enjoy …", each hobby with a faint dotted underline and a small act when pointed
 * at (or focused, or tapped on a phone):
 * - meeting people: a hand-drawn arrow swings out from the words and curls up under my contact links,
 *   and "say hi!" writes itself beside them, while the chat launcher's face makes heart eyes;
 * - hiking: the letters rise into a hill and a flag is planted on the top;
 * - cricket: a ball is bowled along the word, bounces once and knocks the last letter back like a stump;
 * - anything else: the letters hop one after another.
 * Pointing at every hobby finds the Hobbies egg.
 */

type Kind = "people" | "hiking" | "cricket" | "hop";

function kindOf(hobby: string): Kind {
  if (/people|meet|friends|chat/i.test(hobby)) return "people";
  if (/hik|trek|mountain|climb/i.test(hobby)) return "hiking";
  if (/cricket/i.test(hobby)) return "cricket";
  return "hop";
}

export function Hobbies({ hobbies, order }: { hobbies: string[]; order: number }) {
  const seen = useRef(new Set<number>());
  if (!hobbies.length) return null;
  // The arrow leaves from the hobby about meeting people, or from the first if none is.
  const kinds = hobbies.map(kindOf);
  const arrowAt = Math.max(0, kinds.indexOf("people"));

  function saw(i: number) {
    seen.current.add(i);
    if (seen.current.size === hobbies.length) found("hobbies");
  }

  return (
    <p className="arrive" style={{ "--i": order } as React.CSSProperties}>
      Outside of work, I enjoy{" "}
      {hobbies.map((hobby, i) => (
        <Fragment key={hobby}>
          {i > 0 && (i === hobbies.length - 1 ? " and " : ", ")}
          <Hobby text={hobby} kind={i === arrowAt ? "people" : kinds[i] === "people" ? "hop" : kinds[i]} onSeen={() => saw(i)} />
        </Fragment>
      ))}
      .
    </p>
  );
}

function Hobby({ text, kind, onSeen }: { text: string; kind: Kind; onSeen: () => void }) {
  const word = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(false);
  const start = () => {
    setOn(true);
    onSeen();
    if (kind === "people") peekChat("love");
  };
  const stop = () => {
    setOn(false);
    if (kind === "people") peekChat(null);
  };
  // A tap has no "pointer left", so what it starts ends by itself.
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const n = [...text].length;

  return (
    <span
      ref={word}
      className="hobby"
      tabIndex={0}
      data-kind={kind}
      data-on={on ? "" : undefined}
      onPointerEnter={(event) => event.pointerType === "mouse" && start()}
      onPointerLeave={(event) => event.pointerType === "mouse" && stop()}
      onPointerUp={(event) => {
        if (event.pointerType === "mouse") return;
        window.clearTimeout(timer.current);
        if (on) return stop();
        start();
        timer.current = window.setTimeout(stop, 3200);
      }}
      onFocus={start}
      onBlur={stop}
    >
      {kind === "people" ? (
        text
      ) : (
        <>
          <span className="sr-only">{text}</span>
          <span className="hobby-letters" aria-hidden="true" style={{ "--n": n } as React.CSSProperties}>
            {[...text].map((letter, k) => (
              <span
                key={k}
                className="hobby-letter"
                style={{ "--i": k, "--hill": Math.sin((Math.PI * (k + 0.5)) / n).toFixed(3) } as React.CSSProperties}
              >
                {letter === " " ? " " : letter}
              </span>
            ))}
            {on && kind === "hiking" && <Flag />}
            {on && kind === "cricket" && <Ball />}
          </span>
        </>
      )}
      {kind === "people" && <SayHi on={on} from={word} />}
    </span>
  );
}

/** A small pennant on a pole, planted on the top of the hill. */
function Flag() {
  return (
    <svg className="hobby-flag" viewBox="0 0 14 18" aria-hidden="true">
      <path d="M2.5 17V1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path className="hobby-flag-cloth" d="M3 2h8.5l-2.2 3 2.2 3H3z" />
    </svg>
  );
}

/** A red cricket ball with its seam. */
function Ball() {
  return (
    <span className="hobby-ball" aria-hidden="true">
      <svg viewBox="0 0 12 12">
        <circle cx="6" cy="6" r="5.5" fill="#c8362f" />
        <circle cx="4.4" cy="4" r="1.6" fill="#fff" opacity="0.28" />
        <path d="M3.2 1.6c1.6 2.6 1.6 6.2 0 8.8M5 1c1.6 3 1.6 7 0 10" fill="none" stroke="#f6e3c8" strokeWidth="0.6" strokeDasharray="0.9 0.7" />
      </svg>
    </span>
  );
}

// ---------- "say hi!" ----------

type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };

/**
 * The arrow from the words up to the contact links, over the whole page (a portal, so no section's
 * filter or transform can trap it). It follows the links while it shows, since they stay at the top as
 * the page scrolls, and fades out when you move on.
 */
function SayHi({ on, from }: { on: boolean; from: React.RefObject<HTMLSpanElement | null> }) {
  const [shown, setShown] = useState(false);
  const [path, setPath] = useState<ReturnType<typeof sayHiPath> | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (on) setShown(true);
  }, [on]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!shown) return;
    let frame = 0;
    const measure = () => {
      const words = from.current?.getBoundingClientRect();
      const contacts = document.querySelector("[data-contacts]")?.getBoundingClientRect();
      const column = from.current?.closest("main")?.getBoundingClientRect();
      setPath(words && contacts && column && contacts.width > 0 ? sayHiPath(words, contacts, column, window.innerWidth) : null);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [shown, from]);

  if (!shown || !path) return null;
  return createPortal(
    <svg
      className="say-hi"
      aria-hidden="true"
      data-leaving={on ? undefined : ""}
      onAnimationEnd={(event) => {
        if (event.animationName === "say-hi-out") setShown(false);
      }}
    >
      <path className="say-hi-line" d={path.line} pathLength={1} />
      <path className="say-hi-head" d={path.head} pathLength={1} />
      <text className="say-hi-text" x={path.text.x} y={path.text.y} textAnchor={path.text.anchor} transform={`rotate(-6 ${path.text.x} ${path.text.y})`}>
        say hi!
      </text>
    </svg>,
    document.body,
  );
}

const r = (value: number) => Math.round(value * 10) / 10;

/**
 * The arrow's shape, in viewport pixels. It leaves from under the end of the words, sags below the
 * line, sweeps out into the margin right of the column in one long curve, and climbs back in to end
 * just under the contact links, with an open head pointing up at them. "say hi!" sits in the margin
 * beside the head; on a narrow screen the sweep stays on screen and the words go above the links, or
 * under the head once the links have docked at the top.
 */
function sayHiPath(words: Box, contacts: Box, column: Box, viewport: number) {
  const sx = words.right - Math.min(26, words.width * 0.3);
  const sy = words.bottom + 5;
  const ex = contacts.left + contacts.width * 0.62;
  const ey = contacts.bottom + 7;
  const edge = Math.max(words.right, contacts.right, column.right);
  const roomy = viewport - edge > 120;
  const gutter = Math.min(edge + 64, viewport - 14);

  // Two curves joined smoothly at the widest point of the sweep.
  const mid = { x: gutter, y: sy - Math.max(70, (sy - ey) * 0.42) };
  const c1 = { x: sx + (gutter - sx) * 0.6, y: sy + 44 };
  const c2 = { x: gutter + 2, y: sy + 2 };
  const c3 = { x: gutter - 2, y: mid.y - (mid.y - ey) * 0.55 };
  const c4 = { x: ex + Math.min(60, (gutter - ex) * 0.55), y: ey + 26 };
  const line = `M ${r(sx)} ${r(sy)} C ${r(c1.x)} ${r(c1.y)}, ${r(c2.x)} ${r(c2.y)}, ${r(mid.x)} ${r(mid.y)} C ${r(c3.x)} ${r(c3.y)}, ${r(c4.x)} ${r(c4.y)}, ${r(ex)} ${r(ey)}`;

  // The head points along the curve's last tangent; one wing a touch longer, as a hand would draw it.
  const angle = Math.atan2(ey - c4.y, ex - c4.x);
  const wing = (turn: number, length: number) => {
    const a = angle + Math.PI + turn;
    return `${r(ex + Math.cos(a) * length)} ${r(ey + Math.sin(a) * length)}`;
  };
  const head = `M ${wing(-0.52, 10)} L ${r(ex)} ${r(ey)} L ${wing(0.48, 8.5)}`;

  const text = roomy
    ? { x: r(Math.max(contacts.right + 16, ex + 34)), y: r(ey + 34), anchor: "start" as const }
    : contacts.top > 44
      ? { x: r(contacts.right - 12), y: r(contacts.top - 1), anchor: "end" as const }
      : { x: r(ex - 14), y: r(ey + 30), anchor: "end" as const };
  return { line, head, text };
}
