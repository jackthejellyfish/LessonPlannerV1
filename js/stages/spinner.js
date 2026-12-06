import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { beep, sfxCorrect, sfxIncorrect, sfxRisingChime } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard, teamColorVars } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { startGameMusic, stopGameMusic } from '../music.js';
import { galleryPicture } from '../galleryArt.js';
import { printActivity } from './activityPrint.js';
import { SPIN } from '../content/spinner.js';
import { escapeHtml } from '../utils.js';
import { isLowQuality } from '../quality.js';
import { getLesson } from '../lessons.js';

/* =========================================================
   STAGE 12 — PICTURE SPINNER (added 2026-12-06)
   "Spinner game section, with a printout ... I make these, but having a
   section dedicated to it in each lesson would be great. An interactive
   version on the board and also a printable option with teams on, so
   the teacher can give handouts if needed. Fun visuals, and maybe an
   interesting point system for the board version."

   The paper game, on the board: a circle of eight slices, six with a
   picture and a word (js/content/spinner.js, per lesson) and two "?"
   slices, with a paperclip spun round a pencil in the middle.

   A turn:
   - The team spins: the SPIN button, or flick the paperclip with a
     finger on a touch board (drag it round and let go).
   - It lands on a picture: the card shows the picture big, the word,
     the task and the lesson's language box. The team says a sentence;
     the teacher marks it (Great sentence / Not quite). The slice's
     points (1 to 5, the small numbers by the middle, as on paper).
   - One picture slice each turn is GOLD: double points.
   - "?" is a mystery card: BONUS, STEAL, SPIN AGAIN, JACKPOT or PARTY.
   - Three great sentences in a row: ON FIRE, +2.
   A game is the usual rounds x teams turns.

   Printing (the footer's Print button, or the third card on the
   intro): an A4 sheet like the teacher's own: the title, the language
   box, a pencil-and-paperclip picture, the spinner, and a points box
   per team (the names from the team screen) with room for tally marks.

   Speed: the wheel is one SVG drawn once per turn; only the paperclip
   (its own small layer) turns, by a CSS transform, while it spins.
========================================================= */

// The eight slices, clockwise from the top. 3 and 7 are the "?"s
// (bottom right and top left, as on the paper version).
const SLICES = 8;
const SLICE_DEG = 360 / SLICES;
const POINTS = [1, 3, 5, 2, 3, 1, 4, 2];
const MYSTERY_SLICES = [3, 7];
const PICTURE_SLICES = [0, 1, 2, 4, 5, 6];
const STREAK_AT = 3;
const STREAK_BONUS = 2;
// Pastels, none of them yellow, so the gold slice stands out.
const WEDGE_COLORS = ['#FFD6E0', '#D4F5D2', '#D6E8FF', null, '#FFE0C7', '#E6DBFF', '#CFF3EE', null];

const MYSTERY = [
  { id: 'bonus', title: 'BONUS!', text: 'Free points! No question this time.', weight: 3 },
  { id: 'steal', title: 'STEAL!', text: 'Take 2 points from the team in the lead.', weight: 2 },
  { id: 'again', title: 'SPIN AGAIN!', text: 'Lucky you! Have another spin.', weight: 2 },
  { id: 'jackpot', title: 'JACKPOT!', text: 'Pick ANY picture on the spinner and make a sentence about it.', weight: 2 },
  { id: 'party', title: 'PARTY TIME!', text: 'Everybody gets a point!', weight: 1 }
];
const BONUS_POINTS = 3, STEAL_POINTS = 2, JACKPOT_POINTS = 5;

const el = (id) => document.getElementById(id);
const sliceOf = (deg) => Math.floor((((deg % 360) + 360) % 360) / SLICE_DEG);
// "A giraffe is *taller* than a dog." -> the key words in bold.
const frameHtml = (line) => escapeHtml(line).replace(/\*([^*]+)\*/g, '<b>$1</b>');

