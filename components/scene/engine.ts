import { PAGE } from "@/lib/scenes";

// The art engine behind the scenes. A scene is drawn pixel by pixel into a small picture, matched to
// the scene's short palette, and dithered between its colours. Nothing is antialiased.

/** Red, green, blue (0 to 255) and, optionally, how much of it covers what is underneath (0 to 1). */
export type Colour = number[];
type Fill = (x: number, y: number, depth: number) => Colour | null;
type Paint = Colour | Fill;
type Point = number[];
/** Palette groups by name. They run dark to light, except `sky`, which runs from the top to the horizon. */
type Groups = Record<string, string>;

export type Scene = {
  /** Which look suits the scene: chunky clean pixels, or a fine, rich dither. */
  style: "pixel" | "dither";
  /** Overrides the style's calmness (see Palette). */
  calm?: number;
  day: Groups;
  night: Groups;
  /** The footer's parts that never move, painted once. */
  still(a: Art): void;
  /** The footer's moving parts, painted every frame over a copy of the still picture. */
  live(a: Art, t: number): void;
  /** The art at the top of the page. */
  hero(a: Art, t: number): void;
};

// ---------- Small sums ----------

const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33,
  9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
].map((v) => (v + 0.5) / 64);

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const frac = (v: number) => v - Math.floor(v);
export const wrap = (v: number, n: number) => ((v % n) + n) % n;
const smooth = (t: number) => t * t * (3 - 2 * t);
export const step = (a: number, b: number, v: number) => smooth(clamp((v - a) / (b - a)));

/** The same number between 0 and 1 for the same x and y, every time. */
export function hash(x: number, y = 0) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/** Smooth noise along a line, then over a plane, then several sizes of each added up. */
export function n1(x: number, seed = 0) {
  const i = Math.floor(x);
  const f = smooth(x - i);
  return hash(i, seed) * (1 - f) + hash(i + 1, seed) * f;
}
export function n2(x: number, y: number, seed = 0) {
  const i = Math.floor(x) + seed * 131;
  const j = Math.floor(y);
  const f = smooth(x - Math.floor(x));
  const g = smooth(y - j);
  return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g;
}
export const fbm = (x: number, y: number, seed = 0) =>
  n2(x, y, seed) * 0.55 + n2(x * 2.1, y * 2.1, seed + 1) * 0.29 + n2(x * 4.3, y * 4.3, seed + 2) * 0.16;
export const rough = (x: number, seed = 0) => n1(x, seed) * 0.55 + n1(x * 2.2, seed + 1) * 0.29 + n1(x * 4.7, seed + 2) * 0.16;

// ---------- Colour ----------

export const mixc = (a: Colour, b: Colour, t: number): Colour => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (hex: string): Colour => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** A colour part way along a run of colours: `tone` blends between neighbours, `pick` takes the nearest. */
export function tone(cols: Colour[], l: number): Colour {
  const v = clamp(l) * (cols.length - 1);
  const i = Math.max(0, Math.min(cols.length - 2, v | 0));
  return mixc(cols[i], cols[i + 1] ?? cols[i], v - i);
}
export const pick = (cols: Colour[], l: number) => cols[Math.min(cols.length - 1, (clamp(l) * cols.length) | 0)];
const fillOf = (paint: Paint): Fill => (typeof paint === "function" ? paint : () => paint);

// ---------- The picture ----------

/** What a scene draws on. x runs from the centre, y from the top; the footer is always 128 units tall. */
export class Art {
  /** Half the width, and the height, in units. */
  readonly L: number;
  readonly h: number;
  /** Colours, and how much each pixel is covered. */
  readonly d: Float32Array;
  readonly a: Float32Array;
  /** 1 where only sky has been painted so far. */
  readonly m: Uint8Array;
  /** 1 where a cloud was the last thing painted: near the top it melts away with the sky. */
  readonly mist: Uint8Array;
  private cloudy = false;
  /** The still picture that every frame starts from. */
  d0: Float32Array;
  private a0: Float32Array;
  /** While true, only the sky takes paint: how clouds, stars and the moon pass behind the land. */
  behind = false;
  /** Curves and places worked out in `still` that `live` needs again. */
  readonly curves: Record<string, (x: number) => number> = {};
  readonly places: Record<string, Point> = {};
  private painted = false;
  private light = false;

