"use client";

import { useId } from "react";
import { KOI_VARIETIES, type PondSettings } from "@/lib/schemas";

// Every setting of the koi pond, compact enough for the fish button's small card.
// Shared by that card (a visitor's own pond) and the admin page (the site's defaults).

type Change = (change: Partial<PondSettings>) => void;

const VARIETY_LABELS: Record<(typeof KOI_VARIETIES)[number], string> = {
  kohaku: "Kohaku",
  showa: "Showa",
  asagi: "Asagi",
  ogon: "Ogon",
  tancho: "Tancho",
  "shiro-utsuri": "Shiro Utsuri",
  "hi-utsuri": "Hi Utsuri",
  "ki-utsuri": "Ki Utsuri",
  "shiro-bekko": "Shiro Bekko",
  "ai-goromo": "Ai Goromo",
  goshiki: "Goshiki",
  shusui: "Shusui",
  kumonryu: "Kumonryu",
  ochiba: "Ochiba",
  kujaku: "Kujaku",
  hariwake: "Hariwake",
  soragoi: "Soragoi",
};

export function PondControls({ value, onChange }: { value: PondSettings; onChange: Change }) {
  const on = (key: keyof PondSettings) => (v: PondSettings[typeof key]) => onChange({ [key]: v } as Partial<PondSettings>);
  return (
    <div className="flex flex-col gap-4 text-[13px]">
      <Group title="Fish">
        <Slider label="Number of koi" value={value.count} min={1} max={30} step={1} onChange={on("count")} />
        <Slider label="Size" value={value.fishScale} min={0.5} max={2} step={0.05} format={(v) => `${v.toFixed(2)}×`} onChange={on("fishScale")} />
        <Slider
          label="Butterfly fins"
          value={value.butterfly}
          min={0}
          max={1}
          step={0.05}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={on("butterfly")}
        />
        <Varieties value={value.varieties} onChange={(varieties) => onChange({ varieties })} />
      </Group>

      <Group title="Look">
        <Choice
          label="Colours"
          value={value.colors}
          options={[
            { value: "ink", label: "Ink" },
            { value: "koi", label: "Koi" },
          ]}
          onChange={on("colors")}
        />
        <Choice
          label="Dither"
          value={value.mode}
          options={[
            { value: "bayer", label: "Dots" },
            { value: "lines", label: "Lines" },
          ]}
          onChange={on("mode")}
        />
        <Slider label="Tones" value={value.tones} min={1} max={8} step={1} onChange={on("tones")} />
        <Slider label="Dot size" value={value.pixelSize} min={1} max={4} step={1} format={(v) => `${v}px`} onChange={on("pixelSize")} />
      </Group>

      <Group title="Movement">
        <Slider label="Speed" value={value.speed} min={0.2} max={2} step={0.05} format={(v) => `${v.toFixed(2)}×`} onChange={on("speed")} />
        <Slider label="Dart burst" value={value.dartBoost} min={0} max={3} step={0.1} format={(v) => `+${v.toFixed(1)}×`} onChange={on("dartBoost")} />
        <Slider label="Dart length" value={value.dartDuration} min={0.2} max={3} step={0.1} format={(v) => `${v.toFixed(1)}s`} onChange={on("dartDuration")} />
        <Toggle label="Hold still" hint="Fish stay put and only move their fins" checked={value.still} onChange={on("still")} />
      </Group>

      <Group title="Interaction">
        <Toggle label="React to the pointer" checked={value.interactive} onChange={on("interactive")} />
        {value.interactive && (
          <Choice
            label="Behaviour"
            value={value.behavior}
            options={[
              { value: "natural", label: "Natural" },
              { value: "simple", label: "Simple" },
            ]}
            onChange={on("behavior")}
          />
        )}
        <Toggle label="Feeding" hint="Click an empty spot to drop food" checked={value.feeding} onChange={on("feeding")} />
      </Group>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2 font-mono text-[11.5px] text-soft">{title}</legend>
      {children}
    </fieldset>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  format = String,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
      <label htmlFor={id} className="text-body">
        {label}
      </label>
      <output htmlFor={id} className="font-mono text-[11.5px] tabular-nums text-soft">
        {format(value)}
      </output>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="col-span-2 h-4 w-full cursor-pointer accent-[var(--strong)]"
      />
    </div>
  );
}

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-body">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex rounded-full border border-line p-0.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
            className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[12px] transition-colors ${
              value === option.value ? "bg-strong text-bg" : "text-soft hover:text-strong"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex flex-col">
        <span className="text-body">{label}</span>
        {hint && <span className="text-[11.5px] text-soft">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-[18px] w-[30px] shrink-0 cursor-pointer rounded-full transition-colors ${checked ? "bg-strong" : "bg-chip"}`}
      >
        <span
          className={`absolute top-[2px] left-[2px] size-[14px] rounded-full bg-bg shadow-sm transition-transform ${checked ? "translate-x-[12px]" : ""}`}
        />
      </button>
    </div>
  );
}

/** Which varieties swim. All are on by default; at least one stays on. */
function Varieties({ value, onChange }: { value: PondSettings["varieties"]; onChange: (v: PondSettings["varieties"]) => void }) {
  const chosen = value.length ? value : [...KOI_VARIETIES];
  const all = chosen.length === KOI_VARIETIES.length;

  function flip(name: (typeof KOI_VARIETIES)[number]) {
    const next = chosen.includes(name) ? chosen.filter((v) => v !== name) : KOI_VARIETIES.filter((v) => v === name || chosen.includes(v));
    if (!next.length) return;
    onChange(next.length === KOI_VARIETIES.length ? [] : next);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-body">Varieties</span>
        <button
          type="button"
          onClick={() => onChange([])}
          disabled={all}
          className="cursor-pointer font-mono text-[11.5px] text-soft transition-colors hover:text-strong disabled:cursor-default disabled:hover:text-soft"
        >
          {all ? "all" : `${chosen.length} of ${KOI_VARIETIES.length} · all`}
        </button>
      </div>
      <div className="flex flex-wrap gap-1">
        {KOI_VARIETIES.map((name) => {
          const active = chosen.includes(name);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={active}
              onClick={() => flip(name)}
              className={`cursor-pointer rounded-full border px-2 py-px text-[11.5px] transition-colors ${
                active ? "border-strong/40 text-strong" : "border-dashed border-dash text-soft hover:text-strong"
              }`}
            >
              {VARIETY_LABELS[name]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
