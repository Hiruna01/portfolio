import { clamp, frac, hash, n1, n2, rough, step, tone, wrap, type Art, type Colour, type Scene } from "../engine";
import { skyDown, drift, margin, lift } from "../pieces";

// The city under the sea.
const scene: Scene = {
  style: "dither",
  calm: 0.13,
  day: {
    sky: "f2fcfb c9f1ec 8fdcd9 4fb9c8 2b8cb0 1f5f92",
    deep: "0f2f5c 1a4d80 2b7ca6 5fb4c0 a9e0d6 f0fff4",
    stone: "123a5c 256a86 4f9ca0 93cdbb dff5e0",
    coral: "7a2f5c d1516b ff8f73 ffc59a",
    weed: "0f4a4e 1f8068 63b878",
    fish: "ffb84a fff1c0",
  },
  night: {
    sky: "111113 0a1626 0b2540 0d3658 0e3f68 0b2f58",
    deep: "050c1c 091c38 0e3356 175a78 2f909a 8fe0d0",
    stone: "071426 0e2c48 1a4f6a 36828c 86cdbf",
    coral: "2f1440 7a2a68 d04a8c ff94b8",
    weed: "06202c 0d4446 1f8068",
    fish: "3fe0d0 d0fff0",
  },
  still(a) {
    const { p, night } = a;
    skyDown(a, 120);
    a.sky();
    const S = (l: number) => tone(p.stone, l);
    a.land((x) => 100 - 26 * rough(x * 0.022, 3) - 12 * step(60, 170, Math.abs(x)), (x, y, d) => [...tone(p.deep, 0.3 + d * 0.004), 0.55]);
    const ruin = [[-150, 40, 13], [-132, 54, 9], [128, 50, 12], [150, 36, 10], [172, 58, 14], [-176, 58, 11], [-104, 34, 8]];
    for (const [x, h, w] of ruin) {
      a.box(x - w / 2, 104 - h, w, h, (u, y) => [...tone(p.deep, 0.34 + (frac(y / 9) < 0.1 ? 0.08 : 0)), 0.75]);
      if (w > 9.5) {
        a.disc(x, 104 - h, w * 0.46, (u, y) => (y < 104 - h ? [...tone(p.deep, 0.4), 0.75] : null));
        a.box(x - 0.5, 104 - h - w * 0.46 - 5, 1, 5, [...tone(p.deep, 0.4), 0.75]);
      }
      else
        a.poly([[x - w / 2, 104 - h], [x - w / 2, 100 - h], [x - 1, 102 - h], [x + 1, 98 - h], [x + w / 2, 101 - h], [x + w / 2, 104 - h]], [...tone(p.deep, 0.34), 0.75]);
      for (let k = -4; k < 5; k++)
        a.box(x + w * 0.6 + k * 0.01 + (k + 4) * 3.4, 90, 1.4, 14, [...tone(p.deep, 0.34), 0.6]);
      a.box(x + w * 0.6 - 1, 88, 31, 2, [...tone(p.deep, 0.34), 0.6]);
    }
    const floor = (x: number) => 109 - 5 * rough(x * 0.03, 11) + 2 * Math.sin(x * 0.02);
    a.curves.floor = floor;
    a.land(floor, (x, y, d) => tone(p.stone, 0.62 - d * 0.03 + 0.07 * Math.sin(y * 2 + x * 0.12 + 3 * n1(x * 0.06, 4)) + (night ? -0.1 : 0)));
    // the temple: steps, columns, a cracked pediment
    const B = 104;
    const col = (x: number, y0: number, y1: number, w: number) => a.box(x - w / 2, y0, w, y1 - y0, (u, y) => S((night ? 0.72 : 0.92) - ((u - x) / w + 0.5) * 0.6 - (Math.floor((u - x) * 1.5 + 40) % 2) * 0.07 + (n2(u, y * 0.4, 9) - 0.5) * 0.14 - (y - 50) * 0.002));
    for (let i = 0; i < 3; i++)
      a.box(-46 - i * 4, B - 3 + i * 3, 92 + i * 8, 3, (x, y) => S((night ? 0.6 : 0.82) - i * 0.1 - (frac((y - B) / 3) > 0.7 ? 0.2 : 0)));
    a.box(-40, 58, 80, 44, S(0.06));
    a.box(-9, 68, 18, 34, S(0));
    [-41, -27.4, -13.7, 13.7, 27.4, 41].forEach((x, i) => {
      const cut = i === 4 ? 78 : 58;
      col(x, cut, 101, 6);
      a.box(x - 4.4, 99, 8.8, 2, S(0.7));
      if (i !== 4) {
        a.poly([[x - 5, 56], [x + 5, 56], [x + 3.2, 59], [x - 3.2, 59]], S(0.82));
      }
      else
        a.poly([[x - 3, 78], [x - 1, 75], [x + 1, 78], [x + 3, 76], [x + 3, 80], [x - 3, 80]], S(0.7));
    });
    a.box(-47, 49, 94, 7, (x, y) => S((night ? 0.66 : 0.88) - (y > 54 ? 0.3 : 0) - (y > 50.5 && y < 53.6 && frac(x / 7) < 0.4 ? 0.22 : 0) - x * 0.0015));
    a.poly([[-50, 49], [0, 31], [18, 37.5], [21, 41], [26, 39.6], [50, 49]], (x, y) => (y > 47.6 || Math.abs(Math.abs(x) * 0.36 + 31 - y) < 2.4 ? S(0.86 - x * 0.002) : S(0.4 + (Math.hypot(x, (y - 43.6) * 1.2) < 4.4 ? 0.36 : 0))));
    a.poly([[54, 106], [58, 99], [86, 103], [88, 109], [60, 112]], (x, y) => S(0.76 - (y - 100) * 0.05 - (frac((y - x * 0.14) / 1.8) < 0.4 ? 0.1 : 0)));
    a.disc(90, 106, 4.4, (x, y) => S(0.72 - (y - 104) * 0.07));
    col(-70, 84, 108, 6.4);
    a.poly([[-74, 84], [-71, 80], [-69, 83], [-66, 81], [-66, 86], [-74, 86]], S(0.72));
    // a colossal head, half in the sand
    {
      const x = 122;
      const y = 112;
      a.poly([[-15, 0], [-17, -14], [-13, -29], [-3, -35], [8, -32], [13, -22], [13, -16], [17, -11], [14, -9], [15, -5], [11, 0]].map(([u, v]) => [x - u, y + v]), (u, v) => S((night ? 0.62 : 0.8) - (u - x + 15) * 0.012 + (n2(u * 0.4, v * 0.4, 3) - 0.5) * 0.16 - (v < y - 24 && frac((u + v) / 3.4) < 0.4 ? 0.2 : 0)));
      a.box(x - 12, y - 18.6, 5, 1.6, S(0.14));
      a.box(x - 12, y - 20.6, 6, 1, S(0.34));
      a.box(x - 14, y - 7.4, 5, 0.9, S(0.2));
    }
    for (let i = 0; i < 40; i++) {
      const x = (hash(i, 21) - 0.5) * a.L * 2;
      const y = floor(x) + 3 + 9 * hash(i, 22);
      const r = 2.4 + 3.6 * hash(i, 23);
      const c = i % 3;
      if (c === 0)
        a.tuft(x, y - r * 0.5, r, r * 0.8, p.coral, i, { grain: 1.5 });
      else if (c === 1)
        for (let k = 0; k < 5; k++)
          a.curve(x, y, x + (k - 2) * 1.4, y - r, x + (k - 2) * r * 0.55, y - r * (1.5 + 0.6 * hash(i, k)), 1, p.coral[1 + (i % 2)], 0.6);
      else
        a.disc(x, y, r * 0.8, (u, v) => S(0.5 - (v - y) * 0.16), r * 0.5);
    }
  },
  live(a, t) {
    const { p, night } = a;
    a.area(-a.L, 0, a.L, 112, (x, y) => {
      const q = (x + y * 0.42) * 0.028;
      const r = n1(q + t * 0.05, 3) * 0.6 + n1(q * 2.7 - t * 0.08, 4) * 0.4;
      const k = step(0.52, 0.86, r) * (1 - y / 118) * (night ? 0.5 : 0.75);
      return k > 0.02 ? [...p.deep[night ? 4 : 5], k] : null;
    });
    const fish = (x: number, y: number, k: number, f: number, c: Colour, w: number) => {
      a.disc(x, y, 2.7 * k, c, 1.35 * k);
      a.poly([[x - f * 2.2 * k, y], [x - f * (4.6 + w) * k, y - 1.7 * k], [x - f * (4 + w * 0.6) * k, y], [x - f * (4.6 + w) * k, y + 1.7 * k]], c);
      a.dot(x + f * 1.6 * k, y - 0.4 * k, p.deep[0]);
    };
    for (let i = 0; i < 34; i++) {
      const g = i % 2;
      const f = g ? -1 : 1;
      const q = (hash(i, 31) - 0.5) * 46;
      const x = f * (wrap(t * 5 + g * 120 + 40, a.L * 2 + 120) - a.L - 60) + q;
      const y = (g ? 34 : 68) + (hash(i, 32) - 0.5) * 20 + 3 * Math.sin(t * 0.8 + q * 0.1);
      fish(x, y, 0.62 + 0.4 * hash(i, 33), f, i % 5 ? p.fish[0] : p.fish[1], 0.5 * Math.sin(t * 9 + i));
    }
    const wx = drift(a, 0.55, 2.6, t, 90); // a whale going over
    const wy = 30 + 4 * Math.sin(t * 0.25);
    {
      const f = Math.sin(t * 1.1);
      const pts = [[36, 1], [33, -4], [22, -8], [4, -9], [-14, -5.5], [-28, -2 + f], [-37, -4 + f * 3], [-44, -8 + f * 5], [-41, -1 + f * 4], [-45, 4 + f * 5], [-36, 1 + f * 3], [-26, 2 + f], [-10, 6], [10, 8.6], [26, 7]];
      a.poly(pts.map(([u, v]) => [wx + u, wy + v]), (x, y) => tone(p.deep, (y > wy + 3 ? 0.62 : 0.3) + (n2(x * 0.3, y * 0.5, 4) - 0.5) * 0.16));
      a.poly([[14, 6], [6, 15 + f * 2], [1, 16 + f * 2], [6, 6]].map(([u, v]) => [wx + u, wy + v]), tone(p.deep, 0.2));
      a.dot(wx + 27, wy + 0.5, p.deep[5]);
      a.line(wx + 35, wy + 2, wx + 24, wy + 3.4, 0, p.deep[0]);
    }
    jelly(a, -92, 42 + 7 * Math.sin(t * 0.3), 8, p, t);
    jelly(a, 78, 58 + 6 * Math.sin(t * 0.26 + 2), 5.5, p, t + 2);
    jelly(a, 168, 40 + 6 * Math.sin(t * 0.24 + 4), 9, p, t + 4);
    for (let i = 0; i < 30; i++) {
      const s = i % 2 ? 1 : -1;
      const x = s * (56 + 150 * hash(i, 41));
      const y = a.curves.floor(x) + 4;
      const h = 14 + 24 * hash(i, 42);
      let px = x;
      let py = y;
      for (let k = 1; k <= 9; k++) {
        const u = k / 9;
        const X = x + Math.sin(t * 0.9 + i + u * 3.4) * 4.4 * u;
        const Y = y - h * u;
        a.line(px, py, X, Y, 2 - u * 1.3, tone(p.weed, 0.2 + u * 0.8));
        px = X;
        py = Y;
      }
    }
    for (let i = 0; i < 40; i++) {
      const g = Math.floor(i / 8);
      const x = [-60, 24, 88, -130, 160][g] + 3 * Math.sin(t * 1.3 + i) + (hash(i, 51) - 0.5) * 7;
      const y = 106 - wrap(hash(i, 52) * 110 + t * (8 + 5 * hash(i, 53)), 110);
      a.dot(x, y, [...p.deep[5], 0.8], hash(i, 54) > 0.7 ? 2 : 1);
    }
    if (night) {
      a.glow(0, 88, 24, p.fish[0], 0.42 + 0.08 * Math.sin(t * 0.9));
      for (let i = 0; i < 40; i++)
        a.dot((hash(i, 61) - 0.5) * a.L * 2 + 3 * Math.sin(t * 0.3 + i), 24 + 80 * hash(i, 62) + 2 * Math.sin(t * 0.5 + i), tone(p.fish, 0.5 + 0.5 * Math.sin(t * 1.2 + i * 3)));
    }
  },
  hero(a, t) {
    const { p } = a;
    const m = margin(a);
    const k = clamp(m / 42, 0.32, 1.1);
    jelly(a, -a.L + m, 38 + 5 * Math.sin(t * 0.4), 13 * k, p, t);
    jelly(a, a.L - m * 1.2, 26 + 4 * Math.sin(t * 0.36 + 2), 8 * k, p, t + 2);
    jelly(a, a.L - m * 0.55, lift(a, 62) + 5 * Math.sin(t * 0.3 + 4), 10 * k, p, t + 4);
    for (let i = 0; i < 36; i++) {
      const x = (i % 2 ? 1 : -1) * (a.L - m * 2 * hash(i, 71)) + 2 * Math.sin(t + i);
      const y = 100 - wrap(hash(i, 72) * 100 + t * (5 + 5 * hash(i, 73)), 100);
      a.dot(x, y, p.deep[4], hash(i, 74) > 0.7 ? 2 : 1);
    }
  },
};

