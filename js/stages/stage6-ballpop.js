import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { startGameMusic } from '../music.js';
import { beep, sfxIncorrect, sfxTimeUp, sfxImpact, sfxRisingChime, sfxBalloonPop } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { POP_QUESTIONS } from '../content/stage6-ballpop.js';
import { createCanvasResizer } from '../canvasGame.js';
import { createBackdrop, drawGlow } from '../canvasGlow.js';
import { createShakeState, triggerShake, applyShake, frameFactor } from '../canvasEffects.js';
import { spawnFloatText, updateFloatTexts, drawFloatTexts } from '../canvasFloatText.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { createTimerHud, setTimerFill } from '../hud.js';
import { particleCount, noteFrame, isLowQuality } from '../quality.js';

/* =========================================================
   STAGE 6 — BALLOON POP
   Rebuilt 2026-11-18 from "Ball Pop" (one DOM ball at a time) into a
   balloon release on a canvas, per classroom feedback asking for balloon
   physics and popping sounds. A team answers a question, then has 10
   seconds to pop as many balloons as they can.

   The physics, in "world units" where the play area is 100 tall and
   100 * aspect wide (so balloons stay round on any screen):
   - buoyancy and air drag: each balloon accelerates upward to its own
     gentle top speed, so they rise at slightly different rates;
   - a breeze: every balloon sways on its own slow sine, and leans the
     way it is drifting;
   - balloons are soft and bump each other apart instead of overlapping;
   - each string is a little damped spring, so it swings and trails
     behind when the balloon changes direction;
   - a pop shoves nearby balloons away (a bomb shoves hard), the
     balloon bursts into rubber shreds that tumble under gravity, and
     its string drops.

   More balloons (2026-12-04): the sky is already full when a turn
   starts and they sometimes come up in bunches. Three new kinds: the
   Clock balloon adds two seconds, the Ice balloon slows everything down
   for a few seconds, and the Giant balloon takes three taps (it shrinks
   each time) and is worth five.

   Players (2026-12-05, like Whack-a-Jelly's lanes): the teacher picks
   how many of the team play at once (1-5, between turns). Each player
   answers a question before the turn, then they all pop together, so
   more players means more balloons in the sky (and more of every
   special kind). The balloons rise faster than before, the idle sky is
   fuller, and the bomb is a real round bomb now, worth -3.

   Performance: the sky is drawn once per canvas size and blitted. The
   balloons are batched by colour: every balloon of one colour is in one
   path, so the whole sky is two fills per colour, one for all the
   highlights and one stroke for all the strings, whatever the count.
   Only the few special balloons draw their markings one by one.
   Between turns nothing animates at all.
========================================================= */
export const POP_ROUND_SECONDS = 10;

const BALLOON_COLORS = ['#FF5A5F', '#3D7BFF', '#2EC27E', '#FFC93C', '#FF6FB5', '#FF9142'];
const GOLD = '#FFC21A';
const RAINBOW = ['#FF5A5F', '#FFC93C', '#2EC27E', '#3D7BFF', '#8B5CF6'];
const MULTI_COLOR = '#8B5CF6';
const BOMB_COLOR = '#2B2B3A';
const CLOCK_COLOR = '#14B8A6';
const ICE_COLOR = '#7DD3FC';
const GIANT_COLOR = '#E11D74';

const LIFT = 32;              // upward acceleration, world units / s^2 (22 until 2026-12-05: "faster balloons")
const DRAG = 1.35;            // so top rise speed is about LIFT / DRAG = 24 / s
const SWAY_ACCEL = 9;
const SIDE_DRAG = 1.6;
const STRING_LEN = 13;
const PUSH_RADIUS = 26;       // how far a pop's shove reaches
// How many fly at once: 16 for one player, 3 more for each extra player
// (28 with five), and a little fewer in lite mode. Affordable since the
// balloons are batched by colour (see renderPopCanvas).
const MAX_ON_SCREEN = 16, PER_PLAYER = 3;
const MAX_ON_SCREEN_LITE = 12, PER_PLAYER_LITE = 2;
const POP_DEFAULT_PLAYERS = 2;

const GEM_COUNT = 3, GEM_POINTS = 3;
const MULTIPLIER_MS = 4000;
const BOMB_PENALTY = 3;       // was 1 (2026-12-05: "a bomb balloon with minus points")
const CLOCK_BONUS_S = 2;
const ICE_MS = 3500, ICE_SLOW = 0.35;   // everything moves at 35% speed
const GIANT_HITS = 3, GIANT_POINTS = 5;

// Colors chosen per team row in the setup screen (index-aligned with the
// input rows) — persists across "+ Add team" re-renders and survives
// until "Start game" reads it into state.popTeams.
let popRowColors = [];

// Builds this stage's two-column setup screen (rules left, teams
// right). MUST run before anything below queries the buttons it
// creates - see js/gameIntro.js for why each stage calls this itself.
renderGameIntro('popSetup', {
  prefix: 'pop',
  title: 'Balloon Pop',
  steps: [
    'Pick how many players (1 to 5). Each player answers a question.',
    'Balloons float up fast from the bottom. Tap them to pop them!',
    'You get 10 seconds together. Highest score wins.'
  ],
  scoring: [
    { swatch: '<span class="pop-legend-swatch balloon"></span>', label: 'Balloon', points: '+1' },
    { swatch: '<span class="pop-legend-swatch gold"></span>', label: 'Gold star balloon', points: '+3', tone: 'bonus' },
    { swatch: '<span class="pop-legend-swatch rainbow"></span>', label: 'Rainbow balloon', points: 'bursts into 4', tone: 'bonus' },
    { swatch: '<span class="pop-legend-swatch multi">&times;2</span>', label: 'Purple &times;2 balloon', points: 'double for 4s', tone: 'bonus' },
    { swatch: '<span class="pop-legend-swatch giant"></span>', label: 'Giant balloon &mdash; tap it 3 times', points: '+5', tone: 'bonus' },
    { swatch: '<span class="pop-legend-swatch clock"></span>', label: 'Clock balloon', points: '+2 seconds', tone: 'bonus' },
    { swatch: '<span class="pop-legend-swatch ice"></span>', label: 'Ice balloon &mdash; everything slows down', points: 'slow for 3s', tone: 'bonus' },
    { swatch: '<span class="pop-legend-swatch bomb"></span>', label: 'Bomb &mdash; don&rsquo;t pop it!', points: '&minus;3', tone: 'bad' }
  ],
  tip: 'Pick how many players before each turn: each one answers a question, then you all pop together. More players, more balloons!'
});

