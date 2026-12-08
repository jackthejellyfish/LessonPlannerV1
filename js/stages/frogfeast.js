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
   STAGE 27 — FROG FEAST (added 2026-12-06)
   "Balloon Pop, Whack and Jelly Dance are hits as multiple players can
   play at the same time: get creative and create 2 more games that
   allow multiple players: fun animations, engaging mechanics, silly
   characters."

   1 to 4 hungry frogs sit on lily pads along the bottom of a pond, one
   per player, and bugs buzz across the sky. Each frog's aim swings
   from side to side on its own; a player has ONE button (their key, or
   a tap anywhere in their part of the board), and pressing it flicks
   the frog's tongue out along its aim. Catch a fly (+1), a butterfly
   (+2) or a golden dragonfly (+5). Catch a bee and it stings: -2, and
   the frog is dizzy for a moment. Every bug a frog eats makes it a
   little fatter; every sixth one, it burps. Halfway through comes the
   FLY FRENZY: a swarm crosses the pond. Timing, not mashing: a tongue
   that is already out can't be flicked again until it's back.

   The turn: the teacher picks how many players (between turns), each
   player answers a question (the review mix Zombie Dash and Jelly Dance
   use), "Get ready!", Go, and 30 seconds of feasting. The team scores
   everything its frogs ate.

   Keys, by how many play (so they're spread along the keyboard, one
   child at each): 1 player Space (or A, or Up); 2 players A and L;
   3 players A, G and L; 4 players A, F, J and L. The key shows under
   each frog.

   World units: the canvas is 100 units tall (x runs to w/h*100), so
   everything scales with the board. Performance: the pond (sky, hills,
   water, reeds) is one cached backdrop per canvas size; per frame only
   up to 4 frogs, ~20 bugs, the tongues, a few particles and floating
   words. One loop per round, nothing between turns (a still frame).
========================================================= */
const FROG_ROUND_MS = 30000;
const FROG_MAX_PLAYERS = 4;
const KEYSETS = {
  1: [[' ', 'a', 'arrowup']],
  2: [['a'], ['l']],
  3: [['a'], ['g'], ['l']],
  4: [['a'], ['f'], ['j'], ['l']]
};
const keyLabel = (k) => k === ' ' ? 'SPACE' : k.toUpperCase();
// Frog colours: body, light (belly), dark (legs).
const FROG_LOOKS = [
  ['#5BD15B', '#C9F7A8', '#2F9E3A'],
  ['#FF9F43', '#FFE1B8', '#D9701A'],
  ['#4DA3FF', '#CBE5FF', '#1F6FD1'],
  ['#C77DFF', '#EED8FF', '#8F48D1']
];
const FROG_NAMES = ['Ribbit', 'Croaky', 'Bloop', 'Gulpy'];

const AIM_MAX = 1.15;               // radians either side of straight up
const AIM_PERIOD_S = 2.4;           // one full swing there and back
const TONGUE_MAX = 72;              // world units
const TONGUE_OUT = 270;             // units per second
const TONGUE_BACK = 360;
const DIZZY_MS = 1300;
const BURP_EVERY = 6;

const BUGS = {
  fly:       { pts: 1,  r: 2.4, speed: [15, 24], wobble: 5,   freq: [5, 8],   weight: 0.52 },
  butterfly: { pts: 2,  r: 3.4, speed: [8, 13],  wobble: 7,   freq: [1.4, 2], weight: 0.24 },
  dragon:    { pts: 5,  r: 3.2, speed: [36, 46], wobble: 2.5, freq: [2, 3],   weight: 0.07 },
  bee:       { pts: -2, r: 3,   speed: [13, 19], wobble: 4,   freq: [3, 4],   weight: 0.17 }
};
const BUTTERFLY_COLORS = ['#FF6FB5', '#FFD84D', '#7FE8FF', '#FF9142', '#B98CFF'];
const rand = (a, b) => a + Math.random() * (b - a);

/* =========================================================
   SETUP / TEAMS
========================================================= */
let frogRowColors = [];

renderGameIntro('frogSetup', {
  prefix: 'frog',
  title: 'Frog Feast',
  steps: [
    'The teacher picks 1 to 4 players: one hungry frog each. Each player answers a question.',
    'Your frog’s aim swings from side to side. Press your key (or tap your side of the board) to flick its tongue out and catch a bug.',
    'Catch as many bugs as you can in 30 seconds. Watch out for the bees!'
  ],
  scoring: [
    { swatch: '<span class="frog-legend-swatch fly"></span>', label: 'Fly', points: '+1' },
    { swatch: '<span class="frog-legend-swatch butterfly"></span>', label: 'Butterfly', points: '+2' },
    { swatch: '<span class="frog-legend-swatch dragon"></span>', label: 'Golden dragonfly', points: '+5', tone: 'bonus' },
    { swatch: '<span class="frog-legend-swatch bee"></span>', label: 'Bee: it stings and makes you dizzy', points: '−2', tone: 'bad' }
  ],
  tip: 'Wait for the aim to point at a bug, THEN press. Your tongue has to come back before you can flick it again.'
});

export function renderFrogTeamInputs(count){
  renderTeamSetupRows('frogTeamInputs', 'frogAddTeamBtn', count, frogRowColors, renderFrogTeamInputs);
}
renderFrogTeamInputs(2);
wireAddTeamButton('frogTeamInputs', 'frogAddTeamBtn', renderFrogTeamInputs);

