// Seeded random numbers (mulberry32). A screenshot scene staged from a
// fixed seed always grows the same forest, and live play reseeds per run,
// so no two clearings are quite alike.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rangeRng(rng, low, high) {
  return low + rng() * (high - low);
}

export function pickRng(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
