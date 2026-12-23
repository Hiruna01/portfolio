// Draws the land masks the globe samples (components/globe/globe.tsx) and writes them to public/map.
//
//   node scripts/land-masks.mjs
//
// The land is Natural Earth's (public domain), as packaged by world-atlas. Each mask is an
// equirectangular grayscale PNG: white is land. `world.png` covers the whole planet from the 1:50m
// land; `place.png` is a sharper square around the home location from the 1:10m land, which the globe
// switches to when zoomed far in. Re-run this after moving the location far from Sri Lanka, with the
// new box in PLACE below.

import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { deflateSync } from "node:zlib";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const read = (name) => JSON.parse(readFileSync(require.resolve(`world-atlas/${name}`), "utf8"));

// The sharp box around the home location, in degrees. Keep it in step with PLACE_BOX in lib/globe.ts.
const PLACE = { west: 78.3, east: 83.3, south: 5.4, north: 10.4 };

/** Every ring of every polygon in a GeoJSON feature collection, as [lon, lat] lists. */
function rings(collection) {
  const out = [];
  for (const f of collection.features ?? [collection]) {
    const g = f.geometry ?? f;
    const polygons = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
    for (const polygon of polygons) for (const ring of polygon) out.push(ring);
  }
  return out;
}

/**
 * Makes a ring's longitudes continuous where it crosses the date line (180° to -180°), and returns
 * it with shifted copies, so both sides of the map get their part. A ring that goes all the way round
 * (Antarctica) is closed along the pole.
 */
function unwrap(ring) {
  const out = [[ring[0][0], ring[0][1]]];
  for (let i = 1; i < ring.length; i++) {
    const prev = out[out.length - 1][0];
    let lon = ring[i][0];
    while (lon - prev > 180) lon -= 360;
    while (lon - prev < -180) lon += 360;
    out.push([lon, ring[i][1]]);
  }
  if (Math.abs(out[out.length - 1][0] - out[0][0]) > 180) {
    const pole = out.reduce((sum, p) => sum + p[1], 0) < 0 ? -90 : 90;
    out.push([out[out.length - 1][0], pole], [out[0][0], pole], [out[0][0], out[0][1]]);
  }
  const lons = out.map((p) => p[0]);
  const copies = [out];
  if (Math.min(...lons) < -180) copies.push(out.map(([lon, lat]) => [lon + 360, lat]));
  if (Math.max(...lons) > 180) copies.push(out.map(([lon, lat]) => [lon - 360, lat]));
  return copies;
}

/**
 * Fills the rings into a width × height grid covering the box, with the even-odd rule, one scanline
 * per row through each pixel's centre.
 */
function rasterise(allRings, width, height, box) {
  const px = new Uint8Array(width * height);
  const toX = (lon) => ((lon - box.west) / (box.east - box.west)) * width;
  const toY = (lat) => ((box.north - lat) / (box.north - box.south)) * height;
  const edges = [];
  for (const ring of allRings.flatMap(unwrap)) {
    for (let i = 0; i < ring.length - 1; i++) {
      const [x0, y0] = [toX(ring[i][0]), toY(ring[i][1])];
      const [x1, y1] = [toX(ring[i + 1][0]), toY(ring[i + 1][1])];
      if (y0 === y1) continue;
      const top = Math.min(y0, y1), bottom = Math.max(y0, y1);
      if (bottom < 0 || top > height) continue;
      edges.push({ top, bottom, x0, y0, slope: (x1 - x0) / (y1 - y0) });
    }
  }
  edges.sort((a, b) => a.top - b.top);
  for (let row = 0; row < height; row++) {
    const y = row + 0.5;
    const xs = [];
    for (const e of edges) {
      if (e.top > y) break;
      if (e.bottom <= y) continue;
      xs.push(e.x0 + (y - e.y0) * e.slope);
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const from = Math.max(0, Math.ceil(xs[k] - 0.5));
      const to = Math.min(width - 1, Math.floor(xs[k + 1] - 0.5));
      for (let x = from; x <= to; x++) px[row * width + x] = 255;
    }
  }
  return px;
}

// A minimal PNG writer: 8-bit grayscale, no filtering.
const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(bytes) {
  let c = -1;
  for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function png(pixels, width, height) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 0; // grayscale
  const raw = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++) raw.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync("public/map", { recursive: true });

const world50 = read("land-50m.json");
const world = rasterise(rings(feature(world50, world50.objects.land)), 2048, 1024, { west: -180, east: 180, south: -90, north: 90 });
writeFileSync("public/map/world.png", png(world, 2048, 1024));

const world10 = read("land-10m.json");
const place = rasterise(rings(feature(world10, world10.objects.land)), 1024, 1024, PLACE);
writeFileSync("public/map/place.png", png(place, 1024, 1024));

console.log("Wrote public/map/world.png and public/map/place.png");