  constructor(
    readonly W: number,
    readonly H: number,
    /** Pixels per unit. */
    readonly s: number,
    readonly night: boolean,
    /** The palette groups of the current theme. */
    readonly p: Record<string, Colour[]>,
    /** True for the hero on phones and small tablets: a band of open sky above the name. */
    readonly band = false,
  ) {
    this.L = W / s / 2;
    this.h = H / s;
    this.d = new Float32Array(W * H * 3);
    this.a = new Float32Array(W * H);
    this.m = new Uint8Array(W * H);
    this.mist = new Uint8Array(W * H);
    this.d0 = this.d;
    this.a0 = this.a;
  }

  keepStill() {
    this.d0 = this.d.slice();
    this.a0 = this.a.slice();
    this.painted = true;
  }
  restart() {
    this.d.set(this.d0);
    this.a.set(this.a0);
    this.mist.fill(0);
    this.behind = false;
  }
  /** Everything painted so far is sky. */
  sky() {
    this.m.fill(1);
  }

  set(ix: number, iy: number, c: Colour) {
    if (ix < 0 || iy < 0 || ix >= this.W || iy >= this.H) return;
    const k = c.length > 3 ? c[3] : 1;
    if (k <= 0) return;
    const j = iy * this.W + ix;
    const i = j * 3;
    const { d, a } = this;
    if (this.behind) {
      if (!this.m[j]) return;
    } else if (!this.painted && !this.light) this.m[j] = 0;
    this.mist[j] = this.cloudy ? 1 : 0;
    if (k >= 1 || !a[j]) {
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
    } else {
      d[i] += (c[0] - d[i]) * k;
      d[i + 1] += (c[1] - d[i + 1]) * k;
      d[i + 2] += (c[2] - d[i + 2]) * k;
    }
    if (k > a[j]) a[j] = k;
  }

