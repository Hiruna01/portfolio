"use strict";
// The art engine for worlds.html. Scenes are drawn pixel by pixel into a small picture, matched to a
// short palette, and dithered between its colours. Nothing is antialiased, so every pixel is a choice.
const BAYER = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21].map((v) => (v + 0.5) / 64);
const hash = (x, y = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), smooth = (t) => t * t * (3 - 2 * t), step = (a, b, v) => smooth(clamp((v - a) / (b - a)));
const n1 = (x, s = 0) => { const i = Math.floor(x), f = smooth(x - i); return hash(i, s) * (1 - f) + hash(i + 1, s) * f; };
const n2 = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), g = smooth(y - j), h = (a, b) => hash(a + s * 131, b); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
const fbm = (x, y, s = 0) => n2(x, y, s) * 0.55 + n2(x * 2.1, y * 2.1, s + 1) * 0.29 + n2(x * 4.3, y * 4.3, s + 2) * 0.16;
const rough = (x, s = 0) => n1(x, s) * 0.55 + n1(x * 2.2, s + 1) * 0.29 + n1(x * 4.7, s + 2) * 0.16;
const TAU = Math.PI * 2, frac = (v) => v - Math.floor(v), wrap = (v, n) => ((v % n) + n) % n;
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (s) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
const tone = (cols, l) => { l = clamp(l) * (cols.length - 1); const i = Math.min(cols.length - 2, l | 0); return mixc(cols[i], cols[i + 1], l - i); };
const pick = (cols, l) => cols[Math.min(cols.length - 1, (clamp(l) * cols.length) | 0)];