export default scene;

function jelly(a: Art, x: number, y: number, r: number, p: Art["p"], t: number) {
  const b = 1 + 0.09 * Math.sin(t * 1.8);
  const w = r * b;
  const h = r * (1.02 - 0.1 * Math.sin(t * 1.8));
  for (let i = 0; i < 7; i++) {
    const u = (i / 6 - 0.5) * 1.5 * w;
    let px = x + u;
    let py = y;
    for (let k = 1; k <= 10; k++) {
      const q = k / 10;
      const X = x + u * (1 - q * 0.35) + Math.sin(t * 1.4 + q * 5 + i) * r * 0.16 * q * 1.6;
      const Y = y + q * r * (1.9 + 0.6 * hash(i, 5));
      a.line(px, py, X, Y, i % 2 ? 0 : r * 0.13 * (1 - q), [...p.coral[i % 2 ? 2 : 1], 0.85 - q * 0.6]);
      px = X;
      py = Y;
    }
  }
  a.area(x - w, y - h, x + w, y + r * 0.2, (u: number, v: number) => {
    const X = (u - x) / w;
    const Y = (v - y) / h;
    if (v > y ? Math.abs(X) > 0.96 - (v - y) / r || Math.sin(X * 14 + 1) * r * 0.1 + r * 0.06 < v - y : X * X + Y * Y > 1)
      return null;
    const e = Math.sqrt(X * X + Y * Y);
    return [...tone(p.coral, 0.42 - Y * 0.5 - X * 0.2 + (Math.abs(frac(X * 2.6 + 0.5) - 0.5) < 0.09 ? 0.2 : 0)), 0.7 + 0.3 * e];
  });
}
