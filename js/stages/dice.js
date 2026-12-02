import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { escapeHtml } from '../utils.js';
import { ensureAudio, audioOut } from '../audio.js';
import { DICE_QUESTIONS } from '../content/dice.js';

/* =========================================================
   STAGE 9 — SPEAKING DICE (added 2026-11-23, reworked the same day:
   "same concept, different UI and dice styling, interesting physics")
   Six questions, one for each face. The teacher clicks the dice tray;
   a chunky colour-per-face dice hops, spins and lands on a number.
   That question opens in the big card on the right with
   two helpful phrases and a small word bank; the class asks and answers
   it, then rolls again.

   Rolling the SAME number as the roll before crosses that question out.

   THE ROLL (simplified 2026-12-02: "the dice is often laggy and doesn't
   play the animation; make it much more simple"). It used to be a full
   physics simulation played back frame by frame from JavaScript, which
   on a busy classroom PC dropped frames or stalled. Now a roll is ONE
   short Web Animations API animation of the dice (hop, spin, land with
   a squash) and its shadow, which the browser runs itself (it keeps
   going even when the page is busy), plus six face changes on timers.
   The dice sits in the middle of the tray. About 0.8 s a roll.

   cancelDiceRoll() (called by goToStage via stopStageActivity) stops
   the animation, its sounds and the landing: leaving mid-roll must not
   land over the next stage.
========================================================= */
const ROLL_MS = 800;
const PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };

let rolling = false;
let timers = [];
let anims = [];
let D = 100;               // dice size in px (from the tray size)
let shownFace = 0;
let restFace = 5;

const scene = document.getElementById('diceScene');
const felt = document.getElementById('diceFelt');
const body = document.getElementById('diceBody');
const top = document.getElementById('diceTop');
const pips = document.getElementById('dicePips');
const shadow = document.getElementById('diceShadow');
const burst = document.getElementById('diceBurst');
const rollBtn = document.getElementById('diceRollBtn');

/* ---- Dice sounds ----
   A dice is a short, sharp plastic CLACK, not a tone: a burst of noise
   through a band-pass filter (the click), a quick high ping (the
   plastic) and, on a landing, a low knock (the table). */
let noiseBuffer = null;
function clack(strength = 1, knock = false){
  if(state.muted) return;
  const ctx = ensureAudio();
  const t0 = ctx.currentTime;
  if(!noiseBuffer){
    noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.06), ctx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for(let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.playbackRate.value = 0.8 + Math.random() * 0.5;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass'; band.frequency.value = 2400 + Math.random() * 2200; band.Q.value = 2.5;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.5 * strength, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
  noise.connect(band).connect(g).connect(audioOut());
  noise.start(t0); noise.stop(t0 + 0.07);
  const ping = ctx.createOscillator(), pg = ctx.createGain();
  ping.type = 'triangle'; ping.frequency.value = 1700 + Math.random() * 900;
  pg.gain.setValueAtTime(0.08 * strength, t0);
  pg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.03);
  ping.connect(pg).connect(audioOut());
  ping.start(t0); ping.stop(t0 + 0.04);
  if(knock){
    const low = ctx.createOscillator(), lg = ctx.createGain();
    low.type = 'sine';
    low.frequency.setValueAtTime(170, t0);
    low.frequency.exponentialRampToValueAtTime(80, t0 + 0.08);
    lg.gain.setValueAtTime(0.35 * strength, t0);
    lg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
    low.connect(lg).connect(audioOut());
    low.start(t0); low.stop(t0 + 0.12);
  }
}

function pipsHtml(n){
  return Array.from({ length: 9 }, (_, i) => `<span class="pip${PIPS[n].includes(i + 1) ? ' on' : ''}"></span>`).join('');
}
// The rolling dice's nine pips are built once; a face only switches
// which of them show (CSS, by data-pips), so a tumble costs a style
// change, not new elements.
pips.innerHTML = '<span class="pip"></span>'.repeat(9);
function setFace(n){
  if(n === shownFace) return;
  shownFace = n;
  pips.dataset.pips = n;
  top.dataset.face = n;
}

