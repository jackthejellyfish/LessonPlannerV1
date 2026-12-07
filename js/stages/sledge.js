import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { startGameMusic } from '../music.js';
import { beep, sfxRisingChime, sfxImpact, sfxWhoosh, sfxIncorrect } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { characterRows } from '../characterPicker.js';
import { DANCE_CHARS, drawOutfit } from '../danceCharacters.js';
import { ZOMBIE_QUESTIONS, bankOf } from '../content/stage17-zombies.js';
import { createCanvasResizer } from '../canvasGame.js';
import { drawGlow } from '../canvasGlow.js';
import { stepParticles, frameFactor } from '../canvasEffects.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { createTimerHud, setTimerFill } from '../hud.js';
import { particleCount, noteFrame } from '../quality.js';
import { LEVELS, W, H, STEP, SLED_R, STAR_R, MINI_R, buildLevel, createRun, stepRun, starAt, inkOf, extendLine, inNoDraw, solutionLines } from '../sledgeSim.js';

/* =========================================================
   STAGE 25 — JELLY SLEDGE (added 2026-12-04)
   "Line rider: each level has a different star to catch; the user must
   draw a line for a sledge to go down. They must use their line to get
   to the star but are limited by the line length, so they have to make
   their sledge do jumps and such."

   A team answers a question (the review mix), then has a minute to get
   Jack's sledge to the level's star. They draw lines on the board (a
   finger, or the mouse), then press Go: the sledge sets off down its
   ledge and slides along whatever it lands on. There's only so much
   ink, never enough for a line all the way, so the line has to throw
   the sledge: ramps, jumps, a bounce off a spring. Some places can't be
   drawn on (the sea, the steam, the sky by the tree). A miss is fine:
   the lines stay, change them and go again.

   Eight levels, each with its own star: a gold star, a starfish, a
   star-shaped cookie, a shooting star, a star fruit, a sheriff's
   badge, the star on top of a tree and the North Star.

   Points: the star +8; ink left over +1 to +3; first go +2; each
   little star on the way +1 (once each).

   The physics and the levels are in js/sledgeSim.js, which also holds
   a solution for every level; the tests run them.

   Performance: the level (scenery, solids, spikes, springs, the boxes
   that can't be drawn in) is drawn once per size and level. Per frame:
   the lines (one path), the stars, the sledge and a few particles.
========================================================= */
const TURN_S = 60;
const STAR_POINTS = 8, FIRST_GO_POINTS = 2, MINI_POINTS = 1;
const inkBonus = (left) => left >= 0.5 ? 3 : left >= 0.25 ? 2 : 1;
const MAX_STEPS = 24;            // physics steps a frame, at most
const INK = '#2A2F3A';
const JACK_BELL = '#B7A4E6', JACK_LIGHT = '#D6CAF6', JACK_TENTACLE = '#A996D8';
const DIFF_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const FAIL_WORDS = { spikes: 'Ouch! Try again', fell: 'Missed! Try again', stuck: 'Stuck! Try again' };

/* ---- Each level's look ----
   line: the colour the class draws in; hazard: how spikes look along
   the ground (water, a hot hob, or spikes). */
const THEMES = {
  hills: { sky: ['#8FD3FF', '#E8F7FF'], far: '#D3E8F8', solid: '#F4FAFF', edge: '#6F98C2', line: '#1E3A6E', hazard: 'spikes', deco: 'hills' },
  beach: { sky: ['#5EC4F5', '#D2F1FF'], far: '#7FD3E8', solid: '#F2D48E', edge: '#C99A52', line: '#1E3A6E', hazard: 'water', deco: 'sun' },
  kitchen: { sky: ['#FFF1D6', '#FFE3B3'], far: '#F5DDB0', solid: '#C98F55', edge: '#8C5E34', line: '#1E3A6E', hazard: 'hob', deco: 'tiles' },
  night: { sky: ['#0E1A3A', '#2B3F7A'], far: '#22335F', solid: '#55648A', edge: '#2D3854', line: '#FFFFFF', hazard: 'spikes', deco: 'stars' },
  jungle: { sky: ['#8FD9A8', '#E3F7D6'], far: '#6CC08A', solid: '#7A5A3A', edge: '#4F3A24', line: '#1E3A6E', hazard: 'water', deco: 'leaves' },
  desert: { sky: ['#FFB46B', '#FFE7B8'], far: '#F2A36A', solid: '#D9874E', edge: '#A65A2E', line: '#2A1A10', hazard: 'spikes', deco: 'sun' },
  forest: { sky: ['#1C2B52', '#4E5F96'], far: '#2E3E6E', solid: '#F4FAFF', edge: '#9FB3D6', line: '#FFE27A', hazard: 'spikes', deco: 'stars' },
  arctic: { sky: ['#0B1F3A', '#21507A'], far: '#163A5E', solid: '#DDF2FF', edge: '#8FC2E8', line: '#FFFFFF', hazard: 'water', deco: 'aurora' }
};

/* =========================================================
   SETUP / TEAMS
========================================================= */
let sledRowColors = [];

renderGameIntro('sledSetup', {
  prefix: 'sled',
  title: 'Jelly Sledge',
  steps: [
    'One team answers a question.',
    'Draw lines on the board for Jack\'s sledge, then press Go! It slides down whatever it lands on.',
    'Get it to the star! There isn\'t enough ink for a line all the way, so make ramps and jumps. Missed? Change your lines and go again.'
  ],
  scoring: [
    { swatch: '<span class="sled-legend-swatch star"></span>', label: 'Reach the star', points: '+8' },
    { swatch: '<span class="sled-legend-swatch ink"></span>', label: 'Ink left over', points: '+1 to +3', tone: 'bonus' },
    { swatch: '<span class="sled-legend-swatch first">1</span>', label: 'Star on the first go', points: '+2', tone: 'bonus' },
    { swatch: '<span class="sled-legend-swatch mini"></span>', label: 'Little star on the way', points: '+1', tone: 'bonus' }
  ],
  tip: 'You can\'t draw in the striped boxes. Red springs throw the sledge up high!'
});