/* =========================================================
   THE WHEEL (an SVG, 1000 x 1000, the middle at 500, 500)
========================================================= */
const C = 500, R_WEDGE = 446, R_RIM = 482;
const polar = (deg, r) => [C + r * Math.sin(deg * Math.PI / 180), C - r * Math.cos(deg * Math.PI / 180)];
const f1 = (n) => Math.round(n * 10) / 10;
function wedgePath(k, r = R_WEDGE){
  const [x0, y0] = polar(k * SLICE_DEG, r), [x1, y1] = polar((k + 1) * SLICE_DEG, r);
  return `M${C} ${C} L${f1(x0)} ${f1(y0)} A${r} ${r} 0 0 1 ${f1(x1)} ${f1(y1)} Z`;
}
// A picture and its word sit upright in a 164 x 164 box, 308 out along
// the middle of the slice: the largest upright box that clears both
// edges of a 45-degree slice at that distance.
const BOX = 164, PIC_H = 123, BOX_D = 308;
function sliceContent(k, slice, { print }){
  const mid = k * SLICE_DEG + SLICE_DEG / 2;
  const [cx, cy] = polar(mid, BOX_D);
  const x = cx - BOX / 2, y = cy - BOX / 2;
  const pic = galleryPicture(slice.scene, slice.word)
    .replace('<svg class="gw-svg" viewBox="0 0 400 300"', `<svg x="${f1(x)}" y="${f1(y)}" width="${BOX}" height="${PIC_H}" viewBox="0 0 400 300"`);
  const size = Math.min(34, Math.floor(BOX / (slice.word.length * 0.56)));
  const shadow = print ? '' : `<rect x="${f1(x + 5)}" y="${f1(y + 6)}" width="${BOX}" height="${PIC_H}" rx="6" fill="rgba(40,20,80,0.22)"/>`;
  return `${shadow}${pic}<text x="${f1(cx)}" y="${f1(y + PIC_H + size + 6)}" text-anchor="middle" font-size="${size}" class="spin-word">${escapeHtml(slice.word)}</text>`;
}
function mysteryContent(k, { print }){
  const mid = k * SLICE_DEG + SLICE_DEG / 2;
  const [cx, cy] = polar(mid, 300);
  const sparkles = print ? '' : [[-70, -60], [74, -40], [-56, 70], [66, 76]].map(([dx, dy], i) =>
    `<path class="spin-sparkle" style="--d:${i * 0.4}s" d="M${f1(cx + dx)} ${f1(cy + dy - 14)} l5 9 9 5 -9 5 -5 9 -5 -9 -9 -5 9 -5 z"/>`).join('');
  return `${sparkles}<text x="${f1(cx)}" y="${f1(cy + 58)}" text-anchor="middle" class="spin-q">?</text>`;
}
function pointsBadge(k, golden, { print }){
  const mid = k * SLICE_DEG + SLICE_DEG / 2;
  const [x, y] = polar(mid, 168);
  const mystery = MYSTERY_SLICES.includes(k);
  const gold = !print && golden === k;
  const value = mystery ? '?' : String(POINTS[k] * (gold ? 2 : 1));
  // The gold slice's badge sits on a star burst (its points doubled).
  const star = gold ? `<polygon class="spin-pts-star" points="${Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? 36 : 56, a = i * Math.PI / 8;
    return `${f1(x + r * Math.sin(a))},${f1(y - r * Math.cos(a))}`;
  }).join(' ')}"/>` : '';
  return `<g class="spin-pts${gold ? ' gold' : ''}${mystery ? ' mystery' : ''}">
    ${star}<circle cx="${f1(x)}" cy="${f1(y)}" r="34"/>
    <text x="${f1(x)}" y="${f1(y + 13)}" text-anchor="middle">${value}</text>
  </g>`;
}

