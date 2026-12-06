import { PondEditor } from "@/components/admin/pond-editor";
import { requireAdmin } from "@/lib/auth";
import { readPondSettings } from "@/lib/store";

// Moving between admin pages is not instant either: each page checks the session first (see the panel layout).
export const instant = false;

export default async function PondSettingsPage() {
  await requireAdmin();
  const settings = await readPondSettings();
  return (
    <div className="max-w-[620px]">
      <h1 className="mb-2 text-[24px] font-medium tracking-[-0.015em] text-strong">Koi pond</h1>
      <p className="mb-6 text-[14.5px]">
        The pond every visitor starts with. Visitors can change their own copy from the fish button on the chat page; that is kept in their
        browser, and settings they have not touched follow what you save here.
      </p>
      <PondEditor initial={settings} />
    </div>
  );
}
