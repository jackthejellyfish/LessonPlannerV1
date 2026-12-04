import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { startGameMusic } from '../music.js';
import { ensureAudio, audioOut, beep, sfxRisingChime, sfxImpact, sfxWhoosh } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { ZOMBIE_QUESTIONS, bankOf } from '../content/stage17-zombies.js';
import { createCanvasResizer } from '../canvasGame.js';
import { drawGlow } from '../canvasGlow.js';
import { stepParticles, frameFactor, createShakeState, triggerShake, applyShake } from '../canvasEffects.js';
import { updateFloatTexts } from '../canvasFloatText.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { createTimerHud, setTimerFill } from '../hud.js';
import { particleCount, noteFrame, isLowQuality } from '../quality.js';
import { LEVELS, STEP, WHEEL_R, build, groundAt, createRide, stepRide, respawn, autopilot as rideAutopilot, bikeAngle, bikeSpeed } from '../motoSim.js';

/* =========================================================
   STAGE 24 — JELLY MOTO (added 2026-12-04, in place of Jelly Kart)
   "Rework the racing game into a trials-like game, creative levels,
   lots of jumps."

   A team answers a question (the review mix, as in Zombie Dash), then
   rides a stunt bike, side-on, across one of eight levels: kickers and
   pits to jump, spring pads up walls, boost strips, bumps, stairs,
   pillars and tabletops. Jack the jellyfish rides it in a helmet in
   the team's colour. Lean back or forward in the air to land on both
   wheels, or keep leaning for a flip. A crash puts Jack back at the
   last checkpoint flag.

   Points: reach the finish +10, and +1 for every 5 seconds left;
   star +1, checkpoint +1, big air +1, flip +3 (each turn over).

   The physics and the levels are in js/motoSim.js (no page, so the
   tests can ride every level headless on its autopilot). This file
   runs the turns and draws.

   Controls: right arrow / D gas, left arrow / A brake, up / W lean
   back, down / S lean forward; or the four buttons on the board.

   Performance: the sky and far scenery are one strip drawn once per
   size and level, scrolled slowly and tiled (two blits). The ground is
   a Path2D per stretch, built once per level. Per frame: the visible
   ground, a few props and stars, the bike and a few particles. The
   physics runs at 120 steps a second, whatever the frame rate.
========================================================= */
const TURN_S = 45;
const COUNTDOWN_S = 3;
const VIEW_H = 62;               // world units the canvas is tall
const MAX_STEPS = 12;            // physics steps a frame, at most (a slow frame drops the rest)
const STUCK_S = 4;               // barely moving this long: back to the checkpoint
const FINISH_POINTS = 10, TIME_BONUS_EVERY = 5;
const STAR_POINTS = 1, CHECK_POINTS = 1, AIR_POINTS = 1, FLIP_POINTS = 3;
const INK = '#2A2F3A';
const JACK_BELL = '#B7A4E6', JACK_LIGHT = '#D6CAF6', JACK_TENTACLE = '#A996D8';
const DIFF_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

/* ---- Each level's look ----
   sky: top and bottom of the sky; far/hills: the scenery strip;
   ground/deep/edge: the top band, the earth under it and the line on
   top; hazard: what fills the pits (sea, lava, chocolate...). */
const THEMES = {
  beach: { sky: ['#4FB8F0', '#C4ECFF'], sun: '#FFF2A8', far: '#62B9DA', hills: '#A8DCC5', ground: '#F4D690', deep: '#DDB066', edge: '#FFF3CC', hazard: '#2F98D2', hazardTop: '#9BE4FF', prop: 'palm' },
  reef: { sky: ['#0C5585', '#3CA6CF'], far: '#1A6F9B', hills: '#2A88A3', ground: '#F1DCAC', deep: '#D2AC72', edge: '#FF8FA3', hazard: '#08385E', hazardTop: '#2774A6', prop: 'coral', rays: true },
  school: { sky: ['#FFF3D6', '#FFE2B0'], far: '#E7CFA0', hills: '#D7BE8E', ground: '#CF955A', deep: '#A86F3A', edge: '#EDBF84', hazard: '#5F6E82', hazardTop: '#9AA7B8', prop: 'books', indoor: true },
  candy: { sky: ['#FFB3D8', '#FFE9F5'], far: '#FF9ECB', hills: '#FFC6E2', ground: '#FF8DC6', deep: '#E25FA0', edge: '#FFFFFF', hazard: '#7A3F22', hazardTop: '#A8623A', prop: 'lolly' },
  snow: { sky: ['#86C0F0', '#E6F4FF'], sun: '#FFFBE0', far: '#A9C9E8', hills: '#D8E8F7', ground: '#FFFFFF', deep: '#CADFF2', edge: '#EAF5FF', hazard: '#4F86BC', hazardTop: '#A8D6F7', prop: 'pine', peaks: true },
  ship: { sky: ['#F59A62', '#FFDDA6'], sun: '#FFE7A0', far: '#3B6B96', hills: '#5A8BB3', ground: '#A66C3A', deep: '#7B4D26', edge: '#D39A5E', hazard: '#1C4B78', hazardTop: '#4E92C6', prop: 'barrel', sea: true },
  volcano: { sky: ['#26121D', '#8A3726'], far: '#45202B', hills: '#5A2C31', ground: '#5C4747', deep: '#3D2E2F', edge: '#FF8A3D', hazard: '#FF5A1F', hazardTop: '#FFC23D', prop: 'rock', cone: true },
  clouds: { sky: ['#72C2FF', '#FFF1D2'], sun: '#FFF6C0', far: '#FFFFFF', hills: '#EEF6FF', ground: '#FFFFFF', deep: '#D9E7F7', edge: '#FFD966', hazard: '#BFDDF6', hazardTop: '#FFFFFF', prop: 'tower', puffs: true }
};

/* =========================================================
   SETUP / TEAMS
========================================================= */
let motoRowColors = [];

renderGameIntro('motoSetup', {
  prefix: 'moto',
  title: 'Jelly Moto',
  steps: [
    'One team answers a question.',
    'Ride Jack\'s stunt bike to the finish flag! Gas with &rarr; (or D), brake with &larr; (or A), or use the buttons on the board.',
    'In the air, lean back (&uarr; or W) or forward (&darr; or S) to land on both wheels. Keep leaning to flip!'
  ],
  scoring: [
    { swatch: '<span class="moto-legend-swatch finish"></span>', label: 'Reach the finish', points: '+10' },
    { swatch: '<span class="moto-legend-swatch clock">5</span>', label: 'Every 5 seconds left at the finish', points: '+1', tone: 'bonus' },
    { swatch: '<span class="moto-legend-swatch star"></span>', label: 'Star', points: '+1', tone: 'bonus' },
    { swatch: '<span class="moto-legend-swatch flag"></span>', label: 'Checkpoint flag', points: '+1', tone: 'bonus' },
    { swatch: '<span class="moto-legend-swatch flip"></span>', label: 'Flip, landed on the wheels', points: '+3', tone: 'bonus' },
    { swatch: '<span class="moto-legend-swatch air"></span>', label: 'Big air', points: '+1', tone: 'bonus' }
  ],
  tip: 'Bump your head and Jack goes back to the last checkpoint. Red spring pads throw you up walls; yellow strips are a speed boost.'
});

export function renderMotoTeamInputs(count){
  renderTeamSetupRows('motoTeamInputs', 'motoAddTeamBtn', count, motoRowColors, renderMotoTeamInputs);
}
renderMotoTeamInputs(2);
wireAddTeamButton('motoTeamInputs', 'motoAddTeamBtn', renderMotoTeamInputs);

