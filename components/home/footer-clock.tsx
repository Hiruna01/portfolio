"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { found } from "@/components/eggs/registry";
import { type Camera, distanceKm, framing, type LonLat, ZONE_PLACES } from "@/lib/globe";
import type { Place } from "@/lib/types";
import { Preview } from "./preview";

const Globe = dynamic(() => import("@/components/globe/globe"), { ssr: false });

// One clock for the whole page, ticking once a second. The server renders it at zero; in the browser
// the digits roll into place.
function subscribeSecond(onTick: () => void) {
  let timer = 0;
  const next = () => {
    timer = window.setTimeout(() => {
      onTick();
      next();
    }, 1000 - (Date.now() % 1000) + 20);
  };
  next();
  return () => window.clearTimeout(timer);
}
const nowSecond = () => Math.floor(Date.now() / 1000);
const never = () => 0;

const timeIn = (zone: string, seconds = true) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", ...(seconds ? { second: "2-digit" } : {}), hourCycle: "h23" });

function zoneName(zone: string) {
  const part = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "short" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName");
  return part?.value ?? "";
}

type You = { line: string; time: string; distance: string; camera: Camera; at: LonLat | null };

/** My local time in the footer, with digits that roll like a counter. Pointing at it shows yours, and both of us on a globe. */
export function FooterClock({ place }: { place: Place }) {
  const second = useSyncExternalStore(subscribeSecond, nowSecond, never);
  const digits = second ? timeIn(place.timeZone).format(new Date(second * 1000)).replace(/\D/g, "") : "000000";
  const hour = Number(digits.slice(0, 2));
  const night = second > 0 && (hour >= 23 || hour < 7);
  const home: LonLat = [place.lon, place.lat];

  useEffect(() => {
    if (night) found("asleep");
  }, [night]);

  const [you, setYou] = useState<You | null>(null);
  const [openedAt, setOpenedAt] = useState(0);
  const [open, setOpen] = useState(false);

  function onOpen(startedAt: number) {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const at = ZONE_PLACES[zone] ?? null;
    const km = at ? Math.round(distanceKm(home, at)) : null;
    const city = zone.includes("/") ? zone.split("/").pop()!.replaceAll("_", " ") : "";
    setYou({
      line: city ? `You, in ${city}` : "You",
      time: timeIn(zone || place.timeZone, false).format(new Date()),
      distance: km === null ? "" : zone === place.timeZone || km < 30 ? "Next door" : `${km.toLocaleString("en-US")} km away`,
      camera: at ? framing(home, at, 3) : { lon: place.lon - 20, lat: 12, scale: 1 },
      at: at && km !== null && km >= 30 ? at : null,
    });
    setOpenedAt(startedAt);
    setOpen(true);
    found("clock");
  }

  return (
    <Preview
      up
      onOpen={onOpen}
      onClose={() => setOpen(false)}
      trigger={
        <span className="clock" tabIndex={0}>
          <span>{place.name}</span>
          {night && (
            <span className="text-soft" title={`It's late in ${place.name}. I'm probably asleep.`}>
              ☾
            </span>
          )}
          <span className="clock-time">
            <span className="clock-digits" aria-label={`${digits.slice(0, 2)}:${digits.slice(2, 4)}`}>
              {[0, 1, null, 2, 3, null, 4, 5].map((i, k) =>
                i === null ? (
                  <span key={k} aria-hidden="true">
                    :
                  </span>
                ) : (
                  <span key={k} className="digit" aria-hidden="true">
                    <span className="reel" style={{ translate: `0 ${-Number(digits[i]) * 20}px` }}>
                      {"0123456789".split("").map((d) => (
                        <span key={d}>{d}</span>
                      ))}
                    </span>
                  </span>
                ),
              )}
            </span>
            {second > 0 && <span className="text-soft">{zoneName(place.timeZone)}</span>}
          </span>
        </span>
      }
      card={
        <>
          <span className="globe">
            {you && (
              <Globe
                open={open}
                openedAt={openedAt}
                target={you.camera}
                pins={[{ at: home, tone: "accent" }, ...(you.at ? [{ at: you.at, tone: "ok" as const }] : [])]}
              />
            )}
          </span>
          {you && (
            <>
              <span className="card-line pt-[9px]">
                {you.line}
                <span className="side text-[14px] text-strong">{you.time}</span>
              </span>
              <span className="card-line pt-0 text-[13px] font-normal text-body">
                Me, in {place.name}
                <span className="side">{you.distance || timeIn(place.timeZone, false).format(new Date())}</span>
              </span>
            </>
          )}
        </>
      }
    />
  );
}
