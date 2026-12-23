"use client";

import { usePathname } from "next/navigation";
import { EggToast, EggsPanel } from "@/components/eggs/egg-ui";
import { PageEggs } from "@/components/eggs/page-eggs";
import type { PondSettings } from "@/lib/schemas";
import { ChatWidget } from "./chat-widget";

type Props = { name: string; photo: string; suggestions: string[]; enabled: boolean; pond: PondSettings };

/** What every public page shares besides its content: the chat widget and the Easter eggs. Not in the admin. */
export function SiteExtras({ name, photo, suggestions, enabled, pond }: Props) {
  if (usePathname().startsWith("/admin")) return null;
  return (
    <>
      <ChatWidget name={name} suggestions={suggestions} enabled={enabled} />
      <PageEggs pond={pond} name={name} photo={photo} />
      <EggsPanel />
      <EggToast />
    </>
  );
}
