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
   STAGE 30 — SEAL SUMO (added 2026-12-06)
   "Create another team game that multiple people can play."

   Sumo on an ice floe. 1 to 4 players at once, a seal each (in a woolly
   hat in their colour), and some cheeky penguins who join in so one
   player still has someone to push. A player has ONE button (their key,
   or a tap in their part of the board): press it and the seal DASHES,
   belly-sliding across the ice. Crash into someone and they fly.
     Knock anyone into the sea      +2  (the one who bumped them)
     Fish on the ice                +1
     Golden fish                    +3
   A seal that falls in bobs back up on the ice after a moment. The floe
   melts a little as the round goes, and the last 8 seconds are the
   MELTDOWN: it shrinks faster and every fish counts double.

   MADE EASIER the same day ("concept is fun but super hard"). It began
   with an aim arrow that swept round each seal on its own, so a dash
   only went where you meant if you pressed at the right moment, and
   sliding off the edge by yourself cost a point. Now:
   - the arrow AIMS ITSELF at the nearest animal or fish (a dotted line
     shows what each seal is going for), so the only skill is WHEN;
   - the edge is a snowbank: a seal that slides there on its own bounces
     back. Only a seal that has just been bumped goes in, so nobody
     falls off by accident and there is no minus;
   - a dashing seal is heavy, so a good bump really sends the other one
     flying; the penguins dash less often and less hard, and the floe
     melts less.

   The turn: as Frog Feast. The teacher picks how many players (between
   turns), each player answers a question (the review mix), "Get ready!",
   Go, 30 seconds. The team scores everything its seals won.

   Keys, as Frog Feast: 1 player Space (or A, or Up); 2 players A and L;
   3 players A, G and L; 4 players A, F, J and L.

   The physics is top-down on a flat floor (floe units, the floe 38
   across from the middle); it's drawn squashed to 0.6 high so the floe
   looks like it lies on the sea. Performance: the sea is one cached
   backdrop; per frame the floe (a few ellipses), up to 7 animals, 3
   fish and some particles. One loop per round, a still frame between.
========================================================= */
const SEAL_ROUND_MS = 30000;
const MELTDOWN_MS = 8000;
const SEAL_MAX_PLAYERS = 4;
const KEYSETS = {
  1: [[' ', 'a', 'arrowup']],
  2: [['a'], ['l']],
  3: [['a'], ['g'], ['l']],
  4: [['a'], ['f'], ['j'], ['l']]
};
const keyLabel = (k) => k === ' ' ? 'SPACE' : k.toUpperCase();
// The players' hats (and arrows).
const HATS = ['#FF5A5F', '#3D7BFF', '#2EC27E', '#FFB020'];
const SEAL_NAMES = ['Blubber', 'Sploosh', 'Wobbles', 'Flippy'];

const FLOE_R0 = 38;          // floor units
const FLOE_END = 0.86;       // of FLOE_R0, by the meltdown
const FLOE_MIN = 0.7;        // of FLOE_R0, at the end
const BODY_R = 5.2;
const AIM_TURN = 9;          // how fast the arrow turns to its target, radians a second
const DASH_SPEED = 50;
const DASH_COOLDOWN = 0.45;  // seconds
const DASH_MASS = 2.2;       // a dashing animal is this much heavier in a bump
const KNOCK_S = 1.2;         // after a bump, this long the edge can't save you
const RIM_BOUNCE = 0.55;     // the snowbank's bounce
const FRICTION = 1.9;        // speed lost: v *= exp(-FRICTION * dt)
const BOUNCE = 1.25;         // > 1: every bump is a BONK
const CREDIT_S = 3;          // how long a push counts as the knock-off
const RESPAWN_S = 1.5;
const GHOST_S = 1;           // after coming back: can't be pushed
const FISH_EVERY_S = 1.4;
const FISH_MAX = 3;
const SQUASH = 0.6;          // the floor drawn this much as high as wide

const rand = (a, b) => a + Math.random() * (b - a);

/* =========================================================
   SETUP / TEAMS
========================================================= */
let sealRowColors = [];

renderGameIntro('sealSetup', {
  prefix: 'seal',
  title: 'Seal Sumo',
  steps: [
    'The teacher picks 1 to 4 players: a seal each, on a slippery ice floe (with some cheeky penguins). Each player answers a question.',
    'Your seal’s arrow points at the nearest animal or fish. Press your key (or tap your part of the board) and your seal DASHES that way.',
    'Bump the others into the sea and grab the fish! Don’t worry: the snowy edge stops you falling in by yourself.'
  ],
  scoring: [
    { swatch: '<span class="seal-legend-swatch bonk"></span>', label: 'Bump someone into the sea', points: '+2' },
    { swatch: '<span class="seal-legend-swatch fish"></span>', label: 'A fish', points: '+1' },
    { swatch: '<span class="seal-legend-swatch gold"></span>', label: 'A golden fish', points: '+3', tone: 'bonus' }
  ],
  tip: 'Bump them when they are near the edge! The last 8 seconds are the MELTDOWN: the fish count double!'
});

export function renderSealTeamInputs(count){
  renderTeamSetupRows('sealTeamInputs', 'sealAddTeamBtn', count, sealRowColors, renderSealTeamInputs);
}
renderSealTeamInputs(2);
wireAddTeamButton('sealTeamInputs', 'sealAddTeamBtn', renderSealTeamInputs);

document.getElementById('sealStartBtn').addEventListener('click', () => {
  state.sealTeams = readTeamsFromSetup('seal', sealRowColors);
  state.sealCurrentTeam = 0;
  state.sealTurnsPlayed = 0;
  state.sealQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds('seal', state.sealTeams.length));
  state.sealQuestionsAsked = 0;
  showSealReady(false);
  syncPlayerPicker();
  showGameScreen('seal');
  renderSealScoreboard();
  renderSealTurnBanner();
  resizeSealCanvas();
  renderSealIdle();
});

function renderSealScoreboard(){
  renderTeamScoreboard('sealTeamList', state.sealTeams, state.sealCurrentTeam);
}
function renderSealTurnBanner(){
  renderTurnBanner('seal', state.sealTeams[state.sealCurrentTeam], state.sealTurnsPlayed + 1);
}

