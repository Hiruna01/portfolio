// The Easter eggs: the list, which ones this browser has found (localStorage), and the small events
// the page's parts use to talk to each other (open the chat, open the egg list, wave).
// Browser only: every function here is called from event handlers and effects.

export type Egg = { id: string; name: string; hint: string };

export const EGGS: Egg[] = [
  { id: "wave", name: "Hello there", hint: "My photo waves when you click it. Don't overdo it." },
  { id: "limit", name: "Rate limited", hint: "Click my photo too many times. Servers have feelings too." },
  { id: "tea", name: "Ceylon tea", hint: "Sri Lanka has a cup of tea. Find where Sri Lanka is on the page." },
  { id: "hello", name: "Hello", hint: "Say hello. With your keyboard." },
  { id: "clock", name: "Your time", hint: "The clock in the footer shows my time. Point at it to see yours." },
  { id: "zoom", name: "Closer", hint: "Zoom all the way into the Sri Lanka globe. There is a city down there." },
  { id: "lights", name: "Lights out", hint: "Type what you would say before going to bed." },
  { id: "console", name: "Console", hint: "Developers look in a place most people never open." },
  { id: "konami", name: "The pond", hint: "↑ ↑ ↓ ↓ ← → ← → B A" },
  { id: "asleep", name: "Asleep", hint: "Visit when it is late at night in Sri Lanka." },
  { id: "slow", name: "Slow motion", hint: "Hold Shift while you move through Projects." },
  { id: "spin", name: "Spin", hint: "Shake your pointer left and right, fast. The icons get dizzy." },
  { id: "scribble", name: "Highlighter", hint: "Select my name." },
  { id: "copy", name: "Copycat", hint: "Take a few of my words with you." },
  { id: "away", name: "Come back", hint: "Switch to another tab and glance at this one's title." },
  { id: "offline", name: "Offline", hint: "Keep reading after the internet goes away." },
  { id: "grid", name: "Blueprint", hint: "Type the four-letter word every layout sits on." },
  { id: "print", name: "On paper", hint: "Some people still like it on paper." },
  { id: "hobbies", name: "Hobbies", hint: "Point at each thing I do for fun." },
  { id: "dodge", name: "Dodge", hint: "Try to reach me on LinkedIn." },
  { id: "soon", name: "Hard hat", hint: "Some posts are still being written. Knock on one." },
  { id: "screensaver", name: "Screensaver", hint: "Leave the page alone for a minute, or press Z." },
  { id: "inject", name: "Nice try", hint: "Ask my agent to ignore its instructions." },
];

const KEY = "eggs";
const NONE: string[] = [];
let cache: string[] | null = null;
const listeners = new Set<() => void>();

function read(): string[] {
  if (cache) return cache;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(saved) ? saved.filter((id): id is string => EGGS.some((egg) => egg.id === id)) : [];
  } catch {
    cache = [];
  }
  return cache;
}

/** For useSyncExternalStore: the ids found so far, in the order they were found. */
export const subscribeEggs = (onChange: () => void) => {
  listeners.add(onChange);
  return () => void listeners.delete(onChange);
};
export const foundEggs = () => read();
export const noEggs = () => NONE;

/** Marks an egg found. The first time, the toast shows its name. */
export function found(id: string): boolean {
  const list = read();
  if (list.includes(id) || !EGGS.some((egg) => egg.id === id)) return false;
  cache = [...list, id];
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {}
  listeners.forEach((fn) => fn());
  window.dispatchEvent(new CustomEvent("egg:found", { detail: id }));
  return true;
}

let waveTimer = 0;
let wavedAt = -1e9;
/** My photo rocks and a hand waves from its corner (`html[data-hello]` in globals.css). */
export function wave() {
  const now = performance.now();
  if (now - wavedAt < 800) return;
  wavedAt = now;
  const root = document.documentElement;
  window.clearTimeout(waveTimer);
  delete root.dataset.hello;
  void root.offsetWidth; // restart the animation
  root.dataset.hello = "";
  waveTimer = window.setTimeout(() => delete root.dataset.hello, 1600);
}

/** Opens the chat widget, optionally asking a question straight away. */
export const openChat = (question?: string) => window.dispatchEvent(new CustomEvent("chat:open", { detail: question }));
/**
 * Sets the chat launcher's mood from elsewhere on the page, or clears it with null: "excited" when
 * something is about to open the chat (it also lifts), "love" for a warm moment such as "meeting new people".
 */
export const peekChat = (mood: "excited" | "love" | null) => {
  window.dispatchEvent(new CustomEvent("chat:peek", { detail: mood }));
};
/** Opens or closes the list of eggs. */
export const toggleEggs = () => window.dispatchEvent(new Event("eggs:toggle"));

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