  /** One pixel, or a small square of n by n. */
  dot(x: number, y: number, c: Colour, n = 1) {
    const X = Math.floor((x + this.L) * this.s);
    const Y = Math.floor(y * this.s);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) this.set(X + i, Y + j, c);
  }

  /** Asks `f` for the colour of every pixel in a rectangle. */
  area(x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => Colour | null) {
    const { s, L, W, H } = this;
    const left = Math.max(0, Math.floor((x0 + L) * s));
    const right = Math.min(W, Math.ceil((x1 + L) * s));
    const bottom = Math.min(H, Math.ceil(y1 * s));
    for (let j = Math.max(0, Math.floor(y0 * s)); j < bottom; j++) {
      const y = (j + 0.5) / s;
      for (let i = left; i < right; i++) {
        const c = f((i + 0.5) / s - L, y);
        if (c) this.set(i, j, c);
      }
    }
  }
  all(f: (x: number, y: number) => Colour | null) {
    this.area(-this.L, 0, this.L, this.h, f);
  }

  /** A rectangle, at least one pixel each way. */
  box(x: number, y: number, w: number, h: number, paint: Paint) {
    const f = fillOf(paint);
    const { s, L } = this;
    const left = Math.round((x + L) * s);
    const right = Math.max(left + 1, Math.round((x + w + L) * s));
    const top = Math.round(y * s);
    const bottom = Math.max(top + 1, Math.round((y + h) * s));
    for (let j = top; j < bottom; j++)
      for (let i = left; i < right; i++) {
        const c = f((i + 0.5) / s - L, (j + 0.5) / s, 0);
        if (c) this.set(i, j, c);
      }
  }

  poly(points: Point[], paint: Paint) {
    const f = fillOf(paint);
    const { s, L } = this;
    const q = points.map(([x, y]) => [(x + L) * s, y * s]);
    const ys = q.map(([, y]) => y);
    const last = Math.min(this.H - 1, Math.ceil(Math.max(...ys)));
    for (let j = Math.max(0, Math.floor(Math.min(...ys))); j <= last; j++) {
      const y = j + 0.5;
      const cuts: number[] = [];
      for (let i = 0; i < q.length; i++) {
        const [ax, ay] = q[i];
        const [bx, by] = q[(i + 1) % q.length];
        if (ay <= y !== by <= y) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      cuts.sort((m, n) => m - n);
      for (let k = 0; k + 1 < cuts.length; k += 2)
        for (let i = Math.max(0, Math.round(cuts[k])); i < Math.min(this.W, Math.round(cuts[k + 1])); i++) {
          const c = f((i + 0.5) / s - L, y / s, 0);
          if (c) this.set(i, j, c);
        }
    }
  }

  disc(x: number, y: number, r: number, paint: Paint, ry = r) {
    const f = fillOf(paint);
    this.area(x - r, y - ry, x + r, y + ry, (u, v) => (((u - x) / r) ** 2 + ((v - y) / ry) ** 2 <= 1 ? f(u, v, 0) : null));
  }

  /** A line at least one pixel wide. */
  line(x0: number, y0: number, x1: number, y1: number, width: number, paint: Paint) {
    const f = fillOf(paint);
    const half = Math.max(width / 2, 0.55 / this.s);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const length = dx * dx + dy * dy || 1;
    this.area(Math.min(x0, x1) - half, Math.min(y0, y1) - half, Math.max(x0, x1) + half, Math.max(y0, y1) + half, (x, y) => {
      const t = clamp(((x - x0) * dx + (y - y0) * dy) / length);
      const u = x - x0 - dx * t;
      const v = y - y0 - dy * t;
      return u * u + v * v <= half * half ? f(x, y, 0) : null;
    });
  }
  path(points: Point[], width: number, paint: Paint) {
    for (let i = 1; i < points.length; i++) this.line(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1], width, paint);
  }
  /** A bend from one point to another, pulled toward (mx, my), whose width can change along the way. */
  curve(x0: number, y0: number, mx: number, my: number, x1: number, y1: number, width: number, paint: Paint, endWidth = width, n = 14) {
    let px = x0;
    let py = y0;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * mx + t * t * x1;
      const y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * my + t * t * y1;
      this.line(px, py, x, y, width + (endWidth - width) * t, paint);
      px = x;
      py = y;
    }
  }

  /** Everything below a skyline, down to y1. The fill is told how deep it is under the line. */
  land(top: (x: number) => number, paint: Paint, x0 = -this.L, x1 = this.L, y1 = this.h) {
    const f = fillOf(paint);
    const { s, L } = this;
    const right = Math.min(this.W, Math.ceil((x1 + L) * s));
    for (let i = Math.max(0, Math.floor((x0 + L) * s)); i < right; i++) {
      const x = (i + 0.5) / s - L;
      const line = top(x);
      for (let j = Math.max(0, Math.round(line * s)); j < Math.min(this.H, y1 * s); j++) {
        const y = (j + 0.5) / s;
        const c = f(x, y, y - line);
        if (c) this.set(i, j, c);
      }
    }
  }

  /** Light around a point. Light on the sky is still sky, so it leaves the mask alone. */
  glow(x: number, y: number, r: number, c: Colour, k = 1, ry = r) {
    this.light = true;
    this.area(x - r, y - ry, x + r, y + ry, (u, v) => {
      const q = 1 - Math.hypot((u - x) / r, (v - y) / ry);
      return q > 0 ? [c[0], c[1], c[2], k * q * q] : null;
    });
    this.light = false;
  }
  /** A band of mist. */
  veil(y0: number, y1: number, c: Colour, k: number, seed = 0) {
    const middle = (y0 + y1) / 2;
    const r = (y1 - y0) / 2;
    this.area(-this.L, y0, this.L, y1, (x, y) => {
      const q = 1 - Math.abs((y - middle) / r) + (fbm(x * 0.022 + seed * 9, y * 0.09, seed) - 0.5) * 1.3;
      return q > 0 ? [c[0], c[1], c[2], k * smooth(clamp(q))] : null;
    });
  }
  /** Leaves, blossom and coral: a ragged blob lit from the upper left. */
  tuft(x: number, y: number, rx: number, ry: number, cols: Colour[], seed = 1, { grain = 3, edge = 0.55, flat = 9 } = {}) {
    this.area(x - rx * 1.25, y - ry * 1.25, x + rx * 1.25, Math.min(y + ry * 1.25, y + flat), (a, b) => {
      const u = (a - x) / rx;
      const v = (b - y) / ry;
      const ragged = fbm((a - x) / grain + seed * 17, (b - y) / grain + seed * 5, 3);
      if (Math.hypot(u, v) + (ragged - 0.5) * edge * 2 > 1) return null;
      const speckle = n2(((a - x) / grain) * 1.7 + seed * 31, ((b - y) / grain) * 1.7, 7) - 0.5;
      return tone(cols, 0.5 - v * 0.42 - u * 0.24 + speckle * 0.75);
    });
  }
  /** A heaped cloud with a flat foot at y. */
  cloud(x: number, y: number, w: number, cols: Colour[], seed = 1) {
    this.cloudy = true;
    for (let i = 0; i < 9; i++) {
      const u = (i / 8 - 0.5) * 2;
      const r = w * (0.09 + 0.15 * (1 - u * u) * (0.6 + 0.7 * hash(seed, i)));
      const cx = x + u * w * 0.44;
      const cy = y - r * 0.55 - (1 - u * u) * w * 0.11 * hash(seed + 1, i);
      this.area(cx - r, cy - r, cx + r, Math.min(y, cy + r), (a, b) => {
        const p = (a - cx) / r;
        const q = (b - cy) / r;
        if (p * p + q * q > 1) return null;
        const shade = 0.95 * Math.max(0, (b - y + w * 0.3) / (w * 0.3)) ** 1.6;
        return tone(cols, 0.9 - q * 0.26 - p * 0.1 - shade + (n2((a - x) * 0.3, (b - y) * 0.5, seed) - 0.5) * 0.16);
      });
    }
    this.cloudy = false;
  }

  /** Water from y0 to y1: what stands above it, upside down, rippling and tinted. */
  reflect(y0: number, y1: number, { t = 0, amp = 1, tint, k = 0.3, squash = 1 }: { t?: number; amp?: number; tint: Colour[]; k?: number; squash?: number }) {
    const { s, W, H, d } = this;
    const top = Math.round(y0 * s);
    const bottom = Math.min(H, Math.round(y1 * s));
    const row = new Float32Array(W * 3);
    for (let j = top; j < bottom; j++) {
      const from = Math.max(0, top - 1 - Math.round((j - top) * squash));
      row.set(d.subarray(from * W * 3, (from + 1) * W * 3));
      const c = tone(tint, (j - top) / Math.max(1, bottom - top));
      const w = amp * (0.35 + ((j - top) / s) * 0.055) * s;
      for (let i = 0; i < W; i++) {
        const x = clamp(Math.round(i + Math.sin(j * 1.9 + t * 2.1 + i * 0.013) * w + Math.sin(j * 0.63 - t * 1.4) * w * 0.7), 0, W - 1) * 3;
        this.set(i, j, [row[x] + (c[0] - row[x]) * k, row[x + 1] + (c[1] - row[x + 1]) * k, row[x + 2] + (c[2] - row[x + 2]) * k]);
      }
    }
  }
  /** Light broken up on water, spreading out below its source. */
  glints(y0: number, y1: number, x: number, spread: number, c: Colour, t: number, n = 60, seed = 5) {
    for (let i = 0; i < n; i++) {
      if (Math.sin(t * (0.9 + hash(i, seed + 4) * 1.6) + i * 2.4) <= -0.1) continue;
      const q = hash(i, seed) ** 1.3;
      const u = (hash(i, seed + 1) + hash(i, seed + 2) - 1) * spread * (0.4 + q * 1.3);
      const l = 1 + (2 + 5 * hash(i, seed + 3)) * (0.3 + q);
      this.box(x + u - l / 2, y0 + 0.5 + q * (y1 - y0 - 1), l, 0.7, c);
    }
  }
  /** Twinkling stars down to y1, always behind the land. */
  stars(n: number, y1: number, cols: Colour[], t: number, seed = 1) {
    const was = this.behind;
    this.behind = true;
    const q = 1 / this.s;
    for (let i = 0; i < n; i++) {
      const x = (hash(i, seed) - 0.5) * this.L * 2;
      const y = hash(i, seed + 1) ** 1.3 * y1;
      const twinkle = 0.62 + 0.38 * Math.sin(t * (0.5 + hash(i, seed + 2) * 1.8) + i * 5);
      this.dot(x, y, tone(cols, hash(i, seed + 3) ** 1.6 * twinkle + 0.12));
      if (hash(i, seed + 4) > 0.965 && twinkle > 0.55) {
        for (const [u, v] of [[q, 0], [-q, 0], [0, q], [0, -q]]) this.dot(x + u, y + v, tone(cols, 0.4 * twinkle));
      }
    }
    this.behind = was;
  }
  bird(x: number, y: number, r: number, beat: number, c: Colour) {
    const tip = y - r * (0.25 + Math.sin(beat) * 0.6);
    this.line(x - r, tip, x, y, 0, c);
    this.line(x, y, x + r, tip, 0, c);
  }
  /** A small drawing written out as rows of letters, each letter a colour. */
  sprite(rows: string[], x: number, y: number, colours: Record<string, Colour>) {
    const X = Math.round((x + this.L) * this.s);
    const Y = Math.round(y * this.s);
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (colours[row[i]]) this.set(X + i, Y + j, colours[row[i]]);
    });
  }
}

