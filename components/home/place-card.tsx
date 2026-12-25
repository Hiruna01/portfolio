"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { found } from "@/components/eggs/registry";
import { formatLonLat, ZONE_PLACES } from "@/lib/globe";
import type { Place } from "@/lib/types";
import { Preview } from "./preview";

// The globe's code and its land masks load only when a card first opens.
const Globe = dynamic(() => import("@/components/globe/globe"), { ssr: false });

/** How close the place card flies in. */
const CLOSE = 11;
/** Zoomed in this far, the reader has found the city. */
const DEEP = 60;

/** Where I live, in the intro: a dotted globe that turns and flies in to it, with a cup of tea. */
export function PlaceCard({ place }: { place: Place }) {
  const [openedAt, setOpenedAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [cups, setCups] = useState(0);
  const [tilt, setTilt] = useState(0);
  const at = [place.lon, place.lat] as const;
  const cityAt = ZONE_PLACES[place.timeZone] ?? at;

  function pour(event: React.MouseEvent) {
    event.stopPropagation();
    let next = tilt;
    while (Math.abs(next - tilt) < 8) next = Math.round((Math.random() * 2 - 1) * 24);
    setTilt(next);
    setCups((n) => n + 1);
    found("tea");
  }

  return (
    <Preview
      onOpen={(startedAt) => {
        setOpenedAt(startedAt);
        setOpen(true);
      }}
      onClose={() => setOpen(false)}
      trigger={
        <span className="dotted" tabIndex={0}>
          {place.name}
        </span>
      }
      card={
        <>
          <span className="globe">
            {openedAt > 0 && (
              <Globe
                open={open}
                openedAt={openedAt}
                target={{ lon: place.lon, lat: place.lat, scale: CLOSE }}
                pins={[{ at, tone: "accent" }]}
                city={place.city ? { at: cityAt, name: place.city } : undefined}
                tea={Math.min(1, (cups / 8) ** 1.2)}
                onZoom={(scale) => scale >= DEEP && found("zoom")}
              />
            )}
            <span className="globe-hint">
              drag · <span className="pointer-coarse:hidden">scroll</span>
              <span className="hidden pointer-coarse:inline">pinch</span>
            </span>
          </span>
          <span className="card-line">
            {place.name}
            <button type="button" className="tea" title="A cup of Ceylon tea" aria-label="Pour some tea" onClick={pour} style={{ rotate: `${tilt}deg` }}>
              🍵
            </button>
            <span className="side">{formatLonLat(at)}</span>
          </span>
        </>
      }
    />
  );
}
