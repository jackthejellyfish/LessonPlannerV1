import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { beep, sfxRisingChime } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { ZOMBIE_QUESTIONS, bankOf } from '../content/stage17-zombies.js';
import { createCanvasResizer } from '../canvasGame.js';
import { drawGlow, createBackdrop } from '../canvasGlow.js';
import { stepParticles, frameFactor } from '../canvasEffects.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { createTimerHud, setTimerFill } from '../hud.js';
import { particleCount, noteFrame } from '../quality.js';
import { startGameMusic } from '../music.js';

/* =========================================================
   STAGE 32 — BUSY BEES (added 2026-12-06)
   "Make another experimental game for multiple players: thinking of a
   garden / flower / plants / bees / leaves theme."

   A garden scrolls past and 1 to 4 bees fly through it side by side,
   a player each. ONE button per player, and it is HELD, not tapped:
   hold your key (or hold your part of the board) and your bee flies
   up; let go and it floats gently down. That's the whole control, so
   it's easy to pick up (Seal Sumo had just been "super hard").
     Pollen                  +1
     A flower (fly into it)  +2  (they grow up out of the flowerbed)
     Golden pollen           +3
     A grumpy wasp           dizzy for a moment (no points lost)
   Bees bump into each other with a squashy BZZT (they share the sky).
   Nobody can crash: the top and the flowerbed are soft and bouncy.
   The last 8 seconds are the HONEY RUSH: more pollen, all of it double.
   With one player, a computer bee (Buzzy) flies too, to race against.

   The turn: as Frog Feast and Seal Sumo. The teacher picks how many
   players (between turns), each player answers a question (the review
   mix), "Get ready!", Go, 30 seconds; the team scores everything its
   bees collect.

   Keys, as the other 1-4 player games: 1 player Space (or A, or Up);
   2 players A and L; 3 players A, G and L; 4 players A, F, J and L.

   Performance: the sky, hills and fence are one cached backdrop. Per
   frame: up to 5 bees, a dozen flowerbed tufts, ~10 things in the air
   and a few leaves, all plain shapes. One loop per round, a still frame
   between turns.
========================================================= */
const BEE_ROUND_MS = 30000;
const RUSH_MS = 8000;
const BEE_MAX_PLAYERS = 4;
const KEYSETS = {
  1: [[' ', 'a', 'arrowup']],
  2: [['a'], ['l']],
  3: [['a'], ['g'], ['l']],
  4: [['a'], ['f'], ['j'], ['l']]
};
const keyLabel = (k) => k === ' ' ? 'SPACE' : k.toUpperCase();
// Each player's bee wears a hat in its own colour.
const HATS = ['#FF5A5F', '#3D7BFF', '#2EC27E', '#B24CFF'];
const BEE_NAMES = ['Buzz', 'Bumble', 'Honey', 'Fuzzy'];
const BOT_HAT = '#9AA3B5';

// The world is 100 tall (and as wide as the canvas's shape makes it).
const SKY_TOP = 7;
const GROUND_Y = 84;         // the top of the flowerbed
const BEE_R = 5;
const THRUST = 200;          // up, while held (units a second, a second)
const GRAVITY = 80;          // down, when let go
const MAX_UP = 46, MAX_DOWN = 34;
const SCROLL = 24;           // how fast the garden goes by
const RUSH_SCROLL = 30;
const DIZZY_S = 1.2;
const POLLEN_R = 2.5;

const rand = (a, b) => a + Math.random() * (b - a);

/* =========================================================
   SETUP / TEAMS
========================================================= */
let beeRowColors = [];

renderGameIntro('beeSetup', {
  prefix: 'bee',
  title: 'Busy Bees',
  steps: [
    'The teacher picks 1 to 4 players: a bee each. Each player answers a question.',
    'HOLD your key (or hold your part of the board) to fly up. Let go to float down.',
    'Catch the pollen and fly into the flowers! Watch out for the grumpy wasps: they make you dizzy.'
  ],
  scoring: [
    { swatch: '<span class="bee-legend-swatch pollen"></span>', label: 'Pollen', points: '+1' },
    { swatch: '<span class="bee-legend-swatch flower"></span>', label: 'A flower', points: '+2' },
    { swatch: '<span class="bee-legend-swatch gold"></span>', label: 'Golden pollen', points: '+3', tone: 'bonus' },
    { swatch: '<span class="bee-legend-swatch wasp"></span>', label: 'A grumpy wasp', points: 'Dizzy!', tone: 'bad' }
  ],
  tip: 'You can’t crash: the sky and the flowers are bouncy. The last 8 seconds are the HONEY RUSH: everything counts double!'
});

export function renderBeeTeamInputs(count){
  renderTeamSetupRows('beeTeamInputs', 'beeAddTeamBtn', count, beeRowColors, renderBeeTeamInputs);
}
renderBeeTeamInputs(2);
wireAddTeamButton('beeTeamInputs', 'beeAddTeamBtn', renderBeeTeamInputs);

document.getElementById('beeStartBtn').addEventListener('click', () => {
  state.beeTeams = readTeamsFromSetup('bee', beeRowColors);
  state.beeCurrentTeam = 0;
  state.beeTurnsPlayed = 0;
  state.beeQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds('bee', state.beeTeams.length));
  state.beeQuestionsAsked = 0;
  showBeeReady(false);
  syncPlayerPicker();
  showGameScreen('bee');
  renderBeeScoreboard();
  renderBeeTurnBanner();
  resizeBeeCanvas();
  renderBeeIdle();
});

function renderBeeScoreboard(){
  renderTeamScoreboard('beeTeamList', state.beeTeams, state.beeCurrentTeam);
}
function renderBeeTurnBanner(){
  renderTurnBanner('bee', state.beeTeams[state.beeCurrentTeam], state.beeTurnsPlayed + 1);
}

