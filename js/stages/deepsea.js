import { goToStage } from '../navigation.js';
import { createBackdrop, drawGlow } from '../canvasGlow.js';
import { createSpellGame } from '../spellGame.js';

/* =========================================================
   STAGE 35 — DEEP SEA SPELL (added 2026-12-06)
   The other of the two spelling games to compare (the first is Sushi
   Spell, stage 34; both run on js/spellGame.js, which explains the
   rules).

   Deep under the sea, fish, jellyfish and turtles swim past, each
   carrying a letter in a bubble. The treasure map at the top says the
   word; tap the sea creatures IN ORDER to spell it. A right letter's
   bubble floats up into the word and its creature zooms off happily; a
   wrong one PUFFS UP like a pufferfish and costs a point. A finished
   word bursts the treasure open: gold coins everywhere.

   Swimmers keep to lanes (each lane one way, one speed), so they never
   swim over each other. Drawn on a canvas: the sea is one cached
   backdrop; per frame the bubbles are one stroke, the weed one stroke,
   and each creature a few fills and its letter.
========================================================= */
// A letter popping in at the start of a turn (it.pop runs down to 0;
// above 1 it is still waiting): 0 -> a little too big -> 1.
function popScale(it){
  const k = Math.min(1, Math.max(0, 1 - (it.pop || 0)));
  if(k <= 0) return 0;
  return 1 + Math.sin(k * Math.PI) * 0.35 - (1 - k) * (1 - k) * 0.9;
}
// Speeds about doubled 2026-12-07 ("make the letters move much quicker";
// were 8, 6.5, 5.5 and 7).
const LANES = [
  { y: 42, dir: 1, speed: 15 },
  { y: 57, dir: -1, speed: 12 },
  { y: 72, dir: 1, speed: 10.5 },
  { y: 86, dir: -1, speed: 13 }
];
const GAP = [30, 44];
const BADGE = 4.6;                   // the letter bubble's radius
const FISH_COLORS = ['#FF8A5B', '#FFD34D', '#5CD6FF', '#FF6FB5', '#7CFF8A', '#B197FC'];
const KINDS = ['fish', 'fish', 'fish', 'jelly', 'turtle'];
const rand = (a, b) => a + Math.random() * (b - a);

/* ---- The world ---- */
function create(W, api){
  const world = { W, items: [], lanes: LANES.map(l => ({ ...l })), bubbles: [], noNeed: 0, coins: 0 };
  world.lanes.forEach((l, li) => {
    let x = l.dir > 0 ? W - rand(4, 20) : rand(4, 20);
    while(l.dir > 0 ? x > -12 : x < W + 12){
      world.items.push(swimmer(world, li, x, api));
      x -= l.dir * rand(GAP[0], GAP[1]);
    }
  });
  for(let k = 0; k < 14; k++) world.bubbles.push({ x: rand(0, W), y: rand(0, 100), r: rand(0.5, 1.4), v: rand(4, 9) });
  return world;
}
function swimmer(world, li, x, api){
  const kind = KINDS[Math.floor(Math.random() * KINDS.length)];
  return {
    lane: li, x, y: world.lanes[li].y, kind, letter: api.pickLetter(world),
    color: kind === 'jelly' ? '#FF9FD8' : kind === 'turtle' ? '#5CCB6A' : FISH_COLORS[Math.floor(Math.random() * FISH_COLORS.length)],
    phase: Math.random() * 6, state: 'swim', puff: 0, cross: 0, fly: null, flee: 0
  };
}
const available = (it, world) => it.state === 'swim' && !!it.letter && it.x > 5 && it.x < world.W - 5;