/* ---- The teacher's player picker (between turns) ---- */
function players(){ return Math.max(1, Math.min(SEAL_MAX_PLAYERS, state.sealPlayers || 1)); }
function syncPlayerPicker(){
  document.querySelectorAll('#sealPlayers [data-players]').forEach(btn => {
    const on = Number(btn.dataset.players) === players();
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
document.getElementById('sealPlayers').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-players]');
  if(!btn || state.sealRoundActive) return;
  state.sealPlayers = Number(btn.dataset.players);
  syncPlayerPicker();
  renderSealIdle();
});

/* =========================================================
   QUESTIONS + TURN FLOW
========================================================= */
function nextSealQuestion(){
  if(state.sealQuestionsAsked >= state.sealQuestionOrder.length){
    state.sealQuestionOrder = state.sealQuestionOrder.concat(pickQuestions(ZOMBIE_QUESTIONS));
  }
  const n = state.sealQuestionsAsked++;
  return { q: state.sealQuestionOrder[n], n };
}
function showSealReady(on){
  document.getElementById('sealReady').classList.toggle('hidden', !on);
  document.getElementById('sealPlayArea').classList.toggle('ready', on);
  if(on){
    const n = players();
    document.getElementById('sealReadySub').textContent = n > 1
      ? `${n} seals. Your keys: ${KEYSETS[n].map((k, i) => `P${i + 1} ${keyLabel(k[0])}`).join(', ')}`
      : 'Press Space, or tap the board, to dash.';
    document.getElementById('sealGoBtn').focus({ preventScroll: true });
  }
}
document.getElementById('sealBeginTurnBtn').addEventListener('click', async () => {
  document.getElementById('sealBeginTurnBtn').disabled = true;
  const count = players();
  for(let i = 0; i < count; i++){
    const { q, n } = nextSealQuestion();
    await askTeamQuestion(q, bankOf(q), n, { label: count > 1 ? `Player ${i + 1} of ${count}` : '' });
  }
  showSealReady(true);
});
document.getElementById('sealGoBtn').addEventListener('click', () => {
  if(state.sealRoundActive) return;
  showSealReady(false);
  startSealRound();
});

/* =========================================================
   CANVAS + LAYOUT
========================================================= */
const sealCanvasResizer = createCanvasResizer('sealCanvas', 'sealPlayArea', () => {
  if(!state.sealRoundActive) renderSealIdle();
}, { contextAttributes: { alpha: false } });
function resizeSealCanvas(){ sealCanvasResizer.resize(); }
export function ensureSealLayout(){
  if(state.sealTeams.length > 0){ resizeSealCanvas(); renderSealIdle(); }
}

// Floor -> screen (world units: the canvas is 100 tall). The floe's
// middle sits a little below the middle of the board.
function viewOf(worldW){
  const k = Math.min(worldW * 0.84 / (2 * FLOE_R0), 70 / (2 * FLOE_R0 * SQUASH));
  return { cx: worldW / 2, cy: 57, k };
}

/* =========================================================
   THE ANIMALS
========================================================= */
// Seals for the players, penguins (bots) to make up the numbers: 3 with
// 1 player, 2 with 2, 1 with 3 or 4.
function botsFor(n){ return n === 1 ? 3 : n === 2 ? 2 : 1; }

function makeAnimals(n){
  const bots = botsFor(n), total = n + bots;
  return Array.from({ length: total }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI * 2 / total;
    const bot = i >= n;
    return {
      i, bot,
      name: bot ? 'Penguin' : SEAL_NAMES[i],
      hat: bot ? '#FFFFFF' : HATS[i],
      keys: bot ? [] : KEYSETS[n][i],
      x: Math.cos(a) * FLOE_R0 * 0.5, z: Math.sin(a) * FLOE_R0 * 0.5,
      vx: 0, vz: 0,
      aim: a + Math.PI, target: null,
      cool: 0, squash: 0, face: Math.cos(a) > 0 ? -1 : 1, rimAt: -9,
      lastHit: null, lastHitAt: -99, fall: 0, down: 0, ghost: 0,
      botThink: rand(0.6, 1.4), score: 0, dashT: 0, blinkAt: rand(1, 3)
    };
  });
}

/* =========================================================
   THE ROUND
========================================================= */
let round = null;
let particles = [];

function startSealRound(){
  cancelSealRound();
  resizeSealCanvas();
  const canvas = sealCanvasResizer.getCanvas();
  const worldW = canvas.width / Math.max(1, canvas.height) * 100;
  const n = players();
  round = {
    n, worldW, view: viewOf(worldW),
    animals: makeAnimals(n),
    fish: [], floats: [], rings: [], chunks: [],
    elapsed: 0, t: 0, score: 0,
    floeR: FLOE_R0, fishIn: 0.8,
    meltdown: false, meltBanner: 0, goMs: 900
  };
  particles = [];
  state.sealRoundActive = true;
  state.sealScore = 0;
  document.getElementById('sealScoreDisplay').textContent = '0';
  document.getElementById('sealPlayArea').classList.remove('idle');
  const hint = document.getElementById('sealHint');
  hint.textContent = n > 1
    ? round.animals.filter(a => !a.bot).map(a => `P${a.i + 1}: ${keyLabel(a.keys[0])}`).join('  ·  ') + '  ·  or tap your part of the board'
    : 'Space (or tap the board) to dash at what your arrow points at · bump the penguins into the sea!';
  hint.classList.remove('hidden');
  startGameMusic('seal');
  sfxRisingChime([523, 659, 784, 1047]);

  const total = SEAL_ROUND_MS / 1000;
  document.getElementById('sealTimeDisplay').textContent = String(total);
  setTimerFill(document.getElementById('sealTimerFill'), 1);
  const updateTimerHud = createTimerHud(document.getElementById('sealTimeDisplay'), document.getElementById('sealTimerFill'), total);
  let last = performance.now();

  function tick(now){
    const dt = Math.min(50, now - last);
    last = now;
    noteFrame();
    stepSealRound(round, dt);
    stepParticles(particles, frameFactor(dt), { gravity: 0.06, dragX: 0.96, dragY: 0.96 });
    renderSealCanvas(now);
    updateTimerHud(Math.max(0, (SEAL_ROUND_MS - round.elapsed) / 1000));
    if(round.elapsed >= SEAL_ROUND_MS){ finishSealRound(); return; }
    state.sealRoundRAF = requestAnimationFrame(tick);
  }
  state.sealRoundRAF = requestAnimationFrame(tick);
}

