import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { startGameMusic } from '../music.js';
import { ensureAudio, beep, audioOut, sfxImpact, sfxRisingChime } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { NEON_QUESTIONS } from '../content/stage11-neonarena.js';
import { createCanvasResizer } from '../canvasGame.js';
import { drawGlow, createBackdrop } from '../canvasGlow.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { spawnFloatText, updateFloatTexts, drawFloatTexts } from '../canvasFloatText.js';
import { createShakeState, triggerShake, applyShake, spawnShockwave, updateShockwaves, drawShockwaves, stepParticles, frameFactor } from '../canvasEffects.js';
import { createTimerHud, setTimerFill, replayClass } from '../hud.js';
import { particleCount, noteFrame } from '../quality.js';

/* =========================================================
   STAGE 15 — JELLY BLASTER (was Neon Arena)
   Reworked 2026-12-02 ("rework Neon Arena into a jellyfish game,
   similar concept: underwater theme, different levels, fun
   animations"). The game is the same: a team answers a question, then
   for 10 seconds Jack the jellyfish swims around (WASD / arrows, or a
   held finger) and holds the mouse (or SPACE) to blow bubbles at the
   grumpy sea creatures swimming in from every edge. Touching one costs
   a heart (a warning only; the round always runs its full time).
   Bubble power-ups float in the water: swim through them.

   Six levels, easiest first; each lap of turns moves on a level and
   the teacher can pick one between turns. Each level has its own look
   and one thing of its own:
     Coral Reef     (easy)   the plain game
     Kelp Forest    (easy)   a current sways back and forth and pushes everyone
     Sunken Ship    (medium) treasure chests on the sea bed: pop one open for +5
     Frozen Sea     (medium) slippery: Jack slides and takes a moment to stop
     Volcano Vents  (hard)   vents erupt: anything caught in the column pops (points!)
     The Deep       (hard)   dark water, glowing creatures, and the anglerfish always comes

   MORE HECTIC (2026-12-02: "it seems a bit easy and the kids don't find
   it exciting"): creatures come faster and sometimes two at once; a
   SCHOOL of fish streams across in a wave (pop them all: +5); a SHARK
   charges along a lane after a flashing warning (dodge it, or pop it
   with 6 bubbles: +8); a rare GOLDEN fish zig-zags past (+5); pops in
   quick succession build a COMBO (x2 at 4, x3 at 8); and the last 3
   seconds are a FRENZY (double points, creatures pour in). Power-ups
   come sooner too.

   The ids, the `neon` prefix and state fields keep the old name (like
   Football's `hoop`), so the shared helpers and the tests still fit.

   WORLD UNITS (2026-11-22): the arena is 100 units tall and worldW wide
   (~190 on a classroom board), so one unit is the same distance both
   ways, as in Balloon Pop and Whack-a-Jelly.

   Performance: each level's water, light and scenery are drawn once per
   canvas size (createBackdrop). Per frame: the creatures (a few fills
   each), the bubbles in two batched paths, ~30 drifting specks, and the
   level's one animated thing (kelp ribbons in one fill, a vent column).
   No shadowBlur; glows go through drawGlow (skipped in lite mode).
   Measured 2026-12-02 at 2560x1440, CPU 6x: 58-60fps live; main thread
   busy ~16% unthrottled (Neon was ~8%): the creatures have more detail
   (eyes, fins, claws). Each part costs a few percent (creatures ~4,
   rising bubbles ~3, Jack ~2), so there is no single thing to cut.
========================================================= */
// Rising "+N" text, screen shake and pop rings (shared canvas helpers).
let neonFloatTexts = [];
let neonShake = createShakeState();
let neonShockwaves = [];

const NEON_ROUND_SECONDS = 10;   // was 20 (cut 2026-11-23)
const NEON_MAX_LIVES = 3;
const NEON_PLAYER_R = 3.6;        // hit radius
const JACK_DRAW = 1.3;            // Jack is drawn a bit bigger than his hit circle (his tentacles don't count)
const NEON_PLAYER_SPEED = 62;     // units/second

/* ---- Bubbles (shooting, reworked 2026-11-22) ----
   Hold the mouse (or a finger, or SPACE) to keep blowing bubbles toward
   the pointer. A little aim assist pulls a near miss onto the creature
   it was meant for, and a hit knocks the creature back. */
const NEON_FIRE_MS = 150;            // held fire cadence
const NEON_FIRE_MS_OVERDRIVE = 90;
const NEON_TAP_MIN_MS = 70;          // a fresh press always fires if this long since the last shot
const NEON_BULLET_SPEED = 170;       // units/second
const NEON_BULLET_SPEED_OVERDRIVE = 250;
const NEON_BULLET_R = 1.2;           // hit radius (a touch forgiving)
const NEON_BULLET_R_POWER = 1.8;
const NEON_POWER_PIERCE = 2;         // a pearl carries on through this many more creatures
const NEON_AIM_ASSIST = 0.17;        // radians (~10 degrees) either side of the aim
const NEON_SPREAD_PELLETS = 5;
const NEON_SPREAD_ARC = 0.5;

/* ---- Power-ups (feedback 2026-11-22: "make power ups more common") ----
   Up to three in the water at once, the first within two seconds, then
   every 2.5-4s, and a popped creature sometimes drops one. They last
   POWERUP_MS each (collecting the same again tops it back up). */
const NEON_POWERUP_MS = 10000;
const NEON_PICKUP_LIFE_MS = 8000;
const NEON_PICKUP_MAX = 3;
const NEON_PICKUP_FIRST_MS = [800, 1600];
const NEON_PICKUP_GAP_MS = [2000, 3200];
const NEON_DROP_CHANCE = 0.1;
const NEON_PICKUP_R = 2.8;

// Jack (the app's jellyfish, img/jellyfish.svg) and the creatures.
const JACK_BELL = '#B7A4E6';
const JACK_LIGHT = '#D6CAF6';
const JACK_TENTACLE = '#A996D8';
const FISH_COLOR = '#FF8A3D';
const FISH_FIN = '#FFC15E';
const SQUID_COLOR = '#FF5FA8';
const CRAB_COLOR = '#E8453C';
const CRAB_DARK = '#A82A22';
const ANGLER_COLOR = '#2F6378';
const ANGLER_LURE = '#FFF27A';
const CHEST_COLOR = '#8B5A2B';
const GOLD = '#FFC83D';
// Power-up colours.
const NEON_POWER_COLOR = '#FFE9A8';      // Pearl Power: pearls pop through creatures
const NEON_OVERDRIVE_COLOR = '#3EC1FF';  // Turbo Bubbles: faster
const NEON_SPREAD_COLOR = '#FF7CF0';     // Bubble Fan: five at once
const NEON_BOMB_COLOR = '#FF8A3D';       // Bubble Bomb: a ring of bubbles
// Bubble Bomb's ring — see triggerNeonNovaBomb.
const NEON_SHRAPNEL_COUNT = 18;
const NEON_SHRAPNEL_SPEED = 170;
const NEON_SHRAPNEL_MAX_DIST = 62;
const NEON_SHRAPNEL_HIT_R = 4.6;

// The hectic extras (see the header).
const COMBO_MS = 900;          // a pop within this of the last keeps the combo going
const FRENZY_S = 3;            // the last seconds: double points, more creatures
const SCHOOL_BONUS = 5;
const SHARK_COLOR = '#7C93A8';
const SHARK_WARN_MS = 900;
const GOLD_FISH = '#FFD23F';
let neonCombo = 0, neonComboAt = -1e9;
let neonFrenzy = false;
let neonSchools = new Map();   // id -> { size, popped, escaped }
let neonSchoolId = 0;
let neonSharkWarn = null;      // { y, dir, until }
function comboMult(){ return neonCombo >= 8 ? 3 : neonCombo >= 4 ? 2 : 1; }

function neonEnemyColor(type){
  return type === 'drifter' ? FISH_COLOR
       : type === 'zapper' ? SQUID_COLOR
       : type === 'juggernaut' ? CRAB_COLOR
       : type === 'chest' ? GOLD
       : type === 'shark' ? SHARK_COLOR
       : ANGLER_LURE;
}
function neonPickupColor(type){
  return type === 'power' ? NEON_POWER_COLOR
       : type === 'overdrive' ? NEON_OVERDRIVE_COLOR
       : type === 'spread' ? NEON_SPREAD_COLOR
       : NEON_BOMB_COLOR;
}

/* =========================================================
   LEVELS
   `mix` is the share of fish / squid / crabs, `spawn` the gap between
   creatures (ms), `boss` the chance the anglerfish turns up, `speed` a
   multiplier on every creature's speed. The flags switch on the level's
   own feature (see the header).
========================================================= */
const LEVELS = [
  { name: 'Coral Reef', diff: 'easy', theme: 'reef', spawn: [640, 1150], mix: [0.72, 0.1, 0.18], boss: 0.3, speed: 0.9,
    tip: 'Blow bubbles at the grumpy fish!' },
  { name: 'Kelp Forest', diff: 'easy', theme: 'kelp', spawn: [600, 1100], mix: [0.6, 0.2, 0.2], boss: 0.35, speed: 0.95, current: true,
    tip: 'The current pushes everyone. Swim against it!' },
  { name: 'Sunken Ship', diff: 'medium', theme: 'ship', spawn: [560, 1050], mix: [0.55, 0.15, 0.3], boss: 0.4, speed: 1, treasure: true,
    tip: 'Pop the treasure chests open for +5!' },
  { name: 'Frozen Sea', diff: 'medium', theme: 'ice', spawn: [540, 1000], mix: [0.5, 0.3, 0.2], boss: 0.4, speed: 1, ice: true,
    tip: 'Brrr, slippery! Jack slides on the ice.' },
  { name: 'Volcano Vents', diff: 'hard', theme: 'volcano', spawn: [480, 950], mix: [0.5, 0.25, 0.25], boss: 0.5, speed: 1.1, vents: true,
    tip: 'Lure creatures over a vent: when it erupts, they pop!' },
  { name: 'The Deep', diff: 'hard', theme: 'deep', spawn: [460, 900], mix: [0.45, 0.3, 0.25], boss: 1, speed: 1.12, glow: true,
    tip: 'It’s dark down here... and the anglerfish is coming!' }
];
function currentLevel(){ return LEVELS[state.neonLevel] || LEVELS[0]; }

