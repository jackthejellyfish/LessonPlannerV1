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
import { createBackdrop } from '../canvasGlow.js';
import { stepParticles, frameFactor } from '../canvasEffects.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { createTimerHud, setTimerFill } from '../hud.js';
import { particleCount, noteFrame } from '../quality.js';
import { startGameMusic } from '../music.js';

/* =========================================================
   STAGE 28 — CAKE TOWER (added 2026-12-06)
   The second of the two new games for several players at once (see
   Frog Feast, js/stages/frogfeast.js, for the request).

   Each player has a tower of cake, and a jelly chef with a propeller
   hat flying back and forth above it, holding the next layer. Each
   player has ONE button (their key, or a tap in their part of the
   board): press it to drop the layer. Whatever hangs over the edge of
   the layer below is chopped off and tumbles away, so the next layer is
   narrower; land it right on top (a PERFECT) and nothing is lost, and
   three perfects in a row make the layer grow back. Miss the tower
   altogether and it's a SPLAT. Every layer is a point (a perfect is
   two); a layer too thin to build on means the cake is finished: the
   chef pops a cherry on top, SERVED! (+3), and a fresh cake starts.
   The chef flies faster with every layer. 30 seconds a turn.

   No reward for spamming (2026-12-11: "students were spamming and it
   seemed to reward them"). Hammering the button dropped layers anywhere:
   each still scored, the cake got thin fast and was SERVED (+3) sooner,
   and a SPLAT cost nothing. Now:
   - a press while the layer is still falling or the chef is fetching the
     next one makes the chef DIZZY (TOO FAST!) for DIZZY_MS: no drop;
   - a SLOPPY layer (more than a third chopped off) scores 0;
   - SERVED is worth a point for every SERVE_PER layers of the cake, so a
     tall careful cake pays and a quick thin one hardly does;
   - a SPLAT costs a point (the turn's score never goes below 0).

   The turn, the keys and the questions work as in Frog Feast: the
   teacher picks 1-4 players between turns, each answers a question,
   "Get ready!", Go. Keys: 1 player Space (or A, or Up); 2 players A
   and L; 3 players A, G, L; 4 players A, F, J, L.

   World units: the canvas is 100 units tall. A tall tower scrolls
   down (each player's own camera) so the top stays in view.
   Performance: the bakery backdrop is cached; per frame the visible
   layers (rectangles), up to 4 chefs, chopped-off pieces and a few
   particles.
========================================================= */
const CAKE_ROUND_MS = 30000;
const CAKE_MAX_PLAYERS = 4;
const KEYSETS = {
  1: [[' ', 'a', 'arrowup']],
  2: [['a'], ['l']],
  3: [['a'], ['g'], ['l']],
  4: [['a'], ['f'], ['j'], ['l']]
};
const keyLabel = (k) => k === ' ' ? 'SPACE' : k.toUpperCase();
// The chefs' jelly colours: body, light.
const CHEF_LOOKS = [['#B7A4E6', '#E3DAFA'], ['#FF8FD8', '#FFD1F0'], ['#6FE0FF', '#CFF6FF'], ['#FFC94D', '#FFEBB0']];
const FLAVOURS = ['#FF8FB1', '#8B5A3C', '#9EE6C0', '#FFE066', '#A9B8FF', '#FFB066', '#F7D58B'];

const BASE_Y = 93;          // the top of the plate (world units)
const LH = 6;               // a layer's height
const HOLD_GAP = 15;        // how far above the tower the chef carries the next layer
const PERFECT_TOL = 1.1;    // this close (world units) counts as dead on
const SERVE_BELOW = 3.5;    // a layer this thin finishes the cake
const GRAVITY = 420;        // units/s² for a dropped layer
const DIZZY_MS = 1300;      // a press too early: the chef is dizzy this long
const NEAT_KEEP = 0.66;     // a layer keeping less of its width than this is SLOPPY: 0 points
const SERVE_PER = 3;        // SERVED: +1 for every this many layers in the cake
const SPLAT_PTS = -1;
const rand = (a, b) => a + Math.random() * (b - a);

/* =========================================================
   SETUP / TEAMS
========================================================= */
let cakeRowColors = [];

renderGameIntro('cakeSetup', {
  prefix: 'cake',
  title: 'Cake Tower',
  steps: [
    'The teacher picks 1 to 4 players: a cake and a flying jelly chef each. Each player answers a question.',
    'Your chef flies back and forth with the next layer. Press your key (or tap your side of the board) to drop it on your cake.',
    'Anything hanging over the edge gets chopped off, so line it up! Build as high as you can in 30 seconds.'
  ],
  scoring: [
    { swatch: '<span class="cake-legend-swatch layer"></span>', label: 'A neat layer', points: '+1' },
    { swatch: '<span class="cake-legend-swatch perfect"></span>', label: 'PERFECT: right on top', points: '+2', tone: 'bonus' },
    { swatch: '<span class="cake-legend-swatch cherry"></span>', label: `Cake SERVED: +1 for every ${SERVE_PER} layers`, points: '+1 to +5', tone: 'bonus' },
    { swatch: '<span class="cake-legend-swatch splat"></span>', label: 'SPLAT: missed the cake (a sloppy layer scores 0)', points: `${SPLAT_PTS}`, tone: 'bad' }
  ],
  tip: 'Wait for your chef! Press too fast and the chef gets dizzy.'
});