// The picture. x runs from the centre, y from the top; the footer is always 128 units tall.
class Art {
  constructor(W, H, s, night, groups) {
    Object.assign(this, { W, H, s, night, p: groups, L: W / s / 2, h: H / s, behind: false, light: false, floorRow: H, d: new Float32Array(W * H * 3), a: new Float32Array(W * H), m: new Uint8Array(W * H) });
  }
  keepStill() { this.d0 = this.d.slice(); this.a0 = this.a.slice(); this.painted = true; }
  restart() { this.d.set(this.d0); this.a.set(this.a0); }
  sky() { this.m.fill(1); } // everything painted so far is sky: `behind` draws only there
  set(ix, iy, c, k = 1) {
    if (ix < 0 || iy < 0 || ix >= this.W || iy >= this.floorRow || k <= 0) return; const j = iy * this.W + ix, i = j * 3, { d, a } = this;
    if (this.behind) { if (!this.m[j]) return; } else if (!this.painted && !this.light) this.m[j] = 0;
    if (c.length > 3) k *= c[3];
    if (k >= 1 || !a[j]) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; if (k > a[j]) a[j] = k; } else { d[i] += (c[0] - d[i]) * k; d[i + 1] += (c[1] - d[i + 1]) * k; d[i + 2] += (c[2] - d[i + 2]) * k; if (k > a[j]) a[j] = k; }
  }
  dot(x, y, c, n = 1) { const X = Math.floor((x + this.L) * this.s), Y = Math.floor(y * this.s); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) this.set(X + i, Y + j, c); }
  area(x0, y0, x1, y1, f) {
    const { s, L, W, H } = this, a = Math.max(0, Math.floor((x0 + L) * s)), b = Math.min(W, Math.ceil((x1 + L) * s)), c = Math.max(0, Math.floor(y0 * s)), e = Math.min(H, Math.ceil(y1 * s));
    for (let j = c; j < e; j++) { const y = (j + 0.5) / s; for (let i = a; i < b; i++) { const v = f((i + 0.5) / s - L, y); if (v) this.set(i, j, v); } }
  }
  all(f) { this.area(-this.L, 0, this.L, this.h, f); }
  box(x, y, w, h, c) { const f = typeof c === "function" ? c : null; const { s, L } = this, a = Math.round((x + L) * s), b = Math.max(a + 1, Math.round((x + w + L) * s)), e = Math.round(y * s), g = Math.max(e + 1, Math.round((y + h) * s)); for (let j = e; j < g; j++) for (let i = a; i < b; i++) { const v = f ? f((i + 0.5) / s - L, (j + 0.5) / s) : c; if (v) this.set(i, j, v); } }
  poly(pts, c) {
    const f = typeof c === "function" ? c : () => c, { s, L } = this, q = pts.map(([x, y]) => [(x + L) * s, y * s]); let lo = 1e9, hi = -1e9; for (const [, y] of q) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
    for (let j = Math.max(0, Math.floor(lo)); j <= Math.min(this.H - 1, Math.ceil(hi)); j++) { const y = j + 0.5, xs = []; for (let i = 0; i < q.length; i++) { const [ax, ay] = q[i], [bx, by] = q[(i + 1) % q.length]; if (ay <= y !== by <= y) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax)); } xs.sort((m, n) => m - n); for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.round(xs[k])); i < Math.min(this.W, Math.round(xs[k + 1])); i++) { const v = f((i + 0.5) / s - L, y / s); if (v) this.set(i, j, v); } }
  }
  disc(x, y, r, c, ry = r) { const f = typeof c === "function" ? c : () => c; this.area(x - r, y - ry, x + r, y + ry, (a, b) => (((a - x) / r) ** 2 + ((b - y) / ry) ** 2 <= 1 ? f(a, b) : null)); }
  line(x0, y0, x1, y1, w, c) { // at least one pixel wide
    const half = Math.max(w / 2, 0.55 / this.s), dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, f = typeof c === "function" ? c : () => c;
    this.area(Math.min(x0, x1) - half, Math.min(y0, y1) - half, Math.max(x0, x1) + half, Math.max(y0, y1) + half, (x, y) => { const t = clamp(((x - x0) * dx + (y - y0) * dy) / l), a = x - x0 - dx * t, b = y - y0 - dy * t; return a * a + b * b <= half * half ? f(x, y) : null; });
  }
  path(pts, w, c) { for (let i = 1; i < pts.length; i++) this.line(...pts[i - 1], ...pts[i], w, c); }
  curve(x0, y0, mx, my, x1, y1, w, c, w1 = w, n = 14) { let px = x0, py = y0; for (let i = 1; i <= n; i++) { const t = i / n, x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * mx + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * my + t * t * y1; this.line(px, py, x, y, w + (w1 - w) * t, c); px = x; py = y; } }
  land(f, c, x0 = -this.L, x1 = this.L, y1 = this.h) { const g = typeof c === "function" ? c : () => c, { s, L } = this; for (let i = Math.max(0, Math.floor((x0 + L) * s)); i < Math.min(this.W, Math.ceil((x1 + L) * s)); i++) { const x = (i + 0.5) / s - L, top = f(x); for (let j = Math.max(0, Math.round(top * s)); j < Math.min(this.H, y1 * s); j++) { const y = (j + 0.5) / s, v = g(x, y, y - top); if (v) this.set(i, j, v); } } }
  // Light on the sky is still sky, so a glow leaves the mask alone.
  glow(x, y, r, c, k = 1, ry = r) { this.light = true; this.area(x - r, y - ry, x + r, y + ry, (a, b) => { const q = 1 - Math.hypot((a - x) / r, (b - y) / ry); return q > 0 ? [c[0], c[1], c[2], k * q * q] : null; }); this.light = false; }
  veil(y0, y1, c, k, seed = 0, t = 0) { const m = (y0 + y1) / 2, r = (y1 - y0) / 2; this.area(-this.L, y0, this.L, y1, (x, y) => { const q = 1 - Math.abs((y - m) / r) + (fbm(x * 0.022 + t + seed * 9, y * 0.09, seed) - 0.5) * 1.3; return q > 0 ? [c[0], c[1], c[2], k * smooth(clamp(q))] : null; }); }
  // Leaves, blossom and cloud: a ragged blob lit from the upper left. cols run dark to light.
  tuft(x, y, rx, ry, cols, seed = 1, { grain = 3, edge = 0.55, flat = 9, k = 1, lit = -0.24 } = {}) {
    this.area(x - rx * 1.25, y - ry * 1.25, x + rx * 1.25, Math.min(y + ry * 1.25, y + flat), (a, b) => { const u = (a - x) / rx, v = (b - y) / ry, e = fbm((a - x) / grain + seed * 17, (b - y) / grain + seed * 5, 3); if (Math.hypot(u, v) + (e - 0.5) * edge * 2 > 1) return null; const c = tone(cols, 0.5 - v * 0.42 + u * lit + (n2((a - x) / grain * 1.7 + seed * 31, (b - y) / grain * 1.7, 7) - 0.5) * 0.75); return k < 1 ? [...c, k] : c; });
  }
  // A heaped cloud with a flat foot.
  cloud(x, y, w, cols, seed = 1, k = 1) { const foot = y; for (let i = 0; i < 9; i++) { const u = (i / 8 - 0.5) * 2, r = w * (0.09 + 0.15 * (1 - u * u) * (0.6 + 0.7 * hash(seed, i))), cx = x + u * w * 0.44, cy = foot - r * 0.55 - (1 - u * u) * w * 0.11 * hash(seed + 1, i); this.area(cx - r, cy - r, cx + r, Math.min(foot, cy + r), (a, b) => { const p = (a - cx) / r, q = (b - cy) / r; if (p * p + q * q > 1) return null; const c = tone(cols, 0.9 - q * 0.26 - p * 0.1 - 0.95 * Math.max(0, (b - foot + w * 0.3) / (w * 0.3)) ** 1.6 + (n2((a - x) * 0.3, (b - y) * 0.5, seed) - 0.5) * 0.16); return k < 1 ? [...c, k] : c; }); } }
  reflect(y0, y1, { t = 0, amp = 1, tint, k = 0.3, squash = 1 }) {
    const { s, W, H, d } = this, a = Math.round(y0 * s), b = Math.min(H, Math.round(y1 * s)), row = new Float32Array(W * 3);
    for (let j = a; j < b; j++) { const q = (j - a) / s, src = Math.max(0, a - 1 - Math.round((j - a) * squash)); row.set(d.subarray(src * W * 3, (src + 1) * W * 3)); const c = tone(tint, (j - a) / Math.max(1, b - a)), w = amp * (0.35 + q * 0.055) * s; for (let i = 0; i < W; i++) { const x = clamp(Math.round(i + Math.sin(j * 1.9 + t * 2.1 + i * 0.013) * w + Math.sin(j * 0.63 - t * 1.4) * w * 0.7), 0, W - 1) * 3; this.set(i, j, [row[x] + (c[0] - row[x]) * k, row[x + 1] + (c[1] - row[x + 1]) * k, row[x + 2] + (c[2] - row[x + 2]) * k]); } }
  }
  glints(y0, y1, x, spread, c, t, n = 60, seed = 5) { for (let i = 0; i < n; i++) { const q = hash(i, seed) ** 1.3, y = y0 + 0.5 + q * (y1 - y0 - 1), u = (hash(i, seed + 1) + hash(i, seed + 2) - 1) * spread * (0.4 + q * 1.3), l = 1 + (2 + 5 * hash(i, seed + 3)) * (0.3 + q); if (Math.sin(t * (0.9 + hash(i, seed + 4) * 1.6) + i * 2.4) > -0.1) this.box(x + u - l / 2, y, l, 0.7, c); } }
  stars(n, y1, cols, t, seed = 1) { const was = this.behind; this.behind = true; for (let i = 0; i < n; i++) { const x = (hash(i, seed) - 0.5) * this.L * 2, y = hash(i, seed + 1) ** 1.3 * y1, tw = 0.62 + 0.38 * Math.sin(t * (0.5 + hash(i, seed + 2) * 1.8) + i * 5); const c = tone(cols, hash(i, seed + 3) ** 1.6 * tw + 0.12); this.dot(x, y, c); if (hash(i, seed + 4) > 0.965 && tw > 0.55) { const q = 1 / this.s; for (const [a, b] of [[q, 0], [-q, 0], [0, q], [0, -q]]) this.dot(x + a, y + b, tone(cols, 0.4 * tw)); } } this.behind = was; }
  bird(x, y, r, beat, c) { const f = Math.sin(beat) * 0.6; this.line(x - r, y - r * (0.25 + f), x, y, 0, c); this.line(x, y, x + r, y - r * (0.25 + f), 0, c); }
  sprite(rows, x, y, map, flip = false, size = 1) { const X = Math.round((x + this.L) * this.s), Y = Math.round(y * this.s); rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[flip ? r.length - 1 - i : i]]; if (c) for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) this.set(X + i * size + a, Y + j * size + b, c); } }); }
}

