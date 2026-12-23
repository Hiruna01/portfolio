import { z } from "zod";
import { SCENE_IDS } from "./scenes";

// Validation for everything the admin can save. The server runs these on every write,
// and again on every read, so a malformed row can never reach a page or the agent.

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max);

/**
 * Titles pasted from LinkedIn and the like can carry "bold" made of mathematical letters, and emoji.
 * Both ignore the site's type, and screen readers spell the letters out, so they become plain words.
 */
export const plainTitle = (value: string) =>
  value
    .replace(/[\u{1D400}-\u{1D7FF}]/gu, (letter) => letter.normalize("NFKC"))
    .replace(/(?![©®™])\p{Extended_Pictographic}|[\u{FE0F}\u{200D}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
const title = (max: number) => text(max).transform(plainTitle).pipe(text(max));

/** Links may point at a site page ("/x"), an anchor ("#"), or an http(s) address. Nothing else. */
const link = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "#" || /^\/(?!\/)/.test(v) || /^https?:\/\/[^\s]+$/i.test(v), "Use a full https:// address or a path starting with /");

const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens")
  .max(60);

const tags = z.array(text(40)).max(20);

export const previewSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("trace"), caption: text(60), steps: z.array(text(60)).min(1).max(5) }),
  z.object({
    kind: z.literal("search"),
    query: text(80),
    results: z.array(z.object({ label: text(60), score: z.number().min(0).max(1) })).min(1).max(3),
  }),
  z.object({ kind: z.literal("bars"), caption: text(60), values: z.array(z.number().min(0).max(100)).min(2).max(12), verdict: text(60) }),
  z.object({ kind: z.literal("voice"), top: text(30), bottom: text(30) }),
  z.object({ kind: z.literal("diff"), caption: text(60), removed: text(80), added: text(80), notes: z.array(text(60)).max(2) }),
  z.object({ kind: z.literal("curve"), caption: text(60), note: text(60) }),
  z.object({ kind: z.literal("image"), src: link, alt: optionalText(160) }),
]);

/** A picture or video on a project's page. Videos are YouTube or Vimeo links, or a direct .mp4, .webm or .mov file. */
export const mediaSchema = z.object({
  kind: z.enum(["image", "video"]),
  src: link.refine((v) => v !== "#", "Give the image or video address"),
  caption: optionalText(160).optional(),
});

export const projectSchema = z.object({
  id: slug,
  title: text(80),
  date: text(30),
  status: z.enum(["completed", "in-progress"]),
  category: text(40),
  /** The few words beside the title on the home page, short enough to fit without being cut off. */
  tagline: optionalText(60).optional(),
  description: text(240),
  details: optionalText(6000),
  /** Pictures and videos shown on the project's page, in order. */
  media: z.array(mediaSchema).max(12).optional(),
  stack: z.array(text(40)).max(12),
  tags,
  links: z.object({ live: link.optional(), github: link.optional() }),
  preview: previewSchema,
  /** The small square icon beside the title. Without one, the title's first letter is shown. */
  icon: link.refine((v) => v !== "#", "Give the image's address").optional(),
  window: z.enum(["dark", "light"]),
  /** A gradient the site no longer draws. Still written, because versions deployed before December 2026 require it. */
  backdrop: z.enum(["sea", "cloud", "moss", "plum", "ember", "dusk"]).default("sea"),
  featured: z.boolean().optional(),
  /** Kept off the public site and away from the agent; still listed in the admin. */
  hidden: z.boolean().optional(),
});

export const articleSchema = z.object({
  id: slug,
  title: title(140),
  date: text(30),
  readingTime: text(20),
  summary: text(400),
  url: link,
  tags,
  /** Still being written: listed as "Soon", without a link, and kept away from the agent. */
  draft: z.boolean().optional(),
  featured: z.boolean().optional(),
  /** Kept off the public site and away from the agent; still listed in the admin. */
  hidden: z.boolean().optional(),
});

export const postSchema = z.object({
  id: slug,
  kind: text(30),
  title: title(140),
  /** Where it was published, for example YouTube. Picks the icon and the thumbnail tint. */
  platform: optionalText(30).optional(),
  date: optionalText(30).optional(),
  /** Length or size, for example 21 min or 9 posts. Older posts also start with the platform ("YouTube, 21 min"). */
  meta: text(60),
  summary: text(400),
  /** Longer description shown in the detail popup and read by the agent. Limited Markdown. */
  details: optionalText(3000).optional(),
  thumbnail: link.optional(),
  url: link,
  tags,
  featured: z.boolean().optional(),
  /** Kept off the public site and away from the agent; still listed in the admin. */
  hidden: z.boolean().optional(),
});

/** A time zone the browser knows, such as Asia/Colombo. */
const timeZone = z
  .string()
  .trim()
  .max(60)
  .refine((v) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: v });
      return true;
    } catch {
      return false;
    }
  }, "Use a time zone name such as Asia/Colombo");

export const placeSchema = z.object({
  name: text(60),
  lat: z.number().min(-85).max(85),
  lon: z.number().min(-180).max(180),
  timeZone,
  city: optionalText(60).optional(),
});

export const jobSchema = z.object({
  name: text(60),
  role: text(60),
  period: text(30),
  text: text(400),
  url: link.optional(),
});