export function renderCakeTeamInputs(count){
  renderTeamSetupRows('cakeTeamInputs', 'cakeAddTeamBtn', count, cakeRowColors, renderCakeTeamInputs);
}
renderCakeTeamInputs(2);
wireAddTeamButton('cakeTeamInputs', 'cakeAddTeamBtn', renderCakeTeamInputs);

document.getElementById('cakeStartBtn').addEventListener('click', () => {
  state.cakeTeams = readTeamsFromSetup('cake', cakeRowColors);
  state.cakeCurrentTeam = 0;
  state.cakeTurnsPlayed = 0;
  state.cakeQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds('cake', state.cakeTeams.length));
  state.cakeQuestionsAsked = 0;
  showCakeReady(false);
  syncPlayerPicker();
  showGameScreen('cake');
  renderCakeScoreboard();
  renderCakeTurnBanner();
  resizeCakeCanvas();
  renderCakeIdle();
});

function renderCakeScoreboard(){
  renderTeamScoreboard('cakeTeamList', state.cakeTeams, state.cakeCurrentTeam);
}
function renderCakeTurnBanner(){
  renderTurnBanner('cake', state.cakeTeams[state.cakeCurrentTeam], state.cakeTurnsPlayed + 1);
}

function players(){ return Math.max(1, Math.min(CAKE_MAX_PLAYERS, state.cakePlayers || 1)); }
function syncPlayerPicker(){
  document.querySelectorAll('#cakePlayers [data-players]').forEach(btn => {
    const on = Number(btn.dataset.players) === players();
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
document.getElementById('cakePlayers').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-players]');
  if(!btn || state.cakeRoundActive) return;
  state.cakePlayers = Number(btn.dataset.players);
  syncPlayerPicker();
  renderCakeIdle();
});

/* =========================================================
   QUESTIONS + TURN FLOW
========================================================= */
function nextCakeQuestion(){
  if(state.cakeQuestionsAsked >= state.cakeQuestionOrder.length){
    state.cakeQuestionOrder = state.cakeQuestionOrder.concat(pickQuestions(ZOMBIE_QUESTIONS));
  }
  const n = state.cakeQuestionsAsked++;
  return { q: state.cakeQuestionOrder[n], n };
}
function showCakeReady(on){
  document.getElementById('cakeReady').classList.toggle('hidden', !on);
  document.getElementById('cakePlayArea').classList.toggle('ready', on);
  if(on){
    const n = players();
    document.getElementById('cakeReadySub').textContent = n > 1
      ? `${n} cakes. Your keys: ${KEYSETS[n].map((k, i) => `P${i + 1} ${keyLabel(k[0])}`).join(', ')}`
      : 'Press Space, or tap the board, to drop each layer.';
    document.getElementById('cakeGoBtn').focus({ preventScroll: true });
  }
}
document.getElementById('cakeBeginTurnBtn').addEventListener('click', async () => {
  document.getElementById('cakeBeginTurnBtn').disabled = true;
  const count = players();
  for(let i = 0; i < count; i++){
    const { q, n } = nextCakeQuestion();
    await askTeamQuestion(q, bankOf(q), n, { label: count > 1 ? `Player ${i + 1} of ${count}` : '' });
  }
  showCakeReady(true);
});
document.getElementById('cakeGoBtn').addEventListener('click', () => {
  if(state.cakeRoundActive) return;
  showCakeReady(false);
  startCakeRound();
});

/* =========================================================
   CANVAS + THE TOWERS
========================================================= */
const cakeCanvasResizer = createCanvasResizer('cakeCanvas', 'cakePlayArea', () => {
  if(!state.cakeRoundActive) renderCakeIdle();
}, { contextAttributes: { alpha: false } });
function resizeCakeCanvas(){ cakeCanvasResizer.resize(); }
export function ensureCakeLayout(){
  if(state.cakeTeams.length > 0){ resizeCakeCanvas(); renderCakeIdle(); }
}

function baseWidth(laneW){ return Math.min(laneW * 0.56, 36); }

function makeLanes(n, worldW){
  const laneW = worldW / n;
  return Array.from({ length: n }, (_, i) => {
    const lane = {
      i, laneW, cx: laneW * (i + 0.5), keys: KEYSETS[n][i], look: CHEF_LOOKS[i],
      layers: [], cur: null, cam: 0, speed: 30, perfectRun: 0,
      score: 0, layersPlaced: 0, perfects: 0, served: 0, splats: 0,
      mood: 'happy', moodMs: 0, hop: 0, servedMs: 0, flavour: i * 2, dizzyMs: 0, dizzies: 0, cakeLayers: 0
    };
    newCake(lane);
    return lane;
  });
}

// A fresh cake: one sponge layer on the plate, and the chef fetches the next.
function newCake(lane){
  lane.layers = [{ x: lane.cx, w: baseWidth(lane.laneW), color: '#F7D58B', landed: -9999 }];
  lane.speed = 30 + lane.served * 5;
  lane.perfectRun = 0;
  lane.cakeLayers = 0;
  nextLayer(lane, 0);
}
const towerTop = (lane) => BASE_Y - lane.layers.length * LH;
const topLayer = (lane) => lane.layers[lane.layers.length - 1];

function nextLayer(lane, delayMs){
  const top = topLayer(lane);
  lane.flavour = (lane.flavour + 1) % FLAVOURS.length;
  lane.cur = {
    x: lane.cx + (Math.random() < 0.5 ? -1 : 1) * lane.laneW * 0.3,
    w: top.w, color: FLAVOURS[lane.flavour],
    dir: Math.random() < 0.5 ? 1 : -1,
    st: delayMs > 0 ? 'reload' : 'hold', reloadMs: delayMs,
    y: towerTop(lane) - LH - HOLD_GAP, vy: 0
  };
}