// Matching to the palette: every colour becomes the best pair of palette colours and how much of each.
// `calm` keeps the pairs close together: high for clean pixel art, low for a rich dither.
class Palette {
  constructor(cols, calm) { this.c = cols.slice().sort((a, b) => a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11 - (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11)); this.calm = calm; this.i = new Int16Array(32768).fill(-1); this.j = new Int16Array(32768); this.t = new Float32Array(32768); }
  find(key) {
    const r = ((key >> 10) & 31) * 8.226, g = ((key >> 5) & 31) * 8.226, b = (key & 31) * 8.226, { c, calm } = this; let best = 1e12;
    for (let i = 0; i < c.length; i++) for (let j = i; j < c.length; j++) { const p = c[i], q = c[j], x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], l = 2 * x * x + 4 * y * y + 3 * z * z, t = l ? clamp((2 * (r - p[0]) * x + 4 * (g - p[1]) * y + 3 * (b - p[2]) * z) / l) : 0, e = 2 * (p[0] + x * t - r) ** 2 + 4 * (p[1] + y * t - g) ** 2 + 3 * (p[2] + z * t - b) ** 2 + calm * l * t * (1 - t); if (e < best) { best = e; this.i[key] = i; this.j[key] = j; this.t[key] = t; } }
  }
}
const parse = (groups) => Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.split(" ").map(rgb)]));
const STYLES = { pixel: { px: 3, small: 2, calm: 0.13 }, dither: { px: 2, small: 1.5, calm: 0.05 } };

