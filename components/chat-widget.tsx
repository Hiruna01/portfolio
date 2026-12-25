"use client";

import { ChevronRight, Plus, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { finePointer, found } from "@/components/eggs/registry";
import AIOrbFace, { type Pose } from "@/components/smoothui/ai-orb-face";
import type { ChatEvent, Item, UiBlock } from "@/lib/types";
import { ChatResults } from "./chat-blocks";
import { Markdown } from "./markdown";
import { MicButton } from "./mic-button";
import { PromptInput } from "./ui/prompt-input";

type Turn = {
  id: number;
  question: string;
  steps: string[];
  answer: string;
  blocks: UiBlock[];
  followups: string[];
  sources: Item[];
  error?: string;
  pending: boolean;
};

const STORAGE_KEY = "chat-turns";
/** Questions that try to talk the agent out of its instructions find an egg. The agent still answers. */
const INJECTION = /ignore (all |your |previous |the |any )*(instructions|prompt|rules)|system prompt|jailbreak|you are now|developer mode/i;
/** Thanks and kind words get heart eyes in the header once the answer is in. */
const KIND = /\b(thanks?|thank you|thx|ty|love|awesome|amazing|great|cool|nice|impressive|brilliant)\b/i;
/** Where each kind of result lives on the home page, for "Show on page". */
const SECTION: Record<string, string> = { projects: "projects", articles: "writing", content: "content" };

type Props = { name: string; suggestions: string[]; enabled: boolean };

/**
 * The agent, as a small launcher in the bottom-right corner that opens a chat panel (full screen on a
 * phone). Press / or Cmd+K to open it, Escape to close. Answers stream from /api/chat as
 * newline-delimited events (ChatEvent in lib/types.ts); results render as compact rows, and on the home
 * page "Show on page" scrolls to them and lights them up.
 */
export function ChatWidget({ name, suggestions, enabled }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [demo, setDemo] = useState(false);
  const [restored, setRestored] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const busy = turns.some((t) => t.pending);
  const started = turns.length > 0;
  const first = name.split(" ")[0];

  // The launcher's face: it watches the pointer, gets excited when the pointer or focus reaches the
  // button, takes a mood from the page (chat:peek), and keeps thinking (then speaking) if the panel is
  // closed while an answer is coming.
  const [near, setNear] = useState(false);
  // Something on the page that opens the chat ("ask it anything") wakes the launcher while pointed at.
  const [mood, setMood] = useState<"excited" | "love" | null>(null);
  useEffect(() => {
    const onPeek = (event: Event) => setMood((event as CustomEvent<"excited" | "love" | null>).detail ?? null);
    window.addEventListener("chat:peek", onPeek);
    return () => window.removeEventListener("chat:peek", onPeek);
  }, []);
  const streaming = turns.some((t) => t.pending && t.answer);
  const launcherPose: Pose = mood ?? (near ? "excited" : streaming ? "speaking" : busy ? "thinking" : "idle");

  // The header's face acts out the turn: listening while you type, thinking, speaking as the answer
  // streams, then pleased (or stuck, after an error) for a moment before it rests.
  const [outcome, setOutcome] = useState<"done" | "blocked" | "love" | null>(null);
  const outcomeTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(outcomeTimer.current), []);
  const headerPose: Pose = streaming ? "speaking" : busy ? "thinking" : (outcome ?? (input.trim() ? "listening" : "idle"));

  // The conversation survives moving between pages within the same tab.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) setTurns((JSON.parse(saved) as Turn[]).map((t) => ({ ...t, blocks: t.blocks ?? [], followups: t.followups ?? [], pending: false })));
    } catch {}
    setRestored(true);
    return () => abortRef.current?.abort();
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(turns.filter((t) => !t.pending)));
    } catch {}
  }, [turns, restored]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [turns, open]);

  // Other parts of the page know the panel is open (the screensaver waits, Z does nothing).
  useEffect(() => {
    const root = document.documentElement;
    if (open) root.dataset.chat = "";
    else delete root.dataset.chat;
  }, [open]);

  // On a phone the panel fills the part of the screen above the keyboard. iOS slides the page up behind
  // the keyboard instead of shrinking it, so the size comes from the visual viewport (`.chat-panel`).
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const view = window.visualViewport;
    const panel = panelRef.current;
    if (!open || !view || !panel) return;
    const fit = () => {
      if (view.scale > 1.01) return; // zoomed in by the reader
      panel.style.setProperty("--view-top", `${view.offsetTop}px`);
      panel.style.setProperty("--view-height", `${view.height}px`);
      panel.toggleAttribute("data-keyboard", document.documentElement.clientHeight - view.height > 120);
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, [open]);

  // Once the page is scrolled, a phone's launcher shrinks to its face, so it covers less of the rows (globals.css).
  useEffect(() => {
    const root = document.documentElement;
    const onScroll = () => root.toggleAttribute("data-scrolled", window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // On a touch screen the field waits for a tap: focusing it would raise the keyboard over the suggestions and answers.
  const focusField = useCallback(() => {
    if (finePointer()) inputRef.current?.focus();
  }, []);
  const show = useCallback(() => {
    setOpen(true);
    window.setTimeout(focusField, 60);
  }, [focusField]);
  const hide = useCallback(() => {
    setOpen(false);
    launcherRef.current?.focus();
  }, []);

  function patch(id: number, change: (turn: Turn) => Turn) {
    setTurns((all) => all.map((t) => (t.id === id ? change(t) : t)));
  }

  async function ask(raw: string) {
    const question = raw.trim();
    if (!question || busy || !enabled) return;
    setInput("");
    if (INJECTION.test(question)) found("inject");

    const id = Date.now();
    window.clearTimeout(outcomeTimer.current);
    setOutcome(null);
    let failed = false;
    const history = turns
      .filter((t) => t.answer && !t.error)
      .flatMap((t) => [
        { role: "user" as const, content: t.question },
        { role: "assistant" as const, content: t.answer },
      ]);
    setTurns((all) => [...all, { id, question, steps: [], answer: "", blocks: [], followups: [], sources: [], pending: true }]);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...history, { role: "user", content: question }] }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "The agent could not answer that. Try again.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line) continue;
          const event = JSON.parse(line) as ChatEvent;
          if (event.t === "step") patch(id, (t) => ({ ...t, steps: [...t.steps, event.label] }));
          else if (event.t === "text") patch(id, (t) => ({ ...t, answer: t.answer + event.d }));
          else if (event.t === "clear") patch(id, (t) => ({ ...t, answer: "" }));
          else if (event.t === "ui") patch(id, (t) => ({ ...t, blocks: [...t.blocks, event.block] }));
          else if (event.t === "followups") patch(id, (t) => ({ ...t, followups: event.questions }));
          else if (event.t === "sources") patch(id, (t) => ({ ...t, sources: event.items }));
          else if (event.t === "error") {
            failed = true;
            patch(id, (t) => ({ ...t, error: event.message }));
          }
          else if (event.t === "demo") setDemo(true);
        }
      }
    } catch (err) {
      failed = true;
      if (controller.signal.aborted) {
        patch(id, (t) => (t.answer.trim() || t.blocks.length ? t : { ...t, error: "Stopped." }));
      } else {
        const message = err instanceof Error && err.message ? err.message : "The agent could not answer that. Try again.";
        patch(id, (t) => ({ ...t, error: message }));
      }
    } finally {
      patch(id, (t) => ({ ...t, answer: t.answer.trim(), pending: false }));
      setOutcome(failed ? "blocked" : KIND.test(question) ? "love" : "done");
      outcomeTimer.current = window.setTimeout(() => setOutcome(null), 2200);
      focusField();
    }
  }
  const askRef = useRef(ask);
  useEffect(() => {
    askRef.current = ask;
  });

  // Opened from anywhere on the page ("ask it anything" in the intro), optionally with a question.
  useEffect(() => {
    const onOpen = (event: Event) => {
      show();
      const question = (event as CustomEvent<string | undefined>).detail;
      if (question) askRef.current(question);
    };
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (!typing && !document.querySelector(".saver") && (event.key === "/" || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k"))) {
        event.preventDefault();
        show();
      }
      // Escape clears the field first (PromptInput), then closes the panel.
      if (event.key === "Escape" && document.documentElement.dataset.chat !== undefined && !document.querySelector("dialog[open], .eggs-panel")) {
        if (target instanceof HTMLTextAreaElement && target.value) return;
        hide();
      }
    };
    window.addEventListener("chat:open", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("chat:open", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, [show, hide]);

  function reset() {
    abortRef.current?.abort();
    setTurns([]);
    focusField();
  }

  function showOnPage(blocks: UiBlock[]) {
    const ids = blocks.flatMap((b) => ("items" in b ? b.items.map((item) => item.id) : []));
    const kind = blocks.find((b) => SECTION[b.kind])?.kind;
    if (!kind) return;
    if (window.innerWidth <= 640) setOpen(false);
    // After the panel has closed: on a phone the page behind it cannot scroll while it is open.
    window.setTimeout(() => document.getElementById(SECTION[kind])?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    const rows = ids.map((id) => document.querySelector<HTMLElement>(`.row[data-id="${CSS.escape(id)}"]`)).filter((row): row is HTMLElement => !!row);
    rows.forEach((row) => (row.dataset.lit = ""));
    window.setTimeout(() => rows.forEach((row) => delete row.dataset.lit), 2600);
  }

  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={show}
        onPointerEnter={() => setNear(true)}
        onPointerLeave={() => setNear(false)}
        onFocus={(event) => event.target.matches(":focus-visible") && setNear(true)}
        onBlur={() => setNear(false)}
        aria-expanded={open}
        aria-controls="chat-panel"
        data-peek={mood === "excited" ? "" : undefined}
        className={`chat-launcher fixed right-5 bottom-5 z-40 flex h-12 cursor-pointer items-center gap-2.5 rounded-full bg-raise pr-2.5 pl-1.5 text-[14.5px] font-medium text-strong ${
          open ? "pointer-events-none scale-90 opacity-0" : ""
        }`}
      >
        <AIOrbFace size={36} pose={launcherPose} className="chat-orb" />
        <span className="chat-launcher-words">Ask {first}</span>
        <kbd className="rounded-md px-1.5 py-1 font-mono text-[11px] leading-none font-medium text-soft shadow-[inset_0_0_0_1px_var(--line)] max-sm:hidden">/</kbd>
      </button>

      <section
        ref={panelRef}
        id="chat-panel"
        role="dialog"
        aria-label={`Ask ${first}`}
        aria-modal="false"
        data-open={open ? "" : undefined}
        className="chat-panel fixed right-5 bottom-5 z-50 flex h-[min(620px,calc(100dvh-40px))] w-[392px] flex-col rounded-[20px] bg-raise shadow-[var(--shadow-float)]"
      >
        <div className="flex items-center gap-2.5 border-b border-line py-3 pr-2.5 pl-3.5">
          <AIOrbFace size={30} pose={open ? headerPose : "idle"} gaze={open} className="chat-orb" />
          <div className="leading-tight">
            <b className="block text-[14.5px] font-medium text-strong">Ask {first}</b>
            <span className="text-[12.5px] text-soft">Answers from this site</span>
          </div>
          <div className="ml-auto flex gap-0.5">
            {started && (
              <button type="button" onClick={reset} className="contact-icon cursor-pointer" aria-label="New chat" title="New chat">
                <Plus className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={hide} className="contact-icon cursor-pointer" aria-label="Close" title="Close (esc)">
              <X className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div ref={logRef} className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-3.5 pt-4 pb-2" aria-live="polite">
          {!started ? (
            <div className="mt-auto mb-1">
              <h3 className="text-[20px] leading-tight font-medium tracking-[-0.01em] text-strong">Ask me about my work.</h3>
              <p className="mt-1.5 mb-3.5 text-[14px] leading-[1.55]">
                {enabled
                  ? "I answer from the projects, writing and videos on this site, and show you where to look."
                  : "The agent is switched off right now. Everything is still on the page."}
              </p>
              {enabled && (
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((suggestion) => (
                    <Pill key={suggestion} onClick={() => ask(suggestion)}>
                      {suggestion}
                    </Pill>
                  ))}
                </div>
              )}
            </div>
          ) : (
            turns.map((turn, index) => (
              <div key={turn.id} className="flex flex-col gap-2">
                <p className="max-w-[85%] self-end rounded-[14px_14px_4px_14px] bg-chip px-3 py-2 text-[14.5px] leading-normal text-strong">{turn.question}</p>
                <div className="text-[14.5px] leading-[1.6]">
                  <Steps steps={turn.steps} working={turn.pending && !turn.answer} />
                  {turn.answer && (
                    <div className="text-strong">
                      <Markdown>{turn.answer}</Markdown>
                    </div>
                  )}
                  {turn.error && (
                    <p className="text-strong" role="alert">
                      {turn.error}
                    </p>
                  )}
                  {turn.blocks.length > 0 && (
                    <div className="mt-2.5">
                      {pathname === "/" && turn.blocks.some((b) => SECTION[b.kind]) && (
                        <div className="flex items-center justify-end px-1 pb-1">
                          <button type="button" onClick={() => showOnPage(turn.blocks)} className="cursor-pointer text-[12.5px] text-soft transition-colors hover:text-accent">
                            Show on page ↓
                          </button>
                        </div>
                      )}
                      <ChatResults blocks={turn.blocks} />
                    </div>
                  )}
                  {turn.sources.length > 0 && (
                    <p className="mt-2 text-[12.5px] text-soft">
                      From{" "}
                      {turn.sources.map((source, i) => (
                        <span key={source.id}>
                          {i > 0 && ", "}
                          <a href={source.href} className="dotted text-body">
                            {source.title}
                          </a>
                        </span>
                      ))}
                    </p>
                  )}
                  {!busy && index === turns.length - 1 && turn.followups.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {turn.followups.map((followup) => (
                        <Pill key={followup} onClick={() => ask(followup)}>
                          {followup}
                        </Pill>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-3 pt-1.5 pb-3">
          <PromptInput
            value={input}
            onChange={setInput}
            onSend={ask}
            onStop={() => abortRef.current?.abort()}
            busy={busy}
            disabled={!enabled}
            inputRef={inputRef}
            placeholder={!enabled ? "The agent is switched off right now" : started ? "Ask a follow-up" : "Ask about my work"}
            controls={<MicButton value={input} onText={setInput} disabled={!enabled || busy} />}
          />
          {demo && <p className="mt-2 text-center font-mono text-[11px] text-soft">Demo mode: no API key is set, so answers come from a search and a template.</p>}
        </div>
      </section>
    </>
  );
}

function Pill({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cursor-pointer rounded-full px-[11px] py-2 text-left max-sm:px-3.5 max-sm:py-3 text-[13.5px] leading-none text-strong shadow-[inset_0_0_0_1px_var(--line)] transition-[background-color,box-shadow] hover:bg-hover hover:shadow-[inset_0_0_0_1px_var(--dot)]"
    >
      {children}
    </button>
  );
}

/** While the agent works, its current step on one line; afterwards the steps fold into "Answered in N steps". */
function Steps({ steps, working }: { steps: string[]; working: boolean }) {
  if (working) {
    return (
      <p className="mb-1.5 flex items-center gap-2 font-mono text-xs text-soft">
        <span className="size-[5px] shrink-0 animate-pulse rounded-full bg-accent" aria-hidden="true" />
        {steps.length ? steps[steps.length - 1] : "thinking"}
      </p>
    );
  }
  if (steps.length === 0) return null;
  return (
    <details className="group mb-1.5 font-mono text-xs text-soft">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 transition-colors hover:text-strong [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-3 transition-transform group-open:rotate-90" strokeWidth={2} aria-hidden="true" />
        Answered in {steps.length} {steps.length === 1 ? "step" : "steps"}
      </summary>
      <ul className="mt-1 pl-4">
        {steps.map((step, i) => (
          <li key={i} className="py-px">
            {step}
          </li>
        ))}
      </ul>
    </details>
  );
}