// ---------- Matching to the palette ----------

/**
 * Turns any colour into the best pair of palette colours and how much of each. Answers are kept, one
 * per colour rounded to 5 bits a channel. `calm` keeps the pairs close together: high for clean pixel
 * art, low for a rich dither.
 */
class Palette {
  readonly first = new Int16Array(32768).fill(-1);
  readonly second = new Int16Array(32768);
  readonly ratio = new Float32Array(32768);
  constructor(
    readonly c: Colour[],
    private calm: number,
  ) {
    const light = ([r, g, b]: Colour) => r * 0.3 + g * 0.59 + b * 0.11;
    this.c = c.slice().sort((a, b) => light(a) - light(b));
  }
  find(key: number) {
    const r = ((key >> 10) & 31) * 8.226;
    const g = ((key >> 5) & 31) * 8.226;
    const b = (key & 31) * 8.226;
    const { c, calm } = this;
    let best = Infinity;
    for (let i = 0; i < c.length; i++)
      for (let j = i; j < c.length; j++) {
        const p = c[i];
        const x = c[j][0] - p[0];
        const y = c[j][1] - p[1];
        const z = c[j][2] - p[2];
        const apart = 2 * x * x + 4 * y * y + 3 * z * z;
        const t = apart ? clamp((2 * (r - p[0]) * x + 4 * (g - p[1]) * y + 3 * (b - p[2]) * z) / apart) : 0;
        const miss = 2 * (p[0] + x * t - r) ** 2 + 4 * (p[1] + y * t - g) ** 2 + 3 * (p[2] + z * t - b) ** 2 + calm * apart * t * (1 - t);
        if (miss < best) {
          best = miss;
          this.first[key] = i;
          this.second[key] = j;
          this.ratio[key] = t;
        }
      }
  }
}

