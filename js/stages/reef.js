import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns, roundOf } from '../gameRounds.js';
import { beep, sfxRisingChime, sfxIncorrect } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { ZOMBIE_QUESTIONS, bankOf } from '../content/stage17-zombies.js';
import { createCanvasResizer } from '../canvasGame.js';
import { createBackdrop, drawGlow } from '../canvasGlow.js';
import { stepParticles, frameFactor } from '../canvasEffects.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { setTimerFill } from '../hud.js';
import { particleCount, noteFrame, isLowQuality } from '../quality.js';
import { startGameMusic } from '../music.js';
import { escapeHtml } from '../utils.js';

/* =========================================================
   STAGE 42 — REEF RESCUE (added 2026-12-08)
   "Need another game: Tower defense style in a team: you pick the
   tower and have to stop enemies getting to your tower. Get creative,
   fun animations, underwater characters."

   Sea baddies (crabs, jellyfish, anglerfish and, from round 2, a
   shark) swim along a sandy path to the team's coral castle. The team
   stops them with sea friends it places beside the path:
     Inky Octopus  3 pearls  squirts ink: slows a baddie down
     Puffer Pop    4 pearls  puffs up: spikes hit everyone close
     Pearl Clam    5 pearls  shoots a pearl a long way, hard
     Zappy Eel     6 pearls  zaps three baddies at once
   Tap a sea friend you already have to make it stronger (the same
   price again, up to level 3).

   A turn: answer a question (right: 3 bonus pearls), spend the pearls
   (every turn brings 5 more), then Start the wave. Pearls can be spent
   during the wave too. Each baddie stopped scores (+1, anglerfish +2,
   shark +5); one that reaches the castle costs a point (never below 0
   for the turn); a wave with none through is PERFECT, +3.

   Every team has its own reef, kept from turn to turn, and its own
   castle flying its colour. Wave k is the same for every team (it is
   built from k, not at random), and grows each round, so the reefs
   grow with it and the teams stay fair.

   Drawn on one canvas, in world units: 100 high, W wide (W follows the
   play area's shape). The sea, the path and the cave are one cached
   backdrop; every creature is a few fills. Lite mode drops the glows
   and most particles (js/quality.js).
========================================================= */
const P = 'reef';
const START_PEARLS = 8;
const INCOME = 5;
const BONUS = 3;
const PERFECT = 3;
const MAX_LEVEL = 3;
const SPAWN_GAP = 1.05;          // seconds between baddies
const END_PAUSE = 0.9;           // the wave's last moment before the result
const MAX_WAVE_S = 120;          // a safety net: a wave can't run forever

// The path, as [fraction of W, y], from the cave (off the left edge) to
// the castle door. The sea friends' spots sit beside it.
const PATH = [[-0.04, 30], [0.17, 30], [0.17, 74], [0.41, 74], [0.41, 26], [0.64, 26], [0.64, 72], [0.84, 72], [0.84, 48], [0.9, 48]];
const PADS = [[0.07, 54], [0.29, 51], [0.29, 90], [0.29, 12], [0.525, 50], [0.525, 10], [0.74, 49], [0.74, 89], [0.84, 23]];

export const TOWERS = {
  octo: { name: 'Inky Octopus', cost: 3, range: 22, rate: 0.85, dmg: 1, color: '#9B6BFF', dark: '#5B33C4', what: 'Ink slows them down' },
  puff: { name: 'Puffer Pop', cost: 4, range: 15, rate: 1.25, dmg: 2, color: '#FFC83D', dark: '#C98A0E', what: 'Spikes hit all close by' },
  clam: { name: 'Pearl Clam', cost: 5, range: 36, rate: 1.6, dmg: 5, color: '#FF8FB1', dark: '#C9547A', what: 'Shoots far and hard' },
  eel: { name: 'Zappy Eel', cost: 6, range: 23, rate: 1.1, dmg: 2, color: '#3FE0A0', dark: '#1C9C6A', what: 'Zaps three at once' }
};
const KINDS = Object.keys(TOWERS);
// How long each baddie takes to swim the whole path (so a wide screen's
// longer path doesn't make the wave slower), its health and its points.
const FOES = {
  crab: { time: 19, hp: 4, size: 4.2, pts: 1 },
  jelly: { time: 14, hp: 3, size: 4.2, pts: 1 },
  angler: { time: 22, hp: 9, size: 4.8, pts: 2 },
  shark: { time: 27, hp: 26, size: 6.4, pts: 5 }
};

// Wave k (a team's k-th turn): 5 + 3k baddies, a fixed mix, a shark at
// the end from wave 2 (two from wave 4), all a little tougher each wave.
export function waveList(k){
  const list = [];
  const n = 5 + 3 * k;
  for(let i = 0; i < n; i++){
    const r = (i * 7 + k * 3) % 10;
    list.push(r < 3 ? 'jelly' : k >= 2 && r >= 8 ? 'angler' : 'crab');
  }
  if(k >= 2) list.push('shark');
  if(k >= 4) list.push('shark');
  return list;
}
const hpScale = (k) => 1 + 0.3 * (k - 1);

// A sea friend's numbers at its level.
function stats(tw){
  const d = TOWERS[tw.kind], l = tw.level - 1;
  return { range: d.range * (1 + 0.12 * l), rate: d.rate * (1 - 0.1 * l), dmg: d.dmg * (1 + 0.6 * l) };
}

/* ---- Little pictures for the shop and the how-to (no emoji) ---- */
const EYE = (x, y, r = 3.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + 0.5}" cy="${y + 0.4}" r="${r / 2}" fill="#1D2430"/>`;
export const ICONS = {
  octo: `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#9B6BFF" stroke-width="4" stroke-linecap="round"><path d="M12 23q-4 8-9 9"/><path d="M17 25q-1 8-5 11"/><path d="M23 25q1 8 5 11"/><path d="M28 23q4 8 9 9"/></g><ellipse cx="20" cy="17" rx="12" ry="11" fill="#9B6BFF"/>${EYE(15.5, 16)}${EYE(24.5, 16)}<path d="M16 22q4 3 8 0" stroke="#4B2A99" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`,
  puff: `<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#C98A0E" stroke-width="2.6" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return `<line x1="${(20 + Math.cos(a) * 12).toFixed(1)}" y1="${(21 + Math.sin(a) * 12).toFixed(1)}" x2="${(20 + Math.cos(a) * 17).toFixed(1)}" y2="${(21 + Math.sin(a) * 17).toFixed(1)}"/>`; }).join('')}</g><circle cx="20" cy="21" r="13" fill="#FFC83D"/>${EYE(15, 18)}${EYE(25, 18)}<circle cx="20" cy="26" r="2.4" fill="#C2410C"/></svg>`,
  clam: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 24q16 16 32 0z" fill="#FF8FB1"/><circle cx="20" cy="22" r="5" fill="#fff" stroke="#E7D7F0" stroke-width="1.5"/><path d="M5 18q15-18 30 0q-15 2-30 0z" fill="#FF8FB1"/><g stroke="#C9547A" stroke-width="1.4" fill="none"><path d="M20 7v10"/><path d="M13 9l3 8"/><path d="M27 9l-3 8"/></g>${EYE(14, 13, 2.4)}${EYE(26, 13, 2.4)}</svg>`,
  eel: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 36q-4-8 4-12t4-12" fill="none" stroke="#3FE0A0" stroke-width="7" stroke-linecap="round"/><circle cx="18" cy="11" r="7" fill="#3FE0A0"/>${EYE(20, 9, 2.6)}<path d="M28 5l4-3M30 12l6 0M28 18l4 3" stroke="#FFE45C" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  crab: `<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#B32D25" stroke-width="2.4" stroke-linecap="round"><path d="M9 25l-6 5M10 28l-5 7M31 25l6 5M30 28l5 7M15 15l-1-6M25 15l1-6"/></g><circle cx="6" cy="15" r="5" fill="#F25C54"/><circle cx="34" cy="15" r="5" fill="#F25C54"/><ellipse cx="20" cy="24" rx="13" ry="9" fill="#F25C54"/>${EYE(14, 9, 3)}${EYE(26, 9, 3)}</svg>`,
  jelly: `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#FF8AD8" stroke-width="2.6" stroke-linecap="round"><path d="M11 22q-2 7 1 14"/><path d="M17 23q2 7-1 14"/><path d="M23 23q-2 7 1 14"/><path d="M29 22q2 7-1 14"/></g><path d="M6 23q0-17 14-17t14 17z" fill="#FF8AD8"/>${EYE(15, 16, 2.8)}${EYE(25, 16, 2.8)}</svg>`,
  angler: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 12q2-9 12-8" fill="none" stroke="#3A2A5C" stroke-width="2"/><circle cx="32" cy="5" r="4" fill="#FFF27A"/><path d="M4 22l-3-7v14z" fill="#5B3F8C"/><circle cx="20" cy="23" r="14" fill="#5B3F8C"/><path d="M22 30q8 0 12-6l-12 2z" fill="#1D1430"/><path d="M24 27l2 3l2-3M29 26l1 3l2-3" fill="#fff"/>${EYE(24, 17, 3.4)}</svg>`,
  shark: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M18 14l6-10l4 12z" fill="#5E6F86"/><path d="M5 22l-4-8v16z" fill="#5E6F86"/><ellipse cx="21" cy="22" rx="17" ry="9" fill="#7A8CA3"/><path d="M8 25q13 6 28 0q-14 3-28 0z" fill="#DCE5EE"/><path d="M26 25l2 3l2-3l2 3l2-3" fill="#fff"/>${EYE(30, 19, 2.6)}<path d="M27 15l6 2" stroke="#2B3442" stroke-width="2" stroke-linecap="round"/></svg>`
};