/* =========================================================
   THE ROUND
========================================================= */
let round = null;
let particles = [];

function startCakeRound(){
  cancelCakeRound();
  resizeCakeCanvas();
  const canvas = cakeCanvasResizer.getCanvas();
  const worldW = canvas.width / Math.max(1, canvas.height) * 100;
  const n = players();
  round = { n, worldW, lanes: makeLanes(n, worldW), debris: [], floats: [], elapsed: 0, score: 0, goMs: 900 };
  particles = [];
  state.cakeRoundActive = true;
  state.cakeScore = 0;
  document.getElementById('cakeScoreDisplay').textContent = '0';
  document.getElementById('cakePlayArea').classList.remove('idle');
  const hint = document.getElementById('cakeHint');
  hint.textContent = n > 1
    ? round.lanes.map(l => `P${l.i + 1}: ${keyLabel(l.keys[0])}`).join('  ·  ') + '  ·  or tap your side of the board'
    : 'Space (or tap the board) drops the layer · line it up with the one below!';
  hint.classList.remove('hidden');
  startGameMusic('cake');
  sfxRisingChime([523, 659, 784, 1047]);

  const total = CAKE_ROUND_MS / 1000;
  document.getElementById('cakeTimeDisplay').textContent = String(total);
  setTimerFill(document.getElementById('cakeTimerFill'), 1);
  const updateTimerHud = createTimerHud(document.getElementById('cakeTimeDisplay'), document.getElementById('cakeTimerFill'), total);
  let last = performance.now();

  function tick(now){
    const dt = Math.min(50, now - last);
    last = now;
    noteFrame();
    stepCakeRound(round, dt);
    stepParticles(particles, frameFactor(dt), { gravity: 0.1, dragX: 0.95, dragY: 0.96 });
    renderCakeCanvas(now);
    updateTimerHud(Math.max(0, (CAKE_ROUND_MS - round.elapsed) / 1000));
    if(round.elapsed >= CAKE_ROUND_MS){ finishCakeRound(); return; }
    state.cakeRoundRAF = requestAnimationFrame(tick);
  }
  state.cakeRoundRAF = requestAnimationFrame(tick);
}

function stepCakeRound(r, dt){
  const s = dt / 1000;
  r.elapsed += dt;
  if(r.goMs > 0) r.goMs -= dt;
  for(const lane of r.lanes){
    if(lane.moodMs > 0){ lane.moodMs -= dt; if(lane.moodMs <= 0) lane.mood = 'happy'; }
    if(lane.dizzyMs > 0) lane.dizzyMs -= dt;
    if(lane.hop > 0) lane.hop = Math.max(0, lane.hop - s * 2.5);
    // The camera keeps the top of the tower in view.
    const want = Math.max(0, 58 - towerTop(lane));
    lane.cam += (want - lane.cam) * Math.min(1, s * 6);
    if(lane.servedMs > 0){
      lane.servedMs -= dt;
      if(lane.servedMs <= 0) newCake(lane);
      continue;
    }
    const c = lane.cur;
    if(c.st === 'reload'){
      c.reloadMs -= dt;
      if(c.reloadMs <= 0) c.st = 'hold';
    }
    if(c.st === 'hold' || c.st === 'reload'){
      // Back and forth inside the player's part of the board.
      const half = Math.max(0, lane.laneW / 2 - c.w / 2 - 1.5);
      c.x += c.dir * lane.speed * s;
      if(c.x > lane.cx + half){ c.x = lane.cx + half; c.dir = -1; }
      if(c.x < lane.cx - half){ c.x = lane.cx - half; c.dir = 1; }
      c.y = towerTop(lane) - LH - HOLD_GAP;
    } else if(c.st === 'fall'){
      c.vy += GRAVITY * s;
      c.y += c.vy * s;
      if(c.y + LH >= towerTop(lane)) land(r, lane);
    }
  }
  // Chopped-off pieces and splats tumble away.
  let alive = 0;
  for(let i = 0; i < r.debris.length; i++){
    const d = r.debris[i];
    d.vy += GRAVITY * 0.8 * s;
    d.y += d.vy * s;
    d.x += d.vx * s;
    d.rot += d.vr * s;
    // On the counter: a splat.
    if(d.y + d.cam > 96){
      if(d.splat) burst(d.x, 96 - d.cam, [d.color, '#FFF6EA'], 12);
      continue;
    }
    r.debris[alive++] = d;
  }
  r.debris.length = alive;
  let fa = 0;
  for(let i = 0; i < r.floats.length; i++){
    const ft = r.floats[i];
    ft.life -= dt;
    ft.y -= s * 8;
    if(ft.life > 0) r.floats[fa++] = ft;
  }
  r.floats.length = fa;
}

function press(pi){
  if(!state.cakeRoundActive || !round) return;
  const lane = round.lanes[pi];
  if(!lane || lane.servedMs > 0) return;
  if(lane.dizzyMs > 0) return;
  // Too early (the last layer still falling, or the chef still fetching
  // the next): the chef gets dizzy and can't drop for a moment.
  if(lane.cur.st !== 'hold'){
    lane.dizzyMs = DIZZY_MS;
    lane.dizzies++;
    lane.mood = 'dizzy'; lane.moodMs = DIZZY_MS;
    floatText(round, lane.cx, towerTop(lane) - LH - HOLD_GAP - 10, 'TOO FAST!', '#FFB04D', 4.5);
    beep(240, 0.12, 'square', 0.05);
    beep(200, 0.14, 'square', 0.045, 0.1);
    return;
  }
  lane.cur.st = 'fall';
  lane.cur.vy = 20;
  beep(700, 0.05, 'triangle', 0.07);
}

