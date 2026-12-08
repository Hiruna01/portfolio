import type { Profile } from "@/lib/types";

// Placeholder profile. Replace every value here with your own (or edit it at /admin/profile).
// The home page and the agent both read from it.
export const profile: Profile = {
  name: "Hiruna Dilmith",
  role: "AI Engineer",
  photo: "/me.webp",
  tagline: "Agents that hold up outside the demo",
  intro: [
    "I'm an AI engineer based in {location}, focused on agents, retrieval, and the evaluation work that tells you whether either one is getting better.",
    "Currently, I'm building {project:atlas}, a research agent that plans, searches and writes briefs where every claim has a citation. I like small prompts, explicit tools, and numbers I can trust before shipping.",
    "Before this I worked in backend engineering. This site has an agent built in: you can {ask:ask it anything} about my work, or browse everything below.",
  ],
  background:
    "I started in backend engineering and moved to applied AI when language models became good enough to build products on. Most of my time now goes into agent loops, retrieval quality, and the evaluation work that shows whether either one is improving.",
  focus: [
    "Designing and shipping agentic features",
    "Fixing retrieval that returns the wrong thing",
    "Setting up evals a team will keep running",
  ],
  availability: "Open to collaborations. I usually reply within a couple of days.",
  email: "hello@yourdomain.com",
  links: [
    { label: "GitHub", url: "https://github.com/your-handle" },
    { label: "X", url: "https://x.com/your-handle" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/your-handle" },
  ],
  location: { name: "Sri Lanka", lat: 7.87, lon: 80.77, timeZone: "Asia/Colombo", city: "Colombo" },
  // Placeholders: replace with your real roles.
  experience: [
    { name: "Atlas", role: "Builder", period: "2026 – Now", text: "Building a research agent that plans, searches and writes briefs where every claim has a citation.", url: "/projects/atlas" },
    { name: "Independent", role: "AI Engineer", period: "2025 – Now", text: "Agents, retrieval and evals for teams shipping LLM features: designing tool loops, fixing retrieval that returns the wrong thing, and setting up evals they keep running." },
    { name: "Backend engineering", role: "Earlier roles", period: "– 2025", text: "APIs, databases and the systems around them, before I moved to applied AI when language models became good enough to build products on." },
    { name: "Open source", role: "Side projects", period: "2024 – Now", text: "Tools for agents, retrieval and evals, most of them built in public on GitHub.", url: "https://github.com/your-handle" },
  ],
  // Placeholders: the first one draws an arrow up to the contact links.
  hobbies: ["meeting new people", "hiking", "cricket"],
};
