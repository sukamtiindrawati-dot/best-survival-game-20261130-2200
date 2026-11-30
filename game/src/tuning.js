// Campfire Survival — every tuning number in one place, so the rules
// (survival.js), the drawing (draw.js) and the screenshot scenes
// (scenes.js) all agree on what a day in the clearing costs.
export const MAP = {
  width: 2400,
  height: 1800,
  fireX: 1200,
  fireY: 900,
  clearing: 175,
};

export const SURVIVOR = {
  speed: 250,
  radius: 16,
  reach: 80,
  swingReach: 76,
  maxHp: 100,
  maxBelly: 100,
};

export const FIRE = {
  maxFuel: 100,
  burnDay: 1.0,
  burnNight: 1.8,
  woodAdds: 24,
  warmRadius: 215,
  glowRadius: 310,
};

export const CLOCK = {
  daySeconds: 100,
  nightFrom: 0.58,
  nightTo: 0.95,
  duskLength: 0.07,
  winDay: 5,
};

export const RECIPES = {
  torch: { wood: 2 },
  spear: { wood: 2, stone: 1 },
  shelter: { wood: 8, stone: 4 },
};

export const WOLF = {
  speed: 170,
  chaseRange: 430,
  fireFear: 195,
  bite: 9,
  biteCooldown: 1.1,
  maxHp: 3,
  spawnEvery: 13,
};

export const BUNNY = {
  speed: 155,
  fleeRange: 125,
};