// Each team picks its sledger, in place of a colour (2026-12-07,
// "characters over colours"): the Jelly Dance crew, each in its own
// colour and outfit (js/danceCharacters.js); a scarf each to tell them
// apart at speed. The jelly's colour is the team's.
const SCARVES = ['#E8473C', '#7B2FBE', '#E8366F', '#1C64D6', '#2F9E44', '#E8473C', '#F59F00', '#0E9594'];
function sledChar(color){
  const k = Math.max(0, DANCE_CHARS.findIndex(c => c.color === color));
  return Object.assign({ scarf: SCARVES[k] }, DANCE_CHARS[k]);
}
const sledCharRows = characterRows({
  containerId: 'sledTeamInputs', rowColors: sledRowColors, chars: DANCE_CHARS, title: 'Pick your sledger!',
  draw: (ctx, w, h, ch) => {
    const k = w / 9;
    ctx.save();
    ctx.translate(w * 0.56, h * 0.7);
    ctx.scale(k, k);
    drawSledge(ctx, 0, 0, 0, ch.color, 0, false, 1.2);
    ctx.restore();
  }
});
export function renderSledTeamInputs(count){
  renderTeamSetupRows('sledTeamInputs', 'sledAddTeamBtn', count, sledRowColors, renderSledTeamInputs);
  sledCharRows.decorate();
}
renderSledTeamInputs(2);
wireAddTeamButton('sledTeamInputs', 'sledAddTeamBtn', renderSledTeamInputs);

document.getElementById('sledStartBtn').addEventListener('click', () => {
  sledCharRows.close();
  state.sledTeams = readTeamsFromSetup('sled', sledRowColors);
  state.sledCurrentTeam = 0;
  state.sledTurnsPlayed = 0;
  state.sledLevel = 0;
  state.sledQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds('sled', state.sledTeams.length));
  showGameScreen('sled');
  renderSledScoreboard();
  renderSledTurnBanner();
  resizeSledCanvas();
  syncLevelPicker();
  renderSledIdle();
});

function renderSledScoreboard(){
  renderTeamScoreboard('sledTeamList', state.sledTeams, state.sledCurrentTeam);
}
function renderSledTurnBanner(){
  renderTurnBanner('sled', state.sledTeams[state.sledCurrentTeam], state.sledTurnsPlayed + 1);
}

/* ---- The teacher's level picker (shown between turns) ---- */
const levelPicker = document.getElementById('sledLevels');
levelPicker.insertAdjacentHTML('beforeend', LEVELS.map((lv, i) =>
  `<button type="button" class="lvl-${lv.diff}" data-level="${i}" title="${lv.name} (${DIFF_NAMES[lv.diff]})">${i + 1}</button>`).join(''));
function syncLevelPicker(){
  levelPicker.querySelectorAll('[data-level]').forEach(btn => {
    const on = Number(btn.dataset.level) === state.sledLevel;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
levelPicker.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-level]');
  if(!btn || state.sledRoundActive) return;
  state.sledLevel = Number(btn.dataset.level);
  syncLevelPicker();
  renderSledIdle();
});

/* =========================================================
   QUESTION + TURN FLOW
========================================================= */
document.getElementById('sledBeginTurnBtn').addEventListener('click', async () => {
  document.getElementById('sledBeginTurnBtn').disabled = true;
  const q = state.sledQuestionOrder[state.sledTurnsPlayed];
  await askTeamQuestion(q, bankOf(q), state.sledTurnsPlayed);
  startSledRound();
});

/* =========================================================
   CANVAS + LEVEL
========================================================= */
const sledCanvasResizer = createCanvasResizer('sledCanvas', 'sledPlayArea', () => {
  if(!state.sledRoundActive) renderSledIdle();
}, { contextAttributes: { alpha: false }, maxBufferWidth: 1024 });
function resizeSledCanvas(){ sledCanvasResizer.resize(); }
export function ensureSledLayout(){
  if(state.sledTeams.length > 0){ resizeSledCanvas(); renderSledIdle(); }
}

let level = null;   // { index, lv (the sim's), def, theme, layer (the drawn level) }
function loadLevel(i){
  if(level && level.index === i) return level;
  const lv = buildLevel(LEVELS[i]);
  level = { index: i, lv, def: lv.def, theme: THEMES[lv.def.theme], layer: null, lw: 0, lh: 0 };
  return level;
}
// The world fits the canvas, the same shape on every screen; what's
// left over is a dark frame.
function fit(canvas){
  const k = Math.min(canvas.width / W, canvas.height / H);
  return { k, ox: (canvas.width - W * k) / 2, oy: (canvas.height - H * k) / 2 };
}

/* =========================================================
   THE TURN
========================================================= */
let game = null;
let particles = [];

function newGame(idle){
  const L = loadLevel(state.sledLevel);
  return {
    idle, L, mode: 'draw', lines: [], drawing: null, run: null, goes: 0,
    minis: new Set(), score: 0, banner: null, resetAt: 0, endAt: 0, won: false, timeUp: false,
    acc: 0, color: currentColor(), startAt: performance.now()
  };
}
function currentColor(){
  const team = state.sledTeams[state.sledCurrentTeam];
  return team ? team.color : '#5C8A82';
}
const inkUsed = () => inkOf(game.lines) + (game.drawing ? inkOf([game.drawing]) : 0);
const inkLeft = () => Math.max(0, game.L.def.ink - inkUsed());

function startSledRound(){
  cancelSledRound();
  startGameMusic('sled');
  resizeSledCanvas();
  game = newGame(false);
  particles = [];
  state.sledRoundActive = true;
  state.sledScore = 0;
  document.getElementById('sledScoreDisplay').textContent = '0';
  document.getElementById('sledPlayArea').classList.remove('idle');
  document.getElementById('sledHint').classList.remove('hidden');
  syncTools();

  document.getElementById('sledTimeDisplay').textContent = String(TURN_S);
  setTimerFill(document.getElementById('sledTimerFill'), 1);
  const updateTimerHud = createTimerHud(document.getElementById('sledTimeDisplay'), document.getElementById('sledTimerFill'), TURN_S);
  let last = performance.now();

  function tick(now){
    const dtMs = Math.min(50, now - last);
    noteFrame();
    last = now;
    if(game.mode === 'run'){
      game.acc += dtMs / 1000;
      let n = 0;
      while(game.acc >= STEP && n < MAX_STEPS && game.mode === 'run'){
        handle(stepRun(game.run), now);
        game.acc -= STEP;
        n++;
      }
      if(n === MAX_STEPS) game.acc = 0;
      trail();
    }
    if(game.mode === 'missed' && now >= game.resetAt) backToDrawing();
    stepParticles(particles, frameFactor(dtMs), { gravity: 0.012, dragX: 0.97, dragY: 0.97 });
    renderSledCanvas(now);
    const clock = (now - game.startAt) / 1000;
    if(!game.endAt) updateTimerHud(Math.max(0, TURN_S - clock));
    if(clock > 8 && !game.hintGone){ game.hintGone = true; document.getElementById('sledHint').classList.add('hidden'); }
    if(!game.endAt && clock >= TURN_S) timeUp(now);
    if(game.endAt && now >= game.endAt){ finishSledRound(); return; }
    state.sledRoundRAF = requestAnimationFrame(tick);
  }
  state.sledRoundRAF = requestAnimationFrame(tick);
}