// The floe's size: melting slowly, then fast in the meltdown.
function floeRadius(elapsed){
  const meltStart = SEAL_ROUND_MS - MELTDOWN_MS;
  if(elapsed < meltStart) return FLOE_R0 * (1 - (1 - FLOE_END) * elapsed / meltStart);
  const k = Math.min(1, (elapsed - meltStart) / MELTDOWN_MS);
  return FLOE_R0 * (FLOE_END - (FLOE_END - FLOE_MIN) * k);
}

function stepSealRound(r, dt){
  const s = dt / 1000;
  r.elapsed += dt;
  r.t += s;
  if(r.goMs > 0) r.goMs -= dt;
  if(r.meltBanner > 0) r.meltBanner -= dt;

  // The floe melts: bits break off the edge as it does.
  const R = floeRadius(r.elapsed);
  if(r.floeR - R > 0.9){
    r.floeR = R;
    const a = Math.random() * Math.PI * 2;
    r.chunks.push({ x: Math.cos(a) * (R + 2), z: Math.sin(a) * (R + 2), vx: Math.cos(a) * 3, vz: Math.sin(a) * 3, s: rand(1.6, 3), life: 1 });
    if(r.chunks.length > 10) r.chunks.shift();
  } else if(R < r.floeR) r.floeR = R;
  if(!r.meltdown && r.elapsed >= SEAL_ROUND_MS - MELTDOWN_MS){
    r.meltdown = true;
    r.meltBanner = 1600;
    beep(330, 0.15, 'square', 0.07);
    beep(262, 0.15, 'square', 0.07, 0.16);
    beep(196, 0.3, 'square', 0.07, 0.32);
  }
  for(const c of r.chunks){ c.x += c.vx * s; c.z += c.vz * s; c.life -= s * 0.35; }
  r.chunks = r.chunks.filter(c => c.life > 0);

  // Fish pop up on the ice.
  r.fishIn -= s;
  if(r.fishIn <= 0 && r.fish.length < FISH_MAX){
    r.fishIn = FISH_EVERY_S * rand(0.7, 1.3);
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r.floeR * 0.75;
    r.fish.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, gold: Math.random() < 0.14, born: r.t });
  }
  // Fish on melted ice slide into the sea.
  r.fish = r.fish.filter(f => Math.hypot(f.x, f.z) < r.floeR - 1);

  for(const a of r.animals){
    if(a.fall > 0){
      a.fall += s;
      if(a.fall >= RESPAWN_S) respawn(r, a);
      continue;
    }
    a.cool = Math.max(0, a.cool - s);
    a.ghost = Math.max(0, a.ghost - s);
    a.squash = Math.max(0, a.squash - s * 3);
    a.dashT = Math.max(0, a.dashT - s);
    steerAim(r, a, s);
    if(a.bot) thinkBot(r, a, s);
    const fr = Math.exp(-FRICTION * s);
    a.vx *= fr; a.vz *= fr;
    a.x += a.vx * s; a.z += a.vz * s;
    if(Math.abs(a.vx) > 3) a.face = Math.sign(a.vx);
    // Fish.
    for(const f of r.fish){
      if(!f.got && Math.hypot(f.x - a.x, f.z - a.z) < BODY_R + 2.2){
        f.got = true;
        const pts = (f.gold ? 3 : 1) * (r.meltdown ? 2 : 1);
        if(!a.bot) addScore(r, a, pts);
        const p = toScreen(r, f.x, f.z);
        floatText(r, p.x, p.y - 5, a.bot ? 'Yoink!' : `+${pts}`, f.gold ? '#FFD84D' : '#FFFFFF', f.gold ? 6 : 4.5);
        burst(p.x, p.y - 1, f.gold ? ['#FFD84D', '#FFF3B0'] : ['#FF9F6B', '#FFFFFF'], f.gold ? 12 : 6);
        if(f.gold) sfxRisingChime([784, 988, 1175, 1568]);
        else { beep(880, 0.06, 'triangle', 0.08); beep(1175, 0.08, 'triangle', 0.06, 0.05); }
      }
    }
  }
  r.fish = r.fish.filter(f => !f.got);

  // Bumps: every pair, equal masses, extra bouncy.
  const live = r.animals.filter(a => a.fall === 0);
  for(let i = 0; i < live.length; i++){
    for(let j = i + 1; j < live.length; j++){
      const a = live[i], b = live[j];
      if(a.ghost > 0 || b.ghost > 0) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = BODY_R * 2;
      if(d >= min || d === 0) continue;
      const nx = dx / d, nz = dz / d;
      const push = (min - d) / 2;
      a.x -= nx * push; a.z -= nz * push;
      b.x += nx * push; b.z += nz * push;
      const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if(vn >= 0) continue;
      // A dashing animal is heavy: it keeps going, the other one flies.
      const ma = a.dashT > 0 ? DASH_MASS : 1, mb = b.dashT > 0 ? DASH_MASS : 1;
      const jImp = -(1 + BOUNCE) * vn / (1 / ma + 1 / mb);
      a.vx -= jImp * nx / ma; a.vz -= jImp * nz / ma;
      b.vx += jImp * nx / mb; b.vz += jImp * nz / mb;
      // Only the one that was hit is "knocked" (the edge can't save it).
      // Two dashers, or two drifters: both are.
      if(ma <= mb){ a.lastHit = b; a.lastHitAt = r.t; }
      if(mb <= ma){ b.lastHit = a; b.lastHitAt = r.t; }
      const hard = Math.min(1, -vn / 50);
      a.squash = b.squash = 0.6 + 0.4 * hard;
      const p = toScreen(r, (a.x + b.x) / 2, (a.z + b.z) / 2);
      burst(p.x, p.y - 3, ['#FFFFFF', '#CFF3FF'], 4 + Math.round(hard * 6));
      if(hard > 0.35) floatText(r, p.x, p.y - 8, ['BONK!', 'BOING!', 'OOF!', 'SPLAT!'][Math.floor(Math.random() * 4)], '#FFFFFF', 4.2);
      beep(240 + hard * 200, 0.1, 'sine', 0.12);
      beep(160 + hard * 120, 0.12, 'triangle', 0.08, 0.04);
    }
  }

  // The edge. Just bumped: over it, SPLASH. Otherwise the snowbank
  // bounces you back, so nobody falls in by themselves.
  for(const a of live){
    const d = Math.hypot(a.x, a.z), edge = r.floeR - BODY_R * 0.2;
    if(d <= edge) continue;
    if(r.t - a.lastHitAt < KNOCK_S){
      if(d > r.floeR + BODY_R * 0.3) splash(r, a);
      continue;
    }
    const nx = a.x / d, nz = a.z / d;
    a.x = nx * edge; a.z = nz * edge;
    const vn = a.vx * nx + a.vz * nz;
    if(vn > 0){
      a.vx -= (1 + RIM_BOUNCE) * vn * nx;
      a.vz -= (1 + RIM_BOUNCE) * vn * nz;
      if(vn > 12 && r.t - a.rimAt > 0.5){
        a.rimAt = r.t;
        a.squash = 0.8;
        const p = toScreen(r, a.x, a.z);
        burst(p.x, p.y - 1, ['#FFFFFF', '#E8F7FF'], 5);
        if(!a.bot){
          floatText(r, p.x, p.y - 7, ['WHOA!', 'PHEW!', 'BOING!'][Math.floor(Math.random() * 3)], '#FFFFFF', 3.8);
          beep(300, 0.08, 'sine', 0.07);
        }
      }
    }
  }
}

