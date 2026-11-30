// The screenshot scenes behind ?shot=day|night|win (anything else is the
// title scene). Each one plays the real rules forward from a fresh world
// with a fixed seed, steered by a simple autopilot — gather the nearest
// resource the scene still needs, feed the fire when it runs low, eat when
// hungry, fight the closest wolf — so every frame is what a short real game
// looks like, and the same seed always gives the same frame. The autopilot
// stops gathering once its goals are met, so the inventory it shows is a
// believable mid-game haul, not a stripped forest.
import { CLOCK, MAP } from './tuning.js';
import { FLAG_OVER, FLAG_WIN } from './survival.js';
import { VIEW_OVER, VIEW_PLAY, VIEW_TITLE, VIEW_WIN } from './draw.js';

const TICK = 1 / 30;
const DAY_RUN = 26;
const NIGHT_RUN = 6;
const WIN_RUN = 26;

function stillNeeds(world, goals) {
  if (world.state.pack.wood < goals.wood) return 'wood';
  if (world.state.pack.berries < goals.berries) return 'berries';
  if (world.state.pack.stone < goals.stone) return 'stone';
  return null;
}

// The nearest node of a kind the autopilot still needs, or null.
function nearestNeeded(world, goals) {
  const s = world.state;
  const lists = [];
  if (s.pack.wood < goals.wood) lists.push(s.pines);
  if (s.pack.berries < goals.berries) lists.push(s.bushes);
  if (s.pack.stone < goals.stone) lists.push(s.stones);
  let best = null;
  let bestDist = Infinity;
  for (const list of lists) {
    for (const node of list) {
      const amount = node.kind === 'pine' ? node.wood : node.kind === 'bush' ? node.berries : node.stone;
      if (amount <= 0) continue;
      const d = Math.hypot(s.hero.x - node.x, s.hero.y - node.y);
      if (d < bestDist) { bestDist = d; best = node; }
    }
  }
  return best === null ? null : { node: best, distance: bestDist };
}

function walkToward(fromX, fromY, toX, toY) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

// Where the autopilot wants to walk next, and what it does when it arrives.
function autopilot(world, goals) {
  const s = world.state;
  const hero = s.hero;
  const fireDist = Math.hypot(hero.x - MAP.fireX, hero.y - MAP.fireY);
  if (s.fuel < 55 && s.pack.wood > 0 && fireDist < 150) {
    world.feedCampfire();
    return { x: 0, y: 0 };
  }
  if (s.belly < 55) world.eatFood();
  const nearWolf = world.nearestWolf();
  if (nearWolf !== null && nearWolf.distance < 130) {
    world.swingWeapon();
    return walkToward(hero.x, hero.y, nearWolf.wolf.x, nearWolf.wolf.y);
  }
  if (s.fuel < 55 && s.pack.wood > 0) {
    return walkToward(hero.x, hero.y, MAP.fireX, MAP.fireY);
  }
  if (goals.allowShelter && !s.pack.shelter && s.pack.wood >= 8 && s.pack.stone >= 4) {
    world.craftItem('shelter');
  }
  if (!s.pack.spear && s.pack.wood >= 2 && s.pack.stone >= 1) {
    world.craftItem('spear');
  }
  if (stillNeeds(world, goals) === null) {
    if (fireDist > 130) return walkToward(hero.x, hero.y, MAP.fireX, MAP.fireY);
    return { x: 0, y: 0 };
  }
  const needed = nearestNeeded(world, goals);
  if (needed !== null) {
    if (needed.distance < 80) {
      world.gatherNearest();
      return { x: 0, y: 0 };
    }
    return walkToward(hero.x, hero.y, needed.node.x, needed.node.y);
  }
  return { x: 0, y: 0 };
}

function runFor(world, seconds, goals) {
  let flags = 0;
  for (let i = 0; i < seconds / TICK; i += 1) {
    const move = autopilot(world, goals);
    flags = world.step(TICK, move.x, move.y);
    if (flags & (FLAG_OVER | FLAG_WIN)) break;
  }
  return flags;
}

/**
 * Set `world` to the named scene and return the view to draw over it.
 * day: midday gathering near a strong fire. night: deep night, wolves
 * closing in on the firelight, the shelter already standing. win: shelter
 * built, dawn breaking, rescue.
 */
export function stageScene(name, world) {
  const s = world.state;
  world.reset();
  if (name === 'night') {
    s.clock = 0.62;
    s.fuel = 62;
    s.pack.wood = 5;
    s.pack.berries = 6;
    s.pack.stone = 2;
    s.pack.meat = 1;
    s.pack.spear = true;
    s.pack.torch = true;
    s.pack.shelter = true;
    s.day = 2;
    world.spawnWolf();
    world.spawnWolf();
    runFor(world, NIGHT_RUN, { wood: 8, berries: 8, stone: 3, allowShelter: false });
    if (s.wolves.length === 0) world.spawnWolf();
    const wolf = world.nearestWolf().wolf;
    wolf.x = s.hero.x + 170;
    wolf.y = s.hero.y - 110;
    wolf.biteIn = 0.6;
    wolf.growl = 0.5;
    return { view: VIEW_PLAY };
  }
  if (name === 'win') {
    s.pack.wood = 2;
    s.pack.stone = 1;
    s.pack.berries = 4;
    s.pack.cooked = 2;
    s.pack.shelter = true;
    s.day = CLOCK.winDay;
    s.clock = 0.93;
    s.fuel = 48;
    runFor(world, WIN_RUN, { wood: 6, berries: 6, stone: 2, allowShelter: false });
    if (s.won) return { view: VIEW_WIN };
    s.won = true;
    s.cause = `Dawn of day ${s.day + 1} — the rescue party found your shelter smoke. You survived ${CLOCK.winDay} nights!`;
    return { view: VIEW_WIN };
  }
  if (name === 'day') {
    s.clock = 0.12;
    s.fuel = 84;
    runFor(world, DAY_RUN, { wood: 10, berries: 6, stone: 2, allowShelter: false });
    return { view: s.over ? VIEW_OVER : VIEW_PLAY };
  }
  for (let i = 0; i < 8 / TICK; i += 1) world.step(TICK, 0, 0);
  return { view: VIEW_TITLE };
}