export function wheelSvg({ print = false, golden = -1 } = {}){
  const slices = SPIN.slices;
  let pi = 0;
  const parts = [];
  for(let k = 0; k < SLICES; k++){
    const mystery = MYSTERY_SLICES.includes(k);
    const fill = print ? '#fff' : mystery ? 'url(#spinMystery)' : (golden === k ? 'url(#spinGold)' : WEDGE_COLORS[k]);
    parts.push(`<path class="spin-wedge${mystery ? ' mystery' : ''}" d="${wedgePath(k)}" fill="${fill}"/>`);
  }
  for(let k = 0; k < SLICES; k++){
    if(MYSTERY_SLICES.includes(k)) parts.push(mysteryContent(k, { print }));
    else parts.push(sliceContent(k, slices[pi++], { print }));
    parts.push(pointsBadge(k, golden, { print }));
  }
  const lines = Array.from({ length: SLICES }, (_, k) => {
    const [x, y] = polar(k * SLICE_DEG, R_WEDGE);
    return `M${C} ${C} L${f1(x)} ${f1(y)}`;
  }).join(' ');
  // Bulbs round the rim (the board only).
  const bulbs = print ? '' : Array.from({ length: 32 }, (_, i) => {
    const [x, y] = polar(i * 360 / 32 + 360 / 64, (R_WEDGE + R_RIM) / 2 + 2);
    return `<circle class="spin-bulb" cx="${f1(x)}" cy="${f1(y)}" r="8"/>`;
  }).join('');
  return `<svg class="spin-wheel-svg" viewBox="0 0 1000 1000" role="img" aria-label="The spinner: ${escapeHtml(slices.map(s => s.word).join(', '))}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="spinMystery" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#6A47D8"/><stop offset="1" stop-color="#2C1A72"/></radialGradient>
      <radialGradient id="spinGold" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#FFE58A"/><stop offset="1" stop-color="#FFB020"/></radialGradient>
    </defs>
    <circle class="spin-rim" cx="${C}" cy="${C}" r="${R_RIM}"/>
    ${bulbs}
    ${parts.join('')}
    <path class="spin-lines" d="${lines}"/>
    <circle class="spin-edge" cx="${C}" cy="${C}" r="${R_WEDGE}"/>
    <circle class="spin-hub-ring" cx="${C}" cy="${C}" r="84"/>
  </svg>`;
}

// The lights round the rim, lit: a layer of its own over the wheel, so
// they flash by fading the layer (no repaint of the pictures).
function bulbLayer(){
  const bulbs = Array.from({ length: 32 }, (_, i) => {
    const [x, y] = polar(i * 360 / 32 + 360 / 64, (R_WEDGE + R_RIM) / 2 + 2);
    return `<circle class="${i % 2 ? 'lit' : 'lit2'}" cx="${f1(x)}" cy="${f1(y)}" r="9"/>`;
  }).join('');
  return `<svg class="spin-bulbs" viewBox="0 0 1000 1000" aria-hidden="true">${bulbs}</svg>`;
}

// The pencil, seen from above, in the middle; and the paperclip that
// turns round it. The clip points straight up at 0 degrees; its far end
// is the pointer.
const PENCIL = `<g class="spin-pencil"><polygon points="500,452 541.6,476 541.6,524 500,548 458.4,524 458.4,476"/><circle cx="500" cy="500" r="27" fill="#F3D4A0"/><circle cx="500" cy="500" r="11" fill="#3A3A46"/></g>`;
const CLIP_PATH = 'M520 506 L520 262 A20 20 0 0 0 480 262 L480 530 A30 30 0 0 0 540 530 L540 232 A40 40 0 0 0 460 232 L460 470';

/* =========================================================
   SETUP / TEAMS
========================================================= */
let spinRowColors = [];

renderGameIntro('spinSetup', {
  prefix: 'spin',
  title: 'Picture Spinner',
  steps: [
    'Spin the paperclip! Press SPIN, or flick the paperclip round with your finger.',
    'Where does it stop? Look at the picture and make a sentence, like the examples in the box.',
    'A good sentence wins the points in that slice. The gold slice is worth double, and a “?” is a mystery card!'
  ],
  scoring: [
    { swatch: '<span class="spin-legend pic">3</span>', label: 'A good sentence: the slice’s points', points: '+1 to +5' },
    { swatch: '<span class="spin-legend gold">x2</span>', label: 'The GOLD slice', points: 'double', tone: 'bonus' },
    { swatch: '<span class="spin-legend mystery">?</span>', label: 'Mystery: bonus, steal, spin again, jackpot or party', points: '?', tone: 'bonus' },
    { swatch: '<span class="spin-legend fire"></span>', label: 'ON FIRE: 3 good sentences in a row', points: '+2', tone: 'bonus' }
  ],
  tip: 'Paper version: put a pencil through a paperclip in the middle of the printed spinner and flick it.',
  extraMenu: [{ id: 'spinPrintMenuBtn', label: 'Print the spinner', sub: 'A handout for each group' }]
});

export function renderSpinTeamInputs(count){
  renderTeamSetupRows('spinTeamInputs', 'spinAddTeamBtn', count, spinRowColors, renderSpinTeamInputs);
}
renderSpinTeamInputs(2);
wireAddTeamButton('spinTeamInputs', 'spinAddTeamBtn', renderSpinTeamInputs);

el('spinStartBtn').addEventListener('click', () => {
  state.spinTeams = readTeamsFromSetup('spin', spinRowColors).map(t => Object.assign(t, { streak: 0 }));
  state.spinTurnsPlayed = 0;
  state.spinAngle = 0;
  beginRounds('spin', state.spinTeams.length);
  showGameScreen('spin');
  newTurn();
});

