"use client";

import { useEffect, useRef } from "react";
import { type Camera, flight, type LonLat, pan, PLACE_BOX, project, radius, zoomAt } from "@/lib/globe";

// A dotted globe in WebGL, for the place card in the intro and the clock card in the footer.
//
// Each pixel on the globe's face is turned back into a longitude and latitude (an orthographic
// projection), and the dots stand on a grid of latitude and longitude, so they turn with the globe and
// shrink toward its rim. Land dots are larger and darker than sea dots. As the reader zooms, the grid
// gets finer by halves and the next level fades in, so the dots keep a steady size on screen. Land comes
// from two masks drawn from Natural Earth (scripts/land-masks.mjs): the whole world, and a sharper
// square around the home location that takes over when zoomed in.
//
// The card decides when it is open; while open the globe flies in toward `target` (lib/globe.ts,
// `flight`), then belongs to the reader: drag to turn it, scroll or pinch to zoom toward the pointer.

export type Pin = { at: LonLat; tone: "accent" | "ok" };

type Props = {
  open: boolean;
  /** When the card last opened (performance.now()); a new value flies in again. */
  openedAt: number;
  target: Camera;
  pins: Pin[];
  /** Labelled once the reader has zoomed in far enough. */
  city?: { at: LonLat; name: string };
  /** 0 to 1: how much tea has been poured on the map (an Easter egg). */
  tea?: number;
  /** Told the scale whenever the reader zooms. */
  onZoom?: (scale: number) => void;
};

const VERTEX = `attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_size;      // CSS pixels
uniform float u_dpr;
uniform float u_time;     // seconds
uniform vec3 u_view;      // lon, lat (degrees), scale
uniform sampler2D u_world;
uniform sampler2D u_place;
uniform vec4 u_box;       // the sharp mask: west, south, east, north
uniform float u_ready;    // 1 once the masks have loaded
uniform vec3 u_bg;
uniform vec3 u_land;
uniform vec3 u_sea;
uniform vec3 u_pin_a;
uniform vec3 u_pin_b;
uniform vec4 u_pins;      // two pins: lon, lat, lon, lat
uniform vec2 u_has;       // whether each pin shows
uniform float u_tea;

const float RAD = 0.017453293;
const float FILL = 0.44;
const float GAP = 4.2;    // CSS pixels between dots at the centre

float isLand(vec2 ll) {
  if (u_ready < 0.5) return 0.0;
  float lon = mod(ll.x + 180.0, 360.0) - 180.0;
  vec2 inBox = vec2((lon - u_box.x) / (u_box.z - u_box.x), (u_box.w - ll.y) / (u_box.w - u_box.y));
  if (inBox.x > 0.0 && inBox.x < 1.0 && inBox.y > 0.0 && inBox.y < 1.0) {
    return step(0.5, texture2D(u_place, inBox).r);
  }
  vec2 uv = vec2((lon + 180.0) / 360.0, (90.0 - ll.y) / 180.0);
  return step(0.5, texture2D(u_world, uv).r);
}

// A place on the globe's face, in globe radii; z > 0 faces the reader.
vec3 toFace(vec2 ll) {
  float lat0 = u_view.y * RAD;
  float lat = ll.y * RAD;
  float d = (ll.x - u_view.x) * RAD;
  return vec3(
    cos(lat) * sin(d),
    cos(lat0) * sin(lat) - sin(lat0) * cos(lat) * cos(d),
    sin(lat0) * sin(lat) + cos(lat0) * cos(lat) * cos(d)
  );
}

// The place under a point of the face (q in globe radii, z its depth).
vec2 fromFace(vec2 q, float z) {
  float lat0 = u_view.y * RAD;
  float lat = asin(clamp(z * sin(lat0) + q.y * cos(lat0), -1.0, 1.0));
  float lon = atan(q.x, z * cos(lat0) - q.y * sin(lat0));
  return vec2(u_view.x + lon / RAD, lat / RAD);
}

// How much of the nearest dot on a grid with rows \`gap\` degrees apart covers this pixel, and its colour.
vec4 dotOn(vec2 ll, float gap, vec2 px, vec2 mid, float R) {
  float row = floor(ll.y / gap + 0.5) * gap;
  float step = gap / max(cos(row * RAD), 0.05);
  float col = floor(ll.x / step + 0.5) * step;
  vec2 at = vec2(col, row);
  vec3 f = toFace(at);
  if (f.z <= 0.0) return vec4(0.0);
  float land = isLand(at);
  float r = mix(0.55, 1.0, land) * mix(0.55, 1.0, f.z);
  float d = length(px - (mid + f.xy * R));
  float aa = 0.7 / u_dpr;
  float cover = 1.0 - smoothstep(r - aa, r + aa, d);
  vec3 land_c = mix(u_land, vec3(0.31, 0.49, 0.18), clamp(u_tea * 1.6, 0.0, 1.0));
  vec3 sea_c = mix(u_sea, vec3(0.72, 0.47, 0.23), u_tea);
  vec3 c = mix(sea_c, land_c, land);
  float strength = mix(0.55 + 0.45 * u_tea, 1.0, land) * mix(0.4, 1.0, f.z);
  return vec4(c, cover * strength);
}

vec3 pin(vec3 color, vec2 ll, vec3 ink, vec2 px, vec2 mid, float R, float phase) {
  vec3 f = toFace(ll);
  if (f.z <= 0.0) return color;
  float d = length(px - (mid + f.xy * R));
  float aa = 0.7 / u_dpr;
  float w = fract(u_time / 2.2 + phase);
  float ringR = mix(4.0, 16.0, w);
  float ring = (1.0 - smoothstep(0.0, 1.1, abs(d - ringR))) * (1.0 - w) * 0.8;
  color = mix(color, ink, ring);
  color = mix(color, ink, (1.0 - smoothstep(4.0, 7.0, d)) * 0.12);
  color = mix(color, u_bg, 1.0 - smoothstep(4.3 - aa, 4.3 + aa, d));
  return mix(color, ink, 1.0 - smoothstep(3.0 - aa, 3.0 + aa, d));
}

void main() {
  vec2 px = gl_FragCoord.xy / u_dpr; // CSS pixels, y up like the face
  vec2 mid = u_size * 0.5;
  float R = min(u_size.x, u_size.y) * FILL * u_view.z;
  vec2 q = (px - mid) / R;
  float rho = length(q);
  vec3 color = u_bg;

  if (rho < 1.0) {
    vec2 ll = fromFace(q, sqrt(1.0 - rho * rho));
    float want = GAP / R / RAD;
    float level = ceil(log2(want));
    float coarse = exp2(level);
    float fine = level - log2(want); // 0 to 1: how far toward the finer grid
    vec4 a = dotOn(ll, coarse, px, mid, R);
    vec4 b = dotOn(ll, coarse * 0.5, px, mid, R);
    color = mix(color, a.rgb, a.a);
    color = mix(color, b.rgb, b.a * fine);
  }

  // A hairline rim, so it reads as a ball at every zoom.
  float edge = abs(rho * R - R);
  color = mix(color, u_sea, (1.0 - smoothstep(0.0, 1.0, edge)) * 0.45);

  if (u_has.x > 0.5) color = pin(color, u_pins.xy, u_pin_a, px, mid, R, 0.0);
  if (u_has.y > 0.5) color = pin(color, u_pins.zw, u_pin_b, px, mid, R, 0.5);
  gl_FragColor = vec4(color, 1.0);
}
`;