// The arrow turns to the nearest animal or fish (a fish counts as a
// little nearer, so a seal goes for food when it is about as close).
function steerAim(r, a, s){
  let best = null, bd = Infinity;
  for(const o of r.animals){
    if(o === a || o.fall > 0 || o.ghost > 0) continue;
    const d = Math.hypot(o.x - a.x, o.z - a.z);
    if(d < bd){ bd = d; best = o; }
  }
  for(const f of r.fish){
    const d = Math.hypot(f.x - a.x, f.z - a.z) * 0.85;
    if(d < bd){ bd = d; best = f; }
  }
  a.target = best;
  if(!best) return;
  const want = Math.atan2(best.z - a.z, best.x - a.x);
  const diff = ((want - a.aim) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  const step = AIM_TURN * s;
  a.aim += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
}

function thinkBot(r, a, s){
  a.botThink -= s;
  if(a.botThink > 0 || a.cool > 0) return;
  // Penguins aim the same way the seals do; they just dash now and then,
  // and not as hard.
  dash(r, a, 0.6);
  a.botThink = rand(1.4, 2.6);
}

function dash(r, a, power = 1){
  if(a.fall > 0 || a.cool > 0) return false;
  a.vx += Math.cos(a.aim) * DASH_SPEED * power;
  a.vz += Math.sin(a.aim) * DASH_SPEED * power;
  a.cool = DASH_COOLDOWN;
  a.dashT = 0.35;
  a.squash = 0.5;
  const p = toScreen(r, a.x, a.z);
  for(let k = 0; k < particleCount(4); k++){
    particles.push({ x: p.x - Math.cos(a.aim) * 3, y: p.y, vx: -Math.cos(a.aim) * rand(0.2, 0.6) + rand(-0.2, 0.2), vy: -rand(0.1, 0.4), size: rand(0.6, 1.2), alpha: 0.9, decay: 0.04, color: '#E8F7FF' });
  }
  if(!a.bot){ beep(520, 0.06, 'triangle', 0.08); beep(780, 0.07, 'triangle', 0.05, 0.03); }
  return true;
}

function splash(r, a){
  a.fall = 0.0001;
  a.vx = a.vz = 0;
  const p = toScreen(r, a.x, a.z);
  r.rings.push({ x: p.x, y: p.y, life: 1 });
  if(r.rings.length > 6) r.rings.shift();
  burst(p.x, p.y - 2, ['#FFFFFF', '#8FDDFF', '#3FB4E8'], 14);
  beep(180, 0.25, 'sine', 0.12);
  beep(120, 0.3, 'triangle', 0.08, 0.08);
  const pusher = a.lastHit && r.t - a.lastHitAt < CREDIT_S && a.lastHit.fall === 0 ? a.lastHit : null;
  if(pusher && !pusher.bot){
    addScore(r, pusher, 2);
    const q = toScreen(r, pusher.x, pusher.z);
    floatText(r, q.x, q.y - 9, `+2 ${a.bot ? 'BYE PENGUIN!' : 'SPLASH!'}`, '#7CFF8A', 4.8);
    sfxRisingChime([659, 784, 1047]);
  } else {
    floatText(r, p.x, p.y - 6, 'SPLASH!', '#CFF3FF', 4.5);
  }
  a.lastHit = null;
}

function respawn(r, a){
  // Back up on the ice, somewhere nobody is.
  let best = { x: 0, z: 0 }, bestD = -1;
  for(let k = 0; k < 8; k++){
    const ang = Math.random() * Math.PI * 2, d = Math.random() * r.floeR * 0.45;
    const x = Math.cos(ang) * d, z = Math.sin(ang) * d;
    const near = Math.min(...r.animals.filter(o => o !== a && o.fall === 0).map(o => Math.hypot(o.x - x, o.z - z)), 99);
    if(near > bestD){ bestD = near; best = { x, z }; }
  }
  a.x = best.x; a.z = best.z;
  a.vx = a.vz = 0;
  a.fall = 0;
  a.ghost = GHOST_S;
  a.lastHitAt = -99;
  a.squash = 1;
  a.cool = 0.3;
  const p = toScreen(r, a.x, a.z);
  burst(p.x, p.y - 2, ['#FFFFFF', '#CFF3FF'], 6);
  beep(660, 0.08, 'sine', 0.07);
}

function addScore(r, a, pts){
  a.score += pts;
  r.score = Math.max(0, r.score + pts);
  state.sealScore = r.score;
  document.getElementById('sealScoreDisplay').textContent = String(r.score);
}

function toScreen(r, x, z){
  const v = r.view;
  return { x: v.cx + x * v.k, y: v.cy + z * v.k * SQUASH };
}

function floatText(r, x, y, text, color, size){
  if(r.floats.length > 12) r.floats.shift();
  r.floats.push({ x, y, text, color, size, life: 900, max: 900 });
}

function burst(x, y, colors, n){
  const count = particleCount(n);
  for(let i = 0; i < count; i++){
    const a = Math.random() * Math.PI * 2, sp = rand(0.25, 0.9);
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.45, size: rand(0.7, 1.5), alpha: 1, decay: 0.03, color: colors[i % colors.length] });
  }
}

