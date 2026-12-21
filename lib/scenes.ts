// The pixel scenes the site can wear around its hero and under its footer. This is only the list:
// the drawings are in components/scene/art/, one file each, and load in the browser when needed.

export const SCENES = [
  { id: "rings", name: "Ringed world", place: "Night watch under a ringed planet", kind: "Imagined" },
  { id: "fuji", name: "Mount Fuji", place: "Mount Fuji in blossom season", kind: "Places" },
  { id: "fjord", name: "Aurora fjord", place: "A fjord under the northern lights", kind: "Places" },
  { id: "giza", name: "Giza", place: "A caravan at the pyramids", kind: "Ancient" },
  { id: "rome", name: "Rome", place: "The Colosseum, Rome", kind: "Ancient" },
  { id: "shanshui", name: "Blue and green", place: "Mountains after a Song dynasty scroll", kind: "Ancient" },
  { id: "atlantis", name: "Sunken city", place: "The city under the sea", kind: "Imagined" },
  { id: "santorini", name: "Santorini", place: "Evening over the caldera", kind: "Places" },
] as const;

export type SceneId = (typeof SCENES)[number]["id"];
export const SCENE_IDS = SCENES.map((scene) => scene.id) as [SceneId, ...SceneId[]];

/** The page's colour behind the art, the same as --bg in globals.css. */
export const PAGE = { day: "#ffffff", night: "#121215" };

/** The scenes a visitor may see: the chosen one, or all those taking turns. */
export const scenesShown = (settings: { mode: "one" | "daily"; scene: SceneId; rotation: SceneId[] }): SceneId[] =>
  settings.mode === "daily" && settings.rotation.length ? settings.rotation : [settings.scene];

/** Today's scene out of those taking turns. Days change at midnight in `timeZone`. */
export function sceneToday(scenes: SceneId[], timeZone: string, now = new Date()): SceneId {
  if (scenes.length === 1) return scenes[0];
  let day: string;
  try {
    day = now.toLocaleDateString("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  } catch {
    day = now.toISOString().slice(0, 10); // an unknown time zone
  }
  return scenes[Math.floor(Date.parse(day) / 86_400_000) % scenes.length];
}
