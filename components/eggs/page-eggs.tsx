"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState } from "react";
import { PondCanvas } from "@/components/koi/pond-canvas";
import type { PondSettings } from "@/lib/schemas";
import { found, prefersReducedMotion, toggleEggs, wave } from "./registry";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const GOODNIGHT = ["goodnight", "good night", "lights out", "night night"];
const IDLE_MS = 60_000;

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/**
 * The Easter eggs that belong to the whole page rather than one part of it: typed words, the Konami
 * code, a shaken pointer, a selected name, copying, leaving the tab, going offline, printing, the
 * console and the screensaver. Each finds its egg in the registry.
 */
export function PageEggs({ pond, name, photo }: { pond: PondSettings; name: string; photo: string }) {
  const [koi, setKoi] = useState(false);
  const [lights, setLights] = useState(false);
  const [grid, setGrid] = useState(false);
  const [saver, setSaver] = useState(false);
  const [strokes, setStrokes] = useState<DOMRect[]>([]);
  const lightsRef = useRef<HTMLDivElement>(null);
  const wake = useCallback(() => setSaver(false), []);

  // Typed words, the Konami code, and Z.
  useEffect(() => {
    let buffer = "";
    let konami = 0;
    const onKey = (event: KeyboardEvent) => {
      if (typing(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      konami = key === KONAMI[konami] ? konami + 1 : key === KONAMI[0] ? 1 : 0;
      if (konami === KONAMI.length) {
        konami = 0;
        found("konami");
        setKoi((on) => !on);
      }
      if (event.key.length !== 1) return;
      buffer = (buffer + event.key.toLowerCase()).slice(-12);
      const said = (word: string) => buffer.endsWith(word);
      if (said("hello")) {
        buffer = "";
        wave();
        found("hello");
      } else if (said("eggs")) {
        buffer = "";
        toggleEggs();
      } else if (said("grid")) {
        buffer = "";
        found("grid");
        setGrid((on) => !on);
      } else if (GOODNIGHT.some(said)) {
        buffer = "";
        found("lights");
        setLights((on) => !on);
      } else if (key === "z" && !document.documentElement.dataset.chat && !document.querySelector("dialog[open]")) {
        setSaver(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The blueprint grid outlines every block.
  useEffect(() => {
    const root = document.documentElement;
    if (grid) root.dataset.grid = "";
    else delete root.dataset.grid;
    return () => void delete root.dataset.grid;
  }, [grid]);

  // Lights out: a torch follows the pointer.
  useEffect(() => {
    if (!lights) return;
    const move = (event: PointerEvent) => {
      lightsRef.current?.style.setProperty("--x", `${event.clientX}px`);
      lightsRef.current?.style.setProperty("--y", `${event.clientY}px`);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [lights]);

  // Shake the pointer left and right and every icon spins.
  useEffect(() => {
    let samples: { t: number; x: number }[] = [];
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const now = event.timeStamp;
      samples.push({ t: now, x: event.clientX });
      samples = samples.filter((s) => now - s.t < 900);
      let dir = 0;
      let extreme = samples[0].x;
      let turns = 0;
      for (const { x } of samples) {
        if (!dir) {
          if (Math.abs(x - extreme) >= 24) {
            dir = Math.sign(x - extreme);
            extreme = x;
          }
          continue;
        }
        if ((x - extreme) * dir > 0) extreme = x;
        else if ((extreme - x) * dir >= 24) {
          turns++;
          dir = -dir;
          extreme = x;
        }
      }
      if (turns < 4) return;
      samples = [];
      found("spin");
      document.querySelectorAll<HTMLElement>(".mark").forEach((mark) => {
        delete mark.dataset.spin;
        void mark.offsetWidth;
        mark.dataset.spin = "";
        mark.addEventListener("animationend", () => delete mark.dataset.spin, { once: true });
      });
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  // Select my name: a highlighter stroke over exactly the selected letters.
  useEffect(() => {
    const root = document.documentElement;
    const onSelect = () => {
      const selection = document.getSelection();
      const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
      const name = document.querySelector(".identity-name");
      const node = range?.commonAncestorContainer;
      const inName = !!range && !selection!.isCollapsed && !!name && !!node && name.contains(node.nodeType === 3 ? node.parentNode : node);
      if (!inName) {
        delete root.dataset.scribble;
        setStrokes((s) => (s.length ? [] : s));
        return;
      }
      root.dataset.scribble = "";
      setStrokes([...range!.getClientRects()]);
      found("scribble");
    };
    const onScroll = () => {
      if (root.dataset.scribble !== undefined) document.getSelection()?.removeAllRanges();
    };
    document.addEventListener("selectionchange", onSelect);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("selectionchange", onSelect);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Copying words, leaving the tab, losing the connection, printing, and the console.
  useEffect(() => {
    const root = document.documentElement;
    const onCopy = () => {
      if (document.getSelection()?.toString().trim()) found("copy");
    };
    let awayAt = 0;
    let title = document.title;
    const onVisibility = () => {
      if (document.hidden) {
        awayAt = performance.now();
        title = document.title;
        document.title = "Come back, the agent is still here";
        return;
      }
      document.title = title;
      if (performance.now() - awayAt > 1500) found("away");
    };
    const offline = () => {
      root.dataset.offline = "";
      found("offline");
    };
    const online = () => delete root.dataset.offline;
    const print = () => found("print");
    document.addEventListener("copy", onCopy);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    window.addEventListener("beforeprint", print);

    const egg = () => {
      found("console");
      return "Found it. Ask the agent how it works.";
    };
    Object.assign(console, { egg });
    console.log("%cHi, fellow developer.", "font: 600 15px sans-serif; color: #2a6ff0");
    console.log(
      "This site is agent-first: the chat in the corner is a LangGraph agent on Claude, reading the site's own content through read-only tools.\nType console.egg() to claim your egg.",
    );

    return () => {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      window.removeEventListener("beforeprint", print);
      if (document.hidden) document.title = title;
    };
  }, []);

  // The screensaver: after a minute alone, or Z.
  useEffect(() => {
    let timer = 0;
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!document.hidden && !document.documentElement.dataset.chat && !document.querySelector("dialog[open]")) setSaver(true);
      }, IDLE_MS);
    };
    const events = ["pointermove", "keydown", "scroll", "pointerdown"] as const;
    events.forEach((name) => window.addEventListener(name, reset, { passive: true }));
    reset();
    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, reset));
    };
  }, []);

  return (
    <>
      {koi && <PondCanvas defaults={pond} />}
      {lights && <div ref={lightsRef} className="lights" aria-hidden="true" />}
      {grid && (
        <div className="grid-guides" aria-hidden="true">
          <div className="w-[min(100%-2*clamp(1.25rem,4vw,2rem),40rem)]">
            <span>640 column · 8 px grid · type grid to close</span>
          </div>
        </div>
      )}
      {strokes.length > 0 && (
        <div className="scribble" aria-hidden="true">
          {strokes.map((r, i) => (
            <i key={i} style={{ left: r.left, top: r.top, width: r.width, height: r.height }} />
          ))}
        </div>
      )}
      {saver && <Screensaver name={name} photo={photo} onWake={wake} />}
    </>
  );
}

/** A logo that drifts around a dark screen and changes colour each time it bounces off an edge. */
function Screensaver({ name, photo, onWake }: { name: string; photo: string; onWake: () => void }) {
  const logo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    found("screensaver");
    const el = logo.current;
    if (!el) return;
    const reduced = prefersReducedMotion();
    let x = Math.random() * Math.max(1, window.innerWidth - 240);
    let y = Math.random() * Math.max(1, window.innerHeight - 70);
    let vx = 110;
    let vy = 80;
    let hue = 220;
    let last = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!reduced) {
        x += vx * dt;
        y += vy * dt;
      }
      if (x <= 0 || x + w >= window.innerWidth) {
        vx = -vx;
        x = Math.max(0, Math.min(x, window.innerWidth - w));
        hue = (hue + 67) % 360;
      }
      if (y <= 0 || y + h >= window.innerHeight) {
        vy = -vy;
        y = Math.max(0, Math.min(y, window.innerHeight - h));
        hue = (hue + 67) % 360;
      }
      el.style.translate = `${x}px ${y}px`;
      el.style.setProperty("--h", String(hue));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);

    const bornAt = performance.now();
    const wake = (event: Event) => {
      if (performance.now() - bornAt < 400) return;
      event.preventDefault();
      event.stopPropagation();
      onWake();
    };
    window.addEventListener("keydown", wake, true);
    window.addEventListener("pointerdown", wake, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", wake, true);
      window.removeEventListener("pointerdown", wake, true);
    };
  }, [onWake]);

  return (
    <div className="saver" role="presentation">
      <div ref={logo} className="saver-logo" style={{ "--h": 220 } as React.CSSProperties}>
        <img src={photo} alt="" />
        {name}
      </div>
      <small className="absolute bottom-5 left-1/2 -translate-x-1/2 font-mono text-[11px] text-white/40">click or press a key</small>
    </div>
  );
}