document.getElementById('motoStartBtn').addEventListener('click', () => {
  state.motoTeams = readTeamsFromSetup('moto', motoRowColors);
  state.motoCurrentTeam = 0;
  state.motoTurnsPlayed = 0;
  state.motoLevel = 0;
  state.motoQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds('moto', state.motoTeams.length));
  showGameScreen('moto');
  renderMotoScoreboard();
  renderMotoTurnBanner();
  resizeMotoCanvas();
  syncLevelPicker();
  renderMotoIdle();
});

function renderMotoScoreboard(){
  renderTeamScoreboard('motoTeamList', state.motoTeams, state.motoCurrentTeam);
}
function renderMotoTurnBanner(){
  renderTurnBanner('moto', state.motoTeams[state.motoCurrentTeam], state.motoTurnsPlayed + 1);
}

/* ---- The teacher's level picker (shown between turns) ---- */
const levelPicker = document.getElementById('motoLevels');
levelPicker.insertAdjacentHTML('beforeend', LEVELS.map((lv, i) =>
  `<button type="button" class="lvl-${lv.diff}" data-level="${i}" title="${lv.name} (${DIFF_NAMES[lv.diff]})">${i + 1}</button>`).join(''));
function syncLevelPicker(){
  levelPicker.querySelectorAll('[data-level]').forEach(btn => {
    const on = Number(btn.dataset.level) === state.motoLevel;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
levelPicker.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-level]');
  if(!btn || state.motoRoundActive) return;
  state.motoLevel = Number(btn.dataset.level);
  syncLevelPicker();
  renderMotoIdle();
});

/* =========================================================
   QUESTION + TURN FLOW
========================================================= */
document.getElementById('motoBeginTurnBtn').addEventListener('click', async () => {
  document.getElementById('motoBeginTurnBtn').disabled = true;
  const q = state.motoQuestionOrder[state.motoTurnsPlayed];
  await askTeamQuestion(q, bankOf(q), state.motoTurnsPlayed);
  startMotoRound();
});

/* =========================================================
   CANVAS + LEVEL
========================================================= */
const motoCanvasResizer = createCanvasResizer('motoCanvas', 'motoPlayArea', () => {
  if(!state.motoRoundActive) renderMotoIdle();
}, { contextAttributes: { alpha: false }, maxBufferWidth: 1024 });
function resizeMotoCanvas(){ motoCanvasResizer.resize(); }
export function ensureMotoLayout(){
  if(state.motoTeams.length > 0){ resizeMotoCanvas(); renderMotoIdle(); }
}

// The level, built once and kept while it's the one in play: the sim's
// shapes, plus what only drawing needs (ground paths, props, pads).
let level = null;
function loadLevel(i){
  if(level && level.index === i) return level;
  const lv = build(LEVELS[i]);
  const theme = THEMES[lv.def.theme];
  const grounds = lv.polys.filter(p => p.ground).map((p) => {
    const fill = new Path2D(), band = new Path2D(), edge = new Path2D();
    const pts = p.pts;
    // The ground's outline down to the bottom of the world; the darker
    // earth is the same shape BAND units lower, leaving a lighter top.
    for(const [path, dy] of [[fill, 0], [band, BAND]]){
      path.moveTo(pts[0][0], lv.bottom);
      for(const [x, y] of pts) path.lineTo(x, y + dy);
      path.lineTo(pts[pts.length - 1][0], lv.bottom);
      path.closePath();
    }
    edge.moveTo(pts[0][0], pts[0][1]);
    for(const [x, y] of pts) edge.lineTo(x, y);
    return { fill, band, edge, x0: pts[0][0], x1: pts[pts.length - 1][0] };
  });
  const pads = lv.segs.filter(s => s.kind === 'spring' || s.kind === 'boost');
  // Scenery behind the track, on flat-ish ground, spaced out.
  const props = [];
  let seed = i * 977 + 13;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for(let x = 26; x < lv.endX - 10; x += 30 + rnd() * 26){
    const g = groundAt(lv, x);
    const g2 = groundAt(lv, x + 3), g1 = groundAt(lv, x - 3);
    if(!g || !g1 || !g2 || Math.abs(g.slope) > 0.15 || Math.abs(g1.y - g2.y) > 0.6 || g.kind !== 'ground') continue;
    props.push({ x, y: g.y, k: rnd(), big: 0.8 + rnd() * 0.5 });
  }
  level = { index: i, lv, theme, grounds, pads, props, far: null };
  return level;
}
const BAND = 2.6;

/* =========================================================
   THE TURN
========================================================= */
let game = null;      // the turn in play (or a still one between turns)
let particles = [];
let floatTexts = [];
let shake = createShakeState();
const keys = { gas: false, brake: false, back: false, fwd: false };
const held = new Map();   // pointerId -> control name, for the on-screen buttons

function newGame(idle){
  const L = loadLevel(state.motoLevel);
  const ride = createRide(L.lv);
  const B = ride.bike.pts[2];
  return {
    idle, ride, L, goAt: idle ? Infinity : performance.now() + COUNTDOWN_S * 1000, endAt: 0,
    score: 0, starsGot: 0, flips: 0, airs: 0, checks: 0, finished: false, timeUp: false,
    banner: null, lastCount: -1, acc: 0, stillT: 0,
    camX: B.x - 30, camY: B.y - VIEW_H * 0.6, color: currentColor(),
    prevSpring: 0, prevBoost: 0
  };
}
function currentColor(){
  const team = state.motoTeams[state.motoCurrentTeam];
  return team ? team.color : '#5C8A82';
}

function startMotoRound(){
  cancelMotoRound();
  startGameMusic('moto');
  resizeMotoCanvas();
  game = newGame(false);
  particles = []; floatTexts = [];
  shake = createShakeState();
  releaseAll();
  state.motoRoundActive = true;
  state.motoScore = 0;
  document.getElementById('motoScoreDisplay').textContent = '0';
  document.getElementById('motoPlayArea').classList.remove('idle');
  document.getElementById('motoHint').classList.remove('hidden');
  startEngine();

  document.getElementById('motoTimeDisplay').textContent = String(TURN_S);
  setTimerFill(document.getElementById('motoTimerFill'), 1);
  const updateTimerHud = createTimerHud(document.getElementById('motoTimeDisplay'), document.getElementById('motoTimerFill'), TURN_S);
  let last = performance.now();

  function tick(now){
    const dtMs = Math.min(50, now - last);
    noteFrame();
    last = now;
    const dt = dtMs / 1000;
    const riding = now >= game.goAt;
    if(!riding) countdown(now);
    // The physics: fixed steps (also in the countdown, so the bike
    // settles on its springs; no input until GO).
    game.acc += dt;
    let n = 0;
    while(game.acc >= STEP && n < MAX_STEPS){
      step(riding && !game.endAt ? input() : game.endAt ? { brake: true } : {}, now);
      game.acc -= STEP;
      n++;
    }
    if(n === MAX_STEPS) game.acc = 0;
    if(riding && !game.endAt) checkStuck(dt, now);
    effects(dtMs);
    follow(dt);
    stepParticles(particles, frameFactor(dtMs), { gravity: 0.01, dragX: 0.96, dragY: 0.96 });
    floatTexts = updateFloatTexts(floatTexts, frameFactor(dtMs), 0.016);
    renderMotoCanvas(now);
    const clock = riding ? (now - game.goAt) / 1000 : 0;
    if(!game.endAt) updateTimerHud(Math.max(0, TURN_S - clock));
    setEngine();
    if(clock > 6 && !game.hintGone){ game.hintGone = true; document.getElementById('motoHint').classList.add('hidden'); }
    if(!game.endAt && clock >= TURN_S) endTurn(now, true);
    if(game.endAt && now >= game.endAt){ finishMotoRound(); return; }
    state.motoRoundRAF = requestAnimationFrame(tick);
  }
  state.motoRoundRAF = requestAnimationFrame(tick);
}

