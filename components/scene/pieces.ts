import { hash, tone, wrap, type Art, type Colour } from "./engine";

// Small things more than one scene uses.

export const skyDown = (a: Art, y1: number, cols = a.p.sky) => a.all((x: number, y: number) => tone(cols, y / y1));

export const drift = (a: Art, u: number, speed: number, t: number, pad = 60) => wrap(u * (a.L * 2 + pad * 2) + t * speed, a.L * 2 + pad * 2) - a.L - pad;

/** Half the width of the space the hero's larger things sit in: beside the text, or each side of the band. */
export const margin = (a: Art) => (a.band ? Math.min(42, a.L * 0.42) : Math.max(12, (a.L - 107) / 2));/** A height in the hero, lifted in the band so that nothing large sits where the band fades out. */
export const lift = (a: Art, y: number) => (a.band ? y - Math.max(0, y - 36) * 0.6 : y);

export function heroStars(a: Art, t: number, cols: Colour[], n = 150) {
  for (let i = 0; i < n; i++) {
    const x = (hash(i, 301) - 0.5) * a.L * 2;
    const y = hash(i, 302) * a.h * 0.8;
    const tw = 0.6 + 0.4 * Math.sin(t * (0.5 + hash(i, 303)) + i * 3);
    if (hash(i, 304) < tw)
      a.dot(x, y, tone(cols, tw * hash(i, 305) + 0.1));
  }
}