const currentTeam = () => state.spinTeams[state.spinTurnsPlayed % state.spinTeams.length];
const currentIdx = () => state.spinTurnsPlayed % state.spinTeams.length;

function renderSpinScoreboard(){
  renderTeamScoreboard('spinTeamList', state.spinTeams, state.spinPhase === 'over' ? -1 : currentIdx());
}

/* =========================================================
   A TURN
========================================================= */
function newTurn(){
  cancelAnimationFrame(state.spinRAF);
  state.spinPhase = 'ready';
  state.spinLanded = -1;
  state.spinGolden = PICTURE_SLICES[Math.floor(Math.random() * PICTURE_SLICES.length)];
  const team = currentTeam();
  renderTurnBanner('spin', team, state.spinTurnsPlayed + 1);
  renderSpinScoreboard();
  el('spinWheel').innerHTML = wheelSvg({ golden: state.spinGolden }) + bulbLayer();
  el('spinGlow').innerHTML = '';
  el('spinPlayArea').style.cssText = teamColorVars(team.color);
  el('spinPlayArea').classList.remove('idle');
  setClip(state.spinAngle);
  const fire = (team.streak || 0) >= STREAK_AT - 1;
  showPanel(`
    <div class="spin-ready">
      <p class="spin-eyebrow">Round and round it goes…</p>
      <h3 class="spin-team-name">${escapeHtml(team.name)}</h3>
      <p class="spin-ready-line">Spin the paperclip!</p>
      <p class="spin-ready-hint">Press SPIN, or flick the paperclip round with your finger.</p>
      ${frameBox()}
      <div class="spin-gold-note"><span class="spin-legend gold">x2</span>This turn the <b>gold</b> slice is worth <b>double</b>!</div>
      ${fire ? '<div class="spin-fire-note"><span class="spin-legend fire"></span>One more good sentence for ON FIRE!</div>' : ''}
    </div>`);
  const btn = el('spinBeginTurnBtn');
  btn.classList.remove('hidden');
  btn.disabled = false;
  el('spinNextBtn').classList.add('hidden');
}

function showPanel(html, kind = ''){
  const p = el('spinPanel');
  p.className = `spin-panel ${kind}`;
  p.innerHTML = html;
}

/* ---- The paperclip ---- */
function setClip(deg){
  el('spinClip').style.transform = `rotate(${deg.toFixed(2)}deg)`;
}

// Friction: a steady drag plus one that grows with speed, so a hard
// spin slows quickly at first and the last turn creeps (the suspense).
const DRAG = 70, DRAG_K = 0.5;
function startSpin(omega){
  if(state.spinPhase !== 'ready') return;
  state.spinPhase = 'spinning';
  state.spinOmega = omega;
  el('spinBeginTurnBtn').disabled = true;
  el('spinGlow').innerHTML = '';
  showPanel(`
    <div class="spin-ready spinning">
      <p class="spin-eyebrow">${escapeHtml(currentTeam().name)}</p>
      <p class="spin-ready-line">Where will it stop?</p>
      <div class="spin-dots" aria-hidden="true"><i></i><i></i><i></i></div>
    </div>`);
  startGameMusic('spin');
  beep(330, 0.08, 'triangle', 0.08);
  beep(660, 0.1, 'triangle', 0.06, 0.05);
  let last = performance.now();
  let lastSlice = sliceOf(state.spinAngle);
  function tick(now){
    if(state.spinPhase !== 'spinning') return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const w = state.spinOmega, dir = Math.sign(w);
    const speed = Math.max(0, Math.abs(w) - (DRAG + DRAG_K * Math.abs(w)) * dt);
    state.spinOmega = dir * speed;
    state.spinAngle += state.spinOmega * dt;
    const s = sliceOf(state.spinAngle);
    if(s !== lastSlice){
      lastSlice = s;
      // The click of the clip over each line; slow, it also catches a
      // little (a peg), so the last slice is a real will-it-won't-it.
      beep(1500 - Math.min(700, speed), 0.025, 'square', 0.035);
      if(speed < 160) state.spinOmega = dir * Math.max(0, speed - 14);
    }
    setClip(state.spinAngle);
    if(speed < 6){ settle(); return; }
    state.spinRAF = requestAnimationFrame(tick);
  }
  state.spinRAF = requestAnimationFrame(tick);
}