function step(world, dt, api){
  const W = world.W;
  for(const it of world.items){
    const lane = world.lanes[it.lane];
    it.phase += dt;
    if(it.state === 'swim' || it.state === 'flee'){
      const sp = lane.speed * (it.state === 'flee' ? 4 : 1) * (it.puff > 0 ? 0.2 : 1);
      it.x += lane.dir * sp * dt;
      it.y = lane.y + Math.sin(it.phase * (it.kind === 'jelly' ? 1.6 : 2.4)) * (it.kind === 'jelly' ? 2.4 : 1.2);
      if(it.x > W + 14 || it.x < -14) it.state = 'gone';
    }
    if(it.fly){
      const f = it.fly;
      f.t += dt / 0.6;
      if(f.t >= 1) it.fly = null;
      else {
        const e = 1 - Math.pow(1 - f.t, 2);
        f.x = f.x0 + (f.x1 - f.x0) * e;
        f.y = f.y0 + (f.y1 - f.y0) * e + Math.sin(f.t * Math.PI * 3) * 1.2;
      }
    }
    it.puff = Math.max(0, it.puff - dt);
    it.cross = Math.max(0, it.cross - dt);
  }
  world.items = world.items.filter(it => it.state !== 'gone' || it.fly);
  // A new swimmer when a lane has room.
  world.lanes.forEach((l, li) => {
    const edge = l.dir > 0 ? -12 : W + 12;
    const nearest = world.items.filter(it => it.lane === li && it.state === 'swim').reduce((m, it) => Math.min(m, Math.abs(it.x - edge)), Infinity);
    if(nearest >= (l.nextGap || 30)){
      world.items.push(swimmer(world, li, edge, api));
      l.nextGap = rand(GAP[0], GAP[1]);
    }
  });
  // The letter needed next is always about (see Sushi Spell).
  const need = api.need;
  if(need && !world.items.some(it => it.letter === need && available(it, world))){
    world.noNeed += dt;
    if(world.noNeed > 0.6){
      const incoming = world.items.filter(it => it.state === 'swim')
        .map(it => ({ it, d: world.lanes[it.lane].dir > 0 ? it.x : W - it.x }))
        .filter(o => o.d < 26).sort((a, b) => a.d - b.d)[0];
      if(incoming){ incoming.it.letter = need; world.noNeed = 0; }
    }
  } else world.noNeed = 0;
  for(const b of world.bubbles){
    b.y -= b.v * dt;
    if(b.y < -2){ b.y = 102; b.x = rand(0, W); }
  }
  world.coins = Math.max(0, world.coins - dt);
}

// The letter bubble sits in front of the creature, a little above.
const badgeXY = (it) => ({ x: it.x, y: it.y - (it.kind === 'jelly' ? 1.4 : 0.4) });
function hit(world, x, y){
  let best = null, bd = Infinity;
  for(const it of world.items){
    if(it.state !== 'swim' || !it.letter) continue;
    const b = badgeXY(it);
    const d = Math.hypot(b.x - x, b.y - y);
    if(d < 8 && d < bd){ best = it; bd = d; }
  }
  return best;
}
function take(world, it, api, slot){
  const b = badgeXY(it);
  const s = api.slotPos(slot);
  it.fly = { t: 0, x0: b.x, y0: b.y, x1: s.x, y1: s.y, x: b.x, y: b.y, letter: it.letter };
  it.letter = null;
  it.state = 'flee';
  api.puff(b.x, b.y, ['#FFFFFF', '#BDF2FF', '#7FE8FF'], 10);
}
function miss(world, it){
  it.puff = 0.55;
  it.cross = 0.6;
}
function wordDone(world, api){
  world.coins = 1.2;
  api.puff(world.W / 2, 14, ['#FFD84D', '#FFC21A', '#FFF3B0', '#FFFFFF'], 34, 1.6);
}

