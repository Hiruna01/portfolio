import { clamp, frac, hash, mixc, n1, n2, rough, step, tone, type Art, type Colour, type Scene } from "../engine";
import { skyDown, drift, margin, heroStars, lift } from "../pieces";

// Mountains after a Song dynasty scroll.
const scene: Scene = {
  style: "dither",
  calm: 0.24,
  day: {
    sky: "fdfaf2 f9f0dc f3e3c2 ecd5a9 e8cb9a",
    hill: "16324f 1f5a86 2f86a4 4fa58f 8dbb86 cfc98c ecd5a9",
    ink: "1d2430 4a4a44",
    river: "f3e3c2 cfd8bf a5c4b4",
    red: "c23b2c 8a2a26",
    white: "fffaf0",
  },
  night: {
    sky: "111113 101626 13203c 182c50 1d3860",
    hill: "0a1526 0f2f56 17588a 24869c 5fae8e c9b36a f2dc98",
    ink: "070b14 c9b36a",
    river: "182c50 14243f 0f192c",
    red: "d9513a 8a2a26",
    white: "f7ecc8",
    mid: "2c3040 4e4a40",
    gold: "8a7238 d9bd6c fff0b8",
  },
  still(a) {
    const { p, night } = a;
    skyDown(a, 96);
    a.sky();
    const line = night ? p.gold[1] : p.ink[0];
    const peak = (c: number, base: number, w: number, h: number, s: number, faint = 0) => a.area(c - w * 1.7, base - h - 4, c + w * 1.7, base, (x, y) => {
      const lump = 2.6 * (n1(y * 0.17, s) - 0.5) + 1.3 * (n1(y * 0.5, s + 1) - 0.5);
      const u = (x - c + lump * (h / 40)) / w;
      const sh = 0.86 * Math.exp(-(Math.abs(u) ** 2.4) * 1.5) + 0.3 * Math.exp(-(((u - 0.62) / 0.3) ** 2)) * hash(s, 5) + 0.34 * Math.exp(-(((u + 0.66) / 0.32) ** 2)) * hash(s, 6);
      const top = base - h * Math.min(1, sh) + 1.6 * rough(x * 0.2, s + 3);
      const d = y - top;
      if (d < 0)
        return null;
      const v = (y - (base - h)) / h;
      const fade = clamp((1 - v) * 3.2) * (1 - faint * 0.55);
      if (d < 0.85 && v < 0.8)
        return [...line, 0.9 * fade * (1 - faint * 0.5)];
      const fold = n2(u * 7 + s * 3 + v * 1.4, d * 0.055 + s, s);
      const crease = Math.abs(fold - 0.5) < 0.035 + 0.02 * v;
      if (crease && d > 2)
        return [...mixc(line, p.hill[1], night ? 0.45 : 0.25), 0.62 * fade];
      const l = (night ? 0.24 : 0.16) + v * 0.78 + (fold - 0.5) * 0.55 - u * 0.1;
      return [...tone(p.hill, l), fade];
    });
    const rows = [[70, 15, 40, 9, 0.9], [80, 17, 52, 8, 0.6], [92, 19, 62, 7, 0.25], [103, 20, 44, 8, 0]];
    let s = 1;
    rows.forEach(([base, w, h, , faint], r) => {
      const n = Math.ceil(a.L / (w * 1.15));
      for (let i = -n; i <= n; i++) {
        s++;
        const q = hash(i + 50, r + 20);
        const x = i * w * 1.95 + (hash(i + 50, r + 30) - 0.5) * w * 1.6;
        const gate = r > 1 ? step(12, 74, Math.abs(x + 8)) : 1;
        if (gate < 0.12)
          continue;
        peak(x, base, w * (0.6 + 0.6 * q), h * (0.42 + 0.75 * hash(i + 50, r + 40)) * (0.35 + 0.65 * gate), s, faint);
      }
      a.veil(base - 13, base + 5, p.sky[night ? 1 : 1], night ? 0.5 : 0.75, r + 3);
    });
    peak(-58, 104, 21, 78, 71);
    peak(-84, 106, 20, 60, 72);
    peak(72, 104, 19, 64, 75);
    peak(97, 107, 24, 84, 76);
    for (const [x, y0, y1] of [[-49, 62, 101], [86, 58, 102]]) {
      for (let i = -1; i < 2; i++)
        a.path(Array.from({ length: 14 }, (_, k) => [x + i * 0.9 + (k > 6 ? 1.6 : 0) + 0.5 * Math.sin(k * 0.9 + i * 2), y0 + i * 2 + ((y1 - y0) * k) / 13]), 0.6, p.white[0]);
    }
    a.veil(94, 109, p.sky[1], night ? 0.55 : 0.9, 14);
    a.area(-a.L, 104, a.L, 128, (x, y) => {
      const c = tone(p.river, (y - 104) / 24);
      return [...c, clamp((y - 104) / 5)];
    });
    // near banks, a pavilion, pines
    const bank = (x: number) => 124 - 20 * step(38, 110, -x) - 24 * step(52, 124, x) + 12 * step(60, 20, Math.abs(x)) - 3 * rough(x * 0.08, 41);
    a.land(bank, (x, y, d) => (d < 0.9 ? line : tone(p.hill, 0.18 + d * 0.035 + (n2(x * 0.18 + y * 0.1, y * 0.3, 7) - 0.5) * 0.6)));
    const pav = (x: number, y: number) => {
      for (const q of [-7, -2.5, 2.5, 7])
        a.box(x + q - 0.5, y - 9, 1, 9, p.red[0]);
      a.box(x - 8.5, y - 2.4, 17, 0.8, p.red[1]);
      a.poly([[x - 12, y - 10.4], [x - 10, y - 8.4], [x + 10, y - 8.4], [x + 12, y - 10.4], [x + 5, y - 12.4], [x + 1, y - 17], [x - 1, y - 17], [x - 5, y - 12.4]], (u, v) => (v > y - 9.2 ? line : tone(p.hill, 0.08 + (frac(u / 2) < 0.4 ? 0.14 : 0))));
      a.dot(x, y - 18, p.red[0], 2);
    };
    pav(72, 104);
    const pine = (x: number, y: number, h: number, l: number) => {
      const s0 = Math.round(Math.abs(x));
      const X = (u: number) => x + l * (u + 0.35 * Math.sin(u * 5));
      const Y = (u: number) => y - h * u;
      const pts = Array.from({ length: 12 }, (_, i) => [X(i / 11), Y(i / 11)]);
      a.path(pts, 1.9, p.ink[0]);
      if (night)
        a.path(pts.map(([u, v]) => [u - 0.8, v]), 0, p.gold[0]);
      [[0.46, -1, 9], [0.6, 1, 10], [0.73, -1, 8], [0.86, 1, 7.5], [1.02, 0.1, 6.5]].forEach(([u, q, w0], i) => {
        const w = w0 * Math.min(1, h / 34);
        const cx = X(u) + q * w * 0.7;
        const cy = Y(u) - 1;
        a.line(X(u), Y(u), cx, cy, 0.9, p.ink[0]);
        a.area(cx - w, cy - 4.4, cx + w, cy + 0.9, (m, n) => {
          const e = ((m - cx) / w) ** 2 + ((n - cy) / 4) ** 2;
          return e < 1.05 - 0.75 * n2(m * 0.7 + i * 9, n * 0.9, s0) ? tone(p.hill, 0.06 + 0.36 * clamp((cy - n) / 4) + 0.12 * hash(Math.floor(m * 1.5), i + 3)) : null;
        });
      });
    };
    pine(-108, 107, 42, 16);
    pine(-90, 110, 27, -9);
    pine(128, 104, 46, -17);
    pine(-172, 108, 50, 14);
    pine(178, 104, 40, 12);
    pine(52, 112, 17, -7);
  },
  live(a, t) {
    const { p, night } = a;
    const line = night ? p.gold[1] : p.ink[1];
    a.behind = true;
    if (night) {
      a.stars(60, 60, p.gold, t, 37);
      a.glow(18, 27, 30, p.gold[1], 0.6);
      a.disc(18, 27, 9, p.gold[2]);
    }
    else
      a.disc(18, 27, 8, p.red[0]);
    a.behind = false;
    for (let i = 0; i < 9; i++) {
      const y = 108 + i * 2.3;
      const x = (hash(i, 3) - 0.5) * 70 + 5 * Math.sin(t * 0.2 + i);
      const w = 9 + 14 * hash(i, 4);
      const pts = [];
      for (let k = 0; k <= 12; k++)
        pts.push([x - w + (k / 12) * 2 * w, y + 0.8 * Math.sin(k * 1.3 + t * 1.2 + i)]);
      a.path(pts, 0, [...line, 0.5]);
    }
    const boat = (x: number, y: number, k: number) => {
      const q = Math.sin(t * 0.9 + x) * 0.3;
      a.poly([[-12, -2], [-7, 1.6], [8, 1.6], [13, -2.6], [7, -0.6], [-6, -0.6]].map(([u, v]) => [x + u * k, y + v * k + q]), p.ink[0]);
      a.area(x - 4 * k, y - 5 * k + q, x + 4 * k, y + q, (u, v) => (((u - x) / (4 * k)) ** 2 + ((v - y - q) / (4.6 * k)) ** 2 < 1 ? tone(p.hill, 0.75) : null));
      a.poly([[7, -1], [7.6, -6], [9.6, -6], [10, -1]].map(([u, v]) => [x + u * k, y + v * k + q]), p.red[0]);
      a.poly([[6, -6], [8.6, -8.6], [11.2, -6]].map(([u, v]) => [x + u * k, y + v * k + q]), p.ink[0]);
      a.line(x + 9.6 * k, y - 4 * k + q, x + 16 * k, y + 3 * k, 0, p.ink[0]);
    };
    boat(-10 + 9 * Math.sin(t * 0.06), 116, 1);
    boat(26 + 5 * Math.sin(t * 0.05 + 1), 109, 0.5);
    for (let i = 0; i < 6; i++) {
      const x = drift(a, 0.4 + i * 0.026, 2.4, t, 30);
      const y = 40 + 4 * Math.abs(i - 2) + 1.5 * Math.sin(t * 0.8 + i);
      const f = Math.sin(t * 2.6 + i) * 1.6;
      crane(a, x, y, f, 1, p.white[0], line, p.red[0]);
    }
  },
  hero(a, t) {
    const { p, night } = a;
    const line = night ? p.gold[1] : p.hill[1];
    const m = margin(a);
    const k = clamp(m / 42, 0.34, 1.1);
    if (night)
      heroStars(a, t, p.gold, 90);
    scroll(a, -a.L + m * 0.8 + 3 * Math.sin(t * 0.12), lift(a, 62), k, line, tone(p.hill, 0.45));
    scroll(a, a.L - m * 0.8 + 3 * Math.sin(t * 0.1 + 2), 34, k * 0.9, line, tone(p.hill, 0.3));
    scroll(a, 10 + 8 * Math.sin(t * 0.08), 13, 0.42, line, tone(p.hill, 0.5));
    for (let i = 0; i < 5; i++)
      crane(a, drift(a, 0.62 + i * 0.03, 2.6, t), 18 + 7 * Math.abs(i - 2) + 34 * (i % 2 ? 0.3 : 0.2), Math.sin(t * 2.4 + i) * 2, 1.1, night ? p.white[0] : p.hill[1], line, p.red[0]);
  },
};