/* ---- Layout: the dice's size comes from the tray's; it sits in the middle ---- */
function traySize(){ return { w: felt.clientWidth, h: felt.clientHeight }; }
function layout(){
  const { w, h } = traySize();
  if(!w || !h) return false;
  D = Math.round(Math.min(w, h) * 0.34);
  for(const el of [body, shadow]){
    el.style.width = `${D}px`; el.style.height = `${D}px`;
    el.style.left = `${(w - D) / 2}px`; el.style.top = `${(h - D) / 2}px`;
  }
  shadow.style.top = `${(h - D) / 2 + D * 0.12}px`;
  body.style.fontSize = `${D}px`;    // the dice's edges and pips are sized in em
  setFace(restFace);
  return true;
}

/* ---- Rolling ---- */
function stopPlayback(){
  timers.forEach(clearTimeout);
  timers = [];
}
function setRolling(on){
  rolling = on;
  scene.classList.toggle('rolling', on);
  rollBtn.disabled = on;
}

export function cancelDiceRoll(){
  stopPlayback();
  anims.forEach(a => a.cancel());
  anims = [];
  if(rolling) setRolling(false);
}

function roll(){
  if(rolling) return;
  if(!layout()) return;
  const n = 1 + Math.floor(Math.random() * 6);
  anims.forEach(a => a.cancel());
  anims = [];
  setRolling(true);
  setMessage('Rolling...');
  // Up, spinning, down with a squash, a little bounce, and still. The
  // spin direction changes roll to roll.
  const turn = (Math.random() < 0.5 ? -1 : 1) * 360;
  const hop = -D * 0.9;
  anims.push(body.animate([
    { transform: 'translateY(0) rotate(0deg) scale(1, 1)' },
    { transform: `translateY(${hop}px) rotate(${turn * 0.45}deg) scale(1.18, 1.18)`, offset: 0.35 },
    { transform: `translateY(0) rotate(${turn * 0.85}deg) scale(1.15, 0.8)`, offset: 0.6 },
    { transform: `translateY(${hop * 0.25}px) rotate(${turn * 0.95}deg) scale(0.96, 1.05)`, offset: 0.78 },
    { transform: `translateY(0) rotate(${turn}deg) scale(1, 1)` }
  ], { duration: ROLL_MS, easing: 'ease-in-out' }));
  anims.push(shadow.animate([
    { transform: 'scale(1)', opacity: 1 },
    { transform: 'scale(0.6)', opacity: 0.35, offset: 0.35 },
    { transform: 'scale(1.1)', opacity: 1, offset: 0.6 },
    { transform: 'scale(0.9)', opacity: 0.8, offset: 0.78 },
    { transform: 'scale(1)', opacity: 1 }
  ], { duration: ROLL_MS, easing: 'ease-in-out' }));
  // The faces flick past, ending on the number rolled.
  let prev = shownFace;
  const steps = [60, 150, 250, 360, 470, 560];
  steps.forEach((ms, i) => timers.push(setTimeout(() => {
    let f = i === steps.length - 1 ? n : 1 + Math.floor(Math.random() * 6);
    if(i < steps.length - 1 && f === prev) f = (f % 6) + 1;
    prev = f;
    setFace(f);
  }, ms)));
  clack(0.45);
  timers.push(setTimeout(() => clack(0.9, true), ROLL_MS * 0.6));
  timers.push(setTimeout(() => clack(0.35), ROLL_MS * 0.88));
  timers.push(setTimeout(() => land(n), ROLL_MS + 20));
}

