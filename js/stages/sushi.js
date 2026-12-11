import { goToStage } from '../navigation.js';
import { createBackdrop } from '../canvasGlow.js';
import { createSpellGame } from '../spellGame.js';

/* =========================================================
   STAGE 34 — SUSHI SPELL (added 2026-12-06)
   One of two spelling games to compare (the other is Deep Sea Spell,
   stage 35; both run on js/spellGame.js, which explains the rules).

   A sushi restaurant: two conveyor belts carry plates of sushi past,
   each plate with a big letter on it. The order ticket at the top says
   the word; tap the plates IN ORDER to spell it. A right plate lifts
   off the belt and flies into the ticket; a wrong one wobbles and costs
   a point. Chef Jack (the jellyfish, in a chef's hat) cheers each order.

   Drawn on a canvas: the restaurant is one cached backdrop; per frame
   the belts' slats are one stroke, and each plate is a few fills and
   its letter.
========================================================= */
// A letter popping in at the start of a turn (it.pop runs down to 0;
// above 1 it is still waiting): 0 -> a little too big -> 1.
function popScale(it){
  const k = Math.min(1, Math.max(0, 1 - (it.pop || 0)));
  if(k <= 0) return 0;
  return 1 + Math.sin(k * Math.PI) * 0.35 - (1 - k) * (1 - k) * 0.9;
}
const R = 7.2;                       // a plate's radius (world units, the canvas is 100 tall)
// Speeds about doubled 2026-12-07 ("make the letters move much quicker"; were 10 and 8.5).
const BELTS = [{ y: 52, dir: 1, speed: 18 }, { y: 82, dir: -1, speed: 15.5 }];
const GAP = [17, 24];
const RIMS = ['#E8475F', '#3D7BFF', '#2EC27E', '#FFB020', '#B24CFF', '#FF6FB5'];
const SUSHI = ['salmon', 'tuna', 'egg', 'maki', 'onigiri', 'cucumber'];
const rand = (a, b) => a + Math.random() * (b - a);

/* ---- The world ---- */
function create(W, api){
  const world = { W, items: [], belts: BELTS.map(b => ({ ...b, offset: 0 })), chef: { mood: '', moodT: 0 }, noNeed: 0 };
  // The belts start full.
  world.belts.forEach((b, bi) => {
    let x = b.dir > 0 ? W - rand(2, 10) : rand(2, 10);
    while(b.dir > 0 ? x > -R : x < W + R){
      world.items.push(plate(world, bi, x, api));
      x -= b.dir * rand(GAP[0], GAP[1]);
    }
  });
  return world;
}
function plate(world, bi, x, api){
  return {
    belt: bi, x, y: world.belts[bi].y, letter: api.pickLetter(world),
    rim: RIMS[Math.floor(Math.random() * RIMS.length)], kind: SUSHI[Math.floor(Math.random() * SUSHI.length)],
    state: 'ride', wobble: 0, cross: 0, fly: null
  };
}
const available = (it, world) => it.state === 'ride' && it.x > R * 0.6 && it.x < world.W - R * 0.6;

function step(world, dt, api){
  const W = world.W;
  for(const b of world.belts) b.offset = (b.offset + b.speed * dt) % 6;
  for(const it of world.items){
    if(it.state === 'ride'){
      const b = world.belts[it.belt];
      it.x += b.dir * b.speed * dt;
      if(it.x > W + R + 4 || it.x < -R - 4) it.state = 'gone';
    } else if(it.state === 'fly'){
      const f = it.fly;
      f.t += dt / 0.5;
      if(f.t >= 1) it.state = 'gone';
      else {
        const e = 1 - Math.pow(1 - f.t, 2);
        it.x = f.x0 + (f.x1 - f.x0) * e;
        it.y = f.y0 + (f.y1 - f.y0) * e - Math.sin(f.t * Math.PI) * 10;
      }
    }
    it.wobble = Math.max(0, it.wobble - dt);
    it.cross = Math.max(0, it.cross - dt);
  }
  world.items = world.items.filter(it => it.state !== 'gone');
  // A new plate comes out of the kitchen when there's room.
  world.belts.forEach((b, bi) => {
    const on = world.items.filter(it => it.belt === bi && it.state === 'ride');
    const edge = b.dir > 0 ? -R - 2 : W + R + 2;
    const nearest = on.reduce((m, it) => Math.min(m, Math.abs(it.x - edge)), Infinity);
    if(nearest >= (b.nextGap || 20)){
      world.items.push(plate(world, bi, edge, api));
      b.nextGap = rand(GAP[0], GAP[1]);
    }
  });
  // The plate needed next is always about: if it isn't, the next plate
  // still coming in from the kitchen gets that letter.
  const need = api.need;
  if(need && !world.items.some(it => it.letter === need && available(it, world))){
    world.noNeed += dt;
    if(world.noNeed > 0.6){
      const incoming = world.items.filter(it => it.state === 'ride')
        .map(it => ({ it, d: world.belts[it.belt].dir > 0 ? it.x : W - it.x }))
        .filter(o => o.d < 30).sort((a, b) => a.d - b.d)[0];
      if(incoming){ incoming.it.letter = need; world.noNeed = 0; }
    }
  } else world.noNeed = 0;
  if(world.chef.moodT > 0) world.chef.moodT -= dt;
}

