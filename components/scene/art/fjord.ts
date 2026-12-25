import { clamp, fbm, hash, mixc, n1, n2, rough, step, tone, type Art, type Colour, type Scene } from "../engine";
import { skyDown, drift, heroStars, lift } from "../pieces";

// A fjord under the northern lights.
const scene: Scene = {
  style: "dither",
  calm: 0.32,
  day: {
    sky: "fbf8fb f6e6ef f3cfdd eebccb f7cdb8 fde6c8",
    snow: "5a6796 8d9cc6 bfcbe6 e6ecf8 ffffff",
    rock: "262c4a 3d466e 5a6796",
    water: "e3c4d2 b7b2d2 8a92bf",
    red: "5c1b2c a82f33 dc4b3f",
    house: "20243c fff6e6 ffd98c",
  },
  night: {
    sky: "111113 0d1424 10203a 163352 1d4a68 2b6a7c",
    snow: "16243e 27416a 446694 7fa3c4 cfe6ee",
    rock: "090e1c 101a30 1a2a48",
    water: "14344a 0f2238 0a1424",
    dusk: "1c1c40 3a3272 5a4a9c",
    aurora: "0f5a5c 1fa876 5fe89a c9ffcf 8a5fd0 b57fe0",
    red: "360f1e 7a2230 b83c38",
    house: "0a0d18 c9a070 ffd070",
  },
  still(a) {
    const { p, night } = a;
    skyDown(a, 84);
    a.sky();
    if (!night) {
      a.glow(24, 80, 70, p.sky[5], 1);
      a.disc(24, 74, 7, [255, 255, 255]);
    }
    const spike = (x: number, c: number, w: number, h: number) => h * Math.max(0, 1 - Math.abs(x - c) / w) ** 1.15;
    const range = (peaks: number[][], base: number, s: number, haze: number) => {
      const top = (x: number) => {
        let best = -1;
        let at = 0;
        peaks.forEach(([c, w, h], i: number) => {
          const v = spike(x, c, w, h);
          if (v > best) {
            best = v;
            at = i;
          }
        });
        return [base - best - 5 * rough(x * 0.1, s) - 1.6 * n1(x * 0.6, s), at];
      };
      a.land((x) => top(x)[0], (x, y, d) => {
        const i = top(x)[1];
        const [c, , h] = peaks[i];
        const v = y - (base - h);
        const k = s * 7 + i * 13;
        const bend = (fbm(x * 0.03, y * 0.03, k) - 0.5) * 16;
        const X = x - c + bend * Math.min(1, v / 24);
        const soft = 1 + 9 * (n1(v * 0.07, k + 1) - 0.5);
        const spine = soft + 4 * (n1(v * 0.3, k + 2) - 0.5);
        const lit = X < spine;
        const side = Math.abs(X - soft);
        const across = side - v * 0.42;
        const down = side * 0.42 + v;
        const rib = n2(across * 0.15, down * 0.055, k + 3);
        const fine = n2(across * 0.5, down * 0.16, k + 5);
        const spur = n2(across * 0.15 + 0.2, down * 0.055, k + 3) - rib;
        const l = (lit ? 0.9 : 0.42) + spur * (lit ? 1.1 : 0.8) + (fine - 0.5) * 0.2;
        const bare = rib * 0.62 + fine * 0.38 + 0.16 * (v / h) + (lit ? -0.03 : 0.05) - (d < 3 ? 0.14 : 0);
        return mixc(bare > 0.66 ? tone(p.rock, (lit ? 0.75 : 0.25) + (fine - 0.5) * 0.7) : tone(p.snow, l), p.sky[4], haze);
      }, -a.L, a.L, base);
    };
    range([[-30, 46, 34], [34, 40, 25], [78, 52, 40], [-84, 48, 30]], 90, 3, night ? 0.3 : 0.42);
    a.veil(72, 91, p.sky[4], night ? 0.35 : 0.7, 6);
    range([[-140, 76, 68], [-200, 60, 52], [152, 68, 60], [216, 66, 72], [-74, 34, 24], [100, 26, 17]], 91, 13, 0);
    a.box(-a.L, 90, a.L * 2, 1.2, p.rock[0]);
    // the point and its red cabins
    const land = (x: number) => 93 - 4 * step(16, 44, x) * step(118, 92, x) - 2 * rough(x * 0.16, 31) + 40 * (1 - step(8, 20, x) * step(126, 112, x));
    a.land(land, (x, y, d) => (d < 1.6 ? tone(p.snow, 0.85) : tone(p.rock, 0.3 + (n2(x * 0.5, y * 0.7, 3) - 0.5) * 0.8)), 8, 128, 94);
    const cabin = (x: number, y: number, w: number, h: number) => {
      for (let i = 0; i < 4; i++)
        a.box(x + 1 + (i * (w - 3)) / 3, y, 1, 3, p.rock[0]);
      a.box(x, y - h, w, h, (u) => p.red[Math.floor(u * 1.2) % 2 ? 1 : night ? 1 : 2]);
      a.poly([[x - 1.5, y - h], [x + w * 0.2, y - h - 5.5], [x + w * 0.8, y - h - 5.5], [x + w + 1.5, y - h]], (u, v) => tone(p.snow, v < y - h - 1 ? 0.95 : 0.4));
      a.box(x + w * 0.66, y - h - 8, 2, 4, p.red[0]);
      for (const q of [0.16, 0.62]) {
        a.box(x + w * q - 0.6, y - h + 1.4, 4, 4, p.house[1]);
        a.box(x + w * q + 0.2, y - h + 2.1, 2.6, 2.6, night ? p.house[2] : p.house[0]);
      }
      a.box(x + w * 0.43, y - 5, 2.4, 5, p.house[1]);
    };
    cabin(28, 91, 17, 8);
    cabin(52, 90, 20, 9);
    cabin(80, 91, 16, 7.5);
    a.box(12, 91.5, 20, 1, p.rock[1]);
    for (const x of [13, 19, 25])
      a.box(x, 91.5, 0.9, 3, p.rock[0]);
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1;
      const x = s * (112 + 100 * hash(i, 4));
      const h = 8 + 11 * hash(i, 5);
      const y = 93;
      for (let k = 0; k < 4; k++)
        a.poly([[x, y - h * (1 - k * 0.17)], [x - h * (0.09 + k * 0.05), y - h * (0.66 - k * 0.2)], [x + h * (0.09 + k * 0.05), y - h * (0.66 - k * 0.2)]], (u, v) => (u < x && n2(u, v, i) > 0.45 ? tone(p.snow, 0.7) : p.rock[0]));
    }
    a.box(-a.L, 91.2, a.L * 2, 2.8, tone(p.water, 0.6));
    a.land((x) => (x > 22 && x < 112 ? 91 + 0.8 * n1(x * 0.4, 9) : 200), p.rock[0], 14, 120, 94);
  },
  live(a, t) {
    const { p, night } = a;
    a.behind = true;
    if (night) {
      a.stars(170, 84, [p.sky[5], p.snow[3], p.snow[4]], t, 27);
      a.area(-a.L, 0, a.L, 88, curtains(a, p.aurora, t, 1, 0));
    }
    else {
      for (const [u, y, w, s] of [[0.12, 48, 60, 31], [0.45, 34, 44, 32], [0.8, 56, 70, 33]])
        a.cloud(drift(a, u, 0.8, t), y, w, [p.sky[3], p.sky[2], p.sky[1], p.sky[0]], s);
    }
    a.behind = false;
    a.reflect(94, 128, { t, amp: 0.8, tint: p.water, k: night ? 0.3 : 0.32 });
    for (let i = 0; i < 26; i++) {
      const y = 98 + 30 * hash(i, 3) ** 1.2;
      const l = 5 + 22 * hash(i, 4);
      a.box(drift(a, hash(i, 5), 1.5, t), y, l, 0.6, [...p.snow[night ? 2 : 4], night ? 0.35 : 0.6]);
    }
    if (night)
      for (const x of [34, 42, 58, 68, 85, 92])
        a.glow(x, 101, 5, p.house[2], 0.4 + 0.12 * Math.sin(t * 2 + x), 9);
    const bx = -52 + 7 * Math.sin(t * 0.07);
    const by = 108 + 0.5 * Math.sin(t);
    a.poly([[bx - 8, by - 2.6], [bx + 9, by - 2.6], [bx + 6, by + 1], [bx - 6, by + 1]], p.rock[0]);
    a.box(bx - 6, by - 2.8, 13, 0.8, p.red[2]);
    a.line(bx - 1, by - 3, bx - 1, by - 16, 0.6, p.rock[0]);
    a.poly([[bx, by - 15], [bx + 7, by - 5], [bx, by - 5]], p.snow[night ? 3 : 4]);
  },
  hero(a, t) {
    const { p, night } = a;
    if (night) {
      heroStars(a, t, [p.sky[5], p.snow[3], p.snow[4]]);
      a.area(-a.L, 0, a.L, 84, curtains(a, p.aurora, t, 0.85, -8));
    }
    else {
      for (const [u, y, w, s] of [[0.06, 58, 66, 41], [0.34, 13, 30, 42], [0.64, 12, 24, 43], [0.92, 48, 58, 44]])
        a.cloud(drift(a, u, 1.2, t), lift(a, y), w, [p.sky[3], p.sky[2], p.sky[1], [255, 255, 255]], s);
      for (let i = 0; i < 4; i++)
        a.bird(drift(a, 0.1 + i * 0.03, 4, t), 26 + i * 5, 3.4, t * 4 + i, p.rock[1]);
    }
  },
};