/* ---- Landing: a pop, a ring and confetti in the face's colour ---- */
burst.innerHTML = '<span class="dice-ring"></span>' + '<i></i>'.repeat(14);
function celebrate(crossed){
  const { w, h } = traySize();
  burst.style.transform = `translate3d(${w / 2}px, ${h / 2}px, 0)`;
  burst.dataset.face = shownFace;
  burst.classList.toggle('crossed', crossed);
  anims.push(top.animate([
    { transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: 0.35 }, { transform: 'scale(0.94)', offset: 0.7 }, { transform: 'scale(1)' }
  ], { duration: 420, easing: 'ease-out' }));
  const ring = burst.querySelector('.dice-ring');
  ring.style.width = ring.style.height = `${D * 1.3}px`;
  anims.push(ring.animate([
    { transform: 'translate(-50%,-50%) scale(0.6)', opacity: 0.9 },
    { transform: 'translate(-50%,-50%) scale(2)', opacity: 0 }
  ], { duration: 600, easing: 'cubic-bezier(.2,.7,.3,1)' }));
  if(crossed) return;
  burst.querySelectorAll('i').forEach((el, k) => {
    const ang = (k / 14) * Math.PI * 2 + (k % 2) * 0.3;
    const dist = D * (0.9 + (k % 3) * 0.35);
    anims.push(el.animate([
      { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
      { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px) rotate(${(k % 2 ? 1 : -1) * 220}deg) scale(0.5)`, opacity: 0 }
    ], { duration: 650 + (k % 4) * 60, easing: 'cubic-bezier(.15,.7,.3,1)' }));
  });
}

function land(n){
  stopPlayback();
  setRolling(false);
  setFace(n);
  restFace = n;
  const crossed = state.diceLast === n;
  if(crossed){
    state.diceDone.add(n);
    setMessage(`${n} again! Question ${n} is crossed out.`);
  } else {
    setMessage(state.diceDone.has(n) ? `You rolled ${n}. That one is crossed out. Roll again!` : `You rolled ${n}!`);
  }
  state.diceLast = n;
  state.diceActive = n;
  celebrate(crossed);
  renderDice(crossed ? n : 0);
}

/* ---- The question card and the six tiles ---- */
function setMessage(text){ document.getElementById('diceMessage').textContent = text; }
// "___" in a phrase becomes a drawn gap.
const withGaps = (t) => escapeHtml(t).replace(/_{2,}/g, '<span class="ds-gap"></span>');

function spotHtml(){
  const n = state.diceActive;
  if(!n) return `<div class="ds-card ds-empty">
      <p class="ds-empty-title">Roll the dice!</p>
      <p>The number picks a question. Ask it, answer it, then roll again.</p>
      <p>Roll the same number twice in a row and that question is crossed out.</p>
    </div>`;
  const x = DICE_QUESTIONS[n - 1];
  const done = state.diceDone.has(n);
  return `<div class="ds-card${done ? ' done' : ''}" data-face="${n}">
      <div class="ds-head">
        <span class="ds-num" data-face="${n}">${pipsHtml(n)}</span>
        <p class="ds-question">${escapeHtml(x.question)}</p>
      </div>
      <div class="ds-help">
        <div><p class="ds-label">Helpful phrases</p>
          <ul class="dq-phrases">${x.phrases.map(p => `<li>${withGaps(p)}</li>`).join('')}</ul></div>
        <div><p class="ds-label">Word bank</p>
          <div class="dq-words">${x.words.map(w => `<span>${escapeHtml(w)}</span>`).join('')}</div></div>
      </div>
    </div>`;
}

export function renderDice(justCrossed = 0){
  document.getElementById('diceSpot').innerHTML = spotHtml();
  document.getElementById('diceList').innerHTML = DICE_QUESTIONS.map((x, i) => {
    const n = i + 1;
    const cls = ['dq'];
    if(state.diceActive === n) cls.push('active');
    if(state.diceDone.has(n)) cls.push('done');
    if(justCrossed === n) cls.push('just-done');
    return `<li class="${cls.join(' ')}" data-n="${n}" data-face="${n}" tabindex="0" role="button" aria-label="Question ${n}">
      <span class="dq-face" data-face="${n}">${pipsHtml(n)}</span>
      <p class="dq-question">${escapeHtml(x.question)}</p>
      <span class="dq-strike" aria-hidden="true"></span>
    </li>`;
  }).join('');
  if(!rolling) requestAnimationFrame(layout);   // the tray may have just become visible
}

// A tile can be opened by hand too (it doesn't count as a roll).
function openTile(e){
  const li = e.target.closest('.dq');
  if(!li || rolling) return;
  state.diceActive = Number(li.dataset.n);
  setMessage(`Question ${li.dataset.n}`);
  renderDice();
}
const list = document.getElementById('diceList');
list.addEventListener('click', openTile);
list.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openTile(e); } });

scene.addEventListener('click', roll);
scene.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); roll(); } });
rollBtn.addEventListener('click', roll);
document.getElementById('diceResetBtn').addEventListener('click', () => {
  if(rolling) cancelDiceRoll();
  state.diceDone = new Set(); state.diceLast = null; state.diceActive = null;
  setMessage('Click the tray to roll!');
  renderDice();
});
window.addEventListener('resize', () => { if(!rolling && felt.clientWidth) layout(); });

document.getElementById('diceBackBtn').addEventListener('click', () => goToStage(8));
document.getElementById('diceNextBtn').addEventListener('click', () => goToStage(10));

// For the automated tests only: what the dice is showing.
export function debugDice(){ return { rolling, last: state.diceLast, active: state.diceActive, done: [...state.diceDone], face: shownFace }; }