function hit(world, x, y){
  let best = null, bd = Infinity;
  for(const it of world.items){
    if(it.state !== 'ride') continue;
    const d = Math.hypot(it.x - x, it.y - y);
    if(d < R * 1.15 && d < bd){ best = it; bd = d; }
  }
  return best;
}
function take(world, it, api, slot){
  const s = api.slotPos(slot);
  it.state = 'fly';
  it.fly = { t: 0, x0: it.x, y0: it.y, x1: s.x, y1: s.y };
  api.puff(it.x, it.y, ['#FFFFFF', '#FFD84D', it.rim], 10);
  world.chef.mood = 'happy'; world.chef.moodT = 0.6;
}
function miss(world, it){
  it.wobble = 0.45;
  it.cross = 0.6;
  world.chef.mood = 'oops'; world.chef.moodT = 0.8;
}
function wordDone(world, api){
  world.chef.mood = 'cheer'; world.chef.moodT = 1.1;
  api.puff(world.W - 16, 22, ['#FFD84D', '#FF6FB5', '#7FE8FF', '#7CFF8A'], 26, 1.4);
}

/* ---- Drawing ---- */
function rr(ctx, x, y, w, h, r, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
function circle(ctx, x, y, r, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const drawRestaurant = createBackdrop((ctx, w, h) => {
  const u = h / 100;
  // The wall: warm paper and wood.
  const wall = ctx.createLinearGradient(0, 0, 0, h);
  wall.addColorStop(0, '#FFE9C7');
  wall.addColorStop(0.55, '#F7D3A0');
  wall.addColorStop(1, '#E9B77A');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, h);
  // Paper screen squares on the wall.
  ctx.strokeStyle = 'rgba(160,100,50,0.18)';
  ctx.lineWidth = 0.5 * u;
  ctx.beginPath();
  for(let x = 0; x < w; x += 12 * u){ ctx.moveTo(x, 0); ctx.lineTo(x, 38 * u); }
  for(let y = 0; y <= 38 * u; y += 9.5 * u){ ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();
  rr(ctx, 0, 38 * u, w, 2 * u, 0, '#B9773A');
  // Lanterns.
  for(const fx of [0.2, 0.5, 0.8]){
    const x = w * fx;
    ctx.strokeStyle = '#5A3A1A'; ctx.lineWidth = 0.4 * u;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 4 * u); ctx.stroke();
    rr(ctx, x - 4 * u, 4 * u, 8 * u, 9 * u, 3.5 * u, '#E8475F');
    rr(ctx, x - 2.5 * u, 3.2 * u, 5 * u, 1.4 * u, 0.6 * u, '#3A2A1A');
    rr(ctx, x - 2.5 * u, 12.6 * u, 5 * u, 1.4 * u, 0.6 * u, '#3A2A1A');
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.moveTo(x - 4 * u, 7.5 * u); ctx.lineTo(x + 4 * u, 7.5 * u); ctx.moveTo(x - 4 * u, 10 * u); ctx.lineTo(x + 4 * u, 10 * u); ctx.stroke();
  }
  // The kitchen curtain on the left.
  for(let k = 0; k < 3; k++) rr(ctx, k * 5 * u, 0, 4.6 * u, 30 * u, [0, 0, 1.5 * u, 1.5 * u], k % 2 ? '#1E4FA0' : '#2A62C0');
  circle(ctx, 7 * u, 14 * u, 3 * u, 'rgba(255,255,255,0.85)');
  // The belts: a steel frame and the belt.
  for(const b of BELTS){
    const y = b.y * u;
    rr(ctx, -2 * u, y - 10.5 * u, w + 4 * u, 21 * u, 4 * u, '#8E99A8');
    rr(ctx, -2 * u, y - 9 * u, w + 4 * u, 18 * u, 3 * u, '#5E6878');
    rr(ctx, -2 * u, y - 8.2 * u, w + 4 * u, 16.4 * u, 2.5 * u, '#3C4452');
    rr(ctx, -2 * u, y + 9.6 * u, w + 4 * u, 1.4 * u, 0.7 * u, 'rgba(0,0,0,0.18)');
  }
  // The counter at the front.
  const wood = ctx.createLinearGradient(0, 93 * u, 0, h);
  wood.addColorStop(0, '#9A5A2A');
  wood.addColorStop(1, '#6E3B17');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 93 * u, w, 7 * u);
  rr(ctx, 0, 92.4 * u, w, 1.2 * u, 0, '#C07A3E');
});