/** Reads a colour variable as 0 to 1 RGB, through the browser, so any CSS colour works. */
function readColor(probe: HTMLElement, name: string): [number, number, number] {
  probe.style.color = `var(${name})`;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return [0.5, 0.5, 0.5];
  ctx.fillStyle = getComputedStyle(probe).color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

let masks: Promise<[HTMLImageElement, HTMLImageElement]> | null = null;
function loadMasks() {
  const load = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  masks ??= Promise.all([load("/map/world.png"), load("/map/place.png")]);
  return masks;
}

export default function Globe({ open, openedAt, target, pins, city, tea = 0, onZoom }: Props) {
  const box = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const state = useRef({ open, openedAt, target, pins, city, tea, onZoom, manual: null as Camera | null, camera: target });
  // The drawing loop reads the latest props from here. Declared first, so it runs before the effects below.
  useEffect(() => {
    Object.assign(state.current, { open, openedAt, target, pins, city, tea, onZoom });
  });

  // A new opening flies in again.
  useEffect(() => {
    state.current.manual = null;
  }, [openedAt]);

  // Set up WebGL once; draw only while the card is open.
  const play = useRef<() => void>(() => {});
  useEffect(() => {
    const el = canvas.current;
    const surface = box.current;
    if (!el || !surface) return;
    const gl = el.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: false });
    if (!gl) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const texture = (unit: number) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const worldTex = texture(0);
    const placeTex = texture(1);
    gl.uniform1i(u("u_world"), 0);
    gl.uniform1i(u("u_place"), 1);
    gl.uniform4f(u("u_box"), PLACE_BOX[0], PLACE_BOX[1], PLACE_BOX[2], PLACE_BOX[3]);
    let ready = 0;
    loadMasks()
      .then(([world, place]) => {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, worldTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, world);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, placeTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, place);
        ready = 1;
      })
      .catch(() => {});

    // Colours follow the theme.
    const colors = () => {
      const probe = surface;
      const saved = probe.style.color;
      const read = (name: string) => readColor(probe, name);
      gl.uniform3fv(u("u_bg"), read("--globe-bg"));
      gl.uniform3fv(u("u_land"), read("--globe-land"));
      gl.uniform3fv(u("u_sea"), read("--globe-sea"));
      gl.uniform3fv(u("u_pin_a"), read("--accent"));
      gl.uniform3fv(u("u_pin_b"), read("--ok"));
      probe.style.color = saved;
    };
    colors();
    const themeWatch = new MutationObserver(() => {
      colors();
      draw(performance.now());
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    let shownTea = state.current.tea;
    let last = performance.now();
    let frame = 0;
    function draw(now: number) {
      const s = state.current;
      const w = el!.clientWidth;
      const h = el!.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if (el!.width !== Math.round(w * dpr) || el!.height !== Math.round(h * dpr)) {
        el!.width = Math.round(w * dpr);
        el!.height = Math.round(h * dpr);
      }
      gl!.viewport(0, 0, el!.width, el!.height);
      const cam = s.manual ?? flight(s.target, s.openedAt, now, reduced);
      s.camera = cam;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      shownTea += (s.tea - shownTea) * Math.min(1, dt * 4);

      gl!.uniform2f(u("u_size"), w, h);
      gl!.uniform1f(u("u_dpr"), dpr);
      gl!.uniform1f(u("u_time"), reduced ? 0.6 : now / 1000);
      gl!.uniform3f(u("u_view"), cam.lon, cam.lat, cam.scale);
      gl!.uniform1f(u("u_ready"), ready);
      gl!.uniform1f(u("u_tea"), shownTea);
      const [p1, p2] = s.pins;
      gl!.uniform4f(u("u_pins"), p1?.at[0] ?? 0, p1?.at[1] ?? 0, p2?.at[0] ?? 0, p2?.at[1] ?? 0);
      gl!.uniform2f(u("u_has"), p1 ? 1 : 0, p2 ? 1 : 0);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);

      // The city's name, once it is close enough to read.
      const tag = label.current;
      if (tag && s.city) {
        const R = radius(w, h, cam.scale);
        const at = project(cam, s.city.at);
        const strength = at.visible ? Math.min(1, Math.max(0, (cam.scale - 22) / 14)) : 0;
        tag.style.opacity = String(strength);
        tag.style.translate = `${w / 2 + at.x * R}px ${h / 2 - at.y * R}px`;
      }
    }
    const loop = (now: number) => {
      draw(now);
      frame = state.current.open ? requestAnimationFrame(loop) : 0;
    };
    play.current = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    if (state.current.open) play.current();

    // Drag to turn, scroll or pinch to zoom toward the pointer.
    const take = (next: Camera) => {
      state.current.manual = next;
      state.current.camera = next;
      state.current.onZoom?.(next.scale);
      play.current();
    };
    const offset = (x: number, y: number) => {
      const r = surface.getBoundingClientRect();
      return { x: x - r.left - r.width / 2, y: y - r.top - r.height / 2, w: r.width, h: r.height };
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const { x, y, w, h } = offset(e.clientX, e.clientY);
      const rate = e.ctrlKey || e.metaKey ? 0.01 : e.deltaMode === 1 ? 0.05 : 0.0025;
      let next = zoomAt(state.current.camera, Math.exp(-e.deltaY * rate), x, y, w, h);
      if (!(e.ctrlKey || e.metaKey) && e.deltaX) next = pan(next, -e.deltaX, 0, w, h);
      take(next);
    };
    const pointers = new Map<number, { x: number; y: number }>();
    const onDown = (e: PointerEvent) => {
      surface.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      surface.dataset.dragging = "";
    };
    const onMove = (e: PointerEvent) => {
      const before = pointers.get(e.pointerId);
      if (!before) return;
      const now = { x: e.clientX, y: e.clientY };
      const { w, h } = offset(0, 0);
      if (pointers.size === 2) {
        const other = [...pointers.entries()].find(([id]) => id !== e.pointerId)![1];
        const was = Math.hypot(before.x - other.x, before.y - other.y);
        const is = Math.hypot(now.x - other.x, now.y - other.y);
        const midNow = offset((now.x + other.x) / 2, (now.y + other.y) / 2);
        const moved = pan(state.current.camera, (now.x - before.x) / 2, (now.y - before.y) / 2, w, h);
        take(was > 0 ? zoomAt(moved, is / was, midNow.x, midNow.y, w, h) : moved);
      } else {
        take(pan(state.current.camera, now.x - before.x, now.y - before.y, w, h));
      }
      pointers.set(e.pointerId, now);
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (!pointers.size) delete surface.dataset.dragging;
    };
    surface.addEventListener("wheel", onWheel, { passive: false });
    surface.addEventListener("pointerdown", onDown);
    surface.addEventListener("pointermove", onMove);
    surface.addEventListener("pointerup", onUp);
    surface.addEventListener("pointercancel", onUp);

    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      themeWatch.disconnect();
      surface.removeEventListener("wheel", onWheel);
      surface.removeEventListener("pointerdown", onDown);
      surface.removeEventListener("pointermove", onMove);
      surface.removeEventListener("pointerup", onUp);
      surface.removeEventListener("pointercancel", onUp);
    };
  }, []);

  useEffect(() => {
    if (open) play.current();
  }, [open, openedAt]);

  return (
    <span ref={box} className="globe-surface">
      <canvas ref={canvas} className="block size-full" />
      {city ? (
        <span ref={label} className="globe-city" style={{ opacity: 0 }}>
          {city.name}
        </span>
      ) : null}
    </span>
  );
}
