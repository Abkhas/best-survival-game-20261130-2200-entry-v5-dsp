// GREYMAW v5b "THE HUNT IS THE CRAFT" — random.js
// Seeded RNG only. Nothing in this game is ever random at render time:
// the same seed must give the same world, the same sim, the same shots.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