document.getElementById('frogStartBtn').addEventListener('click', () => {
  state.frogTeams = readTeamsFromSetup('frog', frogRowColors);
  state.frogCurrentTeam = 0;
  state.frogTurnsPlayed = 0;
  state.frogQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds('frog', state.frogTeams.length));
  state.frogQuestionsAsked = 0;
  showFrogReady(false);
  syncPlayerPicker();
  showGameScreen('frog');
  renderFrogScoreboard();
  renderFrogTurnBanner();
  resizeFrogCanvas();
  renderFrogIdle();
});

function renderFrogScoreboard(){
  renderTeamScoreboard('frogTeamList', state.frogTeams, state.frogCurrentTeam);
}
function renderFrogTurnBanner(){
  renderTurnBanner('frog', state.frogTeams[state.frogCurrentTeam], state.frogTurnsPlayed + 1);
}

/* ---- The teacher's player picker (shown between turns) ---- */
function players(){ return Math.max(1, Math.min(FROG_MAX_PLAYERS, state.frogPlayers || 1)); }
function syncPlayerPicker(){
  document.querySelectorAll('#frogPlayers [data-players]').forEach(btn => {
    const on = Number(btn.dataset.players) === players();
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
document.getElementById('frogPlayers').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-players]');
  if(!btn || state.frogRoundActive) return;
  state.frogPlayers = Number(btn.dataset.players);
  syncPlayerPicker();
  renderFrogIdle();
});

/* =========================================================
   QUESTIONS + TURN FLOW
========================================================= */
function nextFrogQuestion(){
  if(state.frogQuestionsAsked >= state.frogQuestionOrder.length){
    state.frogQuestionOrder = state.frogQuestionOrder.concat(pickQuestions(ZOMBIE_QUESTIONS));
  }
  const n = state.frogQuestionsAsked++;
  return { q: state.frogQuestionOrder[n], n };
}
function showFrogReady(on){
  document.getElementById('frogReady').classList.toggle('hidden', !on);
  document.getElementById('frogPlayArea').classList.toggle('ready', on);
  if(on){
    const n = players();
    document.getElementById('frogReadySub').textContent = n > 1
      ? `${n} frogs. Your keys: ${KEYSETS[n].map((k, i) => `P${i + 1} ${keyLabel(k[0])}`).join(', ')}`
      : 'Press Space, or tap the board, to flick the tongue.';
    document.getElementById('frogGoBtn').focus({ preventScroll: true });
  }
}
document.getElementById('frogBeginTurnBtn').addEventListener('click', async () => {
  document.getElementById('frogBeginTurnBtn').disabled = true;
  const count = players();
  for(let i = 0; i < count; i++){
    const { q, n } = nextFrogQuestion();
    await askTeamQuestion(q, bankOf(q), n, { label: count > 1 ? `Player ${i + 1} of ${count}` : '' });
  }
  showFrogReady(true);
});
document.getElementById('frogGoBtn').addEventListener('click', () => {
  if(state.frogRoundActive) return;
  showFrogReady(false);
  startFrogRound();
});

/* =========================================================
   CANVAS + LAYOUT
========================================================= */
const frogCanvasResizer = createCanvasResizer('frogCanvas', 'frogPlayArea', () => {
  if(!state.frogRoundActive) renderFrogIdle();
}, { contextAttributes: { alpha: false } });
function resizeFrogCanvas(){ frogCanvasResizer.resize(); }
export function ensureFrogLayout(){
  if(state.frogTeams.length > 0){ resizeFrogCanvas(); renderFrogIdle(); }
}

const POND_Y = 74;   // where the water starts (world units)
const PAD_Y = 90;    // where the frogs sit

// The frogs, spread evenly along the bottom.
function makeFrogs(n, worldW){
  const laneW = worldW / n;
  const R = Math.min(8.5, laneW * 0.2);
  return Array.from({ length: n }, (_, i) => ({
    i, x: laneW * (i + 0.5), y: PAD_Y, R,
    look: FROG_LOOKS[i], keys: KEYSETS[n][i],
    phase: i * 1.7 + Math.random() * 0.6,
    aim: 0,
    tongue: { st: 'idle', len: 0, ang: 0, bug: null },
    fat: 0, caught: 0, score: 0,
    chewMs: 0, bounce: 0, dizzyMs: 0, blinkAt: performance.now() + rand(800, 3000)
  }));
}

/* =========================================================
   THE ROUND
========================================================= */
let round = null;      // the round in play (or the last one, for the still frame)
let particles = [];