function countdown(now){
  const left = Math.ceil((game.goAt - now) / 1000);
  if(left !== game.lastCount){
    game.lastCount = left;
    if(left > 0) beep(660, 0.14, 'square', 0.08);
  }
  if(now + 16 >= game.goAt && game.lastCount !== 0){
    game.lastCount = 0;
    beep(1046, 0.3, 'square', 0.1);
  }
}

function input(){
  if(autopilot) return rideAutopilot(game.ride);
  const inp = { gas: keys.gas, brake: keys.brake, back: keys.back, fwd: keys.fwd };
  for(const c of held.values()) inp[c] = true;
  return inp;
}

// One physics step, and what happened in it.
function step(inp, now){
  const ride = game.ride;
  const events = stepRide(ride, inp);
  for(const e of events){
    switch(e.type){
      case 'star':
        game.starsGot++;
        addScore(STAR_POINTS);
        floatText(e.x, e.y - 3, `+${STAR_POINTS}`, '#FFE27A');
        sparkle(e.x, e.y, '#FFE27A', 12);
        sfxRisingChime([988, 1319], { duration: 0.12, volume: 0.12 });
        break;
      case 'check':
        game.checks++;
        addScore(CHECK_POINTS);
        floatText(e.x, e.y - 12, `CHECKPOINT +${CHECK_POINTS}`, '#7CFF8A');
        sparkle(e.x, e.y - 8, '#7CFF8A', 8);
        beep(880, 0.12, 'triangle', 0.1);
        break;
      case 'flip': {
        const pts = FLIP_POINTS * e.turns;
        game.flips += e.turns;
        addScore(pts);
        const name = e.turns >= 3 ? 'TRIPLE FLIP!' : e.turns === 2 ? 'DOUBLE FLIP!' : e.back ? 'BACKFLIP!' : 'FRONT FLIP!';
        game.banner = { text: name, sub: `+${pts}`, at: now, color: '#FFD21A' };
        sparkle(e.x, e.y, '#FFD21A', 16);
        sfxRisingChime([784, 988, 1175, 1568], { duration: 0.14 });
        break;
      }
      case 'air':
        game.airs++;
        addScore(AIR_POINTS);
        floatText(e.x, e.y - 6, `BIG AIR +${AIR_POINTS}`, '#7FE8FF');
        sfxRisingChime([660, 880], { duration: 0.1, volume: 0.1 });
        break;
      case 'crash':
        triggerShake(shake, 14, 320);
        sfxImpact(0.8);
        burst(e.x, e.y, game.L.theme.edge, 14);
        game.banner = { text: 'OUCH!', sub: 'back to the flag', at: now, color: '#FF8A8A' };
        break;
      case 'respawn':
        game.stillT = 0;
        sfxWhoosh({ intensity: 0.5 });
        break;
      case 'finish':
        endTurn(now, false);
        break;
    }
  }
}

// A spring or a boost strip just touched: a sound and a puff.
function effects(){
  const b = game.ride.bike;
  if(b.springT > game.prevSpring + 0.1){
    beep(300, 0.25, 'sine', 0.12);
    beep(600, 0.18, 'sine', 0.08, 0.05);
    burst(b.pts[0].x, b.pts[0].y + WHEEL_R, '#FF6B6B', 8);
  }
  if(b.boostT > game.prevBoost + 0.1) sfxWhoosh({ intensity: 0.7 });
  game.prevSpring = b.springT;
  game.prevBoost = b.boostT;
  if(b.crashed || game.idle) return;
  const [R] = b.pts;
  const lite = isLowQuality();
  // Dust off the back wheel on the gas; flames on a boost.
  if(b.contact[0] && bikeSpeed(b) > 12 && Math.random() < (lite ? 0.25 : 0.5)){
    particles.push({ x: R.x - 1, y: R.y + WHEEL_R * 0.8, vx: -0.15 - Math.random() * 0.15, vy: -0.08 - Math.random() * 0.1,
      size: 0.9 + Math.random() * 0.9, alpha: 0.7, decay: 0.03, color: game.L.theme.edge });
  }
  if(b.boostT > 0 && Math.random() < (lite ? 0.4 : 0.8)){
    const ang = bikeAngle(b);
    particles.push({ x: R.x - Math.cos(ang) * 1.6, y: R.y - 2.2 - Math.sin(ang) * 1.6, vx: -0.35 - Math.random() * 0.2, vy: (Math.random() - 0.5) * 0.1,
      size: 1 + Math.random() * 0.8, alpha: 1, decay: 0.06, color: Math.random() < 0.5 ? '#FFB020' : '#FF5A1F' });
  }
  if(b.landed){
    burst(R.x, R.y + WHEEL_R, game.L.theme.edge, 5);
    if(b.landed.air > 0.6) sfxImpact(0.25);
  }
}

// Stuck (wedged, or rolled back into a hole): back to the flag.
function checkStuck(dt, now){
  const ride = game.ride;
  if(ride.bike.crashed || ride.finished){ game.stillT = 0; return; }
  game.stillT = Math.abs(bikeSpeed(ride.bike)) < 2 ? game.stillT + dt : 0;
  if(game.stillT > STUCK_S){
    game.stillT = 0;
    respawn(ride);
    game.banner = { text: 'STUCK?', sub: 'back to the flag', at: now, color: '#FFFFFF' };
    sfxWhoosh({ intensity: 0.5 });
  }
}

function addScore(n){
  game.score += n;
  state.motoScore = game.score;
  document.getElementById('motoScoreDisplay').textContent = String(game.score);
}

function endTurn(now, timeUp){
  if(game.endAt) return;
  game.timeUp = timeUp;
  if(timeUp){
    game.banner = { text: 'TIME!', sub: `${game.starsGot} star${game.starsGot === 1 ? '' : 's'} · ${game.flips} flip${game.flips === 1 ? '' : 's'}`, at: now, color: '#FFFFFF', big: true };
    beep(523, 0.35, 'triangle', 0.1);
    game.endAt = now + 1600;
    return;
  }
  game.finished = true;
  const left = Math.max(0, TURN_S - (now - game.goAt) / 1000);
  const bonus = Math.floor(left / TIME_BONUS_EVERY);
  addScore(FINISH_POINTS + bonus);
  game.banner = { text: 'FINISH!', sub: `+${FINISH_POINTS} + ${bonus} for time left`, at: now, color: '#7CFF8A', big: true };
  sfxRisingChime([784, 988, 1175, 1568], { duration: 0.18 });
  const B = game.ride.bike.pts[2];
  sparkle(B.x, B.y - 6, '#FFD21A', 20);
  game.endAt = now + 2400;
}

/* ---- Effects ---- */
function sparkle(x, y, color, n){
  const k = particleCount(n);
  for(let i = 0; i < k; i++){
    const a = Math.random() * Math.PI * 2, sp = 0.25 + Math.random() * 0.45;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: 0.7 + Math.random() * 0.7, alpha: 1, decay: 0.03, color });
  }
}
function burst(x, y, color, n){
  const k = particleCount(n);
  for(let i = 0; i < k; i++){
    particles.push({ x: x + (Math.random() - 0.5) * 3, y, vx: (Math.random() - 0.5) * 0.5, vy: -0.1 - Math.random() * 0.3,
      size: 0.8 + Math.random(), alpha: 0.8, decay: 0.035, color });
  }
}
function floatText(x, y, text, color){
  floatTexts.push({ x, y, text, color, alpha: 1, vy: -0.12 });
}