// Stopped right on a line? It tips into the nearer slice, so the
// landing is never in doubt.
function settle(){
  const a = ((state.spinAngle % 360) + 360) % 360;
  const into = a % SLICE_DEG;
  const margin = 3;
  let target = state.spinAngle;
  if(into < margin) target += margin - into;
  else if(into > SLICE_DEG - margin) target -= into - (SLICE_DEG - margin);
  if(target === state.spinAngle){ landed(); return; }
  const from = state.spinAngle, start = performance.now();
  function step(now){
    if(state.spinPhase !== 'spinning') return;
    const k = Math.min(1, (now - start) / 320);
    state.spinAngle = from + (target - from) * (1 - Math.pow(1 - k, 3));
    setClip(state.spinAngle);
    if(k < 1) state.spinRAF = requestAnimationFrame(step);
    else landed();
  }
  state.spinRAF = requestAnimationFrame(step);
}

function landed(){
  cancelAnimationFrame(state.spinRAF);
  stopGameMusic();
  const k = sliceOf(state.spinAngle);
  state.spinLanded = k;
  el('spinGlow').innerHTML = `<svg viewBox="0 0 1000 1000" aria-hidden="true"><path class="spin-glow-path${state.spinGolden === k ? ' gold' : ''}" d="${wedgePath(k)}"/></svg>`;
  if(MYSTERY_SLICES.includes(k)){ mysteryCard(); return; }
  state.spinPhase = 'challenge';
  sfxRisingChime([523, 659, 784], { stagger: 0.07 });
  const slice = SPIN.slices[PICTURE_SLICES.indexOf(k)];
  const gold = state.spinGolden === k;
  const pts = POINTS[k] * (gold ? 2 : 1);
  state.spinPending = pts;
  showChallenge({ slice, pts, gold });
}

function frameBox(){
  return `<div class="spin-frame">${SPIN.frame.map(l => `<p>${frameHtml(l)}</p>`).join('')}${SPIN.note ? `<p class="spin-frame-note">${escapeHtml(SPIN.note)}</p>` : ''}</div>`;
}

function showChallenge({ slice, pts, gold, jackpot = false }){
  showPanel(`
    <div class="spin-card${gold ? ' gold' : ''}">
      <div class="spin-card-head">
        <span class="spin-card-team">${escapeHtml(currentTeam().name)}</span>
        <span class="spin-card-pts">${gold ? '<b>GOLD</b> ' : ''}${pts} ${pts === 1 ? 'point' : 'points'}</span>
      </div>
      ${jackpot ? '<p class="spin-card-jackpot">JACKPOT! Choose any picture on the spinner.</p>' : `
      <div class="spin-card-pic">${galleryPicture(slice.scene, slice.word)}</div>
      <p class="spin-card-word">${escapeHtml(slice.word)}</p>`}
      <p class="spin-card-task">${escapeHtml(SPIN.task)}</p>
      ${frameBox()}
      ${jackpot ? '' : `<button class="spin-example-btn" id="spinExampleBtn" type="button">Show an example</button>
      <p class="spin-card-say hidden" id="spinSay">${escapeHtml(slice.say)}</p>`}
      <div class="spin-mark">
        <button class="btn spin-good" id="spinGoodBtn" type="button">✓ Great sentence! +${pts}</button>
        <button class="btn spin-miss" id="spinMissBtn" type="button">✗ Not quite</button>
      </div>
    </div>`, 'challenge');
}

function pickMystery(){
  const total = MYSTERY.reduce((s, m) => s + m.weight, 0);
  let r = Math.random() * total;
  for(const m of MYSTERY){ r -= m.weight; if(r < 0) return m; }
  return MYSTERY[0];
}

function mysteryCard(){
  state.spinPhase = 'mystery';
  const m = state.spinForceMystery ? MYSTERY.find(x => x.id === state.spinForceMystery) : pickMystery();
  state.spinMystery = m.id;
  // A drum roll, then the card turns over.
  for(let i = 0; i < 8; i++) beep(140 + i * 8, 0.05, 'triangle', 0.07, i * 0.07);
  showPanel(`
    <div class="spin-mystery-card" id="spinMysteryCard">
      <div class="spin-mystery-back"><span>?</span></div>
      <div class="spin-mystery-front ${m.id}">
        <p class="spin-mystery-title">${m.title}</p>
        <p class="spin-mystery-text">${m.text}</p>
        <p class="spin-mystery-result" id="spinMysteryResult"></p>
      </div>
    </div>`, 'mystery');
  setTimeout(() => {
    if(state.spinPhase !== 'mystery') return;
    el('spinMysteryCard').classList.add('flipped');
    applyMystery(m);
  }, 700);
}

