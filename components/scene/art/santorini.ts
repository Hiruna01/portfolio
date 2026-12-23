import { TAU, clamp, fbm, frac, hash, n2, pick, rough, step, tone, wrap, type Scene } from "../engine";
import { skyDown, drift, margin, heroStars } from "../pieces";

// Evening over the caldera.
const scene: Scene = {
  style: "pixel",
  day: {
    sky: "fdfaf6 feeadb fdd3bd f9b4a6 e79bb0 b98cc0",
    sea: "8f7ec0 5f70b8 3c62ac 2f4f94",
    white: "5a5a96 8f8fc0 c3c0dd ece4ee ffffff",
    dome: "1d3a80 2c62bc 5b97e6 b3d4fa",
    rock: "3a2740 63404e 925d58 bd8468",
    pink: "8f1f62 d6388a f77db4",
    leaf: "2f5a48 6f9a62",
    hole: "38406e",
    isle: "8a78b4 a88abc",
    sun: "fff2c8",
  },
  night: {
    sky: "111113 121730 1b2350 2c3372 4d4a94 8a68a8",
    sea: "4d4a94 2a3270 1a2150 101634",
    white: "1a2048 2f376c 535c98 8a92c4 cdd2ee",
    dome: "0e1a48 183684 2f5cbc 7ea6ea",
    rock: "0c0a1a 1a1530 2c2244 42325a",
    pink: "3a1244 7e2468 c24a94",
    leaf: "12302c 2c5a48",
    hole: "ffc45a ffe9a8",
    isle: "20255a 2b2f6a",
    sun: "fff2d0",
  },
  still(a) {
    const { p, night } = a;
    skyDown(a, 82);
    a.sky();
    if (!night) {
      a.glow(34, 80, 92, p.sky[2], 1, 60);
      a.glow(34, 76, 30, p.sun[0], 0.9);
      a.disc(34, 74, 10, p.sun[0]);
    }
    a.land((x) => 83 - 9 * Math.exp(-(((x - 108) / 46) ** 2)) - 6 * Math.exp(-(((x - 4) / 26) ** 2)) - 12 * Math.exp(-(((x + 150) / 60) ** 2)) - 2 * rough(x * 0.1, 3), (x, y) => p.isle[y > 79 ? 1 : 0], -a.L, a.L, 83);
    a.box(-a.L, 82, a.L * 2, 46, (x, y) => tone(p.sea, (y - 82) / 40 + (n2(x * 0.08, y * 1.1, 4) - 0.5) * 0.2));
    const left = (x: number) => 126 - 74 * step(34, -150, x) - 5 * rough(x * 0.06, 9);
    const right = (x: number) => 128 - 46 * step(84, 200, x) - 5 * rough(x * 0.07, 10);
    a.curves.left = left;
    for (const f of [left, right])
      a.land((x) => (f(x) > 124 ? 200 : f(x) + 5), (x, y, d) => tone(p.rock, 0.72 - d * 0.012 + (fbm(x * 0.12, y * 0.2, 5) - 0.5) * 0.8));
    const W = (l: number) => tone(p.white, l);
    const sunny = night ? 0.72 : 1;
    const shady = night ? 0.4 : 0.48;
    const house = (x: number, y: number, w: number, h: number, s: number) => {
      const side = w * 0.3;
      a.box(x, y - h, w - side, h, W(sunny));
      a.box(x + w - side, y - h, side, h, W(shady));
      a.box(x - 0.6, y - h - 1, w + 1.2, 1.2, W(night ? 0.9 : 1));
      a.box(x, y - h + 0.4, w - side, 0.9, W(night ? 0.56 : 0.78));
      const n = Math.max(1, Math.floor((w - side) / 5));
      for (let i = 0; i < n; i++) {
        const wx = x + 1.6 + (i * (w - side - 2)) / n;
        const lit = night && hash(s, i) > 0.35;
        const door = hash(s, i + 9) > 0.7;
        a.box(wx, y - h * (door ? 0.62 : 0.68), 2, door ? h * 0.62 : 2.4, lit ? p.hole[hash(s, i + 4) > 0.5 ? 1 : 0] : night ? p.white[0] : door ? p.dome[1] : p.hole[0]);
        if (door)
          a.dot(wx + 0.6, y - h * 0.62 - 1, lit ? p.hole[0] : p.dome[1]);
      }
    };
    const dome = (x: number, y: number, r: number) => {
      a.box(x - r * 1.15, y - r * 1.1, r * 2.3, r * 1.1, (u) => W(u > x + r * 0.4 ? shady : sunny));
      a.box(x - r * 1.25, y - r * 1.2, r * 2.5, 1, W(1));
      for (let i = -1; i < 2; i++)
        a.box(x + i * r * 0.62 - 0.7, y - r * 0.85, 1.4, r * 0.5, night ? p.hole[0] : p.dome[1]);
      const cy = y - r * 1.2;
      a.area(x - r, cy - r, x + r, cy, (u, v) => {
        const q = (u - x) / r;
        const w = (v - cy) / r;
        return q * q + w * w < 1 ? pick(p.dome, 0.62 - q * 0.42 - w * 0.34 - (frac(Math.asin(q / Math.sqrt(1.001 - w * w)) * 2.2) < 0.12 ? 0.2 : 0)) : null;
      });
      a.box(x - 0.5, cy - r - 4.6, 1, 4.8, W(1));
      a.box(x - 1.6, cy - r - 3.4, 3.2, 1, W(1));
    };
    const row = (f: (x: number) => number, x0: number, x1: number, dir: number) => {
      for (let r = 0; r < 10; r++) {
        for (let i = 0; i < 40; i++) {
          const w = 9 + 8 * hash(i, r + 11);
          const x = x0 + dir * (i * 11.5 + 5 * hash(i, r + 21)) + r * 3;
          if (dir < 0 ? x < x1 : x > x1)
            break;
          const y = f(x) + 6 + r * 8.2 + 2 * hash(i, r + 31);
          if (y > 134 || hash(i, r + 41) < 0.1)
            continue;
          house(x, y, w, 6 + 4.4 * hash(i, r + 51), i * 7 + r);
        }
      }
    };
    row(left, 12, -a.L - 20, -1);
    row(right, 100, a.L + 10, 1);
    dome(-44, left(-44) + 9, 9.6);
    dome(-24, left(-24) + 10, 6);
    dome(-84, left(-84) + 6, 7);
    dome(-146, left(-146) + 6, 10);
    dome(148, right(148) + 7, 8.6);
    dome(182, right(182) + 5, 6.6);
    {
      const x = -62;
      const y = left(-62) + 4;
      a.box(x - 4, y - 21, 8, 21, (u, v) => {
        const k = (y - v) / 21;
        if (k > 0.42 && k < 0.86 && Math.abs(u - x) < 2.2 && k < 0.66 + 0.2 * Math.sqrt(Math.max(0, 1 - ((u - x) / 2.2) ** 2)))
          return night ? p.hole[0] : p.sky[2];
        return W(u > x + 1.6 ? shady : sunny);
      });
      a.disc(x, y - 11, 1.4, p.rock[1]);
      a.box(x - 0.4, y - 26, 0.9, 5, W(1));
      a.box(x - 1.6, y - 25, 3.2, 0.9, W(1));
    }
    {
      const x = -116;
      const y = left(-116) + 4;
      a.poly([[x - 6, y], [x - 5, y - 17], [x + 5, y - 17], [x + 6, y]], (u) => W(u > x + 1 ? shady : sunny));
      a.poly([[x - 6.4, y - 17], [x, y - 25], [x + 6.4, y - 17]], (u) => p.rock[u > x ? 1 : 2]);
      a.places.mill = [x, y - 17];
    }
    for (let i = 0; i < 22; i++) {
      const s = i % 3 ? -1 : 1;
      const x = s < 0 ? 18 - 190 * hash(i, 61) : 104 + 100 * hash(i, 61);
      const y = (s < 0 ? left : right)(x) + 8 + 30 * hash(i, 62);
      a.tuft(x, y, 4 + 5 * hash(i, 63), 2.6 + 2 * hash(i, 64), p.pink, i, { grain: 1.8, edge: 0.8 });
    }
  },
  live(a, t) {
    const { p, night } = a;
    if (night)
      a.stars(150, 78, [p.sky[4], p.sky[5], p.sun[0]], t, 67);
    a.behind = true;
    if (night) {
      a.glow(44, 30, 28, p.sky[5], 0.7);
      a.disc(44, 30, 8, p.sun[0]);
      a.disc(41, 28, 1.6, p.sky[5]);
    }
    for (const [u, y, w, s] of [[0.05, 62, 50, 81], [0.4, 48, 38, 82], [0.72, 58, 58, 83]])
      a.cloud(drift(a, u, 0.8, t), y, w, night ? [p.sky[2], p.sky[3], p.sky[4]] : [p.sky[4], p.sky[3], p.sky[2], p.sky[1]], s);
    a.behind = false;
    const sea = (x: number, y: number) => y < 200 && !(a.curves.left(x) < 124 && y > a.curves.left(x) - 4);
    for (let i = 0; i < 80; i++) {
      const q = hash(i, 71) ** 1.3;
      const y = 83 + q * 42;
      const x = (night ? 44 : 34) + (hash(i, 72) + hash(i, 73) - 1) * 40 * (0.4 + q);
      const l = 1.5 + 6 * hash(i, 74) * (0.3 + q);
      if (Math.sin(t * (0.9 + hash(i, 75)) + i) > -0.2 && sea(x - l, y) && x < 84)
        a.box(x - l / 2, y, l, 0.8, p.sun[0]);
    }
    const [mx, my] = a.places.mill;
    for (let i = 0; i < 8; i++) {
      const q = t * 0.5 + (i * TAU) / 8;
      const X = mx + Math.cos(q) * 13;
      const Y = my + Math.sin(q) * 13;
      a.line(mx, my, X, Y, 0, p.rock[0]);
      a.poly([[mx + Math.cos(q) * 5, my + Math.sin(q) * 5], [X, Y], [mx + Math.cos(q + 0.42) * 10, my + Math.sin(q + 0.42) * 10]], tone(p.white, night ? 0.8 : 0.95));
    }
    const bx = 56 + 9 * Math.sin(t * 0.06);
    const by = 101;
    a.poly([[bx - 8, by - 2], [bx + 9, by - 3], [bx + 6, by + 1], [bx - 6, by + 1]], tone(p.white, night ? 0.85 : 1));
    a.line(bx, by - 2, bx, by - 21, 0, p.rock[0]);
    a.poly([[bx - 1, by - 20], [bx - 9, by - 4], [bx - 1, by - 4]], tone(p.white, night ? 0.9 : 1));
    a.poly([[bx + 1, by - 18], [bx + 8, by - 4], [bx + 1, by - 4]], p.dome[2]);
    for (let i = 0; i < 6; i++)
      a.box(bx - 7 + Math.sin(t * 2 + i) * 1.4, by + 2 + i * 1.4, 13 - i * 1.8, 0.7, [...p.white[3], 0.6]);
    for (let i = 0; i < 5; i++)
      a.bird(10 + i * 8 + 24 * Math.sin(t * 0.16), 42 + 5 * Math.sin(i * 2.1 + t * 0.5), 2.6, t * 4 + i, night ? p.white[3] : p.rock[1]);
  },
  hero(a, t) {
    const { p, night } = a;
    const m = margin(a);
    const k = clamp(m / 42, 0.3, 1.2);
    const leaf = p.leaf;
    if (night)
      heroStars(a, t, [p.sky[4], p.sky[5], p.sun[0]]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 22; i++) {
        const u = hash(i, 91 + s);
        const v = hash(i, 93 + s) * (1 - u * 0.8);
        const x = s * (a.L - u * 58 * k);
        const y = v * (s < 0 ? 52 : 40) * k + Math.sin(t * 0.7 + i) * 0.5;
        a.tuft(x, y, (5 + 6 * hash(i, 95)) * k, (4 + 4 * hash(i, 96)) * k, i % 4 === 0 ? leaf : p.pink, i + 400, { grain: 1.9, edge: 0.8 });
      }
    }
    for (let i = 0; i < 6; i++)
      a.bird(drift(a, 0.2 + i * 0.03, 4, t), 14 + 5 * Math.abs(i - 2), 3, t * 4 + i, night ? p.white[3] : p.dome[1]);
    for (let i = 0; i < 14; i++)
      a.dot((i % 2 ? 1 : -1) * (a.L - m * 1.7 * hash(i, 101)) + 3 * Math.sin(t + i), wrap(hash(i, 102) * 107 + t * 4, 107), p.pink[2], 1);
  },
};

export default scene;