// ---------- One canvas on the page ----------

const STYLES = { pixel: { px: 3, small: 2, calm: 0.13 }, dither: { px: 2, small: 1.5, calm: 0.05 } };

/** How much of the footer's sky shows: none at the top edge, all of it by the middle, with an uneven border. */
function skyFade(x: number, y: number, h: number) {
  const lift = (fbm(x * 0.0045, y * 0.012, 9) - 0.5) * 0.34 * step(0, h * 0.36, y);
  return smooth(clamp(y / (h * 0.56) + lift)) * step(0, h * 0.24, y);
}
/** Up to this width there is no room beside the text, so the hero is a band above the name (`.scene-hero` in globals.css). */
const BAND_WIDTH = 900;
/** Where the hero's art may be: beside the text and above the name, never behind them. */
function heroRoom(x: number, y: number, w: number, h: number) {
  if (w <= BAND_WIDTH) return 1 - step(h * 0.72, h - 6, y);
  const away = Math.abs(x - w / 2) - Math.min(320, w / 2 - 20);
  return Math.max(step(6, 90, away), 1 - step(34, 62, y)) * (1 - step(h * 0.6, h - 8, y));
}

export type Look = { night: boolean; grey: boolean; t: number };

/** A scene's footer or hero art on a canvas that fills its parent. Set up again when the size or look changes. */
export class Frame {
  private ctx: CanvasRenderingContext2D;
  private key = "";
  private scene?: Scene;
  private art!: Art;
  private img!: ImageData;
  /** The scene's palette; the same with tints toward the page, for the fade; and the sky's alone, for open sky. */
  private full!: Palette;
  private melt!: Palette;
  private air!: Palette;
  private page!: Colour;
  private ramp!: [Colour, Colour];
  private keep!: Float32Array;
  private solid!: Float32Array;