function land(r, lane){
  const c = lane.cur, top = topLayer(lane);
  const l1 = c.x - c.w / 2, r1 = c.x + c.w / 2, l2 = top.x - top.w / 2, r2 = top.x + top.w / 2;
  const overlap = Math.min(r1, r2) - Math.max(l1, l2);
  const topY = towerTop(lane);
  if(overlap <= 0.4){
    // SPLAT: it misses the cake and falls to the counter.
    r.debris.push({ x: c.x, y: topY - LH, w: c.w, color: c.color, vx: (c.x > top.x ? 1 : -1) * 8, vy: c.vy * 0.5, rot: 0, vr: (c.x > top.x ? 1 : -1) * 3, cam: lane.cam, splat: true });
    lane.splats++;
    lane.perfectRun = 0;
    lane.mood = 'oops'; lane.moodMs = 900;
    const lost = Math.min(-SPLAT_PTS, lane.score);
    if(lost > 0) addScore(r, lane, -lost);
    floatText(r, lane.cx, topY - 8, lost > 0 ? `SPLAT! -${lost}` : 'SPLAT!', '#FF6B6B', 6);
    beep(160, 0.18, 'sawtooth', 0.08);
    beep(110, 0.22, 'sawtooth', 0.07, 0.12);
    nextLayer(lane, 450);
    return;
  }
  const perfect = Math.abs(c.x - top.x) <= PERFECT_TOL;
  let x = c.x, w = overlap;
  if(perfect){
    x = top.x; w = top.w;
    lane.perfectRun++;
    lane.perfects++;
    // Three perfects in a row: the layer grows back.
    if(lane.perfectRun % 3 === 0) w = Math.min(baseWidth(lane.laneW), w * 1.25 + 1);
  } else {
    lane.perfectRun = 0;
    // The bit hanging over the edge is chopped off.
    const cutLeft = l1 < l2;
    const cutW = c.w - overlap;
    const cutX = cutLeft ? l1 + cutW / 2 : r1 - cutW / 2;
    x = cutLeft ? l2 + overlap / 2 : r2 - overlap / 2;
    if(cutW > 0.3) r.debris.push({ x: cutX, y: topY - LH, w: cutW, color: c.color, vx: (cutLeft ? -1 : 1) * rand(6, 12), vy: 0, rot: 0, vr: (cutLeft ? -1 : 1) * rand(2, 4), cam: lane.cam, splat: false });
  }
  lane.layers.push({ x, w, color: c.color, landed: r.elapsed });
  lane.layersPlaced++;
  lane.cakeLayers++;
  lane.speed = Math.min(85, lane.speed * 1.055);
  lane.hop = 1;
  const sloppy = !perfect && w < c.w * NEAT_KEEP;
  if(sloppy) lane.sloppy = (lane.sloppy || 0) + 1;
  const pts = perfect ? 2 : sloppy ? 0 : 1;
  if(pts) addScore(r, lane, pts);
  const ty = towerTop(lane);
  if(perfect){
    lane.mood = 'wow'; lane.moodMs = 800;
    floatText(r, x, ty - 4, lane.perfectRun >= 3 && lane.perfectRun % 3 === 0 ? 'PERFECT! BIGGER!' : 'PERFECT! +2', '#FFD84D', 5);
    burst(x, ty, ['#FFD84D', '#FFFFFF', c.color], 10);
    sfxRisingChime([660 + lane.perfectRun * 40, 880 + lane.perfectRun * 40, 1100 + lane.perfectRun * 40], { stagger: 0.04, volume: 0.1 });
  } else if(sloppy){
    floatText(r, x, ty - 4, 'SLOPPY! 0', '#FFB04D', 4.5);
    beep(260, 0.08, 'triangle', 0.08);
  } else {
    floatText(r, x, ty - 4, '+1', '#FFFFFF', 4.5);
    beep(420, 0.06, 'sine', 0.12);
    beep(300, 0.07, 'sine', 0.08, 0.05);
  }
  // Too thin to build on: the cake is SERVED and a new one starts.
  if(w < SERVE_BELOW){
    lane.served++;
    lane.servedMs = 1100;
    const bonus = Math.floor(lane.cakeLayers / SERVE_PER);
    if(bonus) addScore(r, lane, bonus);
    lane.mood = 'wow'; lane.moodMs = 1100;
    floatText(r, x, ty - 12, bonus ? `SERVED! +${bonus}` : 'SERVED!', '#7CFF8A', 6);
    burst(x, ty - 2, ['#FF3B5C', '#7CFF8A', '#FFD84D', '#FFFFFF'], 18);
    sfxRisingChime([523, 659, 784, 1047, 1319], { stagger: 0.06 });
    lane.cur = { ...lane.cur, st: 'served' };
    return;
  }
  nextLayer(lane, 280);
}

