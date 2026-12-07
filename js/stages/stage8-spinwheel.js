import { initNameWheel } from '../nameWheel.js';
import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { shuffle } from '../utils.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { startGameMusic } from '../music.js';
import { beep, sfxRisingChime } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { WHEEL_QUESTIONS, WHEEL_COLORS } from '../content/stage8-spinwheel.js';
import { createCanvasResizer } from '../canvasGame.js';
import { createBackdrop, drawGlow } from '../canvasGlow.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { createShakeState, triggerShake, applyShake } from '../canvasEffects.js';
import { particleCount, noteFrame } from '../quality.js';

/* =========================================================
   STAGE 8 — SPIN THE WHEEL (replaces the old Bamboozle tile game)
   Answer first, then spin (changed 2026-11-22, like every other game:
   the question comes first). A team answers the next question in the
   shuffled order; a right answer earns a spin, and the team wins the
   points on the slice the wheel lands on (plus any bonus twist). A
   wrong answer means no spin: this is still the one game where a wrong
   answer scores nothing. The wheel lands on a random slice that hasn't
   been won yet, so each slice pays out at most once a game.
========================================================= */
// The slices' points: a game mechanic, the same for every lesson, and
// no longer tied to a question (2026-11-27: the questions now come from
// a bigger bank through js/questionDeck.js, so a replay asks new ones).
// Scattered on purpose, jackpots next to a token "1".
export const WHEEL_POINTS = [10, 100, 15, 5, 200, 20, 1, 50, 25, 30];
const SEG_COUNT = WHEEL_POINTS.length;
const SEG_ANGLE = (Math.PI * 2) / SEG_COUNT;
const SPIN_DURATION_MS = 4600;
const SPIN_EXTRA_TURNS = 6;

/* ---- The fun bits (added 2026-11-22: "add some fun dynamic element") ----
   - Pegs on the rim and a flapper pointer that clicks against them and
     wobbles, so the wheel feels physical as it slows down.
   - Two BONUS slices (a gold star) per game. Landing on one rolls a
     twist before the question: DOUBLE or TRIPLE points, or STEAL (a
     right answer takes the slice's points from the team in the lead).
     The twist only pays out on a correct answer, like the slice itself. */
const BONUS_SLICES = 2;
const TWISTS = [
  { id: 'double', label: 'DOUBLE POINTS', color: '#49D6A0' },
  { id: 'triple', label: 'TRIPLE POINTS', color: '#FFD23F' },
  { id: 'steal', label: 'STEAL!', color: '#FF6B8B' }
];

let wheelRowColors = [];

// Builds this stage's two-column setup screen (rules left, teams
// right). MUST run before anything below queries the buttons it
// creates - see js/gameIntro.js for why each stage calls this itself.
renderGameIntro('wheelSetup', {
  prefix: 'wheel',
  title: 'Spin the Wheel',
  steps: [
    'One team answers a question.',
    'Get it right and you spin the wheel!',
    'You win the points on the slice it lands on. Gold stars are bonus slices!'
  ],
  tip: 'This is the one game where a wrong answer scores nothing: no spin this time. So take your time and answer carefully.',
  extra: { id: 'wheelNamesBtn', label: 'Pick a name', sub: 'A wheel of your students’ names' }
});

// The name wheel (2026-12-07): picking students, an option on this
// stage's menu. js/nameWheel.js.
initNameWheel('wheelNames', () => {
  document.getElementById('wheelNames').classList.add('hidden');
  document.getElementById('wheelSetup').classList.remove('hidden');
});
document.getElementById('wheelNamesBtn').addEventListener('click', () => {
  document.getElementById('wheelSetup').classList.add('hidden');
  document.getElementById('wheelNames').classList.remove('hidden');
});

export function renderWheelTeamInputs(count){
  renderTeamSetupRows('wheelTeamInputs', 'wheelAddTeamBtn', count, wheelRowColors, renderWheelTeamInputs);
}
renderWheelTeamInputs(2);
wireAddTeamButton('wheelTeamInputs', 'wheelAddTeamBtn', renderWheelTeamInputs);

