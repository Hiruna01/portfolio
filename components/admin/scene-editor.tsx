"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";
import { saveSceneAction } from "@/app/admin/actions";
import { Choice, Toggle } from "@/components/koi/pond-controls";
import { SceneCanvas } from "@/components/scene/scene-canvas";
import { PAGE, SCENES, SCENE_IDS, scenesShown, sceneToday, type SceneId } from "@/lib/scenes";
import { defaultSceneSettings, type SceneSettings } from "@/lib/schemas";

/** The admin's scene settings: a live preview, the scenes to choose from, and where and how they show. */
export function SceneEditor({ initial, timeZone }: { initial: SceneSettings; timeZone: string }) {
  const [settings, setSettings] = useState(initial);
  const [state, action, pending] = useActionState(saveSceneAction, { n: 0 });
  // The preview shows the scene last pointed out, in the time of day chosen here.
  const [preview, setPreview] = useState<SceneId>(() => sceneToday(scenesShown(initial), timeZone));
  const [time, setTime] = useState<"day" | "night">("day");
  const change = (next: Partial<SceneSettings>) => setSettings((s) => ({ ...s, ...next }));

  const night = time === "night";
  const grey = settings.colour === "grey";
  const daily = settings.mode === "daily";
  const shown = SCENES.find((scene) => scene.id === preview) ?? SCENES[0];
  const dirty = JSON.stringify(settings) !== JSON.stringify(initial);

  /** Picks the scene, or in daily mode puts it in or takes it out of the turns. At least one stays in. */
  function choose(id: SceneId) {
    setPreview(id);
    if (!daily) return change({ scene: id });
    const rotation = SCENE_IDS.filter((x) => (x === id ? !settings.rotation.includes(x) : settings.rotation.includes(x)));
    if (rotation.length) change({ rotation });
  }

  function replaceAll(next: SceneSettings) {
    setSettings(next);
    setPreview(sceneToday(scenesShown(next), timeZone));
  }

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="settings" value={JSON.stringify(settings)} />

      <div>
        <div className="scene-foot overflow-hidden rounded-[14px] shadow-[inset_0_0_0_1px_var(--line)]" style={{ background: PAGE[time] }}>
          <SceneCanvas part="foot" scenes={[preview]} timeZone={timeZone} grey={grey} moving={settings.moving} night={night} />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <p className="text-soft">{shown.place}</p>
          <Choice
            label="Preview"
            value={time}
            options={[
              { value: "day", label: "Day" },
              { value: "night", label: "Night" },
            ]}
            onChange={setTime}
          />
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <p>{daily ? `${settings.rotation.length} of ${SCENES.length} scenes take turns, a new one each day.` : "The same scene every day."}</p>
          <Choice
            label="Show"
            value={settings.mode}
            options={[
              { value: "one", label: "One scene" },
              { value: "daily", label: "A new one each day" },
            ]}
            onChange={(mode) => change({ mode })}
          />
        </div>
        <div role={daily ? "group" : "radiogroup"} aria-label="Scenes" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SCENES.map((scene) => {
            const on = daily ? settings.rotation.includes(scene.id) : settings.scene === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                role={daily ? "checkbox" : "radio"}
                aria-checked={on}
                onClick={() => choose(scene.id)}
                className={`cursor-pointer rounded-[14px] p-1.5 text-left transition-shadow ${
                  on ? "shadow-[inset_0_0_0_2px_var(--strong)]" : "shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--dot)]"
                }`}
              >
                <span className="block h-32 overflow-hidden rounded-[9px]" style={{ background: PAGE[time] }}>
                  <SceneCanvas part="foot" scenes={[scene.id]} timeZone={timeZone} grey={grey} moving={false} night={night} px={1} />
                </span>
                <span className="flex items-center gap-1.5 px-1.5 pt-2 pb-1 text-[13px]">
                  <span className="text-strong">{scene.name}</span>
                  {on ? <Check className="ml-auto size-3.5 text-strong" strokeWidth={2.4} aria-hidden="true" /> : <span className="ml-auto text-soft">{scene.kind}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex max-w-[620px] flex-col gap-3 rounded-[14px] border border-dashed border-dash p-5 text-[13px]">
        <Toggle label="Under the footer" hint="The full scene at the end of the page" checked={settings.foot} onChange={(foot) => change({ foot })} />
        <Toggle label="Around the top" hint="Its matching art beside and above your name" checked={settings.hero} onChange={(hero) => change({ hero })} />
        <Toggle label="Movement" hint="Always still for visitors who prefer reduced motion" checked={settings.moving} onChange={(moving) => change({ moving })} />
        <Choice
          label="Colours"
          value={settings.colour}
          options={[
            { value: "full", label: "Full colour" },
            { value: "grey", label: "Greys" },
          ]}
          onChange={(colour) => change({ colour })}
        />
      </div>

      {state.message && (
        <p role="status" className={`rounded-[10px] border border-dashed px-4 py-3 text-[14px] ${state.ok ? "border-ok text-strong" : "border-warn text-strong"}`}>
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-strong px-4 py-2 text-[14px] font-medium text-bg transition-opacity hover:opacity-85 disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save scene"}
        </button>
        <button
          type="button"
          onClick={() => replaceAll(initial)}
          disabled={!dirty}
          className="text-[14px] transition-colors hover:text-strong disabled:opacity-40 disabled:hover:text-body"
        >
          Undo changes
        </button>
        <button type="button" onClick={() => replaceAll(defaultSceneSettings)} className="text-[14px] transition-colors hover:text-strong">
          Starting values
        </button>
      </div>
    </form>
  );
}