function go(){
  if(!game || game.idle || game.endAt) return;
  if(game.mode === 'run' || game.mode === 'missed'){ backToDrawing(); return; }
  endLine();
  game.goes++;
  game.run = createRun(game.L.lv, game.lines);
  game.mode = 'run';
  game.acc = 0;
  game.banner = null;
  sfxWhoosh({ intensity: 0.6 });
  syncTools();
}

function backToDrawing(){
  game.mode = 'draw';
  game.run = null;
  syncTools();
}

function handle(events, now){
  for(const e of events){
    switch(e.type){
      case 'mini':
        if(game.minis.has(e.i)) break;
        game.minis.add(e.i);
        addScore(MINI_POINTS);
        sparkle(e.x, e.y, '#BDF2FF', 10);
        sfxRisingChime([1175, 1568], { duration: 0.1, volume: 0.1 });
        break;
      case 'spring':
        beep(300, 0.22, 'sine', 0.12);
        beep(620, 0.16, 'sine', 0.08, 0.05);
        break;
      case 'land':
        puff(e.x, e.y + SLED_R, Math.min(10, Math.round(e.hard / 4)));
        if(e.hard > 24) sfxImpact(0.25);
        break;
      case 'star': {
        game.mode = 'won';
        game.won = true;
        const left = inkLeft() / game.L.def.ink;
        const bonus = inkBonus(left), first = game.goes === 1 ? FIRST_GO_POINTS : 0;
        addScore(STAR_POINTS + bonus + first);
        game.banner = { text: 'GOT IT!', sub: `+${STAR_POINTS} star · +${bonus} ink left${first ? ` · +${first} first go` : ''}`, at: now, color: '#FFD21A', big: true };
        sparkle(e.x, e.y, '#FFD21A', 26);
        sparkle(e.x, e.y, '#FFFFFF', 12);
        sfxRisingChime([784, 988, 1175, 1568], { duration: 0.18 });
        game.endAt = now + 2600;
        syncTools();
        break;
      }
      case 'fail':
        game.mode = 'missed';
        game.resetAt = now + 1100;
        game.banner = { text: FAIL_WORDS[e.why] || 'Try again', at: now, color: '#FFFFFF' };
        if(e.why === 'spikes') sfxImpact(0.5);
        else sfxIncorrect();
        puff(game.run.x, game.run.y, 8);
        syncTools();
        break;
    }
  }
}

function timeUp(now){
  if(game.endAt) return;
  game.timeUp = true;
  endLine();
  game.mode = game.mode === 'run' ? 'missed' : game.mode;
  game.banner = { text: 'TIME!', sub: game.minis.size ? `${game.minis.size} little star${game.minis.size === 1 ? '' : 's'}` : 'So close!', at: now, color: '#FFFFFF', big: true };
  beep(523, 0.35, 'triangle', 0.1);
  game.endAt = now + 1800;
  syncTools();
}

function addScore(n){
  game.score += n;
  state.sledScore = game.score;
  document.getElementById('sledScoreDisplay').textContent = String(game.score);
}

/* ---- Effects ---- */
function sparkle(x, y, color, n){
  const k = particleCount(n);
  for(let i = 0; i < k; i++){
    const a = Math.random() * Math.PI * 2, sp = 0.2 + Math.random() * 0.4;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: 0.8 + Math.random() * 0.8, alpha: 1, decay: 0.028, color });
  }
}
function puff(x, y, n){
  const k = particleCount(n);
  for(let i = 0; i < k; i++){
    particles.push({ x: x + (Math.random() - 0.5) * 3, y, vx: (Math.random() - 0.5) * 0.4, vy: -0.08 - Math.random() * 0.25,
      size: 0.8 + Math.random() * 0.9, alpha: 0.85, decay: 0.03, color: '#FFFFFF' });
  }
}
// Snow off the runners while it slides fast.
function trail(){
  const r = game.run;
  if(!r || !r.contact || Math.hypot(r.vx, r.vy) < 14 || Math.random() < 0.55) return;
  particles.push({ x: r.x - Math.cos(r.ang) * 1.4, y: r.y + SLED_R * 0.8, vx: -r.vx * 0.004, vy: -0.06 - Math.random() * 0.08,
    size: 0.6 + Math.random() * 0.6, alpha: 0.8, decay: 0.04, color: '#FFFFFF' });
}

/* ---- The tools: ink meter, Undo, Clear, Go ---- */
const inkFill = document.getElementById('sledInkFill');
const undoBtn = document.getElementById('sledUndoBtn');
const clearBtn = document.getElementById('sledClearBtn');
const goBtn = document.getElementById('sledGoBtn');
function syncTools(){
  if(!game) return;
  const left = inkLeft() / game.L.def.ink;
  inkFill.style.width = `${(left * 100).toFixed(1)}%`;
  inkFill.classList.toggle('low', left < 0.25 && left > 0.01);
  inkFill.classList.toggle('empty', left <= 0.01);
  const drawing = game.mode === 'draw' && !game.endAt;
  undoBtn.disabled = !drawing || !game.lines.length;
  clearBtn.disabled = !drawing || !game.lines.length;
  goBtn.disabled = !!game.endAt;
  const running = game.mode === 'run' || game.mode === 'missed';
  goBtn.textContent = running ? 'Stop' : 'Go!';
  goBtn.classList.toggle('stop', running);
  canvasEl.classList.toggle('drawing', drawing);
}
undoBtn.addEventListener('click', () => { if(game && game.mode === 'draw'){ game.lines.pop(); syncTools(); } });
clearBtn.addEventListener('click', () => { if(game && game.mode === 'draw'){ game.lines = []; syncTools(); } });
goBtn.addEventListener('click', go);