function drawSlats(ctx, world, u){
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 0.6 * u;
  ctx.beginPath();
  for(const b of world.belts){
    const off = b.dir > 0 ? b.offset : 6 - b.offset;
    for(let x = -6 + off; x < world.W + 6; x += 6){
      ctx.moveTo(x * u, (b.y - 8) * u);
      ctx.lineTo(x * u, (b.y + 8) * u);
    }
  }
  ctx.stroke();
}

function drawSushi(ctx, kind, x, y, s){
  switch(kind){
    case 'salmon': case 'tuna': case 'egg': {
      rr(ctx, x - 0.55 * s, y - 0.12 * s, 1.1 * s, 0.42 * s, 0.2 * s, '#FFFFFF');
      const top = kind === 'salmon' ? '#FF8C5A' : kind === 'tuna' ? '#E8475F' : '#FFD34D';
      rr(ctx, x - 0.62 * s, y - 0.34 * s, 1.24 * s, 0.34 * s, 0.17 * s, top);
      if(kind === 'egg') rr(ctx, x - 0.12 * s, y - 0.36 * s, 0.24 * s, 0.7 * s, 0.05 * s, '#1F2A24');
      break;
    }
    case 'maki': case 'cucumber':
      circle(ctx, x, y, 0.36 * s, '#1F2A24');
      circle(ctx, x, y, 0.27 * s, '#FFFFFF');
      circle(ctx, x, y, 0.12 * s, kind === 'maki' ? '#FF8C5A' : '#5CCB6A');
      break;
    case 'onigiri':
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(x, y - 0.42 * s);
      ctx.quadraticCurveTo(x + 0.55 * s, y + 0.3 * s, x + 0.4 * s, y + 0.3 * s);
      ctx.lineTo(x - 0.4 * s, y + 0.3 * s);
      ctx.quadraticCurveTo(x - 0.55 * s, y + 0.3 * s, x, y - 0.42 * s);
      ctx.fill();
      rr(ctx, x - 0.2 * s, y + 0.02 * s, 0.4 * s, 0.28 * s, 0.04 * s, '#1F2A24');
      break;
  }
}