document.getElementById('wheelStartBtn').addEventListener('click', () => {
  state.wheelTeams = readTeamsFromSetup('wheel', wheelRowColors);
  state.wheelCurrentTeam = 0;
  state.wheelTurnsPlayed = 0;
  state.wheelQuestionOrder = pickQuestions(WHEEL_QUESTIONS, beginRounds('wheel', state.wheelTeams.length));
  state.wheelUsedSegments = new Array(SEG_COUNT).fill(false);
  // Two bonus slices. The first spin never lands on one (see
  // beginWheelTurn), so the class learns the game before the twists.
  bonusSlices = new Set(shuffle(WHEEL_POINTS.map((_, i) => i)).slice(0, BONUS_SLICES));
  currentWheelAngle = 0;
  flap = 0; flapVel = 0; twistBanner = null;

  showGameScreen('wheel');
  resizeWheelCanvas();
  document.getElementById('wheelQDisplay').textContent = `1/${gameTurns('wheel')}`;
  document.getElementById('wheelLastSpinDisplay').textContent = '—';
  renderWheelScoreboard();
  renderWheelTurnBanner();
  renderWheelCanvas();
});

function renderWheelScoreboard(){
  renderTeamScoreboard('wheelTeamList', state.wheelTeams, state.wheelCurrentTeam);
}
function renderWheelTurnBanner(){
  renderTurnBanner('wheel', state.wheelTeams[state.wheelCurrentTeam], state.wheelTurnsPlayed + 1);
}

/* =========================================================
   AUDIO
========================================================= */
function sfxTick(){ if(state.muted) return; beep(700 + Math.random() * 80, 0.03, 'square', 0.08); }
function sfxTwistRoll(){ if(state.muted) return; beep(1040, 0.04, 'triangle', 0.08); }
function sfxTwistLand(){ if(state.muted) return; sfxRisingChime([660, 880, 1100, 1320, 1760], { duration: 0.12, volume: 0.15, stagger: 0.06 }); }
function sfxLand(points){
  if(state.muted) return;
  const notes = points >= 25 ? [660, 880, 1100, 1320] : points >= 15 ? [660, 880, 1046] : [520, 660];
  notes.forEach((f, i) => beep(f, 0.16, 'triangle', 0.2, i * 0.07));
}

/* =========================================================
   PARTICLES (confetti burst on landing)
========================================================= */
function spawnWheelConfetti(x, y, count){
  count = particleCount(count); // lite mode: fewer per burst (js/quality.js)
  for(let i = 0; i < count; i++){
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 6 + 2;
    const hue = Math.floor(Math.random() * 360);
    state.wheelParticles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 2,
      alpha: 1, decay: Math.random() * 0.015 + 0.01, size: Math.random() * 6 + 3,
      color: `hsl(${hue}, 90%, 62%)`
    });
  }
}
function updateWheelParticles(){
  for(const p of state.wheelParticles){
    p.x += p.vx; p.y += p.vy; p.vy += 0.2; p.vx *= 0.98;
    p.alpha -= p.decay; p.size *= 0.97;
  }
  state.wheelParticles = state.wheelParticles.filter(p => p.alpha > 0 && p.size > 0.3);
}

/* =========================================================
   CANVAS SIZING
========================================================= */
// Full resolution, unlike every other game. The shared cap exists for
// soft content where an upscale is invisible; this wheel is fine arcs
// and crisp numbers, and capping it was exactly what made the stage
// look blurry next to the others. It can afford the pixels because it
// only renders while a spin is actually animating — there is no
// continuous loop here — and because the wheel face itself is
// pre-rendered once and then rotated as a single blit (see
// getWheelFace), so a spinning frame costs one drawImage rather than
// ten arc fills plus ten text draws.
// Repaints on every resize: a canvas is wiped when its size changes, and
// with no callback here the wheel went blank after a window resize.
const wheelCanvasResizer = createCanvasResizer('wheelCanvas', 'wheelPlayArea', () => renderWheelCanvas(), { maxBufferWidth: 2200 });
export function resizeWheelCanvas(){ wheelCanvasResizer.resize(); }
export function ensureWheelLayout(){
  if(state.wheelTeams.length > 0) resizeWheelCanvas();
}

