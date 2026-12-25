import type { Metadata, Viewport } from "next";
import { Caveat, Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { InlineScript } from "@/components/inline-script";
import { SiteExtras } from "@/components/site-extras";
import { withDefaults } from "@/lib/profile";
import { getAgentSettings, getPondSettings, getProfile } from "@/lib/store";
import "./globals.css";

// Geist for text and its mono for metadata (counts, dates, the clock, tags), so the two share their
// shapes; Caveat is the handwriting on notes and the "say hi!" arrow.
const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const hand = Caveat({ variable: "--font-caveat", subsets: ["latin"], weight: ["600"] });

export async function generateMetadata(): Promise<Metadata> {
  const profile = withDefaults(await getProfile());
  return {
    title: { default: `${profile.name}, ${profile.role}`, template: `%s | ${profile.name}` },
    description: `${profile.tagline}. Projects, writing and talks by ${profile.name}, with an agent you can ask about any of it.`,
  };
}

// The art runs to the edges of a phone with a notch (the text keeps clear of it, `.column`), and on
// Android the page shrinks to make room for the keyboard, so the chat's field stays in view.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content" };

// Runs before first paint so a saved dark theme does not flash light.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

async function Extras() {
  const [profile, agent, pond] = await Promise.all([getProfile(), getAgentSettings(), getPondSettings()]);
  const p = withDefaults(profile);
  return <SiteExtras name={p.name} photo={p.photo} suggestions={agent.suggestions} enabled={agent.enabled} pond={pond} />;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className={`${sans.variable} ${mono.variable} ${hand.variable}`}>
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body className="font-sans">
        <div className="site-root">{children}</div>
        {/* Reads the current path (left out of the admin), which is only known per request. */}
        <Suspense fallback={null}>
          <Extras />
        </Suspense>
      </body>
    </html>
  );
}