// How much of the sky shows: none at the top edge, all of it by the middle, with an uneven, drifting border.
const fade = (x, y, h) => { const lift = (fbm(x * 0.0045, y * 0.012, 9) - 0.5) * 0.34, v = clamp(y / (h * 0.56) + lift * step(0, h * 0.14, y)); return smooth(v) * step(0, h * 0.1, y); };

// One canvas on the page. part is "foot" or "hero".
class Frame {
  constructor(el, part, room) { Object.assign(this, { el, part, room, ctx: el.getContext("2d") }); }
  draw(scene, { style, night, grey, t }) {
    const host = this.el.parentNode, w = host.clientWidth, hero = this.part === "hero", h = hero ? 320 : w < 760 ? 288 : 384, S = style === scene.style ? { ...STYLES[style], ...scene.print } : STYLES[style]; if (!w) return;
    const px = w < 520 ? S.small : S.px, key = [scene.id, style, night, grey, w, h].join();
    if (key !== this.key) {
      this.key = key; const W = Math.ceil(w / px), H = Math.round(h / px), s = (w < 760 ? 288 : 384) / px / 128, groups = parse(night ? scene.night : scene.day);
      Object.assign(this.el, { width: W, height: H }); this.el.style.width = W * px + "px"; this.el.style.height = H * px + "px";
      this.art = new Art(W, H, s, night, groups); if (!hero) scene.still(this.art); this.art.keepStill(); this.art.painted = true; this.img = this.ctx.createImageData(W, H); this.grey = grey;
      const ends = night ? [rgb("111113"), rgb("dcdce6")] : [rgb("3a3d46"), rgb("ffffff")]; const cols = grey ? [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => mixc(...ends, v)) : Object.values(groups).flat(); this.pal = new Palette(cols, S.calm); this.ends = ends;
      // Where the sky melts into the page: the page's own colour and tints of the sky join the palette, and the dither is finer.
      this.page = rgb(night ? "111113" : "ffffff"); this.melt = new Palette([this.page, ...(grey ? [] : groups.sky.slice(1, 5).flatMap((c) => [mixc(this.page, c, 0.3), mixc(this.page, c, 0.65)])), ...cols], 0.02);
      this.air = new Palette([this.page, ...(grey ? cols : groups.sky.flatMap((c, i) => [c, mixc(this.page, c, 0.3), mixc(this.page, c, 0.65)]))], 0.02);
      this.keep = Float32Array.from({ length: W * H }, (_, i) => { const x = (i % W) * px, y = Math.floor(i / W) * px; return hero ? this.room(x, y, w, h) : fade(x, y, h); });
      this.solid = Float32Array.from({ length: H }, (_, j) => step(0, h * 0.13, j * px));
    }
    const { art, pal: full, melt, air, page, solid, img, keep, ends } = this, { W, H } = art; art.restart(); if (hero) scene.hero(art, t); else scene.live?.(art, t);
    const { d, a, d0 } = art, o = img.data, four = style === "pixel";
    for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j++) {
      const b = BAYER[((y & 7) << 3) | (x & 7)], q = j * 4; let r = d[j * 3], g = d[j * 3 + 1], u = d[j * 3 + 2], e = 1, own = 1;
      if (hero) { if (a[j] * keep[j] <= b) { o[q + 3] = 0; continue; } }
      else if (keep[j] < 1) { // mountains, the moon and birds keep their shape; only the open sky melts
        own = art.m[j] ? clamp((Math.abs(r - d0[j * 3]) + Math.abs(g - d0[j * 3 + 1]) + Math.abs(u - d0[j * 3 + 2])) / 80) : 1; e = keep[j] + (Math.max(keep[j], solid[y]) - keep[j]) * own;
      } if (grey) { const l = clamp((r * 0.3 + g * 0.59 + u * 0.11) / 255); r = ends[0][0] + (ends[1][0] - ends[0][0]) * l; g = ends[0][1] + (ends[1][1] - ends[0][1]) * l; u = ends[0][2] + (ends[1][2] - ends[0][2]) * l; }
      const pal = e < 1 ? (own < 0.12 ? air : melt) : full, c = pal.c; if (e < 1) { r = page[0] + (r - page[0]) * e; g = page[1] + (g - page[1]) * e; u = page[2] + (u - page[2]) * e; }
      const k = ((clamp(r, 0, 255) / 8.226 + 0.5) << 10) | ((clamp(g, 0, 255) / 8.226 + 0.5) << 5) | (clamp(u, 0, 255) / 8.226 + 0.5); if (pal.i[k] < 0) pal.find(k);
      const v = c[pal.t[k] > (four && e === 1 ? BAYER[((y & 3) << 4) | ((x & 3) << 1)] : b) ? pal.j[k] : pal.i[k]]; o[q] = v[0]; o[q + 1] = v[1]; o[q + 2] = v[2]; o[q + 3] = v === page ? 0 : 255;
    }
    this.ctx.putImageData(img, 0, 0);
  }
}