/* =========================================================
   AUDIO — synthesized only, same technique as every other stage
========================================================= */
// A bubble "bloop": a sine sweeping UP (a bubble rising), a little
// filtered noise for the wet pop.
function sfxNeonShot(){
  if(state.muted) return;
  const ctx = ensureAudio();
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  const f = 340 + Math.random() * 120;
  osc.frequency.setValueAtTime(f, t0);
  osc.frequency.exponentialRampToValueAtTime(f * 2.6, t0 + 0.07);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(0.09, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
  osc.connect(gain).connect(audioOut());
  osc.start(t0); osc.stop(t0 + 0.12);
}
// A creature hit but not popped: a short squeak.
function sfxNeonHitEnemy(){
  beep(980, 0.04, 'triangle', 0.07);
  beep(1460, 0.03, 'sine', 0.045, 0.012);
}
// Popped: a thump and a bright pop on top.
function sfxNeonDestroy(intensity){
  sfxImpact(0.35 + intensity * 0.6);
  beep(1300 + Math.random() * 300, 0.05, 'sine', 0.1);
  beep(700, 0.08, 'sine', 0.08, 0.03);
}
function sfxNeonPickup(){
  sfxRisingChime([740, 932, 1109, 1480], { duration: 0.11, volume: 0.13, stagger: 0.045 });
  beep(2220, 0.09, 'sine', 0.05, 0.18);
}
// Losing a heart: a wobbly fall. It should register, not punish.
function sfxNeonHit(){
  beep(520, 0.12, 'triangle', 0.13);
  beep(330, 0.22, 'triangle', 0.13, 0.1);
  sfxImpact(0.35);
}
// The Bubble Bomb: a whoosh of noise and a run of rising bloops.
function sfxNeonBomb(){
  if(state.muted) return;
  const ctx = ensureAudio();
  const duration = 0.5;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for(let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1800, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + duration);
  const gain = ctx.createGain();
  gain.gain.value = 0.28;
  noise.connect(filter).connect(gain).connect(audioOut());
  noise.start();
  for(let i = 0; i < 5; i++) beep(400 + i * 180, 0.06, 'sine', 0.08, i * 0.05);
}
function sfxSharkWarn(){ for(let i = 0; i < 3; i++) beep(520, 0.09, 'square', 0.06, i * 0.18); }
function sfxSharkCharge(){ beep(90, 0.5, 'sawtooth', 0.08); beep(140, 0.35, 'sawtooth', 0.05, 0.05); }
function sfxFrenzy(){ sfxRisingChime([523, 659, 784, 1047, 1319], { duration: 0.1, volume: 0.13, stagger: 0.05 }); }
function sfxCombo(n){ beep(660 + Math.min(8, n) * 70, 0.06, 'triangle', 0.08); }
function sfxChest(){ sfxRisingChime([988, 1319, 1568, 1976], { duration: 0.09, volume: 0.12, stagger: 0.05 }); }
function sfxVentRumble(){ beep(70, 0.5, 'sawtooth', 0.07); beep(110, 0.4, 'triangle', 0.06, 0.05); }
function sfxVentBlast(){ sfxImpact(0.7); for(let i = 0; i < 4; i++) beep(300 + i * 220, 0.07, 'sine', 0.07, i * 0.04); }

/* =========================================================
   SETUP / TEAMS (same pattern as every other game)
========================================================= */
let neonRowColors = [];

// Builds this stage's setup screen. MUST run before anything below
// queries the buttons it creates - see js/gameIntro.js.
renderGameIntro('neonSetup', {
  prefix: 'neon',
  title: 'Jelly Blaster',
  steps: [
    'One team answers a question.',
    'Move Jack the jellyfish with WASD or the arrow keys. Hold the mouse (or SPACE) to blow bubbles.',
    'Pop as many sea creatures as you can in 10 seconds. Each lap of turns is a new level.'
  ],
  scoring: [
    { swatch: '<span class="neon-legend-swatch fish"></span>', label: 'Grumpy fish', points: '+1' },
    { swatch: '<span class="neon-legend-swatch squid"></span>', label: 'Speedy squid', points: '+2' },
    { swatch: '<span class="neon-legend-swatch crab"></span>', label: 'Crabby crab (3 bubbles)', points: '+3' },
    { swatch: '<span class="neon-legend-swatch angler"></span>', label: 'Anglerfish boss', points: '+15', tone: 'bonus' },
    { swatch: '<span class="neon-legend-swatch goldfish"></span>', label: 'Golden fish (fast!)', points: '+5', tone: 'bonus' },
    { swatch: '<span class="neon-legend-swatch shark"></span>', label: 'Shark (6 bubbles)', points: '+8', tone: 'bonus' },
    { swatch: '<span class="neon-legend-swatch pearl"></span>', label: 'Pearl Power', points: 'pops through', tone: 'bonus' },
    { swatch: '<span class="neon-legend-swatch bubblebomb"></span>', label: 'Bubble Bomb', points: 'pops everything near', tone: 'bonus' }
  ],
  tip: 'Pop them fast for a COMBO (x2, x3)! A whole school of fish: +5. A red lane means a shark is coming. Last 3 seconds: FRENZY, double points! Swim through bubbles for power-ups.'
});

export function renderNeonTeamInputs(count){
  renderTeamSetupRows('neonTeamInputs', 'neonAddTeamBtn', count, neonRowColors, renderNeonTeamInputs);
}
renderNeonTeamInputs(2);
wireAddTeamButton('neonTeamInputs', 'neonAddTeamBtn', renderNeonTeamInputs);

document.getElementById('neonStartBtn').addEventListener('click', () => {
  state.neonTeams = readTeamsFromSetup('neon', neonRowColors);
  state.neonCurrentTeam = 0;
  state.neonTurnsPlayed = 0;
  state.neonQuestionOrder = pickQuestions(NEON_QUESTIONS, beginRounds('neon', state.neonTeams.length));
  state.neonLives = NEON_MAX_LIVES;
  state.neonLevel = 0;

  showGameScreen('neon');
  renderNeonScoreboard();
  renderNeonTurnBanner();
  renderNeonLives();
  syncNeonLevelPicker();
  resizeNeonCanvas();
  renderNeonIdle();
});

function renderNeonScoreboard(){
  renderTeamScoreboard('neonTeamList', state.neonTeams, state.neonCurrentTeam);
}
function renderNeonTurnBanner(){
  renderTurnBanner('neon', state.neonTeams[state.neonCurrentTeam], state.neonTurnsPlayed + 1);
}
function renderNeonLives(){
  document.getElementById('neonLivesDisplay').innerHTML = Array.from({ length: NEON_MAX_LIVES }, (_, i) =>
    `<span class="${i < state.neonLives ? '' : 'lost'}">♥</span>`
  ).join('');
}

/* ---- The teacher's level picker (shown between turns) ---- */
const neonLevelPicker = document.getElementById('neonLevels');
neonLevelPicker.insertAdjacentHTML('beforeend', LEVELS.map((lv, i) =>
  `<button type="button" class="lvl-${lv.diff}" data-level="${i}" title="${lv.name} (${lv.diff})">${i + 1}</button>`).join(''));
function syncNeonLevelPicker(){
  neonLevelPicker.querySelectorAll('[data-level]').forEach(btn => {
    const on = Number(btn.dataset.level) === state.neonLevel;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
neonLevelPicker.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-level]');
  if(!btn || state.neonRoundActive) return;
  state.neonLevel = Number(btn.dataset.level);
  syncNeonLevelPicker();
  renderNeonIdle();
});

/* =========================================================
   QUESTION + TURN FLOW
========================================================= */
function askNeonQuestion(){
  const q = state.neonQuestionOrder[state.neonTurnsPlayed];
  return askTeamQuestion(q, NEON_QUESTIONS, state.neonTurnsPlayed);
}

function showNeonResult(){
  return showTurnResultModal('neonNextTeamBtn', { teams: state.neonTeams, currentTeamIndex: state.neonCurrentTeam });
}

document.getElementById('neonBeginTurnBtn').addEventListener('click', beginNeonTurn);
async function beginNeonTurn(){
  document.getElementById('neonBeginTurnBtn').disabled = true;
  await askNeonQuestion();
  startNeonRound();
}

/* =========================================================
   CANVAS SIZING
   A sharper buffer than the shared 820px cap: measured at 2560x1440,
   CPU slowed 6x, 820px 57fps, 1024px 55fps, 1280px 40fps. 1024 it is.
   Opaque canvas: the water covers it every frame.
========================================================= */
let neonLastW = 0;
const neonCanvasResizer = createCanvasResizer('neonCanvas', 'neonPlayArea', (canvas) => {
  // The arena's width in world units follows the screen's shape, so a
  // resize mid-round stretches everyone's x along with it.
  const W = worldW(canvas);
  if(neonLastW > 0 && Math.abs(W - neonLastW) > 0.01){
    const k = W / neonLastW;
    const scaleX = (o) => { o.x *= k; };
    scaleX(state.neonPlayer);
    state.neonEnemies.forEach(scaleX);
    state.neonPickups.forEach(scaleX);
    state.neonBullets.forEach(scaleX);
    state.neonShrapnel.forEach(s => { s.x *= k; s.originX *= k; });
    if(neonPointer.x != null) neonPointer.x *= k;
    if(neonTouchTarget) neonTouchTarget.x *= k;
  }
  neonLastW = W;
  if(!state.neonRoundActive) renderNeonIdle();
}, { contextAttributes: { alpha: false }, maxBufferWidth: 1024 });
function resizeNeonCanvas(){ neonCanvasResizer.resize(); }
export function ensureNeonLayout(){
  if(state.neonTeams.length > 0){ resizeNeonCanvas(); renderNeonIdle(); }
}
function worldW(canvas){ return canvas && canvas.height > 0 ? 100 * canvas.width / canvas.height : 190; }
function unitPx(canvas){ return canvas.height / 100; }
// Pixel-sized effects (sparks, float text, rings) scale with the buffer,
// relative to the old 820x389 buffer they were tuned on.
function neonScale(canvas){ return canvas.height / 430; }

/* =========================================================
   PARTICLES (in canvas pixels)
========================================================= */
function spawnNeonParticles(x, y, color, count = 18, scale = 1){
  count = particleCount(count); // lite mode: fewer per burst (js/quality.js)
  const s = scale * neonScale(neonCanvasResizer.getCanvas());
  for(let i = 0; i < count; i++){
    const angle = Math.random() * Math.PI * 2;
    const speed = (Math.random() * 6 + 2) * s;
    state.neonParticles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.2 * s,
      alpha: 1, decay: Math.random() * 0.02 + 0.016, size: (Math.random() * 4 + 2) * s, color
    });
  }
}
function updateNeonParticles(k){
  stepParticles(state.neonParticles, k, { dragX: 0.95, dragY: 0.95 });
}
// World point to canvas pixels, for the pixel-space effects.
function toPx(canvas, x, y){ const u = unitPx(canvas); return { x: x * u, y: y * u }; }

/* =========================================================
   LEVEL FEATURES (current, treasure, vents)
========================================================= */
let neonFlow = 0;          // the Kelp Forest current, units/second (+ = rightward)
let neonVents = [];        // { x, warnAt, eruptAt, endAt, rumbled, blasted }
let neonNextVentAt = 0;
let neonNextChestAt = 0;
let neonBannerUntil = 0;   // the level title shown as a round starts
const VENT_X = [0.2, 0.5, 0.8];
const VENT_HALF_W = 7;
const VENT_WARN_MS = 800;
const VENT_ERUPT_MS = 1300;

function ventXs(W){ return VENT_X.map(f => f * W); }

function updateNeonLevelFeatures(dtSec, elapsedMs, W, canvas){
  const lv = currentLevel();
  neonFlow = lv.current ? Math.sin(elapsedMs / 1000 * Math.PI * 2 / 6.5) * 18 : 0;

  if(lv.treasure && elapsedMs >= neonNextChestAt){
    neonNextChestAt = elapsedMs + 2600 + Math.random() * 1400;
    if(state.neonEnemies.filter(e => e.type === 'chest').length < 2){
      state.neonEnemies.push({
        x: W * (0.12 + Math.random() * 0.76), y: 88 + Math.random() * 4, type: 'chest', hp: 2, maxHp: 2, speed: 0,
        r: 4.6, baseR: 4.6, points: 5, hitFlash: 0, dead: false, wobble: 0, kx: 0, ky: 0, bornAt: performance.now()
      });
    }
  }

  if(lv.vents){
    const now = performance.now();
    if(elapsedMs >= neonNextVentAt){
      neonNextVentAt = elapsedMs + 2200 + Math.random() * 1200;
      const free = ventXs(W).filter(x => !neonVents.some(v => Math.abs(v.x - x) < 1));
      if(free.length){
        const x = free[Math.floor(Math.random() * free.length)];
        neonVents.push({ x, warnAt: now, eruptAt: now + VENT_WARN_MS, endAt: now + VENT_WARN_MS + VENT_ERUPT_MS, rumbled: false, blasted: false });
      }
    }
    for(const v of neonVents){
      if(!v.rumbled){ v.rumbled = true; sfxVentRumble(); }
      if(now < v.eruptAt) continue;
      if(!v.blasted){ v.blasted = true; sfxVentBlast(); triggerShake(neonShake, 4); }
      // Anything in the column pops (the anglerfish just takes a hit
      // every so often); Jack is only pushed up.
      for(const e of state.neonEnemies){
        if(e.dead || e.type === 'chest' || Math.abs(e.x - v.x) > VENT_HALF_W + e.r * 0.4) continue;
        if(e.type === 'warden'){
          if(!e.ventHitAt || now - e.ventHitAt > 300){ e.ventHitAt = now; damageNeonEnemy(e, 1, canvas, 0, -1); }
        } else {
          killNeonEnemy(e, canvas, 'VENT!');
        }
      }
      if(Math.abs(state.neonPlayer.x - v.x) < VENT_HALF_W) state.neonPlayer.y -= 38 * dtSec;
    }
    neonVents = neonVents.filter(v => now < v.endAt);
    state.neonEnemies = state.neonEnemies.filter(e => !e.dead);
  }
}

/* =========================================================
   CREATURES
   Internal types keep the old names: drifter = fish, zapper = squid,
   juggernaut = crab, warden = anglerfish; plus 'chest' (Sunken Ship).
========================================================= */
function edgeSpawnPoint(W, margin, edges = [0, 1, 2, 3]){
  const edge = edges[Math.floor(Math.random() * edges.length)];
  if(edge === 0) return { x: Math.random() * W, y: -margin };
  if(edge === 1) return { x: W + margin, y: Math.random() * 100 };
  if(edge === 2) return { x: Math.random() * W, y: 100 + margin };
  return { x: -margin, y: Math.random() * 100 };
}

// At most this many creatures (not counting a school arriving): the
// screen stays busy without the frame rate falling off on a slow PC.
const NEON_MAX_CREATURES = 13;
function spawnNeonEnemy(W){
  if(state.neonEnemies.filter(e => !e.school).length >= NEON_MAX_CREATURES) return;
  const lv = currentLevel();
  const roll = Math.random();
  let type, r, hp, speed, points, edges;
  if(roll < lv.mix[0] && Math.random() < 0.08){
    // A golden fish: small, fast, zig-zagging, +5.
    const p = edgeSpawnPoint(W, 8, [1, 3]);
    state.neonEnemies.push({ x: p.x, y: p.y, type: 'drifter', golden: true, hp: 1, maxHp: 1, speed: 58 * lv.speed, r: 3.4, baseR: 3.4,
      points: 5, hitFlash: 0, dead: false, wobble: Math.random() * 6, kx: 0, ky: 0, face: p.x < W / 2 ? 1 : -1, heading: 0 });
    return;
  }
  if(roll < lv.mix[0]){ type = 'drifter'; r = 4.4; hp = 1; speed = 26 + Math.random() * 10; points = 1; edges = [1, 3, 1, 3, 0, 2]; }
  else if(roll < lv.mix[0] + lv.mix[1]){ type = 'zapper'; r = 3.2; hp = 1; speed = 50 + Math.random() * 14; points = 2; edges = [0, 1, 2, 3]; }
  else { type = 'juggernaut'; r = 6.6; hp = 3; speed = 15 + Math.random() * 5; points = 3; edges = [1, 2, 3, 2]; }
  const p = edgeSpawnPoint(W, 8, edges);
  state.neonEnemies.push({
    x: p.x, y: p.y, type, hp, maxHp: hp, speed: speed * lv.speed, r, baseR: r,
    points, hitFlash: 0, dead: false, wobble: Math.random() * Math.PI * 2, kx: 0, ky: 0, face: p.x < W / 2 ? 1 : -1, heading: 0
  });
}