/* ---- The teacher's player picker (between turns) ---- */
function players(){ return Math.max(1, Math.min(BEE_MAX_PLAYERS, state.beePlayers || 1)); }
function syncPlayerPicker(){
  document.querySelectorAll('#beePlayers [data-players]').forEach(btn => {
    const on = Number(btn.dataset.players) === players();
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
document.getElementById('beePlayers').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-players]');
  if(!btn || state.beeRoundActive) return;
  state.beePlayers = Number(btn.dataset.players);
  syncPlayerPicker();
  renderBeeIdle();
});

/* =========================================================
   QUESTIONS + TURN FLOW
========================================================= */
function nextBeeQuestion(){
  if(state.beeQuestionsAsked >= state.beeQuestionOrder.length){
    state.beeQuestionOrder = state.beeQuestionOrder.concat(pickQuestions(ZOMBIE_QUESTIONS));
  }
  const n = state.beeQuestionsAsked++;
  return { q: state.beeQuestionOrder[n], n };
}
function showBeeReady(on){
  document.getElementById('beeReady').classList.toggle('hidden', !on);
  document.getElementById('beePlayArea').classList.toggle('ready', on);
  if(on){
    const n = players();
    document.getElementById('beeReadySub').textContent = n > 1
      ? `${n} bees. Hold your key to fly: ${KEYSETS[n].map((k, i) => `P${i + 1} ${keyLabel(k[0])}`).join(', ')}`
      : 'Hold Space (or hold the board) to fly up. Let go to float down.';
    document.getElementById('beeGoBtn').focus({ preventScroll: true });
  }
}
document.getElementById('beeBeginTurnBtn').addEventListener('click', async () => {
  document.getElementById('beeBeginTurnBtn').disabled = true;
  const count = players();
  for(let i = 0; i < count; i++){
    const { q, n } = nextBeeQuestion();
    await askTeamQuestion(q, bankOf(q), n, { label: count > 1 ? `Player ${i + 1} of ${count}` : '' });
  }
  showBeeReady(true);
});
document.getElementById('beeGoBtn').addEventListener('click', () => {
  if(state.beeRoundActive) return;
  showBeeReady(false);
  startBeeRound();
});

/* =========================================================
   CANVAS
========================================================= */
const beeCanvasResizer = createCanvasResizer('beeCanvas', 'beePlayArea', () => {
  if(!state.beeRoundActive) renderBeeIdle();
}, { contextAttributes: { alpha: false } });
function resizeBeeCanvas(){ beeCanvasResizer.resize(); }
export function ensureBeeLayout(){
  if(state.beeTeams.length > 0){ resizeBeeCanvas(); renderBeeIdle(); }
}

/* =========================================================
   THE BEES
========================================================= */
// Side by side a little apart, at different heights to start.
function makeBees(n, worldW){
  const bot = n === 1;
  const total = n + (bot ? 1 : 0);
  const x0 = Math.max(22, worldW * 0.18);
  return Array.from({ length: total }, (_, i) => {
    const isBot = i >= n;
    return {
      i, bot: isBot,
      name: isBot ? 'Buzzy' : BEE_NAMES[i],
      hat: isBot ? BOT_HAT : HATS[i],
      keys: isBot ? [] : KEYSETS[n][i],
      x: x0 + i * 7, y: 30 + i * 12 + (isBot ? 8 : 0), vy: 0,
      hold: false, dizzy: 0, squash: 0, score: 0, flap: Math.random() * 6,
      botAim: 50, botThink: 0
    };
  });
}

/* =========================================================
   THE ROUND
========================================================= */
let round = null;
let particles = [];

function startBeeRound(){
  cancelBeeRound();
  resizeBeeCanvas();
  const canvas = beeCanvasResizer.getCanvas();
  const worldW = canvas.width / Math.max(1, canvas.height) * 100;
  const n = players();
  round = newRound(n, worldW);
  particles = [];
  state.beeRoundActive = true;
  state.beeScore = 0;
  held.clear();
  document.getElementById('beeScoreDisplay').textContent = '0';
  document.getElementById('beePlayArea').classList.remove('idle');
  const hint = document.getElementById('beeHint');
  hint.textContent = n > 1
    ? round.bees.filter(b => !b.bot).map(b => `P${b.i + 1}: hold ${keyLabel(b.keys[0])}`).join('  ·  ') + '  ·  or hold your part of the board'
    : 'Hold Space (or hold the board) to fly up · let go to float down';
  hint.classList.remove('hidden');
  startGameMusic('bee');
  sfxRisingChime([659, 784, 988, 1319]);

  const total = BEE_ROUND_MS / 1000;
  document.getElementById('beeTimeDisplay').textContent = String(total);
  setTimerFill(document.getElementById('beeTimerFill'), 1);
  const updateTimerHud = createTimerHud(document.getElementById('beeTimeDisplay'), document.getElementById('beeTimerFill'), total);
  let last = performance.now();

  function tick(now){
    const dt = Math.min(50, now - last);
    last = now;
    noteFrame();
    stepBeeRound(round, dt);
    stepParticles(particles, frameFactor(dt), { gravity: 0.03, dragX: 0.97, dragY: 0.97 });
    renderBeeCanvas();
    updateTimerHud(Math.max(0, (BEE_ROUND_MS - round.elapsed) / 1000));
    if(round.elapsed >= BEE_ROUND_MS){ finishBeeRound(); return; }
    state.beeRoundRAF = requestAnimationFrame(tick);
  }
  state.beeRoundRAF = requestAnimationFrame(tick);
}

function newRound(n, worldW){
  return {
    n, worldW, bees: makeBees(n, worldW),
    items: [], leaves: [], floats: [],
    elapsed: 0, t: 0, score: 0, scrollX: 0,
    pollenIn: 0.3, flowerIn: 1.6, waspIn: 4, leafIn: 0.5,
    rush: false, rushBanner: 0, goMs: 900
  };
}

