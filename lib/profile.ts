import { profile as seed } from "@/content/profile";
import type { Place, Profile, Project } from "./types";

// The home page reads a few profile fields that older saved profiles do not have yet
// (role, location, experience, hobbies). Missing ones fall back to the seed's, so the page
// always has a place for the globe and a clock.

export type FullProfile = Profile & { role: string; photo: string; location: Place; experience: NonNullable<Profile["experience"]>; hobbies: string[] };

export function withDefaults(p: Profile): FullProfile {
  return {
    ...p,
    role: p.role || seed.role || "AI Engineer",
    photo: p.photo || seed.photo || "/me.webp",
    location: p.location ?? seed.location!,
    experience: p.experience ?? seed.experience ?? [],
    hobbies: p.hobbies ?? seed.hobbies ?? [],
  };
}

/** One piece of an intro paragraph: plain words, or something the page turns into a card or link. */
export type IntroPart =
  | { kind: "text"; text: string }
  | { kind: "location" }
  | { kind: "project"; id: string }
  | { kind: "ask"; text: string };

const TOKEN = /\{(location|project:[a-z0-9-]+|ask:[^{}]+)\}/g;

/** Splits a paragraph at its {location}, {project:id} and {ask:words} markers. */
export function introParts(paragraph: string): IntroPart[] {
  const parts: IntroPart[] = [];
  let last = 0;
  for (const match of paragraph.matchAll(TOKEN)) {
    if (match.index > last) parts.push({ kind: "text", text: paragraph.slice(last, match.index) });
    const token = match[1];
    if (token === "location") parts.push({ kind: "location" });
    else if (token.startsWith("project:")) parts.push({ kind: "project", id: token.slice(8) });
    else parts.push({ kind: "ask", text: token.slice(4).trim() });
    last = match.index + match[0].length;
  }
  if (last < paragraph.length) parts.push({ kind: "text", text: paragraph.slice(last) });
  return parts;
}

/** The intro as plain sentences, for the agent: markers become the words they stand for. */
export function plainIntro(p: FullProfile, projects: Project[]): string[] {
  return p.intro.map((paragraph) =>
    introParts(paragraph)
      .map((part) => {
        if (part.kind === "text" || part.kind === "ask") return part.text;
        if (part.kind === "location") return p.location.name;
        return projects.find((project) => project.id === part.id)?.title ?? part.id;
      })
      .join(""),
  );
}

/** "meeting new people, hiking and cricket" */
export function joinWords(words: string[]): string {
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}