function applyMystery(m){
  const team = currentTeam();
  const result = el('spinMysteryResult');
  if(m.id === 'jackpot'){
    sfxRisingChime([523, 659, 784, 1047, 1319], { stagger: 0.06 });
    state.spinPending = JACKPOT_POINTS;
    state.spinPhase = 'challenge';
    setTimeout(() => {
      if(state.spinPhase === 'challenge') showChallenge({ slice: null, pts: JACKPOT_POINTS, gold: true, jackpot: true });
    }, 1300);
    return;
  }
  if(m.id === 'again'){
    sfxRisingChime([392, 523, 659, 784], { stagger: 0.06 });
    result.textContent = `${team.name}, spin again!`;
    state.spinPhase = 'again';
    showNext(`Spin again ▶`);
    return;
  }
  if(m.id === 'bonus'){
    award(BONUS_POINTS);
    result.textContent = `+${BONUS_POINTS} for ${team.name}!`;
  } else if(m.id === 'party'){
    state.spinTeams.forEach(t => { t.total += 1; });
    result.textContent = 'Every team: +1!';
    burst();
  } else if(m.id === 'steal'){
    const others = state.spinTeams.filter(t => t !== team);
    const best = Math.max(0, ...others.map(t => t.total));
    if(best <= 0){
      award(STEAL_POINTS);
      result.textContent = `Nobody to steal from! +${STEAL_POINTS} instead.`;
    } else {
      const victim = others.find(t => t.total === best);
      const take = Math.min(STEAL_POINTS, victim.total);
      victim.total -= take;
      award(take);
      result.textContent = `${take} ${take === 1 ? 'point' : 'points'} from ${victim.name}!`;
    }
  }
  sfxRisingChime([659, 784, 988], { stagger: 0.07 });
  endTurn();
}

function award(pts){
  currentTeam().total += pts;
  burst();
}

function burst(){
  const n = isLowQuality() ? 8 : 20;
  const box = document.createElement('div');
  box.className = 'spin-confetti';
  const color = currentTeam().color;
  box.innerHTML = Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    const d = 90 + Math.random() * 120;
    const c = k % 3 === 0 ? color : ['#FFD84D', '#FF6FB5', '#7CE0FF', '#7CFF8A'][k % 4];
    return `<i style="--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px;--c:${c};--r:${Math.round(Math.random() * 360)}deg"></i>`;
  }).join('');
  el('spinWheelBox').appendChild(box);
  setTimeout(() => box.remove(), 1300);
}

function showBanner(text, kind){
  const b = el('spinBanner');
  b.textContent = text;
  b.className = `spin-banner show ${kind || ''}`;
  clearTimeout(showBanner.t);
  showBanner.t = setTimeout(() => b.classList.remove('show'), 1400);
}

function mark(good){
  if(state.spinPhase !== 'challenge') return;
  const team = currentTeam();
  const pts = state.spinPending;
  const mark = el('spinPanel').querySelector('.spin-mark');
  if(good){
    team.streak = (team.streak || 0) + 1;
    const fire = team.streak % STREAK_AT === 0;
    award(pts + (fire ? STREAK_BONUS : 0));
    sfxCorrect();
    showBanner(fire ? `ON FIRE! +${pts + STREAK_BONUS}` : `+${pts}!`, fire ? 'fire' : 'good');
    if(mark) mark.innerHTML = `<p class="spin-mark-result good">Great sentence! +${pts}${fire ? ` and ON FIRE +${STREAK_BONUS}` : ''}</p>`;
  } else {
    team.streak = 0;
    sfxIncorrect();
    showBanner('So close!', 'miss');
    if(mark) mark.innerHTML = '<p class="spin-mark-result miss">Not this time. No points.</p>';
  }
  const say = el('spinSay');
  if(say) say.classList.remove('hidden');
  const ex = el('spinExampleBtn');
  if(ex) ex.remove();
  endTurn();
}

function endTurn(){
  state.spinPhase = 'result';
  state.spinTurnsPlayed++;
  renderSpinScoreboard();
  // The scoreboard has moved on to the next team; this team's points
  // stay in its pill (renderTeamScoreboard counts them up).
  const last = state.spinTurnsPlayed >= gameTurns('spin');
  showNext(last ? 'See the winners! ★' : `Next: ${currentTeam().name} ▶`);
}