function startFrogRound(){
  cancelFrogRound();
  resizeFrogCanvas();
  const canvas = frogCanvasResizer.getCanvas();
  const worldW = canvas.width / Math.max(1, canvas.height) * 100;
  const n = players();
  round = {
    n, worldW,
    frogs: makeFrogs(n, worldW),
    bugs: [], floats: [],
    elapsed: 0, score: 0,
    nextSpawn: 0,
    frenzyAt: FROG_ROUND_MS * rand(0.5, 0.6), frenzyDone: false, frenzyBanner: 0,
    dragonsAt: [FROG_ROUND_MS * rand(0.22, 0.32), FROG_ROUND_MS * rand(0.72, 0.82)],
    goMs: 900
  };
  particles = [];
  for(let k = 0; k < 3 + n; k++) spawnBug(round, null, rand(0.15, 0.85) * worldW);
  state.frogRoundActive = true;
  state.frogScore = 0;
  document.getElementById('frogScoreDisplay').textContent = '0';
  document.getElementById('frogPlayArea').classList.remove('idle');
  const hint = document.getElementById('frogHint');
  hint.textContent = n > 1
    ? round.frogs.map(f => `P${f.i + 1}: ${keyLabel(f.keys[0])}`).join('  ·  ') + '  ·  or tap your side of the board'
    : 'Space (or tap the board) flicks the tongue · catch the bugs, not the bees!';
  hint.classList.remove('hidden');
  startGameMusic('frog');
  sfxRisingChime([523, 659, 784, 1047]);

  const total = FROG_ROUND_MS / 1000;
  document.getElementById('frogTimeDisplay').textContent = String(total);
  setTimerFill(document.getElementById('frogTimerFill'), 1);
  const updateTimerHud = createTimerHud(document.getElementById('frogTimeDisplay'), document.getElementById('frogTimerFill'), total);
  let last = performance.now();

  function tick(now){
    const dt = Math.min(50, now - last);
    last = now;
    noteFrame();
    stepFrogRound(round, dt, now);
    stepParticles(particles, frameFactor(dt), { gravity: 0.08, dragX: 0.95, dragY: 0.95 });
    renderFrogCanvas(now);
    updateTimerHud(Math.max(0, (FROG_ROUND_MS - round.elapsed) / 1000));
    if(round.elapsed >= FROG_ROUND_MS){ finishFrogRound(); return; }
    state.frogRoundRAF = requestAnimationFrame(tick);
  }
  state.frogRoundRAF = requestAnimationFrame(tick);
}

function pickBugKind(){
  let r = Math.random(), acc = 0;
  for(const kind of ['fly', 'butterfly', 'bee']){
    acc += BUGS[kind].weight / (1 - BUGS.dragon.weight);
    if(r < acc) return kind;
  }
  return 'fly';
}

// A bug comes in from the left or right edge (or, at the start, is
// already somewhere on the board: `x`).
function spawnBug(r, kind, x = null, opts = {}){
  kind = kind || pickBugKind();
  const def = BUGS[kind];
  const dir = opts.dir || (Math.random() < 0.5 ? 1 : -1);
  const baseY = opts.y != null ? opts.y : rand(10, 60);
  r.bugs.push({
    kind, def,
    x: x != null ? x : (dir > 0 ? -6 : r.worldW + 6),
    baseY, y: baseY,
    vx: dir * rand(def.speed[0], def.speed[1]) * (opts.speed || 1),
    phase: Math.random() * Math.PI * 2,
    freq: rand(def.freq[0], def.freq[1]),
    color: BUTTERFLY_COLORS[Math.floor(Math.random() * BUTTERFLY_COLORS.length)],
    caught: null, gone: false
  });
}

function stepFrogRound(r, dt, now){
  const s = dt / 1000;
  r.elapsed += dt;
  if(r.goMs > 0) r.goMs -= dt;
  if(r.frenzyBanner > 0) r.frenzyBanner -= dt;

  // More bugs about with more frogs, and a few more as the time runs out.
  const want = Math.min(20, 4 + r.n * 3 + Math.floor(r.elapsed / 10000));
  const free = r.bugs.filter(b => !b.caught).length;
  if(r.elapsed >= r.nextSpawn && free < want){
    spawnBug(r);
    r.nextSpawn = r.elapsed + rand(260, 520) / Math.sqrt(r.n);
  }
  // Golden dragonflies, twice a round.
  while(r.dragonsAt.length && r.elapsed >= r.dragonsAt[0]){
    r.dragonsAt.shift();
    spawnBug(r, 'dragon', null, { y: rand(18, 45) });
    floatText(r, r.worldW / 2, 24, 'GOLDEN DRAGONFLY!', '#FFD84D', 6);
    beep(1320, 0.1, 'triangle', 0.1);
    beep(1760, 0.14, 'triangle', 0.1, 0.08);
  }
  // FLY FRENZY: a swarm crosses the pond.
  if(!r.frenzyDone && r.elapsed >= r.frenzyAt){
    r.frenzyDone = true;
    r.frenzyBanner = 1600;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const count = 8 + r.n * 3;
    for(let k = 0; k < count; k++){
      spawnBug(r, 'fly', dir > 0 ? -6 - k * 7 : r.worldW + 6 + k * 7, { dir, y: 16 + (k % 5) * 9 + rand(-3, 3), speed: 1.25 });
    }
    sfxRisingChime([392, 523, 659, 784, 1047], { stagger: 0.05 });
  }

  // Bugs fly.
  for(const b of r.bugs){
    if(b.caught) continue;
    b.x += b.vx * s;
    b.y = b.baseY + Math.sin(b.phase + r.elapsed / 1000 * b.freq) * b.def.wobble;
    if((b.vx > 0 && b.x > r.worldW + 10) || (b.vx < 0 && b.x < -10)) b.gone = true;
  }

  // Frogs.
  for(const f of r.frogs){
    const t = f.tongue;
    if(f.dizzyMs > 0) f.dizzyMs -= dt;
    if(f.chewMs > 0) f.chewMs -= dt;
    if(f.bounce > 0) f.bounce = Math.max(0, f.bounce - s * 2.4);
    if(t.st === 'idle') f.aim = AIM_MAX * Math.sin(now / 1000 * (Math.PI * 2 / AIM_PERIOD_S) + f.phase);
    if(t.st === 'out'){
      t.len += TONGUE_OUT * s;
      const tip = tongueTip(f);
      for(const b of r.bugs){
        if(b.caught || b.gone) continue;
        const dx = b.x - tip.x, dy = b.y - tip.y, rr = b.def.r + 2.4;
        if(dx * dx + dy * dy < rr * rr){ catchBug(r, f, b); break; }
      }
      if(t.st === 'out' && (t.len >= TONGUE_MAX || tip.y < 2 || tip.x < 1 || tip.x > r.worldW - 1)) t.st = 'back';
    } else if(t.st === 'back'){
      t.len -= (t.bug ? TONGUE_BACK * 0.85 : TONGUE_BACK) * s;
      if(t.bug){ const tip = tongueTip(f); t.bug.x = tip.x; t.bug.y = tip.y; }
      if(t.len <= 0){
        t.len = 0;
        t.st = 'idle';
        if(t.bug) gulp(r, f, t.bug);
        t.bug = null;
      }
    }
  }
  // Compact out the bugs that have gone (in place, no new array).
  let alive = 0;
  for(let i = 0; i < r.bugs.length; i++){ if(!r.bugs[i].gone) r.bugs[alive++] = r.bugs[i]; }
  r.bugs.length = alive;

  // Floating words.
  let fa = 0;
  for(let i = 0; i < r.floats.length; i++){
    const ft = r.floats[i];
    ft.life -= dt;
    ft.y -= s * 9;
    if(ft.life > 0) r.floats[fa++] = ft;
  }
  r.floats.length = fa;
}