/* ---- The camera: the bike a third of the way across, a little low ---- */
function follow(dt){
  const canvas = motoCanvasResizer.getCanvas();
  if(!canvas || !canvas.height) return;
  const viewW = VIEW_H * canvas.width / canvas.height;
  const b = game.ride.bike;
  const B = game.ride.bike.crashed && game.ride.rider ? game.ride.rider : b.pts[2];
  const tx = B.x - viewW * 0.36, ty = B.y - VIEW_H * 0.58;
  // A long way off (back at a checkpoint): jump there.
  if(Math.abs(tx - game.camX) > viewW){ game.camX = tx; game.camY = ty; return; }
  const kx = 1 - Math.exp(-dt * 7), ky = 1 - Math.exp(-dt * 4);
  game.camX += (tx - game.camX) * kx;
  game.camY += (ty - game.camY) * ky;
}

/* ---- The engine: one quiet hum, higher with speed and on the gas ---- */
let engine = null;
function startEngine(){
  stopEngine();
  const ctx = ensureAudio();
  const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.value = 60;
  f.type = 'lowpass'; f.frequency.value = 500;
  g.gain.value = 0.0001;
  g.gain.setTargetAtTime(0.022, ctx.currentTime, 0.3);
  o.connect(f).connect(g).connect(audioOut());
  o.start();
  engine = { o, ctx, g, hz: 60, at: 0 };
}
// Only when the pitch has moved a little, at most ~12 times a second:
// each call queues an event on the audio thread.
function setEngine(){
  if(!engine || !game) return;
  const b = game.ride.bike;
  const on = !b.crashed && (keys.gas || [...held.values()].includes('gas') || autopilot);
  const hz = 55 + Math.min(70, Math.abs(bikeSpeed(b))) * 1.6 + (on ? 25 : 0);
  const now = performance.now();
  if(Math.abs(hz - engine.hz) < 4 || now - engine.at < 80) return;
  engine.hz = hz; engine.at = now;
  engine.o.frequency.setTargetAtTime(hz, engine.ctx.currentTime, 0.08);
}
function stopEngine(){
  if(!engine) return;
  const { o, g, ctx } = engine;
  engine = null;
  g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
  try{ o.stop(ctx.currentTime + 0.3); }catch(e){ /* already stopped */ }
}

/* ---- Input ---- */
const KEY_MAP = {
  arrowright: 'gas', d: 'gas', arrowleft: 'brake', a: 'brake',
  arrowup: 'back', w: 'back', arrowdown: 'fwd', s: 'fwd'
};
window.addEventListener('keydown', (e) => {
  if(!state.motoRoundActive) return;
  const tag = e.target.tagName;
  if(tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = KEY_MAP[e.key.toLowerCase()];
  if(!k) return;
  e.preventDefault();
  keys[k] = true;
});
window.addEventListener('keyup', (e) => {
  const k = KEY_MAP[e.key.toLowerCase()];
  if(k) keys[k] = false;
});
// The on-screen buttons: held down, not clicked. Several at once is
// fine (gas and lean together); each pointer holds its own button.
const controls = document.getElementById('motoControls');
controls.addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('[data-ctl]');
  if(!btn || !state.motoRoundActive) return;
  e.preventDefault();
  held.set(e.pointerId, btn.dataset.ctl);
  btn.classList.add('held');
  try{ btn.setPointerCapture(e.pointerId); }catch(err){ /* not supported */ }
});
for(const ev of ['pointerup', 'pointercancel', 'lostpointercapture']){
  controls.addEventListener(ev, (e) => {
    const c = held.get(e.pointerId);
    if(!c) return;
    held.delete(e.pointerId);
    if(![...held.values()].includes(c)) controls.querySelector(`[data-ctl="${c}"]`)?.classList.remove('held');
  });
}
controls.addEventListener('contextmenu', (e) => e.preventDefault());
function releaseAll(){
  keys.gas = keys.brake = keys.back = keys.fwd = false;
  held.clear();
  controls.querySelectorAll('.held').forEach(b => b.classList.remove('held'));
}