function showNext(label){
  el('spinBeginTurnBtn').classList.add('hidden');
  const next = el('spinNextBtn');
  next.textContent = label;
  next.classList.remove('hidden');
  setTimeout(() => { if(!next.classList.contains('hidden')) next.focus({ preventScroll: true }); }, 60);
}

/* ---- Buttons ---- */
el('spinBeginTurnBtn').addEventListener('click', () => {
  // A hard, random spin: 10 to 16 radians a second.
  startSpin((600 + Math.random() * 330) * (state.spinForceDir || 1));
});
el('spinNextBtn').addEventListener('click', () => {
  if(state.spinPhase === 'again'){ newTurn(); return; }
  if(state.spinPhase !== 'result') return;
  if(state.spinTurnsPlayed >= gameTurns('spin')){ endSpinGame(); return; }
  newTurn();
});

el('spinPanel').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if(!t) return;
  if(t.id === 'spinGoodBtn') mark(true);
  else if(t.id === 'spinMissBtn') mark(false);
  else if(t.id === 'spinExampleBtn'){
    el('spinSay').classList.remove('hidden');
    t.remove();
  }
});

/* ---- Flick the paperclip (touch board or mouse) ----
   Drag round the middle: the clip follows the finger. Let go fast
   enough and it spins on at the finger's speed (6 to 22 radians a
   second, so a timid flick still goes round and a wild one can't spin
   for ever). A slow let-go just leaves the clip where it is. */
const wheelBox = el('spinWheelBox');
let drag = null;
function pointerDeg(e){
  const r = wheelBox.getBoundingClientRect();
  const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
  return Math.atan2(x, -y) * 180 / Math.PI;
}
wheelBox.addEventListener('pointerdown', (e) => {
  if(state.spinPhase !== 'ready') return;
  drag = { start: pointerDeg(e), angle0: state.spinAngle, samples: [{ t: performance.now(), a: state.spinAngle }] };
  try{ wheelBox.setPointerCapture(e.pointerId); }catch(err){ /* fine */ }
  wheelBox.classList.add('dragging');
});
wheelBox.addEventListener('pointermove', (e) => {
  if(!drag || state.spinPhase !== 'ready') return;
  let d = pointerDeg(e) - drag.start;
  // Unwrap: the shortest way from the last position.
  const prev = drag.samples[drag.samples.length - 1].a - drag.angle0;
  while(d - prev > 180) d -= 360;
  while(d - prev < -180) d += 360;
  state.spinAngle = drag.angle0 + d;
  setClip(state.spinAngle);
  const now = performance.now();
  drag.samples.push({ t: now, a: state.spinAngle });
  while(drag.samples.length > 2 && now - drag.samples[0].t > 100) drag.samples.shift();
});
function endDrag(){
  if(!drag) return;
  const s = drag.samples, a = s[0], b = s[s.length - 1];
  drag = null;
  wheelBox.classList.remove('dragging');
  const dt = (b.t - a.t) / 1000;
  if(dt <= 0) return;
  const w = (b.a - a.a) / dt;
  if(Math.abs(w) < 200) return;
  startSpin(Math.sign(w) * Math.min(1260, Math.max(350, Math.abs(w))));
}
wheelBox.addEventListener('pointerup', endDrag);
wheelBox.addEventListener('pointercancel', () => { drag = null; wheelBox.classList.remove('dragging'); });

/* =========================================================
   PRINTING
========================================================= */
function teamNamesForPrint(){
  const names = state.spinTeams.length
    ? state.spinTeams.map(t => t.name)
    : Array.from(document.querySelectorAll('#spinTeamInputs input')).map(i => i.value.trim());
  // Names still "Team 1", "Team 2" are left as a line to write on.
  return names.map(n => (/^team\s*\d*$/i.test(n) || !n) ? '' : n);
}
const ICON = `<svg class="pa-spin-icon" viewBox="0 0 1000 1000" aria-hidden="true">
  <circle cx="500" cy="500" r="440" fill="#fff" stroke="#222" stroke-width="16"/>
  <path d="${CLIP_PATH}" fill="none" stroke="#555" stroke-width="14" stroke-linecap="round" transform="translate(500 500) rotate(35) scale(1.35) translate(-500 -500)"/>
  <g transform="translate(500 500) scale(1.5) translate(-500 -500)">${PENCIL.replace('class="spin-pencil"', 'fill="#FFC93C" stroke="#222" stroke-width="8"')}</g>
</svg>`;

