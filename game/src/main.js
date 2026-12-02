// main.js — Emberwisp: boot, the game loop, states, collisions, HUD, screens.
//
// You are the lantern-keeper. Rogue ember wisps dive from the dark to snuff
// the Great Lantern; keep it lit. One rule learned in ten seconds: shoot the
// wisps, graze their bolts to feed your multiplier, never let them touch you.
import { Player } from './player.js';
import { WaveDirector } from './waves.js';
import { Shots, Capsule, overlaps } from './shots.js';
import { Sparks, Starfield } from './sparks.js';
import { SoundFX } from './sound.js';

const W = 960;
const H = 720;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const sfx = new SoundFX();
const stars = new Starfield(W, H);
const sparks = new Sparks();
const player = new Player(W, H);
const shots = new Shots();
const director = new WaveDirector(W, H);

let wisps = [];
let capsules = [];
let state = 'title'; // title | playing | paused | gameover
let autopilot = false;
let score = 0;
let best = 0;
let streak = 0;
let mult = 1;
let shake = 0;
let betweenT = 0;
let trailT = 0;
let tGlobal = 0;

const WAVE_LINES = [
  'They come for the flame.',
  'Hold the light.',
  'The dark is hungry tonight.',
  'Keep the wicks trimmed.',
  'No wisp gets past you.',
  'The Mother is coming.',
];

const input = {
  left: false, right: false, up: false, down: false, fire: false,
  mouse: { x: W / 2, y: H - 96, active: false, down: false },
};

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'fire',
};

window.addEventListener('keydown', (e) => {
  sfx.unlock();
  const k = KEYMAP[e.code];
  if (k) {
    input[k] = true;
    input.mouse.active = false;
    e.preventDefault();
  }
  if (e.code === 'Enter') {
    if (state === 'title' || state === 'gameover') startGame();
    else if (state === 'paused') state = 'playing';
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state === 'playing') state = 'paused';
    else if (state === 'paused') state = 'playing';
  }
  if (e.code === 'KeyM') sfx.toggleMute();
  if (e.code === 'KeyT' && state === 'playing') autopilot = !autopilot;
});

window.addEventListener('keyup', (e) => {
  const k = KEYMAP[e.code];
  if (k) input[k] = false;
});

function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * W,
    y: ((e.clientY - r.top) / r.height) * H,
  };
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPoint(e);
  input.mouse.x = p.x;
  input.mouse.y = p.y;
  input.mouse.active = true;
});
canvas.addEventListener('mousedown', (e) => {
  sfx.unlock();
  input.mouse.down = true;
  const p = canvasPoint(e);
  input.mouse.x = p.x;
  input.mouse.y = p.y;
  input.mouse.active = true;
  if (state === 'title' || state === 'gameover') startGame();
});
window.addEventListener('mouseup', () => { input.mouse.down = false; });
canvas.addEventListener('touchstart', (e) => { sfx.unlock(); e.preventDefault(); }, { passive: false });

function startGame() {
  score = 0;
  streak = 0;
  mult = 1;
  wisps = [];
  capsules = [];
  shots.player.length = 0;
  shots.clearFoe();
  player.reset();
  autopilot = false;
  betweenT = 0;
  director.begin(1);
  state = 'playing';
  sfx.waveStart();
}

function addScore(base, x, y, show = true) {
  const gained = Math.round(base * mult);
  score += gained;
  if (show) sparks.addText(x, y, `+${gained}`, mult > 1 ? '#ffe066' : '#ffd98a');
  return gained;
}

function refreshMult() {
  mult = Math.min(5, 1 + 0.25 * Math.floor(streak / 6));
}

function dropRoll(x, y) {
  const roll = Math.random();
  if (roll < 0.055) capsules.push(new Capsule(x, y, 'spread'));
  else if (roll < 0.10) capsules.push(new Capsule(x, y, 'rapid'));
  else if (roll < 0.112 && player.lives < 5) capsules.push(new Capsule(x, y, 'oil'));
}

function killWisp(w) {
  streak += 1;
  refreshMult();
  addScore(w.score, w.x, w.y - 6);
  const big = w.kind === 'mother';
  sparks.burst(w.x, w.y, w.color, big ? 46 : 15, big ? 260 : 195, big ? 0.9 : 0.55, big ? 4 : 3);
  sparks.burst(w.x, w.y, '#fff3d6', big ? 18 : 5, 130, 0.4, 2.2);
  if (big) { sfx.boom(true); shake = Math.max(shake, 0.4); }
  else sfx.pop();
  dropRoll(w.x, w.y);
}