/* =========================================================
   SPIN ANIMATION
   currentWheelAngle is transient UI/animation state, not core game
   data — kept module-level rather than in `state`, same reasoning as
   Plinko's hover-preview vars and Sky Slingshot's trail array.
========================================================= */
let currentWheelAngle = 0;
let landingFlash = 0; // 0-1, decays after landing — brightens the wheel rim briefly
const wheelShake = createShakeState();
let bonusSlices = new Set();
// The flapper: its angle (radians, + = tip swung left) and spin speed.
// A peg passing the top kicks it; a spring pulls it back.
let flap = 0, flapVel = 0;
// The twist roll drawn over the wheel: { twist, settled, at }.
let twistBanner = null;
function easeOutCubic(t){ return 1 - Math.pow(1 - t, 3); }

// The spin's shape: a plain ease-out that stops on the target slice.
// (A creep-past-and-rock-back finish was tried 2026-11-22 and taken out
// the same day: the class read the wheel moving backwards as odd.)
function spinProgress(t, start, target){
  return start + (target - start) * easeOutCubic(t);
}

// Which peg is under the pointer: pegs sit on slice boundaries, which
// pass the top when the angle is a half slice past a whole one.
function pegIndex(angle){ return Math.floor(angle / SEG_ANGLE + 0.5); }

function kickFlapper(direction){
  // The peg drags the tip the way the rim is moving (right when the
  // wheel turns forward, which swings the tip to negative angles).
  flapVel += -direction * 0.55;
}
function stepFlapper(){
  // A stiff spring with damping, stepped per rendered frame.
  flapVel += -flap * 0.28;
  flapVel *= 0.72;
  flap = Math.max(-0.6, Math.min(0.6, flap + flapVel));
}

// Segment `index`'s center sits at local angle (-90° + index*SEG_ANGLE)
// before rotation (see renderWheelCanvas) — this solves for how far
// forward (in the direction the wheel spins) to rotate from wherever
// it currently sits so that segment ends up centered under the fixed
// top pointer, plus several extra full spins for the flourish.
function computeTargetAngle(startAngle, index){
  const twoPi = Math.PI * 2;
  const landingMod = (((-index * SEG_ANGLE) % twoPi) + twoPi) % twoPi;
  const currentMod = ((startAngle % twoPi) + twoPi) % twoPi;
  let delta = (landingMod - currentMod + twoPi) % twoPi;
  delta += SPIN_EXTRA_TURNS * twoPi;
  return startAngle + delta;
}

function spinWheelTo(index){
  return new Promise(resolve => {
    const startAngle = currentWheelAngle;
    const targetAngle = computeTargetAngle(startAngle, index);
    const startTime = performance.now();
    let prevPeg = pegIndex(startAngle);
    state.wheelRoundActive = true;

    function frame(now){
      noteFrame(); // a spin is long enough (4.6s) to tell lite mode a PC is slow
      const t = Math.min(1, (now - startTime) / SPIN_DURATION_MS);
      currentWheelAngle = spinProgress(t, startAngle, targetAngle);

      // Every peg that passed the pointer since the last frame clicks
      // and kicks the flapper (forwards, or backwards on the rock back).
      const peg = pegIndex(currentWheelAngle);
      if(peg !== prevPeg){
        sfxTick();
        kickFlapper(Math.sign(peg - prevPeg));
        prevPeg = peg;
      }
      stepFlapper();

      updateWheelParticles();
      renderWheelCanvas();

      if(t >= 1){
        currentWheelAngle = targetAngle;
        state.wheelRoundActive = false;
        landingFlash = 1;
        landOnSegment(index, resolve);
        return;
      }
      state.wheelRoundRAF = requestAnimationFrame(frame);
    }
    state.wheelRoundRAF = requestAnimationFrame(frame);
  });
}

