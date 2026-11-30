// Campfire Survival — the rules of the clearing. One survivor, one
// campfire, five nights. Days are for gathering: pines give wood, berry
// bushes give emberberries, rocks give stone. Wood feeds the fire, food
// feeds you, stone plus wood builds a spear and then a shelter. At night
// the wolves come out of the dark and the cold bites anyone far from the
// fire; a strong fire keeps the wolves circling instead of charging.
// Build the shelter and live to the next dawn, and the rescue party
// follows your shelter smoke home. That is the win.
import { BUNNY, CLOCK, FIRE, MAP, RECIPES, SURVIVOR, WOLF } from './tuning.js';
import { makeRng, rangeRng } from './rng.js';

export const FLAG_NONE = 0;
export const FLAG_OVER = 1;
export const FLAG_WIN = 2;
export const FLAG_PICKUP = 4;
export const FLAG_HURT = 8;
export const FLAG_WOLF_DOWN = 16;

const PINE_COUNT = 14;
const BUSH_COUNT = 9;
const STONE_COUNT = 9;
const BUNNY_COUNT = 4;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clampNum(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function scatter(rng, minRing, maxRing) {
  const angle = rng() * Math.PI * 2;
  const radius = minRing + rng() * (maxRing - minRing);
  return {
    x: clampNum(MAP.fireX + Math.cos(angle) * radius, 60, MAP.width - 60),
    y: clampNum(MAP.fireY + Math.sin(angle) * radius, 60, MAP.height - 60),
  };
}

// How much of a resource a node still holds.
function nodeAmount(node) {
  if (node.kind === 'pine') return node.wood;
  if (node.kind === 'bush') return node.berries;
  return node.stone;
}

export function createCampfireWorld(seed = 1) {
  const s = {
    seed,
    clock: 0.08,
    day: 1,
    elapsed: 0,
    over: false,
    won: false,
    cause: '',
    raining: false,
    rainIn: 26,
    wolfIn: 6,
    regrowIn: 0,
    gatherIn: 0,
    hp: SURVIVOR.maxHp,
    belly: SURVIVOR.maxBelly,
    fuel: 78,
    pack: { wood: 3, berries: 2, stone: 0, meat: 0, cooked: 0, torch: false, spear: false, shelter: false },
    tally: { gathered: 0, wolvesBeaten: 0, meals: 0, nights: 0 },
    notes: ['Gather wood and berries before dark.'],
    hero: { x: MAP.fireX + 90, y: MAP.fireY + 70, facing: -1, moving: false, swing: 0, flash: 0 },
    pines: [],
    bushes: [],
    stones: [],
    bunnies: [],
    wolves: [],
    stars: [],
  };

  function reset() {
    const rng = makeRng(s.seed);
    s.rng = rng;
    s.clock = 0.08;
    s.day = 1;
    s.elapsed = 0;
    s.over = false;
    s.won = false;
    s.cause = '';
    s.raining = false;
    s.rainIn = 26;
    s.wolfIn = 6;
    s.regrowIn = 0;
    s.gatherIn = 0;
    s.hp = SURVIVOR.maxHp;
    s.belly = SURVIVOR.maxBelly;
    s.fuel = 78;
    s.pack = { wood: 3, berries: 2, stone: 0, meat: 0, cooked: 0, torch: false, spear: false, shelter: false };
    s.tally = { gathered: 0, wolvesBeaten: 0, meals: 0, nights: 0 };
    s.notes = ['Gather wood and berries before dark.'];
    s.hero = { x: MAP.fireX + 90, y: MAP.fireY + 70, facing: -1, moving: false, swing: 0, flash: 0 };
    s.pines = [];
    s.bushes = [];
    s.stones = [];
    s.bunnies = [];
    s.wolves = [];
    s.stars = [];
    for (let i = 0; i < 90; i += 1) {
      s.stars.push({ x: rng() * MAP.width, y: rng() * MAP.height, size: 0.6 + rng() * 1.6, twinkle: rng() * 6 });
    }
    for (let i = 0; i < PINE_COUNT; i += 1) {
      s.pines.push({ ...scatter(rng, 260, 1050), wood: 3, kind: 'pine', sway: rng() * 6 });
    }
    for (let i = 0; i < BUSH_COUNT; i += 1) {
      s.bushes.push({ ...scatter(rng, 220, 950), berries: 3, kind: 'bush' });
    }
    for (let i = 0; i < STONE_COUNT; i += 1) {
      s.stones.push({ ...scatter(rng, 240, 1000), stone: 2, kind: 'rock' });
    }
    for (let i = 0; i < BUNNY_COUNT; i += 1) {
      s.bunnies.push({ ...scatter(rng, 300, 800), vx: 0, vy: 0, alive: true, hop: rng() * 2 });
    }
  }

  function say(text) {
    s.notes.push(text);
    if (s.notes.length > 3) s.notes.shift();
  }

  function isNight() {
    return s.clock >= CLOCK.nightFrom && s.clock < CLOCK.nightTo;
  }

  function isDusk() {
    return s.clock >= CLOCK.nightFrom - CLOCK.duskLength && s.clock < CLOCK.nightFrom;
  }

  // 1 in full daylight, 0.55 in the deep night, ramping through dusk/dawn.
  function daylight() {
    const t = s.clock;
    if (t < CLOCK.nightFrom - CLOCK.duskLength) return 1;
    if (t < CLOCK.nightFrom) return 1 - ((t - (CLOCK.nightFrom - CLOCK.duskLength)) / CLOCK.duskLength) * 0.45;
    if (t < CLOCK.nightTo) return 0.55;
    return 0.55 + ((t - CLOCK.nightTo) / (1 - CLOCK.nightTo)) * 0.45;
  }

  function nearFire(radius = FIRE.warmRadius) {
    return dist(s.hero.x, s.hero.y, MAP.fireX, MAP.fireY) < radius;
  }

  function fireLit() {
    return s.fuel > 0;
  }

  function glowRadius() {
    const base = fireLit() ? FIRE.glowRadius * (0.45 + 0.55 * (s.fuel / FIRE.maxFuel)) : 0;
    return base + (s.pack.torch ? 150 : 0);
  }

  function nearestNode() {
    const hero = s.hero;
    let best = null;
    let bestDist = Infinity;
    const scan = (list) => {
      for (const node of list) {
        if (nodeAmount(node) <= 0) continue;
        const d = dist(hero.x, hero.y, node.x, node.y);
        if (d < bestDist) { bestDist = d; best = node; }
      }
    };
    scan(s.pines);
    scan(s.bushes);
    scan(s.stones);
    return best === null ? null : { node: best, distance: bestDist };
  }

  function nearestWolf() {
    let best = null;
    let bestDist = Infinity;
    for (const wolf of s.wolves) {
      const d = dist(s.hero.x, s.hero.y, wolf.x, wolf.y);
      if (d < bestDist) { bestDist = d; best = wolf; }
    }
    return best === null ? null : { wolf: best, distance: bestDist };
  }

  // One chop per half second: gathering is work, not a button mash, and a
  // screenshot autopilot cannot strip the whole forest in seconds.
  function gatherNearest() {
    if (s.over || s.won) return FLAG_NONE;
    if (s.gatherIn > 0) return FLAG_NONE;
    const found = nearestNode();
    if (found === null || found.distance > SURVIVOR.reach) {
      say('Nothing to gather here — walk closer.');
      return FLAG_NONE;
    }
    const node = found.node;
    s.gatherIn = 0.5;
    if (node.kind === 'pine') {
      node.wood -= 1;
      s.pack.wood += 2;
      s.tally.gathered += 2;
      say('+2 wood — feed the fire with F.');
    } else if (node.kind === 'bush') {
      node.berries -= 1;
      s.pack.berries += 2;
      s.tally.gathered += 2;
      say('+2 emberberries — eat with Q.');
    } else {
      node.stone -= 1;
      s.pack.stone += 1;
      s.tally.gathered += 1;
      say('+1 stone — a spear needs wood + stone.');
    }
    return FLAG_PICKUP;
  }

  function feedCampfire() {
    if (s.over || s.won) return FLAG_NONE;
    if (!nearFire(150)) {
      say('Stand by the campfire to feed it.');
      return FLAG_NONE;
    }
    if (s.pack.wood <= 0) {
      say('No wood! Chop a pine first (E).');
      return FLAG_NONE;
    }
    s.pack.wood -= 1;
    s.fuel = clampNum(s.fuel + FIRE.woodAdds, 0, FIRE.maxFuel);
    say('The fire roars back to life.');
    return FLAG_PICKUP;
  }

  function eatFood() {
    if (s.over || s.won) return FLAG_NONE;
    if (s.pack.cooked > 0) {
      s.pack.cooked -= 1;
      s.belly = clampNum(s.belly + 45, 0, SURVIVOR.maxBelly);
      s.hp = clampNum(s.hp + 12, 0, SURVIVOR.maxHp);
      s.tally.meals += 1;
      say('Roast meat: warm, filling, +health.');
      return FLAG_PICKUP;
    }
    if (s.pack.berries > 0) {
      s.pack.berries -= 1;
      s.belly = clampNum(s.belly + 18, 0, SURVIVOR.maxBelly);
      s.tally.meals += 1;
      say('Emberberries: sweet, a little sour.');
      return FLAG_PICKUP;
    }
    if (s.pack.meat > 0) {
      say('Raw meat is risky — cook it at the fire (C).');
      return FLAG_NONE;
    }
    say('Nothing to eat. Forage the bushes.');
    return FLAG_NONE;
  }

  function cookMeat() {
    if (s.over || s.won) return FLAG_NONE;
    if (!nearFire(150) || !fireLit()) {
      say('Cooking needs a lit campfire — stand close.');
      return FLAG_NONE;
    }
    if (s.pack.meat <= 0) {
      say('No raw meat to cook. Hunt a bunny or a wolf.');
      return FLAG_NONE;
    }
    s.pack.meat -= 1;
    s.pack.cooked += 1;
    say('Meat roasts over the coals. Smells like hope.');
    return FLAG_PICKUP;
  }

  function craftItem(kind) {
    if (s.over || s.won) return FLAG_NONE;
    const cost = RECIPES[kind];
    if (!cost) return FLAG_NONE;
    if (kind === 'shelter' && s.pack.shelter) {
      say('The shelter already stands.');
      return FLAG_NONE;
    }
    if (kind === 'torch' && s.pack.torch) {
      say('You already carry a torch.');
      return FLAG_NONE;
    }
    if (kind === 'spear' && s.pack.spear) {
      say('You already carry a spear.');
      return FLAG_NONE;
    }
    for (const [key, amount] of Object.entries(cost)) {
      if (s.pack[key] < amount) {
        say(`Need ${amount} ${key} — you have ${s.pack[key]}.`);
        return FLAG_NONE;
      }
    }
    for (const [key, amount] of Object.entries(cost)) s.pack[key] -= amount;
    if (kind === 'torch') {
      s.pack.torch = true;
      say('Torch crafted — night is less dark now.');
    } else if (kind === 'spear') {
      s.pack.spear = true;
      say('Spear crafted — press SPACE to strike.');
    } else {
      s.pack.shelter = true;
      say('Shelter built! Survive until dawn — rescue is coming.');
    }
    return FLAG_PICKUP;
  }

  function swingWeapon() {
    if (s.over || s.won) return FLAG_NONE;
    s.hero.swing = 0.25;
    let flags = FLAG_NONE;
    const hero = s.hero;
    for (const wolf of [...s.wolves]) {
      if (dist(hero.x, hero.y, wolf.x, wolf.y) < SURVIVOR.swingReach + 18) {
        wolf.hp -= s.pack.spear ? 1 : 0.5;
        if (wolf.hp <= 0) {
          s.wolves.splice(s.wolves.indexOf(wolf), 1);
          s.pack.meat += 2;
          s.tally.wolvesBeaten += 1;
          say('Wolf driven off! +2 raw meat.');
          flags |= FLAG_WOLF_DOWN;
        } else {
          const d = Math.max(1, dist(hero.x, hero.y, wolf.x, wolf.y));
          wolf.x += ((wolf.x - hero.x) / d) * 60;
          wolf.y += ((wolf.y - hero.y) / d) * 60;
          say('You strike the wolf — it snarls back!');
        }
      }
    }
    for (const bunny of s.bunnies) {
      if (bunny.alive && dist(hero.x, hero.y, bunny.x, bunny.y) < SURVIVOR.swingReach) {
        bunny.alive = false;
        s.pack.meat += 1;
        say('Caught a bunny! +1 raw meat — cook it (C).');
        flags |= FLAG_PICKUP;
      }
    }
    return flags;
  }

  function spawnWolf() {
    const angle = s.rng() * Math.PI * 2;
    const radius = 700 + s.rng() * 250;
    const x = clampNum(MAP.fireX + Math.cos(angle) * radius, 50, MAP.width - 50);
    const y = clampNum(MAP.fireY + Math.sin(angle) * radius, 50, MAP.height - 50);
    s.wolves.push({ x, y, hp: WOLF.maxHp, biteIn: 0, growl: 0 });
    say('A howl cuts the night — wolves!');
  }

  function die(cause) {
    s.hp = 0;
    s.over = true;
    s.cause = cause;
  }

  function updateWolves(dt) {
    const hero = s.hero;
    let flags = FLAG_NONE;
    for (const wolf of s.wolves) {
      const dHero = dist(wolf.x, wolf.y, hero.x, hero.y);
      const dFire = dist(wolf.x, wolf.y, MAP.fireX, MAP.fireY);
      wolf.biteIn -= dt;
      wolf.growl = Math.max(0, wolf.growl - dt);
      // A strong fire frightens wolves off until the later nights, when
      // hunger beats fear and they charge anyway.
      const scared = fireLit() && dFire < WOLF.fireFear && s.day < 4;
      let tx;
      let ty;
      if (scared) {
        tx = wolf.x - MAP.fireX;
        ty = wolf.y - MAP.fireY;
      } else if (dHero < WOLF.chaseRange) {
        tx = hero.x - wolf.x;
        ty = hero.y - wolf.y;
      } else {
        tx = MAP.fireX - wolf.x;
        ty = MAP.fireY - wolf.y;
      }
      const len = Math.hypot(tx, ty) || 1;
      const speed = scared ? WOLF.speed * 0.7 : WOLF.speed;
      wolf.x = clampNum(wolf.x + (tx / len) * speed * dt, 30, MAP.width - 30);
      wolf.y = clampNum(wolf.y + (ty / len) * speed * dt, 30, MAP.height - 30);
      if (dist(wolf.x, wolf.y, hero.x, hero.y) < 34 && wolf.biteIn <= 0) {
        wolf.biteIn = WOLF.biteCooldown;
        wolf.growl = 0.6;
        s.hp = clampNum(s.hp - WOLF.bite, 0, SURVIVOR.maxHp);
        hero.flash = 0.4;
        say('A wolf bites you! Drive it off (SPACE).');
        flags |= FLAG_HURT;
        if (s.hp <= 0) {
          die(`Taken by the wolves on night ${s.day}.`);
          return FLAG_OVER;
        }
      }
    }
    return flags;
  }

  function updateBunnies(dt) {
    const hero = s.hero;
    for (const bunny of s.bunnies) {
      if (!bunny.alive) continue;
      bunny.hop -= dt;
      const dHero = dist(bunny.x, bunny.y, hero.x, hero.y);
      if (dHero < BUNNY.fleeRange) {
        const len = dHero || 1;
        bunny.x = clampNum(bunny.x + ((bunny.x - hero.x) / len) * BUNNY.speed * dt, 30, MAP.width - 30);
        bunny.y = clampNum(bunny.y + ((bunny.y - hero.y) / len) * BUNNY.speed * dt, 30, MAP.height - 30);
      } else if (bunny.hop <= 0) {
        bunny.hop = 1 + s.rng() * 2;
        const angle = s.rng() * Math.PI * 2;
        bunny.vx = Math.cos(angle) * 40;
        bunny.vy = Math.sin(angle) * 40;
      }
      bunny.x = clampNum(bunny.x + bunny.vx * dt, 30, MAP.width - 30);
      bunny.y = clampNum(bunny.y + bunny.vy * dt, 30, MAP.height - 30);
      bunny.vx *= 0.92;
      bunny.vy *= 0.92;
    }
    // A lone bunny wanders back in after a quiet stretch of night.
    if (s.wolves.length === 0 && isNight() && s.rng() < dt * 0.02) {
      const dead = s.bunnies.find((b) => !b.alive);
      if (dead) {
        const spot = scatter(s.rng, 300, 700);
        dead.x = spot.x;
        dead.y = spot.y;
        dead.alive = true;
      }
    }
  }

  // Advance the world one frame. moveX/moveY is the normalised movement
  // direction from the input. Returns event flags for sounds and screens.
  function step(dt, moveX, moveY) {
    if (s.over || s.won) return FLAG_NONE;
    let flags = FLAG_NONE;
    const hero = s.hero;
    const len = Math.hypot(moveX, moveY);
    if (len > 0) {
      hero.x = clampNum(hero.x + (moveX / len) * SURVIVOR.speed * dt, 30, MAP.width - 30);
      hero.y = clampNum(hero.y + (moveY / len) * SURVIVOR.speed * dt, 30, MAP.height - 30);
      hero.facing = moveX === 0 ? hero.facing : Math.sign(moveX);
      hero.moving = true;
    } else {
      hero.moving = false;
    }
    if (hero.swing > 0) hero.swing -= dt;
    if (hero.flash > 0) hero.flash -= dt;
    if (s.gatherIn > 0) s.gatherIn -= dt;

    s.elapsed += dt;
    s.clock += dt / CLOCK.daySeconds;
    if (s.clock >= 1) {
      s.clock -= 1;
      s.day += 1;
      if (s.pack.shelter) {
        s.won = true;
        s.cause = `Dawn of day ${s.day} — the rescue party found your shelter smoke. You survived ${s.day - 1} nights!`;
        return FLAG_WIN;
      }
      say(`Day ${s.day} dawns. The fire still needs you.`);
    }

    const night = isNight();
    if (night && s.day > 1 && s.tally.nights < s.day - 1) s.tally.nights = s.day - 1;
    s.fuel = clampNum(s.fuel - (night ? FIRE.burnNight : FIRE.burnDay) * dt, 0, FIRE.maxFuel);
    s.belly = clampNum(s.belly - 0.6 * dt, 0, SURVIVOR.maxBelly);
    if (s.belly <= 0) {
      s.hp -= 2.2 * dt;
      if (Math.random() < dt * 0.2) say('Starving! Eat something (Q).');
    }
    if (night && !nearFire() && !s.pack.torch) {
      s.hp -= 1.8 * dt;
      if (s.fuel <= 0 && Math.random() < dt * 0.15) say('Freezing dark — get back to the fire!');
    }
    if (night && !fireLit() && nearFire(320)) s.hp -= 0.8 * dt;
    if (s.hp <= 0) {
      die(s.belly <= 0
        ? `Starved on day ${s.day}. The fire burned on without you.`
        : `Taken by the cold and the wolves on night ${s.day}.`);
      return FLAG_OVER;
    }

    s.rainIn -= dt;
    if (s.rainIn <= 0) {
      s.raining = !s.raining;
      s.rainIn = s.raining ? 9 + s.rng() * 8 : 24 + s.rng() * 20;
      if (s.raining) {
        s.fuel = clampNum(s.fuel - 8, 0, FIRE.maxFuel);
        say('Rain! The fire hisses and shrinks.');
      }
    }
    s.regrowIn -= dt;
    if (s.regrowIn <= 0) {
      s.regrowIn = 7;
      for (const pine of s.pines) if (pine.wood < 3 && s.rng() < 0.3) pine.wood += 1;
      for (const bush of s.bushes) if (bush.berries < 3 && s.rng() < 0.35) bush.berries += 1;
      for (const stone of s.stones) if (stone.stone < 2 && s.rng() < 0.2) stone.stone += 1;
    }

    if (night) {
      s.wolfIn -= dt;
      const want = s.day >= 3 ? 3 : s.day >= 2 ? 2 : 1;
      if (s.wolfIn <= 0 && s.wolves.length < want) {
        s.wolfIn = WOLF.spawnEvery;
        spawnWolf();
      }
    }
    flags |= updateWolves(dt);
    if (flags & FLAG_OVER) return flags;
    updateBunnies(dt);
    return flags;
  }

  reset();
  return {
    state: s,
    reset,
    say,
    isNight,
    isDusk,
    daylight,
    nearFire,
    fireLit,
    glowRadius,
    nearestNode,
    nearestWolf,
    gatherNearest,
    feedCampfire,
    eatFood,
    cookMeat,
    craftItem,
    swingWeapon,
    spawnWolf,
    step,
  };
}