function playerHit() {
  if (state === 'title') { // the attract demo never dies
    player.invuln = 2;
    sparks.burst(player.x, player.y, '#ffb347', 16, 200, 0.5, 3);
    return;
  }
  player.lives -= 1;
  streak = 0;
  mult = 1;
  shake = Math.max(shake, 0.38);
  sparks.burst(player.x, player.y, '#ffb347', 34, 250, 0.8, 3.6);
  sparks.burst(player.x, player.y, '#ff5d7a', 16, 170, 0.6, 3);
  sfx.hurt();
  sfx.boom(false);
  shots.clearFoe();
  if (player.lives <= 0) {
    player.dead = true;
    best = Math.max(best, score);
    state = 'gameover';
    sfx.gameOver();
  } else {
    player.dead = true;
    player.respawnT = 0.95;
  }
}

const foeHooks = {
  fire(wisp, count) {
    if (count === 1) {
      const dx = player.x - wisp.x;
      const dy = player.y - wisp.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = 190;
      shots.fireFoe(wisp.x, wisp.y + wisp.r * 0.7, (dx / d) * sp, (dy / d) * sp);
    } else {
      for (const a of [-0.34, 0, 0.34]) {
        const sp = 178;
        shots.fireFoe(wisp.x, wisp.y + wisp.r * 0.8, Math.sin(a) * sp, Math.cos(a) * sp);
      }
    }
    sfx.foeShoot();
  },
};

function runAutopilot() {
  let tx = W / 2;
  let nearest = null;
  let bd = Infinity;
  for (const w of wisps) {
    const d = (w.x - player.x) ** 2 + (w.y - player.y) ** 2;
    if (d < bd) { bd = d; nearest = w; }
  }
  if (nearest) tx = nearest.x;
  for (const b of shots.foe) {
    if (b.y < player.y && player.y - b.y < 115 && Math.abs(b.x - player.x) < 30) {
      tx = player.x + (b.x < player.x ? 95 : -95);
      break;
    }
  }
  input.mouse.x = Math.max(26, Math.min(W - 26, tx));
  input.mouse.y = H - 108 + Math.sin(tGlobal * 0.7) * 13;
  input.mouse.active = true;
}

