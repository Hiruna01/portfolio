import { clamp, fbm, hash, n1, rough, step, tone, type Art, type Scene } from "../engine";
import { skyDown, margin, heroStars } from "../pieces";

// Night watch under a ringed planet.
const scene: Scene = {
  style: "dither",
  day: {
    sky: "fdfafc fae6ee f5cade e9aed3 c79bd6 9d8fd6",
    planet: "5a3a7e 9a4f86 d56a7a f2976f fbc985 fff0c8",
    ring: "a86a94 e79c93 fde0b4",
    sea: "f0b9c8 b78fcb 7a70b8 4c4a8e",
    land: "221a3c 3b2c5c 5e4680",
    light: "ffffff",
  },
  night: {
    sky: "111113 100f26 1a153f 2d1d60 552a80 8f3f90",
    planet: "160f30 3b1c58 7c2f6e c9506c f58e62 ffd58c",
    ring: "5a3a78 b0668c f7c49a",
    sea: "6a2f7c 3b2468 1d1844 0e0d24",
    land: "06060e 100d20 211a3c",
    light: "fff4dc",
    star: "7a6ab8 e0a8d8 a8d8ff ffffff",
    lamp: "7ff0e0",
  },
  still(a) {
    const { p, night } = a;
    skyDown(a, 100);
    if (night)
      a.all((x, y) => {
        const e = clamp(fbm(x * 0.018 + 7, y * 0.04 + x * 0.006, 12) * 2.1 - 0.85);
        return e > 0.03 ? [...tone([p.sky[3], p.sky[4], p.sky[5]], e), e * 0.8] : null;
      });
    a.sky();
    a.glow(6, 72, 116, night ? p.sky[4] : p.sky[1], night ? 0.55 : 0.7, 92);
    const cx = 8;
    const cy = 70;
    const R = 45;
    const tl = -0.3;
    const cs = Math.cos(tl);
    const sn = Math.sin(tl);
    const ring = (front: boolean) => a.area(cx - 124, cy - 66, cx + 124, cy + 66, (x, y) => {
      const u = (x - cx) * cs + (y - cy) * sn;
      const v = -(x - cx) * sn + (y - cy) * cs;
      if (v > 0 !== front)
        return null;
      const q = Math.hypot(u, v / 0.2) / R;
      if (q < 1.28 || q > 2.45 || (q > 1.9 && q < 1.98))
        return null;
      const n = n1(q * 26, 5) * 0.6 + n1(q * 61, 6) * 0.4;
      const sh = !front && u > 0 && Math.abs(v / 0.2) < R * 1.0 && u < R * 1.7 ? 0.35 : 1;
      return [...tone(p.ring, n * 0.9 * sh + 0.12 * sh), clamp(0.3 + n) * (q > 1.98 ? 0.72 : 0.96)];
    });
    ring(false);
    a.disc(cx, cy, R, (x, y) => {
      const u = (x - cx) / R;
      const v = (y - cy) / R;
      const z = Math.sqrt(Math.max(0, 1 - u * u - v * v));
      const lat = -u * sn + v * cs;
      const lon = u * cs + v * sn;
      const swirl = (fbm(lon * 3 / (z + 0.4) + 5, lat * 9, 3) - 0.5) * 0.24;
      const band = n1((lat + swirl) * 8 + 20, 7) * 0.62 + n1((lat + swirl) * 21 + 9, 8) * 0.38;
      const light = clamp(-u * 0.72 - v * 0.42 + z * 0.62 + 0.1);
      const storm = Math.hypot((lon - 0.12) / 0.24, (lat - 0.34) / 0.1);
      let l = light * 0.95 + (band - 0.5) * 0.52 * (0.3 + light);
      if (storm < 1)
        l += 0.16 * (1 - storm) + (storm > 0.7 ? -0.14 : 0);
      const vq = v * cs - u * sn;
      if (vq > -0.32 && vq < -0.18 && z > 0.2)
        l -= 0.2;
      return tone(p.planet, l + 0.04);
    });
    ring(true);
    if (!night)
      a.glow(cx, 102, 130, p.sky[2], 0.8, 24);
    for (const [x, y, r, s] of [[-92, 28, 6.5, 1], [116, 34, 4, 2]])
      a.disc(x, y, r, (u, v) => tone(p.planet, 0.72 - ((u - x) / r) * 0.5 - ((v - y) / r) * 0.24 - (fbm(u * 0.5, v * 0.5, s) > 0.58 ? 0.18 : 0)));
    a.land((x) => 99 - 7 * rough(x * 0.05, 21) * step(30, 120, Math.abs(x)) - 13 * step(110, 200, Math.abs(x)) * rough(x * 0.03, 22), (x, y, d) => tone(night ? p.land : [p.land[2], p.sky[5]], 0.75 - d * 0.02), -a.L, a.L, 100);
    a.box(-a.L, 100, a.L * 2, 28, p.sea[1]);
    a.curves.fore = (x) => 129 - 13 * Math.exp(-(((x + 36) / 26) ** 2)) - 20 * step(70, 170, x) - 16 * step(90, 190, -x) - 5 * rough(x * 0.09, 31);
  },
  live(a, t) {
    const { p, night } = a;
    if (night)
      a.stars(230, 98, p.star, t, 57);
    else
      a.stars(60, 50, [p.sky[3], p.light[0], p.light[0]], t, 57);
    const q = (t * 0.07) % 1;
    if (q < 0.08) {
      a.behind = true;
      const k = q / 0.08;
      for (let i = 0; i < 26; i++)
        a.dot(-150 + k * 120 + i, 10 + (k * 120 + i) * 0.3, [...p.light[0], i / 26], i > 22 ? 2 : 1);
      a.behind = false;
    }
    a.reflect(100, 128, { t, amp: 0.8, tint: p.sea, k: 0.38, squash: 1.7 });
    a.glints(101, 124, 2, 70, p.planet[5], t, 70, 9);
    a.land(a.curves.fore, (x, y, d) => (d < 0.8 ? tone(p.planet, night ? 0.42 : 0.5) : tone(p.land, 0.5 - d * 0.04 + (fbm(x * 0.2, y * 0.3, 5) - 0.5) * 0.9)));
    for (let i = 0; i < 15; i++) {
      const s = i % 2 ? 1 : -1;
      const x = s * (102 + 108 * hash(i, 3));
      const h = 12 + 30 * hash(i, 4);
      const w = 2 + 3.4 * hash(i, 5);
      const y = a.curves.fore(x) + 3;
      const l = (hash(i, 6) - 0.5) * 9;
      a.poly([[x - w, y], [x - w * 0.8 + l * 0.7, y - h * 0.8], [x + l, y - h], [x + l, y]], tone(p.land, 0.95));
      a.poly([[x + l, y], [x + l, y - h], [x + w * 0.7 + l * 0.7, y - h * 0.74], [x + w, y]], p.land[0]);
      a.line(x + l, y - h, x + l * 0.5, y - h * 0.3, 0, tone(p.planet, 0.55));
      if (night && i % 3 === 0)
        a.glow(x + l, y - h, 7, p.lamp[0], 0.35 + 0.15 * Math.sin(t + i));
    }
    const x = -36; // the watcher and the scarf
    const y = a.curves.fore(x) + 0.6;
    const K = night ? p.land[0] : p.land[0];
    const w = Math.sin(t * 1.7);
    a.poly([[x - 2.4, y], [x - 1.7, y - 6.4], [x + 1.7, y - 6.4], [x + 2.2, y]], K);
    a.disc(x, y - 8.4, 2.1, K);
    a.path(Array.from({ length: 9 }, (_, i) => [x - 1 - i * 1.3, y - 6.6 + Math.sin(i * 0.9 - t * 4) * 0.16 * i + w * 0.1]), 1.1, p.planet[night ? 3 : 2]);
    a.line(x + 3.4, y, x + 3.4, y - 11, 0.5, K);
    a.dot(x + 2.8, y - 12, night ? p.lamp[0] : p.light[0], 2);
    if (night)
      a.glow(x + 3.4, y - 11.4, 11, p.lamp[0], 0.5 + 0.1 * w);
    a.box(x + 7, y - 1, 5, 2.4, K);
    a.poly([[x + 7, y - 1], [x + 7.6, y - 4], [x + 9, y - 3], [x + 10, y - 1]], K); // and a fox
  },
  hero(a, t) {
    const { p, night } = a;
    const m = margin(a);
    const k = a.band ? 1.1 : clamp(m / 42, 0.3, 1);
    heroStars(a, t, night ? p.star : [p.sky[3], p.sky[4], p.planet[2]], night ? 220 : 80);
    ringed(a, a.L - m, 42, 13 * k, p, 0.32 + 0.02 * Math.sin(t * 0.3));
    const x = -a.L + m * 0.9;
    const r = 9 * k;
    a.disc(x, 30, r, (u, v) => tone(p.planet, 0.72 - ((u - x) / r) * 0.5 - ((v - 30) / r) * 0.28 - (fbm(u * 0.4, v * 0.4, 3) > 0.56 ? 0.2 : 0)));
    a.disc(x + 26 * k * Math.cos(t * 0.15), 32 + 9 * Math.sin(t * 0.15), 2.6 * k, p.planet[4]);
    const q = (t * 0.08 + 0.4) % 1;
    if (q < 0.1)
      for (let i = 0; i < 30; i++)
        a.dot(-a.L + q * 10 * a.L * 0.7 + i, 60 + (q * 10 * a.L * 0.7 + i) * 0.22, [...p.planet[4], i / 30], i > 26 ? 2 : 1);
  },
};

export default scene;

function ringed(a: Art, x: number, y: number, r: number, p: Art["p"], tilt: number) {
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  const ring = (front: boolean) => a.area(x - r * 2.4, y - r * 1.6, x + r * 2.4, y + r * 1.6, (u: number, v: number) => {
    const X = (u - x) * c - (v - y) * s;
    const Y = (u - x) * s + (v - y) * c;
    if (Y > 0 !== front)
      return null;
    const q = Math.hypot(X, Y / 0.24) / r;
    return q > 1.35 && q < 2.25 && Math.abs(q - 1.86) > 0.05 ? tone(p.ring, n1(q * 17, 3) + 0.1) : null;
  });
  ring(false);
  a.disc(x, y, r, (u: number, v: number) => {
    const X = (u - x) / r;
    const Y = (v - y) / r;
    return tone(p.planet, 0.7 - X * 0.44 - Y * 0.3 + (n1((X * s + Y * c) * 5 + 9, 4) - 0.5) * 0.4);
  });
  ring(true);
}