// Landing moment: confetti + shake, then a short settle render loop
// before resolving. Previously the frame loop stopped dead the instant
// the spin finished — confetti spawned right after `spinWheelTo`
// resolved (in the old beginWheelTurn) never got a single animated
// frame, since nothing called renderWheelCanvas again until the NEXT
// spin; only a blind `setTimeout` separated landing from the question
// modal covering the canvas. A shake triggered at the landing moment
// would have suffered the exact same fate. This settle loop is what
// actually makes both visible.
function landOnSegment(index, resolve){
  const canvas = wheelCanvasResizer.getCanvas();
  const points = WHEEL_POINTS[index];
  spawnWheelConfetti(canvas.width / 2, canvas.height * 0.12, 40);
  sfxLand(points);
  triggerShake(wheelShake, Math.min(10, 2 + points / 25));

  const settleStart = performance.now();
  function settleFrame(now){
    stepFlapper();
    updateWheelParticles();
    renderWheelCanvas();
    if(now - settleStart < 550){
      state.wheelRoundRAF = requestAnimationFrame(settleFrame);
    } else {
      resolve();
    }
  }
  state.wheelRoundRAF = requestAnimationFrame(settleFrame);
}

// Rolls the twist on a bonus slice: the banner flicks through the
// twists, slowing down, and settles on one. STEAL needs another team
// with points to steal from, so it's left out until one has some.
function rollTwist(){
  const others = state.wheelTeams.filter((_, i) => i !== state.wheelCurrentTeam);
  const canSteal = others.some(t => t.total > 0);
  const pool = TWISTS.filter(t => t.id !== 'steal' || canSteal);
  const result = pool[Math.floor(Math.random() * pool.length)];
  return new Promise(resolve => {
    const start = performance.now();
    const ROLL_MS = 1500, HOLD_MS = 900;
    let shown = Math.floor(Math.random() * pool.length);
    let nextFlipAt = start;
    function frame(now){
      const el = now - start;
      if(el < ROLL_MS){
        if(now >= nextFlipAt){
          shown = (shown + 1) % pool.length;
          sfxTwistRoll();
          // Flicks slow down as the roll runs out.
          nextFlipAt = now + 60 + 220 * Math.pow(el / ROLL_MS, 2);
        }
        twistBanner = { twist: pool[shown], settled: false, at: now };
      } else if(!twistBanner || !twistBanner.settled){
        twistBanner = { twist: result, settled: true, at: now };
        sfxTwistLand();
        const canvas = wheelCanvasResizer.getCanvas();
        spawnWheelConfetti(canvas.width / 2, canvas.height / 2, 30);
        triggerShake(wheelShake, 5);
      }
      stepFlapper();
      updateWheelParticles();
      renderWheelCanvas();
      if(el < ROLL_MS + HOLD_MS){
        state.wheelRoundRAF = requestAnimationFrame(frame);
      } else {
        state.wheelRoundRAF = null;
        resolve(result);
      }
    }
    state.wheelRoundRAF = requestAnimationFrame(frame);
  });
}

export function cancelWheelRound(){
  if(state.wheelRoundRAF) cancelAnimationFrame(state.wheelRoundRAF);
  state.wheelRoundRAF = null;
  state.wheelRoundActive = false;
  state.wheelParticles = [];
  twistBanner = null; flap = 0; flapVel = 0;
  const beginBtn = document.getElementById('wheelBeginTurnBtn');
  if(beginBtn) beginBtn.disabled = false;
}

/* =========================================================
   TURN FLOW
========================================================= */
document.getElementById('wheelBeginTurnBtn').addEventListener('click', beginWheelTurn);
async function beginWheelTurn(){
  document.getElementById('wheelBeginTurnBtn').disabled = true;
  document.getElementById('wheelPlayArea').classList.remove('idle');

  // 1. The question.
  const q = state.wheelQuestionOrder[state.wheelTurnsPlayed];
  const correct = await askTeamQuestion(q, WHEEL_QUESTIONS, state.wheelTurnsPlayed);
  if(!correct){ finishWheelTurn(null, 0); return; }

  // 2. Right answer: spin for a slice nobody has won yet.
  // A long game (more turns than slices) starts a fresh wheel once
  // every slice has been won.
  if(state.wheelUsedSegments.every(Boolean)) state.wheelUsedSegments.fill(false);
  let free = WHEEL_POINTS.map((_, i) => i).filter(i => !state.wheelUsedSegments[i]);
  const plain = free.filter(i => !bonusSlices.has(i));
  if(state.wheelTurnsPlayed === 0 && plain.length) free = plain;
  const slice = free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * SEG_COUNT);
  startGameMusic('wheel');
  // Confetti/sfx/shake + a beat to see where it landed all happen inside
  // spinWheelTo's own landOnSegment() settle loop.
  await spinWheelTo(slice);
  const twist = bonusSlices.has(slice) ? await rollTwist() : null;
  twistBanner = null;
  renderWheelCanvas();
  finishWheelTurn(slice, WHEEL_POINTS[slice], twist);
}