/* ---- The world ---- */
const rand = (a, b) => a + Math.random() * (b - a);
let geo = null;
function geometry(W){
  if(geo && Math.abs(geo.W - W) < 0.01) return geo;
  const pts = PATH.map(([fx, y]) => ({ x: fx * W, y }));
  const segs = [];
  let len = 0;
  for(let i = 1; i < pts.length; i++){
    const a = pts[i - 1], b = pts[i];
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    segs.push({ a, b, l, s0: len, dx: Math.sign(b.x - a.x) });
    len += l;
  }
  geo = { W, pts, segs, len, pads: PADS.map(([fx, y]) => ({ x: fx * W, y })), castle: pts[pts.length - 1] };
  return geo;
}
function pointAt(g, s){
  for(const sg of g.segs){
    if(s <= sg.s0 + sg.l){
      const k = Math.max(0, (s - sg.s0) / sg.l);
      return { x: sg.a.x + (sg.b.x - sg.a.x) * k, y: sg.a.y + (sg.b.y - sg.a.y) * k, dx: sg.dx };
    }
  }
  const c = g.castle;
  return { x: c.x, y: c.y, dx: 1 };
}

/* ---- Setup ---- */
const el = (id) => document.getElementById(P + id);
const rowColors = [];
renderGameIntro(`${P}Setup`, {
  prefix: P,
  title: 'Reef Rescue',
  steps: [
    'Answer a question. Right? You get 3 BONUS pearls to spend!',
    'Spend your pearls on sea friends: tap one at the bottom, then tap a glowing spot by the path. Tap a sea friend you already have to make it stronger.',
    'Start the wave! Sea baddies swim along the path to your castle. Your sea friends stop them. Every team builds its own reef, and the waves get bigger every round.'
  ],
  scoring: [
    { swatch: `<span class="reef-legend">${ICONS.crab}</span>`, label: 'Stop a crab or a jellyfish', points: '+1' },
    { swatch: `<span class="reef-legend">${ICONS.angler}</span>`, label: 'Stop an anglerfish', points: '+2' },
    { swatch: `<span class="reef-legend">${ICONS.shark}</span>`, label: 'Stop a shark', points: '+5' },
    { swatch: '<span class="reef-legend reef-legend-star">★</span>', label: 'Nobody reaches the castle: PERFECT', points: `+${PERFECT}`, tone: 'bonus' },
    { swatch: '<span class="reef-legend reef-legend-castle"></span>', label: 'A baddie reaches your castle', points: '−1', tone: 'bad' }
  ],
  tip: 'Inky Octopus slows baddies down, Puffer Pop hits all of them close by, Pearl Clam shoots far, Zappy Eel zaps three at once.'
});
export function renderReefTeamInputs(count){
  renderTeamSetupRows(`${P}TeamInputs`, `${P}AddTeamBtn`, count, rowColors, renderReefTeamInputs);
}
renderReefTeamInputs(2);
wireAddTeamButton(`${P}TeamInputs`, `${P}AddTeamBtn`, renderReefTeamInputs);

const team = () => state.reefTeams[state.reefCurrentTeam];

el('StartBtn').addEventListener('click', () => {
  state.reefTeams = readTeamsFromSetup(P, rowColors).map(t => ({ ...t, towers: [], pearls: START_PEARLS }));
  state.reefCurrentTeam = 0;
  state.reefTurnsPlayed = 0;
  state.reefQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds(P, state.reefTeams.length));
  state.reefQuestionsAsked = 0;
  state.reefPick = 'octo';
  setPhase('idle');
  showGameScreen(P);
  renderScoreboard();
  renderBanner();
  resize();
  renderShop();
  renderIdle();
});
function renderScoreboard(){ renderTeamScoreboard(`${P}TeamList`, state.reefTeams, state.reefCurrentTeam); }
function renderBanner(){ renderTurnBanner(P, team(), state.reefTurnsPlayed + 1); }
const waveNumber = () => roundOf(P, state.reefTurnsPlayed + 1);

function setPhase(p){
  state.reefPhase = p;
  const area = el('PlayArea');
  area.classList.toggle('idle', p === 'idle');
  area.classList.toggle('building', p === 'build');
  area.classList.toggle('waving', p === 'wave');
}

/* ---- The shop: the sea friends, the pearls, Start the wave ---- */
function renderShop(){
  const t = team();
  const pearls = t ? t.pearls : 0;
  const open = state.reefPhase === 'build' || state.reefPhase === 'wave';
  el('Pearls').textContent = String(pearls);
  el('Cards').innerHTML = KINDS.map(k => {
    const d = TOWERS[k];
    const on = state.reefPick === k;
    return `<button class="reef-card${on ? ' active' : ''}" type="button" data-kind="${k}" style="--c:${d.color}" aria-pressed="${on}"${!open || pearls < d.cost ? ' data-short="1"' : ''}>
      <span class="reef-card-icon">${ICONS[k]}</span>
      <span class="reef-card-text"><b>${escapeHtml(d.name)}</b><small>${escapeHtml(d.what)}</small></span>
      <span class="reef-cost"><i class="reef-pearl"></i>${d.cost}</span>
    </button>`;
  }).join('');
  el('WaveBtn').disabled = state.reefPhase !== 'build';
  el('WaveBtn').classList.toggle('hidden', state.reefPhase !== 'build');
  el('Shop').classList.toggle('closed', !open);
}
el('Cards').addEventListener('click', (e) => {
  const b = e.target.closest('[data-kind]');
  if(!b) return;
  state.reefPick = b.dataset.kind;
  renderShop();
});
function say(text, tone = ''){
  const m = el('Msg');
  m.textContent = text;
  m.className = `reef-msg ${tone}`;
}

/* ---- The turn: question, build, wave ---- */
function nextQuestion(){
  if(state.reefQuestionsAsked >= state.reefQuestionOrder.length) state.reefQuestionOrder = state.reefQuestionOrder.concat(pickQuestions(ZOMBIE_QUESTIONS));
  const n = state.reefQuestionsAsked;
  state.reefQuestionsAsked = n + 1;
  return { q: state.reefQuestionOrder[n], n };
}
el('BeginTurnBtn').addEventListener('click', async () => {
  el('BeginTurnBtn').disabled = true;
  setPhase('question');
  const { q, n } = nextQuestion();
  const right = await askTeamQuestion(q, bankOf(q), n);
  if(el('Game').classList.contains('hidden') || state.reefPhase !== 'question') return;
  startBuild(right);
});

// What the turn began with, so a turn the teacher abandons (leaving the
// stage, Change teams) gives back what was spent.
let snapshot = null;
let round = null;