// A school of fish: five to seven in a wavy line, swimming straight
// across from one side to the other (they don't chase Jack).
function spawnNeonSchool(W){
  const n = 5 + Math.floor(Math.random() * 3);
  const dir = Math.random() < 0.5 ? 1 : -1;
  const y0 = 18 + Math.random() * 62;
  const id = ++neonSchoolId;
  neonSchools.set(id, { size: n, popped: 0, escaped: 0 });
  const speed = 34 + Math.random() * 10;
  for(let i = 0; i < n; i++){
    state.neonEnemies.push({
      x: dir > 0 ? -6 - i * 7 : W + 6 + i * 7, y: y0, type: 'drifter', school: id, hp: 1, maxHp: 1, speed: 0, r: 3.4, baseR: 3.4,
      points: 1, hitFlash: 0, dead: false, wobble: i * 0.7, kx: 0, ky: 0, face: dir, heading: 0,
      path: { vx: dir * speed, y0, amp: 5, ph: i * 0.7 }
    });
  }
}
// The shark: warned first (a flashing lane), then it charges across.
function warnNeonShark(W){
  const y = 15 + Math.random() * 70;
  neonSharkWarn = { y, dir: Math.random() < 0.5 ? 1 : -1, until: performance.now() + SHARK_WARN_MS };
  sfxSharkWarn();
}
function spawnNeonShark(W){
  const { y, dir } = neonSharkWarn;
  state.neonEnemies.push({
    x: dir > 0 ? -14 : W + 14, y, type: 'shark', hp: 6, maxHp: 6, speed: 0, r: 7, baseR: 7, points: 8,
    hitFlash: 0, dead: false, wobble: 0, kx: 0, ky: 0, face: dir, heading: 0,
    path: { vx: dir * 115, y0: y, amp: 1.5, ph: 0 }
  });
  sfxSharkCharge();
}

function spawnNeonWarden(){
  if(!state.neonRoundActive || state.neonBossSpawnedThisRound) return;
  state.neonBossSpawnedThisRound = true;
  const hp = 12, r = 11;
  const W = worldW(neonCanvasResizer.getCanvas());
  const p = edgeSpawnPoint(W, 14, [1, 3]);
  state.neonEnemies.push({
    x: p.x, y: 25 + Math.random() * 50, type: 'warden', hp, maxHp: hp, speed: 13 + Math.random() * 3,
    r, baseR: r, points: 15, hitFlash: 0, dead: false, wobble: 0, kx: 0, ky: 0, face: p.x < W / 2 ? 1 : -1
  });
  spawnFloatText(neonFloatTexts, (W / 2) * unitPx(neonCanvasResizer.getCanvas()), 18 * unitPx(neonCanvasResizer.getCanvas()), 'ANGLERFISH!', ANGLER_LURE);
}
function scheduleNeonWarden(){
  // A chance (by level) the anglerfish appears, in the middle of the round.
  if(Math.random() > currentLevel().boss) return;
  const delay = 3500 + Math.random() * (NEON_ROUND_SECONDS * 1000 - 8500);
  state.neonBossTimeout = setTimeout(spawnNeonWarden, delay);
}
function clearNeonBossTimeout(){
  if(state.neonBossTimeout) clearTimeout(state.neonBossTimeout);
  state.neonBossTimeout = null;
}

function updateNeonEnemyMovement(e, dtSec, W){
  if(e.type === 'chest'){ e.hitFlash = Math.max(0, e.hitFlash); return; }
  e.wobble += dtSec * 3;
  if(e.path){
    // Schools and sharks swim a set line across, with a wave in it.
    e.x += e.path.vx * dtSec + e.kx * dtSec * 0.3 + neonFlow * dtSec;
    e.y = e.path.y0 + Math.sin(e.wobble * 1.4 + e.path.ph) * e.path.amp;
    e.heading = Math.cos(e.wobble * 1.4 + e.path.ph) * 0.35 * (e.path.vx > 0 ? 1 : -1);
    if(Math.abs(e.x - W / 2) < W / 2) e.entered = true;
    if(e.entered && (e.x < -16 || e.x > W + 16)){
      e.dead = true; e.escaped = true;
      if(e.school && neonSchools.has(e.school)) neonSchools.get(e.school).escaped++;
    }
    const fade = Math.pow(0.0005, dtSec);
    e.kx *= fade; e.ky *= fade;
    return;
  }
  if(e.golden && Math.random() < dtSec * 2.5){ e.kx += (Math.random() - 0.5) * 120; e.ky += (Math.random() - 0.5) * 120; }
  const dx = state.neonPlayer.x - e.x, dy = state.neonPlayer.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist, ny = dy / dist;
  const px = -ny, py = nx; // perpendicular, for an organic wandering wobble
  let wobbleAmt = Math.sin(e.wobble) * 0.4;
  let speed = e.speed;
  // A squid swims in squirts; a crab scuttles sideways as it comes.
  if(e.type === 'zapper') speed *= 0.35 + 1.3 * Math.max(0, Math.sin(e.wobble * 2.2));
  if(e.type === 'juggernaut') wobbleAmt = Math.sin(e.wobble * 1.6) * 0.9;
  e.x += (nx + px * wobbleAmt) * speed * dtSec + e.kx * dtSec + neonFlow * dtSec;
  e.y += (ny + py * wobbleAmt) * speed * dtSec + e.ky * dtSec;
  if(Math.abs(dx) > 1) e.face = dx > 0 ? 1 : -1;
  e.heading = Math.atan2(ny, nx);
  // Knockback from a hit fades out over about a fifth of a second.
  const fade = Math.pow(0.0005, dtSec);
  e.kx *= fade; e.ky *= fade;
}

/* =========================================================
   PICKUPS (timed power-ups)
========================================================= */
function spawnNeonPickup(W, at){
  if(state.neonPickups.length >= NEON_PICKUP_MAX) return;
  const r = Math.random();
  const type = r < 0.27 ? 'power' : r < 0.54 ? 'overdrive' : r < 0.81 ? 'spread' : 'bomb';
  const pos = at || { x: W * 0.08 + Math.random() * W * 0.84, y: 10 + Math.random() * 74 };
  state.neonPickups.push({ x: pos.x, y: pos.y, collected: false, type, spawnedAt: performance.now() });
}

function powerLeft(until, now){ return Math.max(0, until - now); }
function hasPower(now){ return now < state.neonPowerUntil; }
function hasOverdrive(now){ return now < state.neonOverdriveUntil; }
function hasSpread(now){ return now < state.neonSpreadUntil; }

// A ring of bubbles flies out from the Bubble Bomb and pops whatever it
// reaches, carrying on through several.
function triggerNeonNovaBomb(x, y, canvas){
  for(let i = 0; i < NEON_SHRAPNEL_COUNT; i++){
    const angle = (Math.PI * 2 * i) / NEON_SHRAPNEL_COUNT + (Math.random() * 0.3 - 0.15);
    state.neonShrapnel.push({
      x, y, originX: x, originY: y,
      vx: Math.cos(angle) * NEON_SHRAPNEL_SPEED,
      vy: Math.sin(angle) * NEON_SHRAPNEL_SPEED
    });
  }
  const p = toPx(canvas, x, y);
  spawnNeonParticles(p.x, p.y, NEON_BOMB_COLOR, 40, 2);
  spawnShockwave(neonShockwaves, p.x, p.y, '#BFF4FF', { big: true });
  triggerShake(neonShake, 6);
  sfxNeonBomb();
}

function killNeonEnemy(e, canvas, label = null){
  e.dead = true;
  // The combo: pops in quick succession multiply (x2 at 4, x3 at 8), and
  // FRENZY doubles on top (never more than x4 in all).
  const now = performance.now();
  neonCombo = now - neonComboAt < COMBO_MS ? neonCombo + 1 : 1;
  neonComboAt = now;
  const mult = Math.min(4, comboMult() * (neonFrenzy ? 2 : 1));
  const pts = e.points * mult;
  state.neonScore += pts;
  if(neonCombo === 4 || neonCombo === 8) sfxCombo(neonCombo);
  const p = toPx(canvas, e.x, e.y);
  if(e.school && neonSchools.has(e.school)){
    const sc = neonSchools.get(e.school);
    sc.popped++;
    if(sc.popped === sc.size){
      state.neonScore += SCHOOL_BONUS;
      spawnFloatText(neonFloatTexts, p.x, p.y - 26 * neonScale(canvas), `SCHOOL! +${SCHOOL_BONUS}`, '#7FE8FF');
      sfxChest();
    }
  }
  document.getElementById('neonScoreDisplay').textContent = String(state.neonScore);
  const big = e.type === 'warden';
  // Small pops stay small: a combo pops a lot of fish in a few seconds.
  const count = big ? 46 : e.type === 'shark' ? 30 : e.type === 'juggernaut' ? 24 : e.type === 'chest' ? 22 : 9;
  spawnNeonParticles(p.x, p.y, neonEnemyColor(e.type), count, big ? 1.8 : 1);
  // Popped creatures turn into a little burst of bubbles.
  if(e.type !== 'drifter' && e.type !== 'zapper') spawnShockwave(neonShockwaves, p.x, p.y, '#D8F6FF', { big, maxRadius: big ? 46 : 18 + e.r * 1.5 });
  spawnFloatText(neonFloatTexts, p.x, p.y, label ? `${label} +${pts}` : `+${pts}`, e.type === 'chest' || e.golden ? GOLD : mult > 1 ? '#FF9CF2' : '#FFFFFF');
  if(e.type === 'chest') sfxChest();
  else sfxNeonDestroy(big ? 1.4 : e.type === 'juggernaut' ? 1 : 0.5);
  triggerShake(neonShake, big ? 10 : e.type === 'shark' ? 8 : e.type === 'juggernaut' ? 4 : 1.5);
  // Sometimes a power-up drops where it popped (the anglerfish always drops one).
  if(big || (e.type !== 'chest' && Math.random() < NEON_DROP_CHANCE)){
    const W = worldW(canvas);
    spawnNeonPickup(W, { x: Math.max(4, Math.min(W - 4, e.x)), y: Math.max(6, Math.min(90, e.y)) });
  }
}

// A hit that may or may not pop it. (dirX, dirY) is the knock-back direction.
const KNOCKBACK = { drifter: 70, zapper: 60, juggernaut: 34, warden: 12, chest: 0, shark: 0 };
function damageNeonEnemy(e, dmg, canvas, dirX, dirY){
  e.hp -= dmg;
  e.hitFlash = 1;
  e.kx += dirX * KNOCKBACK[e.type];
  e.ky += dirY * KNOCKBACK[e.type];
  if(e.hp <= 0) killNeonEnemy(e, canvas);
  else { if(e.type !== 'chest' && e.type !== 'shark') e.r = e.baseR * (0.65 + 0.35 * (e.hp / e.maxHp)); sfxNeonHitEnemy(); }
}

function updateNeonShrapnel(dtSec, canvas){
  state.neonShrapnel.forEach(s => { s.x += s.vx * dtSec; s.y += s.vy * dtSec; });
  state.neonShrapnel = state.neonShrapnel.filter(s => Math.hypot(s.x - s.originX, s.y - s.originY) < NEON_SHRAPNEL_MAX_DIST);
  for(const s of state.neonShrapnel){
    for(const e of state.neonEnemies){
      if(e.dead) continue;
      if(Math.hypot(s.x - e.x, s.y - e.y) < NEON_SHRAPNEL_HIT_R + e.r) killNeonEnemy(e, canvas);
    }
  }
  state.neonEnemies = state.neonEnemies.filter(e => !e.dead);
}

function collectNeonPickup(pu, canvas){
  const p = toPx(canvas, pu.x, pu.y);
  spawnNeonParticles(p.x, p.y, neonPickupColor(pu.type), 20, 1);
  spawnShockwave(neonShockwaves, p.x, p.y, neonPickupColor(pu.type), {});
  sfxNeonPickup();
  const until = performance.now() + NEON_POWERUP_MS;
  if(pu.type === 'power') state.neonPowerUntil = until;
  else if(pu.type === 'overdrive') state.neonOverdriveUntil = until;
  else if(pu.type === 'spread') state.neonSpreadUntil = until;
  else if(pu.type === 'bomb') triggerNeonNovaBomb(pu.x, pu.y, canvas);
  const label = pu.type === 'power' ? 'PEARLS!' : pu.type === 'overdrive' ? 'TURBO!' : pu.type === 'spread' ? 'BUBBLE FAN!' : 'BUBBLE BOMB!';
  spawnFloatText(neonFloatTexts, p.x, p.y - 20 * neonScale(canvas), label, neonPickupColor(pu.type));
}

/* =========================================================
   LIFE-LOST FEEDBACK — same technique as Star Defender's, plus a shake.
========================================================= */
function triggerNeonLifeLostFeedback(){
  replayClass(document.getElementById('neonPlayArea'), 'life-lost', 620);
  replayClass(document.getElementById('neonLivesDisplay'), 'pulse', 720);
  triggerShake(neonShake, 8);
}

/* =========================================================
   INPUT
   Keyboard: WASD / arrows move, SPACE blows bubbles where Jack faces.
   Mouse: Jack aims at the pointer; hold the button to keep blowing.
   Touch: the finger is both where Jack heads and what he aims at.
========================================================= */
const neonKeysDown = {};
let neonTouchTarget = null;
let neonAimAngle = -Math.PI / 2;
const neonPointer = { x: null, y: null, down: false };
let neonSpaceDown = false;
let neonMuzzleUntil = 0;
// Jack's swim direction, for which way his tentacles trail.
let neonSwimX = 0, neonSwimY = 0;

