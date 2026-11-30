// Campfire Survival — the game loop: owns the canvas, the screens, the
// clock and the wiring between input, world, audio and renderer. A
// ?shot=day|night|win query stages one deterministic scene and draws it
// once, for screenshots; without it the game plays live.
import { FLAG_HURT, FLAG_OVER, FLAG_PICKUP, FLAG_WIN, FLAG_WOLF_DOWN, createCampfireWorld } from './survival.js';
import { VIEW_OVER, VIEW_PLAY, VIEW_TITLE, VIEW_WIN, drawWorld } from './draw.js';
import { CampfireInput } from './controls.js';
import { CampfireAudio } from './sfx.js';
import { stageScene } from './scenes.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '1', 10);
const world = createCampfireWorld(Number.isFinite(seedParam) ? seedParam : 1);
const audio = new CampfireAudio();

let view = VIEW_TITLE;
let paused = false;
let lastStamp = 0;
let time = 0;

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

function announce(text) {
  status.textContent = text;
}

function handleFlags(flags) {
  if (flags & FLAG_PICKUP) audio.pickup();
  if (flags & FLAG_HURT) audio.hurt();
  if (flags & FLAG_WOLF_DOWN) audio.wolfDown();
  if (flags & FLAG_OVER) {
    view = VIEW_OVER;
    audio.lose();
    announce(`Game over. ${world.state.cause}`);
  }
  if (flags & FLAG_WIN) {
    view = VIEW_WIN;
    audio.win();
    announce(`You survived! ${world.state.cause}`);
  }
}

function beginPlay() {
  if (view === VIEW_TITLE) {
    audio.ensure();
    view = VIEW_PLAY;
    announce('Surviving. Gather wood before dark.');
  }
}

function restartPlay() {
  world.reset();
  view = VIEW_TITLE;
  paused = false;
  announce('Campfire Survival. Press Enter to start.');
}

const input = new CampfireInput(canvas, {
  onConfirm: () => {
    audio.ensure();
    if (view === VIEW_TITLE) beginPlay();
    else if (view === VIEW_OVER || view === VIEW_WIN) restartPlay();
  },
  onGather: () => {
    if (view !== VIEW_PLAY || paused) return;
    audio.ensure();
    const flags = world.gatherNearest();
    if (flags & FLAG_PICKUP) audio.gather();
    handleFlags(flags);
  },
  onFeedFire: () => {
    if (view !== VIEW_PLAY || paused) return;
    handleFlags(world.feedCampfire());
  },
  onEat: () => {
    if (view !== VIEW_PLAY || paused) return;
    handleFlags(world.eatFood());
  },
  onCook: () => {
    if (view !== VIEW_PLAY || paused) return;
    handleFlags(world.cookMeat());
  },
  onCraft: (kind) => {
    if (view !== VIEW_PLAY || paused) return;
    handleFlags(world.craftItem(kind));
  },
  onRestart: () => restartPlay(),
  onPause: () => {
    if (view !== VIEW_PLAY) return;
    paused = !paused;
    announce(paused ? 'Paused.' : 'Surviving.');
  },
  onMute: () => {
    audio.ensure();
    announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
  },
  onClick: (clientX, clientY) => {
    audio.ensure();
    if (view === VIEW_TITLE) {
      beginPlay();
      return;
    }
    if (view === VIEW_OVER || view === VIEW_WIN) {
      restartPlay();
      return;
    }
    if (paused) return;
    const found = world.nearestNode();
    const nearWolf = world.nearestWolf();
    if (nearWolf !== null && nearWolf.distance < 110) {
      handleFlags(world.swingWeapon());
    } else if (found !== null && found.distance < 90) {
      const flags = world.gatherNearest();
      if (flags & FLAG_PICKUP) audio.gather();
      handleFlags(flags);
    } else {
      handleFlags(world.swingWeapon());
    }
  },
});

function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000 || 0);
  lastStamp = stamp;
  time += dt;
  if (view === VIEW_PLAY && !paused) {
    const move = input.moveDirection();
    handleFlags(world.step(dt, move.x, move.y));
  }
  drawWorld(g, world, view, time, canvas.width, canvas.height);
  window.requestAnimationFrame(frame);
}

if (shotName !== null) {
  const staged = stageScene(shotName, world);
  view = staged.view;
  drawWorld(g, world, view, 4.2, canvas.width, canvas.height);
  window.__shotReady = true;
  document.title = `Campfire Survival — ${shotName}`;
} else {
  document.title = 'Campfire Survival';
  window.requestAnimationFrame(frame);
}