window.addEventListener('keydown', (e) => {
  if(!state.sledRoundActive || !game) return;
  const tag = e.target.tagName;
  if(tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = e.key.toLowerCase();
  if(k === ' ' || k === 'enter'){
    // Space on a focused button would click it as well: one Go only.
    e.preventDefault();
    if(!e.repeat) go();
  } else if((k === 'z' || k === 'backspace') && game.mode === 'draw'){
    e.preventDefault();
    game.lines.pop();
    syncTools();
  }
});

/* ---- Drawing on the board ---- */
const canvasEl = sledCanvasResizer.getCanvas();
let drawPointer = null;
function toWorld(e){
  const rect = canvasEl.getBoundingClientRect();
  const px = (e.clientX - rect.left) * canvasEl.width / rect.width;
  const py = (e.clientY - rect.top) * canvasEl.height / rect.height;
  const { k, ox, oy } = fit(canvasEl);
  return [(px - ox) / k, (py - oy) / k];
}
canvasEl.addEventListener('pointerdown', (e) => {
  if(!state.sledRoundActive || !game || game.mode !== 'draw' || game.endAt || drawPointer !== null) return;
  e.preventDefault();
  const [x, y] = toWorld(e);
  if(inNoDraw(game.L.def, x, y)){
    game.banner = { text: 'Not there!', sub: 'You can\'t draw in the striped boxes', at: performance.now(), color: '#FF8A8A' };
    beep(220, 0.12, 'square', 0.06);
    return;
  }
  if(inkLeft() < 1){
    game.banner = { text: 'Out of ink!', sub: 'Undo a line, or press Go', at: performance.now(), color: '#FFC83D' };
    beep(220, 0.12, 'square', 0.06);
    return;
  }
  drawPointer = e.pointerId;
  game.drawing = [];
  extendLine(game.L.def, game.drawing, x, y, inkLeft());
  try{ canvasEl.setPointerCapture(e.pointerId); }catch(err){ /* not supported */ }
});
canvasEl.addEventListener('pointermove', (e) => {
  if(e.pointerId !== drawPointer || !game || !game.drawing) return;
  const [x, y] = toWorld(e);
  // Ink left counts the line being drawn, minus itself.
  const left = game.L.def.ink - inkOf(game.lines) - inkOf([game.drawing]);
  if(!extendLine(game.L.def, game.drawing, x, y, left)){
    const out = left < 1.5;
    game.banner = out ? { text: 'Out of ink!', at: performance.now(), color: '#FFC83D' } : { text: 'Not there!', at: performance.now(), color: '#FF8A8A' };
    endLine();
  }
  syncTools();
});
for(const ev of ['pointerup', 'pointercancel', 'lostpointercapture']){
  canvasEl.addEventListener(ev, (e) => { if(e.pointerId === drawPointer) endLine(); });
}
// A finished line keeps its ends and is smoothed a little (a hand on a
// board wobbles); a dot is dropped.
function endLine(){
  drawPointer = null;
  if(!game || !game.drawing) return;
  const p = game.drawing;
  game.drawing = null;
  if(p.length >= 2){
    const s = p.map((q, i) => (i === 0 || i === p.length - 1) ? q
      : [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4]);
    game.lines.push(s);
  }
  syncTools();
}

/* =========================================================
   DRAWING
========================================================= */
// The level, drawn once per size: the frame, the sky and scenery, the
// solids, spikes, springs and the boxes that can't be drawn in.
function levelLayer(L, w, h){
  if(L.layer && L.lw === w && L.lh === h) return L.layer;
  const c = L.layer || document.createElement('canvas');
  c.width = w; c.height = h;
  L.layer = c; L.lw = w; L.lh = h;
  const g = c.getContext('2d');
  const { k, ox, oy } = fit(c);
  const t = L.theme, def = L.def;
  g.fillStyle = '#0F1B2D';
  g.fillRect(0, 0, w, h);
  g.setTransform(k, 0, 0, k, ox, oy);
  g.save();
  g.beginPath(); g.rect(0, 0, W, H); g.clip();
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, t.sky[0]);
  sky.addColorStop(1, t.sky[1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  drawScenery(g, t);
  // Spikes first, so a solid they stand on covers their feet.
  for(const sp of def.spikes || []) drawHazard(g, t, def, sp);
  def.solids.forEach((poly, i) => {
    g.fillStyle = i === def.tree ? '#2F8F5A' : t.solid;
    g.strokeStyle = i === def.tree ? '#1F6B42' : t.edge;
    g.lineWidth = 0.9;
    g.lineJoin = 'round';
    g.beginPath();
    poly.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath();
    g.fill(); g.stroke();
    if(i === def.tree) drawTreeSnow(g, poly);
  });
  if(def.cactus) drawCactus(g, def.cactus);
  for(const [ax, ay, bx] of def.springs || []) drawSpring(g, ax, ay, bx);
  // The boxes that can't be drawn in: red stripes and a dashed edge.
  for(const z of def.nodraw || []){
    g.save();
    g.beginPath(); g.rect(z.x, z.y, z.w, z.h); g.clip();
    g.fillStyle = 'rgba(255,90,90,0.12)';
    g.fillRect(z.x, z.y, z.w, z.h);
    g.strokeStyle = 'rgba(255,90,90,0.28)';
    g.lineWidth = 0.7;
    g.beginPath();
    for(let d = -z.h; d < z.w; d += 4){ g.moveTo(z.x + d, z.y + z.h); g.lineTo(z.x + d + z.h, z.y); }
    g.stroke();
    g.restore();
    g.strokeStyle = 'rgba(255,90,90,0.7)';
    g.lineWidth = 0.4;
    g.setLineDash([1.6, 1.2]);
    g.strokeRect(z.x, z.y, z.w, z.h);
    g.setLineDash([]);
  }
  g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}

function drawScenery(g, t){
  const wave = (base, amp, k, p) => {
    g.beginPath(); g.moveTo(0, H);
    for(let x = 0; x <= W; x += 2) g.lineTo(x, base + Math.sin(x / W * Math.PI * 2 * k + p) * amp);
    g.lineTo(W, H); g.closePath(); g.fill();
  };
  switch(t.deco){
    case 'hills':
      g.fillStyle = '#FFF6C8'; g.beginPath(); g.arc(128, 14, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = t.far; wave(62, 6, 2, 0.5);
      g.fillStyle = '#EAF4FC'; wave(72, 4, 3, 2);
      break;
    case 'sun':
      g.fillStyle = 'rgba(255,248,200,0.9)'; g.beginPath(); g.arc(126, 16, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = t.far;
      if(t.hazard === 'water'){ g.fillRect(0, 60, W, 30); g.fillStyle = 'rgba(255,255,255,0.35)'; for(let i = 0; i < 8; i++) g.fillRect(8 + i * 20, 64 + (i % 3) * 5, 8, 0.6); }
      else { wave(64, 5, 2, 1); g.fillStyle = '#E9925A'; wave(74, 3, 3, 0); }
      break;
    case 'tiles':
      g.strokeStyle = 'rgba(160,120,70,0.25)'; g.lineWidth = 0.3;
      g.beginPath();
      for(let x = 0; x <= W; x += 8){ g.moveTo(x, 0); g.lineTo(x, H); }
      for(let y = 0; y <= H; y += 8){ g.moveTo(0, y); g.lineTo(W, y); }
      g.stroke();
      // A window with a little curtain.
      g.fillStyle = '#BFE3F7'; g.fillRect(40, 8, 26, 18);
      g.fillStyle = '#FF8FA3'; g.fillRect(38, 6, 30, 3);
      break;
    case 'stars':
      g.fillStyle = '#FFFFFF';
      for(let i = 0; i < 40; i++){
        const x = (i * 37.3) % W, y = (i * 19.7) % (H * 0.7);
        g.globalAlpha = 0.3 + (i % 5) * 0.12;
        g.beginPath(); g.arc(x, y, 0.25 + (i % 3) * 0.15, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#F4F0D8'; g.beginPath(); g.arc(140, 12, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = t.sky[0]; g.beginPath(); g.arc(142.5, 10.5, 4.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = t.far; wave(70, 5, 2, 1.2);
      break;
    case 'leaves':
      g.fillStyle = t.far; wave(64, 6, 3, 0.4);
      g.fillStyle = '#4FAE6E';
      for(let i = 0; i < 9; i++){ g.beginPath(); g.ellipse(i * 19 + 6, 4 + (i % 2) * 3, 9, 4, (i % 3 - 1) * 0.3, 0, Math.PI * 2); g.fill(); }
      break;
    case 'aurora':
      for(let i = 0; i < 3; i++){
        g.strokeStyle = ['rgba(120,255,190,0.25)', 'rgba(120,200,255,0.2)', 'rgba(200,140,255,0.18)'][i];
        g.lineWidth = 4 - i;
        g.beginPath();
        for(let x = 0; x <= W; x += 4) g.lineTo(x, 16 + i * 5 + Math.sin(x / 18 + i) * 4);
        g.stroke();
      }
      g.fillStyle = '#FFFFFF';
      for(let i = 0; i < 26; i++){ g.globalAlpha = 0.4 + (i % 4) * 0.12; g.beginPath(); g.arc((i * 41.7) % W, (i * 13.3) % 50, 0.3, 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 1;
      g.fillStyle = t.far; wave(74, 3, 2, 0.6);
      break;
  }
}

// Spikes along a line: water (a pond, the sea), a hot hob, or spikes.
function drawHazard(g, t, def, [ax, ay, bx, by]){
  if(def.cactus){
    const [cx0, cy0, cx1, cy1] = def.cactus;
    if(Math.min(ax, bx) >= cx0 && Math.max(ax, bx) <= cx1 && Math.min(ay, by) >= cy0 && Math.max(ay, by) <= cy1) return;
  }
  const len = Math.hypot(bx - ax, by - ay);
  if(t.hazard === 'water' && ay === by){
    g.fillStyle = '#2E86C9';
    g.fillRect(Math.min(ax, bx), ay - 1, Math.abs(bx - ax), H - ay + 2);
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 0.4;
    g.beginPath();
    for(let x = Math.min(ax, bx); x < Math.max(ax, bx); x += 4){ g.moveTo(x, ay - 0.6); g.quadraticCurveTo(x + 1, ay - 1.6, x + 2, ay - 0.6); }
    g.stroke();
    return;
  }
  if(t.hazard === 'hob' && ay === by){
    g.fillStyle = '#3A3F4A';
    g.fillRect(Math.min(ax, bx), ay - 0.6, Math.abs(bx - ax), H - ay + 1);
    g.fillStyle = '#FF5A3C';
    for(let x = Math.min(ax, bx) + 3; x < Math.max(ax, bx) - 6; x += 16){ g.beginPath(); g.ellipse(x + 5, ay - 0.6, 5, 1.1, 0, 0, Math.PI * 2); g.fill(); }
    return;
  }
  // Spikes: triangles along the line, pointing away from below it.
  const n = Math.max(1, Math.round(len / 2.4));
  const ux = (bx - ax) / len, uy = (by - ay) / len;
  let nx = uy, ny = -ux;
  if(ny > 0){ nx = -nx; ny = -ny; }
  g.fillStyle = '#C9CED8';
  g.strokeStyle = '#5A6070';
  g.lineWidth = 0.25;
  g.beginPath();
  for(let i = 0; i < n; i++){
    const x0 = ax + (bx - ax) * i / n, y0 = ay + (by - ay) * i / n;
    const x1 = ax + (bx - ax) * (i + 1) / n, y1 = ay + (by - ay) * (i + 1) / n;
    g.moveTo(x0, y0); g.lineTo((x0 + x1) / 2 + nx * 2.2, (y0 + y1) / 2 + ny * 2.2); g.lineTo(x1, y1);
  }
  g.fill(); g.stroke();
}

function drawCactus(g, [x0, y0, x1, y1]){
  const cx = (x0 + x1) / 2;
  g.fillStyle = '#3FA35A';
  g.strokeStyle = '#2A7A40';
  g.lineWidth = 0.4;
  g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, [3, 3, 0, 0]); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(x0 - 5, y0 + 10, 4, 10, 2); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(x1 + 1, y0 + 16, 4, 8, 2); g.fill(); g.stroke();
  g.strokeStyle = '#FFFFFF';
  g.lineWidth = 0.25;
  g.beginPath();
  for(let y = y0 + 2; y < y1 - 2; y += 3){ g.moveTo(x0, y); g.lineTo(x0 - 1, y - 0.6); g.moveTo(x1, y + 1.5); g.lineTo(x1 + 1, y + 0.9); }
  g.moveTo(cx, y0); g.lineTo(cx, y0 - 1.2);
  g.stroke();
}

function drawTreeSnow(g, poly){
  // Snow on the branches: white zigzags across the pine.
  const [[lx, ly], [tx, ty], [rx]] = poly;
  g.strokeStyle = '#FFFFFF';
  g.lineWidth = 0.8;
  g.beginPath();
  for(let i = 1; i < 5; i++){
    const y = ty + (ly - ty) * i / 5, half = (rx - lx) / 2 * i / 5;
    g.moveTo(tx - half, y); g.lineTo(tx - half * 0.5, y - 1.5); g.lineTo(tx, y); g.lineTo(tx + half * 0.5, y - 1.5); g.lineTo(tx + half, y);
  }
  g.stroke();
  g.fillStyle = '#7A5A3A';
  g.fillRect(tx - 2, ly - 0.2, 4, 0.4);
}

function drawSpring(g, ax, ay, bx){
  g.strokeStyle = '#5A6070';
  g.lineWidth = 0.4;
  g.beginPath();
  for(let x = ax + 1; x < bx - 1; x += 3){ g.moveTo(x, ay + 0.8); g.lineTo(x + 1.5, ay + 2.2); g.lineTo(x + 3, ay + 0.8); }
  g.stroke();
  g.fillStyle = '#FF4D5E';
  g.fillRect(ax, ay - 0.6, bx - ax, 1.4);
  g.fillStyle = '#FFFFFF';
  for(let x = ax + 1.5; x < bx - 1.5; x += 5) g.fillRect(x, ay - 0.6, 2.5, 1.4);
  // Up arrows.
  g.strokeStyle = '#FF4D5E';
  g.lineWidth = 0.7;
  g.lineCap = 'round';
  g.beginPath();
  for(let x = ax + 5; x < bx - 2; x += 8){ g.moveTo(x - 1.6, ay - 3); g.lineTo(x, ay - 4.6); g.lineTo(x + 1.6, ay - 3); }
  g.stroke();
}

function renderSledCanvas(now = performance.now()){
  const canvas = sledCanvasResizer.getCanvas();
  const ctx = sledCanvasResizer.getContext();
  if(!canvas || !ctx || canvas.width === 0 || !game) return;
  const w = canvas.width, h = canvas.height;
  const L = game.L, def = L.def, t = L.theme;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(levelLayer(L, w, h), 0, 0);
  const { k, ox, oy } = fit(canvas);
  ctx.save();
  ctx.setTransform(k, 0, 0, k, ox, oy);
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();

  // The class's lines.
  ctx.strokeStyle = t.line;
  ctx.lineWidth = 0.85;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for(const l of game.drawing ? [...game.lines, game.drawing] : game.lines){
    l.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if(l.length === 1){ ctx.lineTo(l[0][0] + 0.01, l[0][1]); }
  }
  ctx.stroke();

  // Little stars, and the level's star.
  (def.minis || []).forEach(([x, y], i) => {
    if(game.minis.has(i)) return;
    drawMini(ctx, x, y + Math.sin(now / 350 + i) * 0.3, now / 600 + i);
  });
  if(!game.won){
    const st = starAt(def, game.run ? game.run.t : 0);
    drawLevelStar(ctx, def.star.kind, st.x, st.y + Math.sin(now / 400) * 0.4, STAR_R * 1.15, now);
  }

  // The sledge, on its ledge or on the move.
  const r = game.run;
  const x = r ? r.x : def.start[0], y = r ? r.y : def.start[1];
  const ang = r ? r.ang : Math.atan2(def.solids[0][1][1] - def.solids[0][0][1], def.solids[0][1][0] - def.solids[0][0][0]);
  drawSledge(ctx, x, y, ang, game.color, now, r && !r.contact);

  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawOverlay(ctx, w, h, k, ox, oy, now);
}

function starPath(ctx, x, y, r, inner, points = 5, rot = -Math.PI / 2){
  ctx.beginPath();
  for(let i = 0; i < points * 2; i++){
    const a = rot + i * Math.PI / points, rr = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

function drawMini(ctx, x, y, tw){
  ctx.fillStyle = '#BDF2FF';
  ctx.strokeStyle = '#4FA8D6';
  ctx.lineWidth = 0.2;
  starPath(ctx, x, y, MINI_R * 1.3 * (0.9 + Math.sin(tw * 4) * 0.1), 0.45);
  ctx.fill(); ctx.stroke();
}

// The level's star: a different one each level.
function drawLevelStar(ctx, kind, x, y, r, now){
  const pulse = 1 + Math.sin(now / 260) * 0.05;
  switch(kind){
    case 'starfish': {
      ctx.fillStyle = '#FF8A5C';
      ctx.strokeStyle = '#D9572E';
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      for(let i = 0; i < 5; i++){
        const a = -Math.PI / 2 + i * Math.PI * 2 / 5 + Math.sin(now / 500) * 0.05;
        const b = a + Math.PI / 5;
        const tipX = x + Math.cos(a) * r * 1.1, tipY = y + Math.sin(a) * r * 1.1;
        const midX = x + Math.cos(b) * r * 0.42, midY = y + Math.sin(b) * r * 0.42;
        if(i === 0) ctx.moveTo(x + Math.cos(a - Math.PI / 5) * r * 0.42, y + Math.sin(a - Math.PI / 5) * r * 0.42);
        ctx.quadraticCurveTo(x + Math.cos(a - 0.12) * r * 0.9, y + Math.sin(a - 0.12) * r * 0.9, tipX, tipY);
        ctx.quadraticCurveTo(x + Math.cos(a + 0.12) * r * 0.9, y + Math.sin(a + 0.12) * r * 0.9, midX, midY);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE0C8';
      for(let i = 0; i < 5; i++){
        const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
        for(const d of [0.35, 0.6]){ ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * d, y + Math.sin(a) * r * d, 0.22, 0, Math.PI * 2); ctx.fill(); }
      }
      break;
    }
    case 'cookie':
      ctx.fillStyle = '#E0A55E';
      ctx.strokeStyle = '#A8682E';
      ctx.lineWidth = 0.4;
      starPath(ctx, x, y, r * 1.05, 0.55);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      for(let i = 0; i < 5; i++){ const a = -Math.PI / 2 + i * Math.PI * 2 / 5; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, 0.35, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#5A3518';
      for(const [dx, dy] of [[-0.6, 0.2], [0.5, -0.3], [0.1, 0.7]]){ ctx.beginPath(); ctx.arc(x + dx, y + dy, 0.32, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'shooting': {
      // A trail of three colours behind it, and a bright star.
      const cols = ['rgba(255,110,160,0.5)', 'rgba(255,210,90,0.55)', 'rgba(120,220,255,0.55)'];
      ctx.lineCap = 'round';
      cols.forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x - 1, y - 0.8 + i * 0.8);
        ctx.quadraticCurveTo(x - 7, y - 3 + i * 0.8 + Math.sin(now / 200) * 0.4, x - 14, y - 7 + i * 0.9);
        ctx.stroke();
      });
      drawGlow(ctx, x, y, r * 2.6, '#FFF2A8', 0.6);
      ctx.fillStyle = '#FFE45C';
      ctx.strokeStyle = '#E0A800';
      ctx.lineWidth = 0.3;
      starPath(ctx, x, y, r * pulse, 0.45, 5, -Math.PI / 2 + now / 700);
      ctx.fill(); ctx.stroke();
      break;
    }
    case 'fruit': {
      // A star fruit on a vine from the top.
      ctx.strokeStyle = '#3F8F4F';
      ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + 3, y - 18, x - 1, 0); ctx.stroke();
      ctx.fillStyle = '#6CC35A';
      ctx.beginPath(); ctx.ellipse(x + 1.6, y - r - 0.6, 1.6, 0.7, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F4D93A';
      ctx.strokeStyle = '#B9A21E';
      ctx.lineWidth = 0.35;
      ctx.beginPath();
      for(let i = 0; i < 5; i++){
        const a = -Math.PI / 2 + i * Math.PI * 2 / 5, b = a + Math.PI / 5;
        const tx = x + Math.cos(a) * r, ty = y + Math.sin(a) * r;
        if(i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
        ctx.quadraticCurveTo(x + Math.cos(b) * r * 0.42, y + Math.sin(b) * r * 0.42, x + Math.cos(a + Math.PI * 2 / 5) * r, y + Math.sin(a + Math.PI * 2 / 5) * r);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 0.25;
      ctx.beginPath();
      for(let i = 0; i < 5; i++){ const a = -Math.PI / 2 + i * Math.PI * 2 / 5; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); }
      ctx.stroke();
      break;
    }
    case 'badge':
      ctx.fillStyle = '#F2C230';
      ctx.strokeStyle = '#A87E10';
      ctx.lineWidth = 0.35;
      starPath(ctx, x, y, r * pulse, 0.55, 6);
      ctx.fill(); ctx.stroke();
      for(let i = 0; i < 6; i++){
        const a = -Math.PI / 2 + i * Math.PI / 3;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * pulse, y + Math.sin(a) * r * pulse, 0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(x, y, r * 0.38, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'north': {
      drawGlow(ctx, x, y, r * 3.2, '#BFE6FF', 0.7);
      const tw = 1 + Math.sin(now / 180) * 0.12;
      ctx.fillStyle = '#FFFFFF';
      starPath(ctx, x, y, r * 1.3 * tw, 0.22, 4);
      ctx.fill();
      ctx.fillStyle = '#DFF3FF';
      starPath(ctx, x, y, r * 0.7, 0.3, 4, -Math.PI / 4);
      ctx.fill();
      break;
    }
    case 'tree':
      drawGlow(ctx, x, y, r * 2.4, '#FFE27A', 0.55);
      ctx.fillStyle = '#FFD21A';
      ctx.strokeStyle = '#D9342B';
      ctx.lineWidth = 0.4;
      starPath(ctx, x, y, r * pulse, 0.45);
      ctx.fill(); ctx.stroke();
      break;
    default:
      drawGlow(ctx, x, y, r * 2.4, '#FFE27A', 0.55);
      ctx.fillStyle = '#FFD21A';
      ctx.strokeStyle = '#D99A00';
      ctx.lineWidth = 0.35;
      starPath(ctx, x, y, r * pulse, 0.45);
      ctx.fill(); ctx.stroke();
  }
}

// Jack on a wooden sledge with red runners, a scarf in the team colour.
// `color`: the team's colour, which says which jelly is sledging.
// `size`: the sledge's radius (SLED_R in the game).
function drawSledge(ctx, x, y, ang, color, now, flying, size = SLED_R){
  const ch = sledChar(color);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  // The art is drawn for a sledge of radius 1.2 (smaller since
  // 2026-12-04, so there's more room to draw), lifted so the runners
  // sit on the line.
  const art = size / 1.2;
  ctx.scale(art, art);
  ctx.translate(0, -0.3);
  // Scarf, streaming behind.
  ctx.strokeStyle = ch.scarf;
  ctx.lineWidth = 0.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.6, -1.2);
  ctx.quadraticCurveTo(-2.6, -1.6 + Math.sin(now / 90) * 0.5, -4, -1 + Math.sin(now / 110) * 0.6);
  ctx.stroke();
  // Tentacles: two holding the rope at the front, two tucked in.
  ctx.strokeStyle = ch.id === 'jack' ? JACK_TENTACLE : ch.color;
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.moveTo(0.4, -0.6); ctx.quadraticCurveTo(1.6, -0.2, 2.4, 0.2);
  ctx.moveTo(0.8, -0.9); ctx.quadraticCurveTo(2, -0.6, 2.6, 0);
  ctx.moveTo(-0.8, -0.4); ctx.lineTo(-1.6, 0.2);
  ctx.stroke();
  // The sledge.
  ctx.fillStyle = '#B0743A';
  ctx.fillRect(-2.6, 0.1, 4.8, 0.7);
  ctx.strokeStyle = '#D93A3A';
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(-2.8, 1.5); ctx.lineTo(2.2, 1.5); ctx.quadraticCurveTo(3.4, 1.4, 3.1, 0.2);
  ctx.moveTo(-1.6, 0.8); ctx.lineTo(-1.6, 1.5); ctx.moveTo(1, 0.8); ctx.lineTo(1, 1.5);
  ctx.stroke();
  // Jack's bell.
  const r = 1.7;
  const bx = -0.4, by = -1.4;
  ctx.fillStyle = ch.color;
  ctx.beginPath();
  ctx.moveTo(bx - r, by + r * 0.3);
  ctx.bezierCurveTo(bx - r, by - r * 1.25, bx + r, by - r * 1.25, bx + r, by + r * 0.3);
  for(let i = 4; i > 0; i--){
    const x1 = bx - r + (i - 1) * r * 0.5;
    ctx.quadraticCurveTo(x1 + r * 0.25, by + r * 0.55, x1, by + r * 0.3);
  }
  ctx.fill();
  ctx.fillStyle = ch.light;
  ctx.beginPath(); ctx.ellipse(bx - r * 0.4, by - r * 0.55, r * 0.28, r * 0.14, -0.55, 0, Math.PI * 2); ctx.fill();
  // Jack wears a bobble hat to match his scarf; the others, their outfit.
  if(ch.outfit === 'none'){
    ctx.fillStyle = ch.scarf;
    ctx.beginPath(); ctx.ellipse(bx, by - r * 0.75, r * 0.8, r * 0.38, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(bx, by - r * 1.15, r * 0.22, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.save();
    ctx.translate(bx, by + r * 0.05);
    drawOutfit(ctx, r, ch.outfit, { sy: 1, arms: 0, rot: 0 }, now);
    ctx.restore();
  }
  // Face: a big open smile in the air.
  ctx.fillStyle = '#333B3C';
  ctx.strokeStyle = '#333B3C';
  ctx.lineWidth = 0.16;
  ctx.beginPath();
  ctx.arc(bx + r * 0.1, by - r * 0.05, r * 0.12, 0, Math.PI * 2);
  ctx.arc(bx + r * 0.6, by - r * 0.05, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  if(flying){ ctx.arc(bx + r * 0.38, by + r * 0.2, r * 0.14, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.arc(bx + r * 0.36, by + r * 0.08, r * 0.15, 0.3, Math.PI - 0.3); ctx.stroke(); }
  ctx.restore();
}

/* ---- Over the world: the level's name, banners ---- */
function drawOverlay(ctx, w, h, k, ox, oy, now){
  const def = game.L.def;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const u = h / 100;
  if(game.idle){
    ctx.font = `900 ${Math.round(6 * u)}px sans-serif`;
    ctx.lineWidth = 1.1 * u;
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#FFFFFF';
    const ly = h * 0.33;
    ctx.strokeText(`Level ${game.L.index + 1}: ${def.name}`, w / 2, ly);
    ctx.fillText(`Level ${game.L.index + 1}: ${def.name}`, w / 2, ly);
    ctx.font = `800 ${Math.round(3.4 * u)}px sans-serif`;
    ctx.lineWidth = 0.7 * u;
    ctx.fillStyle = def.diff === 'easy' ? '#7CFFB2' : def.diff === 'medium' ? '#FFC83D' : '#FF8A8A';
    ctx.strokeText(DIFF_NAMES[def.diff], w / 2, ly + 6 * u);
    ctx.fillText(DIFF_NAMES[def.diff], w / 2, ly + 6 * u);
  }
  const bn = game.banner;
  const life = bn && bn.big ? 2600 : 1200;
  if(bn && now - bn.at < life){
    const kk = (now - bn.at) / life;
    ctx.globalAlpha = kk < 0.75 ? 1 : (1 - kk) * 4;
    const pop = Math.min(1, (now - bn.at) / 140);
    ctx.font = `900 ${Math.round((bn.big ? 11 : 7) * u * (0.7 + 0.3 * pop))}px sans-serif`;
    ctx.lineWidth = u;
    ctx.strokeStyle = INK;
    ctx.fillStyle = bn.color;
    const by = h * 0.34;
    ctx.strokeText(bn.text, w / 2, by);
    ctx.fillText(bn.text, w / 2, by);
    if(bn.sub){
      ctx.font = `800 ${Math.round(3.8 * u)}px sans-serif`;
      ctx.lineWidth = 0.6 * u;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeText(bn.sub, w / 2, by + (bn.big ? 8.5 : 6.5) * u);
      ctx.fillText(bn.sub, w / 2, by + (bn.big ? 8.5 : 6.5) * u);
    }
  }
  ctx.restore();
}

// Between turns: the level, Jack on his ledge. One still frame.
function renderSledIdle(){
  const canvas = sledCanvasResizer.getCanvas();
  if(!canvas || canvas.width === 0 || state.sledRoundActive) return;
  game = newGame(true);
  particles = [];
  renderSledCanvas(performance.now());
}

/* =========================================================
   ROUND END
========================================================= */
export function cancelSledRound(){
  if(state.sledRoundRAF) cancelAnimationFrame(state.sledRoundRAF);
  state.sledRoundRAF = null;
  drawPointer = null;
  if(state.sledRoundActive){
    state.sledRoundActive = false;
    const playArea = document.getElementById('sledPlayArea');
    if(playArea) playArea.classList.add('idle');
    const hint = document.getElementById('sledHint');
    if(hint) hint.classList.add('hidden');
    game = null;
    renderSledIdle();
    const begin = document.getElementById('sledBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
}

function finishSledRound(){
  state.sledRoundActive = false;
  state.sledRoundRAF = null;
  drawPointer = null;
  document.getElementById('sledPlayArea').classList.add('idle');
  document.getElementById('sledHint').classList.add('hidden');

  const team = state.sledTeams[state.sledCurrentTeam];
  team.total += state.sledScore;
  state.sledTurnsPlayed++;
  renderSledScoreboard();

  showTurnResultModal('sledNextTeamBtn', { teams: state.sledTeams, currentTeamIndex: state.sledCurrentTeam }).then(() => {
    if(state.sledTurnsPlayed >= gameTurns('sled')){ endSledGame(); return; }
    state.sledCurrentTeam = (state.sledCurrentTeam + 1) % state.sledTeams.length;
    // A new lap of turns moves on a level (wrapping after the last).
    if(state.sledTurnsPlayed % state.sledTeams.length === 0){
      state.sledLevel = (state.sledLevel + 1) % LEVELS.length;
      syncLevelPicker();
    }
    renderSledIdle();
    renderSledScoreboard();
    renderSledTurnBanner();
    document.getElementById('sledBeginTurnBtn').disabled = false;
    document.getElementById('sledTimeDisplay').textContent = '--';
    setTimerFill(document.getElementById('sledTimerFill'), 1);
  });
}

function endSledGame(){
  const winnerText = finishTeamGame({ prefix: 'sled', teams: state.sledTeams, hasTimerHud: true, setPlayAreaIdle: true });
  document.getElementById('sledTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* =========================================================
   TEST HOOKS (nothing in the app calls these)
========================================================= */
export function debugSledInternals(){
  const r = game && game.run;
  return {
    active: state.sledRoundActive, levels: LEVELS.map(l => l.name), level: state.sledLevel,
    mode: game ? game.mode : null, lines: game ? game.lines.length : 0,
    inkUsed: game ? inkUsed() : 0, ink: game ? game.L.def.ink : 0,
    score: game ? game.score : 0, minis: game ? game.minis.size : 0, goes: game ? game.goes : 0,
    won: game ? game.won : false, ended: game ? !!game.endAt : false,
    x: r ? r.x : 0, y: r ? r.y : 0, result: r ? r.result : null
  };
}
// A still picture of level i with its solution drawn (for checking the
// levels by eye).
export function debugSledPreview(i){
  if(state.sledRoundActive) return false;
  state.sledLevel = i;
  renderSledIdle();
  game.lines = solutionLines(game.L.def);
  renderSledCanvas(performance.now());
  return true;
}
// Lays down the level's own solution, as if the class had drawn it.
export function debugSledSolve(){
  if(!game || game.mode !== 'draw') return false;
  game.lines = solutionLines(game.L.def);
  syncTools();
  return true;
}

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'sled',
  endGame: endSledGame,
  getTeams: () => state.sledTeams,
  renderScoreboard: renderSledScoreboard,
  cancelRound: cancelSledRound
});

document.getElementById('sledBackBtn').addEventListener('click', () => goToStage(26));
// A "Next" button's handler lives in the file for the stage it goes TO.
document.getElementById('roadNextStageBtn').addEventListener('click', () => goToStage(27));