// `slice` is null when the answer was wrong (no spin).
function finishWheelTurn(slice, points, twist = null){
  if(slice !== null) state.wheelUsedSegments[slice] = true;
  const team = state.wheelTeams[state.wheelCurrentTeam];
  let label = slice === null ? 'No spin' : `+${points}`;
  if(points > 0 && twist && twist.id === 'steal'){
    // From the team in the lead (not counting this one), up to what it has.
    const victim = state.wheelTeams
      .filter(t => t !== team)
      .reduce((best, t) => (!best || t.total > best.total ? t : best), null);
    const taken = victim ? Math.min(points, victim.total) : 0;
    if(victim) victim.total -= taken;
    points += taken;
    label = taken > 0 ? `+${points} (stole ${taken})` : `+${points}`;
  } else if(points > 0 && twist){
    const mult = twist.id === 'triple' ? 3 : 2;
    points *= mult;
    label = `+${points} (\u00d7${mult})`;
  }
  team.total += points;
  state.wheelTurnsPlayed++;
  document.getElementById('wheelLastSpinDisplay').textContent = label;
  renderWheelScoreboard();
  document.getElementById('wheelPlayArea').classList.add('idle');

  showWheelResult().then(() => {
    if(state.wheelTurnsPlayed >= gameTurns('wheel')){
      endWheelGame();
    } else {
      state.wheelCurrentTeam = (state.wheelCurrentTeam + 1) % state.wheelTeams.length;
      renderWheelScoreboard();
      renderWheelTurnBanner();
      document.getElementById('wheelQDisplay').textContent = `${state.wheelTurnsPlayed + 1}/${gameTurns('wheel')}`;
      document.getElementById('wheelBeginTurnBtn').disabled = false;
    }
  });
}

function showWheelResult(){
  return showTurnResultModal('wheelNextTeamBtn', { teams: state.wheelTeams, currentTeamIndex: state.wheelCurrentTeam });
}