export function renderPopTeamInputs(count){
  renderTeamSetupRows('popTeamInputs', 'popAddTeamBtn', count, popRowColors, renderPopTeamInputs);
}
renderPopTeamInputs(2);
wireAddTeamButton('popTeamInputs', 'popAddTeamBtn', renderPopTeamInputs);

document.getElementById('popStartBtn').addEventListener('click', () => {
  state.popTeams = readTeamsFromSetup('pop', popRowColors);
  state.popCurrentTeam = 0;
  state.popTurnsPlayed = 0;
  state.popQuestionOrder = pickQuestions(POP_QUESTIONS, beginRounds('pop', state.popTeams.length));
  state.popQuestionsAsked = 0;
  showPopReady(false);

  showGameScreen('pop');
  renderPopScoreboard();
  renderPopTurnBanner();
  syncPlayersPicker();
  seedIdleBalloons();
  resizePopCanvas();
});

function renderPopScoreboard(){
  renderTeamScoreboard('popTeamList', state.popTeams, state.popCurrentTeam);
}
function renderPopTurnBanner(){
  renderTurnBanner('pop', state.popTeams[state.popCurrentTeam], state.popTurnsPlayed + 1);
}

/* ---- Players: the teacher's picker on the play area, between turns ---- */
function players(){ return state.popPlayers || POP_DEFAULT_PLAYERS; }
function syncPlayersPicker(){
  document.querySelectorAll('#popPlayers [data-players]').forEach(btn => {
    const on = Number(btn.dataset.players) === players();
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
document.querySelectorAll('#popPlayers [data-players]').forEach(btn => {
  btn.addEventListener('click', () => {
    if(state.popRoundActive) return;
    state.popPlayers = Number(btn.dataset.players);
    syncPlayersPicker();
    // The waiting sky fills up (or thins out) to match.
    seedIdleBalloons();
    renderPopCanvas();
  });
});

// One question per player, as Whack-a-Jelly asks one per lane. They run
// through the deck's picks and pick more once those are used up.
function nextPopQuestion(){
  if(state.popQuestionsAsked >= state.popQuestionOrder.length){
    state.popQuestionOrder = state.popQuestionOrder.concat(pickQuestions(POP_QUESTIONS));
  }
  const n = state.popQuestionsAsked++;
  return { q: state.popQuestionOrder[n], n };
}
async function askPopQuestions(){
  const count = players();
  for(let i = 0; i < count; i++){
    const { q, n } = nextPopQuestion();
    await askTeamQuestion(q, POP_QUESTIONS, n, { label: count > 1 ? `Player ${i + 1} of ${count}` : '' });
  }
}

// With two or more players, "Get ready!" waits for the teacher's Go so
// everyone can get to the board. One player starts straight away.
function showPopReady(on){
  document.getElementById('popReady').classList.toggle('hidden', !on);
  document.getElementById('popPlayArea').classList.toggle('ready', on);
  if(on){
    document.getElementById('popReadySub').textContent = `${players()} players: come to the board!`;
    document.getElementById('popGoBtn').focus({ preventScroll: true });
  }
}

document.getElementById('popBeginTurnBtn').addEventListener('click', beginPopTurn);
async function beginPopTurn(){
  document.getElementById('popBeginTurnBtn').disabled = true;
  await askPopQuestions();
  if(players() > 1) showPopReady(true);
  else startPopRound();
}
document.getElementById('popGoBtn').addEventListener('click', () => {
  if(state.popRoundActive) return;
  showPopReady(false);
  startPopRound();
});

/* =========================================================
   SOUND (the pop itself is sfxBalloonPop in js/audio.js)
========================================================= */
function sfxMultiplier(){
  [520, 660, 830, 1046, 1318].forEach((f, i) => beep(f, 0.1, 'sawtooth', 0.12, i * 0.045));
}

/* =========================================================
   CANVAS (opaque: the sky covers it every frame)
========================================================= */
const popCanvasResizer = createCanvasResizer('popCanvas', 'popPlayArea', () => {
  if(!state.popRoundActive) renderPopCanvas();
}, { contextAttributes: { alpha: false } });
export function resizePopCanvas(){ popCanvasResizer.resize(); }

// World units -> canvas pixels.
function unit(canvas){ return canvas.height / 100; }
function worldWidth(canvas){ return canvas.height > 0 ? 100 * canvas.width / canvas.height : 160; }

// A bright cartoon sky: gradient, a soft sun, a few flat clouds and two
// rolling hills. Static, so it's drawn once per canvas size.
const renderSky = createBackdrop((ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5EB8FF');
  g.addColorStop(0.65, '#A8DBFF');
  g.addColorStop(1, '#E4F5FF');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const u = h / 100;
  const sun = ctx.createRadialGradient(w * 0.86, h * 0.16, 0, w * 0.86, h * 0.16, u * 22);
  sun.addColorStop(0, 'rgba(255,248,214,1)');
  sun.addColorStop(0.35, 'rgba(255,240,180,0.85)');
  sun.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for(const [cx, cy, s] of [[0.14, 0.2, 1], [0.48, 0.12, 0.8], [0.66, 0.34, 0.65], [0.28, 0.46, 0.55]]){
    const x = w * cx, y = h * cy, r = u * 6 * s;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.arc(x + r * 1.1, y + r * 0.25, r * 0.8, 0, Math.PI * 2);
    ctx.arc(x - r * 1.05, y + r * 0.3, r * 0.7, 0, Math.PI * 2);
    ctx.arc(x + r * 0.2, y + r * 0.5, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7FD08A';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.9);
  ctx.quadraticCurveTo(w * 0.25, h * 0.8, w * 0.55, h * 0.92);
  ctx.quadraticCurveTo(w * 0.8, h * 0.84, w, h * 0.9);
  ctx.lineTo(w, h);
  ctx.fill();
  ctx.fillStyle = '#5FBF6E';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.95);
  ctx.quadraticCurveTo(w * 0.4, h * 0.88, w * 0.7, h * 0.97);
  ctx.quadraticCurveTo(w * 0.88, h * 0.93, w, h * 0.96);
  ctx.lineTo(w, h);
  ctx.fill();
});

/* =========================================================
   BALLOONS
========================================================= */
let balloons = [];
let shreds = [];      // rubber bits and dropped strings
let bursts = [];      // the white "pop" star at each pop
let popFloatTexts = [];
let popShake = createShakeState();
let schedule = [];    // { at (ms into round), type } for the special balloons
let nextNormalAt = 0;

// Size, how fast it rises (x LIFT) and colour, per kind; anything left
// out is an ordinary balloon's, a little different each time. Gold
// rises fast (catch it!), bombs drift up with the crowd, the giant is
// slow and big enough to hit three times.
const LOOKS = {
  gold:    { r: 4.4, lift: 1.6, color: GOLD },
  mini:    { r: 4.2 },
  rainbow: { r: 7.6, color: '#FFFFFF' },
  bomb:    { r: 5.6, lift: 0.95, color: BOMB_COLOR },
  multi:   { color: MULTI_COLOR },
  clock:   { r: 6.3, lift: 1.0, color: CLOCK_COLOR },
  ice:     { r: 6.3, lift: 0.95, color: ICE_COLOR },
  giant:   { r: 10.5, lift: 0.55, color: GIANT_COLOR }
};

function makeBalloon(type, x, y, opts = {}){
  const look = LOOKS[type] || {};
  const b = {
    type, x, y,
    vx: opts.vx ?? (Math.random() - 0.5) * 4,
    vy: opts.vy ?? -(6 + Math.random() * 6),
    r: opts.r ?? look.r ?? 6 + Math.random() * 1.3,
    lift: LIFT * (look.lift ?? 0.82 + Math.random() * 0.36),
    color: look.color ?? BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)],
    hp: type === 'giant' ? GIANT_HITS : 1,
    phase: Math.random() * Math.PI * 2,
    swayRate: 0.9 + Math.random() * 0.8,
    tilt: 0,
    // Only the rainbow's mini balloons grow in (they burst out of it).
    // Everything else is drawn full size at once: the idle screen is a
    // single still frame, and a balloon caught at scale 0 left its string
    // hanging in the sky on its own.
    born: type === 'mini' ? performance.now() : -1e9
  };
  // The string's free end, as a damped spring hanging under the knot.
  b.tailX = b.x; b.tailY = b.y + b.r * 1.2 + STRING_LEN;
  b.tailVx = 0; b.tailVy = 0;
  balloons.push(b);
  return b;
}

function spawnFromBottom(type, W, x){
  const r = type === 'giant' ? 11 : 7;
  const at = x ?? r + 2 + Math.random() * (W - 2 * r - 4);
  return makeBalloon(type, Math.max(r + 2, Math.min(W - r - 2, at)), 100 + r + 4);
}
function maxOnScreen(){
  const extra = players() - 1;
  return isLowQuality() ? MAX_ON_SCREEN_LITE + PER_PLAYER_LITE * extra : MAX_ON_SCREEN + PER_PLAYER * extra;
}

// Clock balloons add time; an ice balloon slows everything down.
let bonusMs = 0;
let iceUntil = 0;
function iceActive(){ return performance.now() < iceUntil; }

// The sky while the game waits: as full as a turn starts (more with
// more players), with one of each special kind, so the play area shows
// what's coming. A still picture: nothing moves between turns.
function seedIdleBalloons(){
  balloons = []; shreds = []; bursts = []; popFloatTexts = [];
  fillSky(['gold', 'bomb', 'clock', 'ice', 'multi']);
}

// Spreads `count` balloons across the width at every height, with the
// given special kinds mixed in among the ordinary ones.
function fillSky(specials = []){
  const canvas = popCanvasResizer.getCanvas();
  const W = worldWidth(canvas && canvas.height ? canvas : { width: 160, height: 100 });
  const count = Math.max(specials.length + 4, maxOnScreen() - 3);
  const slots = Array.from({ length: count }, (_, i) => i);
  // The specials take random slots so they're not always on the left.
  const kinds = new Array(count).fill('normal');
  for(const k of specials){
    const free = slots.filter(i => kinds[i] === 'normal');
    kinds[free[Math.floor(Math.random() * free.length)]] = k;
  }
  // Even steps across, and heights stepping by the golden ratio, so they
  // scatter evenly over the sky with no rows or diagonals (a fixed step
  // like 37 lined them up on a slope for some counts).
  const shift = Math.random();
  for(let i = 0; i < count; i++){
    const h = (shift + i * 0.618034) % 1;
    makeBalloon(kinds[i], W * ((i + 0.5) / count) + (Math.random() - 0.5) * 4,
      14 + h * 76, { vy: -(1 + Math.random() * 5) });
  }
}

function stepBalloons(dt, now, W){
  const t = now / 1000;
  for(const b of balloons){
    // Buoyancy and drag (exact for any frame time, so a slow PC rises
    // at the same speed), then the breeze.
    b.vy += -b.lift * dt;
    b.vy *= Math.exp(-DRAG * dt);
    b.vx += Math.sin(t * b.swayRate + b.phase) * SWAY_ACCEL * dt;
    b.vx *= Math.exp(-SIDE_DRAG * dt);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    // Soft walls at the sides.
    if(b.x < b.r){ b.x = b.r; b.vx = Math.abs(b.vx) * 0.5; }
    else if(b.x > W - b.r){ b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
    // Lean the way it's drifting.
    b.tilt += (Math.max(-0.45, Math.min(0.45, b.vx * 0.035)) - b.tilt) * Math.min(1, dt * 6);
  }

  // Balloons are soft: overlapping pairs push apart.
  for(let i = 0; i < balloons.length; i++){
    const a = balloons[i];
    for(let j = i + 1; j < balloons.length; j++){
      const c = balloons[j];
      const dx = c.x - a.x, dy = (c.y - a.y) * 0.9;
      const min = (a.r + c.r) * 0.95;
      const d2 = dx * dx + dy * dy;
      if(d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), push = (min - d) * 6;
      const nx = dx / d, ny = dy / d;
      a.vx -= nx * push * dt * 10; a.vy -= ny * push * dt * 10;
      c.vx += nx * push * dt * 10; c.vy += ny * push * dt * 10;
    }
  }

  // Strings: each free end springs toward its rest spot under the knot.
  const k = 60, damp = Math.exp(-6 * dt);
  for(const b of balloons){
    const knotY = knotOf(b).y;
    const tx = b.x - b.tilt * STRING_LEN * 0.6, ty = knotY + STRING_LEN;
    b.tailVx = (b.tailVx + (tx - b.tailX) * k * dt) * damp;
    b.tailVy = (b.tailVy + (ty - b.tailY) * k * dt) * damp;
    b.tailX += b.tailVx * dt;
    b.tailY += b.tailVy * dt;
  }

  // Floated away off the top.
  balloons = balloons.filter(b => !(b.tailY < -4 && b.y + b.r * 1.2 < -2));
}

// Where the string ties on: under the balloon, swung round by its lean.
function knotOf(b){
  const d = b.r * 1.38;
  return { x: b.x - Math.sin(b.tilt) * d, y: b.y + Math.cos(b.tilt) * d };
}

function shove(x, y, strength){
  for(const b of balloons){
    const dx = b.x - x, dy = b.y - y;
    const d = Math.hypot(dx, dy);
    if(d > PUSH_RADIUS || d < 0.01) continue;
    const f = strength * (1 - d / PUSH_RADIUS);
    b.vx += (dx / d) * f;
    b.vy += (dy / d) * f;
  }
}

/* ---- Popping ---- */
function spawnShreds(b){
  const n = particleCount(b.type === 'bomb' || b.type === 'giant' ? 14 : 9);
  const colors = b.type === 'rainbow' ? RAINBOW : b.type === 'bomb' ? [BOMB_COLOR, '#FF7A3D', '#FFD23F'] : [b.color];
  for(let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2;
    const sp = 22 + Math.random() * 30;
    shreds.push({
      kind: 'rubber', x: b.x + Math.cos(a) * b.r * 0.6, y: b.y + Math.sin(a) * b.r * 0.6,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 8,
      rot: Math.random() * 6, spin: (Math.random() - 0.5) * 18,
      size: b.r * (0.22 + Math.random() * 0.22), color: colors[i % colors.length], life: 1
    });
  }
  if(b.type !== 'bomb'){
    const kn = knotOf(b);
    shreds.push({ kind: 'string', x: kn.x, y: kn.y, tx: b.tailX, ty: b.tailY,
      vx: b.vx * 0.3, vy: 0, life: 1 });
  }
}

function addPopScore(n){
  state.popScore = Math.max(0, state.popScore + n);
  const el = document.getElementById('popPopsDisplay');
  el.textContent = String(state.popScore);
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)', offset: 0.4 }, { transform: 'scale(1)' }],
    { duration: 260, easing: 'ease-out' });
}

function multiplier(){ return performance.now() < state.popMultiplierUntil ? 2 : 1; }

function popBalloon(b){
  const canvas = popCanvasResizer.getCanvas();
  const u = unit(canvas);
  const px = b.x * u, py = b.y * u;
  // The giant shrinks a little with each of its first taps.
  if(b.type === 'giant' && b.hp > 1){
    b.hp--;
    b.r *= 0.86;
    b.vy += 6;
    beep(250 + (GIANT_HITS - b.hp) * 110, 0.1, 'triangle', 0.16);
    spawnFloatText(popFloatTexts, px, py, `${b.hp} more!`, GIANT_COLOR, -1.0);
    shove(b.x, b.y, 14);
    triggerShake(popShake, 2);
    return;
  }
  balloons = balloons.filter(x => x !== b);
  spawnShreds(b);
  bursts.push({ x: b.x, y: b.y, r: b.r, t0: performance.now(), color: b.type === 'bomb' ? '#FFB347' : '#FFFFFF' });

  if(b.type === 'bomb'){
    const lost = Math.min(state.popScore, BOMB_PENALTY * multiplier());
    addPopScore(-lost);
    spawnFloatText(popFloatTexts, px, py, lost ? `BOOM! −${lost}` : 'BOOM!', '#E4574B', -1.2);
    shove(b.x, b.y, 70);
    triggerShake(popShake, 11);
    flashPlayArea('bomb-flash', 420);
    sfxImpact(1.3);
    sfxIncorrect();
    return;
  }

  const m = multiplier();
  sfxBalloonPop(b.r / 6.5);
  shove(b.x, b.y, 24);
  if(b.type === 'gold'){
    addPopScore(GEM_POINTS * m);
    spawnFloatText(popFloatTexts, px, py, `+${GEM_POINTS * m}`, '#D99A00', -1.1);
    sfxRisingChime([880, 1108, 1318, 1568]);
  } else if(b.type === 'multi'){
    state.popMultiplierUntil = performance.now() + MULTIPLIER_MS;
    spawnFloatText(popFloatTexts, px, py, 'DOUBLE POINTS!', MULTI_COLOR, -1.0);
    sfxMultiplier();
    flashPlayArea('multi-flash', 400);
  } else if(b.type === 'giant'){
    addPopScore(GIANT_POINTS * m);
    spawnFloatText(popFloatTexts, px, py, `BIG POP! +${GIANT_POINTS * m}`, GIANT_COLOR, -1.1);
    sfxBalloonPop(1.7);
    sfxImpact(0.6);
    shove(b.x, b.y, 50);
    triggerShake(popShake, 6);
    flashPlayArea('mega-flash', 380);
  } else if(b.type === 'clock'){
    addPopScore(1 * m);
    bonusMs += CLOCK_BONUS_S * 1000;
    spawnFloatText(popFloatTexts, px, py, `+${CLOCK_BONUS_S} SECONDS!`, '#0F766E', -1.0);
    sfxRisingChime([784, 988, 1175]);
    document.getElementById('popTimeDisplay').animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.45)', offset: 0.35 }, { transform: 'scale(1)' }],
      { duration: 420, easing: 'ease-out' });
  } else if(b.type === 'ice'){
    addPopScore(1 * m);
    iceUntil = performance.now() + ICE_MS;
    spawnFloatText(popFloatTexts, px, py, 'FREEZE!', '#0284C7', -1.0);
    [1568, 1318, 1175, 988].forEach((f, i) => beep(f, 0.12, 'sine', 0.1, i * 0.06));
  } else if(b.type === 'rainbow'){
    addPopScore(1 * m);
    spawnFloatText(popFloatTexts, px, py, 'SURPRISE!', '#FF6FB5', -1.0);
    sfxRisingChime([660, 880, 1100, 1320]);
    flashPlayArea('mega-flash', 380);
    triggerShake(popShake, 5);
    // Four mini balloons burst out of it and drift up.
    for(let i = 0; i < 4; i++){
      const a = -Math.PI / 2 + (i - 1.5) * 0.7;
      makeBalloon('mini', b.x, b.y, { vx: Math.cos(a) * 26, vy: Math.sin(a) * 18 - 4 })
        .color = RAINBOW[i % RAINBOW.length];
    }
  } else {
    addPopScore(1 * m);
    spawnFloatText(popFloatTexts, px, py, `+${m}`, m > 1 ? MULTI_COLOR : b.color, -1.0);
  }
}