/* ---- Input: each player's key, or a tap in their part of the board ---- */
function press(pi){
  if(!state.sealRoundActive || !round) return;
  const a = round.animals[pi];
  if(!a || a.bot) return;
  if(!dash(round, a)) beep(200, 0.04, 'square', 0.03);
}
window.addEventListener('keydown', (e) => {
  if(!state.sealRoundActive || !round || e.repeat) return;
  const key = e.key.toLowerCase();
  const pi = round.animals.findIndex(a => !a.bot && a.keys.includes(key));
  if(pi < 0) return;
  e.preventDefault();
  press(pi);
});
sealCanvasResizer.getCanvas().addEventListener('pointerdown', (e) => {
  if(!state.sealRoundActive || !round) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const pi = Math.max(0, Math.min(round.n - 1, Math.floor((e.clientX - rect.left) / rect.width * round.n)));
  e.preventDefault();
  press(pi);
});

/* =========================================================
   DRAWING
========================================================= */
function ellipse(ctx, x, y, rx, ry, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}
function circle(ctx, x, y, r, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
  ctx.fill();
}

// The sea: a winter sky, icebergs on the horizon, waves.
const HORIZON = 16;
const drawSea = createBackdrop((ctx, w, h) => {
  const u = h / 100;
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON * u);
  sky.addColorStop(0, '#9FD8FF');
  sky.addColorStop(1, '#E6F6FF');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, HORIZON * u);
  drawGlow(ctx, w * 0.82, 6 * u, 16 * u, '#FFF3B0', 0.7);
  circle(ctx, w * 0.82, 6 * u, 4.5 * u, '#FFE680');
  // Icebergs.
  for(let k = 0; k < 6; k++){
    const x = (k + 0.3) / 6 * w + Math.sin(k * 2.3) * 6 * u, bw = (8 + (k * 7) % 9) * u, bh = (5 + (k * 5) % 6) * u;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(x - bw, HORIZON * u);
    ctx.lineTo(x - bw * 0.4, HORIZON * u - bh);
    ctx.lineTo(x - bw * 0.1, HORIZON * u - bh * 0.7);
    ctx.lineTo(x + bw * 0.3, HORIZON * u - bh * 1.15);
    ctx.lineTo(x + bw, HORIZON * u);
    ctx.fill();
    ctx.fillStyle = '#CDEBFA';
    ctx.beginPath();
    ctx.moveTo(x + bw * 0.3, HORIZON * u - bh * 1.15);
    ctx.lineTo(x + bw, HORIZON * u);
    ctx.lineTo(x + bw * 0.2, HORIZON * u);
    ctx.fill();
  }
  const sea = ctx.createLinearGradient(0, HORIZON * u, 0, h);
  sea.addColorStop(0, '#3FB4E8');
  sea.addColorStop(1, '#0F5E9C');
  ctx.fillStyle = sea;
  ctx.fillRect(0, HORIZON * u, w, h - HORIZON * u);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 0.5 * u;
  ctx.lineCap = 'round';
  for(let k = 0; k < 30; k++){
    const x = ((k * 53) % 100) / 100 * w, y = (HORIZON + 4 + (k * 17) % 80) * u, l = (3 + (k % 4)) * u;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y - 0.9 * u, x + l, y); ctx.stroke();
  }
});

function drawFloe(ctx, r, u){
  const v = r.view;
  const cx = v.cx * u, cy = v.cy * u, R = r.floeR * v.k * u, Ry = R * SQUASH;
  // The ice is thick: a darker side under the top.
  ellipse(ctx, cx, cy + 3.2 * u, R * 1.02, Ry * 1.02 + 1.2 * u, 'rgba(10,60,110,0.35)');
  ellipse(ctx, cx, cy + 2.2 * u, R, Ry, '#9FD3EE');
  ellipse(ctx, cx, cy, R, Ry, '#F4FBFF');
  ellipse(ctx, cx - R * 0.18, cy - Ry * 0.2, R * 0.62, Ry * 0.5, '#FFFFFF');
  // Cracks, more of them as it melts.
  const melt = 1 - r.floeR / FLOE_R0;
  ctx.strokeStyle = 'rgba(120,180,215,0.7)';
  ctx.lineWidth = 0.35 * u;
  ctx.beginPath();
  const cracks = 3 + Math.floor(melt * 14);
  for(let k = 0; k < cracks; k++){
    const a = k * 2.39996, r0 = 0.55 + (k % 3) * 0.12;
    const x0 = cx + Math.cos(a) * R * r0, y0 = cy + Math.sin(a) * Ry * r0;
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + Math.cos(a + 0.5) * R * 0.12, y0 + Math.sin(a + 0.5) * Ry * 0.12);
    ctx.lineTo(cx + Math.cos(a) * R * 0.98, cy + Math.sin(a) * Ry * 0.98);
  }
  ctx.stroke();
  if(r.meltdown){
    ctx.strokeStyle = `rgba(255,90,90,${0.35 + 0.25 * Math.sin(r.t * 10)})`;
    ctx.lineWidth = 0.8 * u;
    ctx.beginPath(); ctx.ellipse(cx, cy, R, Ry, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawFish(ctx, x, y, s, gold, t){
  const wig = Math.sin(t * 9) * 0.25;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wig * 0.3);
  if(gold) drawGlow(ctx, 0, 0, s * 4, '#FFE36B', 0.6);
  const body = gold ? '#FFD84D' : '#FF9F6B', dark = gold ? '#E0A800' : '#E0703A';
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-s * 0.9, 0);
  ctx.lineTo(-s * 1.7, -s * (0.7 + wig));
  ctx.lineTo(-s * 1.7, s * (0.7 - wig));
  ctx.fill();
  ellipse(ctx, 0, 0, s * 1.2, s * 0.7, body);
  circle(ctx, s * 0.55, -s * 0.12, s * 0.2, '#FFFFFF');
  circle(ctx, s * 0.6, -s * 0.12, s * 0.1, '#2B2B35');
  ctx.restore();
}

