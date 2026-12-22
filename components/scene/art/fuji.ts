import { clamp, frac, hash, n1, n2, pick, rough, step, tone, wrap, type Scene } from "../engine";
import { skyDown, drift, margin, heroStars } from "../pieces";

// Mount Fuji in blossom season.
const scene: Scene = {
  style: "pixel",
  day: {
    sky: "fdf7f5 fde6e8 fbcfd9 f7bccb fbd0b8 fcd9b0",
    snow: "7f93c8 b3c2ea dbe4fa ffffff",
    rock: "3b4a80 4e60a0 6a7dbb 8c9dd0",
    pink: "8a3460 c9537f ef86a9 fbb6ca ffdbe5 fff3f6",
    red: "5e1c33 9b2a35 d8443a f0755a",
    roof: "1f2744 35426c 566798 8595bd",
    wood: "35203a 5a344a",
    green: "2c4a56 44706a 77977a",
  },
  night: {
    sky: "111113 13162a 1a2145 263163 41508f 6673b0",
    snow: "4c5c98 8494cc bccaf0 f4f7ff",
    rock: "182042 232e5c 33417a 475793",
    pink: "2f1c3f 5c3160 94507f cf7da4 f5b0cb ffe3ec",
    red: "36152c 6b2236 b23a3a ee6e4c",
    roof: "0c1024 182042 2a376a 45558c",
    wood: "120d1e 251a30",
    green: "101c2c 1b3040 2d4a56",
    lamp: "ff9d45 ffdf8c",
  },
  still(a) {
    const { p, night } = a;
    skyDown(a, 88);
    a.sky();
    const fx = -22;
    const far = (x: number) => 24 + 68 * (1 - Math.exp(-Math.max(0, Math.abs(x - fx) - 6) / 47)) + (Math.abs(x - fx) < 7 ? 1.4 * n1(x * 0.7, 2) : 0);
    a.land(far, (x, y) => {
      const q = (x - fx) / (y - 8);
      const snow = 11 + 34 * n1(q * 7 + 40, 3) * n1(q * 17 + 9, 4) + 9 * n1(q * 31, 5);
      const side = q < 0.1 + 0.28 * (n1(y * 0.21, 6) - 0.5) + 0.2 * (n1(q * 12, 7) - 0.5);
      if (y - 24 < snow)
        return pick(p.snow, side ? 0.99 : 0.3 + 0.3 * n1(q * 22, 8));
      return tone(p.rock, (side ? 0.72 : 0.34) + 0.3 * (n1(q * 19, 9) - 0.5) + (y - 50) * 0.006);
    }, -a.L, a.L, 94);
    a.veil(66, 86, p.sky[night ? 4 : 1], night ? 0.55 : 0.85, 2);
    a.land((x) => 88 - 9 * rough(x * 0.03, 12) - 7 * Math.exp(-(((x - 90) / 40) ** 2)), (x, y, d) => tone(p.rock, 0.55 - d * 0.03 + (n2(x * 0.5, y * 0.5, 2) - 0.5) * 0.24), -a.L, a.L, 94);
    a.veil(80, 95, p.sky[night ? 4 : 1], 0.6, 5);
    for (let i = 0; i < 90; i++) {
      const x = -a.L + i * 5 + 3 * hash(i, 3);
      const h = 3 + 5 * hash(i, 4);
      a.poly([[x - 2, 95], [x, 95 - h], [x + 2, 95]], tone(p.green, 0.2 + 0.4 * hash(i, 5)));
    }
    a.box(-a.L, 94, a.L * 2, 1.4, tone(p.green, 0));
    a.reflect(95, 128, { amp: 0.4, tint: [p.sky[3], p.sky[night ? 1 : 2]], k: 0.34 });
    // the hill and its pagoda
    const hill = (x: number) => 128 - 25 * Math.exp(-(((x - 60) / 34) ** 2)) - 22 * step(100, 190, x) - 16 * step(-70, -190, x) - 3 * rough(x * 0.07, 14);
    a.land((x) => (hill(x) > 126 ? 200 : hill(x)), (x, y, d) => tone(p.green, 0.75 - d * 0.045 + (n2(x * 0.6, y * 0.6, 4) - 0.5) * 0.6));
    const cx = 58;
    let y = 105;
    a.box(cx - 10, y, 20, 3, p.roof[3]);
    for (let i = 0; i < 5; i++) {
      const bw = 7.4 - i * 0.85;
      const hw = 17 - i * 1.7;
      const h = 7.4 - i * 0.4;
      a.box(cx - bw, y - h, bw * 2, h, (x, v) => {
        const u = (x - cx) / bw;
        const col = frac((x - cx + 50) / 3.4);
        if (v > y - 2)
          return p.red[1];
        if (v < y - h + 1.6)
          return p.red[0];
        if (col < 0.3)
          return p.red[u > 0.4 ? 1 : 2];
        return night ? p.lamp[hash(Math.floor((x - cx + 50) / 3.4), i) > 0.4 ? 1 : 0] : p.pink[4];
      });
      a.box(cx - bw - 1.5, y - 2.6, bw * 2 + 3, 0.9, p.red[2]);
      const r = y - h;
      a.poly([[cx - hw, r - 1.6], [cx - hw + 1.6, r + 0.9], [cx + hw - 1.6, r + 0.9], [cx + hw, r - 1.6], [cx + hw * 0.62, r - 2.8], [cx + bw * 0.72, r - 5.2], [cx - bw * 0.72, r - 5.2], [cx - hw * 0.62, r - 2.8]], (x, v) => (v > r ? p.red[night ? 1 : 2] : pick(p.roof, 0.72 - ((x - cx) / hw) * 0.38 - (frac((x - cx) / 2.4) < 0.4 ? 0.22 : 0))));
      y -= h + 4.4;
    }
    a.box(cx - 0.6, y - 13, 1.2, 13, p.roof[1]);
    for (let i = 0; i < 5; i++)
      a.box(cx - 2 + i * 0.25, y - 3 - i * 2, 4 - i * 0.5, 0.9, p.roof[i % 2 ? 3 : 2]);
    // blossom
    const tree = (x: number, g: number, h: number, s: number, lean: number) => {
      a.curve(x, g, x + lean * 0.2, g - h * 0.5, x + lean, g - h, 3.4, p.wood[0], 1.2);
      for (let i = 0; i < 5; i++) {
        const q = (i / 4 - 0.5) * 2;
        a.curve(x + lean * 0.5, g - h * 0.56, x + lean * 0.7 + q * h * 0.2, g - h * 0.9, x + lean + q * h * 0.55, g - h * (1.02 - 0.24 * Math.abs(q)), 1.6, p.wood[1], 0.8);
      }
      for (let i = 0; i < 11; i++) {
        const q = hash(s, i) * 2 - 1;
        a.tuft(x + lean + q * h * 0.62, g - h * (1.18 - 0.42 * q * q) + 6 * (hash(s + 1, i) - 0.5), h * (0.17 + 0.09 * hash(s + 2, i)), h * (0.12 + 0.06 * hash(s + 3, i)), p.pink, s * 13 + i, { grain: 2.1, edge: 0.7 });
      }
    };
    tree(-150, 122, 46, 3, 10);
    tree(-206, 120, 56, 5, 14);
    tree(138, 116, 50, 7, -10);
    tree(196, 112, 56, 9, -12);
    tree(-96, 132, 30, 11, 8);
    tree(98, 124, 27, 13, -5);
    for (let i = 0; i < 34; i++) {
      const x = (hash(i, 41) - 0.5) * a.L * 2.1;
      const e = Math.abs(x) / a.L;
      a.tuft(x, 131 - 13 * e * hash(i, 42), 8 + 7 * hash(i, 43), 5 + 3 * hash(i, 44), p.pink, i + 200, { grain: 2.2, edge: 0.7 });
    }
  },
  live(a, t) {
    const { p, night } = a;
    if (night) {
      a.stars(150, 74, [p.sky[4], p.snow[2], p.snow[3]], t, 7);
      a.behind = true;
      a.glow(24, 34, 26, p.sky[4], 0.6);
      a.disc(24, 34, 8.5, p.snow[3]);
      a.disc(21, 32, 1.6, p.snow[2]);
      a.disc(27, 37, 2.2, p.snow[2]);
      a.behind = false;
    }
    else {
      a.behind = true;
      a.disc(24, 36, 9, p.pink[2]);
      a.behind = false;
    }
    a.behind = true;
    for (const [u, y, w, s] of [[0.2, 46, 46, 21], [0.55, 60, 38, 22], [0.85, 40, 54, 23]])
      a.cloud(drift(a, u, 0.9, t), y, w, night ? [p.sky[2], p.sky[3], p.sky[4]] : [p.sky[3], p.sky[2], p.sky[1], p.sky[0]], s);
    a.behind = false;
    a.glints(97, 122, night ? 60 : -10, 60, night ? p.snow[2] : p.snow[3], t, 34);
    if (night)
      for (let i = 0; i < 5; i++)
        a.glow(58, 101 - i * 11, 15, p.lamp[0], 0.26 + 0.04 * Math.sin(t * 3 + i));
    for (let i = 0; i < 64; i++) {
      const v = 4 + 5 * hash(i, 51);
      const x = wrap(hash(i, 52) * a.L * 2 + t * (5 + 5 * hash(i, 53)) + 6 * Math.sin(t * 0.8 + i), a.L * 2) - a.L;
      const y = wrap(hash(i, 54) * 110 + t * v, 104) + 26;
      a.dot(x, y, p.pink[2 + (i % 3)], i % 5 ? 1 : 2);
    }
  },
  hero(a, t) {
    const { p } = a;
    if (a.night)
      heroStars(a, t, [p.sky[4], p.snow[2], p.snow[3]]);
    const m = margin(a);
    const k = clamp(m / 42, 0.3, 1.3);
    const sway = Math.sin(t * 0.5) * 0.8;
    for (const s of [-1, 1]) {
      const X = (u: number) => s * (a.L - u * k);
      const end = s < 0 ? 78 : 58;
      a.curve(X(-4), 4, X(end * 0.4), 6 * k, X(end), 20 * k + sway, 3 * k, p.wood[0], 0.9);
      a.curve(X(end * 0.3), 6 * k, X(end * 0.44), 22 * k, X(end * 0.5), 40 * k + sway, 1.8 * k, p.wood[1], 0.7);
      a.curve(X(end * 0.12), 5 * k, X(end * 0.14), 30 * k, X(end * 0.2), 54 * k + sway, 1.8 * k, p.wood[1], 0.7);
      for (let i = 0; i < 16; i++) {
        const q = hash(i, 61 + s);
        const b = i % 3;
        const e = [[end * (0.15 + q * 0.9), 6 + 15 * q], [end * (0.3 + 0.2 * q), 10 + 32 * q], [end * (0.1 + 0.11 * q), 12 + 44 * q]][b];
        a.tuft(X(e[0]) + 4 * (hash(i, 63) - 0.5), (e[1] + 5 * (hash(i, 64) - 0.5)) * k + sway * q, (5 + 5 * hash(i, 65)) * k, (4 + 3 * hash(i, 66)) * k, p.pink, i + 300 + s, { grain: 2, edge: 0.75 });
      }
    }
    for (let i = 0; i < 26; i++) {
      const x = wrap(hash(i, 71) * a.L * 2 + t * (4 + 4 * hash(i, 72)) + 5 * Math.sin(t * 0.7 + i), a.L * 2) - a.L;
      a.dot(x, wrap(hash(i, 73) * 107 + t * (4 + 4 * hash(i, 74)), 107), p.pink[2 + (i % 3)], i % 4 ? 1 : 2);
    }
  },
};

export default scene;