function flashPlayArea(cls, ms){
  const area = document.getElementById('popPlayArea');
  area.classList.add(cls);
  setTimeout(() => area.classList.remove(cls), ms);
}

/* ---- Input: tap / click anywhere on a balloon ---- */
function onPopPointerDown(e){
  if(!state.popRoundActive) return;
  e.preventDefault();
  const canvas = popCanvasResizer.getCanvas();
  const rect = canvas.getBoundingClientRect();
  const wx = (e.clientX - rect.left) * 100 / rect.height;
  const wy = (e.clientY - rect.top) * 100 / rect.height;
  // Topmost first, as drawn: the specials (bombs too) over the ordinary
  // balloons, each set newest on top. A forgiving hit area.
  const hit = (b) => {
    const ry = b.type === 'bomb' ? b.r * 1.2 : b.r * 1.3;
    const dx = (wx - b.x) / (b.r * 1.15), dy = (wy - b.y) / ry;
    return dx * dx + dy * dy <= 1;
  };
  for(const plain of [false, true]){
    for(let i = balloons.length - 1; i >= 0; i--){
      const b = balloons[i];
      if(isPlain(b) === plain && hit(b)){ popBalloon(b); return; }
    }
  }
}
function isPlain(b){ return b.type === 'normal' || b.type === 'mini'; }
// For the automated tests only: a bomb held still in the middle of the
// sky, and where it is (as fractions of the play area).
export function debugPlaceBomb(){
  const W = worldWidth(popCanvasResizer.getCanvas());
  const b = makeBalloon('bomb', W / 2, 50, { vx: 0, vy: 0 });
  b.lift = 0;
  return { x: b.x / W, y: b.y / 100 };
}
// For the automated tests only: where the ordinary balloons are, as
// fractions of the play area, so a test can tap real balloons.
export function debugBalloonTargets(){
  const canvas = popCanvasResizer.getCanvas();
  const W = worldWidth(canvas);
  return balloons.filter(b => b.type === 'normal' && b.y > 8 && b.y < 92)
    .map(b => ({ x: b.x / W, y: b.y / 100 }));
}

