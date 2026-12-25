"use client";

/* eslint-disable @next/next/no-img-element */
import { Mail } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { found, prefersReducedMotion, wave } from "@/components/eggs/registry";
import { SocialIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/ui/theme-toggle";

type Props = { name: string; role: string; photo: string; email: string; links: { label: string; url: string }[] };

const DODGE_NOTES = ["my GitHub is more up to date", "no really, it's all on GitHub", "fine, go ahead"];

/**
 * My photo, name and role, with the ways to reach me and the theme switch. It sits a little way down
 * the page and, as the page scrolls, slides up into a slim sticky header: the photo shrinks, the role
 * fades out and a soft blur comes up behind it.
 */
export function Identity({ name, role, photo, email, links }: Props) {
  const box = useRef<HTMLElement>(null);
  const avatar = useRef<HTMLButtonElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const nameEl = useRef<HTMLHeadingElement>(null);
  const roleEl = useRef<HTMLParagraphElement>(null);
  const blur = useRef<HTMLDivElement>(null);

  // Docking, driven by the scroll position itself.
  useEffect(() => {
    let frame = 0;
    const dock = () => {
      frame = 0;
      const main = box.current?.parentElement;
      if (!main || !box.current) return;
      // From rest to where it sticks (`.home` and `.identity` in globals.css). With a band of art above
      // it (phones), it only changes over the last stretch, not while the art is still in view.
      const travel = Math.max(1, parseFloat(getComputedStyle(main).paddingTop) - parseFloat(getComputedStyle(box.current).top));
      const stretch = Math.min(travel, 64);
      const p = Math.min(1, Math.max(0, (window.scrollY - travel + stretch) / stretch));
      const e = p * (2 - p);
      avatar.current?.style.setProperty("scale", String(1 - 0.24 * e));
      words.current?.style.setProperty("translate", `${-10 * e}px 0`);
      nameEl.current?.style.setProperty("translate", `0 ${10 * e}px`);
      if (roleEl.current) {
        roleEl.current.style.opacity = String(Math.max(0, 1 - e * 1.8));
        roleEl.current.style.filter = e ? `blur(${e * 3}px)` : "";
      }
      if (blur.current) blur.current.style.opacity = String(e);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(dock);
    };
    dock();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Clicking the photo waves. Seven clicks in five seconds and it answers like a busy API.
  const clicks = useRef<number[]>([]);
  const limitedUntil = useRef(0);
  const [limited, setLimited] = useState(false);
  function onPhoto() {
    const now = performance.now();
    if (now < limitedUntil.current) return;
    clicks.current = clicks.current.filter((t) => now - t < 5000).concat(now);
    if (clicks.current.length >= 7) {
      limitedUntil.current = now + 30_000;
      clicks.current = [];
      setLimited(true);
      window.setTimeout(() => setLimited(false), 3200);
      found("limit");
      return;
    }
    wave();
    found("wave");
  }

  // A handwritten note under the icons.
  const [note, setNote] = useState<{ id: number; text: string } | null>(null);
  const noteTimer = useRef(0);
  function say(text: string) {
    window.clearTimeout(noteTimer.current);
    setNote({ id: Date.now(), text });
    noteTimer.current = window.setTimeout(() => setNote(null), 2000);
  }
  useEffect(() => () => window.clearTimeout(noteTimer.current), []);

  // LinkedIn dodges the pointer twice, swapping places with GitHub.
  const [order, setOrder] = useState(() => links.map((link) => link.label));
  const icons = useRef(new Map<string, HTMLElement>());
  const before = useRef(new Map<string, number>());
  const dodges = useRef(0);
  function dodge(event: React.PointerEvent) {
    if (event.pointerType !== "mouse" || dodges.current > 2) return;
    const github = order.findIndex((label) => label.toLowerCase() === "github");
    const linkedin = order.findIndex((label) => label.toLowerCase() === "linkedin");
    if (github < 0) return;
    say(DODGE_NOTES[dodges.current]);
    if (dodges.current++ === 2) return;
    found("dodge");
    before.current = new Map([...icons.current].map(([label, el]) => [label, el.getBoundingClientRect().left]));
    const next = [...order];
    [next[github], next[linkedin]] = [next[linkedin], next[github]];
    setOrder(next);
  }
  useLayoutEffect(() => {
    if (!before.current.size) return;
    for (const [label, el] of icons.current) {
      const from = before.current.get(label);
      if (from === undefined) continue;
      const dx = from - el.getBoundingClientRect().left;
      if (dx) el.animate([{ translate: `${dx}px 0` }, { translate: "0 0" }], { duration: prefersReducedMotion() ? 1 : 320, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    before.current.clear();
  }, [order]);

  const [copied, setCopied] = useState(false);
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
    } catch {}
    setCopied(true);
    say("copied!");
    window.setTimeout(() => setCopied(false), 1400);
  }

  return (
    <>
      <div ref={blur} className="header-blur" aria-hidden="true" />
      <header ref={box} className="identity">
        <div className="flex min-w-0 flex-1 items-center gap-3 max-sm:gap-2.5">
          <button
            ref={avatar}
            type="button"
            onClick={onPhoto}
            aria-label="Wave hello"
            className="identity-avatar photo relative size-[42px] shrink-0 cursor-pointer"
          >
            <img src={photo} alt="" width={42} height={42} className="size-[42px] object-cover" draggable={false} />
            {limited && <span className="rate-limit">429 · Too many waves. Retry in 30 s</span>}
          </button>
          <div ref={words} className="identity-name-box min-w-0 leading-[20px]">
            <h1 ref={nameEl} className="identity-name truncate text-[15.5px] font-medium text-strong">
              {name}
            </h1>
            <p ref={roleEl} className="truncate text-[15.5px] text-soft">
              {role}
            </p>
          </div>
        </div>
        <nav aria-label="Contact" className="contacts relative flex items-center gap-0.5" data-contacts="">
          <button
            type="button"
            onClick={copyEmail}
            className="contact-icon cursor-pointer"
            style={copied ? { color: "var(--ok)" } : undefined}
            aria-label={`Copy my email address, ${email}`}
            title="Copy email"
          >
            <Mail className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </button>
          {order.map((label) => {
            const link = links.find((l) => l.label === label);
            if (!link) return null;
            const isLinkedIn = label.toLowerCase() === "linkedin";
            return (
              <a
                key={label}
                ref={(el) => {
                  if (el) icons.current.set(label, el);
                  else icons.current.delete(label);
                }}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="contact-icon"
                aria-label={label}
                title={label}
                onPointerEnter={isLinkedIn ? dodge : undefined}
              >
                <SocialIcon label={label} className="size-[15px]" />
              </a>
            );
          })}
          <span className="mx-1.5 h-4 w-px bg-line max-sm:hidden" aria-hidden="true" />
          <ThemeToggle />
          {note && (
            <span key={note.id} className="hand-note" aria-hidden="true">
              {note.text}
            </span>
          )}
        </nav>
      </header>
    </>
  );
}