function addScore(r, lane, pts){
  lane.score += pts;
  r.score += pts;
  state.cakeScore = r.score;
  document.getElementById('cakeScoreDisplay').textContent = String(r.score);
}
function floatText(r, x, y, text, color, size){
  if(r.floats.length > 12) r.floats.shift();
  r.floats.push({ x, y, text, color, size, life: 950, max: 950 });
}
function burst(x, y, colors, n){
  const count = particleCount(n);
  for(let i = 0; i < count; i++){
    const a = Math.random() * Math.PI * 2, sp = rand(0.3, 1.1);
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6, size: rand(0.8, 1.7), alpha: 1, decay: 0.028, color: colors[i % colors.length] });
  }
}

/* ---- Input ---- */
window.addEventListener('keydown', (e) => {
  if(!state.cakeRoundActive || !round || e.repeat) return;
  const key = e.key.toLowerCase();
  const pi = round.lanes.findIndex(l => l.keys.includes(key));
  if(pi < 0) return;
  e.preventDefault();
  press(pi);
});
cakeCanvasResizer.getCanvas().addEventListener('pointerdown', (e) => {
  if(!state.cakeRoundActive || !round) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const pi = Math.max(0, Math.min(round.n - 1, Math.floor((e.clientX - rect.left) / rect.width * round.n)));
  e.preventDefault();
  press(pi);
});

/* =========================================================
   DRAWING
========================================================= */
function circle(ctx, x, y, r, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
  ctx.fill();
}