function startBuild(right){
  const t = team();
  snapshot = { team: t, pearls: t.pearls, towers: t.towers.map(tw => ({ ...tw })) };
  t.pearls += INCOME + (right ? BONUS : 0);
  resize();
  const g = geometry(worldWidth());
  round = {
    g, t: 0, wave: waveNumber(), score: 0, stopped: 0, leaks: 0,
    queue: [], spawnAt: 0, spawned: 0, foes: [], shots: [], rings: [], zaps: [],
    floats: [], banner: null, castleShake: 0, endIn: 0, elapsed: 0
  };
  particles = [];
  setPhase('build');
  el('ScoreDisplay').textContent = '0';
  el('TimeDisplay').textContent = String(waveList(round.wave).length);
  setTimerFill(el('TimerFill'), 1);
  el('Hint').textContent = 'Tap a sea friend, then a glowing spot. Then Start the wave!';
  el('Hint').classList.remove('hidden');
  say(right ? `Right! +${INCOME} pearls, and ${BONUS} bonus pearls!` : `+${INCOME} pearls to spend.`, right ? 'good' : '');
  showBanner(right ? `+${BONUS} BONUS PEARLS!` : 'BUILD YOUR REEF!', right ? '#7CFF8A' : '#FFE45C', 1500);
  sfxRisingChime(right ? [523, 659, 784, 1047] : [440, 554, 659]);
  renderShop();
  state.reefRoundActive = true;
  runLoop();
}

el('WaveBtn').addEventListener('click', () => {
  if(state.reefPhase !== 'build' || !round) return;
  startWave();
});
function startWave(){
  const r = round;
  r.queue = waveList(r.wave);
  r.spawnAt = 0.6;
  setPhase('wave');
  el('Hint').textContent = 'Here they come! You can still add sea friends.';
  showBanner(`WAVE ${r.wave}! HERE THEY COME!`, '#FFFFFF', 1600);
  sfxRisingChime([392, 523, 659, 784]);
  startGameMusic(P);
  renderShop();
}

/* ---- Building ---- */
function tapPad(i){
  const r = round;
  if(!r || (state.reefPhase !== 'build' && state.reefPhase !== 'wave')) return false;
  const t = team();
  const have = t.towers.find(tw => tw.pad === i);
  const pad = r.g.pads[i];
  if(have){
    const d = TOWERS[have.kind];
    if(have.level >= MAX_LEVEL){ say(`${d.name} is as strong as it gets!`); return false; }
    if(t.pearls < d.cost){ say(`Not enough pearls: making ${d.name} stronger costs ${d.cost}.`, 'bad'); sfxIncorrect(); return false; }
    t.pearls -= d.cost;
    have.level++;
    have.drop = 1;
    say(`${d.name} is now level ${have.level}!`, 'good');
    sparkle(pad.x, pad.y - 4, ['#FFE45C', '#FFFFFF', d.color], 18);
    addFloat(pad.x, pad.y - 10, `LEVEL ${have.level}!`, '#FFE45C', 5);
    sfxRisingChime([659, 784, 988, 1319]);
  } else {
    const d = TOWERS[state.reefPick];
    if(t.pearls < d.cost){ say(`Not enough pearls: ${d.name} costs ${d.cost}.`, 'bad'); sfxIncorrect(); return false; }
    t.pearls -= d.cost;
    t.towers.push({ pad: i, kind: state.reefPick, level: 1, drop: 1 });
    say(`${d.name} joins your reef!`, 'good');
    sparkle(pad.x, pad.y, ['#FFFFFF', '#BDF2FF', d.color], 16);
    sfxRisingChime([523, 659, 784]);
  }
  renderShop();
  return true;
}

/* ---- The canvas ---- */
const resizer = createCanvasResizer(`${P}Canvas`, `${P}PlayArea`, () => { if(!state.reefRoundActive) renderIdle(); }, { contextAttributes: { alpha: false } });
function resize(){ resizer.resize(); }
const worldWidth = () => {
  const c = resizer.getCanvas();
  return c && c.height ? c.width / c.height * 100 : 178;
};
export function ensureReefLayout(){ if(state.reefTeams.length > 0){ resize(); renderShop(); renderIdle(); } }

const canvasEl = resizer.getCanvas();
canvasEl.addEventListener('pointerdown', (e) => {
  if(!round || (state.reefPhase !== 'build' && state.reefPhase !== 'wave')) return;
  e.preventDefault();
  const rect = canvasEl.getBoundingClientRect();
  const k = 100 / Math.max(1, rect.height);
  const x = (e.clientX - rect.left) * k, y = (e.clientY - rect.top) * k;
  let best = -1, bd = 9;
  round.g.pads.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if(d < bd){ bd = d; best = i; } });
  if(best >= 0) tapPad(best);
});

/* ---- The loop ---- */
let particles = [];
function runLoop(){
  if(state.reefRoundRAF) cancelAnimationFrame(state.reefRoundRAF);
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(50, now - last) / 1000;
    last = now;
    noteFrame();
    if(!round) return;
    step(dt);
    draw();
    if(!round) return;
    state.reefRoundRAF = requestAnimationFrame(tick);
  };
  state.reefRoundRAF = requestAnimationFrame(tick);
}

let lastSfx = 0;
function softSfx(fn){
  const now = performance.now();
  if(now - lastSfx < 90) return;
  lastSfx = now;
  fn();
}

function step(dt){
  const r = round;
  r.t += dt;
  const g = r.g = geometry(worldWidth());
  const towers = team().towers;
  for(const tw of towers){
    tw.drop = Math.max(0, (tw.drop || 0) - dt * 2.2);
    tw.kick = Math.max(0, (tw.kick || 0) - dt * 3);
    tw.hop = Math.max(0, (tw.hop || 0) - dt * 1.4);
  }
  r.castleShake = Math.max(0, r.castleShake - dt);
  if(state.reefPhase === 'wave'){
    r.elapsed += dt;
    // New baddies, one at a time from the cave.
    r.spawnAt -= dt;
    if(r.spawned < r.queue.length && r.spawnAt <= 0){
      const kind = r.queue[r.spawned++];
      const f = FOES[kind];
      const hp = f.hp * hpScale(r.wave);
      r.foes.push({ kind, hp, max: hp, s: 0, x: g.pts[0].x, y: g.pts[0].y, face: 1, flash: 0, slow: 0, phase: Math.random() * 6 });
      r.spawnAt = r.queue[r.spawned] === 'shark' ? SPAWN_GAP * 1.8 : SPAWN_GAP;
    }
    // They swim.
    for(const e of r.foes){
      if(e.dead) continue;
      const f = FOES[e.kind];
      e.slow = Math.max(0, e.slow - dt);
      e.flash = Math.max(0, e.flash - dt);
      e.phase += dt;
      e.s += g.len / f.time * (e.slow > 0 ? 0.5 : 1) * dt;
      const p = pointAt(g, e.s);
      e.x = p.x; e.y = p.y;
      if(p.dx) e.face = p.dx;
      if(e.s >= g.len - 4) leak(e);
    }
    // The sea friends.
    for(const tw of towers) fire(tw, g, dt);
    // Ink and pearls in flight.
    for(const sh of r.shots){
      const tg = sh.target;
      if(!tg.dead){ sh.tx = tg.x; sh.ty = tg.y - 1; }
      const dx = sh.tx - sh.x, dy = sh.ty - sh.y, d = Math.hypot(dx, dy);
      const mv = sh.speed * dt;
      if(d <= Math.max(1.6, mv)){
        sh.done = true;
        if(!tg.dead) hurt(tg, sh.dmg, sh.kind === 'ink');
        sparkle(sh.tx, sh.ty, sh.kind === 'ink' ? ['#7B4BE0', '#B79CFF', '#3B1F80'] : ['#FFFFFF', '#FFE6F0', '#FFD1E3'], 6, 0.5);
      } else { sh.x += dx / d * mv; sh.y += dy / d * mv; }
    }
    r.shots = r.shots.filter(s => !s.done);
    r.foes = r.foes.filter(e => !e.dead || e.gone > 0);
    for(const e of r.foes) if(e.dead) e.gone -= dt;
    const alive = r.foes.filter(e => !e.dead).length;
    const left = r.queue.length - r.stopped - r.leaks;
    el('TimeDisplay').textContent = String(Math.max(0, left));
    setTimerFill(el('TimerFill'), r.queue.length ? left / r.queue.length : 0);
    if(r.spawned >= r.queue.length && !alive && !r.shots.length){
      if(!r.endIn) r.endIn = END_PAUSE;
      else { r.endIn -= dt; if(r.endIn <= 0){ waveDone(); return; } }
    } else if(r.elapsed > MAX_WAVE_S){ waveDone(); return; }
  }
  for(const ring of r.rings) ring.life -= dt;
  r.rings = r.rings.filter(x => x.life > 0);
  for(const z of r.zaps) z.life -= dt;
  r.zaps = r.zaps.filter(x => x.life > 0);
  stepParticles(particles, frameFactor(dt * 1000), { gravity: -0.004, dragX: 0.95, dragY: 0.95 });
  for(const b of bubbles){ b.y -= b.v * dt; if(b.y < -2){ b.y = 102; b.x = Math.random(); } }
}