function drawAim(ctx, a, p, rad, u, r){
  if(a.fall > 0) return;
  // A player's seal: a dotted line to what it is going for, in its
  // hat's colour, and a ring round it.
  if(!a.bot && a.target){
    const q0 = toScreen(r, a.target.x, a.target.z);
    const qx = q0.x * u, qy = q0.y * u;
    ctx.strokeStyle = a.hat;
    ctx.globalAlpha = a.cool <= 0 ? 0.75 : 0.3;
    ctx.lineWidth = 0.5 * u;
    ctx.setLineDash([1.2 * u, 1.4 * u]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - rad * 0.4);
    ctx.lineTo(qx, qy - rad * 0.3);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 0.6 * u;
    ctx.beginPath();
    ctx.ellipse(qx, qy, rad * 1.25, rad * 1.25 * SQUASH, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const dx = Math.cos(a.aim), dy = Math.sin(a.aim) * SQUASH;
  const len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;
  const r0 = rad * 1.35, r1 = rad * 2.5;
  const ready = a.cool <= 0;
  ctx.strokeStyle = a.bot ? 'rgba(40,60,90,0.35)' : a.hat;
  ctx.globalAlpha = ready ? 1 : 0.4;
  ctx.lineWidth = 0.9 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x + ux * r0, p.y - rad * 0.4 + uy * r0);
  ctx.lineTo(p.x + ux * r1, p.y - rad * 0.4 + uy * r1);
  ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  const tx = p.x + ux * (r1 + 1.2 * u), ty = p.y - rad * 0.4 + uy * (r1 + 1.2 * u);
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - ux * 2 * u - uy * 1.3 * u, ty - uy * 2 * u + ux * 1.3 * u);
  ctx.lineTo(tx - ux * 2 * u + uy * 1.3 * u, ty - uy * 2 * u - ux * 1.3 * u);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawSeal(ctx, a, p, rad, t){
  const sq = a.squash;
  const sx = 1 + 0.28 * sq * Math.cos(sq * 7), sy = 1 - 0.24 * sq * Math.cos(sq * 7);
  const f = a.face;
  ellipse(ctx, p.x, p.y + rad * 0.12, rad * 1.15, rad * 0.4, 'rgba(20,60,100,0.25)');
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(sx * f, sy);
  // Tail flippers, body, belly, front flippers.
  const flap = a.dashT > 0 ? Math.sin(t * 40) * 0.3 : Math.sin(t * 3 + a.i) * 0.08;
  ctx.fillStyle = '#6F7F96';
  ctx.beginPath();
  ctx.moveTo(-rad * 0.9, -rad * 0.3);
  ctx.lineTo(-rad * 1.6, -rad * (0.75 + flap));
  ctx.lineTo(-rad * 1.5, -rad * 0.05);
  ctx.fill();
  ellipse(ctx, 0, -rad * 0.55, rad * 1.2, rad * 0.72, '#8E9DB4');
  ellipse(ctx, rad * 0.25, -rad * 0.35, rad * 0.8, rad * 0.4, '#D9E2EE');
  ellipse(ctx, rad * 0.25, -rad * 0.12, rad * 0.38, rad * (0.14 + flap * 0.2), '#6F7F96');
  // The head, up at the front.
  circle(ctx, rad * 0.72, -rad * 1.05, rad * 0.62, '#8E9DB4');
  // Eyes (big and shiny), nose, whiskers, a grin.
  const blink = (t % 3.7) < 0.12;
  for(const ex of [rad * 0.5, rad * 0.95]){
    if(blink){
      ctx.strokeStyle = '#1D2430'; ctx.lineWidth = rad * 0.08;
      ctx.beginPath(); ctx.moveTo(ex - rad * 0.12, -rad * 1.2); ctx.lineTo(ex + rad * 0.12, -rad * 1.2); ctx.stroke();
    } else {
      circle(ctx, ex, -rad * 1.2, rad * 0.17, '#1D2430');
      circle(ctx, ex + rad * 0.05, -rad * 1.26, rad * 0.06, '#FFFFFF');
    }
  }
  ellipse(ctx, rad * 1.2, -rad * 1.0, rad * 0.14, rad * 0.1, '#1D2430');
  ctx.strokeStyle = 'rgba(29,36,48,0.6)'; ctx.lineWidth = rad * 0.05;
  ctx.beginPath();
  ctx.moveTo(rad * 1.05, -rad * 0.92); ctx.lineTo(rad * 1.55, -rad * 0.98);
  ctx.moveTo(rad * 1.05, -rad * 0.86); ctx.lineTo(rad * 1.5, -rad * 0.78);
  ctx.stroke();
  circle(ctx, rad * 0.55, -rad * 0.92, rad * 0.1, 'rgba(255,130,160,0.6)');
  // The woolly hat with a bobble.
  ctx.fillStyle = a.hat;
  ctx.beginPath();
  ctx.ellipse(rad * 0.68, -rad * 1.45, rad * 0.58, rad * 0.42, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(rad * 0.08, -rad * 1.5, rad * 1.2, rad * 0.16);
  circle(ctx, rad * 0.68, -rad * 1.95, rad * 0.18, '#FFFFFF');
  ctx.restore();
}

function drawPenguin(ctx, a, p, rad, t){
  const sq = a.squash;
  const sx = 1 + 0.25 * sq * Math.cos(sq * 7), sy = 1 - 0.22 * sq * Math.cos(sq * 7);
  const waddle = a.dashT > 0 ? 0 : Math.sin(t * 6 + a.i) * 0.08;
  ellipse(ctx, p.x, p.y + rad * 0.1, rad * 0.9, rad * 0.32, 'rgba(20,60,100,0.25)');
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(waddle);
  ctx.scale(sx * a.face, sy);
  ellipse(ctx, -rad * 0.25, -rad * 0.02, rad * 0.25, rad * 0.11, '#FF9F1C');
  ellipse(ctx, rad * 0.25, -rad * 0.02, rad * 0.25, rad * 0.11, '#FF9F1C');
  ellipse(ctx, 0, -rad * 0.95, rad * 0.78, rad * 0.98, '#2B2F3A');
  ellipse(ctx, rad * 0.12, -rad * 0.8, rad * 0.52, rad * 0.74, '#FFFFFF');
  const flap = a.dashT > 0 ? Math.sin(t * 40) * 0.6 : 0.15;
  ctx.fillStyle = '#2B2F3A';
  ctx.beginPath();
  ctx.ellipse(-rad * 0.7, -rad * 0.95, rad * 0.18, rad * 0.55, -0.4 - flap, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, rad * 0.05, -rad * 1.55, rad * 0.14, '#FFFFFF');
  circle(ctx, rad * 0.42, -rad * 1.55, rad * 0.14, '#FFFFFF');
  circle(ctx, rad * 0.1, -rad * 1.55, rad * 0.07, '#1D2430');
  circle(ctx, rad * 0.47, -rad * 1.55, rad * 0.07, '#1D2430');
  ctx.fillStyle = '#FF9F1C';
  ctx.beginPath();
  ctx.moveTo(rad * 0.25, -rad * 1.42);
  ctx.lineTo(rad * 0.75, -rad * 1.33);
  ctx.lineTo(rad * 0.25, -rad * 1.24);
  ctx.fill();
  ctx.restore();
}

function drawAnimal(ctx, r, a, u, t){
  const v = r.view;
  const p0 = toScreen(r, a.x, a.z);
  const p = { x: p0.x * u, y: p0.y * u };
  const rad = BODY_R * v.k * u * 0.95;
  if(a.fall > 0){
    // Gone under: bubbles where it fell, then a head bobs up.
    const k = a.fall / RESPAWN_S;
    if(k < 0.35){
      ctx.globalAlpha = 1 - k / 0.35;
      ctx.save();
      ctx.translate(0, rad * k * 2);
      a.bot ? drawPenguin(ctx, a, p, rad * (1 - k), t) : drawSeal(ctx, a, p, rad * (1 - k), t);
      ctx.restore();
      ctx.globalAlpha = 1;
    } else {
      for(let b = 0; b < 3; b++){
        const bk = (k * 3 + b * 0.33) % 1;
        ctx.globalAlpha = 1 - bk;
        circle(ctx, p.x + (b - 1) * rad * 0.4, p.y - bk * rad * 1.2, rad * 0.14, 'rgba(255,255,255,0.8)');
      }
      ctx.globalAlpha = 1;
    }
    return;
  }
  if(a.ghost > 0 && Math.floor(a.ghost * 10) % 2) ctx.globalAlpha = 0.5;
  a.bot ? drawPenguin(ctx, a, p, rad, t) : drawSeal(ctx, a, p, rad, t);
  ctx.globalAlpha = 1;
}

function drawLabels(ctx, r, u){
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(2.8 * u)}px Nunito, Arial, sans-serif`;
  for(const a of r.animals){
    if(a.bot || a.fall > 0) continue;
    const p = toScreen(r, a.x, a.z);
    const label = r.n > 1 ? `P${a.i + 1} · ${keyLabel(a.keys[0])}` : 'SPACE';
    const x = p.x * u, y = (p.y + 4.4) * u;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(6,22,40,0.6)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x - tw / 2 - 1.6 * u, y - 2 * u, tw + 3.2 * u, 4 * u, 2 * u) : ctx.rect(x - tw / 2 - 1.6 * u, y - 2 * u, tw + 3.2 * u, 4 * u);
    ctx.fill();
    ctx.fillStyle = a.hat;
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
    ctx.strokeStyle = 'rgba(20,30,60,0.8)';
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
  ctx.strokeStyle = 'rgba(20,30,60,0.85)';
  ctx.lineWidth = 2.4 * u;
  ctx.strokeText(text, w / 2, h * 0.3);
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h * 0.3);
  ctx.globalAlpha = 1;
}

function drawScene(ctx, canvas, r, t){
  const w = canvas.width, h = canvas.height, u = h / 100;
  drawSea(ctx, canvas);
  // Rings where things went in.
  ctx.strokeStyle = '#FFFFFF';
  for(const ring of r.rings){
    ring.life -= 0.02;
    if(ring.life <= 0) continue;
    ctx.globalAlpha = ring.life;
    ctx.lineWidth = 0.6 * u;
    const rr = (1 - ring.life) * 12 + 2;
    ctx.beginPath(); ctx.ellipse(ring.x * u, ring.y * u, rr * u, rr * SQUASH * u, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  r.rings = r.rings.filter(ring => ring.life > 0);
  for(const c of r.chunks){
    const p = toScreen(r, c.x, c.z);
    ctx.globalAlpha = Math.max(0, c.life);
    ellipse(ctx, p.x * u, p.y * u, c.s * r.view.k * u, c.s * r.view.k * SQUASH * u, '#F4FBFF');
  }
  ctx.globalAlpha = 1;
  drawFloe(ctx, r, u);
  const v = r.view;
  for(const f of r.fish){
    const p = toScreen(r, f.x, f.z);
    const pop = Math.min(1, (r.t - f.born) * 4);
    drawFish(ctx, p.x * u, (p.y - 1 - Math.abs(Math.sin(r.t * 5 + f.x)) * 0.8) * u, 1.6 * v.k * u * pop, f.gold, r.t + f.x);
  }
  // Back to front, so nearer animals overlap the ones behind.
  const order = r.animals.slice().sort((a, b) => a.z - b.z);
  for(const a of order){
    const p0 = toScreen(r, a.x, a.z);
    drawAim(ctx, a, { x: p0.x * u, y: p0.y * u }, BODY_R * v.k * u * 0.95, u, r);
  }
  for(const a of order) drawAnimal(ctx, r, a, u, t);
  drawLabels(ctx, r, u);
  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    circle(ctx, p.x * u, p.y * u, p.size * u, p.color);
  }
  ctx.globalAlpha = 1;
  drawFloats(ctx, r, u);
  if(r.goMs > 0) drawBanner(ctx, w, h, 'GO!', '#7CFF8A', r.goMs / 900);
  if(r.meltBanner > 0) drawBanner(ctx, w, h, 'MELTDOWN!', '#FF8A5B', r.meltBanner / 1600);
}

function renderSealCanvas(now = performance.now()){
  const canvas = sealCanvasResizer.getCanvas();
  const ctx = sealCanvasResizer.getContext();
  if(!canvas || !ctx || !canvas.width || !round) return;
  drawScene(ctx, canvas, round, now / 1000);
}

// Between turns: the floe with this many seals and their penguins,
// sitting still. One frame.
function renderSealIdle(){
  const canvas = sealCanvasResizer.getCanvas();
  const ctx = sealCanvasResizer.getContext();
  if(!canvas || !ctx || !canvas.width) return;
  const worldW = canvas.width / canvas.height * 100;
  const n = players();
  const still = {
    n, worldW, view: viewOf(worldW), animals: makeAnimals(n),
    fish: [{ x: -12, z: 10, gold: false, born: -9 }, { x: 16, z: -14, gold: true, born: -9 }],
    floats: [], rings: [], chunks: [], t: 1.2, floeR: FLOE_R0, meltdown: false, goMs: 0, meltBanner: 0
  };
  still.animals.forEach(a => { a.cool = 0; });
  const keep = particles;
  particles = [];
  drawScene(ctx, canvas, still, 1.2);
  particles = keep;
}

/* =========================================================
   END OF A TURN / THE GAME
========================================================= */
export function cancelSealRound(){
  if(state.sealRoundRAF) cancelAnimationFrame(state.sealRoundRAF);
  state.sealRoundRAF = null;
  const ready = document.getElementById('sealReady');
  if(ready && !ready.classList.contains('hidden')){
    showSealReady(false);
    const begin = document.getElementById('sealBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
  if(state.sealRoundActive){
    state.sealRoundActive = false;
    const playArea = document.getElementById('sealPlayArea');
    if(playArea) playArea.classList.add('idle');
    const hint = document.getElementById('sealHint');
    if(hint) hint.classList.add('hidden');
    renderSealIdle();
    const begin = document.getElementById('sealBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
}

function finishSealRound(){
  state.sealRoundActive = false;
  state.sealRoundRAF = null;
  document.getElementById('sealPlayArea').classList.add('idle');
  document.getElementById('sealHint').classList.add('hidden');
  const team = state.sealTeams[state.sealCurrentTeam];
  team.total += state.sealScore;
  state.sealTurnsPlayed++;
  renderSealScoreboard();
  renderSealIdle();

  showTurnResultModal('sealNextTeamBtn', { teams: state.sealTeams, currentTeamIndex: state.sealCurrentTeam }).then(() => {
    if(state.sealTurnsPlayed >= gameTurns('seal')){ endSealGame(); return; }
    state.sealCurrentTeam = (state.sealCurrentTeam + 1) % state.sealTeams.length;
    renderSealScoreboard();
    renderSealTurnBanner();
    document.getElementById('sealBeginTurnBtn').disabled = false;
    document.getElementById('sealTimeDisplay').textContent = '--';
    setTimerFill(document.getElementById('sealTimerFill'), 1);
  });
}

function endSealGame(){
  const winnerText = finishTeamGame({ prefix: 'seal', teams: state.sealTeams, hasTimerHud: true, setPlayAreaIdle: true });
  document.getElementById('sealTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* =========================================================
   TEST HOOKS (nothing in the app calls these)
========================================================= */
export function debugSealInternals(){
  return {
    active: state.sealRoundActive,
    elapsed: round ? round.elapsed : 0,
    score: round ? round.score : 0,
    floeR: round ? round.floeR : FLOE_R0,
    meltdown: round ? round.meltdown : false,
    fish: round ? round.fish.length : 0,
    animals: round ? round.animals.map(a => ({ bot: a.bot, x: a.x, z: a.z, vx: a.vx, vz: a.vz, falling: a.fall > 0, score: a.score, aim: a.aim })) : []
  };
}
// Lines a penguin up right in front of player pi's seal, its arrow
// pointing at it, by the edge: one dash knocks it in.
export function debugSealSetUpKnock(pi){
  if(!round) return;
  const a = round.animals[pi];
  const bot = round.animals.find(o => o.bot);
  const R = round.floeR;
  round.fish = [];
  a.x = R - 12; a.z = 0; a.vx = a.vz = 0; a.aim = 0; a.cool = 0; a.ghost = 0;
  bot.x = R - 3.5; bot.z = 0; bot.vx = bot.vz = 0; bot.ghost = 0; bot.botThink = 99; bot.cool = 9;
  round.animals.forEach(o => { if(o !== a && o !== bot && o.fall === 0){ o.x = -R * 0.5; o.z = (o.i - 2) * 9; o.vx = o.vz = 0; o.botThink = 99; } });
}
// Puts a fish under player pi's seal.
export function debugSealFishUnder(pi, gold = false){
  if(!round) return;
  const a = round.animals[pi];
  round.fish.push({ x: a.x, z: a.z, gold, born: round.t });
}
export function debugSealSkip(ms){ if(round) round.elapsed += ms; }
// Sends player pi's seal sliding hard at the edge on its own (nobody
// bumped it): the snowbank should bounce it back.
export function debugSealSlideOff(pi){
  if(!round) return;
  const a = round.animals[pi];
  round.animals.forEach(o => { if(o !== a){ o.botThink = 99; o.cool = 9; o.x = -round.floeR * 0.4; o.z = (o.i - 2) * 9; o.vx = o.vz = 0; } });
  round.fish = [];
  round.fishIn = 999;   // and no new fish, so the score can't change by chance
  a.x = round.floeR - 9; a.z = 0; a.vz = 0; a.vx = 70; a.lastHitAt = -99; a.ghost = 0;
}

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'seal',
  endGame: endSealGame,
  getTeams: () => state.sealTeams,
  renderScoreboard: renderSealScoreboard,
  cancelRound: cancelSealRound
});

document.getElementById('sealBackBtn').addEventListener('click', () => goToStage(25));
// A "Next" button's handler lives in the file for the stage it goes TO.
document.getElementById('cakeNextStageBtn').addEventListener('click', () => goToStage(26));
