// Campfire Survival — every pixel the player sees: the pine clearing, the
// fire and its light, the wolves with their red eyes, and the HUD that
// carries health, hunger, fire fuel, the day dial and the inventory.
import { CLOCK, FIRE, MAP, SURVIVOR } from './tuning.js';

export const VIEW_TITLE = 'title';
export const VIEW_PLAY = 'play';
export const VIEW_OVER = 'over';
export const VIEW_WIN = 'win';

function clampNum(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function drawMeter(g, x, y, w, h, fraction, fill, label) {
  g.save();
  g.fillStyle = 'rgba(10, 14, 10, 0.72)';
  g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle = '#2a2f26';
  g.fillRect(x, y, w, h);
  g.fillStyle = fill;
  g.fillRect(x, y, w * clampNum(fraction, 0, 1), h);
  g.fillStyle = '#fff';
  g.font = 'bold 12px system-ui, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(label, x + 6, y + h / 2 + 0.5);
  g.restore();
}

function drawMeadow(g, world, cam, vw, vh) {
  const s = world.state;
  const night = world.isNight();
  g.fillStyle = night ? '#1d2b1e' : '#4a7a3d';
  g.fillRect(0, 0, vw, vh);
  const startX = Math.max(0, Math.floor(cam.x / 90) * 90);
  const startY = Math.max(0, Math.floor(cam.y / 90) * 90);
  for (let x = startX; x < cam.x + vw + 90; x += 90) {
    for (let y = startY; y < cam.y + vh + 90; y += 90) {
      const hash = ((x * 31 + y * 17) % 5 + 5) % 5;
      if (hash === 0) {
        g.fillStyle = night ? '#243626' : '#557f45';
        g.beginPath();
        g.ellipse(x - cam.x + 45, y - cam.y + 45, 34, 22, 0, 0, Math.PI * 2);
        g.fill();
      } else if (hash === 1) {
        g.fillStyle = night ? '#2c4229' : '#6b9a52';
        g.beginPath();
        g.ellipse(x - cam.x + 45, y - cam.y + 45, 26, 16, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  // The trampled dirt clearing around the fire.
  g.fillStyle = night ? '#3a2f22' : '#8a6b45';
  g.beginPath();
  g.ellipse(MAP.fireX - cam.x, MAP.fireY - cam.y, MAP.clearing, MAP.clearing * 0.82, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = night ? '#453723' : '#9c7c50';
  g.beginPath();
  g.ellipse(MAP.fireX - cam.x, MAP.fireY - cam.y, MAP.clearing * 0.66, MAP.clearing * 0.54, 0, 0, Math.PI * 2);
  g.fill();
}

function drawPine(g, pine, cam, time) {
  const x = pine.x - cam.x;
  const y = pine.y - cam.y;
  const sway = Math.sin(time * 0.9 + pine.sway) * 2;
  g.fillStyle = '#5d4126';
  g.fillRect(x - 4, y - 6, 8, 22);
  g.fillStyle = pine.wood > 0 ? '#2e5d2a' : '#7a6a45';
  for (let i = 0; i < 3; i += 1) {
    const width = 46 - i * 11;
    g.beginPath();
    g.moveTo(x + sway * (i + 1) * 0.3 - width / 2, y - i * 16);
    g.lineTo(x + sway * (i + 1) * 0.3, y - 26 - i * 16);
    g.lineTo(x + sway * (i + 1) * 0.3 + width / 2, y - i * 16);
    g.closePath();
    g.fill();
  }
  if (pine.wood === 0) {
    g.fillStyle = '#fff';
    g.font = 'bold 11px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('regrowing…', x, y - 62);
  }
}

function drawBerryBush(g, bush, cam) {
  const x = bush.x - cam.x;
  const y = bush.y - cam.y;
  g.fillStyle = '#2f6b2e';
  g.beginPath();
  g.arc(x - 10, y, 13, 0, Math.PI * 2);
  g.arc(x + 10, y, 13, 0, Math.PI * 2);
  g.arc(x, y - 9, 14, 0, Math.PI * 2);
  g.fill();
  if (bush.berries > 0) {
    g.fillStyle = '#ff5a3c';
    for (let i = 0; i < bush.berries; i += 1) {
      g.beginPath();
      g.arc(x - 12 + i * 12, y - 4 + (i % 2) * 8, 3.4, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function drawStone(g, stone, cam) {
  const x = stone.x - cam.x;
  const y = stone.y - cam.y;
  g.fillStyle = '#8d8d94';
  g.beginPath();
  g.moveTo(x - 16, y + 8);
  g.lineTo(x - 10, y - 10);
  g.lineTo(x + 8, y - 12);
  g.lineTo(x + 17, y + 6);
  g.closePath();
  g.fill();
  g.fillStyle = '#b9b9c0';
  g.beginPath();
  g.moveTo(x - 10, y - 10);
  g.lineTo(x + 8, y - 12);
  g.lineTo(x + 2, y - 2);
  g.closePath();
  g.fill();
}

function drawCampfire(g, world, cam, time) {
  const s = world.state;
  const x = MAP.fireX - cam.x;
  const y = MAP.fireY - cam.y;
  const lit = world.fireLit();
  g.fillStyle = '#6e6e74';
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2;
    g.beginPath();
    g.arc(x + Math.cos(angle) * 26, y + Math.sin(angle) * 18, 9, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#3c3c40';
  g.beginPath();
  g.ellipse(x, y, 30, 20, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#4a2f18';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(x - 20, y - 4);
  g.lineTo(x + 20, y + 4);
  g.moveTo(x - 18, y + 6);
  g.lineTo(x + 18, y - 6);
  g.stroke();
  if (!lit) {
    g.fillStyle = 'rgba(200, 200, 210, 0.5)';
    g.font = 'bold 12px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('FIRE OUT — add wood (F)', x, y - 46);
    return;
  }
  const flicker = 1 + Math.sin(time * 11) * 0.12 + Math.sin(time * 23) * 0.06;
  const fuelScale = 0.55 + 0.45 * (s.fuel / FIRE.maxFuel);
  const height = 44 * flicker * fuelScale;
  g.fillStyle = '#ff7b1c';
  g.beginPath();
  g.moveTo(x - 15 * fuelScale, y);
  g.quadraticCurveTo(x - 12, y - height * 0.7, x, y - height);
  g.quadraticCurveTo(x + 12, y - height * 0.7, x + 15 * fuelScale, y);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffd23c';
  g.beginPath();
  g.moveTo(x - 8 * fuelScale, y);
  g.quadraticCurveTo(x - 6, y - height * 0.45, x, y - height * 0.62);
  g.quadraticCurveTo(x + 6, y - height * 0.45, x + 8 * fuelScale, y);
  g.closePath();
  g.fill();
  for (let i = 0; i < 3; i += 1) {
    const rise = (time * 34 + i * 26) % 52;
    const sy = y - 20 - rise;
    g.fillStyle = `rgba(255, 180, 60, ${0.7 - (rise / 52) * 0.6})`;
    g.beginPath();
    g.arc(x + Math.sin(time * 5 + i * 2) * 6, sy, 2.4, 0, Math.PI * 2);
    g.fill();
  }
}

function drawShelter(g, world, cam) {
  const s = world.state;
  if (!s.pack.shelter) return;
  const x = MAP.fireX + 130 - cam.x;
  const y = MAP.fireY - 70 - cam.y;
  g.fillStyle = '#6b4a26';
  g.fillRect(x - 42, y - 8, 84, 46);
  g.fillStyle = '#8a5f30';
  g.beginPath();
  g.moveTo(x - 52, y - 8);
  g.lineTo(x, y - 52);
  g.lineTo(x + 52, y - 8);
  g.closePath();
  g.fill();
  g.fillStyle = '#5d4126';
  g.fillRect(x - 52, y - 8, 104, 6);
  g.fillStyle = '#3c2a14';
  g.fillRect(x - 10, y + 14, 20, 24);
  g.fillStyle = '#ffe9a8';
  g.font = 'bold 12px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('SHELTER', x, y - 60);
}

function drawSurvivor(g, world, cam, time) {
  const s = world.state;
  const hero = s.hero;
  const x = hero.x - cam.x;
  const y = hero.y - cam.y;
  const bob = hero.moving ? Math.sin(time * 12) * 2 : 0;
  g.save();
  if (hero.flash > 0) g.globalAlpha = 0.55 + 0.45 * Math.sin(time * 30);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath();
  g.ellipse(x, y + 16, 15, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#c96a2e';
  g.beginPath();
  g.arc(x, y + bob * 0.4, 13, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#7a4a21';
  g.fillRect(x - 13, y - 4 + bob * 0.4, 26, 5);
  g.fillStyle = '#f2c89b';
  g.beginPath();
  g.arc(x, y - 16 + bob * 0.4, 9, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#3e6b34';
  g.beginPath();
  g.arc(x, y - 22 + bob * 0.4, 9.5, Math.PI, 0);
  g.fill();
  g.fillRect(x - 9.5, y - 22 + bob * 0.4, 19, 4);
  g.fillStyle = '#222';
  g.beginPath();
  g.arc(x - 3.5, y - 16 + bob * 0.4, 1.6, 0, Math.PI * 2);
  g.arc(x + 3.5, y - 16 + bob * 0.4, 1.6, 0, Math.PI * 2);
  g.fill();
  if (s.pack.spear) {
    g.strokeStyle = '#8a6b45';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x + 12 * hero.facing, y + 12);
    g.lineTo(x + 22 * hero.facing, y - 22);
    g.stroke();
    g.fillStyle = '#c8c8d0';
    g.beginPath();
    g.moveTo(x + 22 * hero.facing, y - 22);
    g.lineTo(x + 27 * hero.facing, y - 12);
    g.lineTo(x + 18 * hero.facing, y - 13);
    g.closePath();
    g.fill();
  }
  if (s.pack.torch) {
    g.fillStyle = '#ffd23c';
    g.beginPath();
    g.arc(x - 16 * hero.facing, y - 6, 4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ff7b1c';
    g.beginPath();
    g.arc(x - 16 * hero.facing, y - 10, 2.6, 0, Math.PI * 2);
    g.fill();
  }
  if (hero.swing > 0) {
    g.strokeStyle = 'rgba(255, 240, 180, 0.9)';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y, 46, -0.9 + hero.facing * 0.4, 0.9 + hero.facing * 0.4);
    g.stroke();
  }
  g.restore();
}

function drawBunny(g, bunny, cam, time) {
  if (!bunny.alive) return;
  const x = bunny.x - cam.x;
  const y = bunny.y - cam.y;
  g.fillStyle = '#d8cfc0';
  g.beginPath();
  g.ellipse(x, y, 11, 8, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(x + 9, y - 4, 6, 5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#c9bda9';
  g.fillRect(x + 4, y - 16 + Math.sin(time * 6 + bunny.hop) * 1.5, 3, 9);
  g.fillRect(x + 8, y - 16 + Math.sin(time * 6 + bunny.hop + 1) * 1.5, 3, 9);
  g.fillStyle = '#222';
  g.beginPath();
  g.arc(x + 12, y - 6, 1.5, 0, Math.PI * 2);
  g.fill();
}

function drawWolf(g, wolf, cam) {
  const x = wolf.x - cam.x;
  const y = wolf.y - cam.y;
  const lunge = wolf.growl > 0 ? 2 : 0;
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath();
  g.ellipse(x, y + 12, 20, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#5c6470';
  g.beginPath();
  g.ellipse(x, y, 24, 12, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(x + 22, y - 4 + lunge, 10, 8, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(x + 16, y - 12);
  g.lineTo(x + 19, y - 22);
  g.lineTo(x + 23, y - 12);
  g.closePath();
  g.moveTo(x + 24, y - 12);
  g.lineTo(x + 27, y - 22);
  g.lineTo(x + 30, y - 11);
  g.closePath();
  g.fill();
  g.fillStyle = '#454c56';
  g.beginPath();
  g.moveTo(x - 22, y - 2);
  g.lineTo(x - 34, y - 10);
  g.lineTo(x - 32, y + 4);
  g.closePath();
  g.fill();
  g.fillStyle = '#ff2e2e';
  g.beginPath();
  g.arc(x + 25, y - 6 + lunge, 2.4, 0, Math.PI * 2);
  g.fill();
  if (wolf.growl > 0) {
    g.fillStyle = '#fff';
    g.font = 'bold 13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('GRRR!', x, y - 30);
  }
  if (wolf.hp < 3) {
    g.fillStyle = '#333';
    g.fillRect(x - 16, y - 30, 32, 5);
    g.fillStyle = '#ff4444';
    g.fillRect(x - 16, y - 30, 32 * (wolf.hp / 3), 5);
  }
}

function drawNightOverlay(g, world, cam, vw, vh, time) {
  const s = world.state;
  const darkness = 1 - world.daylight();
  if (darkness <= 0.02) return;
  g.save();
  g.fillStyle = `rgba(8, 12, 34, ${darkness * 0.5})`;
  g.fillRect(0, 0, vw, vh);
  if (world.isNight()) {
    g.fillStyle = '#fff';
    for (const star of s.stars) {
      const sx = star.x - cam.x;
      const sy = star.y - cam.y;
      if (sx < -5 || sx > vw + 5 || sy < -5 || sy > vh + 5) continue;
      g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + star.twinkle));
      g.fillRect(sx, sy, star.size, star.size);
    }
    g.globalAlpha = 1;
  }
  const fireX = MAP.fireX - cam.x;
  const fireY = MAP.fireY - cam.y;
  const light = world.glowRadius();
  if (light > 0) {
    const glow = g.createRadialGradient(fireX, fireY, 20, fireX, fireY, light);
    glow.addColorStop(0, 'rgba(255, 170, 60, 0.34)');
    glow.addColorStop(0.55, 'rgba(255, 140, 40, 0.14)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = glow;
    g.fillRect(fireX - light, fireY - light, light * 2, light * 2);
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
}

function drawRainStreaks(g, world, vw, vh, time) {
  if (!world.state.raining) return;
  g.save();
  g.strokeStyle = 'rgba(180, 200, 255, 0.5)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 60; i += 1) {
    const x = ((i * 173 + time * 320) % (vw + 40)) - 20;
    const y = (i * 97 + time * 520) % (vh + 40) - 20;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 6, y + 16);
    g.stroke();
  }
  g.fillStyle = 'rgba(120, 150, 200, 0.16)';
  g.fillRect(0, 0, vw, vh);
  g.restore();
}

function drawHud(g, world, vw, vh) {
  const s = world.state;
  const pad = 14;
  g.save();
  g.fillStyle = 'rgba(8, 12, 8, 0.66)';
  g.fillRect(0, 0, vw, 64);
  g.fillStyle = 'rgba(8, 12, 8, 0.66)';
  g.fillRect(0, vh - 56, vw, 56);
  const night = world.isNight();
  const phase = night ? '🌙 NIGHT' : world.isDusk() ? '🌇 DUSK — get to the fire!' : '☀️ DAY';
  g.fillStyle = '#ffe9a8';
  g.font = 'bold 17px system-ui, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(`🔥 Campfire Survival — Day ${s.day} / ${CLOCK.winDay}`, pad, 20);
  g.fillStyle = '#fff';
  g.font = 'bold 14px system-ui, sans-serif';
  g.fillText(phase, pad, 44);
  if (s.raining) g.fillText('🌧️ raining — the fire shrinks', pad + 190, 44);
  drawMeter(g, 430, 12, 210, 16, s.hp / SURVIVOR.maxHp, '#e5484d', `❤️ HEALTH ${Math.round(s.hp)}`);
  drawMeter(g, 430, 34, 210, 16, s.belly / SURVIVOR.maxBelly, '#f5a623', `🍖 HUNGER ${Math.round(s.belly)}`);
  const fireColor = s.fuel > 40 ? '#ff7b1c' : s.fuel > 15 ? '#ffb13c' : '#ff3b30';
  drawMeter(g, 660, 12, 210, 16, s.fuel / FIRE.maxFuel, fireColor, `🔥 FIRE ${Math.round(s.fuel)}`);
  const dialX = 660;
  const dialY = 46;
  g.strokeStyle = '#ffe9a8';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(dialX + 105, dialY, 14, Math.PI, 0);
  g.stroke();
  const angle = Math.PI + s.clock * Math.PI;
  const dotX = dialX + 105 + Math.cos(angle) * 14;
  const dotY = dialY - Math.sin(angle) * 14;
  g.fillStyle = night ? '#cfd8ff' : '#ffd23c';
  g.beginPath();
  g.arc(dotX, dotY, 5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff';
  g.font = '12px system-ui, sans-serif';
  g.fillText(night ? 'night' : 'day', dialX + 128, dialY);
  const goal = s.pack.shelter
    ? '🏕️ Shelter built — survive to dawn!'
    : `🏕️ Goal: build a shelter (${s.pack.wood}/8 wood, ${s.pack.stone}/4 stone)`;
  g.fillStyle = '#ffe9a8';
  g.font = 'bold 14px system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillText(goal, vw - pad, 20);
  g.fillStyle = '#fff';
  g.font = '12px system-ui, sans-serif';
  g.fillText(s.wolves.length > 0 ? `🐺 ${s.wolves.length} wolf${s.wolves.length > 1 ? 'ves' : ''} nearby!` : 'WASD move · E gather · F feed fire · SPACE fight', vw - pad, 44);
  const pack = s.pack;
  const slots = [
    ['🪵', 'Wood', pack.wood],
    ['🫐', 'Berries', pack.berries],
    ['🪨', 'Stone', pack.stone],
    ['🍖', 'Meat', pack.meat],
    ['🍗', 'Cooked', pack.cooked],
    ['🔦', 'Torch', pack.torch ? '✓ crafted' : '1 · 2 wood'],
    ['🗡️', 'Spear', pack.spear ? '✓ crafted' : '2 · 2 wood+1 stone'],
    ['🏕️', 'Shelter', pack.shelter ? '✓ built' : '3 · 8 wood+4 stone'],
  ];
  let x = pad;
  g.textAlign = 'left';
  for (const [icon, label, count] of slots) {
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.fillRect(x, vh - 46, 148, 36);
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.strokeRect(x, vh - 46, 148, 36);
    g.fillStyle = '#fff';
    g.font = 'bold 15px system-ui, sans-serif';
    g.fillText(`${icon} ${label}`, x + 8, vh - 34);
    g.font = '13px system-ui, sans-serif';
    g.fillStyle = '#ffe9a8';
    g.fillText(typeof count === 'number' ? `× ${count}` : count, x + 8, vh - 17);
    x += 154;
  }
  g.fillStyle = '#fff';
  g.font = '12px system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillText('Q eat · C cook at fire · 1 torch · 2 spear · 3 shelter · P pause', vw - pad, vh - 64);
  g.textAlign = 'left';
  g.fillStyle = '#ffe9a8';
  g.font = '13px system-ui, sans-serif';
  s.notes.forEach((note, index) => {
    g.fillText(note, pad, vh - 66 - (s.notes.length - 1 - index) * 18);
  });
  g.restore();
}

function drawScreenOverlay(g, world, view, vw, vh) {
  const s = world.state;
  g.save();
  g.textAlign = 'center';
  if (view === VIEW_TITLE) {
    g.fillStyle = 'rgba(6, 10, 6, 0.62)';
    g.fillRect(0, 0, vw, vh);
    g.fillStyle = '#ffb13c';
    g.font = 'bold 54px system-ui, sans-serif';
    g.fillText('🔥 CAMPFIRE SURVIVAL', vw / 2, vh / 2 - 120);
    g.fillStyle = '#fff';
    g.font = '20px system-ui, sans-serif';
    g.fillText('One clearing. One fire. Five nights. Keep it burning — or the dark keeps you.', vw / 2, vh / 2 - 74);
    g.font = '16px system-ui, sans-serif';
    g.fillStyle = '#ffe9a8';
    g.fillText('Gather wood, berries and stone by day · Cook meat and craft a spear and shelter', vw / 2, vh / 2 - 34);
    g.fillText('Wolves hunt at night and fear a strong fire · Build the shelter and live to dawn to win', vw / 2, vh / 2 - 8);
    g.fillStyle = '#fff';
    g.font = 'bold 18px system-ui, sans-serif';
    g.fillText('WASD / arrows — move      E — gather      F — feed the fire      SPACE — fight', vw / 2, vh / 2 + 40);
    g.fillText('Q — eat      C — cook      1 torch · 2 spear · 3 shelter      Click — gather / fight', vw / 2, vh / 2 + 68);
    g.fillStyle = '#ffd23c';
    g.font = 'bold 22px system-ui, sans-serif';
    g.fillText('▶  Press ENTER or click to start', vw / 2, vh / 2 + 118);
  } else if (view === VIEW_OVER) {
    g.fillStyle = 'rgba(20, 4, 4, 0.72)';
    g.fillRect(0, 0, vw, vh);
    g.fillStyle = '#ff5a4d';
    g.font = 'bold 48px system-ui, sans-serif';
    g.fillText('THE FIRE WENT OUT', vw / 2, vh / 2 - 60);
    g.fillStyle = '#fff';
    g.font = '19px system-ui, sans-serif';
    g.fillText(s.cause, vw / 2, vh / 2 - 14);
    g.fillText(`You survived ${s.day - 1} night${s.day - 1 === 1 ? '' : 's'} · gathered ${s.tally.gathered} resources · beat ${s.tally.wolvesBeaten} wolves`, vw / 2, vh / 2 + 22);
    g.fillStyle = '#ffd23c';
    g.font = 'bold 20px system-ui, sans-serif';
    g.fillText('Press R to try again', vw / 2, vh / 2 + 66);
  } else if (view === VIEW_WIN) {
    g.fillStyle = 'rgba(6, 18, 8, 0.66)';
    g.fillRect(0, 0, vw, vh);
    g.fillStyle = '#ffd23c';
    g.font = 'bold 48px system-ui, sans-serif';
    g.fillText('🏕️ RESCUED AT DAWN!', vw / 2, vh / 2 - 60);
    g.fillStyle = '#fff';
    g.font = '19px system-ui, sans-serif';
    g.fillText(s.cause, vw / 2, vh / 2 - 14);
    g.fillText(`Gathered ${s.tally.gathered} resources · beat ${s.tally.wolvesBeaten} wolves · shared ${s.tally.meals} meals`, vw / 2, vh / 2 + 22);
    g.fillStyle = '#ffd23c';
    g.font = 'bold 20px system-ui, sans-serif';
    g.fillText('Press R to survive again', vw / 2, vh / 2 + 66);
  }
  g.restore();
}

export function drawWorld(g, world, view, time, vw, vh) {
  const s = world.state;
  const cam = {
    x: clampNum(s.hero.x - vw / 2, 0, Math.max(0, MAP.width - vw)),
    y: clampNum(s.hero.y - vh / 2, 0, Math.max(0, MAP.height - vh)),
  };
  drawMeadow(g, world, cam, vw, vh);
  const layers = [];
  for (const pine of s.pines) layers.push({ y: pine.y, draw: () => drawPine(g, pine, cam, time) });
  for (const bush of s.bushes) layers.push({ y: bush.y, draw: () => drawBerryBush(g, bush, cam) });
  for (const stone of s.stones) layers.push({ y: stone.y, draw: () => drawStone(g, stone, cam) });
  for (const bunny of s.bunnies) layers.push({ y: bunny.y, draw: () => drawBunny(g, bunny, cam, time) });
  for (const wolf of s.wolves) layers.push({ y: wolf.y, draw: () => drawWolf(g, wolf, cam) });
  layers.push({ y: MAP.fireY, draw: () => { drawShelter(g, world, cam); drawCampfire(g, world, cam, time); } });
  layers.push({ y: s.hero.y, draw: () => drawSurvivor(g, world, cam, time) });
  layers.sort((a, b) => a.y - b.y);
  for (const layer of layers) layer.draw();
  drawNightOverlay(g, world, cam, vw, vh, time);
  drawRainStreaks(g, world, vw, vh, time);
  drawHud(g, world, vw, vh);
  if (view !== VIEW_PLAY) drawScreenOverlay(g, world, view, vw, vh);
}