export default scene;

function curtains(a: Art, cols: Colour[], t: number, power: number, lift: number) {
  const green = cols.slice(0, 4);
  const violet = cols.slice(4);
  const folds = Array.from({ length: a.W }, (_, i) => {
    const x = (i + 0.5) / a.s - a.L;
    return [0, 1].map((c) => {
      const fold = n1(x * 0.16 + 2.4 * Math.sin(x * 0.03 + t * 0.2) + c * 40 + t * 0.25, 5) * 0.62 + n1(x * 0.5 - t * 0.5 + c * 11, 6) * 0.38;
      return [(c ? 46 : 64) + lift + 13 * Math.sin(x * 0.019 + t * 0.12 + c * 2.2) + 6 * Math.sin(x * 0.047 - t * 0.17 + c), 15 + 19 * fold, (0.3 + 0.95 * fold) * (0.35 + 0.65 * n1(x * 0.018 - t * 0.07 + c * 9, 7)) * (c ? 0.75 : 1)];
    });
  });
  return (x: number, y: number) => {
    let k = 0;
    let h0 = 0;
    for (const [base, reach, power] of folds[Math.floor((x + a.L) * a.s)]) {
      const h = base - y;
      if (h < -1.5)
        continue;
      const v = step(-1.5, 2.5, h) * Math.exp(-Math.max(0, h) / reach) * power;
      if (v > k) {
        k = v;
        h0 = h;
      }
    }
    k *= power;
    if (k < 0.03)
      return null;
    const c = mixc(tone(green, k * 1.5), tone(violet, 0.4 + k), step(13, 40, h0));
    return [...c, clamp(k * 1.6)];
  };
}