export function spinnerPrintHtml(){
  const names = teamNamesForPrint();
  const boxes = (names.length ? names : ['', '']).map(n => `
    <div class="pa-spin-team">
      <span class="pa-spin-team-name">Team: ${n ? escapeHtml(n) : '<i></i>'}</span>
      <span class="pa-spin-tally"></span>
      <span class="pa-spin-points"><i></i> Points</span>
    </div>`).join('');
  return `<div class="pa-spinner">
    <h1>The Spinner Game</h1>
    <p class="pa-small">${escapeHtml(getLesson(state.currentLesson).title || '')}</p>
    <div class="pa-spin-top">
      <div class="pa-spin-frame">${SPIN.frame.map(l => `<p>${frameHtml(l)}</p>`).join('')}</div>
      ${SPIN.note ? `<div class="pa-spin-note">${escapeHtml(SPIN.note)}</div>` : ''}
      ${ICON}
    </div>
    <p class="pa-spin-how">Put a pencil through a paperclip in the middle. Flick the paperclip, then make a sentence about the picture. Write your points in your box. “?” = a free choice: any picture!</p>
    <div class="pa-spin-wheel">${wheelSvg({ print: true })}</div>
    <div class="pa-spin-teams" style="--n:${Math.min(3, Math.max(2, names.length))}">${boxes}</div>
  </div>`;
}
function printSpinner(){ printActivity(spinnerPrintHtml(), { tight: true }); }
el('spinPrintBtn').addEventListener('click', printSpinner);
el('spinPrintMenuBtn').addEventListener('click', printSpinner);

/* =========================================================
   END / CANCEL
========================================================= */
export function ensureSpinLayout(){
  // The wheel's box is square, the largest that fits its column.
  const box = el('spinWheelBox');
  if(!box || !box.parentElement) return;
  const col = box.parentElement.getBoundingClientRect();
  const size = Math.max(160, Math.floor(Math.min(col.width, col.height)));
  box.style.width = box.style.height = `${size}px`;
}
new ResizeObserver(() => ensureSpinLayout()).observe(el('spinWheelCol'));

// Leaving the stage mid-spin: the spin is dropped, the team spins again
// on return. A card on show stays as it is.
export function cancelSpinRound(){
  cancelAnimationFrame(state.spinRAF);
  state.spinRAF = null;
  drag = null;
  if(state.spinPhase === 'spinning'){
    state.spinPhase = 'ready';
    newTurn();
  }
}

function endSpinGame(){
  cancelAnimationFrame(state.spinRAF);
  state.spinPhase = 'over';
  el('spinNextBtn').classList.add('hidden');
  renderSpinScoreboard();
  const winnerText = finishTeamGame({ prefix: 'spin', teams: state.spinTeams, setPlayAreaIdle: true });
  el('spinTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* ---- Test hooks (nothing in the app calls these) ---- */
export function debugSpinInternals(){
  return {
    phase: state.spinPhase, angle: state.spinAngle, omega: state.spinOmega, landed: state.spinLanded,
    golden: state.spinGolden, turns: state.spinTurnsPlayed, total: gameTurns('spin'),
    scores: state.spinTeams.map(t => t.total), mystery: state.spinMystery
  };
}
// Lands the clip on a slice now (k), as if it had spun there.
export function debugSpinLand(k, mystery){
  if(state.spinPhase !== 'ready' && state.spinPhase !== 'spinning') return;
  cancelAnimationFrame(state.spinRAF);
  state.spinForceMystery = mystery || null;
  state.spinPhase = 'spinning';
  state.spinAngle = k * SLICE_DEG + SLICE_DEG / 2;
  setClip(state.spinAngle);
  landed();
  state.spinForceMystery = null;
}

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'spin',
  endGame: endSpinGame,
  getTeams: () => state.spinTeams,
  renderScoreboard: renderSpinScoreboard,
  cancelRound: cancelSpinRound,
  beforePlayAgain: () => { cancelAnimationFrame(state.spinRAF); state.spinPhase = 'intro'; el('spinNextBtn').classList.add('hidden'); }
});

el('spinBackBtn').addEventListener('click', () => goToStage(11));
el('spinNextStageBtn').addEventListener('click', () => goToStage(13));