function stepBeeRound(r, dt){
  const s = dt / 1000;
  r.elapsed += dt;
  r.t += s;
  if(r.goMs > 0) r.goMs -= dt;
  if(r.rushBanner > 0) r.rushBanner -= dt;
  if(!r.rush && r.elapsed >= BEE_ROUND_MS - RUSH_MS){
    r.rush = true;
    r.rushBanner = 1600;
    sfxRisingChime([784, 988, 1175, 1568]);
  }
  const speed = r.rush ? RUSH_SCROLL : SCROLL;
  r.scrollX += speed * s;

  spawn(r, s);

  // Things in the air drift left with the garden.
  for(const it of r.items){
    it.x -= (it.kind === 'wasp' ? speed * 1.5 : speed) * s;
    it.age += s;
    if(it.kind === 'wasp') it.y = it.y0 + Math.sin(it.age * 4) * 7;
    if(it.kind === 'pollen') it.y = it.y0 + Math.sin(it.age * 3 + it.x * 0.1) * 1.5;
    if(it.kind === 'flower') it.grow = Math.min(1, it.grow + s * 1.6);
  }
  r.items = r.items.filter(it => it.x > -10 && !it.gone);

  // Leaves blowing through (decoration).
  r.leafIn -= s;
  if(r.leafIn <= 0 && r.leaves.length < 7){
    r.leafIn = rand(0.6, 1.4);
    r.leaves.push({ x: r.worldW + 4, y: rand(10, 70), vx: -rand(18, 34), vy: rand(-3, 6), rot: rand(0, 6), spin: rand(-3, 3), c: ['#7BC950', '#A8D85A', '#E9A23B', '#5BAE4A'][Math.floor(Math.random() * 4)] });
  }
  for(const l of r.leaves){
    l.x += l.vx * s; l.y += (l.vy + Math.sin(r.t * 2 + l.rot) * 6) * s; l.rot += l.spin * s;
  }
  r.leaves = r.leaves.filter(l => l.x > -6);

  for(const b of r.bees){
    b.flap += s * (b.hold ? 40 : 24);
    b.squash = Math.max(0, b.squash - s * 3);
    if(b.dizzy > 0) b.dizzy = Math.max(0, b.dizzy - s);
    if(b.bot) thinkBot(r, b, s);
    const up = b.hold && b.dizzy <= 0;
    b.vy += (up ? -THRUST : GRAVITY * (b.dizzy > 0 ? 0.5 : 1)) * s;
    b.vy = Math.max(-MAX_UP, Math.min(MAX_DOWN, b.vy));
    b.y += b.vy * s;
    // Soft edges: the sky and the flowerbed both bounce.
    if(b.y < SKY_TOP + BEE_R){
      b.y = SKY_TOP + BEE_R;
      if(b.vy < -10) b.squash = 0.6;
      b.vy = Math.abs(b.vy) * 0.3;
    }
    if(b.y > GROUND_Y - BEE_R){
      b.y = GROUND_Y - BEE_R;
      if(b.vy > 14){
        b.squash = 0.8;
        if(!b.bot) beep(260, 0.06, 'sine', 0.05);
      }
      b.vy = -Math.abs(b.vy) * 0.45;
    }
    if(b.dizzy > 0) continue;
    // Collecting.
    for(const it of r.items){
      if(it.gone) continue;
      const hx = it.x, hy = it.kind === 'flower' ? flowerHeadY(it) : it.y;
      const reach = it.kind === 'flower' ? BEE_R + 3.4 : it.kind === 'wasp' ? BEE_R + 2.4 : BEE_R + POLLEN_R;
      if(Math.abs(hx - b.x) > reach || Math.abs(hy - b.y) > reach) continue;
      if(Math.hypot(hx - b.x, hy - b.y) > reach) continue;
      collect(r, b, it, hx, hy);
    }
  }

  // Bees bump: overlapping bees push apart (up and down) and bounce.
  for(let i = 0; i < r.bees.length; i++){
    for(let j = i + 1; j < r.bees.length; j++){
      const a = r.bees[i], c = r.bees[j];
      const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy), min = BEE_R * 1.8;
      if(d >= min) continue;
      const ny = d === 0 ? 1 : dy / d;
      const push = (min - d) / 2;
      a.y -= ny * push; c.y += ny * push;
      const rel = (c.vy - a.vy) * ny;
      if(rel < 0){
        a.vy += rel * ny * 0.9; c.vy -= rel * ny * 0.9;
        a.squash = c.squash = 0.7;
        if(-rel > 18 && (!a.bot || !c.bot)){
          floatText(r, (a.x + c.x) / 2 + 6, (a.y + c.y) / 2, 'BZZT!', '#FFFFFF', 3.6);
          beep(180, 0.07, 'sawtooth', 0.04);
          puff((a.x + c.x) / 2, (a.y + c.y) / 2, ['#FFFFFF', '#FFE36B'], 5);
        }
      }
    }
  }
}

function flowerHeadY(it){ return GROUND_Y - it.h * it.grow; }