export default scene;

function crane(a: Art, x: number, y: number, f: number, k: number, body: Colour, line: Colour, red: Colour) {
  a.line(x - 4 * k, y, x + 5 * k, y - 0.6 * k, 1.1 * k, body);
  a.line(x + 5 * k, y - 0.6 * k, x + 8 * k, y - 1.4 * k, 0, line);
  a.dot(x + 7.6 * k, y - 2 * k, red);
  a.poly([[x - 1.6 * k, y], [x - 4 * k, y - (4 + f) * k], [x + 1 * k, y - (6.4 + f * 1.6) * k], [x + 2.4 * k, y]], body);
  a.line(x - 4 * k, y - (4 + f) * k, x + 1 * k, y - (6.4 + f * 1.6) * k, 0, line);
  a.line(x - 4 * k, y, x - 8 * k, y + 0.6 * k, 0, line);
}

function scroll(a: Art, x: number, y: number, k: number, line: Colour, fill: Colour) {
  for (const [u, v, r] of [[0, 0, 11], [-13, 3, 8], [13, 3, 8.6], [-24, 6, 5.4], [25, 6, 5.6]]) {
    a.disc(x + u * k, y + v * k, r * k, [...fill, 0.4]);
    let last: number[] | null = null;
    for (let q = 0; q < 15; q += 0.35) {
      const R = r * k * (1 - q / 17);
      const X = x + u * k + Math.cos(q - 2.8) * R * (u < 0 ? -1 : 1);
      const Y = y + v * k + Math.sin(q - 2.8) * R;
      if (last)
        a.line(last[0], last[1], X, Y, 0.7 * k, line);
      last = [X, Y];
    }
  }
  a.box(x - 31 * k, y + 11.4 * k, 62 * k, 0.8 * k, line);
}