  constructor(
    private el: HTMLCanvasElement,
    private part: "hero" | "foot",
    /** A fixed pixel size, for small previews. */
    private px?: number,
  ) {
    this.ctx = el.getContext("2d")!;
  }

  private setUp(scene: Scene, w: number, h: number, night: boolean, grey: boolean) {
    const { el, part } = this;
    const style = STYLES[scene.style];
    const band = part === "hero" && w <= BAND_WIDTH;
    // A whole number of the screen's own pixels, or the squares come out uneven and shimmer.
    const dots = window.devicePixelRatio || 1;
    const px = this.px ?? Math.max(1, Math.round((w < 520 ? style.small : style.px) * dots - 0.01)) / dots;
    const W = Math.ceil(w / px);
    const H = Math.round(h / px);
    // The hero is drawn at the same scale as the footer, whose 128 units fill its height.
    const s = (part === "foot" ? h : band ? 320 : 384) / px / 128;
    const groups = Object.fromEntries(Object.entries(night ? scene.night : scene.day).map(([k, v]) => [k, v.split(" ").map(rgb)]));
    el.width = W;
    el.height = H;
    el.style.width = `${W * px}px`;
    el.style.height = `${H * px}px`;

    this.art = new Art(W, H, s, night, groups, band);
    if (part === "foot") scene.still(this.art);
    this.art.keepStill();
    this.img = this.ctx.createImageData(W, H);

    this.page = rgb((night ? PAGE.night : PAGE.day).slice(1));
    this.ramp = night ? [this.page, rgb("dcdce6")] : [rgb("3a3d46"), this.page];
    const greys = [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => mixc(...this.ramp, v));
    const cols = grey ? greys : Object.values(groups).flat();
    // Tints between the page and the sky: in greys, between the page and the two shades nearest it.
    const near = grey ? (night ? greys.slice(1, 3) : greys.slice(3, 5)) : groups.sky;
    const tints = near.flatMap((c) => [mixc(this.page, c, 0.3), mixc(this.page, c, 0.65)]);
    this.full = new Palette(cols, scene.calm ?? style.calm);
    this.melt = new Palette([this.page, ...tints, ...cols], 0.02);
    this.air = new Palette([this.page, ...tints, ...(grey ? greys : groups.sky)], 0.02);

    this.keep = Float32Array.from({ length: W * H }, (_, i) => {
      const x = (i % W) * px;
      const y = Math.floor(i / W) * px;
      return part === "hero" ? heroRoom(x, y, w, h) : skyFade(x, y, h);
    });
    this.solid = Float32Array.from({ length: H }, (_, j) => step(0, h * 0.13, j * px));
  }