/* =========================================================
   DRAWING
========================================================= */
// The sky and far scenery: one strip the size of the canvas, which
// tiles across (everything in it repeats a whole number of times).
function farStrip(L, w, h){
  if(L.far && L.far.width === w && L.far.height === h) return L.far;
  const c = L.far || document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const t = L.theme;
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, t.sky[0]);
  sky.addColorStop(1, t.sky[1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const wave = (x, parts) => parts.reduce((y, [k, a, p]) => y + a * Math.sin((x / w) * Math.PI * 2 * k + p), 0);
  const ridge = (base, parts, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, h);
    for(let x = 0; x <= w; x += 6) g.lineTo(x, base + wave(x, parts));
    g.lineTo(w, h);
    g.closePath();
    g.fill();
  };
  if(t.sun){
    g.fillStyle = t.sun;
    g.globalAlpha = 0.9;
    g.beginPath(); g.arc(w * 0.72, h * 0.2, h * 0.07, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.25;
    g.beginPath(); g.arc(w * 0.72, h * 0.2, h * 0.11, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
  }
  if(t.rays){
    g.fillStyle = 'rgba(255,255,255,0.08)';
    for(let i = 0; i < 4; i++){
      const x = (i + 0.3) * w / 4;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w * 0.06, 0); g.lineTo(x - w * 0.05, h); g.lineTo(x - w * 0.13, h); g.closePath(); g.fill();
    }
  }
  if(t.puffs){
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for(let i = 0; i < 3; i++){
      const x = (i + 0.2) * w / 3, y = h * (0.18 + 0.1 * (i % 2));
      for(const [dx, dy, r] of [[0, 0, 0.05], [0.04, -0.02, 0.06], [0.09, 0, 0.045]]){
        g.beginPath(); g.arc(x + dx * h, y + dy * h, r * h, 0, Math.PI * 2); g.fill();
      }
    }
  }
  if(t.indoor){
    // A classroom wall: windows, a board and a skirting line.
    g.fillStyle = '#BFE3F7';
    for(let i = 0; i < 2; i++){
      const x = (i * 0.5 + 0.08) * w;
      g.fillRect(x, h * 0.12, w * 0.12, h * 0.26);
      g.fillStyle = '#FFFFFF';
      g.fillRect(x + w * 0.058, h * 0.12, w * 0.006, h * 0.26);
      g.fillRect(x, h * 0.245, w * 0.12, h * 0.008);
      g.fillStyle = '#BFE3F7';
    }
    g.fillStyle = '#2F5446';
    g.fillRect(w * 0.3, h * 0.14, w * 0.16, h * 0.2);
    g.fillStyle = '#FFFFFF';
    g.globalAlpha = 0.6;
    g.fillRect(w * 0.32, h * 0.18, w * 0.06, h * 0.012);
    g.fillRect(w * 0.32, h * 0.22, w * 0.09, h * 0.012);
    g.globalAlpha = 1;
    g.fillStyle = '#D8B57E';
    g.fillRect(0, h * 0.62, w, h * 0.012);
  } else if(t.peaks){
    ridge(h * 0.5, [[2, h * 0.12, 0], [5, h * 0.04, 1]], t.far);
    g.fillStyle = '#FFFFFF';
    for(let i = 0; i < 3; i++){
      const x = (i + 0.25) * w / 3, top = h * 0.24;
      g.beginPath(); g.moveTo(x - w * 0.12, h * 0.62); g.lineTo(x, top); g.lineTo(x + w * 0.12, h * 0.62); g.closePath();
      g.fillStyle = '#B5CDE6'; g.fill();
      g.beginPath(); g.moveTo(x - w * 0.035, top + h * 0.08); g.lineTo(x, top); g.lineTo(x + w * 0.035, top + h * 0.08); g.closePath();
      g.fillStyle = '#FFFFFF'; g.fill();
    }
  } else if(t.cone){
    g.fillStyle = t.far;
    g.beginPath(); g.moveTo(w * 0.25, h * 0.7); g.lineTo(w * 0.45, h * 0.28); g.lineTo(w * 0.55, h * 0.28); g.lineTo(w * 0.75, h * 0.7); g.closePath(); g.fill();
    g.fillStyle = '#FF7A2E';
    g.globalAlpha = 0.6;
    g.beginPath(); g.ellipse(w * 0.5, h * 0.28, w * 0.05, h * 0.025, 0, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.18;
    g.fillStyle = '#B9A3A0';
    for(let i = 0; i < 4; i++){ g.beginPath(); g.arc(w * (0.5 + i * 0.03), h * (0.2 - i * 0.05), h * (0.04 + i * 0.015), 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
  }
  if(t.sea || t.prop === 'palm'){
    g.fillStyle = t.far;
    g.fillRect(0, h * 0.52, w, h * 0.48);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for(let i = 0; i < 6; i++) g.fillRect((i + 0.3) * w / 6, h * (0.56 + (i % 3) * 0.05), w * 0.05, h * 0.006);
  }
  if(t.sea){
    // A far ship and an island.
    g.fillStyle = '#2B4F72';
    g.beginPath(); g.ellipse(w * 0.2, h * 0.53, w * 0.09, h * 0.035, 0, Math.PI, 0); g.fill();
    g.fillRect(w * 0.62, h * 0.48, w * 0.07, h * 0.04);
    g.fillRect(w * 0.652, h * 0.36, w * 0.004, h * 0.12);
    g.beginPath(); g.moveTo(w * 0.656, h * 0.37); g.lineTo(w * 0.69, h * 0.44); g.lineTo(w * 0.656, h * 0.44); g.closePath(); g.fill();
  } else if(!t.indoor && !t.peaks && !t.cone && t.prop !== 'palm'){
    ridge(h * 0.52, [[2, h * 0.06, 0.5], [3, h * 0.035, 2]], t.far);
  }
  ridge(h * 0.7, [[3, h * 0.04, 1], [7, h * 0.015, 0]], t.hills);
  return (L.far = c);
}

function renderMotoCanvas(now = performance.now()){
  const canvas = motoCanvasResizer.getCanvas();
  const ctx = motoCanvasResizer.getContext();
  if(!canvas || !ctx || canvas.width === 0 || !game) return;
  const w = canvas.width, h = canvas.height;
  const s = h / VIEW_H;
  const L = game.L, lv = L.lv, t = L.theme;
  const camX = game.camX, camY = game.camY;
  const viewL = camX - 4, viewR = camX + w / s + 4;

  // Sky and far scenery, scrolling at a fifth of the speed.
  const far = farStrip(L, w, h);
  const off = (((camX * s * 0.2) % w) + w) % w;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(far, -off, 0);
  ctx.drawImage(far, w - off, 0);

  ctx.save();
  applyShake(ctx, shake);
  ctx.transform(s, 0, 0, s, -camX * s, -camY * s);

  // What fills the pits: sea, lava, chocolate, cloud.
  const ph = now / 500;
  for(const p of lv.pits){
    if(p.x1 < viewL || p.x0 > viewR) continue;
    ctx.fillStyle = t.hazard;
    ctx.fillRect(p.x0 - 0.5, p.y, p.x1 - p.x0 + 1, lv.bottom - p.y);
    ctx.fillStyle = t.hazardTop;
    ctx.beginPath();
    ctx.moveTo(p.x0 - 0.5, p.y + 1.6);
    for(let x = p.x0; x <= p.x1; x += 3) ctx.lineTo(x, p.y + Math.sin(x * 0.5 + ph) * 0.7);
    ctx.lineTo(p.x1 + 0.5, p.y + 1.6);
    ctx.closePath();
    ctx.fill();
  }

  // Scenery behind the track.
  for(const p of L.props) if(p.x > viewL - 12 && p.x < viewR + 12) drawProp(ctx, t.prop, p, now);

  // The ground.
  ctx.lineJoin = 'round';
  for(const g of L.grounds){
    if(g.x1 < viewL || g.x0 > viewR) continue;
    ctx.fillStyle = t.ground;
    ctx.fill(g.fill);
    ctx.fillStyle = t.deep;
    ctx.fill(g.band);
    ctx.strokeStyle = t.edge;
    ctx.lineWidth = 0.8;
    ctx.stroke(g.edge);
  }
  for(const p of L.pads) if(Math.max(p.ax, p.bx) > viewL && Math.min(p.ax, p.bx) < viewR) drawPad(ctx, p, now);

  // Checkpoints (the first is the start line) and the finish flag.
  lv.checks.forEach((c, i) => {
    if(c.x < viewL - 6 || c.x > viewR + 6) return;
    if(i === 0) drawStartLine(ctx, c.x, c.y);
    else drawFlag(ctx, c.x, c.y, game.ride.check >= i, now);
  });
  if(lv.finishX > viewL - 10 && lv.finishX < viewR + 10){
    const g = groundAt(lv, lv.finishX);
    drawFinish(ctx, lv.finishX, g ? g.y : 0, now);
  }

  // Stars not yet caught.
  lv.stars.forEach((st, i) => {
    if(game.ride.stars.has(i) || st.x < viewL - 3 || st.x > viewR + 3) return;
    drawStar(ctx, st.x, st.y + Math.sin(now / 300 + i) * 0.4, 2.1, now / 900 + i);
  });

  // The bike, and Jack (thrown off it in a crash).
  drawBike(ctx, game.ride, game.color, now);

  // Particles.
  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Words that float up (drawn on screen, at their place in the world).
  if(floatTexts.length){
    ctx.save();
    ctx.font = `900 ${Math.round(3.2 * s)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, s * 0.5);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    for(const f of floatTexts){
      const x = (f.x - camX) * s, y = (f.y - camY) * s;
      ctx.globalAlpha = Math.max(0, f.alpha);
      ctx.strokeText(f.text, x, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, x, y);
    }
    ctx.restore();
  }
  drawHud(ctx, w, h, s, now);
}

function drawPad(ctx, p, now){
  const x0 = Math.min(p.ax, p.bx), x1 = Math.max(p.ax, p.bx), y = p.ay;
  if(p.kind === 'spring'){
    // A red and white pad on a coil, with arrows pointing up.
    ctx.strokeStyle = '#3A4150';
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    for(let x = x0 + 1; x < x1 - 0.5; x += 2){ ctx.moveTo(x, y + 0.5); ctx.lineTo(x + 1, y + 1.4); ctx.lineTo(x + 2, y + 0.5); }
    ctx.stroke();
    ctx.fillStyle = '#FF4D5E';
    ctx.fillRect(x0, y - 0.6, x1 - x0, 1);
    ctx.fillStyle = '#FFFFFF';
    for(let x = x0 + 1; x < x1 - 1; x += 4) ctx.fillRect(x, y - 0.6, 2, 1);
    const k = (now / 600) % 1;
    ctx.strokeStyle = '#FF4D5E';
    ctx.lineWidth = 0.7;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 1 - k;
    ctx.beginPath();
    for(let x = x0 + 4; x < x1 - 2; x += 8){
      const ay = y - 3 - k * 3;
      ctx.moveTo(x - 1.4, ay + 1.2); ctx.lineTo(x, ay); ctx.lineTo(x + 1.4, ay + 1.2);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    // A boost strip: yellow, with chevrons that run forward.
    ctx.fillStyle = '#FFC61A';
    ctx.fillRect(x0, y - 0.5, x1 - x0, 1.1);
    ctx.fillStyle = '#FF6A1F';
    const k = (now / 250) % 1;
    for(let x = x0 + k * 3; x < x1 - 1.2; x += 3){
      ctx.beginPath(); ctx.moveTo(x, y - 0.45); ctx.lineTo(x + 0.8, y - 0.45); ctx.lineTo(x + 1.6, y + 0.05); ctx.lineTo(x + 0.8, y + 0.55); ctx.lineTo(x, y + 0.55); ctx.lineTo(x + 0.8, y + 0.05); ctx.closePath(); ctx.fill();
    }
  }
}

function drawStartLine(ctx, x, y){
  for(let i = 0; i < 6; i++){
    ctx.fillStyle = i % 2 ? '#FFFFFF' : INK;
    ctx.fillRect(x - 6 + i * 2, y - 0.3, 2, 0.9);
  }
}

function drawFlag(ctx, x, y, reached, now){
  ctx.strokeStyle = '#5A6070';
  ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 11); ctx.stroke();
  const wave = Math.sin(now / 200 + x) * 0.5;
  ctx.fillStyle = reached ? '#3DDC84' : '#FFFFFF';
  ctx.strokeStyle = reached ? '#1F9E5A' : '#A9B1C2';
  ctx.lineWidth = 0.25;
  ctx.beginPath(); ctx.moveTo(x, y - 11); ctx.quadraticCurveTo(x + 3, y - 10.5 + wave, x + 5.5, y - 9.6 + wave); ctx.lineTo(x, y - 7.8); ctx.closePath(); ctx.fill(); ctx.stroke();
}

function drawFinish(ctx, x, y, now){
  ctx.strokeStyle = '#3A4150';
  ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 18); ctx.stroke();
  const wave = Math.sin(now / 220) * 0.6;
  // A chequered flag, 4 by 3.
  for(let i = 0; i < 4; i++) for(let j = 0; j < 3; j++){
    ctx.fillStyle = (i + j) % 2 ? '#FFFFFF' : INK;
    const fx = x + i * 2, fy = y - 18 + j * 1.8 + Math.sin(now / 220 + i * 0.8) * 0.4 * (i / 3) + wave * (i / 4);
    ctx.fillRect(fx, fy, 2.05, 1.85);
  }
  for(let i = 0; i < 8; i++){
    ctx.fillStyle = i % 2 ? '#FFFFFF' : INK;
    ctx.fillRect(x - 8 + i * 2, y - 0.3, 2, 0.9);
  }
}

function drawStar(ctx, x, y, r, rot){
  drawGlow(ctx, x, y, r * 2.4, '#FFE27A', 0.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(rot) * 0.4);
  ctx.fillStyle = '#FFD21A';
  ctx.strokeStyle = '#D99A00';
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  for(let i = 0; i < 10; i++){
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

// The scenery standing behind the track, one kind per level.
function drawProp(ctx, kind, p, now){
  const { x, y, k } = p, s = p.big;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  switch(kind){
    case 'palm': {
      ctx.strokeStyle = '#9A6A3A'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(1.5, -7, 0.6, -13); ctx.stroke();
      ctx.fillStyle = '#3FAE5A';
      for(let i = 0; i < 5; i++){
        const a = -Math.PI / 2 + (i - 2) * 0.7;
        ctx.beginPath(); ctx.ellipse(0.6 + Math.cos(a) * 2.6, -13 + Math.sin(a) * 1.6 + 1, 3, 0.9, a, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'coral': {
      if(k < 0.5){
        ctx.strokeStyle = k < 0.25 ? '#FF7F9E' : '#FFA35C'; ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, -5); ctx.lineTo(-2, -8); ctx.moveTo(0, -5); ctx.lineTo(2, -9); ctx.moveTo(0, -3); ctx.lineTo(-2.5, -4.5);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#3FBF7A'; ctx.lineWidth = 0.8;
        const sway = Math.sin(now / 700 + x) * 0.8;
        ctx.beginPath();
        for(const dx of [-1, 0.5]){ ctx.moveTo(dx, 0); ctx.bezierCurveTo(dx + 1.5, -3, dx - 1.5 + sway, -6, dx + sway, -9); }
        ctx.stroke();
      }
      break;
    }
    case 'books': {
      const cols = ['#E85D5D', '#4F8FE8', '#F2C14E', '#5BBE7A'];
      for(let i = 0; i < 3; i++){
        ctx.fillStyle = cols[(i + Math.floor(k * 4)) % 4];
        ctx.fillRect(-2.6 + i * 0.3, -1.3 * (i + 1), 5.2 - i * 0.6, 1.3);
      }
      if(k > 0.5){
        // A pencil leaning on the books.
        ctx.strokeStyle = '#F2B33D'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(3.4, 0); ctx.lineTo(1.2, -8); ctx.stroke();
      }
      break;
    }
    case 'lolly': {
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.stroke();
      ctx.fillStyle = k < 0.5 ? '#FF5FA8' : '#7FD8FF';
      ctx.beginPath(); ctx.arc(0, -10, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.45;
      ctx.beginPath(); ctx.arc(0, -10, 1.5, 0, Math.PI * 1.6); ctx.stroke();
      break;
    }
    case 'pine': {
      ctx.fillStyle = '#7A5A3A';
      ctx.fillRect(-0.4, -1.5, 0.8, 1.5);
      for(let i = 0; i < 3; i++){
        const yy = -1.5 - i * 2.6, ww = 3.6 - i * 0.9;
        ctx.fillStyle = '#2F8F5A';
        ctx.beginPath(); ctx.moveTo(-ww, yy); ctx.lineTo(0, yy - 3.6); ctx.lineTo(ww, yy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.moveTo(-ww * 0.35, yy - 2.3); ctx.lineTo(0, yy - 3.6); ctx.lineTo(ww * 0.35, yy - 2.3); ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'barrel': {
      ctx.fillStyle = '#8A5A2E';
      ctx.beginPath(); ctx.roundRect(-1.8, -4.4, 3.6, 4.4, 0.8); ctx.fill();
      ctx.fillStyle = '#4A4F5C';
      ctx.fillRect(-1.8, -3.6, 3.6, 0.4);
      ctx.fillRect(-1.8, -1.2, 3.6, 0.4);
      if(k > 0.6){
        ctx.fillStyle = '#C9CED8';
        ctx.beginPath(); ctx.arc(3.5, -1, 1, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'rock': {
      ctx.fillStyle = '#2F2526';
      ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(-2, -3); ctx.lineTo(0.5, -4.2); ctx.lineTo(2.6, -2.4); ctx.lineTo(3, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#FF8A3D'; ctx.lineWidth = 0.35;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now / 300 + x);
      ctx.beginPath(); ctx.moveTo(-1.5, -0.5); ctx.lineTo(-0.5, -2); ctx.lineTo(0.8, -2.6); ctx.stroke();
      break;
    }
    case 'tower': {
      ctx.fillStyle = '#F4F0FF';
      ctx.fillRect(-1.6, -9, 3.2, 9);
      ctx.fillStyle = '#B9A8F0';
      ctx.beginPath(); ctx.moveTo(-2.2, -9); ctx.lineTo(0, -13); ctx.lineTo(2.2, -9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8F7FD0';
      ctx.fillRect(-0.5, -6.5, 1, 1.6);
      ctx.strokeStyle = '#8F7FD0'; ctx.lineWidth = 0.25;
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, -15); ctx.stroke();
      ctx.fillStyle = '#FFD966';
      ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(1.8, -14.4 + Math.sin(now / 250) * 0.2); ctx.lineTo(0, -13.8); ctx.closePath(); ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function drawWheel(ctx, x, y, turn){
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x, y, WHEEL_R, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#C9CED8';
  ctx.beginPath(); ctx.arc(x, y, WHEEL_R * 0.58, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5A6070';
  ctx.lineWidth = 0.25;
  ctx.beginPath();
  for(let i = 0; i < 3; i++){
    const a = turn + i * Math.PI / 3;
    ctx.moveTo(x - Math.cos(a) * WHEEL_R * 0.58, y - Math.sin(a) * WHEEL_R * 0.58);
    ctx.lineTo(x + Math.cos(a) * WHEEL_R * 0.58, y + Math.sin(a) * WHEEL_R * 0.58);
  }
  ctx.stroke();
}

// The bike is drawn in its own frame: x along the wheels, y down,
// from the middle between the hubs (as the sim's LAYOUT).
function drawBike(ctx, ride, color, now){
  const b = ride.bike;
  const [R, F, , H] = b.pts;
  drawWheel(ctx, R.x, R.y, b.turn[0]);
  drawWheel(ctx, F.x, F.y, b.turn[1]);
  const mx = (R.x + F.x) / 2, my = (R.y + F.y) / 2, ang = Math.atan2(F.y - R.y, F.x - R.x);
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(ang);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#3A4150';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-4.2, 0); ctx.lineTo(-0.8, -2.4);     // swingarm
  ctx.moveTo(4.2, 0); ctx.lineTo(2.9, -5);         // fork
  ctx.stroke();
  // Exhaust.
  ctx.fillStyle = '#9AA3B5';
  ctx.beginPath(); ctx.roundRect(-5, -2.9, 2.6, 0.8, 0.4); ctx.fill();
  // The body, in the team's colour.
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(-4.4, -3.4); ctx.lineTo(-1.6, -1.8); ctx.lineTo(1.9, -2.2); ctx.lineTo(3.5, -4.3); ctx.lineTo(1.2, -4.8); ctx.lineTo(-1.4, -4.1);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Front mudguard and number board.
  ctx.beginPath(); ctx.moveTo(2.6, -2.9); ctx.quadraticCurveTo(4.4, -3.6, 6, -2.6); ctx.lineTo(5.6, -2.2); ctx.quadraticCurveTo(4.3, -2.9, 2.9, -2.4); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(1, -3.4, 0.9, 0.6, -0.2, 0, Math.PI * 2); ctx.fill();
  // Seat and handlebar.
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.roundRect(-3.9, -4.7, 3, 0.9, 0.45); ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.55;
  ctx.beginPath(); ctx.moveTo(2.9, -5); ctx.lineTo(2.1, -5.5); ctx.stroke();

  if(!b.crashed){
    // Jack, riding: his bell where the sim's head point is (it moves as
    // he leans), tentacles to the handlebar and the footpeg.
    const hx = (H.x - mx) * Math.cos(-ang) - (H.y - my) * Math.sin(-ang);
    const hy = (H.x - mx) * Math.sin(-ang) + (H.y - my) * Math.cos(-ang);
    ctx.strokeStyle = JACK_TENTACLE;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    const wob = Math.sin(now / 120) * 0.2;
    ctx.moveTo(hx + 0.8, hy + 1.6); ctx.quadraticCurveTo(hx + 2.4, hy + 2.6 + wob, 2.2, -5.4);
    ctx.moveTo(hx + 0.3, hy + 1.8); ctx.quadraticCurveTo(hx + 1.6, hy + 3.4 - wob, 2.1, -5.2);
    ctx.moveTo(hx - 0.4, hy + 1.8); ctx.quadraticCurveTo(hx - 0.6, hy + 4, -0.2, -1.9);
    ctx.moveTo(hx - 1.1, hy + 1.6); ctx.quadraticCurveTo(hx - 1.4, hy + 3.6 + wob, -0.9, -1.8);
    ctx.stroke();
    drawJackHead(ctx, hx, hy, 2.3, color, false);
  }
  ctx.restore();
  if(b.crashed && ride.rider){
    const r = ride.rider;
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.rot);
    ctx.strokeStyle = JACK_TENTACLE;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    for(let i = 0; i < 4; i++){
      const a = Math.PI / 2 + (i - 1.5) * 0.6 + Math.sin(now / 80 + i) * 0.4;
      ctx.moveTo((i - 1.5) * 0.7, 1.4);
      ctx.quadraticCurveTo(Math.cos(a) * 2.5, 1.4 + Math.sin(a) * 2.5, Math.cos(a + 0.4) * 3.6, 1.4 + Math.sin(a + 0.4) * 3.6);
    }
    ctx.stroke();
    drawJackHead(ctx, 0, 0, 2.3, color, true);
    ctx.restore();
  }
}

// Jack's bell, in a helmet the team's colour.
function drawJackHead(ctx, x, y, r, color, dizzy){
  ctx.fillStyle = JACK_BELL;
  ctx.beginPath();
  ctx.moveTo(x - r, y + r * 0.3);
  ctx.bezierCurveTo(x - r, y - r * 1.25, x + r, y - r * 1.25, x + r, y + r * 0.3);
  for(let i = 4; i > 0; i--){
    const x1 = x - r + (i - 1) * r * 0.5;
    ctx.quadraticCurveTo(x1 + r * 0.25, y + r * 0.55, x1, y + r * 0.3);
  }
  ctx.fill();
  // Helmet: the top of the bell, with a visor stripe.
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.2;
  ctx.beginPath();
  ctx.moveTo(x - r * 1.02, y - r * 0.15);
  ctx.bezierCurveTo(x - r * 1.05, y - r * 1.35, x + r * 1.05, y - r * 1.35, x + r * 1.02, y - r * 0.15);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.7, r * 0.3, r * 0.12, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = JACK_LIGHT;
  ctx.fillRect(x - r * 0.9, y - r * 0.2, r * 1.8, r * 0.08);
  // Face, looking ahead.
  ctx.fillStyle = '#333B3C';
  ctx.strokeStyle = '#333B3C';
  ctx.lineWidth = r * 0.09;
  if(dizzy){
    ctx.beginPath();
    for(const ex of [0.05, 0.6]){
      ctx.moveTo(x + r * (ex - 0.12), y + r * 0.0); ctx.lineTo(x + r * (ex + 0.12), y + r * 0.22);
      ctx.moveTo(x + r * (ex + 0.12), y + r * 0.0); ctx.lineTo(x + r * (ex - 0.12), y + r * 0.22);
    }
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x + r * 0.1, y + r * 0.08, r * 0.12, 0, Math.PI * 2);
    ctx.arc(x + r * 0.62, y + r * 0.08, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.38, y + r * 0.18, r * 0.15, 0.3, Math.PI - 0.3); ctx.stroke();
  }
}

/* ---- What's drawn over the world: progress, countdown, banners ---- */
function drawHud(ctx, w, h, s, now){
  const lv = game.L.lv, ride = game.ride;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const u = h / 100;
  // Progress: a line from the start to the finish, with the flags.
  const x0 = w * 0.3, x1 = w * 0.7, y = 4.2 * u;
  ctx.fillStyle = 'rgba(20,26,40,0.55)';
  ctx.beginPath(); ctx.roundRect(x0 - 2.4 * u, y - 2.2 * u, x1 - x0 + 4.8 * u, 4.4 * u, 2.2 * u); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = Math.max(2, 0.5 * u);
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  const at = (x) => x0 + (x1 - x0) * Math.max(0, Math.min(1, x / lv.finishX));
  for(let i = 1; i < lv.checks.length; i++){
    ctx.fillStyle = ride.check >= i ? '#3DDC84' : '#FFFFFF';
    ctx.beginPath(); ctx.arc(at(lv.checks[i].x), y, 0.8 * u, 0, Math.PI * 2); ctx.fill();
  }
  for(let i = 0; i < 2; i++) for(let j = 0; j < 2; j++){
    ctx.fillStyle = (i + j) % 2 ? '#FFFFFF' : INK;
    ctx.fillRect(x1 + i * 0.9 * u, y - 0.9 * u + j * 0.9 * u, 0.9 * u, 0.9 * u);
  }
  const bx = at(ride.bike.pts[2].x);
  ctx.fillStyle = game.color;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2, 0.35 * u);
  ctx.beginPath(); ctx.arc(bx, y, 1.4 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Stars caught, top left.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(20,26,40,0.55)';
  ctx.beginPath(); ctx.roundRect(1.5 * u, 1.6 * u, 15 * u, 5.2 * u, 2.6 * u); ctx.fill();
  drawStarIcon(ctx, 4.4 * u, 4.2 * u, 1.8 * u);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(3.2 * u)}px sans-serif`;
  ctx.fillText(`${ride.stars.size} / ${lv.stars.length}`, 7.2 * u, 4.3 * u);
  ctx.textAlign = 'center';
  // The level's name, between turns and in the countdown.
  if(game.idle || now < game.goAt){
    const def = lv.def;
    ctx.font = `900 ${Math.round(6 * u)}px sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1.1 * u;
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#FFFFFF';
    const ly = h * 0.3;
    ctx.strokeText(`Level ${game.L.index + 1}: ${def.name}`, w / 2, ly);
    ctx.fillText(`Level ${game.L.index + 1}: ${def.name}`, w / 2, ly);
    ctx.font = `800 ${Math.round(3.4 * u)}px sans-serif`;
    ctx.lineWidth = 0.7 * u;
    const diff = DIFF_NAMES[def.diff];
    ctx.fillStyle = def.diff === 'easy' ? '#7CFFB2' : def.diff === 'medium' ? '#FFC83D' : '#FF8A8A';
    ctx.strokeText(diff, w / 2, ly + 6 * u);
    ctx.fillText(diff, w / 2, ly + 6 * u);
  }
  // Countdown.
  if(!game.idle && now < game.goAt){
    const left = Math.ceil((game.goAt - now) / 1000);
    const k = 1 - ((game.goAt - now) / 1000) % 1;
    ctx.globalAlpha = 1 - k * 0.5;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = u * 1.2;
    ctx.font = `900 ${Math.round(18 * u * (1.2 - k * 0.2))}px sans-serif`;
    ctx.strokeText(String(left), w / 2, h * 0.5);
    ctx.fillText(String(left), w / 2, h * 0.5);
  } else if(!game.idle && now - game.goAt < 700){
    ctx.globalAlpha = 1 - (now - game.goAt) / 700;
    ctx.fillStyle = '#7CFF8A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = u * 1.2;
    ctx.font = `900 ${Math.round(16 * u)}px sans-serif`;
    ctx.strokeText('GO!', w / 2, h * 0.5);
    ctx.fillText('GO!', w / 2, h * 0.5);
  }
  ctx.globalAlpha = 1;
  // Banners: flips, crashes, the finish.
  const bn = game.banner;
  const life = bn && bn.big ? 2400 : 1300;
  if(bn && now - bn.at < life){
    const k = (now - bn.at) / life;
    ctx.globalAlpha = k < 0.75 ? 1 : (1 - k) * 4;
    const pop = Math.min(1, (now - bn.at) / 140);
    ctx.font = `900 ${Math.round((bn.big ? 12 : 8) * u * (0.7 + 0.3 * pop))}px sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = u * 1;
    ctx.strokeStyle = INK;
    ctx.fillStyle = bn.color;
    const by = h * 0.3;
    ctx.strokeText(bn.text, w / 2, by);
    ctx.fillText(bn.text, w / 2, by);
    if(bn.sub){
      ctx.font = `800 ${Math.round(4.2 * u)}px sans-serif`;
      ctx.lineWidth = u * 0.6;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeText(bn.sub, w / 2, by + (bn.big ? 9 : 7) * u);
      ctx.fillText(bn.sub, w / 2, by + (bn.big ? 9 : 7) * u);
    }
  }
  ctx.restore();
}
function drawStarIcon(ctx, x, y, r){
  ctx.fillStyle = '#FFD21A';
  ctx.beginPath();
  for(let i = 0; i < 10; i++){
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

// Between turns: the level's start, with the next team's bike. One still frame.
function renderMotoIdle(){
  const canvas = motoCanvasResizer.getCanvas();
  if(!canvas || canvas.width === 0 || state.motoRoundActive) return;
  game = newGame(true);
  // Let the bike settle onto its wheels before the picture.
  for(let i = 0; i < 60; i++) stepRide(game.ride, {});
  const B = game.ride.bike.pts[2];
  game.camX = B.x - VIEW_H * canvas.width / canvas.height * 0.36;
  game.camY = B.y - VIEW_H * 0.58;
  particles = []; floatTexts = [];
  renderMotoCanvas(performance.now());
}

/* =========================================================
   ROUND END
========================================================= */
export function cancelMotoRound(){
  if(state.motoRoundRAF) cancelAnimationFrame(state.motoRoundRAF);
  state.motoRoundRAF = null;
  stopEngine();
  releaseAll();
  if(state.motoRoundActive){
    state.motoRoundActive = false;
    const playArea = document.getElementById('motoPlayArea');
    if(playArea) playArea.classList.add('idle');
    const hint = document.getElementById('motoHint');
    if(hint) hint.classList.add('hidden');
    game = null;
    renderMotoIdle();
    const begin = document.getElementById('motoBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
}

function finishMotoRound(){
  state.motoRoundActive = false;
  state.motoRoundRAF = null;
  stopEngine();
  releaseAll();
  document.getElementById('motoPlayArea').classList.add('idle');
  document.getElementById('motoHint').classList.add('hidden');

  const team = state.motoTeams[state.motoCurrentTeam];
  team.total += state.motoScore;
  state.motoTurnsPlayed++;
  renderMotoScoreboard();

  showTurnResultModal('motoNextTeamBtn', { teams: state.motoTeams, currentTeamIndex: state.motoCurrentTeam }).then(() => {
    if(state.motoTurnsPlayed >= gameTurns('moto')){ endMotoGame(); return; }
    state.motoCurrentTeam = (state.motoCurrentTeam + 1) % state.motoTeams.length;
    // A new lap of turns moves on a level (wrapping after the last).
    if(state.motoTurnsPlayed % state.motoTeams.length === 0){
      state.motoLevel = (state.motoLevel + 1) % LEVELS.length;
      syncLevelPicker();
    }
    renderMotoIdle();
    renderMotoScoreboard();
    renderMotoTurnBanner();
    document.getElementById('motoBeginTurnBtn').disabled = false;
    document.getElementById('motoTimeDisplay').textContent = '--';
    setTimerFill(document.getElementById('motoTimerFill'), 1);
  });
}

function endMotoGame(){
  const winnerText = finishTeamGame({ prefix: 'moto', teams: state.motoTeams, hasTimerHud: true, setPlayAreaIdle: true });
  document.getElementById('motoTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* =========================================================
   TEST HOOKS (nothing in the app calls these)
========================================================= */
export function debugMotoInternals(){
  const ride = game && game.ride;
  return {
    active: state.motoRoundActive, levels: LEVELS.map(l => l.name), level: state.motoLevel,
    x: ride ? ride.bike.pts[2].x : 0, finishX: ride ? ride.lv.finishX : 0,
    speed: ride ? bikeSpeed(ride.bike) : 0, score: game ? game.score : 0,
    stars: game ? game.starsGot : 0, flips: game ? game.flips : 0, airs: game ? game.airs : 0, checks: game ? game.checks : 0,
    crashes: ride ? ride.crashes : 0, finished: game ? game.finished : false,
    riding: game ? !game.idle && performance.now() >= game.goAt : false, ended: game ? !!game.endAt : false,
    engine: !!engine
  };
}
// Rides the level for a test, as the sim's autopilot does.
export function debugMotoAutopilot(on){ autopilot = !!on; }
let autopilot = false;

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'moto',
  endGame: endMotoGame,
  getTeams: () => state.motoTeams,
  renderScoreboard: renderMotoScoreboard,
  cancelRound: cancelMotoRound
});

document.getElementById('motoBackBtn').addEventListener('click', () => goToStage(23));
// A "Next" button's handler lives in the file for the stage it goes TO.
document.getElementById('danceNextStageBtn').addEventListener('click', () => goToStage(24));