/* ---- Drawing ---- */
function circle(ctx, x, y, r, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const drawSea = createBackdrop((ctx, w, h) => {
  const u = h / 100;
  const sea = ctx.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, '#2BA8E0');
  sea.addColorStop(0.35, '#126BB0');
  sea.addColorStop(1, '#062A55');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, w, h);
  // Light rays from the surface.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for(const [a, b, c] of [[0.08, 0.16, 0.02], [0.34, 0.4, 0.22], [0.62, 0.7, 0.5], [0.86, 0.92, 0.76]]){
    ctx.beginPath();
    ctx.moveTo(w * a, 0); ctx.lineTo(w * b, 0); ctx.lineTo(w * (c + 0.1), h); ctx.lineTo(w * c, h);
    ctx.fill();
  }
  // Far-off fish shapes.
  ctx.fillStyle = 'rgba(10,40,90,0.35)';
  for(const [fx, fy, s] of [[0.15, 30, 1], [0.2, 33, 0.7], [0.72, 26, 1.2], [0.78, 30, 0.8], [0.5, 22, 0.6]]){
    const x = w * fx, y = fy * u, r = 2.2 * u * s;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.6, r, 0, 0, Math.PI * 2);
    ctx.moveTo(x - r * 1.4, y);
    ctx.lineTo(x - r * 2.6, y - r);
    ctx.lineTo(x - r * 2.6, y + r);
    ctx.fill();
  }
  // The sea bed: sand, rocks and coral.
  ctx.fillStyle = '#D9B877';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 95 * u);
  for(let x = 0; x <= w; x += 8 * u) ctx.quadraticCurveTo(x + 4 * u, (93 + Math.sin(x) * 1.2) * u, x + 8 * u, 95 * u);
  ctx.lineTo(w, h);
  ctx.fill();
  for(const [fx, s, c] of [[0.05, 1.2, '#FF6F91'], [0.12, 0.8, '#FFB020'], [0.9, 1.3, '#B197FC'], [0.96, 0.9, '#FF6F91']]){
    const x = w * fx, y = 96 * u;
    ctx.strokeStyle = c;
    ctx.lineWidth = 1.6 * u * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x, y - 9 * u * s);
    ctx.moveTo(x, y - 4 * u * s); ctx.lineTo(x - 3.5 * u * s, y - 9 * u * s);
    ctx.moveTo(x, y - 6 * u * s); ctx.lineTo(x + 3 * u * s, y - 11 * u * s);
    ctx.stroke();
  }
  for(const [fx, r] of [[0.3, 2.6], [0.33, 1.6], [0.66, 3], [0.7, 1.8]]){
    ctx.fillStyle = '#7A8794';
    ctx.beginPath();
    ctx.ellipse(w * fx, 96 * u, r * u * 1.4, r * u, 0, Math.PI, 0);
    ctx.fill();
  }
  // The treasure chest under the map.
  drawGlow(ctx, w / 2, 10 * u, 16 * u, '#FFE680', 0.35);
});

function drawWeed(ctx, world, u, t){
  ctx.strokeStyle = '#2E9E5A';
  ctx.lineWidth = 1.3 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for(const fx of [0.2, 0.23, 0.46, 0.58, 0.61, 0.8]){
    const x = world.W * fx * u, base = 96 * u;
    const sway = Math.sin(t * 1.4 + fx * 9) * 2 * u;
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + sway, base - 7 * u, x + sway * 1.6, base - 14 * u);
  }
  ctx.stroke();
}
function drawBubbles(ctx, world, u){
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 0.25 * u;
  ctx.beginPath();
  for(const b of world.bubbles){
    ctx.moveTo((b.x + b.r) * u, b.y * u);
    ctx.arc(b.x * u, b.y * u, b.r * u, 0, Math.PI * 2);
  }
  ctx.stroke();
}

