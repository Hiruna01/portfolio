// The sums behind the dotted globe (components/globe/globe.tsx): where it faces, how close it is,
// how it flies in when a card opens, and how a drag or a scroll moves it.

/** Where the globe faces (the longitude and latitude at its centre, in degrees) and how close it is (1 shows all of it). */
export type Camera = { lon: number; lat: number; scale: number };
export type LonLat = readonly [number, number];

/** The globe's radius at scale 1, as a share of the map's shorter side. */
export const GLOBE_FILL = 0.44;
/** How far a reader may zoom in. Deep enough for the sharp mask around the home location to show its coast. */
export const MAX_SCALE = 220;
/** The card opens after this pause on hover (`.preview-card` in globals.css); the flight waits for it. */
export const OPEN_DELAY_MS = 180;
/** The flight: two turns eastward, then it leans in. */
export const FLIGHT_MS = 2400;
const TURNS = 2;
/** Where the flight starts. */
export const WORLD: Camera = { lon: 10, lat: 20, scale: 1 };

/**
 * The sharp mask (public/map/place.png) covers this box: west, south, east, north. Keep it in step with
 * PLACE in scripts/land-masks.mjs.
 */
export const PLACE_BOX = [78.3, 5.4, 83.3, 10.4] as const;

const RAD = Math.PI / 180;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Longitude folded into [-180, 180). */
export function wrap(lon: number): number {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

export function clampCamera(c: Camera): Camera {
  return { lon: wrap(c.lon), lat: Math.min(80, Math.max(-80, c.lat)), scale: Math.min(MAX_SCALE, Math.max(1, c.scale)) };
}

/**
 * The camera `now` milliseconds into a card's opening. The globe turns eastward TURNS whole times and
 * slows into place facing the target, the tilt eases to the target's latitude, and the zoom waits out
 * the first turn before leaning in, evenly in log space. Under reduced motion it is there at once.
 */
export function flight(to: Camera, openedAt: number, now: number, reduced = false): Camera {
  const t = reduced ? 1 : clamp01((now - openedAt - OPEN_DELAY_MS) / FLIGHT_MS);
  const lonStart = to.lon - 360 * TURNS + wrap(WORLD.lon - to.lon);
  const lon = lonStart + (to.lon - lonStart) * easeOut(t);
  const lat = WORLD.lat + (to.lat - WORLD.lat) * easeInOut(t);
  const z = easeInOut(clamp01((t - 0.35) / 0.65));
  return { lon: t >= 1 ? to.lon : wrap(lon), lat, scale: WORLD.scale * (to.scale / WORLD.scale) ** z };
}

export function landed(openedAt: number, now: number, reduced = false): boolean {
  return reduced || now - openedAt - OPEN_DELAY_MS >= FLIGHT_MS;
}

/** The globe's radius in CSS pixels for a map this size. */
export function radius(width: number, height: number, scale: number): number {
  return Math.min(width, height) * GLOBE_FILL * scale;
}

/** Where a place sits on the globe's face: x right, y up, in globe radii, and whether it faces the reader. */
export function project(c: Camera, [lon, lat]: LonLat): { x: number; y: number; visible: boolean } {
  const lat0 = c.lat * RAD;
  const phi = lat * RAD;
  const d = (lon - c.lon) * RAD;
  return {
    x: Math.cos(phi) * Math.sin(d),
    y: Math.cos(lat0) * Math.sin(phi) - Math.sin(lat0) * Math.cos(phi) * Math.cos(d),
    visible: Math.sin(lat0) * Math.sin(phi) + Math.cos(lat0) * Math.cos(phi) * Math.cos(d) > 0,
  };
}

const degPerPx = (width: number, height: number, scale: number) => 1 / RAD / Math.max(radius(width, height, scale), 1);

/** A drag of (dx, dy) CSS pixels turns the globe with the pointer. */
export function pan(c: Camera, dx: number, dy: number, width: number, height: number): Camera {
  const d = degPerPx(width, height, c.scale);
  return clampCamera({ lon: c.lon - dx * d, lat: c.lat + dy * d, scale: c.scale });
}

/** Zooms by `factor` toward a point (x, y) CSS pixels from the centre, so that place drifts toward the middle. */
export function zoomAt(c: Camera, factor: number, x: number, y: number, width: number, height: number): Camera {
  const scale = Math.min(MAX_SCALE, Math.max(1, c.scale * factor));
  const shift = 1 - c.scale / scale;
  const d = degPerPx(width, height, c.scale);
  return clampCamera({ lon: c.lon + x * d * shift, lat: c.lat - y * d * shift, scale });
}

/** Great-circle distance in km. */
export function distanceKm(a: LonLat, b: LonLat): number {
  const dLat = (b[1] - a[1]) * RAD;
  const dLon = (b[0] - a[0]) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** A camera that shows two places at once, facing the middle of them (the short way round), as close as both allow. */
export function framing(a: LonLat, b: LonLat, closest: number): Camera {
  const dLon = wrap(b[0] - a[0]);
  const half = distanceKm(a, b) / 6371 / 2 + 0.25;
  const scale = half >= Math.PI / 2 ? 1 : 1 / (GLOBE_FILL * 2 * Math.sin(half));
  return clampCamera({ lon: a[0] + dLon / 2, lat: (a[1] + b[1]) / 2, scale: Math.min(closest, scale) });
}

/** "7.87° N, 80.77° E" */
export function formatLonLat([lon, lat]: LonLat): string {
  const part = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(2)}° ${v < 0 ? neg : pos}`;
  return `${part(lat, "N", "S")}, ${part(lon, "E", "W")}`;
}

/**
 * Roughly where a visitor is, from their browser's time zone: the zone's main city. Good enough for a
 * second pin and a distance; nothing is sent anywhere.
 */
export const ZONE_PLACES: Record<string, LonLat> = {
  "Asia/Colombo": [79.86, 6.93],
  "Asia/Kolkata": [77.21, 28.61],
  "Asia/Calcutta": [77.21, 28.61],
  "Asia/Karachi": [67.01, 24.86],
  "Asia/Dhaka": [90.41, 23.81],
  "Asia/Kathmandu": [85.32, 27.72],
  "Asia/Dubai": [55.27, 25.2],
  "Asia/Riyadh": [46.68, 24.71],
  "Asia/Singapore": [103.82, 1.35],
  "Asia/Kuala_Lumpur": [101.69, 3.14],
  "Asia/Bangkok": [100.5, 13.76],
  "Asia/Jakarta": [106.85, -6.21],
  "Asia/Manila": [120.98, 14.6],
  "Asia/Ho_Chi_Minh": [106.63, 10.82],
  "Asia/Hong_Kong": [114.17, 22.32],
  "Asia/Shanghai": [121.47, 31.23],
  "Asia/Taipei": [121.56, 25.03],
  "Asia/Seoul": [126.98, 37.57],
  "Asia/Tokyo": [139.69, 35.69],
  "Australia/Perth": [115.86, -31.95],
  "Australia/Sydney": [151.21, -33.87],
  "Australia/Melbourne": [144.96, -37.81],
  "Pacific/Auckland": [174.76, -36.85],
  "Europe/London": [-0.13, 51.51],
  "Europe/Dublin": [-6.26, 53.35],
  "Europe/Lisbon": [-9.14, 38.72],
  "Europe/Madrid": [-3.7, 40.42],
  "Europe/Paris": [2.35, 48.86],
  "Europe/Amsterdam": [4.9, 52.37],
  "Europe/Brussels": [4.35, 50.85],
  "Europe/Berlin": [13.4, 52.52],
  "Europe/Zurich": [8.54, 47.38],
  "Europe/Rome": [12.5, 41.9],
  "Europe/Stockholm": [18.07, 59.33],
  "Europe/Warsaw": [21.01, 52.23],
  "Europe/Istanbul": [28.98, 41.01],
  "Europe/Moscow": [37.62, 55.76],
  "Africa/Cairo": [31.24, 30.04],
  "Africa/Lagos": [3.38, 6.52],
  "Africa/Nairobi": [36.82, -1.29],
  "Africa/Johannesburg": [28.05, -26.2],
  "America/New_York": [-74.01, 40.71],
  "America/Toronto": [-79.38, 43.65],
  "America/Chicago": [-87.63, 41.88],
  "America/Denver": [-104.99, 39.74],
  "America/Phoenix": [-112.07, 33.45],
  "America/Los_Angeles": [-118.24, 34.05],
  "America/Vancouver": [-123.12, 49.28],
  "America/Mexico_City": [-99.13, 19.43],
  "America/Bogota": [-74.07, 4.71],
  "America/Lima": [-77.04, -12.05],
  "America/Sao_Paulo": [-46.63, -23.55],
  "America/Argentina/Buenos_Aires": [-58.38, -34.6],
};