// The bakery: a striped wall, a window, bunting, shelves and the counter.
const drawBakery = createBackdrop((ctx, w, h) => {
  const u = h / 100;
  ctx.fillStyle = '#FFEFF4';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#FFE1EB';
  for(let x = 0; x < w; x += 8 * u) ctx.fillRect(x, 0, 4 * u, h);
  // A window with sky.
  const wx = w * 0.5 - 14 * u;
  ctx.fillStyle = '#B9ECFF'; ctx.fillRect(wx, 10 * u, 28 * u, 22 * u);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.ellipse(wx + 9 * u, 18 * u, 5 * u, 2 * u, 0, 0, Math.PI * 2); ctx.ellipse(wx + 19 * u, 25 * u, 4 * u, 1.6 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.4 * u;
  ctx.strokeRect(wx, 10 * u, 28 * u, 22 * u);
  ctx.beginPath(); ctx.moveTo(wx + 14 * u, 10 * u); ctx.lineTo(wx + 14 * u, 32 * u); ctx.moveTo(wx, 21 * u); ctx.lineTo(wx + 28 * u, 21 * u); ctx.stroke();
  // Bunting.
  const colors = ['#FF6FB5', '#FFD84D', '#6FE0FF', '#7CFF8A'];
  for(let k = 0, x = 0; x < w; k++, x += 7 * u){
    ctx.fillStyle = colors[k % 4];
    ctx.beginPath(); ctx.moveTo(x, 2 * u); ctx.lineTo(x + 6 * u, 2 * u); ctx.lineTo(x + 3 * u, 7 * u); ctx.fill();
  }
  // Shelves with cupcakes, at the sides.
  for(const sx of [0.08, 0.92]){
    const x = w * sx;
    ctx.fillStyle = '#C98B4E'; ctx.fillRect(x - 10 * u, 40 * u, 20 * u, 1.6 * u);
    for(let k = -1; k <= 1; k++){
      ctx.fillStyle = '#E8A35A'; ctx.fillRect(x + k * 6 * u - 2 * u, 36 * u, 4 * u, 4 * u);
      circle(ctx, x + k * 6 * u, 35.5 * u, 2.6 * u, colors[(k + 2) % 4]);
      circle(ctx, x + k * 6 * u, 32.8 * u, 0.8 * u, '#FF3B5C');
    }
  }
  // The counter.
  ctx.fillStyle = '#C98B4E'; ctx.fillRect(0, 95 * u, w, 5 * u);
  ctx.fillStyle = '#E0A86A'; ctx.fillRect(0, 94 * u, w, 1.6 * u);
});

function drawLayer(ctx, x, y, w, color, u, squash = 0){
  const hgt = LH * (1 - squash * 0.3);
  const top = y + LH - hgt;
  const X = (x - w / 2) * u, Y = top * u, W = w * u, H = hgt * u;
  ctx.fillStyle = color;
  ctx.fillRect(X, Y, W, H);
  // Cream on top, with drips.
  ctx.fillStyle = '#FFF6EA';
  ctx.fillRect(X, Y, W, H * 0.24);
  const drips = Math.max(1, Math.floor(w / 6));
  for(let k = 0; k < drips; k++){
    const dx = X + (k + 0.5) / drips * W;
    ctx.beginPath();
    ctx.arc(dx, Y + H * 0.24, Math.min(W / drips * 0.32, H * 0.18), 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(X, Y + H * 0.82, W, H * 0.18);
}

function drawPlate(ctx, x, y, w, u){
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(x * u, (y + 0.9) * u, (w / 2 + 5) * u, 1.8 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#D8DFEA';
  ctx.beginPath(); ctx.ellipse(x * u, (y + 1.6) * u, (w / 2 + 3) * u, 0.9 * u, 0, 0, Math.PI * 2); ctx.fill();
}

// The jelly chef: a jelly dome with a chef's hat and a little propeller,
// arms down to the layer it carries.
function drawChef(ctx, lane, x, y, holdW, u, now){
  const [body, light] = lane.look;
  const r = 5.2;
  const hop = Math.sin(lane.hop * Math.PI) * 1.5;
  const bob = Math.sin(now / 260 + lane.i) * 0.6;
  const cy = y - r - 1.6 - hop + bob;
  // Dizzy: the chef sways from side to side.
  if(lane.mood === 'dizzy') x += Math.sin(now / 70) * 1.2;
  // Arms, stretched to the layer's corners (sillier the wider it is).
  if(holdW > 0){
    ctx.strokeStyle = body; ctx.lineWidth = 0.9 * u; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo((x - r * 0.7) * u, cy * u); ctx.quadraticCurveTo((x - holdW / 2) * u, (cy - 1) * u, (x - holdW / 2 + 0.6) * u, (y + 0.4) * u);
    ctx.moveTo((x + r * 0.7) * u, cy * u); ctx.quadraticCurveTo((x + holdW / 2) * u, (cy - 1) * u, (x + holdW / 2 - 0.6) * u, (y + 0.4) * u);
    ctx.stroke();
  }
  // Body: a dome with a wavy hem.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x * u, cy * u, r * u, Math.PI, 0);
  for(let k = 0; k <= 4; k++){
    const hx = x + r - k * (r * 2 / 4);
    ctx.lineTo(hx * u, (cy + (k % 2 ? 1.4 : 0.6)) * u);
  }
  ctx.closePath();
  ctx.fill();
  circle(ctx, (x - r * 0.35) * u, (cy - r * 0.45) * u, r * 0.22 * u, light);
  // Face by mood.
  const ink = '#2B2140';
  ctx.strokeStyle = ink; ctx.lineWidth = 0.45 * u; ctx.lineCap = 'round';
  if(lane.mood === 'dizzy'){
    // Swirly eyes and a wobbly mouth.
    const t = now / 120;
    for(const ex of [x - 1.3, x + 1.3]){
      ctx.beginPath(); ctx.arc(ex * u, (cy - 0.9) * u, 0.75 * u, t, t + Math.PI * 1.5); ctx.stroke();
      circle(ctx, ex * u, (cy - 0.9) * u, 0.22 * u, ink);
    }
    ctx.beginPath();
    ctx.moveTo((x - 1.1) * u, (cy + 0.6) * u);
    ctx.quadraticCurveTo((x - 0.55) * u, (cy + 0.1) * u, x * u, (cy + 0.6) * u);
    ctx.quadraticCurveTo((x + 0.55) * u, (cy + 1.1) * u, (x + 1.1) * u, (cy + 0.6) * u);
    ctx.stroke();
  } else if(lane.mood === 'oops'){
    ctx.beginPath();
    ctx.moveTo((x - 1.8) * u, (cy - 1.2) * u); ctx.lineTo((x - 0.8) * u, (cy - 0.4) * u);
    ctx.moveTo((x - 0.8) * u, (cy - 1.2) * u); ctx.lineTo((x - 1.8) * u, (cy - 0.4) * u);
    ctx.moveTo((x + 0.8) * u, (cy - 1.2) * u); ctx.lineTo((x + 1.8) * u, (cy - 0.4) * u);
    ctx.moveTo((x + 1.8) * u, (cy - 1.2) * u); ctx.lineTo((x + 0.8) * u, (cy - 0.4) * u);
    ctx.stroke();
    circle(ctx, x * u, (cy + 0.6) * u, 0.6 * u, ink);
  } else if(lane.mood === 'wow'){
    // Heart eyes and a huge grin.
    for(const ex of [x - 1.3, x + 1.3]){
      ctx.fillStyle = '#FF3B5C';
      ctx.beginPath();
      ctx.arc((ex - 0.35) * u, (cy - 1) * u, 0.42 * u, Math.PI, 0);
      ctx.arc((ex + 0.35) * u, (cy - 1) * u, 0.42 * u, Math.PI, 0);
      ctx.lineTo(ex * u, (cy - 0.1) * u);
      ctx.fill();
    }
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.arc(x * u, (cy + 0.2) * u, 1.3 * u, 0, Math.PI); ctx.fill();
  } else {
    const look = lane.cur && lane.cur.st === 'hold' ? lane.cur.dir * 0.25 : 0;
    circle(ctx, (x - 1.3 + look) * u, (cy - 0.9) * u, 0.5 * u, ink);
    circle(ctx, (x + 1.3 + look) * u, (cy - 0.9) * u, 0.5 * u, ink);
    ctx.beginPath(); ctx.arc(x * u, (cy + 0.1) * u, 1 * u, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  circle(ctx, (x - 2.4) * u, (cy - 0.1) * u, 0.5 * u, 'rgba(255,110,150,0.5)');
  circle(ctx, (x + 2.4) * u, (cy - 0.1) * u, 0.5 * u, 'rgba(255,110,150,0.5)');
  // Chef's hat and its propeller.
  const hy = cy - r + 0.4;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect((x - 2) * u, (hy - 2.4) * u, 4 * u, 2.6 * u);
  circle(ctx, (x - 1.5) * u, (hy - 3) * u, 1.5 * u, '#FFFFFF');
  circle(ctx, (x + 1.5) * u, (hy - 3) * u, 1.5 * u, '#FFFFFF');
  circle(ctx, x * u, (hy - 3.8) * u, 1.7 * u, '#FFFFFF');
  ctx.fillStyle = '#5B6475';
  ctx.fillRect((x - 0.15) * u, (hy - 6.6) * u, 0.3 * u, 1.4 * u);
  const spin = Math.cos(now / 40 + lane.i);
  ctx.fillStyle = '#FF6F61';
  ctx.beginPath(); ctx.ellipse(x * u, (hy - 6.6) * u, Math.max(0.2, Math.abs(spin) * 3.2) * u, 0.5 * u, 0, 0, Math.PI * 2); ctx.fill();
}

function drawCherry(ctx, x, y, u){
  ctx.strokeStyle = '#3E9E4A'; ctx.lineWidth = 0.4 * u;
  ctx.beginPath(); ctx.moveTo(x * u, (y - 1.4) * u); ctx.quadraticCurveTo((x + 0.6) * u, (y - 3.4) * u, (x + 1.6) * u, (y - 3.6) * u); ctx.stroke();
  circle(ctx, x * u, (y - 0.6) * u, 1.3 * u, '#FF3B5C');
  circle(ctx, (x - 0.4) * u, (y - 1) * u, 0.35 * u, '#FFFFFF');
}

function drawLane(ctx, lane, r, u, now){
  const cam = lane.cam;
  ctx.save();
  ctx.translate(0, cam * u);
  drawPlate(ctx, lane.cx, BASE_Y, baseWidth(lane.laneW), u);
  // Only the layers that can be seen.
  const firstVisible = Math.max(0, Math.floor((BASE_Y + cam - 100) / LH) - 1);
  for(let k = firstVisible; k < lane.layers.length; k++){
    const L = lane.layers[k];
    const y = BASE_Y - (k + 1) * LH;
    const age = r ? r.elapsed - L.landed : 9999;
    const squash = age < 220 ? Math.sin(age / 220 * Math.PI) : 0;
    drawLayer(ctx, L.x, y, L.w, L.color, u, squash);
  }
  const top = topLayer(lane);
  if(lane.servedMs > 0){
    drawCherry(ctx, top.x, towerTop(lane), u);
    drawChef(ctx, lane, top.x, towerTop(lane) - 8, 0, u, now);
  } else if(lane.cur){
    const c = lane.cur;
    const holdY = towerTop(lane) - LH - HOLD_GAP;
    if(c.st === 'hold') drawLayer(ctx, c.x, c.y, c.w, c.color, u);
    if(c.st === 'reload'){
      const k = 1 - Math.max(0, c.reloadMs) / 280;
      drawLayer(ctx, c.x, c.y + (1 - k) * 1.5, c.w * Math.max(0.1, k), c.color, u);
    }
    if(c.st === 'fall') drawLayer(ctx, c.x, c.y, c.w, c.color, u);
    drawChef(ctx, lane, c.x, holdY, c.st === 'fall' ? 0 : c.w, u, now);
  }
  ctx.restore();
}

function drawDebris(ctx, r, u){
  for(const d of r.debris){
    ctx.save();
    ctx.translate(d.x * u, (d.y + d.cam + LH / 2) * u);
    ctx.rotate(d.rot);
    ctx.fillStyle = d.color;
    ctx.fillRect(-d.w / 2 * u, -LH / 2 * u, d.w * u, LH * u);
    ctx.fillStyle = '#FFF6EA';
    ctx.fillRect(-d.w / 2 * u, -LH / 2 * u, d.w * u, LH * 0.24 * u);
    ctx.restore();
  }
}

function drawLaneLabels(ctx, lanes, u, n){
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(3 * u)}px Nunito, Arial, sans-serif`;
  for(const lane of lanes){
    // At the top of each player's part of the board (one player: top left,
    // clear of the hint), so a tall tower is never hidden behind it.
    const label = n > 1 ? `P${lane.i + 1} · ${keyLabel(lane.keys[0])}  ·  ${lane.score}` : `${lane.layersPlaced} layers`;
    const x = (n > 1 ? lane.cx : 14) * u, y = 12 * u;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(58,30,60,0.6)';
    ctx.fillRect(x - tw / 2 - 1.6 * u, y - 2 * u, tw + 3.2 * u, 4 * u);
    ctx.fillStyle = lane.look[1];
    ctx.fillText(label, x, y + 0.2 * u);
  }
  if(n > 1){
    ctx.strokeStyle = 'rgba(160,90,130,0.35)';
    ctx.lineWidth = 0.5 * u;
    ctx.setLineDash([1.5 * u, 1.5 * u]);
    for(let k = 1; k < n; k++){
      const x = lanes[k].cx - lanes[k].laneW / 2;
      ctx.beginPath(); ctx.moveTo(x * u, 8 * u); ctx.lineTo(x * u, 93 * u); ctx.stroke();
    }
    ctx.setLineDash([]);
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
    ctx.strokeStyle = 'rgba(60,20,50,0.8)';
    ctx.lineWidth = ft.size * u * 0.22;
    // Float positions are in the tower's own space: shown with its camera.
    const lane = r.lanes.reduce((best, l) => Math.abs(l.cx - ft.x) < Math.abs(best.cx - ft.x) ? l : best, r.lanes[0]);
    const y = (ft.y + lane.cam) * u;
    ctx.strokeText(ft.text, ft.x * u, y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x * u, y);
  }
  ctx.globalAlpha = 1;
}

function renderCakeCanvas(now = performance.now()){
  const canvas = cakeCanvasResizer.getCanvas();
  const ctx = cakeCanvasResizer.getContext();
  if(!canvas || !ctx || !canvas.width || !round) return;
  const w = canvas.width, h = canvas.height, u = h / 100;
  drawBakery(ctx, canvas);
  for(const lane of round.lanes) drawLane(ctx, lane, round, u, now);
  drawDebris(ctx, round, u);
  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    circle(ctx, p.x * u, p.y * u, p.size * u, p.color);
  }
  ctx.globalAlpha = 1;
  drawLaneLabels(ctx, round.lanes, u, round.n);
  drawFloats(ctx, round, u);
  if(round.goMs > 0){
    const k = round.goMs / 900;
    ctx.globalAlpha = Math.min(1, k * 3);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = `900 ${Math.round(14 * u * (1 + Math.max(0, k - 0.75)))}px Nunito, Arial, sans-serif`;
    ctx.strokeStyle = 'rgba(60,20,50,0.85)'; ctx.lineWidth = 2.4 * u;
    ctx.strokeText('BAKE!', w / 2, h * 0.4);
    ctx.fillStyle = '#FFD84D';
    ctx.fillText('BAKE!', w / 2, h * 0.4);
    ctx.globalAlpha = 1;
  }
}

function renderCakeIdle(){
  const canvas = cakeCanvasResizer.getCanvas();
  const ctx = cakeCanvasResizer.getContext();
  if(!canvas || !ctx || !canvas.width) return;
  const u = canvas.height / 100;
  const worldW = canvas.width / canvas.height * 100;
  const n = players();
  drawBakery(ctx, canvas);
  const lanes = makeLanes(n, worldW);
  // A few layers already on each cake, for show.
  for(const lane of lanes){
    for(let k = 0; k < 3; k++) lane.layers.push({ x: lane.cx + (k - 1) * 0.6, w: topLayer(lane).w - k * 0.8, color: FLAVOURS[(k + lane.i) % FLAVOURS.length], landed: -9999 });
    lane.cur.x = lane.cx;
    lane.cur.st = 'hold';
    lane.cur.y = towerTop(lane) - LH - HOLD_GAP;
    lane.cur.w = topLayer(lane).w;
    drawLane(ctx, lane, null, u, performance.now());
  }
  drawLaneLabels(ctx, lanes, u, n);
}

/* =========================================================
   END OF A TURN / THE GAME
========================================================= */
export function cancelCakeRound(){
  if(state.cakeRoundRAF) cancelAnimationFrame(state.cakeRoundRAF);
  state.cakeRoundRAF = null;
  const ready = document.getElementById('cakeReady');
  if(ready && !ready.classList.contains('hidden')){
    showCakeReady(false);
    const begin = document.getElementById('cakeBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
  if(state.cakeRoundActive){
    state.cakeRoundActive = false;
    const playArea = document.getElementById('cakePlayArea');
    if(playArea) playArea.classList.add('idle');
    const hint = document.getElementById('cakeHint');
    if(hint) hint.classList.add('hidden');
    renderCakeIdle();
    const begin = document.getElementById('cakeBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
}

function finishCakeRound(){
  state.cakeRoundActive = false;
  state.cakeRoundRAF = null;
  document.getElementById('cakePlayArea').classList.add('idle');
  document.getElementById('cakeHint').classList.add('hidden');
  const team = state.cakeTeams[state.cakeCurrentTeam];
  team.total += state.cakeScore;
  state.cakeTurnsPlayed++;
  renderCakeScoreboard();

  showTurnResultModal('cakeNextTeamBtn', { teams: state.cakeTeams, currentTeamIndex: state.cakeCurrentTeam }).then(() => {
    if(state.cakeTurnsPlayed >= gameTurns('cake')){ endCakeGame(); return; }
    state.cakeCurrentTeam = (state.cakeCurrentTeam + 1) % state.cakeTeams.length;
    renderCakeIdle();
    renderCakeScoreboard();
    renderCakeTurnBanner();
    document.getElementById('cakeBeginTurnBtn').disabled = false;
    document.getElementById('cakeTimeDisplay').textContent = '--';
    setTimerFill(document.getElementById('cakeTimerFill'), 1);
  });
}

function endCakeGame(){
  const winnerText = finishTeamGame({ prefix: 'cake', teams: state.cakeTeams, hasTimerHud: true, setPlayAreaIdle: true });
  document.getElementById('cakeTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* =========================================================
   TEST HOOKS (nothing in the app calls these)
========================================================= */
export function debugCakeInternals(){
  return {
    active: state.cakeRoundActive,
    score: round ? round.score : 0,
    lanes: round ? round.lanes.map(l => ({ score: l.score, layers: l.layers.length, placed: l.layersPlaced, perfects: l.perfects, served: l.served, splats: l.splats, dizzy: l.dizzyMs > 0, dizzies: l.dizzies, sloppy: l.sloppy || 0, st: l.cur ? l.cur.st : '', curX: l.cur ? l.cur.x : 0, topX: topLayer(l).x, width: topLayer(l).w })) : []
  };
}
// Lines the next layer up exactly over the tower (so a test can drop a perfect).
export function debugCakeAlign(pi){
  if(!round) return;
  const lane = round.lanes[pi];
  if(lane && lane.cur) lane.cur.x = topLayer(lane).x;
}
export function debugCakeSkip(ms){ if(round) round.elapsed += ms; }
// Drops the next layer dx units off the tower's centre (so a test can see a splat).
export function debugCakeDropAt(pi, dx){
  if(!round) return;
  const lane = round.lanes[pi];
  if(!lane || lane.cur.st !== 'hold') return;
  lane.cur.x = topLayer(lane).x + dx;
  press(pi);
}

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'cake',
  endGame: endCakeGame,
  getTeams: () => state.cakeTeams,
  renderScoreboard: renderCakeScoreboard,
  cancelRound: cancelCakeRound
});

document.getElementById('cakeBackBtn').addEventListener('click', () => goToStage(24));
document.getElementById('frogNextStageBtn').addEventListener('click', () => goToStage(25));