// Every eye on the screen is drawn at the end in two fills (whites, then
// pupils), and each creature's same-colour parts are one path: fewer
// fills keep the game smooth on a weak classroom PC at 4K (2026-12-07).
const eyes = [];
function drawFish(ctx, it, u, dir, puff){
  const x = it.x * u, y = it.y * u, s = 5.2 * u * (1 + puff * 0.45);
  ctx.fillStyle = it.color;
  // The tail and the body, one shape.
  const wag = Math.sin(it.phase * 10) * 0.35 * s;
  ctx.beginPath();
  ctx.moveTo(x - dir * s * 1.1, y);
  ctx.lineTo(x - dir * s * 2, y - s * 0.75 + wag);
  ctx.lineTo(x - dir * s * 2, y + s * 0.75 + wag);
  ctx.closePath();
  ctx.moveTo(x + s * 1.45, y);
  ctx.ellipse(x, y, s * 1.45, s * (0.95 + puff * 0.3), 0, 0, Math.PI * 2);
  ctx.fill();
  if(puff > 0){
    // Spikes, puffed up.
    ctx.strokeStyle = it.color;
    ctx.lineWidth = 0.6 * u;
    ctx.beginPath();
    for(let k = 0; k < 10; k++){
      const a = k / 10 * Math.PI * 2;
      ctx.moveTo(x + Math.cos(a) * s * 1.3, y + Math.sin(a) * s * 0.95);
      ctx.lineTo(x + Math.cos(a) * s * 1.75, y + Math.sin(a) * s * 1.3);
    }
    ctx.stroke();
  }
  eyes.push(x + dir * s * 0.95, y - s * 0.3, s * 0.24, x + dir * s * 1.0, y - s * 0.3, s * 0.12);
}
function drawJelly(ctx, it, u, puff, t){
  const x = it.x * u, y = it.y * u, s = 5 * u * (1 + puff * 0.4);
  ctx.strokeStyle = it.color;
  ctx.lineWidth = 0.7 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for(let k = -2; k <= 2; k++){
    const tx = x + k * s * 0.35;
    ctx.moveTo(tx, y + s * 0.2);
    ctx.quadraticCurveTo(tx + Math.sin(it.phase * 3 + k) * s * 0.3, y + s * 0.9, tx, y + s * 1.5);
  }
  ctx.stroke();
  ctx.fillStyle = it.color;
  ctx.beginPath();
  ctx.ellipse(x, y, s * 1.2, s * 1.05, 0, Math.PI, 0);
  ctx.lineTo(x - s * 1.2, y);
  ctx.fill();
}
function drawTurtle(ctx, it, u, dir, puff){
  const x = it.x * u, y = it.y * u, s = 5.4 * u * (1 + puff * 0.35);
  const flap = Math.sin(it.phase * 4) * 0.3;
  // Four flippers and the head, one shape (they don't overlap each other
  // in a way the nonzero fill would show).
  ctx.fillStyle = '#7ED957';
  ctx.beginPath();
  for(const [fx, fy] of [[0.7, -0.75], [0.7, 0.75], [-0.8, -0.65], [-0.8, 0.65]]){
    const cx = x + dir * fx * s, cy = y + fy * s * (1 + flap * Math.sign(fy)), rot = fy * dir * 0.6;
    ctx.moveTo(cx + Math.cos(rot) * s * 0.5, cy + Math.sin(rot) * s * 0.5);
    ctx.ellipse(cx, cy, s * 0.5, s * 0.24, rot, 0, Math.PI * 2);
  }
  ctx.moveTo(x + dir * s * 1.35 + s * 0.42, y);
  ctx.arc(x + dir * s * 1.35, y, s * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3E9E52';
  ctx.beginPath();
  ctx.ellipse(x, y, s * 1.25, s, 0, 0, Math.PI * 2);
  ctx.fill();
  eyes.push(NaN, 0, 0, x + dir * s * 1.5, y - s * 0.1, s * 0.1);
}
function drawEyes(ctx){
  if(!eyes.length) return;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for(let i = 0; i < eyes.length; i += 6){
    if(Number.isNaN(eyes[i])) continue;
    ctx.moveTo(eyes[i] + eyes[i + 2], eyes[i + 1]);
    ctx.arc(eyes[i], eyes[i + 1], eyes[i + 2], 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = '#1D2430';
  ctx.beginPath();
  for(let i = 0; i < eyes.length; i += 6){
    ctx.moveTo(eyes[i + 3] + eyes[i + 5], eyes[i + 4]);
    ctx.arc(eyes[i + 3], eyes[i + 4], eyes[i + 5], 0, Math.PI * 2);
  }
  ctx.fill();
  eyes.length = 0;
}

function drawBadge(ctx, x, y, letter, u, scale = 1, alpha = 1){
  const r = BADGE * u * scale;
  ctx.globalAlpha = alpha;
  circle(ctx, x, y, r, 'rgba(255,255,255,0.95)');
  ctx.strokeStyle = 'rgba(120,220,255,0.9)';
  ctx.lineWidth = 0.5 * u;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  // Floating and popping letters come here; the rest are stamped from
  // badgeSprite().
  ctx.font = `900 ${Math.round(r * 1.35)}px Nunito, Arial, sans-serif`;
  ctx.fillStyle = '#0B3E73';
  ctx.fillText(letter, x, y + r * 0.06);
  ctx.globalAlpha = 1;
}

// Each letter's bubble (disc, rim and letter) drawn once into a little
// image and stamped: a rim stroke and a letter for every swimmer, every
// frame, cost a weak PC at 4K about a fifth of its frame rate
// (2026-12-07). Rebuilt when the canvas size changes.
const badgeSprites = new Map();
let badgeSpriteR = 0;
function badgeSprite(letter, u){
  const r = BADGE * u;
  if(r !== badgeSpriteR){ badgeSprites.clear(); badgeSpriteR = r; }
  let c = badgeSprites.get(letter);
  if(!c){
    const pad = Math.ceil(0.5 * u) + 1, size = Math.ceil(r * 2 + pad * 2);
    c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    drawBadge(g, size / 2, size / 2, letter, u);
    c.half = size / 2;
    badgeSprites.set(letter, c);
  }
  return c;
}

function draw(ctx, canvas, world, u, t){
  drawSea(ctx, canvas);
  drawWeed(ctx, world, u, t);
  drawBubbles(ctx, world, u);
  ctx.font = `900 ${Math.round(BADGE * u * 1.35)}px Nunito, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for(const it of world.items){
    if(it.state === 'gone') continue;
    const dir = world.lanes[it.lane].dir;
    const puff = it.puff > 0 ? Math.sin((it.puff / 0.55) * Math.PI) : 0;
    if(it.kind === 'jelly') drawJelly(ctx, it, u, puff, t);
    else if(it.kind === 'turtle') drawTurtle(ctx, it, u, dir, puff);
    else drawFish(ctx, it, u, dir, puff);
    if(it.cross > 0){
      const b = badgeXY(it);
      const r = BADGE * 1.1 * u;
      ctx.strokeStyle = `rgba(232,71,95,${Math.min(1, it.cross / 0.3)})`;
      ctx.lineWidth = 1.2 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x * u - r, b.y * u - r); ctx.lineTo(b.x * u + r, b.y * u + r);
      ctx.moveTo(b.x * u + r, b.y * u - r); ctx.lineTo(b.x * u - r, b.y * u + r);
      ctx.stroke();
    }
  }
  drawEyes(ctx);
  // The letter bubbles, stamped from their little images.
  for(const it of world.items){
    if(!it.letter || it.state === 'gone' || it.pop > 0) continue;
    const b = badgeXY(it), img = badgeSprite(it.letter, u);
    ctx.drawImage(img, Math.round(b.x * u - img.half), Math.round(b.y * u - img.half));
  }
  for(const it of world.items){
    if(!(it.pop > 0) || !it.letter || it.state === 'gone') continue;
    const sc = popScale(it);
    if(sc > 0.05){ const b = badgeXY(it); drawBadge(ctx, b.x * u, b.y * u, it.letter, u, sc); }
  }
  ctx.font = `900 ${Math.round(BADGE * u * 1.35)}px Nunito, Arial, sans-serif`;
  // Letters floating up into the word.
  for(const it of world.items){
    if(!it.fly) continue;
    const k = it.fly.t;
    drawBadge(ctx, it.fly.x * u, it.fly.y * u, it.fly.letter, u, 1 + Math.sin(k * Math.PI) * 0.3 - k * 0.4, 1 - Math.max(0, k - 0.75) / 0.25);
  }
  if(world.coins > 0){
    ctx.globalAlpha = Math.min(1, world.coins * 2);
    drawGlow(ctx, world.W / 2 * u, 14 * u, 30 * u, '#FFE680', 0.6);
    ctx.globalAlpha = 1;
  }
}

/* ---- The game ---- */
const game = createSpellGame({
  prefix: 'deep',
  title: 'Deep Sea Spell',
  orderLabel: 'Treasure word',
  doneText: 'TREASURE!',
  intro: {
    steps: [
      'Answer a question. Right? You get 10 seconds of BONUS time!',
      'The treasure map shows a word. Fish, jellyfish and turtles swim past, each carrying a LETTER.',
      'Tap the sea creatures in the right order to spell the word and open the treasure!'
    ],
    scoring: [
      { swatch: '<span class="spell-legend bubble">A</span>', label: 'The right letter', points: '+1' },
      { swatch: '<span class="spell-legend ticket">CAT</span>', label: 'A whole word', points: '+3' },
      { swatch: '<span class="spell-legend ticket gold">★</span>', label: 'No mistakes: PERFECT', points: '+2 more', tone: 'bonus' },
      { swatch: '<span class="spell-legend bubble bad">X</span>', label: 'A wrong letter: the fish puffs up!', points: '−1', tone: 'bad' }
    ],
    tip: 'The teacher picks the words between turns: SEE them (easy), REMEMBER them (they hide after 3 seconds) or CLUES.'
  },
  scene: { create, step, draw, hit, available, take, miss, wordDone }
});

export function renderDeepTeamInputs(count){ game.renderTeamInputs(count); }
export function ensureDeepLayout(){ game.ensureLayout(); }
export function cancelDeepRound(){ game.cancelRound(); }
// Test hooks (nothing in the app calls these).
export function debugDeepInternals(){ return game.debug(); }
export function debugDeepTap(letter){ return game.debugTap(letter); }
export function debugDeepSkip(ms){ game.debugSkip(ms); }
export function debugDeepFree(word){ return game.debugFree(word); }
export function debugDeepFreeCheck(){ game.debugFreeCheck(); }

document.getElementById('deepBackBtn').addEventListener('click', () => goToStage(30));
// A "Next" button's handler lives in the file for the stage it goes TO.
document.getElementById('sushiNextStageBtn').addEventListener('click', () => goToStage(31));
