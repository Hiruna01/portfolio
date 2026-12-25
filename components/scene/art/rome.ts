import { TAU, clamp, frac, hash, mixc, n1, n2, rough, step, tone, type Scene } from "../engine";
import { skyDown, drift, heroStars, lift } from "../pieces";

// The Colosseum, Rome.
const scene: Scene = {
  style: "pixel",
  day: {
    sky: "fdf4ea fde2cd fac9b4 f0a9ab cb93b2 a082b2",
    stone: "33203a 5a3142 8a4940 b86a43 dc9656 f2bc7a fbdea7 fff4d8",
    leaf: "1c2c36 2b4842 4a6a46 87914e b9b566",
    hill: "9a7fae b592b8 cfa6bd",
    hole: "2a1930 4b2840",
  },
  night: {
    sky: "111113 131729 1a2244 28345f 454f86 5f659c",
    stone: "14142a 29234a 4c2f49 85452f c56a30 f19a3e ffc864 fff0b8",
    leaf: "0b1019 131f2a 1e303c 33505a 4c7074",
    hill: "1b2242 252e58 303a68",
    hole: "e8883a ffd27a",
  },
  still(a) {
    const { p, night } = a;
    skyDown(a, 100);
    a.sky();
    a.land((x) => 90 - 9 * rough(x * 0.018, 3) - 5 * Math.exp(-(((x + 118) / 26) ** 2)), (x, y, d) => tone(p.hill, 0.2 + d * 0.05));
    {
      const x = -122;
      const y = 80;
      a.disc(x, y, 7, p.hill[0], 8);
      a.box(x - 8.5, y, 17, 14, p.hill[0]);
      a.box(x - 1, y - 12, 2, 5, p.hill[0]);
    }
    for (let i = 0; i < 26; i++) {
      const x = -a.L + i * 17 + 9 * hash(i, 2);
      const w = 10 + 12 * hash(i, 3);
      const h = 2 + 7 * hash(i, 4);
      a.box(x, 98 - h, w, 14, (u, y) => {
        const win = Math.floor(u - x) % 3 === 1 && Math.floor(y - 98 + h) % 4 === 2;
        return win && night && hash(Math.floor(u), Math.floor(y)) > 0.55 ? p.hole[1] : mixc(tone(p.stone, night ? 0.08 : 0.66), p.hill[1], night ? 0.3 : 0.45);
      });
      a.poly([[x - 1, 98 - h], [x + w / 2, 95 - h], [x + w + 1, 98 - h]], mixc(tone(p.stone, night ? 0.12 : 0.42), p.hill[1], 0.4));
    }
    const R = 76;
    const yb = 108;
    const Ht = 66;
    // the far side of the ring, seen through the gap
    a.area(2, 40, 72, 100, (x, y) => {
      const q = x / 72.1;
      const c = 1 - Math.sqrt(1 - q * q);
      const top = 58 + 13 * c + 1.6 * n1(x * 0.6, 4);
      if (y < top)
        return null;
      const u = frac(Math.asin(q) * 13);
      const v = frac((y - top) / 13);
      if (Math.abs(u - 0.5) < 0.24 && v > 0.3 && v < 0.85)
        return night ? tone(p.hole, 0.3 * v) : p.hole[1];
      return tone(p.stone, (night ? 0.2 : 0.36) + (v < 0.15 ? 0.07 : 0));
    });
    a.area(-R, 30, R, 112, (x, y) => {
      const q = x / R;
      const th = Math.asin(q);
      const cs = Math.cos(th);
      const c = 1 - cs;
      const v = (yb - 5 * c - y) / (Ht - 14 * c);
      if (v < 0)
        return null;
      const u = (th / Math.PI + 0.5) * 30;
      const id = Math.floor(u);
      const fu = u - id - 0.5;
      const gap = 1 - 0.5 * step(0.12, 0.66, th + 0.1 * (hash(id, 8) - 0.5));
      if (v > (th < 0.12 ? 1 : Math.floor(gap * 16 + 0.9 * hash(id, 9)) / 16))
        return null;
      const k = Math.min(3, Math.floor(v * 4));
      const f = v * 4 - k;
      let l = 0.3 + 0.62 * clamp(Math.cos(th + 0.72)) ** 1.3 + (n2(x * 0.8, y * 0.8, 5) - 0.5) * 0.2 - 0.16 * step(0.55, 0.75, n2(x * 0.16, y * 0.07, 6));
      if (night)
        l = 0.16 + 0.55 * (1 - f) ** 1.6 * (k === 3 ? 0.55 : 1) + 0.12 * cs + (n2(x * 0.8, y * 0.8, 5) - 0.5) * 0.1;
      if (k < 3) {
        const w = 0.31;
        const open = Math.abs(fu) < w && f > 0.06 && f < 0.46 + 0.28 * Math.sqrt(1 - (fu / w) ** 2);
        if (open && cs > 0.22)
          return fu > 0.13 && !night ? tone(p.stone, l * 0.55) : tone(p.hole, night ? 0.95 - f * 1.5 + (Math.abs(fu) < 0.12 ? 0.15 : -0.1) : f * 0.9);
        if (Math.abs(fu) > 0.41)
          l += 0.13;
        if (f > 0.9)
          l += 0.16;
        else if (f > 0.8)
          l -= 0.2;
        if (f < 0.05)
          l -= 0.1;
      }
      else {
        if (id % 2 && Math.abs(fu) < 0.17 && f > 0.28 && f < 0.56)
          return p.hole[0];
        if (Math.abs(fu) > 0.43)
          l += 0.08;
        if (f > 0.84)
          l += 0.14;
        else if (f > 0.74)
          l -= 0.16;
      }
      return tone(p.stone, l);
    });
    const ground = (x: number) => 105 + 2.5 * rough(x * 0.05, 11);
    a.land(ground, (x, y, d) => tone(p.stone, (night ? 0.2 : 0.8) - d * (night ? 0.008 : 0.02) + (n2(x * 0.35, y * 0.9, 12) - 0.5) * 0.2 + (night ? 0.4 * Math.exp(-((x / 60) ** 2) - d / 5) : 0)));
    if (!night)
      for (const [x, w] of [[74, 90], [128, 40], [-106, 34]])
        a.poly([[x - 30, 107], [x + w, 111], [x + w, 114], [x - 40, 111]], [...p.stone[2], 0.55]);
    // the triumphal arch
    {
      const x0 = 104;
      const y0 = 72;
      const w = 48;
      const h = 36;
      a.box(x0, y0, w, h, (x, y) => {
        const u = (x - x0) / w;
        const v = (y - y0) / h;
        const arch = (c: number, r: number, top: number) => Math.abs(u - c) < r && v > top - 0.12 + 0.12 * (1 - Math.sqrt(Math.max(0, 1 - ((u - c) / r) ** 2)));
        if (arch(0.5, 0.115, 0.46) || arch(0.19, 0.06, 0.62) || arch(0.81, 0.06, 0.62))
          return tone(p.hole, night ? v : 0.2 + v * 0.3);
        let l = (night ? 0.2 + 0.42 * v : 0.8 - u * 0.34) + (n2(x, y, 9) - 0.5) * 0.14;
        if (v < 0.06)
          l += 0.12;
        else if (v > 0.25 && v < 0.31)
          l += 0.16;
        else if (v > 0.31 && v < 0.35)
          l -= 0.22;
        else if (v < 0.22 && v > 0.1 && u > 0.3 && u < 0.7)
          l -= 0.08;
        for (const c of [0.05, 0.34, 0.66, 0.95]) {
          if (Math.abs(u - c) < 0.025 && v > 0.35)
            l += 0.16;
        }
        return tone(p.stone, l);
      });
    }
    // three columns of a temple, still holding their beam
    {
      const x0 = -146;
      const y0 = 60;
      for (let i = 0; i < 3; i++) {
        const x = x0 + i * 13;
        a.box(x, y0 + 8, 5, 41, (u) => tone(p.stone, (night ? 0.44 : 0.96) - ((u - x) / 5) * (night ? 0.3 : 0.55) - (Math.floor(u - x) % 2) * 0.08));
        a.box(x - 1, y0 + 5, 7, 3, tone(p.stone, night ? 0.5 : 0.9));
        a.box(x - 1, y0 + 48, 7, 3, tone(p.stone, night ? 0.4 : 0.7));
      }
      a.poly([[x0 - 3, y0], [x0 + 30, y0], [x0 + 34, y0 + 2], [x0 + 32, y0 + 5], [x0 - 3, y0 + 5]], (x, y) => tone(p.stone, (night ? 0.34 : 0.78) - (y > y0 + 3 ? 0.18 : 0)));
    }
    const pine = (x: number, y: number, h: number, w: number, s: number) => {
      a.curve(x, y, x + 3 * hash(s) - 1, y - h * 0.5, x + 2, y - h * 0.82, 2.4, p.leaf[0], 1.4);
      for (const q of [-1, 1])
        a.line(x + 1.5, y - h * 0.72, x + q * w * 0.3, y - h * 0.94, 1, p.leaf[0]);
      for (let i = 0; i < 4; i++)
        a.tuft(x + 1 + (i / 3 - 0.5) * w * 0.85, y - h * (0.95 + 0.07 * hash(s, i)), w * 0.3, w * 0.13, p.leaf, s * 7 + i, { grain: 2.4, flat: w * 0.07 });
      a.tuft(x + 1, y - h * 1.08, w * 0.36, w * 0.13, p.leaf, s + 50, { grain: 2.4 });
    };
    const cypress = (x: number, y: number, h: number, s: number) => a.area(x - 5, y - h, x + 5, y, (u, b) => {
      const v = (y - b) / h;
      const r = 3.6 * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.2)) ** 0.7 + n2(u, b * 0.6, s) - 0.5;
      return Math.abs(u - x) < r ? tone(p.leaf, 0.5 - ((u - x) / 5) * 0.4 + (n2(u * 0.9, b * 0.5, s + 1) - 0.5) * 0.6) : null;
    });
    pine(-88, 110, 44, 40, 2);
    pine(-190, 112, 50, 46, 4);
    pine(178, 112, 54, 50, 5);
    pine(88, 111, 30, 28, 7);
    for (const [x, h] of [[-62, 24], [-54, 17], [96, 22], [160, 30], [152, 22], [-168, 28], [205, 26]])
      cypress(x, 111, h, x);
    for (let i = 0; i < 40; i++)
      a.tuft((hash(i, 21) - 0.5) * a.L * 2, 118 + 11 * hash(i, 22), 7 + 9 * hash(i, 23), 3.6, p.leaf, i + 60, { grain: 2 });
    for (let i = 0; i < 9; i++) {
      const x = (hash(i, 31) - 0.5) * a.L * 1.8;
      a.box(x, 113 + 3 * hash(i, 32), 4 + 5 * hash(i, 33), 3, (u, y) => tone(p.stone, (night ? 0.3 : 0.82) - (y > 115 ? 0.25 : 0)));
    }
  },
  live(a, t) {
    const { p, night } = a;
    a.behind = true;
    if (night) {
      a.stars(120, 70, [p.sky[3], p.sky[5], p.stone[7]], t, 3);
      a.glow(96, 26, 26, p.sky[5], 0.7);
      a.disc(96, 26, 7, p.stone[7]);
      a.disc(93, 24, 6.4, tone(p.sky, 0.3));
    }
    const c = night ? [p.sky[2], p.sky[3], p.sky[4]] : [p.sky[4], p.sky[3], p.sky[2], p.sky[0]];
    for (const [u, y, w, s] of [[0.1, 52, 52, 1], [0.36, 34, 34, 2], [0.62, 60, 62, 3], [0.88, 42, 40, 4]])
      a.cloud(drift(a, u, 1.1, t), y, w, c, s);
    const fx = -70 + 40 * Math.sin(t * 0.11); // starlings
    const fy = 34 + 9 * Math.sin(t * 0.17);
    for (let i = 0; i < 230; i++) {
      const q = hash(i, 1) * TAU + t * (0.3 + 0.2 * hash(i, 2));
      const r = Math.sqrt(hash(i, 3));
      const w = 1 + 0.5 * Math.sin(t * 0.4 + q);
      a.dot(fx + Math.cos(q) * r * 30 * w + 7 * Math.sin(q * 2 + t * 0.6), fy + Math.sin(q + 0.6 * Math.sin(t * 0.3)) * r * 11, night ? p.sky[5] : p.stone[1]);
    }
    a.behind = false;
    if (night)
      for (const x of [-34, 30, 100, 156]) {
        const f = 0.7 + 0.3 * Math.sin(t * 9 + x);
        a.glow(x, 106, 9, p.stone[5], 0.55 * f);
        a.dot(x, 105, p.stone[7], 2);
      }
  },
  hero(a, t) {
    const { p, night } = a;
    const c = night ? [p.sky[2], p.sky[3], p.sky[4], p.sky[5]] : [p.sky[4], p.sky[3], p.sky[2], p.sky[1]];
    if (night)
      heroStars(a, t, [p.sky[4], p.stone[6], p.stone[7]]);
    for (const [u, y, w, s] of [[0.05, 50, 58, 11], [0.3, 12, 26, 12], [0.6, 14, 34, 13], [0.9, 66, 66, 14]])
      a.cloud(drift(a, u, 1.4, t), lift(a, y), w, c, s);
    for (let i = 0; i < 12; i++)
      a.bird(drift(a, i * 0.021 + 0.1, 5, t), 20 + 14 * hash(i, 4) + Math.sin(t + i) * 2, 2 + 1.4 * hash(i, 5), t * 6 + i, night ? p.sky[5] : p.stone[1]);
  },
};

export default scene;