window.addEventListener('keydown', (e) => {
  if(!state.neonRoundActive) return;
  const tag = e.target.tagName;
  if(tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = e.key.toLowerCase();
  if(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)){
    neonKeysDown[k] = true;
    e.preventDefault();
  } else if(k === ' '){
    if(!neonSpaceDown) tryNeonShot(true);
    neonSpaceDown = true;
    e.preventDefault();
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if(k === ' ') neonSpaceDown = false;
  else neonKeysDown[k] = false;
});

const neonPlayAreaEl = document.getElementById('neonPlayArea');
function neonPointFromEvent(clientX, clientY){
  const canvas = neonCanvasResizer.getCanvas();
  const rect = canvas.getBoundingClientRect();
  const W = worldW(canvas);
  return { x: ((clientX - rect.left) / rect.width) * W, y: ((clientY - rect.top) / rect.height) * 100 };
}

neonPlayAreaEl.addEventListener('pointermove', (e) => {
  const pt = neonPointFromEvent(e.clientX, e.clientY);
  neonPointer.x = pt.x; neonPointer.y = pt.y;
  if(e.pointerType === 'touch' && neonPointer.down) neonTouchTarget = pt;
});
neonPlayAreaEl.addEventListener('pointerdown', (e) => {
  if(!state.neonRoundActive) return;
  const pt = neonPointFromEvent(e.clientX, e.clientY);
  neonPointer.x = pt.x; neonPointer.y = pt.y;
  neonPointer.down = true;
  if(e.pointerType === 'touch') neonTouchTarget = pt;
  tryNeonShot(true);
  e.preventDefault();
});
function releaseNeonTrigger(){ neonPointer.down = false; neonTouchTarget = null; }
window.addEventListener('pointerup', releaseNeonTrigger);
window.addEventListener('pointercancel', releaseNeonTrigger);
window.addEventListener('blur', () => { releaseNeonTrigger(); neonSpaceDown = false; });
// Touch-scrolling the page mid-round would steal the drag.
neonPlayAreaEl.addEventListener('touchstart', (e) => { if(state.neonRoundActive) e.preventDefault(); }, { passive: false });

// Where Jack aims: at the pointer if there is one, otherwise the way he
// last swam (so SPACE fires straight ahead for keyboard players).
function updateNeonAim(){
  if(neonPointer.x != null){
    const dx = neonPointer.x - state.neonPlayer.x, dy = neonPointer.y - state.neonPlayer.y;
    if(Math.hypot(dx, dy) > 1) neonAimAngle = Math.atan2(dy, dx);
  }
}

// Nudges an aim onto the nearest creature within NEON_AIM_ASSIST of it.
function assistedAngle(angle){
  let best = null, bestDiff = NEON_AIM_ASSIST;
  for(const e of state.neonEnemies){
    if(e.dead) continue;
    const a = Math.atan2(e.y - state.neonPlayer.y, e.x - state.neonPlayer.x);
    let diff = Math.abs(a - angle);
    if(diff > Math.PI) diff = Math.PI * 2 - diff;
    if(diff < bestDiff){ bestDiff = diff; best = a; }
  }
  return best === null ? angle : best;
}

// `fresh` = a new press (always fires unless a shot went out a moment
// ago); otherwise it's the held-trigger cadence.
function tryNeonShot(fresh){
  if(!state.neonRoundActive) return;
  const now = performance.now();
  const gap = fresh ? NEON_TAP_MIN_MS : (hasOverdrive(now) ? NEON_FIRE_MS_OVERDRIVE : NEON_FIRE_MS);
  if(now - state.neonLastShotAt < gap) return;
  state.neonLastShotAt = now;
  updateNeonAim();
  const base = assistedAngle(neonAimAngle);
  const pellets = hasSpread(now) ? NEON_SPREAD_PELLETS : 1;
  const speed = hasOverdrive(now) ? NEON_BULLET_SPEED_OVERDRIVE : NEON_BULLET_SPEED;
  const power = hasPower(now);
  const nose = NEON_PLAYER_R * 1.1;
  for(let i = 0; i < pellets; i++){
    const a = pellets === 1 ? base : base - NEON_SPREAD_ARC / 2 + (NEON_SPREAD_ARC * i / (pellets - 1));
    state.neonBullets.push({
      x: state.neonPlayer.x + Math.cos(a) * nose, y: state.neonPlayer.y + Math.sin(a) * nose,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, wob: Math.random() * 6,
      power, pierce: power ? NEON_POWER_PIERCE : 0, hitIds: null, dead: false
    });
  }
  neonMuzzleUntil = now + 90;
  sfxNeonShot();
}

function updateNeonPlayerMovement(dtSec, W){
  const p = state.neonPlayer;
  let dx = 0, dy = 0;
  if(neonKeysDown['w'] || neonKeysDown['arrowup']) dy -= 1;
  if(neonKeysDown['s'] || neonKeysDown['arrowdown']) dy += 1;
  if(neonKeysDown['a'] || neonKeysDown['arrowleft']) dx -= 1;
  if(neonKeysDown['d'] || neonKeysDown['arrowright']) dx += 1;
  if(neonTouchTarget){
    const tdx = neonTouchTarget.x - p.x, tdy = neonTouchTarget.y - p.y;
    const tdist = Math.hypot(tdx, tdy);
    if(tdist > 3){ dx += tdx / tdist; dy += tdy / tdist; }
  }
  const mag = Math.hypot(dx, dy);
  const ix = mag > 0 ? dx / mag : 0, iy = mag > 0 ? dy / mag : 0;
  if(currentLevel().ice){
    // Frozen Sea: Jack speeds up and slows down gradually, so he slides.
    const accel = 150;
    p.vx = (p.vx || 0) + ix * accel * dtSec;
    p.vy = (p.vy || 0) + iy * accel * dtSec;
    const sp = Math.hypot(p.vx, p.vy);
    if(sp > NEON_PLAYER_SPEED * 1.1){ p.vx *= NEON_PLAYER_SPEED * 1.1 / sp; p.vy *= NEON_PLAYER_SPEED * 1.1 / sp; }
    const drag = Math.pow(mag > 0 ? 0.6 : 0.35, dtSec);
    p.vx *= drag; p.vy *= drag;
  } else {
    p.vx = ix * NEON_PLAYER_SPEED;
    p.vy = iy * NEON_PLAYER_SPEED;
  }
  p.x += p.vx * dtSec + neonFlow * 0.7 * dtSec;
  p.y += p.vy * dtSec;
  // The tentacles trail behind his swim, easing round.
  const k = 1 - Math.pow(0.002, dtSec);
  neonSwimX += ((p.vx || 0) / NEON_PLAYER_SPEED - neonSwimX) * k;
  neonSwimY += ((p.vy || 0) / NEON_PLAYER_SPEED - neonSwimY) * k;
  // No pointer to face (keyboard only): face the way he's swimming.
  if(mag > 0 && neonPointer.x == null) neonAimAngle = Math.atan2(iy, ix);
  if(p.x < NEON_PLAYER_R || p.x > W - NEON_PLAYER_R) p.vx = 0;
  if(p.y < NEON_PLAYER_R || p.y > 100 - NEON_PLAYER_R) p.vy = 0;
  p.x = Math.max(NEON_PLAYER_R, Math.min(W - NEON_PLAYER_R, p.x));
  p.y = Math.max(NEON_PLAYER_R, Math.min(100 - NEON_PLAYER_R, p.y));
}

/* =========================================================
   PHYSICS / GAME TICK
========================================================= */
// Contact ALWAYS removes the touching creature (it swims off in a puff),
// even during the post-hit invulnerability window — only whether it also
// costs a heart depends on `wasInvuln`. Chests are scenery: no contact.
function checkNeonPlayerCollisions(canvas){
  const now = performance.now();
  const wasInvuln = now < state.neonInvulnUntil;
  let tookHit = false;
  for(const e of state.neonEnemies){
    if(e.dead || e.type === 'chest') continue;
    const dx = state.neonPlayer.x - e.x, dy = state.neonPlayer.y - e.y;
    if(Math.hypot(dx, dy) < NEON_PLAYER_R + e.r * 0.85){
      if(e.type !== 'shark') e.dead = true; // no points for a bump, only for a bubble (the shark charges on)
      const safe = wasInvuln || tookHit;
      if(e.type === 'shark' && safe) continue;   // it charges on through; one heart per bump
      const p = toPx(canvas, e.x, e.y);
      spawnNeonParticles(p.x, p.y, safe ? '#FFFFFF' : '#FF6B6B', safe ? 12 : 22, safe ? 0.8 : 1.2);
      if(!safe){
        tookHit = true;
        state.neonLives = Math.max(0, state.neonLives - 1);
        renderNeonLives();
        triggerNeonLifeLostFeedback();
        state.neonInvulnUntil = now + 1000;
        if(state.neonLives > 0) sfxNeonHit();
      }
    }
  }
  state.neonEnemies = state.neonEnemies.filter(e => !e.dead);
}

function updateNeonBullets(dtSec, canvas, W){
  for(const b of state.neonBullets){
    b.x += b.vx * dtSec; b.y += b.vy * dtSec - 6 * dtSec; // bubbles drift up a touch
    if(b.x < -8 || b.x > W + 8 || b.y < -8 || b.y > 108){ b.dead = true; continue; }
    const hitR = b.power ? NEON_BULLET_R_POWER : NEON_BULLET_R;
    for(const e of state.neonEnemies){
      if(e.dead || (b.hitIds && b.hitIds.includes(e))) continue;
      if(Math.hypot(b.x - e.x, b.y - e.y) >= hitR + e.r) continue;
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const p = toPx(canvas, b.x, b.y);
      spawnNeonParticles(p.x, p.y, '#D8F6FF', 3, 0.6);
      damageNeonEnemy(e, b.power ? 2 : 1, canvas, b.vx / sp, b.vy / sp);
      if(b.pierce > 0){ b.pierce--; (b.hitIds = b.hitIds || []).push(e); }
      else { b.dead = true; break; }
    }
  }
  state.neonBullets = state.neonBullets.filter(b => !b.dead);
  state.neonEnemies = state.neonEnemies.filter(e => !e.dead);
}

function updateNeonGame(dt, elapsedMs){
  const dtSec = Math.min(0.05, dt / 1000);
  const canvas = neonCanvasResizer.getCanvas();
  const W = worldW(canvas);

  updateNeonLevelFeatures(dtSec, elapsedMs, W, canvas);
  updateNeonPlayerMovement(dtSec, W);
  updateNeonAim();
  if(neonPointer.down || neonSpaceDown) tryNeonShot(false);

  const now = performance.now();
  state.neonEnemies.forEach(e => {
    updateNeonEnemyMovement(e, dtSec, W);
    if(e.hitFlash > 0) e.hitFlash -= dtSec * 4;
  });
  state.neonEnemies = state.neonEnemies.filter(e => !e.dead);
  // Unopened chests sink back into the sand after a while.
  state.neonEnemies = state.neonEnemies.filter(e => e.type !== 'chest' || now - e.bornAt < 6500);

  updateNeonBullets(dtSec, canvas, W);
  updateNeonShrapnel(dtSec, canvas);
  checkNeonPlayerCollisions(canvas);

  for(const pu of state.neonPickups){
    if(pu.collected) continue;
    pu.x += neonFlow * 0.5 * dtSec;
    if(Math.hypot(state.neonPlayer.x - pu.x, state.neonPlayer.y - pu.y) < NEON_PLAYER_R + NEON_PICKUP_R + 1){
      pu.collected = true;
      collectNeonPickup(pu, canvas);
    }
  }
  state.neonPickups = state.neonPickups.filter(pu => !pu.collected && (now - pu.spawnedAt) < NEON_PICKUP_LIFE_MS);

  const k = frameFactor(dt);
  updateNeonParticles(k);
  neonFloatTexts = updateFloatTexts(neonFloatTexts, k);
  neonShockwaves = updateShockwaves(neonShockwaves);
}

/* =========================================================
   RENDERING — THE WATER (one cached backdrop per level)
========================================================= */
// A tiny seeded random, so each level's scenery is the same every time.
function seeded(seed){ return () => (seed = (seed * 9301 + 49297) % 233280) / 233280; }

function paintWater(ctx, w, h, stops){
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  stops.forEach(([at, c]) => bg.addColorStop(at, c));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
}
function paintRays(ctx, w, h, alpha){
  ctx.fillStyle = `rgba(200,240,255,${alpha})`;
  for(const [x0, spread] of [[0.12, 0.07], [0.33, 0.05], [0.55, 0.08], [0.78, 0.06], [0.93, 0.04]]){
    ctx.beginPath();
    ctx.moveTo(w * (x0 - 0.025), 0);
    ctx.lineTo(w * (x0 + 0.025), 0);
    ctx.lineTo(w * (x0 + 0.03 + spread + 0.08), h * 0.9);
    ctx.lineTo(w * (x0 - 0.02 + 0.08), h * 0.9);
    ctx.closePath();
    ctx.fill();
  }
}
// A wavy sea bed along the bottom.
function paintFloor(ctx, w, h, color, top = 0.9, rnd = Math.random){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, h);
  const steps = 12;
  for(let i = 0; i <= steps; i++){
    const x = (i / steps) * w;
    ctx.lineTo(x, h * (top + Math.sin(i * 1.7) * 0.015 + rnd() * 0.012));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

const PAINTERS = {
  reef(ctx, w, h){
    const rnd = seeded(11);
    paintWater(ctx, w, h, [[0, '#2BB3D6'], [0.5, '#0F6A97'], [1, '#08385E']]);
    paintRays(ctx, w, h, 0.07);
    paintFloor(ctx, w, h, '#E9D49A', 0.9, rnd);
    // Coral: branching fans and round brain coral along the bottom.
    const corals = ['#FF6F91', '#FF9A3D', '#C86BFA', '#FF5F6D'];
    for(let i = 0; i < 9; i++){
      const x = w * (0.04 + i * 0.115 + rnd() * 0.04), base = h * 0.92;
      ctx.fillStyle = corals[i % corals.length];
      if(i % 3 === 1){
        ctx.beginPath(); ctx.ellipse(x, base, h * 0.05, h * 0.035, 0, Math.PI, 0); ctx.fill();
      } else {
        ctx.strokeStyle = ctx.fillStyle; ctx.lineCap = 'round'; ctx.lineWidth = h * 0.014;
        ctx.beginPath();
        for(const a of [-0.6, -0.2, 0.25, 0.6]){
          const len = h * (0.08 + rnd() * 0.06);
          ctx.moveTo(x, base); ctx.lineTo(x + Math.sin(a) * len, base - Math.cos(a) * len);
          ctx.moveTo(x + Math.sin(a) * len * 0.6, base - Math.cos(a) * len * 0.6);
          ctx.lineTo(x + Math.sin(a + 0.5) * len * 0.95, base - Math.cos(a + 0.5) * len * 0.95);
        }
        ctx.stroke();
      }
    }
  },
  kelp(ctx, w, h){
    const rnd = seeded(23);
    paintWater(ctx, w, h, [[0, '#3FA58A'], [0.5, '#17614F'], [1, '#08302A']]);
    paintRays(ctx, w, h, 0.06);
    // Far kelp, dark and still (the near kelp sways, drawn each frame).
    ctx.strokeStyle = 'rgba(12,60,40,0.7)'; ctx.lineWidth = h * 0.02; ctx.lineCap = 'round';
    ctx.beginPath();
    for(let i = 0; i < 14; i++){
      const x = w * (i / 13), top = h * (0.25 + rnd() * 0.3);
      ctx.moveTo(x, h);
      ctx.bezierCurveTo(x + h * 0.04, h * 0.75, x - h * 0.04, h * 0.5, x + h * 0.02, top);
    }
    ctx.stroke();
    paintFloor(ctx, w, h, '#5B6B4A', 0.92, rnd);
    ctx.fillStyle = '#46523A';
    for(let i = 0; i < 6; i++){ ctx.beginPath(); ctx.ellipse(w * rnd(), h * 0.95, h * (0.04 + rnd() * 0.04), h * 0.03, 0, Math.PI, 0); ctx.fill(); }
  },
  ship(ctx, w, h){
    const rnd = seeded(37);
    paintWater(ctx, w, h, [[0, '#3E7EA0'], [0.5, '#1C4A66'], [1, '#0B2335']]);
    paintRays(ctx, w, h, 0.05);
    // The wreck: a tilted hull with portholes and a broken mast.
    const sx = w * 0.62, sy = h * 0.86;
    ctx.save();
    ctx.translate(sx, sy); ctx.rotate(-0.12);
    ctx.fillStyle = '#3B2A1E';
    ctx.beginPath();
    ctx.moveTo(-h * 0.5, -h * 0.12); ctx.lineTo(h * 0.55, -h * 0.16);
    ctx.lineTo(h * 0.42, h * 0.1); ctx.lineTo(-h * 0.4, h * 0.1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2A1D14';
    ctx.fillRect(-h * 0.05, -h * 0.55, h * 0.03, h * 0.42);
    ctx.fillRect(-h * 0.2, -h * 0.4, h * 0.3, h * 0.02);
    ctx.fillStyle = '#1A2F3D';
    for(let i = 0; i < 5; i++){ ctx.beginPath(); ctx.arc(-h * 0.3 + i * h * 0.15, -h * 0.03, h * 0.022, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    paintFloor(ctx, w, h, '#B9A57A', 0.92, rnd);
    // An anchor on its side.
    ctx.strokeStyle = '#4A5560'; ctx.lineWidth = h * 0.01;
    ctx.beginPath(); ctx.arc(w * 0.18, h * 0.9, h * 0.035, 0.2, Math.PI - 0.2); ctx.moveTo(w * 0.18, h * 0.9 + h * 0.035); ctx.lineTo(w * 0.18, h * 0.84); ctx.stroke();
  },
  ice(ctx, w, h){
    const rnd = seeded(53);
    paintWater(ctx, w, h, [[0, '#A8E6FF'], [0.35, '#4E9CCB'], [1, '#14446E']]);
    paintRays(ctx, w, h, 0.09);
    // Icebergs hanging down from the frozen surface.
    ctx.fillStyle = '#E8F8FF';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    let x = 0;
    while(x < w){
      const bw = h * (0.12 + rnd() * 0.2);
      ctx.lineTo(x + bw * 0.5, h * (0.05 + rnd() * 0.16));
      ctx.lineTo(x + bw, h * 0.02);
      x += bw;
    }
    ctx.lineTo(w, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(160,215,245,0.6)';
    ctx.fillRect(0, 0, w, h * 0.02);
    paintFloor(ctx, w, h, '#D7EEF8', 0.93, rnd);
  },
  volcano(ctx, w, h){
    const rnd = seeded(71);
    paintWater(ctx, w, h, [[0, '#5B3550'], [0.5, '#2E1528'], [1, '#140712']]);
    // A warm glow over the vents.
    const glow = ctx.createLinearGradient(0, h * 0.6, 0, h);
    glow.addColorStop(0, 'rgba(255,90,40,0)');
    glow.addColorStop(1, 'rgba(255,90,40,0.28)');
    ctx.fillStyle = glow; ctx.fillRect(0, h * 0.6, w, h * 0.4);
    paintFloor(ctx, w, h, '#2A1B1F', 0.9, rnd);
    // The three vents: dark cones with a glowing mouth.
    for(const f of VENT_X){
      const vx = w * f, base = h;
      ctx.fillStyle = '#3A2428';
      ctx.beginPath(); ctx.moveTo(vx - h * 0.1, base); ctx.lineTo(vx - h * 0.035, h * 0.86); ctx.lineTo(vx + h * 0.035, h * 0.86); ctx.lineTo(vx + h * 0.1, base); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FF7A2E';
      ctx.beginPath(); ctx.ellipse(vx, h * 0.862, h * 0.035, h * 0.009, 0, 0, Math.PI * 2); ctx.fill();
    }
  },
  deep(ctx, w, h){
    const rnd = seeded(97);
    paintWater(ctx, w, h, [[0, '#0B2140'], [0.5, '#06122A'], [1, '#02060F']]);
    // Far-off glowing specks.
    for(let i = 0; i < 70; i++){
      ctx.globalAlpha = 0.2 + rnd() * 0.5;
      ctx.fillStyle = rnd() < 0.5 ? '#6FF7FF' : '#C59BFF';
      ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, h * (0.0015 + rnd() * 0.003), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    paintFloor(ctx, w, h, '#0A0F18', 0.94, rnd);
  }
};
const BACKDROPS = {};
function drawLevelBackdrop(ctx, canvas){
  const theme = currentLevel().theme;
  if(!BACKDROPS[theme]) BACKDROPS[theme] = createBackdrop(PAINTERS[theme]);
  BACKDROPS[theme](ctx, canvas);
}

// Drifting specks: rising bubbles on most levels, falling snow on the
// Frozen Sea, glowing plankton in The Deep. Positions come from the
// clock, so there's no state to keep.
const SPECKS = Array.from({ length: 20 }, (_, i) => ({ fx: (i * 0.6180339) % 1, off: (i * 37) % 100, v: 4 + (i % 7) * 1.6, s: 0.25 + (i % 4) * 0.12 }));
function drawAmbient(ctx, u, W, now){
  const lv = currentLevel();
  const t = now / 1000;
  if(lv.theme === 'ice'){
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for(const s of SPECKS){
      const y = (s.off + t * s.v * 0.8) % 104 - 2;
      const x = (s.fx * W + Math.sin(t + s.off) * 2) % W;
      ctx.fillRect(x * u, y * u, s.s * 1.4 * u, s.s * 1.4 * u);
    }
    return;
  }
  if(lv.theme === 'deep'){
    for(const s of SPECKS){
      ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.3 + s.off));
      ctx.fillStyle = s.off % 2 ? '#6FF7FF' : '#C59BFF';
      const y = (s.off + t * s.v * 0.3) % 100;
      ctx.fillRect(((s.fx * W + neonFlowShift(t)) % W) * u, (100 - y) * u, s.s * u, s.s * u);
    }
    ctx.globalAlpha = 1;
    return;
  }
  // Rising bubbles: rings, all in one stroke.
  ctx.strokeStyle = 'rgba(220,248,255,0.55)';
  ctx.lineWidth = Math.max(1, u * 0.18);
  ctx.beginPath();
  for(const s of SPECKS){
    const y = 104 - ((s.off + t * s.v * 1.4) % 108);
    const x = ((s.fx * W + Math.sin(t * 1.5 + s.off) * 1.5 + neonFlowShift(t)) % W + W) % W;
    const r = s.s * 1.6 * u;
    ctx.moveTo(x * u + r, y * u);
    ctx.arc(x * u, y * u, r, 0, Math.PI * 2);
  }
  ctx.stroke();
}
// How far the Kelp current has carried the drifting specks.
function neonFlowShift(t){ return currentLevel().current ? Math.cos(t * Math.PI * 2 / 6.5) * -18 : 0; }

// Kelp Forest's near kelp: ribbons swaying with the current, one fill.
const KELP = Array.from({ length: 7 }, (_, i) => ({ fx: 0.05 + i * 0.15 + (i % 2) * 0.03, top: 30 + (i * 13) % 28, ph: i * 1.3 }));
function drawKelp(ctx, u, W, now){
  const t = now / 1000;
  ctx.fillStyle = 'rgba(46,140,80,0.85)';
  ctx.beginPath();
  for(const k of KELP){
    const x0 = k.fx * W, segs = 6, half = 1.1;
    const pts = [];
    for(let s = 0; s <= segs; s++){
      const f = s / segs;
      const y = 100 - f * (100 - k.top);
      const sway = (Math.sin(t * 1.6 + k.ph + f * 2) * 2.5 + neonFlow * 0.25) * f * f * 1.6;
      pts.push([x0 + sway, y]);
    }
    ctx.moveTo((pts[0][0] - half) * u, pts[0][1] * u);
    for(const [x, y] of pts) ctx.lineTo((x - half) * u, y * u);
    for(let s = pts.length - 1; s >= 0; s--) ctx.lineTo((pts[s][0] + half) * u, pts[s][1] * u);
    ctx.closePath();
  }
  ctx.fill();
}

// Volcano vents: a pulsing glow while it's about to blow, then a
// column of rushing bubbles.
function drawVents(ctx, u, now){
  for(const v of neonVents){
    const x = v.x * u;
    if(now < v.eruptAt){
      const k = (now - v.warnAt) / VENT_WARN_MS;
      drawGlow(ctx, x, 86 * u, (6 + 6 * k) * u, '#FF7A2E', 0.4 + 0.5 * Math.abs(Math.sin(now / 70)), 1.6);
      continue;
    }
    const life = (now - v.eruptAt) / VENT_ERUPT_MS;
    const fade = life < 0.15 ? life / 0.15 : life > 0.8 ? (1 - life) / 0.2 : 1;
    ctx.globalAlpha = 0.22 * fade;
    ctx.fillStyle = '#FFB27A';
    ctx.fillRect(x - VENT_HALF_W * u, 0, VENT_HALF_W * 2 * u, 87 * u);
    ctx.globalAlpha = 0.8 * fade;
    ctx.strokeStyle = '#FFE6C8';
    ctx.lineWidth = Math.max(1, u * 0.3);
    ctx.beginPath();
    for(let i = 0; i < 14; i++){
      const y = 87 - ((now - v.eruptAt) / 1000 * 70 + i * 7) % 88;
      const bx = v.x + Math.sin(i * 2.1 + now / 120) * (VENT_HALF_W * 0.6);
      const r = (0.6 + (i % 3) * 0.4) * u;
      ctx.moveTo(bx * u + r, y * u);
      ctx.arc(bx * u, y * u, r, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/* =========================================================
   RENDERING — CREATURES, JACK, BUBBLES
========================================================= */
function drawNeonPickup(ctx, u, pu, now){
  const x = pu.x * u, y = pu.y * u;
  const left = NEON_PICKUP_LIFE_MS - (now - pu.spawnedAt);
  // Blinks in its last two seconds so the class knows to grab it.
  if(left < 2000 && Math.floor(now / 120) % 2 === 0) return;
  const bob = Math.sin(now / 300 + pu.spawnedAt) * 0.6 * u;
  const color = neonPickupColor(pu.type);
  const r = NEON_PICKUP_R * u;
  drawGlow(ctx, x, y + bob, r * 2.2, color, 0.45, 1.6);
  ctx.save();
  ctx.translate(x, y + bob);
  // The bubble it floats in.
  ctx.fillStyle = 'rgba(200,240,255,0.18)';
  ctx.strokeStyle = 'rgba(235,252,255,0.9)';
  ctx.lineWidth = Math.max(1.2, u * 0.3);
  ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = color;
  if(pu.type === 'power'){
    // A pearl with a shine.
    ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-r * 0.2, -r * 0.2, r * 0.18, 0, Math.PI * 2); ctx.fill();
  } else if(pu.type === 'overdrive'){
    // Two chevrons: fast!
    ctx.beginPath();
    for(const ox of [-0.32, 0.18]){
      ctx.moveTo(r * (ox - 0.15), -r * 0.5); ctx.lineTo(r * (ox + 0.3), 0); ctx.lineTo(r * (ox - 0.15), r * 0.5);
      ctx.lineTo(r * (ox - 0.02), 0); ctx.closePath();
    }
    ctx.fill();
  } else if(pu.type === 'spread'){
    ctx.beginPath();
    for(const [bx, by, br] of [[-0.38, 0.15, 0.24], [0, -0.25, 0.28], [0.38, 0.15, 0.24]]){
      ctx.moveTo(r * (bx + br), r * by); ctx.arc(r * bx, r * by, r * br, 0, Math.PI * 2);
    }
    ctx.fill();
  } else {
    // A starburst.
    ctx.beginPath();
    for(let i = 0; i < 16; i++){
      const a = (Math.PI * i) / 8 + now / 600;
      const rad = i % 2 === 0 ? r * 0.75 : r * 0.35;
      if(i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// An eye: white, a pupil looking toward Jack, and (when grumpy) a brow.
function drawEye(ctx, x, y, r, lookX, lookY, brow){
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  // The pupil and the cross brow in ONE fill (the brow used to be a
  // stroke: a stroke per creature per frame added up once the water
  // got busy).
  ctx.fillStyle = '#1D2230';
  ctx.beginPath(); ctx.arc(x + lookX * r * 0.35, y + lookY * r * 0.35, r * 0.5, 0, Math.PI * 2);
  if(brow){
    ctx.moveTo(x - r * 1.15, y - r * 1.55); ctx.lineTo(x + r * 1.05, y - r * 1.0);
    ctx.lineTo(x + r * 0.95, y - r * 0.65); ctx.lineTo(x - r * 1.2, y - r * 1.2); ctx.closePath();
  }
  ctx.fill();
}

function drawFish(ctx, e, x, y, r, now, flash){
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(e.face, 1);
  ctx.rotate(Math.max(-0.45, Math.min(0.45, Math.sin(e.heading || 0) * 0.6)));
  const wag = Math.sin(now / (e.golden ? 45 : 80) + e.wobble) * r * 0.32;
  ctx.fillStyle = flash ? '#FFFFFF' : e.golden ? GOLD_FISH : FISH_COLOR;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.68, 0, 0, Math.PI * 2);
  ctx.moveTo(-r * 0.75, 0);
  ctx.lineTo(-r * 1.55, -r * 0.62 + wag);
  ctx.lineTo(-r * 1.35, wag * 0.5);
  ctx.lineTo(-r * 1.55, r * 0.62 + wag);
  ctx.closePath();
  ctx.fill();
  if(e.school){
    // A fish in a school: just an eye (there can be seven of them).
    if(!flash){
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.15, r * 0.24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1D2230';
      ctx.beginPath(); ctx.arc(r * 0.53, -r * 0.15, r * 0.12, 0, Math.PI * 2); ctx.fill();
    }
  } else if(!flash){
    ctx.fillStyle = FISH_FIN;
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.6); ctx.lineTo(r * 0.2, -r * 1.0); ctx.lineTo(r * 0.35, -r * 0.55); ctx.closePath();
    ctx.moveTo(-r * 0.1, r * 0.15); ctx.lineTo(-r * 0.55, r * 0.45 + wag * 0.3); ctx.lineTo(-r * 0.05, r * 0.42); ctx.closePath();
    ctx.fill();
    drawEye(ctx, r * 0.45, -r * 0.15, r * 0.24, 1, 0, true);
  }
  ctx.restore();
}

function drawSquid(ctx, e, x, y, r, now, flash){
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((e.heading || 0));
  const squirt = Math.max(0, Math.sin(e.wobble * 2.2));
  ctx.fillStyle = flash ? '#FFFFFF' : SQUID_COLOR;
  // Mantle pointing the way it swims, fins at the tip.
  ctx.beginPath();
  ctx.ellipse(r * 0.25, 0, r * (1.05 - squirt * 0.12), r * (0.58 + squirt * 0.08), 0, 0, Math.PI * 2);
  ctx.moveTo(r * 1.45, 0); ctx.lineTo(r * 0.85, -r * 0.75); ctx.lineTo(r * 0.75, 0); ctx.lineTo(r * 0.85, r * 0.75); ctx.closePath();
  ctx.fill();
  // Tentacles trailing behind, bunching on a squirt.
  ctx.strokeStyle = flash ? '#FFFFFF' : SQUID_COLOR;
  ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.beginPath();
  for(let i = 0; i < 4; i++){
    const off = (i - 1.5) * r * 0.22;
    const len = r * (1.2 + (1 - squirt) * 0.5);
    const wave = Math.sin(now / 90 + i) * r * 0.15;
    ctx.moveTo(-r * 0.6, off);
    ctx.quadraticCurveTo(-r * 0.6 - len * 0.5, off * (1.6 - squirt) + wave, -r * 0.6 - len, off * (2 - squirt * 1.4) - wave);
  }
  ctx.stroke();
  if(!flash){
    drawEye(ctx, -r * 0.2, -r * 0.3, r * 0.2, 0, 0, false);
    drawEye(ctx, -r * 0.2, r * 0.3, r * 0.2, 0, 0, false);
  }
  ctx.restore();
}

function drawCrab(ctx, e, x, y, r, now, flash){
  ctx.save();
  ctx.translate(x, y);
  const body = flash ? '#FFFFFF' : CRAB_COLOR;
  const snap = Math.abs(Math.sin(now / 160 + e.wobble)) * 0.5;
  const step = Math.sin(now / 70 + e.wobble) * r * 0.12;
  // Legs, one stroke.
  ctx.strokeStyle = flash ? '#FFFFFF' : CRAB_DARK;
  ctx.lineWidth = Math.max(1.2, r * 0.1);
  ctx.beginPath();
  for(const side of [-1, 1]){
    for(let i = 0; i < 3; i++){
      const lx = side * r * (0.55 + i * 0.12), ly = r * (0.05 + i * 0.16);
      const kick = (i % 2 ? step : -step) * side;
      ctx.moveTo(lx, ly);
      ctx.lineTo(side * r * (1.05 + i * 0.1), ly + r * 0.15 + kick);
      ctx.lineTo(side * r * (1.15 + i * 0.12), ly + r * 0.55 + kick);
    }
  }
  // Arms up to the claws, and the eye stalks.
  ctx.moveTo(-r * 0.6, -r * 0.2); ctx.lineTo(-r * 1.0, -r * 0.75);
  ctx.moveTo(r * 0.6, -r * 0.2); ctx.lineTo(r * 1.0, -r * 0.75);
  ctx.moveTo(-r * 0.25, -r * 0.55); ctx.lineTo(-r * 0.3, -r * 0.9);
  ctx.moveTo(r * 0.25, -r * 0.55); ctx.lineTo(r * 0.3, -r * 0.9);
  ctx.stroke();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.95, r * 0.65, 0, 0, Math.PI * 2);
  // Claws: two jaws each, opening and snapping shut.
  for(const side of [-1, 1]){
    const cx = side * r * 1.02, cy = -r * 0.85;
    // The palm, then two long jaws in a V that open and snap.
    ctx.moveTo(cx + r * 0.22, cy + r * 0.1);
    ctx.arc(cx, cy + r * 0.1, r * 0.22, 0, Math.PI * 2);
    for(const jaw of [-1, 1]){
      const a = -Math.PI / 2 + jaw * (0.3 + snap * 0.5);
      const ex = cx + Math.cos(a) * r * 0.36, ey = cy + r * 0.1 + Math.sin(a) * r * 0.36;
      ctx.moveTo(ex + Math.cos(a) * r * 0.3, ey + Math.sin(a) * r * 0.3);
      ctx.ellipse(ex, ey, r * 0.3, r * 0.1, a, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  if(!flash){
    drawEye(ctx, -r * 0.3, -r * 0.98, r * 0.17, 0, 0.5, false);
    drawEye(ctx, r * 0.3, -r * 0.98, r * 0.17, 0, 0.5, false);
    ctx.strokeStyle = '#5A1410'; ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath(); ctx.arc(0, r * 0.15, r * 0.25, Math.PI + 0.4, -0.4); ctx.stroke();
  }
  ctx.restore();
}

function drawAngler(ctx, e, x, y, r, now, flash){
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(e.face, 1);
  const chomp = 0.25 + 0.2 * Math.abs(Math.sin(now / 240));
  // The lure on its stalk, bobbing, with a glow.
  const lx = r * 1.15, ly = -r * 1.35 + Math.sin(now / 260) * r * 0.12;
  ctx.strokeStyle = flash ? '#FFFFFF' : '#5D8FA3';
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.beginPath(); ctx.moveTo(r * 0.1, -r * 0.85); ctx.quadraticCurveTo(r * 0.6, -r * 1.8, lx, ly); ctx.stroke();
  drawGlow(ctx, lx, ly, r * 0.9, ANGLER_LURE, 0.65 + 0.3 * Math.sin(now / 150), 1.7);
  ctx.fillStyle = ANGLER_LURE;
  ctx.beginPath(); ctx.arc(lx, ly, r * 0.17, 0, Math.PI * 2); ctx.fill();
  // Body and tail.
  ctx.fillStyle = flash ? '#FFFFFF' : ANGLER_COLOR;
  ctx.beginPath();
  ctx.arc(0, 0, r, chomp, Math.PI * 2 - chomp);
  ctx.lineTo(r * 0.15, 0);
  ctx.closePath();
  ctx.moveTo(-r * 0.85, 0); ctx.lineTo(-r * 1.45, -r * 0.6); ctx.lineTo(-r * 1.45, r * 0.6); ctx.closePath();
  ctx.fill();
  if(!flash){
    // Teeth along both jaws.
    ctx.fillStyle = '#F4F6F2';
    ctx.beginPath();
    for(let i = 0; i < 4; i++){
      const t = 0.3 + i * 0.17;
      const ax = r * (0.15 + t * 0.85) * Math.cos(chomp), ay = r * (0.15 + t * 0.85) * Math.sin(chomp);
      ctx.moveTo(ax - r * 0.06, -ay); ctx.lineTo(ax + r * 0.06, -ay); ctx.lineTo(ax, -ay + r * 0.17);
      ctx.moveTo(ax - r * 0.06, ay); ctx.lineTo(ax + r * 0.06, ay); ctx.lineTo(ax, ay - r * 0.17);
    }
    ctx.fill();
    drawEye(ctx, r * 0.3, -r * 0.48, r * 0.16, 1, 0, true);
  }
  ctx.restore();
}

// The shark: a long grey body, a tall fin, a toothy grin, a mean eye.
function drawShark(ctx, e, x, y, r, now, flash){
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(e.face, 1);
  ctx.rotate(e.heading || 0);
  const tail = Math.sin(now / 60) * r * 0.25;
  ctx.fillStyle = flash ? '#FFFFFF' : SHARK_COLOR;
  ctx.beginPath();
  ctx.moveTo(r * 1.6, r * 0.05);
  ctx.quadraticCurveTo(r * 0.9, -r * 0.75, -r * 0.6, -r * 0.42);
  ctx.lineTo(-r * 1.25, -r * 0.12);
  ctx.lineTo(-r * 1.9, -r * 0.7 + tail);
  ctx.lineTo(-r * 1.65, r * 0.05 + tail * 0.5);
  ctx.lineTo(-r * 1.9, r * 0.6 + tail);
  ctx.lineTo(-r * 1.25, r * 0.2);
  ctx.quadraticCurveTo(r * 0.5, r * 0.7, r * 1.6, r * 0.05);
  // The fin.
  ctx.moveTo(-r * 0.1, -r * 0.55);
  ctx.lineTo(-r * 0.55, -r * 1.35);
  ctx.lineTo(-r * 0.6, -r * 0.48);
  ctx.closePath();
  ctx.fill();
  if(!flash){
    ctx.fillStyle = '#E8EEF2';
    ctx.beginPath();
    ctx.moveTo(r * 1.5, r * 0.12); ctx.quadraticCurveTo(r * 0.5, r * 0.62, -r * 0.6, r * 0.3); ctx.quadraticCurveTo(r * 0.5, r * 0.3, r * 1.5, r * 0.12);
    ctx.fill();
    // Teeth.
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    for(let i = 0; i < 5; i++){ const tx = r * (0.7 + i * 0.17); ctx.moveTo(tx, r * 0.1); ctx.lineTo(tx + r * 0.08, r * 0.28); ctx.lineTo(tx + r * 0.16, r * 0.1); }
    ctx.fill();
    drawEye(ctx, r * 0.95, -r * 0.22, r * 0.13, 1, 0, true);
  }
  ctx.restore();
}

function drawChest(ctx, e, x, y, r, now, flash){
  const age = now - e.bornAt;
  if(age > 5000 && Math.floor(now / 120) % 2 === 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = flash ? '#FFFFFF' : CHEST_COLOR;
  ctx.fillRect(-r, -r * 0.35, r * 2, r * 1.0);
  ctx.beginPath(); ctx.ellipse(0, -r * 0.35, r, r * 0.55, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.fillRect(-r, -r * 0.4, r * 2, r * 0.14);
  ctx.fillRect(-r * 0.12, -r * 0.5, r * 0.24, r * 0.45);
  // A glint.
  if(Math.floor(now / 400) % 3 === 0){ ctx.fillStyle = '#FFFFFF'; ctx.fillRect(r * 0.5, -r * 0.75, r * 0.14, r * 0.14); }
  ctx.restore();
}

// Every fish at once: the bodies by colour, then all the fins, all the
// eye whites, all the pupils and brows, each ONE fill (it was five fills
// and a save/restore per fish, and a school brings seven at a time).
// Each fish is mirrored to face its way and tilted, as drawFish does.
function drawFishBatch(ctx, u, fishes, now){
  if(!fishes.length) return;
  const glow = currentLevel().glow;
  const pts = fishes.map(e => {
    const r = e.r * u, x = e.x * u, y = e.y * u, f = e.face || 1;
    const t = Math.max(-0.45, Math.min(0.45, Math.sin(e.heading || 0) * 0.6));
    const c = Math.cos(t), sn = Math.sin(t);
    // local (lx, ly) -> canvas
    const at = (lx, ly) => [x + f * (lx * c - ly * sn), y + (lx * sn + ly * c)];
    return { e, r, x, y, f, t, at, flash: e.hitFlash > 0.05, wag: Math.sin(now / (e.golden ? 45 : 80) + e.wobble) * r * 0.32 };
  });
  for(const p of pts){
    if(p.e.golden) drawGlow(ctx, p.x, p.y, p.r * 2.2, GOLD_FISH, 0.6, 1.6);
    else if(glow) drawGlow(ctx, p.x, p.y, p.r * 2, FISH_COLOR, 0.4, 1.7);
  }
  const poly = (list) => { ctx.moveTo(list[0][0], list[0][1]); for(let i = 1; i < list.length; i++) ctx.lineTo(list[i][0], list[i][1]); ctx.closePath(); };
  // Bodies and tails, by colour.
  for(const [color, pick] of [['#FFFFFF', p => p.flash], [GOLD_FISH, p => !p.flash && p.e.golden], [FISH_COLOR, p => !p.flash && !p.e.golden]]){
    const group = pts.filter(pick);
    if(!group.length) continue;
    ctx.fillStyle = color;
    ctx.beginPath();
    for(const p of group){
      const { r, at, wag } = p;
      const rot = p.f > 0 ? p.t : -p.t;   // a mirrored tilt turns the other way
      ctx.moveTo(p.x + Math.cos(rot) * r, p.y + Math.sin(rot) * r);
      ctx.ellipse(p.x, p.y, r, r * 0.68, rot, 0, Math.PI * 2);
      poly([at(-r * 0.75, 0), at(-r * 1.55, -r * 0.62 + wag), at(-r * 1.35, wag * 0.5), at(-r * 1.55, r * 0.62 + wag)]);
    }
    ctx.fill();
  }
  const live = pts.filter(p => !p.flash);
  // Fins (not on the small fish of a school).
  ctx.fillStyle = FISH_FIN;
  ctx.beginPath();
  for(const p of live){
    if(p.e.school) continue;
    const { r, at, wag } = p;
    poly([at(-r * 0.3, -r * 0.6), at(r * 0.2, -r * 1.0), at(r * 0.35, -r * 0.55)]);
    poly([at(-r * 0.1, r * 0.15), at(-r * 0.55, r * 0.45 + wag * 0.3), at(-r * 0.05, r * 0.42)]);
  }
  ctx.fill();
  // Eye whites, then pupils and cross brows.
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for(const p of live){
    const [ex, ey] = p.at(p.r * 0.45, -p.r * 0.15), er = p.r * 0.24;
    ctx.moveTo(ex + er, ey); ctx.arc(ex, ey, er, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = '#1D2230';
  ctx.beginPath();
  for(const p of live){
    const { r, at } = p, er = r * 0.24;
    const [px, py] = at(r * 0.45 + er * 0.35, -r * 0.15);
    ctx.moveTo(px + er * 0.5, py); ctx.arc(px, py, er * 0.5, 0, Math.PI * 2);
    if(!p.e.school) poly([at(r * 0.45 - er * 1.15, -r * 0.15 - er * 1.55), at(r * 0.45 + er * 1.05, -r * 0.15 - er * 1.0),
      at(r * 0.45 + er * 0.95, -r * 0.15 - er * 0.65), at(r * 0.45 - er * 1.2, -r * 0.15 - er * 1.2)]);
  }
  ctx.fill();
}

function drawNeonEnemy(ctx, u, e, now){
  const x = e.x * u, y = e.y * u;
  const r = e.r * u;
  const flash = e.hitFlash > 0.05;
  if(currentLevel().glow && e.type !== 'chest') drawGlow(ctx, x, y, r * 2, neonEnemyColor(e.type), 0.4, 1.7);
  if(e.golden) drawGlow(ctx, x, y, r * 2.2, GOLD_FISH, 0.6, 1.6);
  if(e.type === 'drifter') drawFish(ctx, e, x, y, r, now, flash);
  else if(e.type === 'shark') drawShark(ctx, e, x, y, r, now, flash);
  else if(e.type === 'zapper') drawSquid(ctx, e, x, y, r, now, flash);
  else if(e.type === 'juggernaut') drawCrab(ctx, e, x, y, r, now, flash);
  else if(e.type === 'chest') drawChest(ctx, e, x, y, r, now, flash);
  else drawAngler(ctx, e, x, y, r, now, flash);

  if(e.maxHp > 1){
    if(e.type === 'warden'){
      const bw = r * 2.2, bh = Math.max(4, u * 1.1), bx = x - bw / 2, by = y - r * 1.9 - u * 2;
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = flash ? '#fff' : ANGLER_LURE;
      ctx.fillRect(bx, by, bw * (e.hp / e.maxHp), bh);
    } else {
      const gap = u * 1.4, dot = Math.max(1.5, u * 0.45), startX = x - ((e.maxHp - 1) * gap) / 2;
      const top = e.type === 'juggernaut' ? y - r * 1.55 : y - r * 1.15;
      for(let i = 0; i < e.maxHp; i++){
        ctx.beginPath();
        ctx.fillStyle = i < e.hp ? '#ffffff' : 'rgba(255,255,255,0.28)';
        ctx.arc(startX + i * gap, top, dot, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

// Jack the jellyfish: his bell pulses as he swims and squeezes when he
// blows a bubble, his tentacles trail behind his swim, and three dots
// show where he's aiming. Dizzy crosses for a moment after a bump.
function drawJack(ctx, u, now, x, y, aim = neonAimAngle, invulnUntil = state.neonInvulnUntil){
  const r = NEON_PLAYER_R * JACK_DRAW * u;
  const invuln = now < invulnUntil;
  const shot = now < neonMuzzleUntil ? (neonMuzzleUntil - now) / 90 : 0;
  const beat = 0.5 + 0.5 * Math.sin(now / 170);
  const sx = 1 + 0.05 * beat + 0.12 * shot, sy = 1 - 0.05 * beat - 0.1 * shot;
  ctx.save();
  if(invuln && Math.floor(now / 100) % 2 === 0) ctx.globalAlpha = 0.4;
  drawGlow(ctx, x, y, r * 2.3, '#C9B8F0', 0.35, 1.7);

  // Aim dots.
  ctx.fillStyle = '#FFFFFF';
  for(let i = 0; i < 3; i++){
    const d = r * (1.65 + i * 0.5);
    ctx.globalAlpha = (invuln ? 0.3 : 0.8) - i * 0.2;
    ctx.beginPath(); ctx.arc(x + Math.cos(aim) * d, y + Math.sin(aim) * d, r * (0.13 - i * 0.025), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = invuln && Math.floor(now / 100) % 2 === 0 ? 0.4 : 1;   // blinks after a bump

  ctx.translate(x, y);
  // Tentacles: trailing away from the swim (straight down when still).
  const tx = -neonSwimX * 0.9, ty = 1 - Math.abs(neonSwimY) * 0.2 - neonSwimY * 0.6;
  ctx.strokeStyle = JACK_TENTACLE;
  ctx.lineWidth = Math.max(1.5, r * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for(let i = 0; i < 4; i++){
    const sx0 = (-0.55 + i * 0.37) * r, sy0 = r * 0.2;
    const len = r * (1.35 + 0.15 * beat);
    const wave = Math.sin(now / 140 + i * 1.4) * r * 0.25;
    ctx.moveTo(sx0, sy0);
    ctx.quadraticCurveTo(sx0 + tx * len * 0.5 + wave, sy0 + ty * len * 0.5, sx0 + tx * len - wave * 0.6, sy0 + ty * len);
  }
  ctx.stroke();

  ctx.scale(sx, sy);
  // Bell with a scalloped rim.
  ctx.fillStyle = JACK_BELL;
  ctx.beginPath();
  ctx.moveTo(-r, r * 0.2);
  ctx.bezierCurveTo(-r, -r * 1.3, r, -r * 1.3, r, r * 0.2);
  for(let i = 5; i > 0; i--){
    const x1 = -r + (i - 1) * r * 0.4;
    ctx.quadraticCurveTo(x1 + r * 0.2, r * 0.42, x1, r * 0.2);
  }
  ctx.fill();
  ctx.fillStyle = JACK_LIGHT;
  ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.55, r * 0.28, r * 0.14, -0.55, 0, Math.PI * 2); ctx.fill();
  // Face.
  ctx.fillStyle = 'rgba(242,155,168,0.85)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.55, -r * 0.02, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.55, -r * 0.02, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#333B3C';
  ctx.fillStyle = '#333B3C';
  ctx.lineWidth = Math.max(1, r * 0.09);
  const dizzy = invuln && now > invulnUntil - 1000 && now < invulnUntil - 450;
  if(dizzy){
    ctx.beginPath();
    for(const ex of [-0.28, 0.28]){
      ctx.moveTo(r * (ex - 0.1), -r * 0.33); ctx.lineTo(r * (ex + 0.1), -r * 0.13);
      ctx.moveTo(r * (ex + 0.1), -r * 0.33); ctx.lineTo(r * (ex - 0.1), -r * 0.13);
    }
    ctx.stroke();
  } else {
    // Eyes glance the way he's aiming.
    const lx = Math.cos(aim) * r * 0.05, ly = Math.sin(aim) * r * 0.05;
    ctx.beginPath();
    ctx.arc(-r * 0.28 + lx, -r * 0.24 + ly, r * 0.12, 0, Math.PI * 2);
    ctx.arc(r * 0.28 + lx, -r * 0.24 + ly, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.25 + lx, -r * 0.28 + ly, r * 0.04, 0, Math.PI * 2);
    ctx.arc(r * 0.31 + lx, -r * 0.28 + ly, r * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mouth: a smile, or an "o" while blowing a bubble.
  ctx.beginPath();
  if(shot > 0){ ctx.arc(0, -r * 0.02, r * 0.09, 0, Math.PI * 2); ctx.stroke(); }
  else ctx.arc(0, -r * 0.08, r * 0.15, 0.3, Math.PI - 0.3);
  ctx.stroke();
  ctx.restore();
}

// Every bubble of one kind in a single path: a faint fill and a bright
// rim, each one stroke, plus one shared highlight fill.
function drawBubbles(ctx, u, list, fill, rim, size, now){
  if(!list.length) return;
  ctx.beginPath();
  for(const b of list){
    const r = size * u * (1 + 0.08 * Math.sin(now / 60 + (b.wob || 0)));
    ctx.moveTo(b.x * u + r, b.y * u);
    ctx.arc(b.x * u, b.y * u, r, 0, Math.PI * 2);
  }
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(1, u * 0.22);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  for(const b of list){
    const r = size * u * 0.3;
    ctx.moveTo(b.x * u - size * u * 0.35 + r, b.y * u - size * u * 0.35);
    ctx.arc(b.x * u - size * u * 0.35, b.y * u - size * u * 0.35, r, 0, Math.PI * 2);
  }
  ctx.fill();
}

function drawLevelBanner(ctx, canvas, scale, now){
  if(now > neonBannerUntil) return;
  const left = neonBannerUntil - now;
  const alpha = Math.min(1, left / 400);
  const lv = currentLevel();
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const y = canvas.height * 0.2 - (1 - alpha) * 10 * scale;
  ctx.fillStyle = 'rgba(4,20,40,0.6)';
  const w = 360 * scale, h = 78 * scale;
  ctx.fillRect(canvas.width / 2 - w / 2, y - h / 2, w, h);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(26 * scale)}px sans-serif`;
  ctx.fillText(`Level ${LEVELS.indexOf(lv) + 1}: ${lv.name}`, canvas.width / 2, y - 12 * scale);
  ctx.fillStyle = '#BFF4FF';
  ctx.font = `700 ${Math.round(14 * scale)}px sans-serif`;
  ctx.fillText(lv.tip, canvas.width / 2, y + 18 * scale);
  ctx.restore();
}

function renderNeonCanvas(){
  const canvas = neonCanvasResizer.getCanvas();
  if(!canvas || canvas.height === 0) return;
  const ctx = neonCanvasResizer.getContext();
  const u = unitPx(canvas);
  const W = worldW(canvas);
  const scale = neonScale(canvas);
  const now = performance.now();
  const lv = currentLevel();

  ctx.save();
  applyShake(ctx, neonShake);
  drawLevelBackdrop(ctx, canvas);
  drawAmbient(ctx, u, W, now);
  if(lv.vents) drawVents(ctx, u, now);

  for(const pu of state.neonPickups) drawNeonPickup(ctx, u, pu, now);
  // Fish are drawn all together (drawFishBatch); the rest one by one.
  drawFishBatch(ctx, u, state.neonEnemies.filter(e => e.type === 'drifter'), now);
  for(const e of state.neonEnemies) if(e.type !== 'drifter') drawNeonEnemy(ctx, u, e, now);

  drawBubbles(ctx, u, state.neonBullets.filter(b => !b.power), 'rgba(190,240,255,0.3)', 'rgba(240,252,255,0.95)', 1.05, now);
  drawBubbles(ctx, u, state.neonBullets.filter(b => b.power), 'rgba(255,240,205,0.85)', '#FFFFFF', 1.35, now);
  drawBubbles(ctx, u, state.neonShrapnel, 'rgba(255,190,140,0.45)', '#FFE6C8', 1.5, now);

  // Batched and additive: no per-particle save/restore and no shadow.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for(const p of state.neonParticles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.1, p.size), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  drawShockwaves(ctx, neonShockwaves, scale);
  drawJack(ctx, u, now, state.neonPlayer.x * u, state.neonPlayer.y * u);
  if(lv.current) drawKelp(ctx, u, W, now);   // the near kelp sways in front
  drawFloatTexts(ctx, neonFloatTexts, Math.max(16, 22 * scale));
  ctx.restore(); // the shake

  drawNeonPowerBar(ctx, canvas, scale, now);
  drawLevelBanner(ctx, canvas, scale, now);
  drawHectic(ctx, canvas, u, scale, now);
}

// The shark's warning lane, the combo counter and the FRENZY frame.
function drawHectic(ctx, canvas, u, scale, now){
  if(neonSharkWarn){
    const on = Math.floor(now / 110) % 2 === 0;
    const y = neonSharkWarn.y * u, half = 9 * u;
    ctx.globalAlpha = on ? 0.22 : 0.1;
    ctx.fillStyle = '#FF3B3B';
    ctx.fillRect(0, y - half, canvas.width, half * 2);
    ctx.globalAlpha = 1;
    const ex = neonSharkWarn.dir > 0 ? 30 * scale : canvas.width - 30 * scale;
    ctx.fillStyle = on ? '#FFFFFF' : '#FF6B6B';
    ctx.font = `900 ${Math.round(34 * scale)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', ex, y);
    ctx.font = `800 ${Math.round(14 * scale)}px sans-serif`;
    ctx.fillText('SHARK!', ex + neonSharkWarn.dir * 52 * scale, y);
  }
  const combo = now - neonComboAt < COMBO_MS ? neonCombo : 0;
  if(combo >= 3){
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = comboMult() > 1 ? '#FF9CF2' : '#FFFFFF';
    ctx.font = `900 ${Math.round(24 * scale)}px sans-serif`;
    ctx.fillText(`${combo} COMBO${comboMult() > 1 ? ` x${comboMult()}` : ''}`, 16 * scale, 14 * scale);
  }
  if(neonFrenzy){
    const pulse = 0.5 + 0.5 * Math.sin(now / 90);
    ctx.strokeStyle = `rgba(255,156,242,${(0.5 + 0.5 * pulse).toFixed(2)})`;
    ctx.lineWidth = 8 * scale;
    ctx.strokeRect(4 * scale, 4 * scale, canvas.width - 8 * scale, canvas.height - 8 * scale);
    ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFE66D';
    ctx.font = `900 ${Math.round((24 + 4 * pulse) * scale)}px sans-serif`;
    ctx.fillText('FRENZY x2!', canvas.width - 16 * scale, 14 * scale);
  }
}

// Between turns: the level's water, Jack waiting in the middle, and the
// level's name and its one rule. One still frame, no loop.
function renderNeonIdle(){
  const canvas = neonCanvasResizer.getCanvas();
  if(!canvas || canvas.height === 0 || state.neonRoundActive) return;
  const ctx = neonCanvasResizer.getContext();
  const u = unitPx(canvas);
  const W = worldW(canvas);
  const scale = neonScale(canvas);
  const now = performance.now();
  const lv = currentLevel();
  drawLevelBackdrop(ctx, canvas);
  drawAmbient(ctx, u, W, now);
  if(lv.current) drawKelp(ctx, u, W, now);
  if(!state.neonTeams.length) return;
  neonSwimX = 0; neonSwimY = 0;
  drawJack(ctx, u, now, W * 0.5 * u, 66 * u, -Math.PI / 2, 0);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(24 * scale)}px sans-serif`;
  ctx.fillText(`Level ${LEVELS.indexOf(lv) + 1}: ${lv.name}`, canvas.width / 2, canvas.height * 0.16);
  ctx.fillStyle = '#BFF4FF';
  ctx.font = `700 ${Math.round(14 * scale)}px sans-serif`;
  ctx.fillText(lv.tip, canvas.width / 2, canvas.height * 0.16 + 28 * scale);
  ctx.restore();
}

// The active power-ups along the bottom, each with a bar draining over
// its ten seconds. Drawn outside the shake so it stays readable.
function drawNeonPowerBar(ctx, canvas, scale, now){
  const active = [
    ['PEARLS', NEON_POWER_COLOR, powerLeft(state.neonPowerUntil, now)],
    ['TURBO', NEON_OVERDRIVE_COLOR, powerLeft(state.neonOverdriveUntil, now)],
    ['BUBBLE FAN', NEON_SPREAD_COLOR, powerLeft(state.neonSpreadUntil, now)]
  ].filter(a => a[2] > 0);
  if(!active.length) return;
  const w = 120 * scale, h = 26 * scale, gap = 10 * scale;
  let x = canvas.width / 2 - (active.length * w + (active.length - 1) * gap) / 2;
  const y = canvas.height - h - 14 * scale;
  ctx.save();
  ctx.font = `bold ${Math.round(12 * scale)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for(const [label, color, left] of active){
    ctx.fillStyle = 'rgba(4,20,40,0.75)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x, y + h - 4 * scale, w * (left / NEON_POWERUP_MS), 4 * scale);
    ctx.globalAlpha = left < 2000 && Math.floor(now / 150) % 2 === 0 ? 0.4 : 1;
    ctx.fillText(label, x + w / 2, y + h / 2 - 2 * scale);
    ctx.globalAlpha = 1;
    x += w + gap;
  }
  ctx.restore();
}

/* =========================================================
   ROUND LIFECYCLE
========================================================= */
function startNeonRound(){
  cancelNeonRound();
  startGameMusic('neon');
  state.neonRoundActive = true;
  state.neonScore = 0;
  state.neonLives = NEON_MAX_LIVES;
  document.getElementById('neonPlayArea').classList.remove('idle');
  document.getElementById('neonHint').classList.remove('hidden');
  resizeNeonCanvas();
  const W0 = worldW(neonCanvasResizer.getCanvas());
  neonLastW = W0;
  state.neonPlayer = { x: W0 / 2, y: 55, vx: 0, vy: 0 };
  state.neonBullets = [];
  state.neonShrapnel = [];
  state.neonEnemies = [];
  state.neonPickups = [];
  state.neonParticles = [];
  neonFloatTexts = [];
  neonShockwaves = [];
  neonShake = createShakeState();
  neonVents = [];
  neonFlow = 0;
  neonSwimX = 0; neonSwimY = 0;
  state.neonPowerUntil = 0;
  state.neonOverdriveUntil = 0;
  state.neonSpreadUntil = 0;
  state.neonLastShotAt = 0;
  state.neonInvulnUntil = 0;
  state.neonBossSpawnedThisRound = false;
  neonTouchTarget = null;
  neonPointer.x = null; neonPointer.y = null; neonPointer.down = false;
  neonSpaceDown = false;
  neonAimAngle = -Math.PI / 2;
  Object.keys(neonKeysDown).forEach(k => neonKeysDown[k] = false);

  document.getElementById('neonScoreDisplay').textContent = '0';
  document.getElementById('neonTimeDisplay').textContent = NEON_ROUND_SECONDS;
  setTimerFill(document.getElementById('neonTimerFill'), 1);
  renderNeonLives();
  scheduleNeonWarden();

  const lv = currentLevel();
  const between = (range) => range[0] + Math.random() * (range[1] - range[0]);
  let nextEnemyAt = 600;
  let nextPickupAt = between(NEON_PICKUP_FIRST_MS);
  neonNextVentAt = 1400;
  neonNextChestAt = 700;
  neonCombo = 0; neonComboAt = -1e9;
  neonFrenzy = false;
  neonSchools = new Map();
  neonSharkWarn = null;
  let nextSchoolAt = 1200 + Math.random() * 500;
  let nextSharkAt = 2600 + Math.random() * 1200;
  const start = performance.now();
  neonBannerUntil = start + 1900;
  let lastTime = start;
  const updateTimerHud = createTimerHud(document.getElementById('neonTimeDisplay'), document.getElementById('neonTimerFill'), NEON_ROUND_SECONDS);

  function tick(now){
    const dt = Math.min(50, now - lastTime);
    noteFrame();
    lastTime = now;
    const elapsedMs = now - start;
    const remaining = Math.max(0, NEON_ROUND_SECONDS - elapsedMs / 1000);
    updateTimerHud(remaining);

    const W = worldW(neonCanvasResizer.getCanvas());
    if(!neonFrenzy && remaining <= FRENZY_S){ neonFrenzy = true; sfxFrenzy(); }
    const rate = neonFrenzy ? 0.5 : 1;   // FRENZY: twice as many creatures
    if(elapsedMs >= nextEnemyAt){
      spawnNeonEnemy(W);
      if(Math.random() < 0.3) spawnNeonEnemy(W);   // sometimes two at once
      nextEnemyAt = elapsedMs + between(lv.spawn) * 0.65 * rate;
    }
    if(elapsedMs >= nextSchoolAt && remaining > 1.5){ spawnNeonSchool(W); nextSchoolAt = elapsedMs + (2300 + Math.random() * 1000) * rate; }
    if(elapsedMs >= nextSharkAt && !neonSharkWarn && remaining > 2){ warnNeonShark(W); nextSharkAt = elapsedMs + 3800 + Math.random() * 1600; }
    if(neonSharkWarn && now >= neonSharkWarn.until){ spawnNeonShark(W); neonSharkWarn = null; }
    if(elapsedMs >= nextPickupAt){ spawnNeonPickup(W); nextPickupAt = elapsedMs + between(NEON_PICKUP_GAP_MS); }

    updateNeonGame(dt, elapsedMs);
    renderNeonCanvas();

    if(remaining <= 0){ finishNeonRound(); return; }
    state.neonRoundRAF = requestAnimationFrame(tick);
  }
  state.neonRoundRAF = requestAnimationFrame(tick);
}

export function cancelNeonRound(){
  if(state.neonRoundRAF) cancelAnimationFrame(state.neonRoundRAF);
  state.neonRoundRAF = null;
  clearNeonBossTimeout();
  releaseNeonTrigger();
  neonSpaceDown = false;
  neonFloatTexts = [];
  neonShockwaves = [];
  neonVents = [];
  neonSharkWarn = null;
  neonFrenzy = false;
  Object.keys(neonKeysDown).forEach(k => neonKeysDown[k] = false);
  if(state.neonRoundActive){
    state.neonRoundActive = false;
    const playArea = document.getElementById('neonPlayArea');
    if(playArea) playArea.classList.add('idle');
    const hint = document.getElementById('neonHint');
    if(hint) hint.classList.add('hidden');
    renderNeonIdle();
    const beginBtn = document.getElementById('neonBeginTurnBtn');
    if(beginBtn) beginBtn.disabled = false;
  }
}

function finishNeonRound(){
  state.neonRoundActive = false;
  state.neonRoundRAF = null;
  clearNeonBossTimeout();
  releaseNeonTrigger();
  neonSpaceDown = false;
  neonVents = [];
  neonSharkWarn = null;
  neonFrenzy = false;

  const playArea = document.getElementById('neonPlayArea');
  playArea.classList.add('idle');
  document.getElementById('neonHint').classList.add('hidden');

  const team = state.neonTeams[state.neonCurrentTeam];
  team.total += state.neonScore;
  state.neonTurnsPlayed++;
  renderNeonScoreboard();

  showNeonResult().then(() => {
    if(state.neonTurnsPlayed >= gameTurns('neon')){
      endNeonGame();
    } else {
      state.neonCurrentTeam = (state.neonCurrentTeam + 1) % state.neonTeams.length;
      // A new lap of turns moves on a level (wrapping after the last).
      if(state.neonTurnsPlayed % state.neonTeams.length === 0){
        state.neonLevel = (state.neonLevel + 1) % LEVELS.length;
        syncNeonLevelPicker();
      }
      renderNeonIdle();
      renderNeonScoreboard();
      renderNeonTurnBanner();
      document.getElementById('neonBeginTurnBtn').disabled = false;
      document.getElementById('neonTimeDisplay').textContent = '--';
      setTimerFill(document.getElementById('neonTimerFill'), 1);
    }
  });
}

function endNeonGame(){
  const winnerText = finishTeamGame({ prefix: 'neon', teams: state.neonTeams, hasTimerHud: true, setPlayAreaIdle: true });
  document.getElementById('neonTurnBanner').innerHTML = `All done — ${winnerText}`;
}

// For the automated tests only.
export function debugNeonInternals(){
  const canvas = neonCanvasResizer.getCanvas();
  return {
    W: worldW(canvas), bullets: state.neonBullets.length, pickups: state.neonPickups.length,
    player: { ...state.neonPlayer }, lastShotAt: state.neonLastShotAt,
    level: state.neonLevel, levels: LEVELS.length, levelName: currentLevel().name,
    enemies: state.neonEnemies.map(e => e.golden ? 'golden' : e.school ? 'school' : e.type), vents: neonVents.length,
    combo: neonCombo, frenzy: neonFrenzy, sharkWarn: !!neonSharkWarn
  };
}

/* =========================================================
   TEAM MANAGEMENT
========================================================= */
wireTeamManagementButtons({
  prefix: 'neon',
  endGame: endNeonGame,
  getTeams: () => state.neonTeams,
  renderScoreboard: renderNeonScoreboard,
  cancelRound: cancelNeonRound
});

document.getElementById('neonBackBtn').addEventListener('click', () => goToStage(18));
// Wired here (the target stage's own file), not in stage10 — same
// existing convention as qsNextStageBtn: a "Next" button's click
// handler lives in the file for the stage it goes TO.
document.getElementById('billiardsNextStageBtn').addEventListener('click', () => goToStage(19));