function mouthOf(f){ return { x: f.x, y: f.y - f.R * 0.95 }; }
function tongueTip(f){
  const m = mouthOf(f), a = f.tongue.ang;
  return { x: m.x + Math.sin(a) * f.tongue.len, y: m.y - Math.cos(a) * f.tongue.len };
}

function press(pi){
  if(!state.frogRoundActive || !round) return;
  const f = round.frogs[pi];
  if(!f || f.tongue.st !== 'idle') return;
  if(f.dizzyMs > 0){ beep(180, 0.06, 'square', 0.05); return; }
  f.tongue.st = 'out';
  f.tongue.ang = f.aim;
  f.tongue.len = 0;
  beep(620, 0.05, 'triangle', 0.08);
  beep(940, 0.05, 'triangle', 0.06, 0.04);
}

function catchBug(r, f, b){
  const t = f.tongue;
  t.st = 'back';
  if(b.kind === 'bee'){
    // OUCH: the bee stings and buzzes off; the frog is dizzy.
    b.gone = true;
    f.dizzyMs = DIZZY_MS;
    f.bounce = 1;
    addScore(r, f, b.def.pts);
    floatText(r, b.x, b.y, 'OUCH! −2', '#FF6B6B', 5);
    burst(b.x, b.y, ['#FFD84D', '#2B2B35'], 8);
    beep(220, 0.12, 'sawtooth', 0.08);
    beep(160, 0.18, 'sawtooth', 0.08, 0.1);
    return;
  }
  b.caught = f;
  t.bug = b;
  beep(1200, 0.04, 'square', 0.04);
}

function gulp(r, f, b){
  b.gone = true;
  f.caught++;
  f.fat++;
  f.chewMs = 420;
  f.bounce = 1;
  addScore(r, f, b.def.pts);
  const m = mouthOf(f);
  floatText(r, m.x, m.y - f.R * 1.2, `+${b.def.pts}`, b.kind === 'dragon' ? '#FFD84D' : '#FFFFFF', b.kind === 'dragon' ? 6 : 4.5);
  burst(m.x, m.y - f.R * 0.6, b.kind === 'dragon' ? ['#FFD84D', '#FFF3B0'] : [f.look[1], '#FFFFFF'], b.kind === 'dragon' ? 14 : 6);
  if(b.kind === 'dragon') sfxRisingChime([784, 988, 1175, 1568]);
  else {
    beep(b.kind === 'butterfly' ? 520 : 420, 0.08, 'sine', 0.12);
    beep(300, 0.08, 'sine', 0.1, 0.06);
  }
  if(f.caught % BURP_EVERY === 0){
    floatText(r, m.x, m.y - f.R * 2.6, 'BURP!', f.look[1], 7);
    beep(110, 0.22, 'sawtooth', 0.08, 0.15);
    beep(90, 0.2, 'square', 0.06, 0.28);
  }
}

function addScore(r, f, pts){
  f.score += pts;
  r.score = Math.max(0, r.score + pts);
  state.frogScore = r.score;
  document.getElementById('frogScoreDisplay').textContent = String(r.score);
}

function floatText(r, x, y, text, color, size){
  if(r.floats.length > 12) r.floats.shift();
  r.floats.push({ x, y, text, color, size, life: 900, max: 900 });
}

function burst(x, y, colors, n){
  const count = particleCount(n);
  for(let i = 0; i < count; i++){
    const a = Math.random() * Math.PI * 2, sp = rand(0.25, 0.9);
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.3, size: rand(0.8, 1.6), alpha: 1, decay: 0.03, color: colors[i % colors.length] });
  }
}