function fire(tw, g, dt){
  const r = round;
  tw.cd = (tw.cd || 0) - dt;
  if(tw.cd > 0) return;
  const st = stats(tw);
  const p = g.pads[tw.pad];
  let target = null;
  const near = [];
  for(const e of r.foes){
    if(e.dead || e.s < 2) continue;
    if(Math.hypot(e.x - p.x, e.y - p.y) <= st.range){
      near.push(e);
      if(!target || e.s > target.s) target = e;
    }
  }
  if(!target) return;
  tw.cd = st.rate;
  tw.kick = 1;
  tw.look = Math.atan2(target.y - p.y, target.x - p.x);
  if(tw.kind === 'octo'){
    r.shots.push({ kind: 'ink', x: p.x, y: p.y - 3, tx: target.x, ty: target.y, target, speed: 80, dmg: st.dmg });
    softSfx(() => beep(320, 0.06, 'sine', 0.06));
  } else if(tw.kind === 'clam'){
    r.shots.push({ kind: 'pearl', x: p.x, y: p.y - 2, tx: target.x, ty: target.y, target, speed: 130, dmg: st.dmg });
    softSfx(() => beep(880, 0.05, 'triangle', 0.06));
  } else if(tw.kind === 'puff'){
    r.rings.push({ x: p.x, y: p.y, max: st.range, life: 0.35 });
    for(const e of near) hurt(e, st.dmg);
    softSfx(() => beep(190, 0.09, 'triangle', 0.08));
  } else {
    // The eel: the first baddie, then the nearest two others to it.
    const hit = [target];
    let prev = target;
    while(hit.length < 3){
      let next = null, nd = 16;
      for(const e of r.foes){
        if(e.dead || hit.includes(e)) continue;
        const d = Math.hypot(e.x - prev.x, e.y - prev.y);
        if(d < nd){ nd = d; next = e; }
      }
      if(!next) break;
      hit.push(next);
      prev = next;
    }
    r.zaps.push({ pts: [{ x: p.x, y: p.y - 7 }, ...hit.map(e => ({ x: e.x, y: e.y - 1 }))], life: 0.22, seed: Math.random() * 100 });
    hit.forEach(e => hurt(e, st.dmg));
    softSfx(() => beep(1500, 0.05, 'square', 0.03));
  }
}

function hurt(e, dmg, ink = false){
  if(e.dead) return;
  e.hp -= dmg;
  e.flash = 0.12;
  if(ink) e.slow = 1.6;
  if(e.hp <= 0) stop(e);
}
function stop(e){
  const r = round;
  const f = FOES[e.kind];
  e.dead = true;
  e.gone = 0.25;          // the pop: shrinks away over a quarter second
  r.stopped++;
  addScore(f.pts);
  sparkle(e.x, e.y, ['#FFFFFF', '#BDF2FF', '#7FE8FF', '#FFE45C'], e.kind === 'shark' ? 26 : 12, e.kind === 'shark' ? 1.2 : 0.8);
  addFloat(e.x, e.y - 6, `+${f.pts}`, e.kind === 'shark' ? '#FFE45C' : '#7CFF8A', e.kind === 'shark' ? 7 : 5);
  if(e.kind === 'shark'){ showBanner('SHARK STOPPED! +5', '#FFE45C', 1300); sfxRisingChime([523, 659, 784, 1047]); }
  else softSfx(() => beep(620 + Math.random() * 300, 0.07, 'triangle', 0.08));
}
function leak(e){
  const r = round;
  e.dead = true;
  e.gone = 0.25;
  r.leaks++;
  addScore(-1);
  r.castleShake = 0.45;
  const c = r.g.castle;
  addFloat(c.x + 6, c.y - 18, '−1', '#FF6B6B', 6);
  sparkle(c.x, c.y, ['#FF6B6B', '#FFB3B3', '#FFFFFF'], 10, 0.7);
  beep(150, 0.22, 'sawtooth', 0.08);
}
function addScore(n){
  const r = round;
  r.score = Math.max(0, r.score + n);
  el('ScoreDisplay').textContent = String(r.score);
}

function waveDone(){
  const r = round;
  if(r.leaks === 0){
    addScore(PERFECT);
    showBanner(`PERFECT DEFENCE! +${PERFECT}`, '#FFE45C', 1500);
  } else showBanner('WAVE OVER!', '#7CFF8A', 1300);
  sfxRisingChime([523, 659, 784, 1047, 1319]);
  for(const tw of team().towers) tw.hop = 1;
  el('Hint').classList.add('hidden');
  // The cheer plays out, then the result.
  setPhase('cheer');
  renderShop();
  setTimeout(() => { if(round === r) finishTurn(); }, 1300);
}

function finishTurn(){
  const r = round;
  cancelAnimationFrame(state.reefRoundRAF);
  state.reefRoundRAF = null;
  state.reefRoundActive = false;
  const t = team();
  t.total += r.score;
  state.reefTurnsPlayed++;
  snapshot = null;
  round = null;
  setPhase('idle');
  el('Hint').classList.add('hidden');
  say('');
  renderScoreboard();
  renderShop();
  renderIdle();
  showTurnResultModal(`${P}NextTeamBtn`, { teams: state.reefTeams, currentTeamIndex: state.reefCurrentTeam }).then(() => {
    if(state.reefTurnsPlayed >= gameTurns(P)){ endGame(); return; }
    state.reefCurrentTeam = (state.reefCurrentTeam + 1) % state.reefTeams.length;
    renderScoreboard();
    renderBanner();
    renderShop();
    renderIdle();
    el('BeginTurnBtn').disabled = false;
    el('TimeDisplay').textContent = '--';
    el('ScoreDisplay').textContent = '0';
    setTimerFill(el('TimerFill'), 1);
  });
}

export function cancelReefRound(){
  if(state.reefRoundRAF) cancelAnimationFrame(state.reefRoundRAF);
  state.reefRoundRAF = null;
  const wasOn = state.reefRoundActive || state.reefPhase === 'question';
  state.reefRoundActive = false;
  if(snapshot){ snapshot.team.pearls = snapshot.pearls; snapshot.team.towers = snapshot.towers; snapshot = null; }
  round = null;
  if(!wasOn) return;
  setPhase('idle');
  el('Hint').classList.add('hidden');
  say('');
  el('BeginTurnBtn').disabled = false;
  el('TimeDisplay').textContent = '--';
  el('ScoreDisplay').textContent = '0';
  setTimerFill(el('TimerFill'), 1);
  if(state.reefTeams.length){ renderShop(); renderIdle(); }
}

function endGame(){
  const winnerText = finishTeamGame({ prefix: P, teams: state.reefTeams, hasTimerHud: true, setPlayAreaIdle: true });
  el('TurnBanner').innerHTML = `All done — ${winnerText}`;
}

wireTeamManagementButtons({
  prefix: P,
  endGame,
  getTeams: () => state.reefTeams,
  renderScoreboard,
  cancelRound: cancelReefRound
});

/* ---- Effects ---- */
function sparkle(x, y, colors, n = 12, speed = 0.8){
  const count = particleCount(n);
  for(let i = 0; i < count; i++){
    const a = Math.random() * Math.PI * 2, sp = (0.3 + Math.random() * 0.7) * speed;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.2, size: 0.5 + Math.random() * 0.8, alpha: 1, decay: 0.03, color: colors[i % colors.length] });
  }
}
function addFloat(x, y, text, color, size){
  if(!round) return;
  if(round.floats.length > 12) round.floats.shift();
  round.floats.push({ x, y, text, color, size, life: 1 });
}
function showBanner(text, color, ms){
  if(round) round.banner = { text, color, life: ms / 1000, max: ms / 1000 };
}

