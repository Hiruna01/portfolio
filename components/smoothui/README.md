# SmoothUI

The AI Orb Face from [SmoothUI](https://smoothui.dev/docs/components/ai-orb-face) by Eduardo Calvo, MIT licensed (`LICENSE`). Taken from the registry (`https://smoothui.dev/r/ai-orb-face.json`) in December 2026 and changed:

- Only the current renderer is kept. `legacy.tsx` (custom expressions, live audio, custom colours), `siri-orb`, SmoothUI's `lib` and `use-turn.ts` are left out, so the `motion` package is not needed. `ai-core` keeps only the `AIState` type.
- `index.tsx` reads reduced motion with `matchMedia` instead of `motion`'s `useReducedMotion`; `face.tsx` joins class names without `cn`.
- The orb is retinted from SmoothUI pink (hue 350) to the site's accent blue (hue 256) in `face-styles.ts`, and the cue bubble uses the site's colours (`--strong`, `--raise`).
- Two poses are added: `excited` (sparkle eyes, hopping) and `love` (heart eyes, beating, a slow sway), in `types.ts`, `data.ts`, `face.tsx`, `orb.tsx` and `face-styles.ts`. Both follow the pointer.

To take a newer version, fetch the registry JSON again and reapply these changes.