/* ---- Input: each player's key, or a tap in their part of the board ---- */
window.addEventListener('keydown', (e) => {
  if(!state.frogRoundActive || !round || e.repeat) return;
  const key = e.key.toLowerCase();
  const pi = round.frogs.findIndex(f => f.keys.includes(key));
  if(pi < 0) return;
  e.preventDefault();
  press(pi);
});
frogCanvasResizer.getCanvas().addEventListener('pointerdown', (e) => {
  if(!state.frogRoundActive || !round) return;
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

// The pond: sky, sun, hills, trees, water, reeds and spare lily pads.
const drawPond = createBackdrop((ctx, w, h) => {
  const u = h / 100;
  const sky = ctx.createLinearGradient(0, 0, 0, POND_Y * u);
  sky.addColorStop(0, '#7DD3FF');
  sky.addColorStop(1, '#E2FBFF');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, POND_Y * u);
  // The sun, with a face.
  const sx = w - 14 * u, sy = 14 * u;
  drawGlow(ctx, sx, sy, 22 * u, '#FFE680', 0.7);
  circle(ctx, sx, sy, 8 * u, '#FFD84D');
  circle(ctx, sx - 2.6 * u, sy - 1.2 * u, 0.9 * u, '#7A4A00');
  circle(ctx, sx + 2.6 * u, sy - 1.2 * u, 0.9 * u, '#7A4A00');
  ctx.strokeStyle = '#7A4A00'; ctx.lineWidth = 0.7 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(sx, sy + 0.8 * u, 3 * u, 0.2, Math.PI - 0.2); ctx.stroke();
  // Clouds.
  for(const [cx, cy, s] of [[0.18, 12, 1], [0.48, 8, 0.8], [0.7, 18, 0.7]]){
    const x = cx * w;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(x, cy * u, 9 * s * u, 3.4 * s * u, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 4 * s * u, cy * u - 1.6 * s * u, 4.5 * s * u, 3.4 * s * u, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 3 * s * u, cy * u - 2.4 * s * u, 5 * s * u, 4 * s * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hills and trees.
  ctx.fillStyle = '#9FE08A';
  ctx.beginPath();
  ctx.moveTo(0, POND_Y * u);
  for(let x = 0; x <= w; x += w / 24) ctx.lineTo(x, (POND_Y - 9 - Math.sin(x / w * 7) * 4) * u);
  ctx.lineTo(w, POND_Y * u);
  ctx.fill();
  for(let k = 0; k < 7; k++){
    const x = (k + 0.5) / 7 * w + Math.sin(k * 3.1) * 4 * u, base = (POND_Y - 6) * u;
    ctx.fillStyle = '#8B5A33'; ctx.fillRect(x - 0.8 * u, base - 7 * u, 1.6 * u, 7 * u);
    circle(ctx, x, base - 10 * u, 5 * u, k % 2 ? '#4FB85C' : '#5CC86A');
  }
  // The water.
  const water = ctx.createLinearGradient(0, POND_Y * u, 0, h);
  water.addColorStop(0, '#4FC3D9');
  water.addColorStop(1, '#2387A8');
  ctx.fillStyle = water;
  ctx.fillRect(0, POND_Y * u, w, h - POND_Y * u);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.5 * u;
  for(let k = 0; k < 14; k++){
    const x = ((k * 37) % 100) / 100 * w, y = (POND_Y + 3 + (k * 13) % 22) * u;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 3 * u, y - 1 * u, x + 6 * u, y); ctx.stroke();
  }
  // Reeds and cattails at the edges.
  for(const side of [0, 1]){
    for(let k = 0; k < 5; k++){
      const x = side ? w - (2 + k * 2.4) * u : (2 + k * 2.4) * u, top = (POND_Y - 12 - (k % 3) * 5) * u;
      ctx.strokeStyle = '#3E9E4A'; ctx.lineWidth = 0.9 * u;
      ctx.beginPath(); ctx.moveTo(x, POND_Y * u + 4 * u); ctx.lineTo(x + (side ? -1 : 1) * u, top); ctx.stroke();
      if(k % 2 === 0) ellipse(ctx, x + (side ? -1 : 1) * u, top + 2.5 * u, 1.1 * u, 3 * u, '#8B5A33');
    }
  }
});

function drawLilyPad(ctx, x, y, R){
  ctx.fillStyle = '#2E9E4A';
  ctx.beginPath();
  ctx.ellipse(x, y, R * 2.2, R * 0.6, 0, 0.25, Math.PI * 2 - 0.25);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#45B95C';
  ctx.beginPath();
  ctx.ellipse(x, y - R * 0.08, R * 1.9, R * 0.45, 0, 0.3, Math.PI * 2 - 0.3);
  ctx.lineTo(x, y - R * 0.08);
  ctx.closePath();
  ctx.fill();
}

function drawFrog(ctx, f, u, now, idle){
  const R = f.R * u, x = f.x * u, y = f.y * u;
  const [body, light, dark] = f.look;
  drawLilyPad(ctx, x, y + R * 0.1, R);
  const fat = 1 + Math.min(0.5, f.fat * 0.04);
  const b = f.bounce;
  const sy = 1 - 0.2 * b * Math.cos((1 - b) * 9), sx = 1 + 0.16 * b * Math.cos((1 - b) * 9);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  // Back legs, body, belly, front feet.
  ellipse(ctx, -R * 1.05 * fat, -R * 0.32, R * 0.62, R * 0.42, dark);
  ellipse(ctx, R * 1.05 * fat, -R * 0.32, R * 0.62, R * 0.42, dark);
  ellipse(ctx, 0, -R * 0.8, R * 1.2 * fat, R * 0.98, body);
  ellipse(ctx, 0, -R * 0.55, R * 0.82 * fat, R * 0.58, light);
  ellipse(ctx, -R * 0.5, -R * 0.06, R * 0.32, R * 0.16, dark);
  ellipse(ctx, R * 0.5, -R * 0.06, R * 0.32, R * 0.16, dark);
  // Puffed cheeks while chewing.
  if(f.chewMs > 0){
    const p = Math.sin(f.chewMs / 420 * Math.PI);
    circle(ctx, -R * 0.95, -R * 0.95, R * 0.34 * p + R * 0.05, light);
    circle(ctx, R * 0.95, -R * 0.95, R * 0.34 * p + R * 0.05, light);
  }
  // Eyes, looking where the frog aims.
  const lookX = Math.sin(f.tongue.st === 'idle' ? f.aim : f.tongue.ang) * R * 0.13;
  const lookY = -Math.cos(f.tongue.st === 'idle' ? f.aim : f.tongue.ang) * R * 0.13;
  const blinking = !idle && now >= f.blinkAt && now < f.blinkAt + 130;
  if(now >= f.blinkAt + 130) f.blinkAt = now + rand(1500, 4000);
  for(const side of [-1, 1]){
    const ex = side * R * 0.56, ey = -R * 1.66;
    circle(ctx, ex, ey, R * 0.46, body);
    if(f.dizzyMs > 0){
      ctx.strokeStyle = '#2B2B35'; ctx.lineWidth = R * 0.1; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - R * 0.2, ey - R * 0.2); ctx.lineTo(ex + R * 0.2, ey + R * 0.2);
      ctx.moveTo(ex + R * 0.2, ey - R * 0.2); ctx.lineTo(ex - R * 0.2, ey + R * 0.2);
      ctx.stroke();
    } else if(blinking){
      ctx.strokeStyle = '#2B2B35'; ctx.lineWidth = R * 0.1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - R * 0.24, ey); ctx.lineTo(ex + R * 0.24, ey); ctx.stroke();
    } else {
      circle(ctx, ex, ey, R * 0.34, '#FFFFFF');
      circle(ctx, ex + lookX, ey + lookY, R * 0.17, '#2B2B35');
      circle(ctx, ex + lookX - R * 0.06, ey + lookY - R * 0.06, R * 0.05, '#FFFFFF');
    }
  }
  // Blush and mouth: a big grin, or open while the tongue is out.
  circle(ctx, -R * 0.78, -R * 1.08, R * 0.16, 'rgba(255,120,150,0.55)');
  circle(ctx, R * 0.78, -R * 1.08, R * 0.16, 'rgba(255,120,150,0.55)');
  if(f.tongue.st !== 'idle'){
    ellipse(ctx, 0, -R * 0.98, R * 0.32, R * 0.22, '#6B1F35');
  } else {
    ctx.strokeStyle = '#2B2B35'; ctx.lineWidth = R * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -R * 1.22, R * 0.62, 0.35, Math.PI - 0.35); ctx.stroke();
  }
  ctx.restore();

  // Dizzy stars circling the head.
  if(f.dizzyMs > 0){
    for(let k = 0; k < 3; k++){
      const a = now / 220 + k * Math.PI * 2 / 3;
      drawStar(ctx, x + Math.cos(a) * R * 1.1, y - R * 2.3 + Math.sin(a) * R * 0.3, R * 0.26, '#FFD84D');
    }
  }
}

