import { clamp, fbm, hash, mixc, n1, n2, rough, step, tone, wrap, type Art, type Colour, type Scene } from "../engine";
import { skyDown, margin, heroStars } from "../pieces";

// A caravan at the pyramids.
const scene: Scene = {
  style: "dither",
  day: {
    sky: "fdf6ec fdebd2 fbd9ae f7bf8a ee9f77 d98478",
    sand: "4a2a3c 7d4643 b06f4b d99c5e f2c885 fde8b8 fff8e2",
    shade: "2c1c36 57334a",
    sun: "fff3d0 ffffff",
    dark: "24162c",
  },
  night: {
    sky: "111113 10132a 171a40 2a2460 4c3680 7c5299",
    sand: "0c0d1e 17193a 262850 3c3d70 5f5f96 9591c0 cfcbe8",
    shade: "090a16 131530",
    sun: "f6d9e8 ffffff",
    dark: "07070f",
    star: "8f7cc8 e9b9d8 bfe0ff ffffff",
    lamp: "ffb35c",
  },
  still(a) {
    const { p, night } = a;
    if (night) {
      const band = (x: number, y: number) => (y - 34 + x * 0.21) / 23;
      a.all((x, y) => {
        const c = tone(p.sky, (y / 104) ** 1.5 * 0.9);
        const b = band(x, y);
        const e = Math.exp(-b * b) * clamp(fbm(x * 0.045, y * 0.06 + x * 0.012, 4) * 1.9 - 0.38);
        const dust = step(0.5, 0.64, fbm(x * 0.05 + 9, y * 0.1 + x * 0.021, 8)) * Math.exp(-b * b * 5);
        return mixc(mixc(c, tone([p.sky[3], p.sky[4], p.sky[5], p.star[1]], e * 1.25), clamp(e * 1.5)), p.sky[2], dust * 0.75);
      });
      for (let i = 0; i < 1300; i++) {
        const x = (hash(i, 1) - 0.5) * a.L * 2;
        const off = (hash(i, 2) + hash(i, 3) + hash(i, 4) - 1.5) * 38;
        const y = 34 - x * 0.21 + off;
        if (y > 0)
          a.dot(x, y, tone(p.star, hash(i, 5) * 0.8));
      }
    }
    else
      skyDown(a, 98);
    a.sky();
    if (!night) {
      a.glow(-64, 66, 74, p.sun[0], 1);
      a.disc(-64, 66, 13, p.sun[1]);
    }
    const base = 99;
    const pyramid = (x: number, hw: number, split: number, cap: number, s: number) => {
      const h = hw * 1.28;
      const top = base - h;
      a.area(x - hw, top, x + hw, base, (u, y) => {
        const v = (y - top) / h;
        const jag = (hash(Math.floor(y * 1.1), s) - 0.5) * 1.1;
        const e = Math.abs(u - x) + jag * (v > cap ? 1 : 0.15);
        if (e > hw * v)
          return null;
        const course = (Math.floor(y * 1.5) % 2) * 0.05;
        const edge = x + split * v * hw + jag * 0.6;
        const sunny = u < edge;
        const wear = (n2(u * 0.5, y * 1.3, s) - 0.5) * 0.2;
        let l = sunny ? (night ? 0.52 : 0.86) - (u - x + hw) / hw * 0.05 : (night ? 0.15 : 0.3) + v * 0.14;
        if (v < cap)
          l += sunny ? 0.12 : 0.05;
        return tone(p.sand, l + course + wear * (v < cap ? 0.3 : 1));
      });
    };
    pyramid(-112, 39, 0.4, 0.02, 3);
    pyramid(92, 25, 0.36, 0.02, 5);
    pyramid(134, 9, 0.3, 0, 7);
    pyramid(153, 8, 0.3, 0, 8);
    pyramid(170, 7, 0.3, 0, 9);
    pyramid(-6, 47, 0.42, 0.27, 4);
    a.veil(84, 102, night ? p.sky[4] : p.sky[2], night ? 0.4 : 0.6, 3);
    const dune = (y0: number, amp: number, f: number, s: number, base0: number, dim: number) => {
      const fn = (x: number) => y0 - amp * rough(x * f + s * 7, s);
      a.land(fn, (x, y, d) => {
        const slope = fn(x + 1.5) - fn(x - 1.5);
        const rip = Math.sin((y * 2.1 + x * 0.16 + 5 * n1(x * 0.05, s + 4)) * 1.6) * 0.05 * clamp(d / 5);
        return tone(p.sand, base0 - slope * 0.42 - d * dim + rip + (d < 0.9 ? 0.16 : 0));
      });
      return fn;
    };
    dune(102, 7, 0.012, 21, night ? 0.36 : 0.74, 0.012);
    a.curves.ridge = dune(116, 15, 0.0085, 24, night ? 0.4 : 0.8, 0.017);
    dune(131, 17, 0.011, 29, night ? 0.24 : 0.6, 0.016);
    const palm = (x: number, y: number, h: number, l: number) => {
      a.curve(x, y, x + l * 0.2, y - h * 0.5, x + l, y - h, 1.8, p.dark[0], 1);
      for (let i = 0; i < 9; i++) {
        const q = -Math.PI * (-0.08 + (i / 8) * 1.16);
        const r = h * 0.42;
        a.curve(x + l, y - h, x + l + Math.cos(q) * r * 0.6, y - h + Math.sin(q) * r * 0.75, x + l + Math.cos(q) * r, y - h + Math.sin(q) * r * 0.45 + r * 0.42, 1.5, p.dark[0], 0.6);
      }
    };
    for (const [x, h, l] of [[-168, 34, 7], [-178, 25, -6], [-156, 21, 5], [186, 38, -8], [198, 27, 5]])
      palm(x, 124, h, l);
  },
  live(a, t) {
    const { p, night } = a;
    if (night) {
      a.stars(150, 86, p.star, t, 17);
      const q = (t * 0.09) % 1;
      if (q < 0.07) {
        const k = q / 0.07;
        a.behind = true;
        for (let i = 0; i < 16; i++)
          a.dot(70 - (k * 90 + i) * 1, 12 + (k * 90 + i) * 0.36, tone(p.star, i / 16));
        a.behind = false;
      }
    }
    const camel = ["............r.....", "...........rrr....", "...........rr..cc.", "......cc..rrrr.ccc", ".....cccc.rrrr.c..", "...cccccccccc..c..", "..cccccccccccccc..", ".cccccccccccccc...", ".c.ccccccccccc....", ".c.ccc.....ccc....", "...c.c.....c.c....", "...c.c.....c.c....", "..c...c...c...c...", "..c...c...c...c..."];
    const other = [...camel.slice(0, 10), "...cc......cc.....", "...c.c.....cc.....", "...c.c.....c.c....", "....c.......c....."];
    const n = 6;
    const span = a.L * 2 + 200;
    for (let i = 0; i < n; i++) {
      const x = wrap(span * 0.5 + 34 + t * 1.5 - i * 21, span) - span / 2;
      const gait = Math.sin(t * 3.2 + i * 1.7) > 0;
      const y = a.curves.ridge(x);
      a.sprite(gait ? camel : other, x - 6, y - 13.2 / a.s + 0.6, { c: p.dark[0], r: i % 2 ? p.dark[0] : night ? p.sand[3] : p.sand[2] });
      if (!night)
        for (let k = 0; k < 9; k++)
          a.dot(x + k * 1.5, y + 1.4 + k * 0.35, [...p.shade[1], 0.6 - k * 0.05], 2);
      if (night && i === 0) {
        a.glow(x + 8, y - 4, 8, p.lamp[0], 0.7);
        a.dot(x + 8, y - 4, p.lamp[0], 2);
      }
    }
    if (!night)
      for (let i = 0; i < 5; i++)
        a.bird(-30 + i * 9 + Math.sin(t * 0.2) * 22, 36 + 5 * Math.sin(i * 2 + t * 0.4), 2.4, t * 3 + i, p.shade[1]);
  },
  hero(a, t) {
    const { p, night } = a;
    const m = margin(a);
    if (night) {
      heroStars(a, t, p.star, 260);
      constellation(a, -a.L + m * 0.9, 34, clamp(m / 40, 0.4, 1.2), p.star, t);
      const x = a.L - m;
      a.glow(x, 28, 26, p.sky[3], 0.5);
      a.disc(x, 28, 10, (u, v) => (Math.hypot(u - x + 5, v - 25) < 9 ? null : tone([p.sun[0], p.star[3]], 0.5 + (u - x) / 20)));
    }
    else {
      const x = a.L - m;
      const r = clamp(m * 0.36, 5, 17);
      a.glow(x, 38, r * 2.6, p.sky[2], 0.8);
      a.disc(x, 38, r, (u, y) => tone([p.sky[4], p.sky[3], p.sand[5]], (38 + r - y) / (2 * r)));
      for (let i = 0; i < 7; i++)
        a.bird(-a.L + m + Math.sin(t * 0.25 + i) * 20 + i * 4, 30 + i * 6 + 5 * Math.cos(t * 0.3 + i), 2.8, t * 3 + i, p.shade[1]);
    }
  },
};

export default scene;

function constellation(a: Art, x: number, y: number, k: number, cols: Colour[], t: number) {
  const s = [[-9, -16], [9, -14], [-4, 0], [0, 1], [4, 2], [-8, 16], [10, 17], [0, -23]].map(([u, v]) => [x + u * k * 1.3, y + v * k * 1.3]);
  for (const [i, j] of [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 7], [1, 7]])
    a.path([s[i], s[j]], 0, [...cols[0], 0.45]);
  s.forEach(([u, v], i) => a.disc(u, v, 1 + 0.3 * Math.sin(t * 1.3 + i), cols[3]));
}