function drawPlate(ctx, it, u, t){
  let x = it.x * u, y = it.y * u;
  let s = R * u;
  if(it.wobble > 0) x += Math.sin(it.wobble * 40) * 1.2 * u * (it.wobble / 0.45);
  if(it.state === 'fly'){
    const k = it.fly.t;
    s *= 1 + Math.sin(k * Math.PI) * 0.25 - k * 0.45;
    ctx.globalAlpha = 1 - Math.max(0, k - 0.7) / 0.3;
  } else circle(ctx, x + 0.6 * u, y + 1.2 * u, s, 'rgba(0,0,0,0.25)');
  circle(ctx, x, y, s, it.rim);
  circle(ctx, x, y, s * 0.84, '#FFFFFF');
  drawSushi(ctx, it.kind, x, y - s * 0.46, s * 0.62);
  // Only flying plates come here (the rest: drawPlates).
  ctx.font = `900 ${Math.round(s * 0.98)}px Nunito, Arial, sans-serif`;
  ctx.fillStyle = '#2D2A32';
  ctx.fillText(it.letter, x, y + s * 0.3);
  if(it.cross > 0){
    ctx.strokeStyle = `rgba(232,71,95,${Math.min(1, it.cross / 0.3)})`;
    ctx.lineWidth = 1.4 * u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.6, y - s * 0.6); ctx.lineTo(x + s * 0.6, y + s * 0.6);
    ctx.moveTo(x + s * 0.6, y - s * 0.6); ctx.lineTo(x - s * 0.6, y + s * 0.6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Chef Jack: the jellyfish in a chef's hat, top right.
function drawChef(ctx, world, u, t){
  const c = world.chef;
  const mood = c.moodT > 0 ? c.mood : '';
  const bob = mood === 'cheer' ? Math.abs(Math.sin(t * 12)) * -3 : mood === 'happy' ? Math.abs(Math.sin(t * 10)) * -1.5 : Math.sin(t * 2) * 0.6;
  const shake = mood === 'oops' ? Math.sin(t * 40) * 0.6 : 0;
  const x = (world.W - 15 + shake) * u, y = (24 + bob) * u, r = 7 * u;
  // Tentacles.
  ctx.strokeStyle = '#9C86D8';
  ctx.lineWidth = 1.2 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for(let k = -2; k <= 2; k++){
    const tx = x + k * 2.3 * u;
    ctx.moveTo(tx, y + 1 * u);
    ctx.quadraticCurveTo(tx + Math.sin(t * 3 + k) * 1.5 * u, y + 6 * u, tx + Math.sin(t * 3 + k + 1) * 1 * u, y + 9 * u);
  }
  ctx.stroke();
  // Bell.
  ctx.fillStyle = '#B7A4E6';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.85, 0, Math.PI, 0);
  ctx.quadraticCurveTo(x + r, y + r * 0.25, x, y + r * 0.25);
  ctx.quadraticCurveTo(x - r, y + r * 0.25, x - r, y);
  ctx.fill();
  // The hat.
  rr(ctx, x - 4.2 * u, y - 7.6 * u, 8.4 * u, 2.6 * u, 0.6 * u, '#FFFFFF');
  for(const [dx, dy, rad] of [[-2.6, -9.8, 2.6], [0, -11, 3.1], [2.6, -9.8, 2.6]]) circle(ctx, x + dx * u, y + dy * u, rad * u, '#FFFFFF');
  // Face.
  if(mood === 'oops'){
    ctx.strokeStyle = '#2D2A32'; ctx.lineWidth = 0.6 * u;
    ctx.beginPath();
    for(const ex of [-2.2, 2.2]){ ctx.moveTo(x + (ex - 0.8) * u, y - 2.8 * u); ctx.lineTo(x + (ex + 0.8) * u, y - 1.2 * u); ctx.moveTo(x + (ex + 0.8) * u, y - 2.8 * u); ctx.lineTo(x + (ex - 0.8) * u, y - 1.2 * u); }
    ctx.stroke();
    circle(ctx, x, y + 0.6 * u, 1 * u, '#2D2A32');
  } else {
    circle(ctx, x - 2.2 * u, y - 2 * u, 0.9 * u, '#2D2A32');
    circle(ctx, x + 2.2 * u, y - 2 * u, 0.9 * u, '#2D2A32');
    ctx.strokeStyle = '#2D2A32'; ctx.lineWidth = 0.6 * u;
    ctx.beginPath();
    ctx.arc(x, y - 0.4 * u, mood ? 2 * u : 1.4 * u, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    circle(ctx, x - 4 * u, y - 0.4 * u, 0.9 * u, 'rgba(255,120,160,0.55)');
    circle(ctx, x + 4 * u, y - 0.4 * u, 0.9 * u, 'rgba(255,120,160,0.55)');
  }
  if(mood){
    const say = mood === 'oops' ? 'Oops!' : mood === 'cheer' ? 'Order up!' : 'Yum!';
    ctx.font = `900 ${Math.round(3.6 * u)}px Nunito, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(say).width + 3 * u;
    rr(ctx, x - tw / 2, y + 10.5 * u, tw, 5.2 * u, 2.6 * u, '#FFFFFF');
    ctx.fillStyle = mood === 'oops' ? '#C0392B' : '#168A4A';
    ctx.fillText(say, x, y + 13.2 * u);
  }
}

// The plates on the belts, batched: one fill for all the shadows, one
// per rim colour, one for all the white middles, then each plate's
// sushi and letter (fewer fills are what keep a weak PC smooth).
function drawPlates(ctx, list, u){
  const s = R * u;
  const px = (it) => it.x * u + (it.wobble > 0 ? Math.sin(it.wobble * 40) * 1.2 * u * (it.wobble / 0.45) : 0);
  const disc = (color, r, dx, dy, only) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for(const it of list){
      if(only && it.rim !== only) continue;
      const x = px(it) + dx, y = it.y * u + dy;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();
  };
  disc('rgba(0,0,0,0.25)', s, 0.6 * u, 1.2 * u);
  for(const c of RIMS) disc(c, s, 0, 0, c);
  disc('#FFFFFF', s * 0.84, 0, 0);
  for(const it of list) drawSushi(ctx, it.kind, px(it), it.y * u - s * 0.46, s * 0.62);
  ctx.font = `900 ${Math.round(s * 0.98)}px Nunito, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2D2A32';
  for(const it of list) if(!(it.pop > 0)) ctx.fillText(it.letter, px(it), it.y * u + s * 0.3);
  for(const it of list){
    if(!(it.pop > 0)) continue;
    const sc = popScale(it);
    if(sc < 0.05) continue;
    ctx.font = `900 ${Math.round(s * 0.98 * sc)}px Nunito, Arial, sans-serif`;
    ctx.fillText(it.letter, px(it), it.y * u + s * 0.3);
  }
  for(const it of list){
    if(it.cross <= 0) continue;
    const x = px(it), y = it.y * u;
    ctx.strokeStyle = `rgba(232,71,95,${Math.min(1, it.cross / 0.3)})`;
    ctx.lineWidth = 1.4 * u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.6, y - s * 0.6); ctx.lineTo(x + s * 0.6, y + s * 0.6);
    ctx.moveTo(x + s * 0.6, y - s * 0.6); ctx.lineTo(x - s * 0.6, y + s * 0.6);
    ctx.stroke();
  }
}

function draw(ctx, canvas, world, u, t){
  drawRestaurant(ctx, canvas);
  drawSlats(ctx, world, u);
  drawPlates(ctx, world.items.filter(it => it.state === 'ride'), u);
  drawChef(ctx, world, u, t);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for(const it of world.items) if(it.state === 'fly') drawPlate(ctx, it, u, t);
}

/* ---- The game ---- */
const game = createSpellGame({
  prefix: 'sushi',
  title: 'Sushi Spell',
  orderLabel: 'Order',
  doneText: 'ORDER UP!',
  intro: {
    steps: [
      'Answer a question. Right? You get 10 seconds of BONUS time!',
      'The order ticket shows a word. Plates of sushi go past on the belts, each with a LETTER.',
      'Tap the plates in the right order to spell the word. Then the next order comes!'
    ],
    scoring: [
      { swatch: '<span class="spell-legend plate">A</span>', label: 'The right letter', points: '+1' },
      { swatch: '<span class="spell-legend ticket">CAT</span>', label: 'A whole word', points: '+3' },
      { swatch: '<span class="spell-legend ticket gold">★</span>', label: 'No mistakes: PERFECT', points: '+2 more', tone: 'bonus' },
      { swatch: '<span class="spell-legend plate bad">X</span>', label: 'A wrong letter', points: '−1', tone: 'bad' }
    ],
    tip: 'The teacher picks the words between turns: SEE them (easy), REMEMBER them (they hide after 3 seconds) or CLUES.'
  },
  scene: { create, step, draw, hit, available, take, miss, wordDone }
});

export function renderSushiTeamInputs(count){ game.renderTeamInputs(count); }
export function ensureSushiLayout(){ game.ensureLayout(); }
export function cancelSushiRound(){ game.cancelRound(); }
// Test hooks (nothing in the app calls these).
export function debugSushiInternals(){ return game.debug(); }
export function debugSushiTap(letter){ return game.debugTap(letter); }
export function debugSushiSkip(ms){ game.debugSkip(ms); }
export function debugSushiFree(word){ return game.debugFree(word); }
export function debugSushiFreeCheck(){ game.debugFreeCheck(); }

document.getElementById('sushiBackBtn').addEventListener('click', () => goToStage(29));
// A "Next" button's handler lives in the file for the stage it goes TO.
document.getElementById('shakeNextStageBtn').addEventListener('click', () => goToStage(30));