function endWheelGame(){
  const winnerText = finishTeamGame({ prefix: 'wheel', teams: state.wheelTeams });
  document.getElementById('wheelTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* =========================================================
   RENDERING
========================================================= */
// The arena backdrop never changes between resizes, so it's rasterized
// once and blitted — same treatment as Fruit Ninja's (see
// js/canvasGlow.js). The blit is opaque and full-canvas, so it also
// replaces the frame's clearRect.
const renderWheelBackground = createBackdrop((ctx, w, h) => {
  const bg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.12, w / 2, h / 2, Math.max(w, h) * 0.75);
  bg.addColorStop(0, '#2E2350');
  bg.addColorStop(1, '#12102A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
});

/* ---- The wheel face, pre-rendered ----
   The face is identical on every frame of a spin; only its ANGLE
   changes. Drawing ten filled arcs and ten pieces of rotated text every
   frame — at full resolution — would be the most expensive thing in the
   app. Rendering it once into an offscreen canvas and then rotating a
   single drawImage costs a fraction of that, and it's what makes full
   resolution affordable here at all.

   Cached by radius AND by the point values, so it rebuilds on a resize
   or a lesson switch but never mid-spin. */
let wheelFace = null;
let wheelFaceKey = '';

function getWheelFace(radius){
  const pad = Math.ceil(radius * 0.06) + 4;          // room for the rim stroke
  const size = Math.ceil(radius * 2) + pad * 2;
  const key = `${size}|${[...bonusSlices].join(',')}`;
  if(wheelFace && wheelFaceKey === key) return wheelFace;

  const face = wheelFace && wheelFace.width === size ? wheelFace : document.createElement('canvas');
  face.width = face.height = size;
  const fx = face.getContext('2d');
  fx.clearRect(0, 0, size, size);
  fx.translate(size / 2, size / 2);

  for(let i = 0; i < SEG_COUNT; i++){
    const center = -Math.PI / 2 + i * SEG_ANGLE;
    const startA = center - SEG_ANGLE / 2, endA = center + SEG_ANGLE / 2;
    fx.beginPath();
    fx.moveTo(0, 0);
    fx.arc(0, 0, radius, startA, endA);
    fx.closePath();
    fx.fillStyle = WHEEL_COLORS[i];
    fx.fill();
    fx.strokeStyle = 'rgba(255,255,255,0.8)';
    fx.lineWidth = Math.max(2, radius * 0.012);
    fx.stroke();

    // Bigger numbers than before, with a dark outline. The point value
    // is the only thing a class actually reads off this wheel, and at
    // the old size against six different segment colours it was the
    // weakest element on screen.
    fx.save();
    fx.rotate(center);
    fx.translate(radius * 0.63, 0);
    fx.rotate(Math.PI / 2);
    fx.font = `800 ${Math.max(15, radius * 0.21)}px ${'Bricolage Grotesque, sans-serif'}`;
    fx.textAlign = 'center';
    fx.textBaseline = 'middle';
    fx.lineJoin = 'round';
    fx.lineWidth = Math.max(3, radius * 0.035);
    fx.strokeStyle = 'rgba(0,0,0,0.45)';
    fx.strokeText(String(WHEEL_POINTS[i]), 0, 0);
    fx.fillStyle = '#ffffff';
    fx.fillText(String(WHEEL_POINTS[i]), 0, 0);
    // A bonus slice carries a gold star nearer the hub.
    if(bonusSlices.has(i)){
      fx.translate(0, radius * 0.27);
      drawStar(fx, radius * 0.085, '#FFD23F', 'rgba(0,0,0,0.45)', Math.max(2, radius * 0.014));
    }
    fx.restore();
  }

  // Pegs on every slice boundary, just inside the rim.
  fx.fillStyle = '#FFF4D6';
  fx.strokeStyle = 'rgba(0,0,0,0.3)';
  fx.lineWidth = Math.max(1, radius * 0.008);
  for(let i = 0; i < SEG_COUNT; i++){
    const a = -Math.PI / 2 + (i - 0.5) * SEG_ANGLE;
    fx.beginPath();
    fx.arc(Math.cos(a) * radius * 0.94, Math.sin(a) * radius * 0.94, Math.max(3, radius * 0.028), 0, Math.PI * 2);
    fx.fill(); fx.stroke();
  }

  // Rim, drawn into the face so it rotates with the wheel's own seams.
  fx.strokeStyle = 'rgba(255,255,255,0.9)';
  fx.lineWidth = Math.max(3, radius * 0.035);
  fx.beginPath(); fx.arc(0, 0, radius, 0, Math.PI * 2); fx.stroke();

  // Hub
  fx.beginPath(); fx.arc(0, 0, radius * 0.14, 0, Math.PI * 2);
  fx.fillStyle = '#ffffff'; fx.fill();
  fx.strokeStyle = 'rgba(0,0,0,0.18)';
  fx.lineWidth = Math.max(2, radius * 0.015); fx.stroke();

  wheelFace = face;
  wheelFaceKey = key;
  return face;
}

function drawStar(ctx, r, fill, stroke, lineWidth){
  ctx.beginPath();
  for(let k = 0; k < 10; k++){
    const rr = k % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + k * Math.PI / 5;
    if(k) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = lineWidth; ctx.strokeStyle = stroke; ctx.stroke();
  ctx.fillStyle = fill; ctx.fill();
}

// The twist banner across the middle of the wheel.
function drawTwistBanner(ctx, cx, cy, radius, now){
  const { twist, settled, at } = twistBanner;
  const pop = settled ? 1 + 0.25 * Math.max(0, 1 - (now - at) / 250) : 1;
  const w = radius * 1.9, h = radius * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  ctx.fillStyle = '#16132F';
  ctx.strokeStyle = twist.color;
  ctx.lineWidth = Math.max(3, radius * 0.025);
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFF4D6';
  ctx.font = `800 ${radius * 0.075}px Bricolage Grotesque, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('BONUS!', 0, -h * 0.26);
  ctx.fillStyle = twist.color;
  ctx.font = `800 ${radius * 0.15}px Bricolage Grotesque, sans-serif`;
  ctx.fillText(twist.label, 0, h * 0.14);
  ctx.restore();
}

function renderWheelCanvas(){
  const canvas = wheelCanvasResizer.getCanvas();
  if(!canvas || canvas.width === 0) return;
  const ctx = canvas.getContext('2d');

  // Outer save/restore + applyShake wraps the ENTIRE draw (background,
  // wheel, rim, pointer, confetti) so a landing shake offsets everything
  // together — same pattern every other canvas game's own applyShake
  // call already uses.
  ctx.save();
  applyShake(ctx, wheelShake);

  const cx = canvas.width / 2, cy = canvas.height / 2;
  const radius = Math.min(canvas.width, canvas.height) * 0.42;

  renderWheelBackground(ctx, canvas);

  if(landingFlash > 0) landingFlash = Math.max(0, landingFlash - 0.025);

  // Idle shimmer + landing flash — a soft glow behind the wheel. Was
  // shadowBlur on a filled circle, which re-blurred a disc the size of
  // the whole wheel every frame; it's a cached sprite blit now.
  const shimmer = 0.5 + 0.5 * Math.sin(performance.now() / 600);
  drawGlow(ctx, cx, cy, radius * (1.3 + landingFlash * 0.35), '#FFD23F',
    0.3 + shimmer * 0.14 + landingFlash * 0.55, 1.5);

  // One rotated blit instead of twenty draw calls.
  const face = getWheelFace(radius);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(currentWheelAngle);
  ctx.drawImage(face, -face.width / 2, -face.height / 2);
  ctx.restore();

  // Pointer — fixed at the top, outside the wheel's own rotation. Drawn
  // larger and with a light outline so it reads clearly against
  // whichever of the ten segment colours happens to be underneath it.
  // It hangs from a pivot at its top and flaps as pegs hit it.
  ctx.save();
  const pw = radius * 0.095, ptop = cy - radius - radius * 0.1;
  ctx.translate(cx, ptop);
  ctx.rotate(flap);
  ctx.translate(-cx, -ptop);
  ctx.beginPath();
  ctx.moveTo(cx - pw, ptop);
  ctx.lineTo(cx + pw, ptop);
  ctx.lineTo(cx, cy - radius + radius * 0.1);
  ctx.closePath();
  ctx.fillStyle = '#2A2238';
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, radius * 0.022);
  ctx.strokeStyle = '#FFF4D6';
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, ptop, pw * 0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#FFF4D6'; ctx.fill();
  ctx.restore();

  if(twistBanner) drawTwistBanner(ctx, cx, cy, radius, performance.now());

  // Confetti. No per-particle shadow: a landing can put dozens on
  // screen in the one frame that can least afford them.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for(const p of state.wheelParticles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.1, p.size), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  ctx.restore(); // closes the outer save()/applyShake() from the top of this function
}

// For the automated tests only: make these slices the bonus ones.
export function debugSetWheelBonus(indices){ bonusSlices = new Set(indices); wheelFaceKey = ''; renderWheelCanvas(); }

/* =========================================================
   TEAM MANAGEMENT
========================================================= */
wireTeamManagementButtons({
  prefix: 'wheel',
  endGame: endWheelGame,
  getTeams: () => state.wheelTeams,
  renderScoreboard: renderWheelScoreboard,
  cancelRound: cancelWheelRound
});

document.getElementById('wheelBackBtn').addEventListener('click', () => goToStage(16));
document.getElementById('wheelNextBtn').addEventListener('click', () => goToStage(18));