const popCanvasEl = popCanvasResizer.getCanvas();
popCanvasEl.addEventListener('pointerdown', onPopPointerDown);

/* =========================================================
   DRAWING
========================================================= */
// A darker version of a balloon colour, for its shaded side. Cached:
// there are only a handful of colours.
const shadeCache = new Map();
function shadeOf(hex){
  let c = shadeCache.get(hex);
  if(!c){
    const n = parseInt(hex.slice(1), 16);
    const k = 0.72;
    c = `rgb(${Math.round((n >> 16) * k)},${Math.round(((n >> 8) & 255) * k)},${Math.round((n & 255) * k)})`;
    shadeCache.set(hex, c);
  }
  return c;
}

// Body: a rounded top narrowing to the knot, centred on (0,0).
function balloonPath(ctx, r){
  const ry = r * 1.15;
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.bezierCurveTo(r * 1.32, -ry, r * 1.12, ry * 0.55, 0, ry);
  ctx.bezierCurveTo(-r * 1.12, ry * 0.55, -r * 1.32, -ry, 0, -ry);
  ctx.closePath();
}

function drawStarPath(ctx, r, points = 5, inner = 0.45){
  ctx.beginPath();
  for(let i = 0; i < points * 2; i++){
    const rad = i % 2 === 0 ? r : r * inner;
    const a = (Math.PI / points) * i;
    const x = Math.sin(a) * rad, y = -Math.cos(a) * rad;
    if(i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// A balloon's body and markings, centred on (0,0). (Drawing each look
// once to a sprite and stamping it was tried 2026-12-04: rotated image
// draws measured 8fps against 35fps for these fills, at 6x CPU throttle.)
function paintBalloon(ctx, b, r){
  if(b.type === 'rainbow'){
    balloonPath(ctx, r);
    ctx.save();
    ctx.clip();
    const band = (r * 2.6) / RAINBOW.length;
    RAINBOW.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(-r * 1.3 + i * band, -r * 1.3, band + 1, r * 2.8);
    });
    ctx.restore();
  } else {
    // A shaded rim on the lower right, as if lit from the top left: the
    // outline in a darker shade, then the colour over a slightly smaller
    // copy nudged up and left.
    ctx.fillStyle = shadeOf(b.color);
    balloonPath(ctx, r);
    ctx.fill();
    ctx.fillStyle = b.color;
    ctx.save();
    ctx.translate(-r * 0.1, -r * 0.1);
    ctx.scale(0.88, 0.9);
    balloonPath(ctx, r);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(-r * 0.38, -r * 0.48, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(-r * 0.6, -r * 0.12, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  // The knot.
  ctx.fillStyle = b.type === 'rainbow' ? '#8B5CF6' : b.color;
  const ky = r * 1.15;
  ctx.beginPath();
  ctx.moveTo(0, ky - r * 0.05);
  ctx.lineTo(r * 0.17, ky + r * 0.2);
  ctx.lineTo(-r * 0.17, ky + r * 0.2);
  ctx.closePath();
  ctx.fill();

  if(b.type === 'gold'){
    ctx.fillStyle = '#FFFFFF';
    drawStarPath(ctx, r * 0.5);
    ctx.fill();
  } else if(b.type === 'multi'){
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(r * 0.9)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×2', 0, r * 0.05);
  } else if(b.type === 'clock'){
    // A clock face with hour marks and a short hand at twelve (the marks
    // keep it a clock, not a "no entry" sign, when the hands line up).
    // The long hand goes round (drawBalloon).
    const cy = -r * 0.05, R = r * 0.54;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F5E57';
    for(let i = 0; i < 4; i++){
      const m = i * Math.PI / 2;
      ctx.fillRect(Math.sin(m) * R * 0.78 - r * 0.045, cy - Math.cos(m) * R * 0.78 - r * 0.045, r * 0.09, r * 0.09);
    }
    ctx.strokeStyle = '#0F5E57';
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(0, cy - R * 0.42);
    ctx.stroke();
  } else if(b.type === 'ice'){
    // A snowflake: three crossed strokes with a tick at each end.
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, r * 0.11);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for(let i = 0; i < 6; i++){
      const a = i * Math.PI / 3, c = Math.cos(a), sn = Math.sin(a);
      const L = r * 0.56;
      ctx.moveTo(0, -r * 0.05);
      ctx.lineTo(c * L, -r * 0.05 + sn * L);
      ctx.moveTo(c * L * 0.62 + sn * r * 0.15, -r * 0.05 + sn * L * 0.62 - c * r * 0.15);
      ctx.lineTo(c * L * 0.82, -r * 0.05 + sn * L * 0.82);
    }
    ctx.stroke();
  } else if(b.type === 'giant'){
    // One white dot for each tap it still needs.
    ctx.fillStyle = '#FFFFFF';
    for(let i = 0; i < b.hp; i++){
      ctx.beginPath();
      ctx.arc((i - (b.hp - 1) / 2) * r * 0.42, r * 0.08, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// The bomb: a round black bomb (not a balloon), with a shine, a metal
// cap on top and a lit fuse that fizzes. No string.
function drawBomb(ctx, b, r, x, y, now){
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(b.tilt);
  // A dark rim on the lower right, the body over it, then the shine.
  ctx.fillStyle = '#14141E';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = BOMB_COLOR;
  ctx.beginPath();
  ctx.arc(-r * 0.07, -r * 0.07, r * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(-r * 0.38, -r * 0.4, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(-r * 0.58, -r * 0.06, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  // The cap and the fuse.
  ctx.fillStyle = '#6B6B80';
  ctx.fillRect(-r * 0.24, -r * 1.12, r * 0.48, r * 0.26);
  const fx = r * 0.42, fy = -r * 1.62;
  ctx.strokeStyle = '#A07850';
  ctx.lineWidth = Math.max(1.5, r * 0.13);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.1);
  ctx.quadraticCurveTo(r * 0.02, -r * 1.5, fx, fy);
  ctx.stroke();
  // The spark: a flickering star, yellow and orange in turn.
  ctx.translate(fx, fy);
  ctx.rotate(now / 90);
  ctx.fillStyle = Math.floor(now / 70) % 2 ? '#FFD23F' : '#FF7A3D';
  drawStarPath(ctx, r * (0.34 + 0.1 * Math.sin(now / 37)), 6, 0.42);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One balloon's outline added to the current path: balloonPath's shape,
// scaled (sx, sy) and nudged (ox, oy) in the balloon's own frame, turned
// by its lean (c = cos, s = sin) and placed at (x, y). Turning the points
// here, not with ctx.rotate, lets every balloon of a colour go in one
// path with no save/restore between them.
function addBalloonPath(ctx, x, y, r, c, s, ox, oy, sx, sy){
  const ry = r * 1.15;
  const ax = r * 1.32 * sx, bx = r * 1.12 * sx;
  const top = oy - ry * sy, mid = oy + ry * 0.55 * sy, bot = oy + ry * sy;
  ctx.moveTo(x + ox * c - top * s, y + ox * s + top * c);
  ctx.bezierCurveTo(
    x + (ox + ax) * c - top * s, y + (ox + ax) * s + top * c,
    x + (ox + bx) * c - mid * s, y + (ox + bx) * s + mid * c,
    x + ox * c - bot * s, y + ox * s + bot * c);
  ctx.bezierCurveTo(
    x + (ox - bx) * c - mid * s, y + (ox - bx) * s + mid * c,
    x + (ox - ax) * c - top * s, y + (ox - ax) * s + top * c,
    x + ox * c - top * s, y + ox * s + top * c);
  ctx.closePath();
}
// The knot under it, in the same colour, added to the same path.
function addKnotPath(ctx, x, y, r, c, s){
  const ky = r * 1.15, a = ky - r * 0.05, d = ky + r * 0.2, w = r * 0.17;
  ctx.moveTo(x - a * s, y + a * c);
  ctx.lineTo(x + w * c - d * s, y + w * s + d * c);
  ctx.lineTo(x - w * c - d * s, y - w * s + d * c);
  ctx.closePath();
}
// A highlight circle at (lx, ly) in the balloon's frame.
function addShinePath(ctx, x, y, c, s, lx, ly, rad){
  const cx = x + lx * c - ly * s, cy = y + lx * s + ly * c;
  ctx.moveTo(cx + rad, cy);
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
}

// Ordinary balloons (and the rainbow's minis) by colour, reused each frame.
const plainByColor = new Map();
function drawPlainBalloons(ctx, u, now){
  for(const list of plainByColor.values()) list.length = 0;
  for(const b of balloons){
    if(!isPlain(b)) continue;
    let list = plainByColor.get(b.color);
    if(!list){ list = []; plainByColor.set(b.color, list); }
    list.push(b);
  }
  // Size (the minis grow in), lean, and place, worked out once each.
  const sizeOf = (b) => b.r * u * (b.type === 'mini' ? Math.min(1, (now - b.born) / 220) : 1);
  for(const [color, list] of plainByColor){
    if(!list.length) continue;
    // The darker rim, then the colour over a slightly smaller copy
    // nudged up and left (lit from the top left), with the knots.
    ctx.fillStyle = shadeOf(color);
    ctx.beginPath();
    for(const b of list){
      const r = sizeOf(b);
      addBalloonPath(ctx, b.x * u, b.y * u, r, Math.cos(b.tilt), Math.sin(b.tilt), 0, 0, 1, 1);
    }
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    for(const b of list){
      const r = sizeOf(b), c = Math.cos(b.tilt), sn = Math.sin(b.tilt), x = b.x * u, y = b.y * u;
      addBalloonPath(ctx, x, y, r, c, sn, -r * 0.1, -r * 0.1, 0.88, 0.9);
      addKnotPath(ctx, x, y, r, c, sn);
    }
    ctx.fill();
  }
  // Every shine in two fills.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  for(const list of plainByColor.values()){
    for(const b of list){
      const r = sizeOf(b);
      addShinePath(ctx, b.x * u, b.y * u, Math.cos(b.tilt), Math.sin(b.tilt), -r * 0.38, -r * 0.48, r * 0.2);
    }
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  for(const list of plainByColor.values()){
    for(const b of list){
      const r = sizeOf(b);
      addShinePath(ctx, b.x * u, b.y * u, Math.cos(b.tilt), Math.sin(b.tilt), -r * 0.6, -r * 0.12, r * 0.09);
    }
  }
  ctx.fill();
}

// A special balloon, one at a time (ordinary ones: drawPlainBalloons).
function drawBalloon(ctx, b, u, now){
  const r = b.r * u, x = b.x * u, y = b.y * u;
  if(b.type === 'bomb'){ drawBomb(ctx, b, r, x, y, now); return; }
  // A gentle grow-in for the first moments of a balloon's life.
  const grow = Math.min(1, (now - b.born) / 220);
  if(b.type === 'gold' || b.type === 'multi' || b.type === 'rainbow' || b.type === 'clock' || b.type === 'ice'){
    drawGlow(ctx, x, y, r * 2, b.type === 'rainbow' ? '#FFFFFF' : b.color, 0.5, 1.6);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(b.tilt);
  if(grow < 1) ctx.scale(grow, grow);
  paintBalloon(ctx, b, r);
  if(b.type === 'clock'){
    const cy = -r * 0.05, R = r * 0.54, a = now / 260;
    ctx.strokeStyle = '#0F5E57';
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(Math.sin(a) * R * 0.66, cy - Math.cos(a) * R * 0.66);
    ctx.stroke();
  }
  ctx.restore();
}

const shredsByColor = new Map();
function renderPopCanvas(){
  const canvas = popCanvasResizer.getCanvas();
  if(!canvas || canvas.width === 0) return;
  const ctx = popCanvasResizer.getContext();
  const u = unit(canvas);
  const now = performance.now();

  ctx.save();
  applyShake(ctx, popShake);
  renderSky(ctx, canvas);

  // Every string in one stroke: knot to the springy free end, with a
  // slight curve that follows the lean.
  ctx.strokeStyle = 'rgba(70,74,90,0.55)';
  ctx.lineWidth = Math.max(1, u * 0.28);
  ctx.beginPath();
  for(const b of balloons){
    if(b.type === 'bomb') continue;
    const kn = knotOf(b);
    ctx.moveTo(kn.x * u, kn.y * u);
    ctx.quadraticCurveTo(((kn.x + b.tailX) / 2 + Math.sin(now / 300 + b.phase) * 1.2) * u, ((kn.y + b.tailY) / 2) * u, b.tailX * u, b.tailY * u);
  }
  for(const s of shreds){
    if(s.kind !== 'string') continue;
    ctx.moveTo(s.x * u, s.y * u);
    ctx.lineTo(s.tx * u, s.ty * u);
  }
  ctx.stroke();

  // The ordinary balloons batched by colour, then the specials (bombs
  // included) one by one on top, where they stand out.
  drawPlainBalloons(ctx, u, now);
  for(const b of balloons){
    if(!isPlain(b)) drawBalloon(ctx, b, u, now);
  }

  // Rubber shreds: small tumbling triangles that shrink away, one path
  // per colour.
  for(const list of shredsByColor.values()) list.length = 0;
  for(const s of shreds){
    if(s.kind !== 'rubber') continue;
    let list = shredsByColor.get(s.color);
    if(!list){ list = []; shredsByColor.set(s.color, list); }
    list.push(s);
  }
  for(const [color, list] of shredsByColor){
    if(!list.length) continue;
    ctx.fillStyle = color;
    ctx.beginPath();
    for(const s of list){
      const c = Math.cos(s.rot), sn = Math.sin(s.rot), z = s.size * u * Math.min(1, s.life * 1.6);
      const x = s.x * u, y = s.y * u;
      ctx.moveTo(x + c * z, y + sn * z);
      ctx.lineTo(x - c * z * 0.6 - sn * z * 0.7, y - sn * z * 0.6 + c * z * 0.7);
      ctx.lineTo(x - c * z * 0.4 + sn * z * 0.8, y - sn * z * 0.4 - c * z * 0.8);
      ctx.closePath();
    }
    ctx.fill();
  }

  // The "pop": a jagged star that flashes out and fades in ~0.2s.
  for(const p of bursts){
    const t = (now - p.t0) / 200;
    if(t >= 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.translate(p.x * u, p.y * u);
    ctx.fillStyle = p.color;
    drawStarPath(ctx, p.r * u * (0.8 + t * 0.9), 8, 0.5);
    ctx.fill();
    ctx.restore();
  }

  drawFloatTexts(ctx, popFloatTexts, Math.max(16, canvas.height * 0.06));
  ctx.restore();
}

function stepEffects(dt, k){
  const now = performance.now();
  for(const s of shreds){
    if(s.kind === 'rubber'){
      s.vy += 90 * dt;
      s.vx *= Math.exp(-1.5 * dt);
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.rot += s.spin * dt;
      s.life -= dt * 1.4;
    } else {
      s.vy += 120 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.tx += s.vx * dt; s.ty += s.vy * dt * 1.08;
      s.life -= dt * 1.2;
    }
  }
  shreds = shreds.filter(s => s.life > 0);
  bursts = bursts.filter(p => now - p.t0 < 200);
  popFloatTexts = updateFloatTexts(popFloatTexts, k);
}

/* =========================================================
   ROUND LIFECYCLE
========================================================= */
// The special balloons' release times for one round. More players,
// more of everything: 3-5 bombs for one player, and each extra player
// adds a gold and a bomb (and from three players, another rainbow,
// giant and x2).
function buildSchedule(){
  const roundMs = POP_ROUND_SECONDS * 1000;
  const extra = players() - 1;
  const at = (lo, hi) => lo + Math.random() * (hi - lo);
  const add = (n, type, lo, hi) => { for(let i = 0; i < n; i++) list.push({ at: at(lo, hi), type }); };
  const list = [];
  add(GEM_COUNT + extra, 'gold', 800, roundMs - 1800);
  add(3 + Math.floor(Math.random() * 3) + extra, 'bomb', 500, roundMs - 1200);
  add(1 + (extra >= 2 ? 1 : 0), 'multi', 1500, roundMs - 3500);
  add(1 + (extra >= 2 ? 1 : 0), 'rainbow', 1200, roundMs - 4500);
  // Clocks come early enough to be worth it.
  add(1 + Math.floor(Math.random() * 2), 'clock', 700, roundMs - 3000);
  add(1, 'ice', 1000, roundMs - 4000);
  add(1 + Math.floor(Math.random() * 2) + (extra >= 2 ? 1 : 0), 'giant', 300, roundMs - 5000);
  return list.sort((a, b) => a.at - b.at);
}

function startPopRound(){
  cancelPopRound();
  startGameMusic('pop');
  state.popRoundActive = true;
  state.popScore = 0;
  state.popMultiplierUntil = 0;
  bonusMs = 0;
  iceUntil = 0;
  balloons = []; shreds = []; bursts = []; popFloatTexts = [];
  popShake = createShakeState();
  schedule = buildSchedule();
  nextNormalAt = 0;

  document.getElementById('popPopsDisplay').textContent = '0';
  document.getElementById('popTimeDisplay').textContent = POP_ROUND_SECONDS;
  setTimerFill(document.getElementById('popTimerFill'), 1);
  document.getElementById('popPlayArea').classList.remove('idle');
  document.getElementById('popHint').classList.remove('hidden');
  resizePopCanvas();

  // The sky is already full when the turn starts: balloons spread
  // across the width at every height, some still near the bottom.
  fillSky();

  const start = performance.now();
  let last = start;
  const updateTimerHud = createTimerHud(document.getElementById('popTimeDisplay'), document.getElementById('popTimerFill'), POP_ROUND_SECONDS);
  const popsEl = document.getElementById('popPopsDisplay');
  const playArea = document.getElementById('popPlayArea');
  const rate = 1 + 0.3 * (players() - 1);
  let cap = maxOnScreen();

  function tick(now){
    const dtMs = Math.min(50, now - last);
    noteFrame();
    last = now;
    const elapsed = now - start;
    cap = maxOnScreen(); // lite mode may switch on mid-round
    const remaining = Math.max(0, POP_ROUND_SECONDS + (bonusMs - elapsed) / 1000);
    updateTimerHud(remaining);
    popsEl.classList.toggle('multi-active', multiplier() > 1);

    const W = worldWidth(popCanvasResizer.getCanvas());
    // A steady release of ordinary balloons, about four a second for one
    // player and faster with more, sometimes a bunch of two or three
    // side by side. The cap on screen keeps it from overflowing.
    if(elapsed >= nextNormalAt && balloons.length < cap){
      const bunch = Math.random() < 0.3 ? 2 + Math.floor(Math.random() * 2) : 1;
      const x = 9 + Math.random() * (W - 18);
      for(let i = 0; i < bunch && balloons.length < cap; i++){
        spawnFromBottom('normal', W, x + (i - (bunch - 1) / 2) * 13);
      }
      nextNormalAt = elapsed + ((bunch > 1 ? 360 : 170) + Math.random() * 160) / rate;
    }
    while(schedule.length && elapsed >= schedule[0].at){
      spawnFromBottom(schedule.shift().type, W);
    }

    const dt = dtMs / 1000;
    // Ice: the balloons move slowly for a few seconds (not the clock).
    const frozen = iceActive();
    playArea.classList.toggle('ice-active', frozen);
    stepBalloons(frozen ? dt * ICE_SLOW : dt, now, W);
    stepEffects(dt, frameFactor(dtMs));
    renderPopCanvas();

    if(remaining <= 0){ finishPopRound(); return; }
    state.popRoundRAF = requestAnimationFrame(tick);
  }
  state.popRoundRAF = requestAnimationFrame(tick);
}

// Cancels an in-progress round cleanly — when the teacher navigates away
// mid-round there's no result to show, so the same team can retry.
export function cancelPopRound(){
  if(state.popRoundRAF) cancelAnimationFrame(state.popRoundRAF);
  state.popRoundRAF = null;
  if(state.popRoundActive){
    state.popRoundActive = false;
    document.getElementById('popPopsDisplay').classList.remove('multi-active');
    document.getElementById('popPlayArea').classList.add('idle');
    document.getElementById('popPlayArea').classList.remove('ice-active');
    iceUntil = 0;
    document.getElementById('popHint').classList.add('hidden');
    shreds = []; bursts = []; popFloatTexts = [];
    renderPopCanvas();
    const beginBtn = document.getElementById('popBeginTurnBtn');
    if(beginBtn) beginBtn.disabled = false;
  }
}

function finishPopRound(){
  state.popRoundActive = false;
  state.popRoundRAF = null;
  sfxTimeUp();
  document.getElementById('popPopsDisplay').classList.remove('multi-active');
  document.getElementById('popPlayArea').classList.add('idle');
  document.getElementById('popPlayArea').classList.remove('ice-active');
  iceUntil = 0;
  document.getElementById('popHint').classList.add('hidden');
  shreds = []; bursts = []; popFloatTexts = [];
  renderPopCanvas();

  const team = state.popTeams[state.popCurrentTeam];
  team.total += state.popScore;
  state.popTurnsPlayed++;
  renderPopScoreboard();

  showTurnResultModal('popNextTeamBtn', { teams: state.popTeams, currentTeamIndex: state.popCurrentTeam }).then(() => {
    if(state.popTurnsPlayed >= gameTurns('pop')){
      endPopGame();
    } else {
      state.popCurrentTeam = (state.popCurrentTeam + 1) % state.popTeams.length;
      renderPopScoreboard();
      renderPopTurnBanner();
      document.getElementById('popBeginTurnBtn').disabled = false;
      document.getElementById('popTimeDisplay').textContent = '--';
      setTimerFill(document.getElementById('popTimerFill'), 1);
    }
  });
}

function endPopGame(){
  const winnerText = finishTeamGame({ prefix: 'pop', teams: state.popTeams, hasTimerHud: true, setPlayAreaIdle: true });
  document.getElementById('popTurnBanner').innerHTML = `All done — ${winnerText}`;
}

wireTeamManagementButtons({
  prefix: 'pop',
  endGame: endPopGame,
  getTeams: () => state.popTeams,
  renderScoreboard: renderPopScoreboard,
  cancelRound: cancelPopRound
});

document.getElementById('popBackBtn').addEventListener('click', () => goToStage(13));
document.getElementById('popNextBtn').addEventListener('click', () => goToStage(15));
// Practice questions (stage 10) comes just before Balloon Pop since 2026-12-05.
document.getElementById('qsNextStageBtn').addEventListener('click', () => goToStage(14));