/* ---- Drawing ---- */
const bubbles = Array.from({ length: 16 }, () => ({ x: Math.random(), y: Math.random() * 100, r: rand(0.4, 1.2), v: rand(3, 8) }));
const tracePath = (ctx, g, u) => {
  ctx.beginPath();
  g.pts.forEach((p, i) => (i ? ctx.lineTo(p.x * u, p.y * u) : ctx.moveTo(p.x * u, p.y * u)));
};
const drawSea = createBackdrop((ctx, w, h) => {
  const u = h / 100, W = w / u;
  const g = geometry(W);
  const sea = ctx.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, '#3CB4E6');
  sea.addColorStop(0.45, '#1679B8');
  sea.addColorStop(1, '#0A3A6B');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, w, h);
  // Light from the surface.
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for(const [a, b, c] of [[0.05, 0.12, 0.0], [0.3, 0.36, 0.2], [0.58, 0.66, 0.46], [0.82, 0.88, 0.72]]){
    ctx.beginPath();
    ctx.moveTo(w * a, 0); ctx.lineTo(w * b, 0); ctx.lineTo(w * (c + 0.1), h); ctx.lineTo(w * c, h);
    ctx.fill();
  }
  // The sea bed's sand along the bottom.
  ctx.fillStyle = '#E2C487';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 96 * u);
  for(let x = 0; x <= w; x += 10 * u) ctx.quadraticCurveTo(x + 5 * u, 94 * u, x + 10 * u, 96 * u);
  ctx.lineTo(w, h);
  ctx.fill();
  // The path: a dark edge, then sand, then a lighter middle.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for(const [width, color] of [[12.5, '#B88F4E'], [10.5, '#EBD39B'], [4, '#F4E3B8']]){
    ctx.strokeStyle = color;
    ctx.lineWidth = width * u;
    tracePath(ctx, g, u);
    ctx.stroke();
  }
  // Pebbles and shells on the path.
  ctx.fillStyle = 'rgba(150,110,60,0.45)';
  for(let s = 6; s < g.len; s += 9){
    const p = pointAt(g, s), o = ((s * 7.3) % 6) - 3;
    ctx.beginPath();
    ctx.ellipse((p.x + (p.dx ? 0 : o)) * u, (p.y + (p.dx ? o : 0)) * u, 0.7 * u, 0.5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Coral and rocks where no spot is.
  for(const [fx, y, s, c] of [[0.03, 92, 1.1, '#FF6F91'], [0.2, 94, 0.8, '#FFB020'], [0.47, 95, 1, '#B197FC'], [0.62, 94, 0.9, '#FF6F91'], [0.96, 92, 1.2, '#FFB020'], [0.4, 8, 0.7, '#FF9AC8']]){
    const x = fx * w, yy = y * u;
    ctx.strokeStyle = c;
    ctx.lineWidth = 1.6 * u * s;
    ctx.beginPath();
    if(y < 50){ // hanging from a ledge at the top
      ctx.moveTo(x, 0); ctx.lineTo(x, yy);
      ctx.moveTo(x, yy * 0.5); ctx.lineTo(x - 3 * u * s, yy * 0.9);
    } else {
      ctx.moveTo(x, yy); ctx.lineTo(x, yy - 9 * u * s);
      ctx.moveTo(x, yy - 4 * u * s); ctx.lineTo(x - 3.5 * u * s, yy - 9 * u * s);
      ctx.moveTo(x, yy - 6 * u * s); ctx.lineTo(x + 3 * u * s, yy - 11 * u * s);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#6F7D8C';
  for(const [fx, y, r] of [[0.11, 96, 3], [0.55, 97, 2.4], [0.9, 97, 2.8]]){
    ctx.beginPath();
    ctx.ellipse(fx * w, y * u, r * u * 1.5, r * u, 0, Math.PI, 0);
    ctx.fill();
  }
  // The baddies' cave on the left.
  const cy = g.pts[1].y * u;
  ctx.fillStyle = '#3B4A5E';
  ctx.beginPath();
  ctx.ellipse(0, cy, 11 * u, 15 * u, 0, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  ctx.fillStyle = '#121B2B';
  ctx.beginPath();
  ctx.ellipse(0, cy, 7 * u, 9.5 * u, 0, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
});

function drawWeed(ctx, u, t, w){
  ctx.strokeStyle = '#2E9E5A';
  ctx.lineWidth = 1.2 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for(const fx of [0.015, 0.24, 0.255, 0.45, 0.6, 0.79, 0.98]){
    const x = w * fx, base = 97 * u;
    const sway = Math.sin(t * 1.4 + fx * 9) * 2 * u;
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + sway, base - 7 * u, x + sway * 1.6, base - 14 * u);
  }
  ctx.stroke();
}
function drawBubbles(ctx, u, w){
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 0.25 * u;
  ctx.beginPath();
  for(const b of bubbles){
    ctx.moveTo(b.x * w + b.r * u, b.y * u);
    ctx.arc(b.x * w, b.y * u, b.r * u, 0, Math.PI * 2);
  }
  ctx.stroke();
}
// Eyes in the cave, blinking now and then.
function drawCaveEyes(ctx, g, u, t){
  if(Math.sin(t * 1.7) > 0.93) return;
  const y = g.pts[1].y * u;
  ctx.fillStyle = '#FFE45C';
  ctx.beginPath();
  ctx.arc(2.4 * u, y - 1.5 * u, 0.9 * u, 0, Math.PI * 2);
  ctx.arc(5 * u, y - 1.2 * u, 0.9 * u, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function eyePair(ctx, x, y, gap, r, look = 0, angry = false){
  const lx = Math.cos(look) * r * 0.35, ly = Math.sin(look) * r * 0.35;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x - gap, y, r, 0, Math.PI * 2);
  ctx.arc(x + gap, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1D2430';
  ctx.beginPath();
  ctx.arc(x - gap + lx, y + ly, r * 0.5, 0, Math.PI * 2);
  ctx.arc(x + gap + lx, y + ly, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
  if(angry){
    ctx.strokeStyle = '#1D2430';
    ctx.lineWidth = r * 0.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - gap - r, y - r * 1.4); ctx.lineTo(x - gap + r * 0.7, y - r * 0.9);
    ctx.moveTo(x + gap + r, y - r * 1.4); ctx.lineTo(x + gap - r * 0.7, y - r * 0.9);
    ctx.stroke();
  }
}

/* ---- The sea friends ---- */
function drawTower(ctx, tw, g, u, t, building){
  const p = g.pads[tw.pad];
  const d = TOWERS[tw.kind];
  const drop = tw.drop || 0, kick = tw.kick || 0, hop = tw.hop || 0;
  const pop = drop > 0 ? 1 + Math.sin(drop * Math.PI) * 0.35 - drop * 0.3 : 1;
  const s = 5.6 * u * (1 + (tw.level - 1) * 0.1) * pop;
  const bob = Math.sin(t * 2 + tw.pad) * 0.5 * u - Math.abs(Math.sin(hop * Math.PI * 3)) * 3 * u * hop;
  const x = p.x * u, y = p.y * u + bob;
  const look = tw.look == null ? 0 : tw.look;
  // A sandy mound to stand on.
  ctx.fillStyle = 'rgba(120,85,40,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, p.y * u + s * 0.95, s * 1.05, s * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  if(tw.kind === 'octo'){
    const sq = 1 - kick * 0.2, st = 1 + kick * 0.15;
    ctx.strokeStyle = d.color;
    ctx.lineWidth = s * 0.26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for(let k = 0; k < 6; k++){
      const bx = x + (k - 2.5) * s * 0.28;
      const w1 = Math.sin(t * 3 + k * 1.3) * s * 0.25;
      ctx.moveTo(bx, y + s * 0.1);
      ctx.quadraticCurveTo(bx + (k - 2.5) * s * 0.2 + w1, y + s * 0.6, bx + (k - 2.5) * s * 0.3 - w1, y + s * 0.95);
    }
    ctx.stroke();
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(x, y - s * 0.3 + kick * s * 0.1, s * 0.82 * st, s * 0.78 * sq, 0, 0, Math.PI * 2);
    ctx.fill();
    // Spots.
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(x - s * 0.4, y - s * 0.7, s * 0.12, 0, Math.PI * 2);
    ctx.arc(x + s * 0.45, y - s * 0.55, s * 0.09, 0, Math.PI * 2);
    ctx.fill();
    eyePair(ctx, x, y - s * 0.38, s * 0.3, s * 0.2, look);
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = s * 0.08;
    ctx.beginPath();
    if(kick > 0.3){ ctx.arc(x, y + s * 0.02, s * 0.12, 0, Math.PI * 2); }
    else { ctx.arc(x, y - s * 0.12, s * 0.18, 0.2, Math.PI - 0.2); }
    ctx.stroke();
  } else if(tw.kind === 'puff'){
    const r = s * 0.72 * (1 + kick * 0.4);
    const yy = y - s * 0.2;
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = s * 0.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const n = 12;
    for(let k = 0; k < n; k++){
      const a = k / n * Math.PI * 2 + t * 0.4;
      const out = 1.18 + kick * 0.35;
      ctx.moveTo(x + Math.cos(a) * r * 0.95, yy + Math.sin(a) * r * 0.95);
      ctx.lineTo(x + Math.cos(a) * r * out, yy + Math.sin(a) * r * out);
    }
    ctx.stroke();
    // Fins, flapping.
    const flap = Math.sin(t * 9) * 0.3;
    ctx.fillStyle = '#FFAA2B';
    ctx.beginPath();
    ctx.ellipse(x - r * 1.05, yy + r * 0.2, r * 0.32, r * 0.18, -0.5 + flap, 0, Math.PI * 2);
    ctx.ellipse(x + r * 1.05, yy + r * 0.2, r * 0.32, r * 0.18, 0.5 - flap, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, x, yy, r, d.color);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.35, yy - r * 0.45, r * 0.28, r * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
    eyePair(ctx, x, yy - r * 0.15, r * 0.38, r * 0.24, look);
    circle(ctx, x, yy + r * 0.42, r * (kick > 0.3 ? 0.2 : 0.12), '#C2410C');
  } else if(tw.kind === 'clam'){
    const open = 0.12 + kick * 0.7 + Math.max(0, Math.sin(t * 1.3 + tw.pad)) * 0.08;
    const yy = y + s * 0.15;
    // The bottom shell.
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(x, yy, s, s * 0.6, 0, 0, Math.PI);
    ctx.fill();
    // The pearl inside, and a shine.
    circle(ctx, x, yy - s * 0.12, s * 0.32, '#FFFFFF');
    circle(ctx, x - s * 0.1, yy - s * 0.22, s * 0.1, '#E7D7F0');
    // The top shell, lifted open.
    const lift = open * s * 0.75;
    ctx.fillStyle = '#FFA3C0';
    ctx.beginPath();
    ctx.ellipse(x, yy - lift, s, s * 0.75, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    for(const k of [-0.55, 0, 0.55]){
      ctx.moveTo(x + k * s * 0.3, yy - lift - s * 0.08);
      ctx.lineTo(x + k * s, yy - lift - s * 0.55);
    }
    ctx.stroke();
    eyePair(ctx, x, yy - lift - s * 0.45, s * 0.38, s * 0.17, look);
  } else {
    const glow = kick;
    if(glow > 0.2) drawGlow(ctx, x, y - s * 0.7, s * 2.2, '#9CFFE6', glow * 0.6);
    const col = glow > 0.3 ? '#B6FFF0' : d.color;
    // An S of a body, swaying.
    const sw = Math.sin(t * 3 + tw.pad) * s * 0.3;
    ctx.strokeStyle = col;
    ctx.lineWidth = s * 0.42;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y + s * 0.85);
    ctx.bezierCurveTo(x + s * 0.9 + sw, y + s * 0.5, x - s * 0.9 - sw, y - s * 0.1, x + sw * 0.5, y - s * 0.75);
    ctx.stroke();
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = s * 0.1;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y + s * 0.85);
    ctx.bezierCurveTo(x + s * 0.9 + sw, y + s * 0.5, x - s * 0.9 - sw, y - s * 0.1, x + sw * 0.5, y - s * 0.75);
    ctx.setLineDash([s * 0.15, s * 0.3]);
    ctx.stroke();
    ctx.setLineDash([]);
    const hx = x + sw * 0.5, hy = y - s * 0.95;
    circle(ctx, hx, hy, s * 0.42, col);
    eyePair(ctx, hx, hy - s * 0.05, s * 0.18, s * 0.14, look);
    if(glow > 0.2){
      ctx.strokeStyle = '#FFE45C';
      ctx.lineWidth = s * 0.09;
      ctx.beginPath();
      for(const a of [-0.9, 0, 0.9]){
        const ax = hx + Math.cos(a - Math.PI / 2) * s * 0.6, ay = hy + Math.sin(a - Math.PI / 2) * s * 0.6;
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + Math.cos(a - Math.PI / 2) * s * 0.35 + s * 0.1, ay + Math.sin(a - Math.PI / 2) * s * 0.35);
      }
      ctx.stroke();
    }
  }
  // Its level: a star for each.
  if(tw.level > 1 || building){
    ctx.fillStyle = '#FFE45C';
    ctx.strokeStyle = 'rgba(60,40,0,0.6)';
    ctx.lineWidth = 0.25 * u;
    for(let k = 0; k < tw.level; k++){
      const sx = x + (k - (tw.level - 1) / 2) * 2.4 * u, sy = p.y * u + s * 1.25;
      star(ctx, sx, sy, 1.05 * u);
    }
  }
}
function star(ctx, x, y, r){
  ctx.beginPath();
  for(let k = 0; k < 10; k++){
    const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if(k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/* ---- The sea baddies ---- */
function drawFoe(ctx, e, u){
  const f = FOES[e.kind];
  let k = 1;
  if(e.dead) k = Math.max(0, e.gone / 0.25);   // gone runs 0.25 -> 0 as it pops
  const s = f.size * u * (e.dead ? 1 + (1 - k) * 0.6 : 1);
  if(k <= 0) return;
  const x = e.x * u, y = e.y * u, dir = e.face, t = e.phase;
  ctx.globalAlpha = k;
  const flash = e.flash > 0;
  if(e.kind === 'crab'){
    const col = flash ? '#FFFFFF' : '#F25C54';
    ctx.strokeStyle = '#B32D25';
    ctx.lineWidth = s * 0.14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for(let side = -1; side <= 1; side += 2){
      for(let l = 0; l < 3; l++){
        const kx = x + side * s * (0.55 + l * 0.18), ky = y + s * 0.2;
        const w1 = Math.sin(t * 16 + l * 2 + side) * s * 0.2;
        ctx.moveTo(kx, ky);
        ctx.lineTo(kx + side * s * 0.4, ky + s * 0.5 + w1);
      }
    }
    // Eye stalks.
    ctx.moveTo(x - s * 0.3, y - s * 0.3); ctx.lineTo(x - s * 0.35, y - s * 0.85);
    ctx.moveTo(x + s * 0.3, y - s * 0.3); ctx.lineTo(x + s * 0.35, y - s * 0.85);
    ctx.stroke();
    const snap = Math.abs(Math.sin(t * 6)) * 0.25;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.85, s * 0.58, 0, 0, Math.PI * 2);
    ctx.moveTo(x - s * 1.05 + s * 0.38, y - s * 0.55);
    ctx.arc(x - s * 1.05, y - s * 0.55, s * 0.38 * (1 + snap), 0, Math.PI * 2);
    ctx.moveTo(x + s * 1.05 + s * 0.38, y - s * 0.55);
    ctx.arc(x + s * 1.05, y - s * 0.55, s * 0.38 * (1 + snap), 0, Math.PI * 2);
    ctx.fill();
    eyePair(ctx, x, y - s * 0.9, s * 0.35, s * 0.2, dir > 0 ? 0 : Math.PI, true);
  } else if(e.kind === 'jelly'){
    const col = flash ? '#FFFFFF' : '#FF8AD8';
    const pulse = 1 + Math.sin(t * 5) * 0.1;
    ctx.strokeStyle = col;
    ctx.lineWidth = s * 0.16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for(let j = -2; j <= 2; j++){
      const tx = x + j * s * 0.32;
      ctx.moveTo(tx, y + s * 0.1);
      ctx.quadraticCurveTo(tx + Math.sin(t * 4 + j) * s * 0.3, y + s * 0.7, tx - Math.sin(t * 4 + j) * s * 0.2, y + s * 1.3);
    }
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, y + s * 0.15, s * 1.05 * pulse, s * 1.0 / pulse, 0, Math.PI, 0);
    ctx.fill();
    eyePair(ctx, x, y - s * 0.3, s * 0.32, s * 0.18, dir > 0 ? 0 : Math.PI, true);
  } else if(e.kind === 'angler'){
    const col = flash ? '#FFFFFF' : '#5B3F8C';
    const bob = Math.sin(t * 3) * s * 0.1;
    const yy = y + bob;
    // The lure on its stalk, glowing.
    const lx = x + dir * s * 1.1, ly = yy - s * 1.35 + Math.sin(t * 4) * s * 0.15;
    ctx.strokeStyle = '#3A2A5C';
    ctx.lineWidth = s * 0.1;
    ctx.beginPath();
    ctx.moveTo(x, yy - s * 0.85);
    ctx.quadraticCurveTo(x + dir * s * 0.4, yy - s * 1.7, lx, ly);
    ctx.stroke();
    drawGlow(ctx, lx, ly, s * 1.2, '#FFF27A', 0.55);
    circle(ctx, lx, ly, s * 0.22, '#FFF27A');
    // Tail and body.
    ctx.fillStyle = col;
    ctx.beginPath();
    const tw1 = Math.sin(t * 8) * s * 0.25;
    ctx.moveTo(x - dir * s * 0.8, yy);
    ctx.lineTo(x - dir * s * 1.45, yy - s * 0.55 + tw1);
    ctx.lineTo(x - dir * s * 1.45, yy + s * 0.55 + tw1);
    ctx.closePath();
    ctx.moveTo(x + s * 0.95, yy);
    ctx.arc(x, yy, s * 0.95, 0, Math.PI * 2);
    ctx.fill();
    // A big toothy grin.
    ctx.fillStyle = '#1D1430';
    ctx.beginPath();
    ctx.ellipse(x + dir * s * 0.35, yy + s * 0.3, s * 0.5, s * 0.28, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    for(const o of [0.05, 0.35, 0.65]){
      const tx = x + dir * s * o;
      ctx.moveTo(tx - s * 0.08, yy + s * 0.3); ctx.lineTo(tx, yy + s * 0.5); ctx.lineTo(tx + s * 0.08, yy + s * 0.3);
    }
    ctx.fill();
    eyePair(ctx, x + dir * s * 0.3, yy - s * 0.25, 0, s * 0.26, dir > 0 ? 0 : Math.PI, false);
  } else {
    const col = flash ? '#FFFFFF' : '#7A8CA3';
    const sway = Math.sin(t * 6) * s * 0.2;
    // Tail fin, fin on top, body, belly.
    ctx.fillStyle = flash ? '#FFFFFF' : '#5E6F86';
    ctx.beginPath();
    ctx.moveTo(x - dir * s * 1.4, y);
    ctx.lineTo(x - dir * s * 2.1, y - s * 0.8 + sway);
    ctx.lineTo(x - dir * s * 1.9, y + sway * 0.3);
    ctx.lineTo(x - dir * s * 2.1, y + s * 0.7 + sway);
    ctx.closePath();
    ctx.moveTo(x - dir * s * 0.2, y - s * 0.55);
    ctx.lineTo(x + dir * s * 0.25, y - s * 1.35);
    ctx.lineTo(x + dir * s * 0.55, y - s * 0.5);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, y, s * 1.6, s * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#FFFFFF' : '#DCE5EE';
    ctx.beginPath();
    ctx.ellipse(x + dir * s * 0.2, y + s * 0.3, s * 1.2, s * 0.32, 0, 0, Math.PI);
    ctx.fill();
    // Teeth.
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#2B3442';
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    const mx = x + dir * s * 0.9, my = y + s * 0.2;
    ctx.moveTo(mx - dir * s * 0.5, my);
    for(let j = 0; j < 4; j++){
      ctx.lineTo(mx - dir * s * (0.5 - j * 0.14 - 0.07), my + s * 0.16);
      ctx.lineTo(mx - dir * s * (0.5 - (j + 1) * 0.14), my);
    }
    ctx.fill();
    ctx.stroke();
    eyePair(ctx, x + dir * s * 0.95, y - s * 0.22, 0, s * 0.17, dir > 0 ? 0 : Math.PI, true);
  }
  // Inked: a purple drip.
  if(e.slow > 0 && !e.dead){
    ctx.fillStyle = 'rgba(91,51,196,0.55)';
    ctx.beginPath();
    ctx.ellipse(x - s * 0.2, y - s * 0.1, s * 0.45, s * 0.3, 0.3, 0, Math.PI * 2);
    ctx.arc(x + s * 0.35, y + s * 0.35, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  // Health, once hurt.
  if(!e.dead && e.hp < e.max){
    const bw = s * 1.8, bx = x - bw / 2, by = y - s * (e.kind === 'shark' ? 1.7 : 1.55);
    ctx.fillStyle = 'rgba(10,20,40,0.6)';
    ctx.fillRect(bx, by, bw, s * 0.22);
    const k2 = Math.max(0, e.hp / e.max);
    ctx.fillStyle = k2 > 0.5 ? '#7CFF8A' : k2 > 0.25 ? '#FFD34D' : '#FF6B6B';
    ctx.fillRect(bx, by, bw * k2, s * 0.22);
  }
  ctx.globalAlpha = 1;
}

/* ---- The castle ---- */
function drawCastle(ctx, g, u, t, color, shake){
  const c = g.castle;
  const s = 8.5 * u;
  const sx = shake > 0 ? Math.sin(shake * 60) * shake * 2.2 * u : 0;
  const x = c.x * u + s * 0.75 + sx, base = c.y * u + s * 0.9;
  drawGlow(ctx, x, base - s * 1.2, s * 2.4, '#FFE680', 0.35);
  const wall = shake > 0 ? '#FF8A80' : '#FF9E80', dark = '#E0705A';
  ctx.fillStyle = wall;
  // Two side towers and the keep, with their battlements.
  const block = (bx, by, bw, bh) => {
    ctx.fillRect(bx, by, bw, bh);
    const n = 3, cw = bw / (n * 2 - 1);
    for(let k = 0; k < n; k++) ctx.fillRect(bx + k * cw * 2, by - cw * 0.9, cw, cw * 0.9);
  };
  block(x - s * 1.05, base - s * 1.6, s * 0.6, s * 1.6);
  block(x + s * 0.45, base - s * 1.6, s * 0.6, s * 1.6);
  block(x - s * 0.5, base - s * 2.1, s * 1.0, s * 2.1);
  // Shells and the door (where the path ends).
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(x - s * 0.75, base - s * 1.1, s * 0.12, 0, Math.PI * 2);
  ctx.arc(x + s * 0.75, base - s * 1.1, s * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5A2E2A';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.3, base);
  ctx.lineTo(x - s * 0.3, base - s * 0.55);
  ctx.arc(x, base - s * 0.55, s * 0.3, Math.PI, 0);
  ctx.lineTo(x + s * 0.3, base);
  ctx.fill();
  circle(ctx, x, base - s * 1.45, s * 0.18, '#7FE8FF');
  // The team's flag, waving.
  const px = x, py = base - s * 2.1 - s * 0.55;
  ctx.strokeStyle = '#5A2E2A';
  ctx.lineWidth = s * 0.07;
  ctx.beginPath();
  ctx.moveTo(px, base - s * 2.1);
  ctx.lineTo(px, py - s * 0.75);
  ctx.stroke();
  const wave = Math.sin(t * 5) * s * 0.12;
  ctx.fillStyle = color || '#FFE45C';
  ctx.beginPath();
  ctx.moveTo(px, py - s * 0.75);
  ctx.quadraticCurveTo(px + s * 0.4, py - s * 0.75 + wave, px + s * 0.85, py - s * 0.45 + wave);
  ctx.quadraticCurveTo(px + s * 0.4, py - s * 0.2 - wave, px, py - s * 0.18);
  ctx.fill();
}

// Two little fish swimming past in the background.
function drawBackFish(ctx, u, t, w){
  ctx.fillStyle = 'rgba(10,50,100,0.35)';
  ctx.beginPath();
  for(const [sp, y, sz, off] of [[0.035, 6, 1.2, 0], [0.025, 16, 0.9, 0.5], [0.03, 40, 0.8, 0.25]]){
    const x = (((t * sp + off) % 1.2) - 0.1) * w, r = 2 * u * sz, yy = y * u + Math.sin(t * 2 + off * 9) * u;
    ctx.moveTo(x + r * 1.6, yy);
    ctx.ellipse(x, yy, r * 1.6, r, 0, 0, Math.PI * 2);
    ctx.moveTo(x - r * 1.4, yy);
    ctx.lineTo(x - r * 2.6, yy - r);
    ctx.lineTo(x - r * 2.6, yy + r);
  }
  ctx.fill();
}

function drawPads(ctx, g, u, t, towers){
  const used = new Set(towers.map(tw => tw.pad));
  const pick = TOWERS[state.reefPick] || TOWERS.octo;
  const pulse = 0.5 + Math.sin(t * 4) * 0.5;
  g.pads.forEach((p, i) => {
    if(used.has(i)) return;
    ctx.fillStyle = `rgba(255,255,255,${0.12 + pulse * 0.12})`;
    ctx.beginPath();
    ctx.ellipse(p.x * u, p.y * u + 3 * u, 5.4 * u, 2.6 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pick.color;
    ctx.globalAlpha = 0.55 + pulse * 0.45;
    ctx.lineWidth = 0.55 * u;
    ctx.setLineDash([1.6 * u, 1.2 * u]);
    ctx.beginPath();
    ctx.arc(p.x * u, p.y * u, (5 + pulse * 0.6) * u, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    // A plus in the middle.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 0.7 * u;
    ctx.beginPath();
    ctx.moveTo(p.x * u - 1.4 * u, p.y * u); ctx.lineTo(p.x * u + 1.4 * u, p.y * u);
    ctx.moveTo(p.x * u, p.y * u - 1.4 * u); ctx.lineTo(p.x * u, p.y * u + 1.4 * u);
    ctx.stroke();
  });
  // The built ones' reach, faintly.
  ctx.lineWidth = 0.3 * u;
  for(const tw of towers){
    const p = g.pads[tw.pad];
    ctx.strokeStyle = `${TOWERS[tw.kind].color}88`;
    ctx.beginPath();
    ctx.arc(p.x * u, p.y * u, stats(tw).range * u, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawShots(ctx, r, u){
  for(const sh of r.shots){
    if(sh.kind === 'ink'){
      circle(ctx, sh.x * u, sh.y * u, 1.1 * u, '#5B33C4');
      circle(ctx, sh.x * u - 0.3 * u, sh.y * u - 0.3 * u, 0.4 * u, '#B79CFF');
    } else {
      circle(ctx, sh.x * u, sh.y * u, 1.2 * u, '#FFFFFF');
      circle(ctx, sh.x * u - 0.35 * u, sh.y * u - 0.35 * u, 0.4 * u, '#FFD1E3');
    }
  }
  for(const ring of r.rings){
    const k = 1 - ring.life / 0.35;
    ctx.strokeStyle = `rgba(255,200,61,${1 - k})`;
    ctx.lineWidth = 0.8 * u;
    ctx.beginPath();
    ctx.arc(ring.x * u, ring.y * u, ring.max * k * u, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for(const z of r.zaps){
    ctx.globalAlpha = Math.min(1, z.life / 0.12);
    for(const [w, col] of [[0.9, '#9CFFE6'], [0.35, '#FFFFFF']]){
      ctx.strokeStyle = col;
      ctx.lineWidth = w * u;
      ctx.beginPath();
      for(let i = 1; i < z.pts.length; i++){
        const a = z.pts[i - 1], b = z.pts[i];
        ctx.moveTo(a.x * u, a.y * u);
        for(let k = 1; k <= 4; k++){
          const f = k / 5, j = Math.sin(z.seed + i * 3 + k * 2.1) * 1.6;
          ctx.lineTo((a.x + (b.x - a.x) * f + j) * u, (a.y + (b.y - a.y) * f - j) * u);
        }
        ctx.lineTo(b.x * u, b.y * u);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawScene(ctx, canvas, g, u, t, towers, r){
  drawSea(ctx, canvas);
  const w = canvas.width;
  drawBackFish(ctx, u, t, w);
  drawWeed(ctx, u, t, w);
  drawCaveEyes(ctx, g, u, t);
  const building = state.reefPhase === 'build' || state.reefPhase === 'wave';
  if(building) drawPads(ctx, g, u, t, towers);
  drawCastle(ctx, g, u, t, team() ? team().color : null, r ? r.castleShake : 0);
  if(r){
    const foes = r.foes.slice().sort((a, b) => a.y - b.y);
    for(const e of foes) drawFoe(ctx, e, u);
  }
  const ordered = towers.slice().sort((a, b) => g.pads[a.pad].y - g.pads[b.pad].y);
  for(const tw of ordered) drawTower(ctx, tw, g, u, t, building);
  if(r) drawShots(ctx, r, u);
  drawBubbles(ctx, u, w);
}

function draw(){
  const canvas = resizer.getCanvas();
  const ctx = resizer.getContext();
  const r = round;
  if(!canvas || !ctx || !canvas.width || !r) return;
  const u = canvas.height / 100;
  drawScene(ctx, canvas, r.g, u, r.t, team().towers, r);
  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x * u, p.y * u, p.size * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawFloats(ctx, u);
  drawBannerText(ctx, canvas, u);
}
function drawFloats(ctx, u){
  const r = round;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for(const f of r.floats){
    f.life -= 1 / 60;
    f.y -= 0.12;
    ctx.globalAlpha = Math.min(1, Math.max(0, f.life) * 3);
    ctx.font = `900 ${Math.round(f.size * u)}px Nunito, Arial, sans-serif`;
    ctx.strokeStyle = 'rgba(10,20,50,0.85)';
    ctx.lineWidth = f.size * u * 0.2;
    ctx.strokeText(f.text, f.x * u, f.y * u);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x * u, f.y * u);
  }
  ctx.globalAlpha = 1;
  r.floats = r.floats.filter(f => f.life > 0);
}
function drawBannerText(ctx, canvas, u){
  const b = round.banner;
  if(!b) return;
  b.life -= 1 / 60;
  if(b.life <= 0){ round.banner = null; return; }
  const k = b.life / b.max;
  const pop = 1 + Math.max(0, k - 0.85) * 2;
  ctx.globalAlpha = Math.min(1, b.life * 4);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(7.5 * u * pop)}px Nunito, Arial, sans-serif`;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(5,20,50,0.85)';
  ctx.lineWidth = 1.8 * u;
  ctx.strokeText(b.text, canvas.width / 2, 44 * u);
  ctx.fillStyle = b.color;
  ctx.fillText(b.text, canvas.width / 2, 44 * u);
  ctx.globalAlpha = 1;
}

// Between turns: the next team's reef, still.
function renderIdle(){
  const canvas = resizer.getCanvas();
  const ctx = resizer.getContext();
  if(!canvas || !ctx || !canvas.width) return;
  const g = geometry(worldWidth());
  const t = team();
  drawScene(ctx, canvas, g, canvas.height / 100, 1.2, t ? t.towers : [], null);
}

/* ---- Test hooks (nothing in the app calls these) ---- */
export function debugReef(){
  const r = round, t = team();
  return {
    phase: state.reefPhase, pearls: t ? t.pearls : 0, towers: t ? t.towers.map(({ pad, kind, level }) => ({ pad, kind, level })) : [],
    score: r ? r.score : 0, wave: r ? r.wave : waveNumber(), stopped: r ? r.stopped : 0, leaks: r ? r.leaks : 0,
    spawned: r ? r.spawned : 0, total: r ? r.queue.length : 0, alive: r ? r.foes.filter(e => !e.dead).length : 0,
    pads: r ? r.g.pads.length : PADS.length, low: isLowQuality()
  };
}
export function debugReefBuild(pad, kind){
  if(kind) state.reefPick = kind;
  return tapPad(pad);
}
// Runs the game `seconds` ahead, in small steps.
export function debugReefSkip(seconds){
  for(let k = 0; k < seconds * 20 && round && state.reefPhase !== 'cheer'; k++) step(0.05);
}

document.getElementById('reefBackBtn').addEventListener('click', () => goToStage(41));
document.getElementById('reefNextStageBtn').addEventListener('click', () => goToStage(43));