export const profileSchema = z.object({
  name: text(80),
  role: optionalText(60).optional(),
  /** Older profiles saved initials for an avatar that is no longer shown. Kept readable, never required. */
  initials: optionalText(3).optional(),
  photo: link.optional(),
  tagline: text(120),
  intro: z.array(text(700)).min(1).max(6),
  background: text(1500),
  focus: z.array(text(120)).max(8),
  availability: text(240),
  email: z.email().max(160),
  links: z.array(z.object({ label: text(30), url: link })).max(8),
  location: placeSchema.optional(),
  experience: z.array(jobSchema).max(12).optional(),
  hobbies: z.array(text(40)).max(5).optional(),
});

/** Models the admin may pick. Anything else is rejected, so a typo cannot break the agent. */
export const AGENT_MODELS = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "claude-fable-5-2"] as const;

export const agentSettingsSchema = z.object({
  enabled: z.boolean(),
  /** Screens each question with a small, fast model before the main model sees it. */
  guardEnabled: z.boolean().default(true),
  model: z.enum(AGENT_MODELS),
  effort: z.enum(["low", "medium", "high"]),
  maxTokens: z.number().int().min(500).max(8000),
  suggestions: z.array(text(80)).max(6),
  extraInstructions: optionalText(2000),
  rateLimitMax: z.number().int().min(1).max(200),
  rateLimitWindowMinutes: z.number().int().min(1).max(1440),
});

export type AgentSettings = z.infer<typeof agentSettingsSchema>;

export const defaultAgentSettings: AgentSettings = {
  enabled: true,
  guardEnabled: true,
  model: "claude-opus-5-5",
  effort: "low",
  maxTokens: 4000,
  suggestions: ["What have you built with agents?", "How do you approach evals?", "Anything on retrieval?", "How can I reach you?"],
  extraInstructions: "",
  rateLimitMax: 20,
  rateLimitWindowMinutes: 10,
};

/** Koi varieties the pond library knows, in its order. */
export const KOI_VARIETIES = [
  "kohaku", "showa", "asagi", "ogon", "tancho", "shiro-utsuri", "hi-utsuri", "ki-utsuri", "shiro-bekko",
  "ai-goromo", "goshiki", "shusui", "kumonryu", "ochiba", "kujaku", "hariwake", "soragoi",
] as const;

/**
 * The koi pond behind the public pages. The admin saves the site-wide defaults; a visitor can change
 * their own copy from the fish button on the chat page (kept in their browser). Every field has a
 * default, so an older or partial copy still reads. An empty `varieties` list means all of them.
 */
export const pondSettingsSchema = z.object({
  count: z.number().int().min(1).max(30).default(8),
  fishScale: z.number().min(0.5).max(2).default(1),
  butterfly: z.number().min(0).max(1).default(0),
  varieties: z.array(z.enum(KOI_VARIETIES)).max(KOI_VARIETIES.length).default([]),
  colors: z.enum(["ink", "koi"]).default("ink"),
  mode: z.enum(["bayer", "lines"]).default("bayer"),
  tones: z.number().int().min(1).max(8).default(4),
  pixelSize: z.number().int().min(1).max(4).default(2),
  speed: z.number().min(0.2).max(2).default(0.8),
  dartBoost: z.number().min(0).max(3).default(1.5),
  dartDuration: z.number().min(0.2).max(3).default(1),
  interactive: z.boolean().default(true),
  behavior: z.enum(["natural", "simple"]).default("natural"),
  feeding: z.boolean().default(false),
  still: z.boolean().default(false),
});

export type PondSettings = z.infer<typeof pondSettingsSchema>;

export const defaultPondSettings: PondSettings = pondSettingsSchema.parse({});

/** Reads any stored copy over the defaults; anything that does not fit falls back to them. */
export function readPondSettings(value: unknown, base: PondSettings = defaultPondSettings): PondSettings {
  if (!value || typeof value !== "object") return base;
  const parsed = pondSettingsSchema.safeParse({ ...base, ...value });
  return parsed.success ? parsed.data : base;
}

/**
 * The pixel art around the hero and under the footer (lib/scenes.ts, components/scene/). `scene` is
 * shown every day in the "one" mode; in the "daily" mode the scenes in `rotation` take turns.
 */
export const sceneSettingsSchema = z.object({
  hero: z.boolean().default(true),
  foot: z.boolean().default(true),
  mode: z.enum(["one", "daily"]).default("one"),
  scene: z.enum(SCENE_IDS).default("rings"),
  rotation: z.array(z.enum(SCENE_IDS)).min(1, "Choose at least one scene").max(SCENE_IDS.length).default(SCENE_IDS),
  colour: z.enum(["full", "grey"]).default("full"),
  moving: z.boolean().default(true),
});

export type SceneSettings = z.infer<typeof sceneSettingsSchema>;

export const defaultSceneSettings: SceneSettings = sceneSettingsSchema.parse({});

/** Reads the stored settings; anything that does not fit falls back to the defaults. */
export function readSceneSettings(value: unknown): SceneSettings {
  const parsed = sceneSettingsSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : defaultSceneSettings;
}

export const itemSchemas = { project: projectSchema, article: articleSchema, content: postSchema } as const;
export type ItemType = keyof typeof itemSchemas;
