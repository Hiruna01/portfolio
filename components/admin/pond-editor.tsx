"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { KoiPond } from "koi-pond";
import { savePondAction } from "@/app/admin/actions";
import { PondControls } from "@/components/koi/pond-controls";
import { changedOptions, inkColour, pondOptions } from "@/components/koi/pond-options";
import { defaultPondSettings, type PondSettings } from "@/lib/schemas";

/** The admin's pond settings, with a live preview of the pond they describe. */
export function PondEditor({ initial }: { initial: PondSettings }) {
  const [settings, setSettings] = useState(initial);
  const [state, action, pending] = useActionState(savePondAction, { n: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pondRef = useRef<KoiPond | null>(null);
  const applied = useRef(initial);

  // The preview: a small pond of its own, started once and changed in place.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    import("koi-pond").then(({ createKoiPond }) => {
      if (cancelled) return;
      pondRef.current = createKoiPond({ ...pondOptions(applied.current), canvas, ink: inkColour(), background: "transparent" });
    });
    return () => {
      cancelled = true;
      pondRef.current?.destroy();
      pondRef.current = null;
    };
  }, []);

  useEffect(() => {
    const change = changedOptions(applied.current, settings);
    applied.current = settings;
    if (change) pondRef.current?.set(change);
  }, [settings]);

  const dirty = JSON.stringify(settings) !== JSON.stringify(initial);

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="settings" value={JSON.stringify(settings)} />
      <div className="relative h-[220px] overflow-hidden rounded-[14px] border border-dashed border-dash">
        <canvas ref={canvasRef} className="block size-full" aria-label="Preview of the koi pond" />
      </div>

      <div className="rounded-[14px] border border-dashed border-dash p-5">
        <PondControls value={settings} onChange={(change) => setSettings((s) => ({ ...s, ...change }))} />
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
          {pending ? "Saving…" : "Save pond settings"}
        </button>
        <button
          type="button"
          onClick={() => setSettings(initial)}
          disabled={!dirty}
          className="text-[14px] transition-colors hover:text-strong disabled:opacity-40 disabled:hover:text-body"
        >
          Undo changes
        </button>
        <button type="button" onClick={() => setSettings(defaultPondSettings)} className="text-[14px] transition-colors hover:text-strong">
          Starting values
        </button>
      </div>
    </form>
  );
}