function spawn(r, s){
  const rushK = r.rush ? 0.45 : 1;
  r.pollenIn -= s;
  if(r.pollenIn <= 0){
    r.pollenIn = rand(0.45, 0.85) * rushK;
    const gold = Math.random() < (r.rush ? 0.3 : 0.12);
    // Golden pollen likes the very top and the very bottom.
    const y = gold ? (Math.random() < 0.5 ? rand(SKY_TOP + 5, 22) : rand(62, GROUND_Y - 6)) : rand(SKY_TOP + 6, GROUND_Y - 8);
    r.items.push({ kind: 'pollen', gold, x: r.worldW + 4, y0: y, y, age: 0 });
  }
  r.flowerIn -= s;
  if(r.flowerIn <= 0){
    r.flowerIn = rand(1.8, 3) * (r.rush ? 0.7 : 1);
    r.items.push({ kind: 'flower', x: r.worldW + 6, h: rand(16, 52), grow: 0, age: 0, c: ['#FF6FB5', '#FF9142', '#B07CFF', '#FF5A5F', '#4DA3FF'][Math.floor(Math.random() * 5)] });
  }
  r.waspIn -= s;
  if(r.waspIn <= 0 && !r.rush){
    r.waspIn = rand(3.2, 5.2);
    const y = rand(18, 70);
    r.items.push({ kind: 'wasp', x: r.worldW + 6, y0: y, y, age: 0 });
  }
}

function collect(r, b, it, x, y){
  if(it.kind === 'wasp'){
    b.dizzy = DIZZY_S;
    b.vy = 10;
    b.squash = 1;
    it.gone = true;
    floatText(r, b.x + 4, b.y - 6, 'OUCH! DIZZY!', '#FFB4B4', 3.8);
    puff(x, y, ['#FFB020', '#2B2B35', '#FFFFFF'], 8);
    beep(150, 0.15, 'sawtooth', 0.05);
    beep(110, 0.18, 'sawtooth', 0.04, 0.08);
    return;
  }
  if(it.kind === 'flower'){
    if(it.visited) return;
    it.visited = true;
  } else {
    it.gone = true;
  }
  const base = it.kind === 'flower' ? 2 : it.gold ? 3 : 1;
  const pts = base * (r.rush ? 2 : 1);
  if(b.bot) b.score += pts;
  else addScore(r, b, pts);
  floatText(r, x, y - 5, b.bot ? `Buzzy +${pts}` : `+${pts}`, it.gold ? '#FFD84D' : it.kind === 'flower' ? '#FFC4EC' : '#FFFFFF', it.gold || it.kind === 'flower' ? 5 : 4.2);
  puff(x, y, it.gold ? ['#FFD84D', '#FFF3B0'] : it.kind === 'flower' ? [it.c, '#FFFFFF'] : ['#FFE36B', '#FFFFFF'], it.gold ? 12 : 7);
  if(b.bot) return;
  if(it.gold) sfxRisingChime([784, 988, 1175, 1568]);
  else if(it.kind === 'flower') sfxRisingChime([659, 880, 1047]);
  else { beep(880 + Math.random() * 120, 0.06, 'triangle', 0.07); beep(1320, 0.06, 'triangle', 0.04, 0.04); }
}

// Buzzy (one player only): heads for the next pollen or flower coming
// its way, a bit late, and keeps clear of wasps.
function thinkBot(r, b, s){
  b.botThink -= s;
  if(b.botThink <= 0){
    b.botThink = rand(0.25, 0.5);
    let best = null, bd = Infinity;
    for(const it of r.items){
      if(it.gone || it.visited || it.kind === 'wasp' || it.x < b.x - 2) continue;
      const d = it.x - b.x;
      if(d < bd){ bd = d; best = it; }
    }
    b.botAim = best ? (best.kind === 'flower' ? flowerHeadY(best) : best.y) + rand(-4, 4) : 45;
    const wasp = r.items.find(it => it.kind === 'wasp' && it.x > b.x && it.x - b.x < 22 && Math.abs(it.y - b.y) < 10);
    if(wasp) b.botAim = wasp.y > b.y ? b.y - 14 : b.y + 14;
  }
  b.hold = b.y > b.botAim + 1.5 || (b.vy > 20 && b.y > b.botAim - 4);
}

function addScore(r, b, pts){
  b.score += pts;
  r.score += pts;
  state.beeScore = r.score;
  document.getElementById('beeScoreDisplay').textContent = String(r.score);
}

function floatText(r, x, y, text, color, size){
  if(r.floats.length > 12) r.floats.shift();
  r.floats.push({ x, y, text, color, size, life: 900, max: 900 });
}

function puff(x, y, colors, n){
  const count = particleCount(n);
  for(let i = 0; i < count; i++){
    const a = Math.random() * Math.PI * 2, sp = rand(0.25, 0.9);
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.3, size: rand(0.6, 1.3), alpha: 1, decay: 0.03, color: colors[i % colors.length] });
  }
}

/* ---- Input: hold a key, or hold a part of the board ---- */
const held = new Map();   // pointerId -> player
function setHold(pi, on){
  if(!state.beeRoundActive || !round) return;
  const b = round.bees[pi];
  if(!b || b.bot) return;
  // A press is felt at once: a falling bee stops and lifts straight away
  // (thrust alone took a moment to undo the fall).
  if(on && !b.hold && b.dizzy <= 0){ b.flap += 1; b.vy = Math.min(b.vy, -14); }
  b.hold = on;
}
function playerForKey(key){
  if(!round) return -1;
  return round.bees.findIndex(b => !b.bot && b.keys.includes(key));
}
window.addEventListener('keydown', (e) => {
  if(!state.beeRoundActive || !round) return;
  const pi = playerForKey(e.key.toLowerCase());
  if(pi < 0) return;
  e.preventDefault();
  if(!e.repeat) setHold(pi, true);
});
window.addEventListener('keyup', (e) => {
  if(!round) return;
  const pi = playerForKey(e.key.toLowerCase());
  if(pi < 0) return;
  setHold(pi, false);
});
// Losing the window (a click elsewhere) lets every bee go.
window.addEventListener('blur', () => {
  if(round) round.bees.forEach(b => { if(!b.bot) b.hold = false; });
  held.clear();
});
const beeCanvasEl = beeCanvasResizer.getCanvas();
beeCanvasEl.addEventListener('pointerdown', (e) => {
  if(!state.beeRoundActive || !round) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const pi = Math.max(0, Math.min(round.n - 1, Math.floor((e.clientX - rect.left) / rect.width * round.n)));
  e.preventDefault();
  try{ e.currentTarget.setPointerCapture(e.pointerId); }catch(err){ /* fine */ }
  held.set(e.pointerId, pi);
  setHold(pi, true);
});
function letGo(e){
  if(!held.has(e.pointerId)) return;
  const pi = held.get(e.pointerId);
  held.delete(e.pointerId);
  if(![...held.values()].includes(pi)) setHold(pi, false);
}
beeCanvasEl.addEventListener('pointerup', letGo);
beeCanvasEl.addEventListener('pointercancel', letGo);