function updateWorld(dt) {
  const demo = state === 'title';
  if (demo) player.invuln = Math.max(player.invuln, 1); // the attract demo never dies
  if (demo || autopilot) runAutopilot();

  director.update(dt, (w) => wisps.push(w));

  if (player.dead && state === 'playing') {
    player.respawnT -= dt;
    if (player.respawnT <= 0 && player.lives > 0) player.respawn();
  } else {
    player.update(dt, input);
    const firing = input.fire || input.mouse.down || demo || autopilot;
    if (firing && player.fireTimer <= 0 && state !== 'gameover') {
      shots.firePlayer(player.x, player.y - 4, player.spreadT > 0);
      player.fireTimer = player.fireInterval;
      sfx.shoot(tGlobal);
    }
    trailT -= dt;
    if (trailT <= 0 && !player.dead) {
      trailT = 0.032;
      sparks.trail(player.x, player.y + 13, '#ffa64d');
    }
  }

  for (const w of wisps) w.update(dt, player, foeHooks);
  shots.update(dt, W, H);
  for (const c of capsules) c.update(dt);
  capsules = capsules.filter((c) => !c.dead);
  sparks.update(dt);
  stars.update(dt);

  // player bullets vs wisps
  for (let i = shots.player.length - 1; i >= 0; i--) {
    const b = shots.player[i];
    for (const w of wisps) {
      if (w.dead) continue;
      if (overlaps(b.x, b.y, b.r + 2, w.x, w.y, w.r * 0.88)) {
        shots.player.splice(i, 1);
        sparks.burst(b.x, b.y - 4, w.color, 4, 120, 0.3, 2.2);
        if (w.hit(1)) killWisp(w);
        break;
      }
    }
  }

  if (!player.dead && player.invuln <= 0) {
    // foe bolts vs the keeper: a hit, or a graze that feeds the streak
    for (let i = shots.foe.length - 1; i >= 0; i--) {
      const b = shots.foe[i];
      if (overlaps(b.x, b.y, b.r, player.x, player.y, player.hitR)) {
        shots.foe.splice(i, 1);
        playerHit();
        break;
      }
      if (!b.grazed) {
        const d = Math.hypot(b.x - player.x, b.y - player.y);
        if (d < 36 && d > player.hitR + b.r) {
          b.grazed = true;
          streak += 1;
          refreshMult();
          addScore(10, player.x, player.y - 24);
          sfx.graze();
        }
      }
    }
    // wisps that reach the keeper take him with them
    if (!player.dead && player.invuln <= 0) {
      for (const w of wisps) {
        if (!w.dead && overlaps(w.x, w.y, w.r * 0.8, player.x, player.y, player.hitR)) {
          w.dead = true;
          sparks.burst(w.x, w.y, w.color, 18, 210, 0.6, 3);
          playerHit();
          break;
        }
      }
    }
  }

  // capsules vs the keeper
  for (const c of capsules) {
    if (!player.dead && overlaps(c.x, c.y, c.r + 5, player.x, player.y, player.r + 4)) {
      c.dead = true;
      if (c.kind === 'spread') player.spreadT = 12;
      if (c.kind === 'rapid') player.rapidT = 12;
      if (c.kind === 'oil') player.lives = Math.min(5, player.lives + 1);
      sparks.addText(player.x, player.y - 30, c.label, '#b8ffd0');
      sparks.burst(player.x, player.y, '#b8ffd0', 10, 130, 0.4, 2.4);
      sfx.power();
    }
  }
  capsules = capsules.filter((c) => !c.dead);
  wisps = wisps.filter((w) => !w.dead);

  // wave spent?
  if (state === 'playing' && director.doneSpawning && wisps.length === 0) {
    if (betweenT <= 0) {
      const bonus = 50 * director.wave;
      score += bonus;
      sparks.addText(W / 2, H / 2 - 60, `WAVE ${director.wave} CLEAR  +${bonus}`, '#ffe066');
      betweenT = 1.5;
    }
  }
  if (betweenT > 0) {
    betweenT -= dt;
    if (betweenT <= 0 && state === 'playing') {
      director.begin(director.wave + 1);
      sfx.waveStart();
    }
  }
  if (demo && director.doneSpawning && wisps.length === 0) {
    director.begin(director.wave >= 3 ? 1 : director.wave + 1);
  }

  shake = Math.max(0, shake - dt * 1.4);
}

function pad(n) {
  return String(Math.floor(n)).padStart(6, '0');
}

function fmtMult() {
  return mult % 1 === 0 ? `x${mult}` : `x${mult.toFixed(2)}`;
}

