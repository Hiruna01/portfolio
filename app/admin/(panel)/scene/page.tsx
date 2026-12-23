import { SceneEditor } from "@/components/admin/scene-editor";
import { requireAdmin } from "@/lib/auth";
import { withDefaults } from "@/lib/profile";
import { readProfile, readSceneSettings } from "@/lib/store";

// Moving between admin pages is not instant either: each page checks the session first (see the panel layout).
export const instant = false;

export default async function SceneSettingsPage() {
  await requireAdmin();
  const [settings, profile] = await Promise.all([readSceneSettings(), readProfile()]);
  return (
    <div>
      <h1 className="mb-2 text-[24px] font-medium tracking-[-0.015em] text-strong">Scene</h1>
      <p className="mb-6 max-w-[620px] text-[14.5px]">
        The pixel art around the top of the home page and under its footer. Each scene has a day version for the light theme and a night version for
        the dark one.
      </p>
      <SceneEditor initial={settings} timeZone={withDefaults(profile).location.timeZone} />
    </div>
  );
}
