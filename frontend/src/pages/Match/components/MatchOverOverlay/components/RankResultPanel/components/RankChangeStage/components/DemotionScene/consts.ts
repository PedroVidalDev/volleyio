/** Ash flakes drifting down: spread over the width, staggered so they keep falling for the whole scene. */
export const ASH = Array.from({ length: 36 }, (_, index) => ({
  left: (index * 61) % 100,
  size: 2 + (index % 3),
  delay: 0.5 + ((index * 0.83) % 6),
  duration: 6 + ((index * 1.7) % 4),
}));

/** Cracks over the 80×80 badge, opening one after another while it shakes. */
export const CRACKS = [
  { d: 'M40 12 L37 24 L43 31 L36 42 L41 52 L38 63', delay: 0.8 },
  { d: 'M37 24 L28 28 L24 36', delay: 1.0 },
  { d: 'M36 42 L48 47 L55 55', delay: 1.25 },
];