function drawLanternIcon(x, y, lit) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, 11);
  g.addColorStop(0, lit ? 'rgba(255, 200, 100, 0.9)' : 'rgba(120, 110, 160, 0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit ? '#ffe9b0' : '#5a5480';
  ctx.beginPath();
  ctx.arc(x, y, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = lit ? '#c9a24d' : '#4a4470';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(x, y, 5.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawHUD() {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${pad(score)}`, 18, 33);
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8d84b8';
  ctx.fillText(`BEST ${pad(best)}`, 18, 54);
  if (mult > 1) {
    ctx.fillStyle = '#ffe066';
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`MULT ${fmtMult()}`, 18, 76);
  }
  ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#cfc7f5';
  ctx.textAlign = 'center';
  ctx.fillText(`WAVE ${Math.max(1, director.wave)}`, W / 2, 33);
  for (let i = 0; i < player.lives; i++) drawLanternIcon(W - 28 - i * 25, 27, true);
  if (sfx.muted) {
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#8d84b8';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED', W - 18, 54);
  }
  if (player.spreadT > 0 || player.rapidT > 0) {
    ctx.textAlign = 'left';
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#b8ffd0';
    const bits = [];
    if (player.spreadT > 0) bits.push(`SPREAD ${Math.ceil(player.spreadT)}s`);
    if (player.rapidT > 0) bits.push(`RAPID ${Math.ceil(player.rapidT)}s`);
    ctx.fillText(bits.join('   '), 18, H - 16);
  }
  if (autopilot && state === 'playing') {
    ctx.textAlign = 'right';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#8d84b8';
    ctx.fillText('AUTOPILOT (T)', W - 18, H - 16);
  }
  ctx.restore();
}

function drawBanner() {
  if (director.phase !== 'banner' || state === 'title') return;
  const a = Math.min(1, director.bannerT / 0.5);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.shadowColor = 'rgba(255, 166, 66, 0.8)';
  ctx.shadowBlur = 22;
  ctx.fillText(director.wave % 5 === 0 ? `WAVE ${director.wave}` : `WAVE ${director.wave}`, W / 2, H / 2 - 30);
  ctx.shadowBlur = 0;
  ctx.font = '600 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#cfc7f5';
  const line = director.wave % 5 === 0 ? 'The Spark-Mother stirs in the dark.' : WAVE_LINES[(director.wave - 1) % WAVE_LINES.length];
  ctx.fillText(line, W / 2, H / 2 + 4);
  ctx.restore();
}

function panel(alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(7, 6, 18, ${alpha})`;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawTitle() {
  panel(0.45);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 74px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.shadowColor = 'rgba(255, 166, 66, 0.85)';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBERWISP', W / 2, 218);
  ctx.shadowBlur = 0;
  ctx.font = '600 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('a lantern-keeper arcade', W / 2, 252);
  ctx.font = '400 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#cfc7f5';
  ctx.fillText('Rogue ember wisps are diving to snuff the Great Lantern.', W / 2, 308);
  ctx.fillText('Shoot them down. Graze their bolts to feed your multiplier.', W / 2, 334);
  ctx.fillText('Catch falling capsules: spread shot, rapid fire, lantern oil.', W / 2, 360);
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8d84b8';
  ctx.fillText('STEER  arrows · WASD · mouse        FIRE  Space · hold mouse', W / 2, 420);
  ctx.fillText('P pause · M mute · T autopilot', W / 2, 446);
  if (Math.floor(tGlobal * 1.6) % 2 === 0) {
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffe066';
    ctx.fillText('PRESS ENTER — BEGIN', W / 2, 516);
  }
  ctx.restore();
}

function drawGameOver() {
  panel(0.62);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ff8d6e';
  ctx.shadowColor = 'rgba(255, 90, 60, 0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText('THE LIGHT FADES', W / 2, 268);
  ctx.shadowBlur = 0;
  ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`FINAL SCORE ${pad(score)}`, W / 2, 336);
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#cfc7f5';
  ctx.fillText(`BEST ${pad(best)}    ·    WAVE REACHED ${director.wave}`, W / 2, 372);
  if (Math.floor(tGlobal * 1.6) % 2 === 0) {
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffe066';
    ctx.fillText('PRESS ENTER — RELIGHT THE LANTERN', W / 2, 448);
  }
  ctx.restore();
}

function draw() {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a0918');
  bg.addColorStop(0.7, '#0d0a20');
  bg.addColorStop(1, '#120c24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // the Great Lantern's glow, low on the horizon you defend
  const horizon = ctx.createRadialGradient(W / 2, H + 60, 10, W / 2, H + 60, 340);
  horizon.addColorStop(0, 'rgba(255, 166, 66, 0.20)');
  horizon.addColorStop(1, 'rgba(255, 166, 66, 0)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, H - 340, W, 340);

  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 22, (Math.random() - 0.5) * shake * 22);
  stars.draw(ctx, tGlobal);
  for (const c of capsules) c.draw(ctx, tGlobal);
  for (const w of wisps) w.draw(ctx, tGlobal);
  shots.draw(ctx, tGlobal);
  if (!player.dead) player.draw(ctx, tGlobal);
  sparks.draw(ctx);
  ctx.restore();

  drawHUD();
  drawBanner();
  if (state === 'title') drawTitle();
  if (state === 'gameover') drawGameOver();
  if (state === 'paused') {
    panel(0.5);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('PAUSED', W / 2, H / 2);
    ctx.restore();
  }
}

// boot the attract demo behind the title screen
director.begin(1);
player.invuln = 999;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  tGlobal += dt;
  if (state !== 'paused') updateWorld(dt);
  else stars.update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// a small handle so the maker can play-test and stage screenshots
window.EMBERWISP = {
  get state() { return state; },
  get score() { return score; },
  get wave() { return director.wave; },
  get lives() { return player.lives; },
  start: startGame,
  toggleAutopilot() { autopilot = !autopilot; return autopilot; },
  skipToWave(n) {
    wisps = [];
    shots.player.length = 0;
    shots.clearFoe();
    director.begin(n);
    if (state === 'title') state = 'playing';
  },
};