  draw(scene: Scene, { night, grey, t }: Look) {
    const host = this.el.parentElement;
    const w = host?.clientWidth ?? 0;
    const h = host?.clientHeight ?? 0;
    if (!w || !h) return;
    const key = [w, h, night, grey, window.devicePixelRatio].join();
    if (scene !== this.scene || key !== this.key) {
      this.setUp(scene, w, h, night, grey);
      this.scene = scene;
      this.key = key;
    }

    const { art, page, ramp, keep, solid, full, melt, air } = this;
    const { W, H, d, a, d0, m, mist } = art;
    const out = this.img.data;
    const hero = this.part === "hero";
    const coarse = scene.style === "pixel";
    art.restart();
    if (hero) scene.hero(art, t);
    else scene.live(art, t);

    for (let y = 0, j = 0; y < H; y++)
      for (let x = 0; x < W; x++, j++) {
        const dither = BAYER[((y & 7) << 3) | (x & 7)];
        const i = j * 3;
        const q = j * 4;
        let r = d[i];
        let g = d[i + 1];
        let b = d[i + 2];
        let shows = 1;
        let own = 1;
        if (hero) {
          if (a[j] * keep[j] <= dither) {
            out[q + 3] = 0;
            continue;
          }
        } else if (keep[j] < 1) {
          // Mountains, the moon and birds keep their shape near the top; only the open sky melts away.
          if (mist[j]) own = 0;
          else if (m[j]) own = clamp((Math.abs(r - d0[i]) + Math.abs(g - d0[i + 1]) + Math.abs(b - d0[i + 2])) / 80);
          shows = keep[j] + (Math.max(keep[j], solid[y]) - keep[j]) * own;
        }
        if (grey) {
          const l = clamp((r * 0.3 + g * 0.59 + b * 0.11) / 255);
          r = ramp[0][0] + (ramp[1][0] - ramp[0][0]) * l;
          g = ramp[0][1] + (ramp[1][1] - ramp[0][1]) * l;
          b = ramp[0][2] + (ramp[1][2] - ramp[0][2]) * l;
        }
        let palette = full;
        let round = 0.5;
        if (shows < 1) {
          palette = own < 0.12 ? air : melt;
          round = BAYER[(((x + 3) & 7) << 3) | ((y + 5) & 7)]; // uneven rounding, so pale tints show no contour lines
          r = page[0] + (r - page[0]) * shows;
          g = page[1] + (g - page[1]) * shows;
          b = page[2] + (b - page[2]) * shows;
        }
        const colour = ((clamp(r, 0, 255) / 8.226 + round) << 10) | ((clamp(g, 0, 255) / 8.226 + round) << 5) | (clamp(b, 0, 255) / 8.226 + round);
        if (palette.first[colour] < 0) palette.find(colour);
        const threshold = coarse && shows === 1 ? BAYER[((y & 3) << 4) | ((x & 3) << 1)] : dither;
        const c = palette.c[palette.ratio[colour] > threshold ? palette.second[colour] : palette.first[colour]];
        out[q] = c[0];
        out[q + 1] = c[1];
        out[q + 2] = c[2];
        out[q + 3] = !hero && c === page ? 0 : 255;
      }
    this.ctx.putImageData(this.img, 0, 0);
  }
}
