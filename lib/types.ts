export type Preview =
  | { kind: "trace"; caption: string; steps: string[] }
  | { kind: "search"; query: string; results: { label: string; score: number }[] }
  | { kind: "bars"; caption: string; values: number[]; verdict: string }
  | { kind: "voice"; top: string; bottom: string }
  | { kind: "diff"; caption: string; removed: string; added: string; notes: string[] }
  | { kind: "curve"; caption: string; note: string }
  | { kind: "image"; src: string; alt: string };

export type ProjectMedia = { kind: "image" | "video"; src: string; caption?: string };

export type Backdrop = "sea" | "cloud" | "moss" | "plum" | "ember" | "dusk";

export type Project = {
  id: string;
  title: string;
  date: string;
  status: "completed" | "in-progress";
  category: string;
  /** The few words beside the title on the home page. The description is for the hover card. */
  tagline?: string;
  description: string;
  /** The full write-up, in limited Markdown. Shown on the project's own page and read by the agent; not shown on cards. */
  details: string;
  /** Pictures and videos for the project's page. */
  media?: ProjectMedia[];
  stack: string[];
  tags: string[];
  links: { live?: string; github?: string };
  preview: Preview;
  /** Window style for animated previews. Ignored for image previews. */
  window: "dark" | "light";
  /** The small square icon beside the title: an upload, or a file in public/icons. */
  icon?: string;
  backdrop: Backdrop;
  featured?: boolean;
  hidden?: boolean;
};

export type Article = {
  id: string;
  title: string;
  date: string;
  readingTime: string;
  summary: string;
  url: string;
  tags: string[];
  /** Still being written: listed as "Soon", without a link, and kept away from the agent. */
  draft?: boolean;
  featured?: boolean;
  hidden?: boolean;
};

export type Post = {
  id: string;
  kind: string;
  title: string;
  platform?: string;
  date?: string;
  meta: string;
  summary: string;
  details?: string;
  thumbnail?: string;
  url: string;
  tags: string[];
  featured?: boolean;
  hidden?: boolean;
};

/** Where I am, for the place card in the intro and the clock in the footer. */
export type Place = { name: string; lat: number; lon: number; timeZone: string; city?: string };

/** One line in the Experience section. */
export type Job = { name: string; role: string; period: string; text: string; url?: string };

export type Profile = {
  name: string;
  /** The line under the name, for example "AI Engineer". */
  role?: string;
  /** Older profiles may still carry initials; they are no longer shown. */
  initials?: string;
  photo?: string;
  tagline: string;
  /**
   * Intro paragraphs. They may name a few things in braces, which the home page turns into cards:
   * {location} for the place, {project:atlas} for a project, {ask:ask it anything} to open the chat.
   */
  intro: string[];
  background: string;
  focus: string[];
  availability: string;
  email: string;
  links: { label: string; url: string }[];
  location?: Place;
  experience?: Job[];
  /** Shown as the last line of the intro. The first one draws an arrow up to the contact links. */
  hobbies?: string[];
};

/** One searchable thing on the site, as the agent and the chat UI see it. */
export type Item = {
  type: "project" | "article" | "content";
  kind: string;
  id: string;
  title: string;
  summary: string;
  href: string;
};

/** Something the agent chose to show under its answer. The server fills these from the database. */
export type UiBlock =
  | { kind: "projects"; items: Project[] }
  | { kind: "articles"; items: Article[] }
  | { kind: "content"; items: Post[] }
  | { kind: "contact"; email: string; availability: string; links: { label: string; url: string }[] };

export type ChatEvent =
  | { t: "step"; label: string }
  | { t: "ui"; block: UiBlock }
  | { t: "followups"; questions: string[] }
  | { t: "text"; d: string }
  | { t: "clear" }
  | { t: "sources"; items: Item[] }
  | { t: "demo" }
  | { t: "error"; message: string }
  | { t: "done" };

/** The answer modes a visitor can pick in the prompt bar: Hiru Flash, Hiru Core and Hiru Reason. */