function drawStar(ctx, x, y, r, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  for(let i = 0; i < 10; i++){
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function drawAim(ctx, f, u){
  if(f.tongue.st !== 'idle' || f.dizzyMs > 0) return;
  const m = mouthOf(f);
  const dx = Math.sin(f.aim), dy = -Math.cos(f.aim);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 0.7 * u;
  ctx.setLineDash([1.6 * u, 1.6 * u]);
  ctx.beginPath();
  ctx.moveTo((m.x + dx * f.R * 1.4) * u, (m.y + dy * f.R * 1.4) * u);
  ctx.lineTo((m.x + dx * 24) * u, (m.y + dy * 24) * u);
  ctx.stroke();
  ctx.setLineDash([]);
  circle(ctx, (m.x + dx * 25.5) * u, (m.y + dy * 25.5) * u, 1.1 * u, f.look[0]);
}

function drawTongue(ctx, f, u){
  if(f.tongue.st === 'idle') return;
  const m = mouthOf(f), tip = tongueTip(f);
  ctx.strokeStyle = '#FF6F91';
  ctx.lineWidth = f.R * 0.26 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(m.x * u, m.y * u);
  ctx.lineTo(tip.x * u, tip.y * u);
  ctx.stroke();
  circle(ctx, tip.x * u, tip.y * u, f.R * 0.24 * u, '#FF4F7B');
}

function drawBug(ctx, b, u, now){
  const x = b.x * u, y = b.y * u, r = b.def.r * u;
  const dir = b.vx >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if(b.kind === 'fly'){
    const flap = 0.4 + 0.6 * Math.abs(Math.sin(now / 22 + b.phase));
    ctx.fillStyle = 'rgba(220,243,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, -r * 0.75, r * 0.55, r * 0.75 * flap, -0.4, 0, Math.PI * 2);
    ctx.ellipse(r * 0.3, -r * 0.8, r * 0.5, r * 0.7 * flap, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ellipse(ctx, 0, 0, r * 1.05, r * 0.72, '#2B2B35');
    circle(ctx, r * 0.85, -r * 0.1, r * 0.48, '#2B2B35');
    circle(ctx, r * 1.05, -r * 0.25, r * 0.22, '#FF5A5A');
  } else if(b.kind === 'butterfly'){
    const flap = 0.3 + 0.7 * Math.abs(Math.sin(now / 90 + b.phase));
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(-r * 0.55 * flap, -r * 0.45, r * 0.75 * flap, r * 0.8, -0.5, 0, Math.PI * 2);
    ctx.ellipse(r * 0.55 * flap, -r * 0.45, r * 0.75 * flap, r * 0.8, 0.5, 0, Math.PI * 2);
    ctx.ellipse(-r * 0.4 * flap, r * 0.45, r * 0.5 * flap, r * 0.55, 0.4, 0, Math.PI * 2);
    ctx.ellipse(r * 0.4 * flap, r * 0.45, r * 0.5 * flap, r * 0.55, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ellipse(ctx, 0, 0, r * 0.18, r * 0.85, '#3A2A50');
    ctx.strokeStyle = '#3A2A50'; ctx.lineWidth = r * 0.08;
    ctx.beginPath(); ctx.moveTo(0, -r * 0.8); ctx.lineTo(-r * 0.3, -r * 1.3); ctx.moveTo(0, -r * 0.8); ctx.lineTo(r * 0.3, -r * 1.3); ctx.stroke();
  } else if(b.kind === 'dragon'){
    ctx.restore();
    drawGlow(ctx, x, y, r * 4.5, '#FFD84D', 0.55);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    const flap = 0.35 + 0.65 * Math.abs(Math.sin(now / 18 + b.phase));
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.1, -r * 0.6, r * 1.2, r * 0.3 * flap + r * 0.05, -0.25, 0, Math.PI * 2);
    ctx.ellipse(r * 0.4, -r * 0.6, r * 1.1, r * 0.28 * flap + r * 0.05, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ellipse(ctx, -r * 0.6, 0, r * 1.5, r * 0.28, '#FFB800');
    circle(ctx, r * 0.9, 0, r * 0.45, '#FFD84D');
    circle(ctx, r * 1.1, -r * 0.15, r * 0.2, '#2B2B35');
  } else {
    // A bee: yellow and black, with a stinger.
    const flap = 0.4 + 0.6 * Math.abs(Math.sin(now / 25 + b.phase));
    ctx.fillStyle = 'rgba(230,248,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.15, -r * 0.85, r * 0.5, r * 0.75 * flap, -0.3, 0, Math.PI * 2);
    ctx.ellipse(r * 0.3, -r * 0.85, r * 0.45, r * 0.7 * flap, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2B2B35';
    ctx.beginPath(); ctx.moveTo(-r * 1.05, 0); ctx.lineTo(-r * 1.55, r * 0.12); ctx.lineTo(-r * 1.05, r * 0.3); ctx.fill();
    ellipse(ctx, 0, 0, r * 1.1, r * 0.78, '#FFD21A');
    ctx.fillStyle = '#2B2B35';
    ctx.fillRect(-r * 0.55, -r * 0.7, r * 0.3, r * 1.4);
    ctx.fillRect(r * 0.05, -r * 0.76, r * 0.3, r * 1.52);
    circle(ctx, r * 0.95, -r * 0.05, r * 0.45, '#2B2B35');
    circle(ctx, r * 1.1, -r * 0.2, r * 0.14, '#FFFFFF');
  }
  ctx.restore();
}

function drawLabels(ctx, frogs, u, n){
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for(const f of frogs){
    const x = f.x * u, y = (PAD_Y + 6.5) * u;
    const label = n > 1 ? `P${f.i + 1} · ${keyLabel(f.keys[0])}` : 'SPACE';
    ctx.font = `800 ${Math.round(3.2 * u)}px Nunito, Arial, sans-serif`;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(6,22,40,0.55)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x - tw / 2 - 2 * u, y - 2.4 * u, tw + 4 * u, 4.8 * u, 2.4 * u) : ctx.rect(x - tw / 2 - 2 * u, y - 2.4 * u, tw + 4 * u, 4.8 * u);
    ctx.fill();
    ctx.fillStyle = f.look[1];
    ctx.fillText(label, x, y + 0.2 * u);
  }
}

function drawFloats(ctx, r, u){
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for(const ft of r.floats){
    const a = Math.min(1, ft.life / 300);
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
  ctx.strokeText(text, w / 2, h * 0.36);
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h * 0.36);
  ctx.globalAlpha = 1;
}

function renderFrogCanvas(now = performance.now()){
  const canvas = frogCanvasResizer.getCanvas();
  const ctx = frogCanvasResizer.getContext();
  if(!canvas || !ctx || !canvas.width || !round) return;
  const w = canvas.width, h = canvas.height, u = h / 100;
  drawPond(ctx, canvas);
  for(const b of round.bugs) drawBug(ctx, b, u, now);
  for(const f of round.frogs){ drawAim(ctx, f, u); }
  for(const f of round.frogs){ drawFrog(ctx, f, u, now, false); drawTongue(ctx, f, u); }
  // A caught bug rides the tongue back in, drawn over it.
  for(const f of round.frogs) if(f.tongue.bug) drawBug(ctx, f.tongue.bug, u, now);
  if(round.n > 1) drawLabels(ctx, round.frogs, u, round.n);
  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    circle(ctx, p.x * u, p.y * u, p.size * u, p.color);
  }
  ctx.globalAlpha = 1;
  drawFloats(ctx, round, u);
  if(round.goMs > 0) drawBanner(ctx, w, h, 'GO!', '#7CFF8A', round.goMs / 900);
  if(round.frenzyBanner > 0) drawBanner(ctx, w, h, 'FLY FRENZY!', '#FFD84D', round.frenzyBanner / 1600);
}

// Between turns: the pond and this many frogs, sitting still, with a
// few bugs about. One frame.
function renderFrogIdle(){
  const canvas = frogCanvasResizer.getCanvas();
  const ctx = frogCanvasResizer.getContext();
  if(!canvas || !ctx || !canvas.width) return;
  const h = canvas.height, u = h / 100;
  const worldW = canvas.width / h * 100;
  const n = players();
  drawPond(ctx, canvas);
  const now = performance.now();
  const decor = [['fly', 0.2, 30], ['butterfly', 0.35, 46], ['bee', 0.66, 26], ['dragon', 0.8, 50], ['fly', 0.52, 18]];
  for(const [kind, fx, y] of decor){
    drawBug(ctx, { kind, def: BUGS[kind], x: fx * worldW, y, vx: fx < 0.5 ? 1 : -1, phase: fx * 9, color: '#FF6FB5' }, u, now);
  }
  const frogs = makeFrogs(n, worldW);
  frogs.forEach(f => { f.aim = 0; drawFrog(ctx, f, u, now, true); });
  if(n > 1) drawLabels(ctx, frogs, u, n);
}

/* =========================================================
   END OF A TURN / THE GAME
========================================================= */
export function cancelFrogRound(){
  if(state.frogRoundRAF) cancelAnimationFrame(state.frogRoundRAF);
  state.frogRoundRAF = null;
  // Leaving at "Get ready!": the questions were answered, so the same
  // team starts again from Begin turn.
  const ready = document.getElementById('frogReady');
  if(ready && !ready.classList.contains('hidden')){
    showFrogReady(false);
    const begin = document.getElementById('frogBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
  if(state.frogRoundActive){
    state.frogRoundActive = false;
    const playArea = document.getElementById('frogPlayArea');
    if(playArea) playArea.classList.add('idle');
    const hint = document.getElementById('frogHint');
    if(hint) hint.classList.add('hidden');
    renderFrogIdle();
    const begin = document.getElementById('frogBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
}

function finishFrogRound(){
  state.frogRoundActive = false;
  state.frogRoundRAF = null;
  document.getElementById('frogPlayArea').classList.add('idle');
  document.getElementById('frogHint').classList.add('hidden');
  const team = state.frogTeams[state.frogCurrentTeam];
  team.total += state.frogScore;
  state.frogTurnsPlayed++;
  renderFrogScoreboard();
  renderFrogIdle();

  showTurnResultModal('frogNextTeamBtn', { teams: state.frogTeams, currentTeamIndex: state.frogCurrentTeam }).then(() => {
    if(state.frogTurnsPlayed >= gameTurns('frog')){ endFrogGame(); return; }
    state.frogCurrentTeam = (state.frogCurrentTeam + 1) % state.frogTeams.length;
    renderFrogScoreboard();
    renderFrogTurnBanner();
    document.getElementById('frogBeginTurnBtn').disabled = false;
    document.getElementById('frogTimeDisplay').textContent = '--';
    setTimerFill(document.getElementById('frogTimerFill'), 1);
  });
}

function endFrogGame(){
  const winnerText = finishTeamGame({ prefix: 'frog', teams: state.frogTeams, hasTimerHud: true, setPlayAreaIdle: true });
  document.getElementById('frogTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* =========================================================
   TEST HOOKS (nothing in the app calls these)
========================================================= */
export function debugFrogInternals(){
  return {
    active: state.frogRoundActive,
    elapsed: round ? round.elapsed : 0,
    score: round ? round.score : 0,
    bugs: round ? round.bugs.length : 0,
    frenzy: round ? round.frenzyDone : false,
    frogs: round ? round.frogs.map(f => ({ score: f.score, caught: f.caught, tongue: f.tongue.st, aim: f.aim, dizzy: f.dizzyMs > 0 })) : []
  };
}
// Puts a fly right in front of a frog's tongue (so a test can see a catch).
export function debugFrogBugInFront(pi){
  if(!round) return;
  const f = round.frogs[pi];
  const m = mouthOf(f);
  spawnBug(round, 'fly', m.x + Math.sin(f.aim) * 20, { y: m.y - Math.cos(f.aim) * 20, speed: 0.001 });
}
// Runs the round's clock on (a test needn't wait 30 seconds).
export function debugFrogSkip(ms){ if(round) round.elapsed += ms; }

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'frog',
  endGame: endFrogGame,
  getTeams: () => state.frogTeams,
  renderScoreboard: renderFrogScoreboard,
  cancelRound: cancelFrogRound
});

document.getElementById('frogBackBtn').addEventListener('click', () => goToStage(23));
// A "Next" button's handler lives in the file for the stage it goes TO.
document.getElementById('sledNextStageBtn').addEventListener('click', () => goToStage(24));