/* =========================================================
   DRAWING
========================================================= */
function circle(ctx, x, y, r, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
  ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, color, rot = 0){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  ctx.fill();
}

// The garden behind: sky, sun, clouds, hills, a fence and the soil.
const drawGarden = createBackdrop((ctx, w, h) => {
  const u = h / 100;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#8FD3FF');
  sky.addColorStop(0.7, '#DDF4FF');
  sky.addColorStop(1, '#F3FBE8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  drawGlow(ctx, w * 0.86, 13 * u, 22 * u, '#FFF3B0', 0.8);
  circle(ctx, w * 0.86, 13 * u, 6.5 * u, '#FFE066');
  // Clouds.
  for(const [cx, cy, s] of [[0.14, 14, 1], [0.42, 9, 0.8], [0.64, 18, 1.1]]){
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    for(const [dx, dy, rr] of [[-5, 1, 4], [0, -1.5, 5.5], [5, 1, 4.2], [1, 2, 4.4]]){
      ctx.moveTo(w * cx + (dx + rr) * s * u, (cy + dy) * u);
      ctx.arc(w * cx + dx * s * u, (cy + dy) * u, rr * s * u, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  // Two rows of hills.
  for(const [y0, amp, color] of [[60, 7, '#B9E28C'], [70, 5, '#8FCF5E']]){
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for(let x = 0; x <= w; x += w / 24) ctx.lineTo(x, (y0 + Math.sin(x / w * 7 + y0) * amp) * u);
    ctx.lineTo(w, h);
    ctx.fill();
  }
  // A white garden fence.
  ctx.fillStyle = '#FFFFFF';
  const fy = 72 * u;
  ctx.fillRect(0, fy + 2.5 * u, w, 1.2 * u);
  ctx.fillRect(0, fy + 6.5 * u, w, 1.2 * u);
  for(let x = 0.5 * u; x < w; x += 4.2 * u){
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y * u);
    ctx.lineTo(x, fy);
    ctx.lineTo(x + 1.1 * u, fy - 1.4 * u);
    ctx.lineTo(x + 2.2 * u, fy);
    ctx.lineTo(x + 2.2 * u, GROUND_Y * u);
    ctx.fill();
  }
  // The flowerbed: grass and soil.
  ctx.fillStyle = '#6FBF4A';
  ctx.fillRect(0, GROUND_Y * u, w, 4 * u);
  ctx.fillStyle = '#8A5A3B';
  ctx.fillRect(0, (GROUND_Y + 4) * u, w, h - (GROUND_Y + 4) * u);
  ctx.fillStyle = '#7A4C30';
  for(let x = 0; x < w; x += 6 * u) circle(ctx, x + 2 * u, (GROUND_Y + 8 + (x / u % 3)) * u, 0.8 * u, '#7A4C30');
});

// The flowerbed's own flowers, scrolling with the garden: a few batched
// paths a frame.
const TUFT_COLORS = ['#FF6FB5', '#FFD84D', '#FFFFFF', '#B07CFF'];
function drawFlowerbed(ctx, r, w, u){
  const gap = 9;
  const off = r.scrollX % gap;
  const count = Math.ceil(r.worldW / gap) + 2;
  ctx.strokeStyle = '#3E9A3A';
  ctx.lineWidth = 0.5 * u;
  ctx.beginPath();
  for(let k = 0; k < count; k++){
    const x = (k * gap - off) * u;
    ctx.moveTo(x, (GROUND_Y + 2) * u);
    ctx.lineTo(x, (GROUND_Y - 2.5) * u);
  }
  ctx.stroke();
  TUFT_COLORS.forEach((c, ci) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    for(let k = 0; k < count; k++){
      const idx = k + Math.floor(r.scrollX / gap);
      if(((idx % 4) + 4) % 4 !== ci) continue;
      const x = (k * gap - off) * u, y = (GROUND_Y - 3) * u;
      for(let p = 0; p < 5; p++){
        const a = p * Math.PI * 2 / 5;
        ctx.moveTo(x + Math.cos(a) * 1.3 * u + 0.9 * u, y + Math.sin(a) * 1.3 * u);
        ctx.arc(x + Math.cos(a) * 1.3 * u, y + Math.sin(a) * 1.3 * u, 0.9 * u, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  });
  ctx.fillStyle = '#FFB020';
  ctx.beginPath();
  for(let k = 0; k < count; k++){
    const x = (k * gap - off) * u, y = (GROUND_Y - 3) * u;
    ctx.moveTo(x + 0.7 * u, y);
    ctx.arc(x, y, 0.7 * u, 0, Math.PI * 2);
  }
  ctx.fill();
}

function drawPollen(ctx, it, u, t){
  const x = it.x * u, y = it.y * u, rr = POLLEN_R * u;
  if(it.gold) drawGlow(ctx, x, y, rr * 4, '#FFE36B', 0.7);
  const body = it.gold ? '#FFC21A' : '#FFE14D';
  // A fuzzy ball: a soft outer ring, the ball, three specks.
  circle(ctx, x, y, rr * 1.18, it.gold ? 'rgba(255,200,40,0.45)' : 'rgba(255,230,90,0.45)');
  circle(ctx, x, y, rr, body);
  ctx.fillStyle = it.gold ? '#FFF6C8' : '#FFF3A8';
  ctx.beginPath();
  ctx.arc(x - rr * 0.35, y - rr * 0.35, rr * 0.28, 0, Math.PI * 2);
  ctx.fill();
  if(it.gold){
    const tw = 0.6 + 0.4 * Math.sin(t * 8 + it.x);
    ctx.fillStyle = `rgba(255,255,255,${tw})`;
    ctx.beginPath();
    ctx.moveTo(x + rr * 1.3, y - rr * 1.6);
    ctx.lineTo(x + rr * 1.5, y - rr * 1.1);
    ctx.lineTo(x + rr * 2, y - rr * 0.95);
    ctx.lineTo(x + rr * 1.5, y - rr * 0.8);
    ctx.lineTo(x + rr * 1.3, y - rr * 0.3);
    ctx.lineTo(x + rr * 1.1, y - rr * 0.8);
    ctx.lineTo(x + rr * 0.6, y - rr * 0.95);
    ctx.lineTo(x + rr * 1.1, y - rr * 1.1);
    ctx.fill();
  }
}

function drawFlower(ctx, it, u, t){
  const x = it.x * u, base = (GROUND_Y + 1) * u, hy = flowerHeadY(it) * u;
  const sway = Math.sin(t * 2 + it.x * 0.2) * 1.2 * u * it.grow;
  ctx.strokeStyle = '#3E9A3A';
  ctx.lineWidth = 0.9 * u;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x - 2 * u, (base + hy) / 2, x + sway, hy);
  ctx.stroke();
  // Two leaves on the stem.
  const ly = base - (base - hy) * 0.45;
  ellipse(ctx, x - 2.2 * u, ly, 2.4 * u, 1 * u, '#5BB14A', -0.5);
  ellipse(ctx, x + 2 * u, ly + 3 * u, 2.2 * u, 0.9 * u, '#5BB14A', 0.5);
  const k = 0.35 + 0.65 * it.grow;
  const pr = 2.2 * u * k;
  ctx.fillStyle = it.c;
  ctx.beginPath();
  for(let p = 0; p < 6; p++){
    const a = p * Math.PI / 3 + t * 0.6;
    const px = x + sway + Math.cos(a) * pr * 1.25, py = hy + Math.sin(a) * pr * 1.25;
    ctx.moveTo(px + pr, py);
    ctx.arc(px, py, pr, 0, Math.PI * 2);
  }
  ctx.fill();
  circle(ctx, x + sway, hy, pr * 0.95, it.visited ? '#B36A1E' : '#FFD84D');
  if(!it.visited){
    // A wink of a face: the flowers are happy to see you.
    circle(ctx, x + sway - pr * 0.3, hy - pr * 0.15, pr * 0.12, '#5A3A10');
    circle(ctx, x + sway + pr * 0.3, hy - pr * 0.15, pr * 0.12, '#5A3A10');
  }
}

function drawWasp(ctx, it, u, t){
  const x = it.x * u, y = it.y * u, rr = 3.6 * u;
  const flap = Math.sin(t * 60) > 0 ? 1 : 0.4;
  ellipse(ctx, x + rr * 0.2, y - rr * 0.8, rr * 0.7, rr * 0.45 * flap, 'rgba(255,255,255,0.75)', -0.4);
  ellipse(ctx, x, y, rr * 1.15, rr * 0.7, '#FFB020');
  ctx.fillStyle = '#2B2B35';
  ctx.fillRect(x - rr * 0.25, y - rr * 0.68, rr * 0.28, rr * 1.36);
  ctx.fillRect(x + rr * 0.3, y - rr * 0.6, rr * 0.24, rr * 1.2);
  // The stinger points back (right: it flies left), the face forward.
  ctx.beginPath();
  ctx.moveTo(x + rr * 1.1, y - rr * 0.15);
  ctx.lineTo(x + rr * 1.7, y);
  ctx.lineTo(x + rr * 1.1, y + rr * 0.15);
  ctx.fill();
  circle(ctx, x - rr * 1.05, y - rr * 0.05, rr * 0.55, '#FFB020');
  circle(ctx, x - rr * 1.25, y - rr * 0.15, rr * 0.17, '#FFFFFF');
  circle(ctx, x - rr * 1.27, y - rr * 0.12, rr * 0.09, '#2B2B35');
  // A cross eyebrow.
  ctx.strokeStyle = '#2B2B35';
  ctx.lineWidth = rr * 0.12;
  ctx.beginPath();
  ctx.moveTo(x - rr * 1.5, y - rr * 0.45);
  ctx.lineTo(x - rr * 1.05, y - rr * 0.3);
  ctx.stroke();
}

function drawBee(ctx, b, u, t){
  const x = b.x * u, y = b.y * u, rr = BEE_R * u;
  const sq = b.squash;
  const sx = 1 + 0.25 * sq * Math.cos(sq * 8), sy = 1 - 0.22 * sq * Math.cos(sq * 8);
  const tilt = Math.max(-0.45, Math.min(0.45, b.vy / 90)) + (b.dizzy > 0 ? Math.sin(t * 18) * 0.35 : 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(sx, sy);
  // Wings, flapping (fast when flying up).
  const flap = 0.35 + 0.65 * Math.abs(Math.sin(b.flap));
  ctx.globalAlpha = 0.8;
  ellipse(ctx, -rr * 0.15, -rr * 0.85, rr * 0.55, rr * 0.75 * flap, '#EAF8FF', -0.35);
  ellipse(ctx, rr * 0.35, -rr * 0.8, rr * 0.45, rr * 0.62 * flap, '#FFFFFF', 0.3);
  ctx.globalAlpha = 1;
  // Body and stripes, the stinger behind.
  ctx.fillStyle = '#2B2B35';
  ctx.beginPath();
  ctx.moveTo(-rr * 1.05, -rr * 0.15);
  ctx.lineTo(-rr * 1.5, 0);
  ctx.lineTo(-rr * 1.05, rr * 0.15);
  ctx.fill();
  ellipse(ctx, 0, 0, rr * 1.1, rr * 0.82, b.bot ? '#F2D46B' : '#FFD23F');
  ellipse(ctx, -rr * 0.42, 0, rr * 0.16, rr * 0.74, '#2B2B35');
  ellipse(ctx, rr * 0.05, 0, rr * 0.16, rr * 0.8, '#2B2B35');
  // The face.
  circle(ctx, rr * 0.55, -rr * 0.12, rr * 0.22, '#FFFFFF');
  circle(ctx, rr * 0.6, -rr * 0.1, rr * 0.12, '#2B2B35');
  ellipse(ctx, rr * 0.5, rr * 0.25, rr * 0.14, rr * 0.09, 'rgba(255,120,140,0.7)');
  ctx.strokeStyle = '#2B2B35';
  ctx.lineWidth = rr * 0.09;
  ctx.beginPath();
  if(b.dizzy > 0) ctx.arc(rr * 0.75, rr * 0.28, rr * 0.1, 0, Math.PI * 2);
  else ctx.arc(rr * 0.72, rr * 0.18, rr * 0.16, 0.2, Math.PI - 0.4);
  ctx.stroke();
  // Antennae with bobbles, and the hat in the player's colour.
  ctx.beginPath();
  ctx.moveTo(rr * 0.55, -rr * 0.7);
  ctx.quadraticCurveTo(rr * 0.8, -rr * 1.3, rr * 1.15, -rr * 1.35);
  ctx.moveTo(rr * 0.35, -rr * 0.75);
  ctx.quadraticCurveTo(rr * 0.4, -rr * 1.4, rr * 0.7, -rr * 1.55);
  ctx.stroke();
  circle(ctx, rr * 1.15, -rr * 1.35, rr * 0.13, b.hat);
  circle(ctx, rr * 0.7, -rr * 1.55, rr * 0.13, b.hat);
  ctx.fillStyle = b.hat;
  ctx.beginPath();
  ctx.ellipse(-rr * 0.05, -rr * 0.66, rr * 0.55, rr * 0.36, 0, Math.PI, 0);
  ctx.fill();
  circle(ctx, -rr * 0.05, -rr * 1.06, rr * 0.16, '#FFFFFF');
  ctx.restore();
  // Dizzy: stars round its head.
  if(b.dizzy > 0){
    ctx.fillStyle = '#FFE36B';
    for(let k = 0; k < 3; k++){
      const a = t * 6 + k * Math.PI * 2 / 3;
      circle(ctx, x + Math.cos(a) * rr * 1.1, y - rr * 1.4 + Math.sin(a) * rr * 0.35, rr * 0.16, '#FFE36B');
    }
  }
}

function drawLabels(ctx, r, u){
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(3 * u)}px Nunito, Arial, sans-serif`;
  for(const b of r.bees){
    const label = b.bot ? `Buzzy ${b.score}` : r.n > 1 ? `P${b.i + 1} · ${keyLabel(b.keys[0])} · ${b.score}` : `${b.score}`;
    const x = (b.x - 0.5) * u, y = (b.y + BEE_R + 2.6) * u;
    const tw = ctx.measureText(label).width;
    // White on a pill in the bee's own colour: readable from the back.
    ctx.fillStyle = b.bot ? '#7A8396' : b.hat;
    ctx.beginPath();
    ctx.roundRect(x - tw / 2 - 1.4 * u, y - 2 * u, tw + 2.8 * u, 4 * u, 2 * u);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(label, x, y + 0.2 * u);
  }
}

function drawFloats(ctx, r, u){
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for(const ft of r.floats){
    ft.life -= 16;
    ft.y -= 0.06;
    const a = Math.min(1, Math.max(0, ft.life) / 300);
    const pop = 1 + 0.4 * Math.max(0, (ft.life - ft.max + 160) / 160);
    ctx.globalAlpha = a;
    ctx.font = `900 ${Math.round(ft.size * u * pop)}px Nunito, Arial, sans-serif`;
    ctx.strokeStyle = 'rgba(40,40,20,0.75)';
    ctx.lineWidth = ft.size * u * 0.22;
    ctx.strokeText(ft.text, ft.x * u, ft.y * u);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x * u, ft.y * u);
  }
  ctx.globalAlpha = 1;
  r.floats = r.floats.filter(ft => ft.life > 0);
}

function drawBanner(ctx, w, h, text, color, k){
  const u = h / 100;
  const pop = 1 + 0.25 * Math.max(0, k - 0.75) * 4;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(12 * u * pop)}px Nunito, Arial, sans-serif`;
  ctx.globalAlpha = Math.min(1, k * 3);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(60,40,10,0.85)';
  ctx.lineWidth = 2.4 * u;
  ctx.strokeText(text, w / 2, h * 0.32);
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h * 0.32);
  ctx.globalAlpha = 1;
}

function drawScene(ctx, canvas, r, t){
  const w = canvas.width, h = canvas.height, u = h / 100;
  drawGarden(ctx, canvas);
  // Leaves behind everything else in the air.
  for(const l of r.leaves) ellipse(ctx, l.x * u, l.y * u, 1.6 * u, 0.7 * u, l.c, l.rot);
  for(const it of r.items) if(it.kind === 'flower') drawFlower(ctx, it, u, t);
  drawFlowerbed(ctx, r, w, u);
  for(const it of r.items){
    if(it.kind === 'pollen') drawPollen(ctx, it, u, t);
    else if(it.kind === 'wasp') drawWasp(ctx, it, u, t);
  }
  for(const b of r.bees) drawBee(ctx, b, u, t);
  drawLabels(ctx, r, u);
  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    circle(ctx, p.x * u, p.y * u, p.size * u, p.color);
  }
  ctx.globalAlpha = 1;
  drawFloats(ctx, r, u);
  if(r.goMs > 0) drawBanner(ctx, w, h, 'GO!', '#7CFF8A', r.goMs / 900);
  if(r.rushBanner > 0) drawBanner(ctx, w, h, 'HONEY RUSH!', '#FFD23F', r.rushBanner / 1600);
}

function renderBeeCanvas(){
  const canvas = beeCanvasResizer.getCanvas();
  const ctx = beeCanvasResizer.getContext();
  if(!canvas || !ctx || !canvas.width || !round) return;
  drawScene(ctx, canvas, round, round.t);
}

// Between turns: the garden with this many bees hovering, some pollen
// and a flower. One frame.
function renderBeeIdle(){
  const canvas = beeCanvasResizer.getCanvas();
  const ctx = beeCanvasResizer.getContext();
  if(!canvas || !ctx || !canvas.width) return;
  const worldW = canvas.width / canvas.height * 100;
  const still = newRound(players(), worldW);
  still.goMs = 0;
  still.bees.forEach((b, i) => { b.flap = 1 + i; });
  still.items = [
    { kind: 'pollen', gold: false, x: worldW * 0.62, y: 30, y0: 30, age: 0 },
    { kind: 'pollen', gold: true, x: worldW * 0.78, y: 18, y0: 18, age: 0 },
    { kind: 'pollen', gold: false, x: worldW * 0.9, y: 52, y0: 52, age: 0 },
    { kind: 'flower', x: worldW * 0.7, h: 34, grow: 1, age: 0, c: '#FF6FB5' }
  ];
  const keep = particles;
  particles = [];
  drawScene(ctx, canvas, still, 1.2);
  particles = keep;
}

/* =========================================================
   END OF A TURN / THE GAME
========================================================= */
export function cancelBeeRound(){
  if(state.beeRoundRAF) cancelAnimationFrame(state.beeRoundRAF);
  state.beeRoundRAF = null;
  held.clear();
  const ready = document.getElementById('beeReady');
  if(ready && !ready.classList.contains('hidden')){
    showBeeReady(false);
    const begin = document.getElementById('beeBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
  if(state.beeRoundActive){
    state.beeRoundActive = false;
    const playArea = document.getElementById('beePlayArea');
    if(playArea) playArea.classList.add('idle');
    const hint = document.getElementById('beeHint');
    if(hint) hint.classList.add('hidden');
    renderBeeIdle();
    const begin = document.getElementById('beeBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
}

function finishBeeRound(){
  state.beeRoundActive = false;
  state.beeRoundRAF = null;
  held.clear();
  document.getElementById('beePlayArea').classList.add('idle');
  document.getElementById('beeHint').classList.add('hidden');
  const team = state.beeTeams[state.beeCurrentTeam];
  team.total += state.beeScore;
  state.beeTurnsPlayed++;
  renderBeeScoreboard();
  renderBeeIdle();

  showTurnResultModal('beeNextTeamBtn', { teams: state.beeTeams, currentTeamIndex: state.beeCurrentTeam }).then(() => {
    if(state.beeTurnsPlayed >= gameTurns('bee')){ endBeeGame(); return; }
    state.beeCurrentTeam = (state.beeCurrentTeam + 1) % state.beeTeams.length;
    renderBeeScoreboard();
    renderBeeTurnBanner();
    document.getElementById('beeBeginTurnBtn').disabled = false;
    document.getElementById('beeTimeDisplay').textContent = '--';
    setTimerFill(document.getElementById('beeTimerFill'), 1);
  });
}

function endBeeGame(){
  const winnerText = finishTeamGame({ prefix: 'bee', teams: state.beeTeams, hasTimerHud: true, setPlayAreaIdle: true });
  document.getElementById('beeTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* =========================================================
   TEST HOOKS (nothing in the app calls these)
========================================================= */
export function debugBeeInternals(){
  return {
    active: state.beeRoundActive,
    elapsed: round ? round.elapsed : 0,
    score: round ? round.score : 0,
    rush: round ? round.rush : false,
    items: round ? round.items.length : 0,
    bees: round ? round.bees.map(b => ({ bot: b.bot, x: b.x, y: b.y, vy: b.vy, hold: b.hold, dizzy: b.dizzy, score: b.score })) : []
  };
}
// Puts something right on player pi's bee: 'pollen', 'gold', 'flower' or 'wasp'.
export function debugBeeItemOn(pi, kind){
  if(!round) return;
  const b = round.bees[pi];
  b.dizzy = 0;
  if(kind === 'flower') round.items.push({ kind: 'flower', x: b.x, h: GROUND_Y - b.y, grow: 1, age: 0, c: '#FF6FB5' });
  else if(kind === 'wasp') round.items.push({ kind: 'wasp', x: b.x, y0: b.y, y: b.y, age: Math.PI });
  else round.items.push({ kind: 'pollen', gold: kind === 'gold', x: b.x, y0: b.y, y: b.y, age: 0 });
}
// Clears the sky (so nothing is caught by chance) and stops spawning.
export function debugBeeClear(){
  if(!round) return;
  round.items = [];
  round.pollenIn = round.flowerIn = round.waspIn = 999;
}
export function debugBeeSkip(ms){ if(round) round.elapsed += ms; }

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'bee',
  endGame: endBeeGame,
  getTeams: () => state.beeTeams,
  renderScoreboard: renderBeeScoreboard,
  cancelRound: cancelBeeRound
});

document.getElementById('beeBackBtn').addEventListener('click', () => goToStage(27));
// A "Next" button's handler lives in the file for the stage it goes TO.
document.getElementById('seaNextStageBtn').addEventListener('click', () => goToStage(28));
