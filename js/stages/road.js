import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { startGameMusic } from '../music.js';
import { ensureAudio, audioOut, beep, sfxRisingChime, sfxImpact, sfxWhoosh } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { characterRows } from '../characterPicker.js';
import { ZOMBIE_QUESTIONS, bankOf } from '../content/stage17-zombies.js';
import { createCanvasResizer } from '../canvasGame.js';
import { stepParticles, frameFactor, createShakeState, triggerShake, applyShake } from '../canvasEffects.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { createTimerHud, setTimerFill } from '../hud.js';
import { particleCount, noteFrame, isLowQuality } from '../quality.js';
import { LEVELS, STEP, SEG, ROAD_W, POINTS, buildTrack, createRace, stepRace, autopilot as raceAutopilot, roadY } from '../roadSim.js';

/* =========================================================
   STAGE 24 — ROCKET ROAD (2026-12-04, in place of Jelly Moto)
   "Jelly Moto is way too hard ... strip it back and simplify: design a
   brand new racing / car game, a different style, not jellyfish
   stuff. Get experimental: fun mechanics."

   A behind-the-car arcade road in fake 3D (each strip of road is
   squeezed towards the horizon; hills and bends come from shifting
   them). The car drives itself: the team only changes lane and hops.
   Overtake the five rival cars for 1st place; coins, gems, ramp
   flips, item boxes (MEGA car, ROCKET), and each level's own twist.
   The rules and the track are in js/roadSim.js (no page).

   Drawing cost is kept flat for weak classroom PCs: the road is ~7
   fills a frame (every strip of one colour goes in one path), every
   picture is drawn once into a small canvas and then only scaled, and
   lite mode looks less far ahead.
========================================================= */
const TURN_S = 30;
const COUNTDOWN_S = 3;
const MAX_STEPS = 12;
const CAM_H = 900;            // the camera's height above the road
const CAR_BACK = 1530;        // how far behind the car the camera is
const HORIZON = 0.4;          // of the canvas height
const FOCAL = 0.85;           // x the canvas height
const DRAW = 140, DRAW_LITE = 90;   // segments drawn ahead
const CURVE_K = 0.9;
const NEAR = 10;
const CAR_W = 560, CAR_H = 380;
const INK = '#1E2433';
const DIFF_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const RIVAL_COLORS = ['#E8473C', '#3A7BD5', '#2FB463', '#9B5DE5', '#FF9F1C', '#FF5FA2'];

/* ---- Each level's look ---- */
const THEMES = {
  farm:    { sky: ['#5DB8F5', '#C4E8FF'], ground: ['#62BE50', '#56B045'], rumble: ['#E8473C', '#FFFFFF'], road: ['#8C8F96', '#868990'], lane: '#FFFFFF', side: ['tree', 'tree', 'barn', 'fence', 'pine'] },
  beach:   { sky: ['#3FB2F0', '#BDEEFF'], ground: ['#F2D79B', '#EACB8A'], rumble: ['#28B8C8', '#FFFFFF'], road: ['#9A9EA8', '#949AA3'], lane: '#FFFFFF', side: ['palm', 'palm', 'umbrella'] },
  city:    { sky: ['#140B2E', '#45206A'], ground: ['#24203A', '#2B2646'], rumble: ['#FF3EA5', '#2EE6FF'], road: ['#34313F', '#3A3749'], lane: '#2EE6FF', side: ['building', 'building', 'lamp', 'neon'], night: true },
  ice:     { sky: ['#8FC6EE', '#E9F6FF'], ground: ['#F4FAFF', '#E2EFF9'], rumble: ['#3A7BD5', '#FFFFFF'], road: ['#B2C6D7', '#ABC0D1'], lane: '#FFFFFF', side: ['snowpine', 'snowpine', 'igloo'] },
  candy:   { sky: ['#FF9ACB', '#FFE4F2'], ground: ['#A3EDCB', '#92E2BD'], rumble: ['#FF3B5C', '#FFFFFF'], road: ['#8A5A44', '#83543F'], lane: '#FFE3F1', side: ['lollipop', 'candycane', 'gumtree'] },
  desert:  { sky: ['#F59A3A', '#FFE2A6'], ground: ['#E8B270', '#DEA562'], rumble: ['#A0522D', '#FFF1D6'], road: ['#9C8B7A', '#958574'], lane: '#FFF1D6', side: ['cactus', 'rock', 'mesa'] },
  volcano: { sky: ['#2A0E0E', '#8F3216'], ground: ['#3A2A28', '#44312E'], rumble: ['#FF7A1A', '#1E1414'], road: ['#4A4446', '#514A4C'], lane: '#FFB347', side: ['deadtree', 'lavarock'], night: true },
  space:   { sky: ['#05030F', '#22114A'], ground: ['#1A1035', '#221545'], rumble: ['#2EE6FF', '#FF3EA5'], road: ['#2A2540', '#302A49'], lane: '#B98CFF', side: ['crystal', 'satellite'], night: true }
};

let roadRowColors = [];

renderGameIntro('roadSetup', {
  prefix: 'road',
  title: 'Rocket Road',
  steps: [
    'One team answers a question.',
    'Your car drives itself! Change lanes with &larr; &rarr; (or A D), or tap the left or right of the road.',
    'Hop with &uarr; or Space (or tap the middle): over cones, cows, even other cars! Overtake all five cars to come 1st.'
  ],
  scoring: [
    { swatch: '<span class="road-legend-swatch car"></span>', label: 'Overtake a car', points: '+3' },
    { swatch: '<span class="road-legend-swatch first">1</span>', label: 'Get to 1st place', points: '+5', tone: 'bonus' },
    { swatch: '<span class="road-legend-swatch coin"></span>', label: 'Coin', points: '+1' },
    { swatch: '<span class="road-legend-swatch gem"></span>', label: 'Gem', points: '+3', tone: 'bonus' },
    { swatch: '<span class="road-legend-swatch hop"></span>', label: 'Hop over something', points: '+1', tone: 'bonus' },
    { swatch: '<span class="road-legend-swatch ramp"></span>', label: 'Ramp flip', points: '+3', tone: 'bonus' },
    { swatch: '<span class="road-legend-swatch bump"></span>', label: 'Bump into something', points: '&minus;2', tone: 'bad' }
  ],
  tip: '? boxes: MEGA makes your car giant (smash everything!), ROCKET makes it super fast.'
});

// Each team picks its car, in place of a colour (2026-12-07, "characters
// over colours"; js/characterPicker.js). The car's colour is the team's.
const RACERS = [
  { id: 'red', name: 'Red Rocket', color: '#E8473C' }, { id: 'blue', name: 'Blue Bolt', color: '#1C64D6' },
  { id: 'green', name: 'Green Machine', color: '#2F9E44' }, { id: 'sunny', name: 'Sunny Speedster', color: '#F59F00' },
  { id: 'purple', name: 'Purple Thunder', color: '#8B5CF6' }, { id: 'pink', name: 'Pink Zoom', color: '#E8366F' },
  { id: 'teal', name: 'Turbo Teal', color: '#0E9594' }, { id: 'midnight', name: 'Midnight Racer', color: '#1E3A8A' }
];
const roadCharRows = characterRows({
  containerId: 'roadTeamInputs', rowColors: roadRowColors, chars: RACERS, title: 'Pick your car!',
  draw: (ctx, w, h, ch) => {
    const p = picture('player', ch.color);
    const k = Math.min(w * 0.92 / p.img.width, h * 0.8 / p.img.height);
    ctx.drawImage(p.img, (w - p.img.width * k) / 2, (h - p.img.height * k) / 2 + h * 0.04, p.img.width * k, p.img.height * k);
  }
});
export function renderRoadTeamInputs(count){
  renderTeamSetupRows('roadTeamInputs', 'roadAddTeamBtn', count, roadRowColors, renderRoadTeamInputs);
  roadCharRows.decorate();
}
renderRoadTeamInputs(2);
wireAddTeamButton('roadTeamInputs', 'roadAddTeamBtn', renderRoadTeamInputs);

document.getElementById('roadStartBtn').addEventListener('click', () => {
  roadCharRows.close();
  state.roadTeams = readTeamsFromSetup('road', roadRowColors);
  state.roadCurrentTeam = 0;
  state.roadTurnsPlayed = 0;
  state.roadLevel = 0;
  state.roadQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds('road', state.roadTeams.length));
  showGameScreen('road');
  renderRoadScoreboard();
  renderRoadTurnBanner();
  resizeRoadCanvas();
  syncLevelPicker();
  renderRoadIdle();
});

function renderRoadScoreboard(){
  renderTeamScoreboard('roadTeamList', state.roadTeams, state.roadCurrentTeam);
}
function renderRoadTurnBanner(){
  renderTurnBanner('road', state.roadTeams[state.roadCurrentTeam], state.roadTurnsPlayed + 1);
}

/* ---- The teacher's level picker (between turns) ---- */
const levelPicker = document.getElementById('roadLevels');
levelPicker.insertAdjacentHTML('beforeend', LEVELS.map((lv, i) =>
  `<button type="button" class="lvl-${lv.diff}" data-level="${i}" title="${lv.name} (${DIFF_NAMES[lv.diff]})">${i + 1}</button>`).join(''));
function syncLevelPicker(){
  levelPicker.querySelectorAll('[data-level]').forEach(btn => {
    const on = Number(btn.dataset.level) === state.roadLevel;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
levelPicker.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-level]');
  if(!btn || state.roadRoundActive) return;
  state.roadLevel = Number(btn.dataset.level);
  syncLevelPicker();
  renderRoadIdle();
});

document.getElementById('roadBeginTurnBtn').addEventListener('click', async () => {
  document.getElementById('roadBeginTurnBtn').disabled = true;
  const q = state.roadQuestionOrder[state.roadTurnsPlayed];
  await askTeamQuestion(q, bankOf(q), state.roadTurnsPlayed);
  startRoadRound();
});

/* =========================================================
   CANVAS, TRACKS, PICTURES
========================================================= */
const roadCanvasResizer = createCanvasResizer('roadCanvas', 'roadPlayArea', () => {
  if(!state.roadRoundActive) renderRoadIdle();
}, { contextAttributes: { alpha: false }, maxBufferWidth: 1024 });
function resizeRoadCanvas(){ roadCanvasResizer.resize(); }
export function ensureRoadLayout(){
  if(state.roadTeams.length > 0){ resizeRoadCanvas(); renderRoadIdle(); }
}

const tracks = new Map();
function trackFor(i){
  if(!tracks.has(i)) tracks.set(i, buildTrack(i));
  return tracks.get(i);
}

/* ---- Pictures: drawn once each into a small canvas, then scaled ----
   Each is drawn in road units (w x h), standing on its bottom edge. */
const ART = {};
const art = (name, w, h, draw) => { ART[name] = { w, h, draw }; };
function rr(g, x, y, w, h, r){ g.beginPath(); g.roundRect(x, y, w, h, r); }
function circ(g, x, y, r){ g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }

art('coin', 220, 220, (g) => {
  circ(g, 110, 110, 104); g.fillStyle = '#FFC83D'; g.fill();
  g.lineWidth = 16; g.strokeStyle = '#E39B00'; circ(g, 110, 110, 70); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.6)'; circ(g, 74, 70, 22); g.fill();
});
art('gem', 240, 250, (g) => {
  g.fillStyle = '#4FD8F5'; g.beginPath(); g.moveTo(40, 80); g.lineTo(80, 20); g.lineTo(160, 20); g.lineTo(200, 80); g.lineTo(120, 240); g.closePath(); g.fill();
  g.fillStyle = '#B4F4FF'; g.beginPath(); g.moveTo(80, 20); g.lineTo(120, 80); g.lineTo(160, 20); g.closePath(); g.fill();
  g.fillStyle = '#1FA8D0'; g.beginPath(); g.moveTo(120, 80); g.lineTo(200, 80); g.lineTo(120, 240); g.closePath(); g.fill();
});
art('box', 380, 380, (g) => {
  rr(g, 14, 14, 352, 352, 54); g.fillStyle = '#FFB020'; g.fill();
  g.lineWidth = 18; g.strokeStyle = '#FFF0A8'; g.stroke();
  g.fillStyle = '#FFFFFF'; g.font = '900 250px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 190, 205);
});
art('ramp', 760, 300, (g) => {
  g.fillStyle = '#C27A1E'; g.beginPath(); g.moveTo(0, 300); g.lineTo(90, 40); g.lineTo(670, 40); g.lineTo(760, 300); g.closePath(); g.fill();
  g.fillStyle = '#F2B33D'; g.beginPath(); g.moveTo(40, 300); g.lineTo(110, 44); g.lineTo(650, 44); g.lineTo(720, 300); g.closePath(); g.fill();
  g.strokeStyle = INK; g.lineWidth = 34; g.lineJoin = 'round';
  for(let i = 0; i < 2; i++){ const y = 220 - i * 110; g.beginPath(); g.moveTo(250, y + 50); g.lineTo(380, y - 20); g.lineTo(510, y + 50); g.stroke(); }
});
art('pad', 740, 190, (g) => {
  g.fillStyle = '#E0408A'; g.beginPath(); g.ellipse(370, 190, 360, 170, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#FF7DB8'; g.beginPath(); g.ellipse(370, 190, 320, 140, 0, Math.PI, 0); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(270, 110, 90, 30, -0.3, 0, Math.PI * 2); g.fill();
});
art('puddle', 780, 140, (g) => {
  g.fillStyle = '#5A3018'; g.beginPath(); g.ellipse(390, 80, 386, 58, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#7E4727'; g.beginPath(); g.ellipse(360, 72, 300, 36, 0, 0, Math.PI * 2); g.fill();
});
art('lava', 780, 160, (g) => {
  g.fillStyle = '#4A1A0C'; g.beginPath(); g.ellipse(390, 90, 388, 68, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#FF6A12'; g.beginPath(); g.ellipse(390, 88, 340, 50, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#FFD23F'; g.beginPath(); g.ellipse(360, 84, 200, 24, 0, 0, Math.PI * 2); g.fill();
});
art('ring', 900, 960, (g) => {
  g.lineWidth = 90; g.strokeStyle = '#2EE6FF'; g.beginPath(); g.ellipse(450, 480, 400, 430, 0, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 26; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.ellipse(450, 480, 400, 430, 0, 0, Math.PI * 2); g.stroke();
});
art('hay', 540, 340, (g) => {
  rr(g, 10, 40, 520, 296, 70); g.fillStyle = '#E8C04A'; g.fill();
  g.strokeStyle = '#B8862A'; g.lineWidth = 22;
  for(const x of [180, 360]){ g.beginPath(); g.moveTo(x, 44); g.lineTo(x, 332); g.stroke(); }
  g.strokeStyle = 'rgba(150,100,20,0.35)'; g.lineWidth = 8;
  for(let y = 90; y < 320; y += 50){ g.beginPath(); g.moveTo(40, y); g.lineTo(500, y + 8); g.stroke(); }
});
art('cone', 240, 300, (g) => {
  g.fillStyle = '#FF7A1A'; g.beginPath(); g.moveTo(120, 0); g.lineTo(28, 274); g.lineTo(212, 274); g.closePath(); g.fill();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(86, 100); g.lineTo(154, 100); g.lineTo(170, 150); g.lineTo(70, 150); g.closePath(); g.fill();
  rr(g, 0, 262, 240, 38, 10); g.fillStyle = '#E55E00'; g.fill();
});
art('castle', 540, 360, (g) => {
  g.fillStyle = '#E8C98A';
  g.fillRect(40, 170, 460, 190); g.fillRect(20, 80, 130, 280); g.fillRect(390, 80, 130, 280);
  for(const x of [20, 63, 106, 390, 433, 476]) g.fillRect(x, 50, 30, 34);
  g.fillStyle = '#C9A766'; rr(g, 225, 240, 90, 120, [45, 45, 0, 0]); g.fill();
  g.fillStyle = '#E8473C'; g.beginPath(); g.moveTo(85, 50); g.lineTo(85, 0); g.lineTo(140, 16); g.lineTo(85, 30); g.fill();
});
art('ball', 320, 320, (g) => {
  const cols = ['#E8473C', '#FFFFFF', '#3A7BD5', '#FFD23F', '#FFFFFF', '#2FB463'];
  cols.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(160, 160); g.arc(160, 160, 156, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.fill(); });
  g.fillStyle = 'rgba(255,255,255,0.5)'; circ(g, 110, 100, 34); g.fill();
});
art('barrier', 660, 320, (g) => {
  g.fillStyle = '#5A6070'; g.fillRect(60, 160, 34, 160); g.fillRect(566, 160, 34, 160);
  g.save(); rr(g, 10, 60, 640, 130, 20); g.clip();
  g.fillStyle = '#FFFFFF'; g.fillRect(10, 60, 640, 130);
  g.fillStyle = '#E8473C'; for(let x = -120; x < 700; x += 110){ g.beginPath(); g.moveTo(x, 190); g.lineTo(x + 55, 190); g.lineTo(x + 185, 60); g.lineTo(x + 130, 60); g.fill(); }
  g.restore();
  g.fillStyle = '#FFC83D'; circ(g, 70, 40, 26); g.fill(); circ(g, 590, 40, 26); g.fill();
});
art('snowman', 400, 480, (g) => {
  g.fillStyle = '#FFFFFF'; g.strokeStyle = '#B9CBE0'; g.lineWidth = 10;
  for(const [y, r] of [[380, 98], [232, 74], [118, 56]]){ circ(g, 200, y, r); g.fill(); g.stroke(); }
  g.fillStyle = INK; g.fillRect(140, 28, 120, 22); g.fillRect(162, -10, 76, 44);
  circ(g, 180, 108, 9); g.fill(); circ(g, 222, 108, 9); g.fill();
  g.fillStyle = '#FF8A1A'; g.beginPath(); g.moveTo(200, 122); g.lineTo(250, 134); g.lineTo(200, 140); g.fill();
  g.fillStyle = '#E8473C'; g.fillRect(150, 168, 100, 22);
});
art('iceblock', 500, 400, (g) => {
  rr(g, 10, 60, 480, 340, 36); g.fillStyle = '#A9E3FF'; g.fill();
  g.fillStyle = '#D9F4FF'; g.beginPath(); g.moveTo(10, 100); g.lineTo(60, 20); g.lineTo(490, 20); g.lineTo(490, 100); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 16; g.beginPath(); g.moveTo(70, 140); g.lineTo(70, 330); g.moveTo(120, 140); g.lineTo(120, 220); g.stroke();
});
art('gumdrop', 440, 360, (g) => {
  g.fillStyle = '#7ED957'; g.beginPath(); g.moveTo(20, 350); g.quadraticCurveTo(40, 20, 220, 10); g.quadraticCurveTo(400, 20, 420, 350); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for(const [x, y] of [[140, 120], [260, 90], [200, 200], [320, 220], [110, 270], [260, 300]]) g.fillRect(x, y, 22, 22);
});
art('cupcake', 440, 460, (g) => {
  g.fillStyle = '#7FD0F0'; g.beginPath(); g.moveTo(60, 240); g.lineTo(380, 240); g.lineTo(340, 460); g.lineTo(100, 460); g.closePath(); g.fill();
  g.strokeStyle = '#4FA8D6'; g.lineWidth = 12; for(const x of [150, 220, 290]){ g.beginPath(); g.moveTo(x, 250); g.lineTo(x - 10 + (x - 220) * 0.1, 452); g.stroke(); }
  g.fillStyle = '#FFB3D1'; for(const [x, y, r] of [[110, 230, 70], [220, 190, 100], [330, 230, 70], [220, 250, 90]]){ circ(g, x, y, r); g.fill(); }
  g.fillStyle = '#E8173C'; circ(g, 220, 80, 40); g.fill();
});
art('rock', 540, 380, (g) => {
  g.fillStyle = '#8E8A86'; g.beginPath(); g.moveTo(20, 380); g.lineTo(60, 160); g.lineTo(190, 40); g.lineTo(360, 30); g.lineTo(490, 150); g.lineTo(530, 380); g.closePath(); g.fill();
  g.fillStyle = '#A9A5A0'; g.beginPath(); g.moveTo(190, 40); g.lineTo(360, 30); g.lineTo(300, 180); g.lineTo(120, 200); g.closePath(); g.fill();
});
art('cactus', 360, 500, (g) => {
  g.fillStyle = '#3FA34D';
  rr(g, 135, 20, 90, 480, 45); g.fill();
  rr(g, 30, 160, 70, 200, 35); g.fill(); rr(g, 30, 300, 140, 60, 30); g.fill();
  rr(g, 260, 110, 70, 180, 35); g.fill(); rr(g, 190, 240, 140, 60, 30); g.fill();
  g.strokeStyle = '#2E8A3B'; g.lineWidth = 8; g.beginPath(); g.moveTo(180, 50); g.lineTo(180, 480); g.stroke();
});
art('lavarock', 540, 400, (g) => {
  g.fillStyle = '#3A2A2A'; g.beginPath(); g.moveTo(20, 400); g.lineTo(50, 170); g.lineTo(200, 40); g.lineTo(380, 50); g.lineTo(500, 170); g.lineTo(530, 400); g.closePath(); g.fill();
  g.strokeStyle = '#FF7A1A'; g.lineWidth = 16; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(120, 380); g.lineTo(190, 260); g.lineTo(160, 170); g.moveTo(190, 260); g.lineTo(300, 230); g.lineTo(380, 300); g.moveTo(300, 230); g.lineTo(330, 110); g.stroke();
});
art('asteroid', 620, 500, (g) => {
  g.fillStyle = '#857A70'; g.beginPath();
  for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2, r = 230 + (i % 3) * 22; g.lineTo(310 + Math.cos(a) * r, 260 + Math.sin(a) * r * 0.9); }
  g.closePath(); g.fill();
  g.fillStyle = '#6A6058'; for(const [x, y, r] of [[230, 200, 50], [380, 300, 40], [340, 160, 28], [220, 340, 30]]){ circ(g, x, y, r); g.fill(); }
});
art('cow', 760, 560, (g) => {
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 12;
  for(const x of [150, 230, 470, 550]){ rr(g, x, 330, 50, 220, 18); g.fill(); g.stroke(); }
  rr(g, 90, 140, 520, 250, 110); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.ellipse(250, 220, 80, 60, 0.4, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(460, 300, 70, 50, -0.3, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#FFFFFF'; rr(g, 560, 70, 180, 200, 80); g.fill(); g.stroke();
  g.fillStyle = '#FFB3C7'; rr(g, 610, 190, 140, 90, 44); g.fill(); g.stroke();
  g.fillStyle = INK; circ(g, 640, 140, 14); g.fill(); circ(g, 700, 140, 14); g.fill();
  g.strokeStyle = INK; g.beginPath(); g.moveTo(90, 200); g.quadraticCurveTo(30, 260, 40, 360); g.stroke();
});
art('crab', 440, 280, (g) => {
  g.strokeStyle = '#C62828'; g.lineWidth = 18; g.lineCap = 'round';
  for(const s of [-1, 1]) for(let i = 0; i < 3; i++){ g.beginPath(); g.moveTo(220 + s * 90, 200 + i * 20); g.lineTo(220 + s * (170 + i * 10), 250 + i * 8); g.stroke(); }
  g.fillStyle = '#E8473C'; g.beginPath(); g.ellipse(220, 190, 140, 80, 0, 0, Math.PI * 2); g.fill();
  for(const s of [-1, 1]){ g.beginPath(); g.ellipse(220 + s * 170, 100, 54, 44, s * 0.5, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#FFFFFF'; circ(g, 180, 110, 26); g.fill(); circ(g, 260, 110, 26); g.fill();
  g.fillStyle = INK; circ(g, 184, 112, 12); g.fill(); circ(g, 256, 112, 12); g.fill();
});
art('tumbleweed', 440, 440, (g) => {
  g.strokeStyle = '#A47A3C'; g.lineWidth = 16;
  for(let i = 0; i < 7; i++){ g.beginPath(); g.ellipse(220, 220, 200 - i * 8, 120 + i * 10, i * 0.45, 0, Math.PI * 2); g.stroke(); }
});
art('snowball', 620, 620, (g) => {
  circ(g, 310, 310, 300); g.fillStyle = '#FFFFFF'; g.fill();
  g.fillStyle = '#D5E6F7'; g.beginPath(); g.arc(310, 310, 300, -0.2, Math.PI * 0.9); g.quadraticCurveTo(330, 420, 590, 250); g.fill();
});
art('meteor', 540, 400, (g) => { ART.lavarock.draw(g); g.fillStyle = 'rgba(255,200,60,0.35)'; g.beginPath(); g.ellipse(270, 200, 270, 200, 0, 0, Math.PI * 2); g.fill(); });
// Scenery beside the road.
art('tree', 760, 1100, (g) => {
  g.fillStyle = '#7A4E2A'; g.fillRect(330, 650, 100, 450);
  g.fillStyle = '#3E9A3A'; for(const [x, y, r] of [[380, 360, 300], [220, 560, 200], [540, 560, 200]]){ circ(g, x, y, r); g.fill(); }
  g.fillStyle = '#56B24C'; circ(g, 320, 300, 160); g.fill();
});
art('pine', 640, 1150, (g) => {
  g.fillStyle = '#6B4424'; g.fillRect(280, 900, 80, 250);
  g.fillStyle = '#2E7D4F'; for(let i = 0; i < 3; i++){ const y = 120 + i * 260; g.beginPath(); g.moveTo(320, y - 140); g.lineTo(60 + i * -20, y + 320); g.lineTo(580 + i * 20, y + 320); g.closePath(); g.fill(); }
});
art('snowpine', 640, 1150, (g) => {
  ART.pine.draw(g);
  g.fillStyle = '#FFFFFF'; for(let i = 0; i < 3; i++){ const y = 120 + i * 260; g.beginPath(); g.moveTo(320, y - 140); g.lineTo(230, y + 30); g.lineTo(320, y); g.lineTo(410, y + 30); g.closePath(); g.fill(); }
});
art('palm', 760, 1300, (g) => {
  g.strokeStyle = '#9A6A3A'; g.lineWidth = 70; g.lineCap = 'round'; g.beginPath(); g.moveTo(300, 1290); g.quadraticCurveTo(250, 700, 400, 260); g.stroke();
  g.fillStyle = '#2FA84F';
  for(const a of [-2.6, -2.1, -1.4, -0.9, -0.3, 0.3]){ g.beginPath(); g.ellipse(400 + Math.cos(a) * 190, 260 + Math.sin(a) * 120 + 80, 230, 60, a, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#6B4424'; circ(g, 380, 300, 40); g.fill(); circ(g, 430, 310, 40); g.fill();
});
art('barn', 1500, 1150, (g) => {
  g.fillStyle = '#C8362E'; g.fillRect(150, 450, 1200, 700);
  g.fillStyle = '#7A2420'; g.beginPath(); g.moveTo(80, 480); g.lineTo(350, 160); g.lineTo(1150, 160); g.lineTo(1420, 480); g.closePath(); g.fill();
  g.fillStyle = '#FFFFFF'; g.fillRect(560, 650, 380, 500);
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 40; g.strokeRect(150, 450, 1200, 700);
  g.strokeStyle = '#C8362E'; g.lineWidth = 34; g.beginPath(); g.moveTo(580, 670); g.lineTo(920, 1130); g.moveTo(920, 670); g.lineTo(580, 1130); g.stroke();
});
art('fence', 1000, 320, (g) => {
  g.fillStyle = '#FFFFFF'; for(let x = 20; x < 1000; x += 240) g.fillRect(x, 20, 50, 300);
  g.fillRect(0, 80, 1000, 44); g.fillRect(0, 200, 1000, 44);
});
art('umbrella', 800, 900, (g) => {
  g.fillStyle = '#EEE'; g.fillRect(385, 250, 30, 650);
  const cols = ['#E8473C', '#FFFFFF']; for(let i = 0; i < 6; i++){ g.fillStyle = cols[i % 2]; g.beginPath(); g.moveTo(400, 60); g.arc(400, 300, 380, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); g.closePath(); g.fill(); }
});
art('building', 900, 1800, (g) => {
  g.fillStyle = '#2C2A4A'; g.fillRect(0, 0, 900, 1800);
  for(let y = 120; y < 1700; y += 200) for(let x = 90; x < 800; x += 200){
    const lit = ((x * 7 + y * 13) % 5) < 2;
    g.fillStyle = lit ? ((x + y) % 3 ? '#FFE27A' : '#7FE8FF') : '#1C1A33'; g.fillRect(x, y, 120, 130);
  }
});
art('lamp', 260, 1500, (g) => {
  g.fillStyle = '#5A6070'; g.fillRect(110, 200, 40, 1300); g.fillRect(60, 160, 140, 60);
  g.fillStyle = 'rgba(255,240,150,0.35)'; circ(g, 130, 230, 120); g.fill();
  g.fillStyle = '#FFF0A0'; circ(g, 130, 230, 50); g.fill();
});
art('neon', 1000, 900, (g) => {
  g.fillStyle = '#5A6070'; g.fillRect(470, 600, 60, 300);
  rr(g, 20, 20, 960, 600, 60); g.fillStyle = '#1B1430'; g.fill();
  g.lineWidth = 40; g.strokeStyle = '#FF3EA5'; g.stroke();
  g.strokeStyle = '#2EE6FF'; g.lineWidth = 36; g.lineJoin = 'round';
  g.beginPath(); for(let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 90 : 210; g.lineTo(500 + Math.cos(a) * r, 330 + Math.sin(a) * r); } g.closePath(); g.stroke();
});
art('igloo', 1000, 560, (g) => {
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(500, 560, 480, Math.PI, 0); g.fill();
  g.strokeStyle = '#B9D6EE'; g.lineWidth = 14; for(const y of [200, 320, 440]){ g.beginPath(); g.moveTo(500 - Math.sqrt(480 * 480 - (560 - y) ** 2), y); g.lineTo(500 + Math.sqrt(480 * 480 - (560 - y) ** 2), y); g.stroke(); }
  g.fillStyle = '#3C5A78'; g.beginPath(); g.arc(500, 560, 140, Math.PI, 0); g.fill();
});
art('lollipop', 480, 1200, (g) => {
  g.fillStyle = '#FFFFFF'; g.fillRect(220, 420, 40, 780);
  circ(g, 240, 240, 230); g.fillStyle = '#FF5FA2'; g.fill();
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 34; g.beginPath(); for(let a = 0; a < 14; a += 0.2) g.lineTo(240 + Math.cos(a) * a * 15, 240 + Math.sin(a) * a * 15); g.stroke();
});
art('candycane', 360, 1100, (g) => {
  g.lineWidth = 90; g.lineCap = 'round'; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.moveTo(240, 1060); g.lineTo(240, 250); g.arc(160, 250, 80, 0, Math.PI, true); g.stroke();
  g.strokeStyle = '#E8173C'; g.lineWidth = 90; g.setLineDash([60, 60]); g.beginPath(); g.moveTo(240, 1060); g.lineTo(240, 250); g.arc(160, 250, 80, 0, Math.PI, true); g.stroke(); g.setLineDash([]);
});
art('gumtree', 760, 1100, (g) => {
  g.fillStyle = '#B07A4A'; g.fillRect(350, 600, 60, 500);
  const cols = ['#FF5FA2', '#FFD23F', '#7ED957', '#4FD8F5', '#B98CFF'];
  [[380, 300], [240, 420], [520, 420], [300, 220], [460, 220], [380, 480]].forEach(([x, y], i) => { g.fillStyle = cols[i % cols.length]; circ(g, x, y, 130); g.fill(); });
});
art('mesa', 2000, 1300, (g) => {
  g.fillStyle = '#B8612E'; g.beginPath(); g.moveTo(0, 1300); g.lineTo(200, 300); g.lineTo(1700, 260); g.lineTo(2000, 1300); g.closePath(); g.fill();
  g.fillStyle = '#D9824A'; for(const y of [450, 700, 950]) g.fillRect(150, y, 1700, 70);
});
art('deadtree', 760, 1100, (g) => {
  g.strokeStyle = '#2A1E1C'; g.lineCap = 'round'; g.lineWidth = 70; g.beginPath(); g.moveTo(380, 1100); g.lineTo(380, 400); g.stroke();
  g.lineWidth = 36; g.beginPath(); g.moveTo(380, 600); g.lineTo(180, 300); g.moveTo(380, 500); g.lineTo(600, 250); g.moveTo(240, 390); g.lineTo(150, 380); g.moveTo(520, 340); g.lineTo(560, 150); g.stroke();
});
art('crystal', 560, 1200, (g) => {
  const cs = [['#B98CFF', 280, 1200, 160, 0], ['#5BE7FF', 140, 1200, 110, 400], ['#FF7AD9', 430, 1200, 100, 500]];
  for(const [c, x, y, hw, top] of cs){ g.fillStyle = c; g.beginPath(); g.moveTo(x - hw, y); g.lineTo(x - hw, top + 200); g.lineTo(x, top); g.lineTo(x + hw, top + 200); g.lineTo(x + hw, y); g.closePath(); g.fill(); }
});
art('satellite', 900, 600, (g) => {
  g.fillStyle = '#3A7BD5'; g.fillRect(0, 220, 320, 160); g.fillRect(580, 220, 320, 160);
  g.strokeStyle = '#9CC4FF'; g.lineWidth = 8; for(const x of [80, 160, 240, 660, 740, 820]){ g.beginPath(); g.moveTo(x, 220); g.lineTo(x, 380); g.stroke(); }
  g.fillStyle = '#D9D9E6'; rr(g, 320, 160, 260, 280, 30); g.fill();
  g.fillStyle = '#FFD23F'; circ(g, 450, 120, 50); g.fill();
});
// The cars, from behind: the team's (its colour), the rivals and traffic.
function drawCarArt(g, color){
  g.fillStyle = INK;
  rr(g, 40, 270, 110, 110, 24); g.fill(); rr(g, 410, 270, 110, 110, 24); g.fill();
  g.fillStyle = color; rr(g, 10, 150, 540, 180, 46); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.22)'; rr(g, 10, 270, 540, 60, [0, 0, 46, 46]); g.fill();
  g.fillStyle = color; g.beginPath(); g.moveTo(110, 160); g.lineTo(150, 40); g.lineTo(410, 40); g.lineTo(450, 160); g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.moveTo(110, 160); g.lineTo(150, 40); g.lineTo(410, 40); g.lineTo(450, 160); g.closePath(); g.fill();
  g.fillStyle = '#BFE6FF'; g.beginPath(); g.moveTo(150, 150); g.lineTo(178, 64); g.lineTo(382, 64); g.lineTo(410, 150); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.moveTo(190, 140); g.lineTo(210, 76); g.lineTo(250, 76); g.lineTo(226, 140); g.closePath(); g.fill();
  g.fillStyle = '#FF2A2A'; rr(g, 34, 180, 110, 48, 16); g.fill(); rr(g, 416, 180, 110, 48, 16); g.fill();
  g.fillStyle = '#FFE27A'; rr(g, 50, 190, 36, 28, 8); g.fill(); rr(g, 474, 190, 36, 28, 8); g.fill();
  g.fillStyle = '#FFFFFF'; rr(g, 220, 230, 120, 50, 10); g.fill();
  g.fillStyle = INK; g.fillRect(100, 20, 360, 26); g.fillRect(150, 30, 26, 40); g.fillRect(384, 30, 26, 40);
}
RIVAL_COLORS.forEach((c, i) => art(`car${i}`, CAR_W, CAR_H, (g) => drawCarArt(g, c)));

const pictures = new Map();
function picture(name, color){
  const key = color ? `${name}|${color}` : name;
  let p = pictures.get(key);
  if(p) return p;
  if(name.endsWith('~')){
    // The same picture facing the other way, drawn once.
    const src = picture(name.slice(0, -1));
    const c = document.createElement('canvas');
    c.width = src.img.width; c.height = src.img.height;
    const g = c.getContext('2d');
    g.scale(-1, 1);
    g.drawImage(src.img, -c.width, 0);
    p = { img: c, w: src.w, h: src.h };
    pictures.set(key, p);
    return p;
  }
  const a = name === 'player' ? { w: CAR_W, h: CAR_H, draw: (g) => drawCarArt(g, color) } : ART[name];
  // About 0.45 px per road unit, at most 360 px on the long side.
  const d = Math.min(0.45, 360 / Math.max(a.w, a.h));
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.ceil(a.w * d));
  c.height = Math.max(2, Math.ceil(a.h * d));
  const g = c.getContext('2d');
  g.scale(c.width / a.w, c.height / a.h);
  a.draw(g);
  p = { img: c, w: a.w, h: a.h };
  pictures.set(key, p);
  return p;
}

/* ---- The sky and far scenery: one strip the width of the canvas,
   which tiles sideways (bends slide it along) ---- */
let farCache = null;
function farStrip(theme, name, w, h){
  const hz = Math.round(h * HORIZON) + 2;
  const key = `${name}|${w}|${h}`;
  if(farCache && farCache.key === key) return farCache;
  const c = document.createElement('canvas');
  c.width = w; c.height = hz;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, theme.sky[0]); sky.addColorStop(1, theme.sky[1]);
  g.fillStyle = sky; g.fillRect(0, 0, w, hz);
  // Every shape is drawn three times (one strip-width left and right) so it tiles.
  const rep = (fn) => { for(const o of [-w, 0, w]){ g.save(); g.translate(o, 0); fn(); g.restore(); } };
  const hills = (color, base, amp, k, phase) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, hz);
    for(let x = 0; x <= w; x += 4) g.lineTo(x, base - amp * (0.6 + 0.4 * Math.sin(x / w * Math.PI * 2 * k + phase)) * (0.7 + 0.3 * Math.sin(x / w * Math.PI * 2 * (k + 1))));
    g.lineTo(w, hz); g.closePath(); g.fill();
  };
  const stars = (n) => { g.fillStyle = '#FFFFFF'; for(let i = 0; i < n; i++){ g.globalAlpha = 0.4 + (i % 4) * 0.15; g.fillRect((i * 97.3) % w, (i * 41.7) % (hz * 0.8), 2, 2); } g.globalAlpha = 1; };
  const cloud = (x, y, s) => { g.fillStyle = 'rgba(255,255,255,0.85)'; for(const [dx, dy, r] of [[0, 0, 1], [1.1, -0.3, 1.2], [2.2, 0, 0.9]]){ g.beginPath(); g.arc(x + dx * 22 * s, y + dy * 22 * s, r * 24 * s, 0, Math.PI * 2); g.fill(); } };
  const u = hz / 100;
  switch(name){
    case 'farm':
      rep(() => { cloud(w * 0.15, 25 * u, u * 0.9); cloud(w * 0.62, 18 * u, u * 1.1); });
      hills('#8FCB7A', hz - 6 * u, 22 * u, 2, 0.5); hills('#6DB860', hz, 12 * u, 3, 2); break;
    case 'beach':
      g.fillStyle = '#FFF4B8'; g.beginPath(); g.arc(w * 0.75, 40 * u, 12 * u, 0, Math.PI * 2); g.fill();
      rep(() => cloud(w * 0.3, 22 * u, u));
      g.fillStyle = '#2A8FD0'; g.fillRect(0, hz - 14 * u, w, 14 * u);
      g.fillStyle = '#5DB8F5'; g.fillRect(0, hz - 14 * u, w, 2 * u);
      g.fillStyle = '#3E8F5A'; g.beginPath(); g.ellipse(w * 0.22, hz - 14 * u, 18 * u, 6 * u, 0, Math.PI, 0); g.fill(); break;
    case 'city':
      stars(70);
      g.fillStyle = '#F0E6FF'; g.beginPath(); g.arc(w * 0.8, 22 * u, 7 * u, 0, Math.PI * 2); g.fill();
      for(let i = 0; i < 30; i++){
        const bw = (4 + (i * 37) % 7) * u, bh = (18 + (i * 53) % 34) * u, x = (i / 30) * w;
        g.fillStyle = i % 2 ? '#2A1848' : '#331E58'; g.fillRect(x, hz - bh, bw * 1.8, bh);
        g.fillStyle = 'rgba(255,226,122,0.7)';
        for(let y = hz - bh + 2 * u; y < hz - 2 * u; y += 3.4 * u) for(let xx = x + u; xx < x + bw * 1.8 - u; xx += 2.6 * u) if(((xx * 3 + y * 7) | 0) % 5 === 0) g.fillRect(xx, y, u, 1.4 * u);
      }
      break;
    case 'ice':
      for(const [x, s] of [[0.1, 1], [0.35, 1.4], [0.62, 1.1], [0.85, 1.3]]) rep(() => {
        g.fillStyle = '#9DB8D6'; g.beginPath(); g.moveTo(w * x - 30 * u * s, hz); g.lineTo(w * x, hz - 40 * u * s); g.lineTo(w * x + 30 * u * s, hz); g.fill();
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(w * x - 10 * u * s, hz - 27 * u * s); g.lineTo(w * x, hz - 40 * u * s); g.lineTo(w * x + 10 * u * s, hz - 27 * u * s); g.fill();
      });
      break;
    case 'candy':
      rep(() => { cloud(w * 0.2, 24 * u, u); cloud(w * 0.7, 30 * u, u * 0.8); });
      for(const [x, r, c] of [[0.1, 20, '#FFC2DD'], [0.3, 26, '#C9F2E0'], [0.55, 18, '#FFE6A8'], [0.78, 24, '#D9C2FF']]) rep(() => { g.fillStyle = c; g.beginPath(); g.arc(w * x, hz, r * u, Math.PI, 0); g.fill(); });
      break;
    case 'desert':
      g.fillStyle = '#FFF0B0'; g.beginPath(); g.arc(w * 0.6, 55 * u, 16 * u, 0, Math.PI * 2); g.fill();
      for(const [x, bw, bh] of [[0.12, 16, 18], [0.42, 24, 26], [0.8, 14, 14]]) rep(() => { g.fillStyle = '#C46A35'; g.fillRect(w * x, hz - bh * u, bw * u, bh * u); g.fillRect(w * x - 3 * u, hz - bh * u, bw * u + 6 * u, 2 * u); });
      break;
    case 'volcano':
      rep(() => {
        g.fillStyle = '#2A1412'; g.beginPath(); g.moveTo(w * 0.3, hz); g.lineTo(w * 0.47, hz - 44 * u); g.lineTo(w * 0.55, hz - 44 * u); g.lineTo(w * 0.72, hz); g.fill();
        g.fillStyle = '#FF7A1A'; g.beginPath(); g.moveTo(w * 0.47, hz - 44 * u); g.lineTo(w * 0.51, hz - 34 * u); g.lineTo(w * 0.55, hz - 44 * u); g.fill();
        g.fillStyle = 'rgba(90,70,70,0.6)'; for(let i = 0; i < 4; i++){ g.beginPath(); g.arc(w * (0.5 + i * 0.03), hz - (52 + i * 9) * u, (6 + i * 2) * u, 0, Math.PI * 2); g.fill(); }
      });
      hills('#3A1E1A', hz, 8 * u, 4, 1); break;
    case 'space':
      stars(140);
      g.fillStyle = '#7A4FD0'; g.beginPath(); g.arc(w * 0.25, 40 * u, 14 * u, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#E2C8FF'; g.lineWidth = 2 * u; g.beginPath(); g.ellipse(w * 0.25, 40 * u, 24 * u, 5 * u, -0.3, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,62,165,0.18)'; g.beginPath(); g.ellipse(w * 0.7, 30 * u, 30 * u, 12 * u, 0.4, 0, Math.PI * 2); g.fill();
      break;
  }
  farCache = { key, img: c, hz };
  return farCache;
}

/* =========================================================
   THE TURN
========================================================= */
let game = null;
let particles = [];
let texts = [];
let fx = [];                     // effects waiting for the camera (world places)
let shake = createShakeState();
const pending = { lane: 0, hopUntil: 0 };

function newGame(idle){
  const track = trackFor(state.roadLevel);
  const race = createRace(track);
  return {
    idle, track, race, theme: THEMES[track.def.theme], color: currentColor(),
    goAt: idle ? Infinity : performance.now() + COUNTDOWN_S * 1000, endAt: 0, acc: 0,
    score: 0, banner: null, lastCount: -1, bgX: 0, placePop: 0, lastPlace: 6
  };
}
function currentColor(){
  const team = state.roadTeams[state.roadCurrentTeam];
  return team ? team.color : '#E8473C';
}

function startRoadRound(){
  cancelRoadRound();
  startGameMusic('road');
  resizeRoadCanvas();
  game = newGame(false);
  particles = []; texts = []; fx = [];
  shake = createShakeState();
  pending.lane = 0; pending.hopUntil = 0;
  state.roadRoundActive = true;
  state.roadScore = 0;
  document.getElementById('roadScoreDisplay').textContent = '0';
  document.getElementById('roadPlayArea').classList.remove('idle');
  document.getElementById('roadHint').classList.remove('hidden');
  startEngine();

  document.getElementById('roadTimeDisplay').textContent = String(TURN_S);
  setTimerFill(document.getElementById('roadTimerFill'), 1);
  const updateTimerHud = createTimerHud(document.getElementById('roadTimeDisplay'), document.getElementById('roadTimerFill'), TURN_S);
  let last = performance.now();

  function tick(now){
    const dtMs = Math.min(50, now - last);
    noteFrame();
    last = now;
    const dt = dtMs / 1000;
    const driving = now >= game.goAt;
    if(!driving) countdown(now);
    else {
      if(!game.went){ game.went = true; beep(1046, 0.3, 'square', 0.1); }
      game.acc += dt;
      let n = 0;
      while(game.acc >= STEP && n < MAX_STEPS){
        step(now);
        game.acc -= STEP;
        n++;
      }
      if(n === MAX_STEPS) game.acc = 0;
    }
    const k = frameFactor(dtMs);
    stepParticles(particles, k, { gravity: 0.25, dragX: 0.97, dragY: 0.97 });
    stepTexts(k);
    renderRoadCanvas(now, dt);
    const clock = driving ? (now - game.goAt) / 1000 : 0;
    if(!game.endAt) updateTimerHud(Math.max(0, TURN_S - clock));
    setEngine();
    if(clock > 5 && !game.hintGone){ game.hintGone = true; document.getElementById('roadHint').classList.add('hidden'); }
    if(!game.endAt && clock >= TURN_S) endTurn(now);
    if(game.endAt && now >= game.endAt){ finishRoadRound(); return; }
    state.roadRoundRAF = requestAnimationFrame(tick);
  }
  state.roadRoundRAF = requestAnimationFrame(tick);
}

function countdown(now){
  const left = Math.ceil((game.goAt - now) / 1000);
  if(left !== game.lastCount){
    game.lastCount = left;
    if(left > 0) beep(660, 0.14, 'square', 0.08);
  }
}

// One fixed step of the race, with this step's input.
function step(now){
  const race = game.race;
  if(game.endAt){ coast(race); return; }
  let inp = {};
  if(autopilot) inp = raceAutopilot(race);
  else {
    if(pending.lane){ inp.lane = Math.sign(pending.lane); pending.lane -= inp.lane; }
    if(now < pending.hopUntil){ inp.hop = true; }
  }
  for(const e of stepRace(race, inp)) handle(e, now);
  if(race.car.air === 'hop') pending.hopUntil = 0;
  if(race.score !== game.score){
    game.score = race.score;
    state.roadScore = game.score;
    document.getElementById('roadScoreDisplay').textContent = String(game.score);
  }
}

// After TIME!: the race is over and the score is final; the car just
// rolls to a stop (and comes down, if it was in the air) while the
// rivals drive on.
function coast(race){
  const car = race.car, tr = game.track, dt = STEP;
  car.speed = Math.max(0, car.speed - tr.topV * 0.7 * dt);
  car.z += car.speed * dt;
  car.x += car.vx * dt;
  car.vx *= 1 - Math.min(1, dt * 6);
  car.spinT = Math.max(0, car.spinT - dt);
  car.megaT = Math.max(0, car.megaT - dt);
  car.rocketT = Math.max(0, car.rocketT - dt);
  if(car.air){
    car.vh -= tr.gravity * dt;
    car.h += car.vh * dt;
    if(car.air === 'ramp') car.flip += (Math.PI * 2 - car.flip) * Math.min(1, dt * 4);
    if(car.h <= 0){ car.h = 0; car.vh = 0; car.air = null; car.flip = 0; }
  }
  for(const v of race.rivals) v.z += v.speed * dt;
}

function ordinal(n){ return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }

function handle(e, now){
  const P = POINTS;
  switch(e.type){
    case 'coin': fx.push({ ...e, burst: '#FFD23F', n: 6, text: `+${P.coin}`, color: '#FFE27A' }); beep(1320, 0.06, 'square', 0.04); beep(1760, 0.08, 'square', 0.04, 0.05); break;
    case 'gem': fx.push({ ...e, burst: '#5BE7FF', n: 12, text: `+${P.gem}`, color: '#7FE8FF' }); sfxRisingChime([1046, 1318, 1568], { duration: 0.1 }); break;
    case 'hop': fx.push({ ...e, text: `HOP! +${P.hop}`, color: '#FFFFFF' }); beep(880, 0.08, 'triangle', 0.06); break;
    case 'hopStart': beep(520, 0.07, 'sine', 0.05); beep(780, 0.07, 'sine', 0.05, 0.05); break;
    case 'land': if(e.from !== 'hop') beep(180, 0.12, 'triangle', 0.08); break;
    case 'ramp': sfxWhoosh({ intensity: 1.2 }); break;
    case 'pad': beep(300, 0.25, 'sine', 0.08); beep(600, 0.2, 'sine', 0.06, 0.06); fx.push({ ...e, text: 'BOING!', color: '#FF7DB8' }); break;
    case 'stunt': game.banner = { text: 'FLIP!', sub: `+${P.stunt}`, at: now, color: '#FFD23F' }; sfxRisingChime([784, 988, 1175]); break;
    case 'leapfrog': game.banner = { text: 'LEAPFROG!', sub: `+${P.leapfrog}`, at: now, color: '#7CFF8A' }; sfxRisingChime([660, 880, 1100]); break;
    case 'overtake': game.banner = { text: 'OVERTAKE!', sub: `+${P.overtake}  ·  ${ordinal(e.place)} place`, at: now, color: '#7FE8FF' }; sfxRisingChime([523, 659, 784]); game.placePop = now; break;
    case 'first': game.banner = { text: '1ST PLACE!', sub: `+${P.first}`, at: now, color: '#FFD23F', big: true }; sfxRisingChime([784, 988, 1175, 1568], { duration: 0.18 }); fx.push({ x: game.race.car.x, z: game.race.car.z + 600, h: 400, burst: '#FFD23F', n: 30 }); break;
    case 'passedBy': game.placePop = now; break;
    case 'power':
      game.banner = e.what === 'mega' ? { text: 'MEGA CAR!', sub: 'Smash everything!', at: now, color: '#FF7AD9' } : { text: 'ROCKET!', sub: 'Super fast!', at: now, color: '#FF9F1C' };
      sfxRisingChime([523, 784, 1046, 1318], { duration: 0.12 });
      fx.push({ ...e, burst: '#FFB020', n: 16 });
      break;
    case 'smash': case 'smashCar':
      fx.push({ ...e, burst: '#FFFFFF', n: 14, text: `SMASH! +${e.type === 'smash' ? P.smash : P.smashCar}`, color: '#FF7AD9' });
      sfxImpact(1.1); triggerShake(shake, 8); break;
    case 'ring': fx.push({ ...e, h: e.h + 300, burst: '#2EE6FF', n: 14, text: `WARP! +${P.ring}`, color: '#7FE8FF' }); sfxRisingChime([880, 1320, 1760], { duration: 0.08 }); break;
    case 'splat': fx.push({ ...e, burst: '#7E4727', n: 10, text: 'STICKY!', color: '#E0B090' }); beep(140, 0.2, 'sawtooth', 0.06); break;
    case 'spin': fx.push({ ...e, burst: '#DDDDDD', n: 12, text: `BUMP! ${P.bump}`, color: '#FF8A8A' }); sfxImpact(0.8); triggerShake(shake, 6); break;
    case 'lane': beep(420, 0.03, 'square', 0.025); break;
  }
}

function endTurn(now){
  if(game.endAt) return;
  const place = game.race.place;
  game.banner = { text: 'TIME!', sub: `You came ${ordinal(place)}!`, at: now, color: '#FFFFFF', big: true };
  beep(523, 0.35, 'triangle', 0.1);
  game.endAt = now + 1800;
}

/* ---- Particles and words, in screen space ---- */
function stepTexts(k){
  for(const t of texts){ t.y += t.vy * k; t.alpha -= 0.018 * k; }
  texts = texts.filter(t => t.alpha > 0);
}

/* ---- The engine: one quiet hum, higher with speed ---- */
let engine = null;
function startEngine(){
  stopEngine();
  const ctx = ensureAudio();
  const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.value = 60;
  f.type = 'lowpass'; f.frequency.value = 500;
  g.gain.value = 0.0001;
  g.gain.setTargetAtTime(0.02, ctx.currentTime, 0.3);
  o.connect(f).connect(g).connect(audioOut());
  o.start();
  engine = { o, ctx, g, hz: 60, at: 0 };
}
function setEngine(){
  if(!engine || !game) return;
  const car = game.race.car;
  const hz = 60 + 90 * car.speed / game.track.topV;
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

/* ---- Input: lane left / right, hop ---- */
function act(what){
  if(!state.roadRoundActive || !game || game.endAt || performance.now() < game.goAt) return;
  if(what === 'left') pending.lane = Math.max(-2, pending.lane - 1);
  else if(what === 'right') pending.lane = Math.min(2, pending.lane + 1);
  else if(what === 'hop') pending.hopUntil = performance.now() + 160;   // pressed just before landing still counts
}
const KEY_MAP = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'hop', w: 'hop', ' ': 'hop' };
window.addEventListener('keydown', (e) => {
  if(!state.roadRoundActive) return;
  const tag = e.target.tagName;
  if(tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = KEY_MAP[e.key.toLowerCase()];
  if(!k) return;
  e.preventDefault();
  if(!e.repeat) act(k);
});
const controls = document.getElementById('roadControls');
controls.addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('[data-ctl]');
  if(!btn) return;
  e.preventDefault();
  act(btn.dataset.ctl);
  btn.classList.add('held');
  setTimeout(() => btn.classList.remove('held'), 140);
});
controls.addEventListener('contextmenu', (e) => e.preventDefault());
// Tapping the road itself: the left part, the right part, or the middle to hop.
roadCanvasResizer.getCanvas()?.addEventListener('pointerdown', (e) => {
  if(!state.roadRoundActive) return;
  const r = e.currentTarget.getBoundingClientRect();
  const across = (e.clientX - r.left) / r.width;
  act(across < 0.36 ? 'left' : across > 0.64 ? 'right' : 'hop');
});

/* =========================================================
   DRAWING
========================================================= */
const FLAT = { curve: 0, y0: 0, y1: 0 };
let xs = new Float64Array(DRAW + 2), clips = new Float64Array(DRAW + 2);

function renderRoadCanvas(now = performance.now(), dt = 0){
  const canvas = roadCanvasResizer.getCanvas();
  if(!canvas || !canvas.width || !game) return;
  const ctx = roadCanvasResizer.getContext();
  const w = canvas.width, h = canvas.height;
  const T = game.track, th = game.theme, race = game.race, car = race.car;
  const segs = T.segs, L = segs.length;
  const segFor = (i) => i < 0 ? FLAT : segs[i % L];
  const f = FOCAL * h, hz = HORIZON * h;
  const N = isLowQuality() ? DRAW_LITE : DRAW;

  // The camera: behind the car, on the road's bend where the car is.
  const camZ = car.z - CAR_BACK;
  const base = Math.floor(camZ / SEG);
  let dx = -segFor(base).curve * ((camZ - base * SEG) / SEG) * CURVE_K;
  xs[0] = 0;
  for(let n = 0; n <= N; n++){ xs[n + 1] = xs[n] + dx; dx += segFor(base + n).curve * CURVE_K; }
  const cf = (car.z - base * SEG) / SEG, ci = Math.floor(cf);
  const xCar = xs[ci] + (xs[ci + 1] - xs[ci]) * (cf - ci);
  const camX = xCar + car.x * ROAD_W * 0.5;
  // Up in the air the camera rises too: the car stays on the screen
  // (a low-gravity ramp jump goes ~3000 up) but still visibly climbs.
  const shown = Math.min(car.h, 900) * 0.5 + Math.max(0, car.h - 900) * 0.1;
  const camY = roadY(T, car.z) + CAM_H + car.h - shown;
  // The far scenery slides with the bends.
  game.bgX += segFor(Math.floor(car.z / SEG)).curve * (car.speed / T.topV) * dt * w * 0.03;

  ctx.save();
  applyShake(ctx, shake);

  // Sky and far scenery.
  const far = farStrip(th, T.def.theme, w, h);
  const off = ((game.bgX % w) + w) % w;
  ctx.drawImage(far.img, off, 0, w - off, far.hz, 0, 0, w - off, far.hz);
  if(off > 0) ctx.drawImage(far.img, 0, 0, off, far.hz, w - off, 0, off, far.hz);

  // The road, nearest strip first; a strip hidden behind a nearer hill
  // is skipped, and every strip of one colour goes into one path.
  const grassB = new Path2D(), rumA = new Path2D(), rumB = new Path2D(), roadA = new Path2D(), roadB = new Path2D(), lane = new Path2D();
  let maxY = h;
  const quad = (p, x1, y1, w1, x2, y2, w2) => { p.moveTo(x1 - w1, y1); p.lineTo(x1 + w1, y1); p.lineTo(x2 + w2, y2); p.lineTo(x2 - w2, y2); p.closePath(); };
  for(let n = 0; n < N; n++){
    const i = base + n, seg = segFor(i);
    clips[n] = maxY;
    const z1 = i * SEG - camZ, z2 = z1 + SEG;
    if(z1 <= NEAR) continue;
    const s1 = f / z1, s2 = f / z2;
    let X1 = w / 2 + s1 * (xs[n] - camX), Y1 = hz - s1 * (seg.y0 - camY), W1 = s1 * ROAD_W;
    const X2 = w / 2 + s2 * (xs[n + 1] - camX), Y2 = hz - s2 * (seg.y1 - camY), W2 = s2 * ROAD_W;
    if(Y2 >= Y1 || Y2 >= maxY) continue;
    if(Y1 > maxY){ const t = (Y1 - maxY) / (Y1 - Y2); X1 += (X2 - X1) * t; W1 += (W2 - W1) * t; Y1 = maxY; }
    const band = Math.floor(i / 3) & 1;
    if(band) grassB.rect(0, Y2, w, Y1 - Y2 + 0.5);
    const rp = band ? rumB : rumA;
    quad(rp, X1 - W1 * 1.06, Y1, W1 * 0.1, X2 - W2 * 1.06, Y2, W2 * 0.1);
    quad(rp, X1 + W1 * 1.06, Y1, W1 * 0.1, X2 + W2 * 1.06, Y2, W2 * 0.1);
    quad(band ? roadB : roadA, X1, Y1, W1, X2, Y2, W2);
    if(!band){
      for(const k of [-0.31, 0.31]) quad(lane, X1 + W1 * k, Y1, W1 * 0.022, X2 + W2 * k, Y2, W2 * 0.022);
    }
    maxY = Y2;
  }
  clips[N] = maxY;
  ctx.fillStyle = th.ground[0];
  ctx.fillRect(0, Math.min(hz, maxY) - 1, w, h);
  ctx.fillStyle = th.ground[1]; ctx.fill(grassB);
  ctx.fillStyle = th.rumble[0]; ctx.fill(rumA);
  ctx.fillStyle = th.rumble[1]; ctx.fill(rumB);
  ctx.fillStyle = th.road[0]; ctx.fill(roadA);
  ctx.fillStyle = th.road[1]; ctx.fill(roadB);
  ctx.fillStyle = th.lane; ctx.fill(lane);

  // Where something at (z, across, height) lands on the screen.
  const project = (z, x, hh) => {
    const rel = z - camZ;
    if(rel <= NEAR * 4) return null;
    const nf = (z - base * SEG) / SEG, n = Math.floor(nf);
    if(n < 0 || n >= N) return null;
    const fr = nf - n, seg = segFor(base + n);
    const xo = xs[n] + (xs[n + 1] - xs[n]) * fr;
    const y = seg.y0 + (seg.y1 - seg.y0) * fr;
    const s = f / rel;
    return { x: w / 2 + s * (xo + x * ROAD_W - camX), y: hz - s * (y + hh - camY), ground: hz - s * (y - camY), s, clip: clips[n] };
  };

  // Turn waiting effects into particles and words, now the camera is known.
  for(const e of fx){
    const p = project(e.z, e.x, (e.h || 0) + 150);
    if(!p) continue;
    if(e.burst) burst(p.x, p.y, e.burst, e.n || 10, p.s * 6);
    if(e.text) texts.push({ x: p.x, y: p.y - p.s * 200, text: e.text, color: e.color, alpha: 1, vy: -1.2 });
  }
  fx = [];

  // Everything on and beside the road, furthest first; the car goes in
  // at its place, so things it has passed are drawn over it.
  // Scenery is the biggest drawing cost (every picture is a scaled
  // image draw: measured 2026-12-05 at 1440p, CPU slowed 6x, all of it
  // cost ~15fps), so only every other one the track lays out is drawn,
  // and none far off, where it would only be a few pixels. Lite mode
  // looks less far again.
  const list = [];
  const zMax = camZ + N * SEG, sideMax = camZ + (isLowQuality() ? 50 : 90) * SEG;
  for(const sd of T.side){
    const z = sd.seg * SEG;
    if(z < camZ + SEG || (sd.seg & 1)) continue;
    if(z > sideMax) break;
    list.push({ z, side: sd });
  }
  for(const t of race.active) if(!t.got && t.z > camZ && t.z < zMax) list.push({ z: t.z, thing: t });
  for(const v of race.rivals) if(v.z > camZ && v.z < zMax) list.push({ z: v.z, rival: v });
  list.push({ z: car.z - 0.01, car: true });
  list.sort((a, b) => b.z - a.z);
  // Scaled pictures are drawn unsmoothed (a crisp, slightly blocky
  // look) except the cars, the biggest and nearest: smoothing them all
  // cost ~8fps in Neon City at 1440p with the CPU slowed 6x.
  for(const it of list){
    const smooth = !!(it.car || it.rival || (it.thing && it.thing.type === 'traffic'));
    if(ctx.imageSmoothingEnabled !== smooth) ctx.imageSmoothingEnabled = smooth;
    if(it.car) drawCar(ctx, project, now);
    else if(it.side) drawSide(ctx, project, it.side, th);
    else if(it.rival) drawRival(ctx, project, it.rival, now);
    else drawThing(ctx, project, it.thing, now);
  }
  ctx.imageSmoothingEnabled = true;

  // Rocket: speed lines.
  if(car.rocketT > 0){
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(2, h * 0.004);
    ctx.beginPath();
    for(let i = 0; i < 14; i++){
      const a = (i / 14) * Math.PI * 2 + now / 900, r0 = h * (0.25 + ((now / 7 + i * 37) % 100) / 300);
      ctx.moveTo(w / 2 + Math.cos(a) * r0 * 1.6, hz + Math.sin(a) * r0);
      ctx.lineTo(w / 2 + Math.cos(a) * (r0 + h * 0.12) * 1.6, hz + Math.sin(a) * (r0 + h * 0.12));
    }
    ctx.stroke();
  }

  // Particles and words.
  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  if(texts.length){
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = `900 ${Math.round(h * 0.045)}px sans-serif`;
    ctx.lineWidth = h * 0.008; ctx.strokeStyle = INK;
    for(const t of texts){ ctx.globalAlpha = Math.max(0, Math.min(1, t.alpha * 1.5)); ctx.strokeText(t.text, t.x, t.y); ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  drawHud(ctx, w, h, now);
}

function burst(x, y, color, n, size){
  const k = particleCount(n);
  for(let i = 0; i < k; i++){
    const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 5;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3, size: Math.max(3, size * (0.6 + Math.random() * 0.8)), alpha: 1, decay: 0.03, color });
  }
}

// Draws a picture standing at p (its bottom centre), cut off below the
// nearest hill in front of it.
function blit(ctx, pic, p, scale = 1, flip = false, rot = 0, lift = 0){
  const sw = pic.w * p.s * scale, sh = pic.h * p.s * scale;
  if(sw < 3 || p.x + sw / 2 < 0 || p.x - sw / 2 > ctx.canvas.width) return;
  const bottom = p.y - lift;
  const top = bottom - sh;
  if(top >= p.clip) return;
  if(rot || flip){
    ctx.save();
    ctx.translate(p.x, bottom - sh / 2);
    if(rot) ctx.rotate(rot);
    if(flip) ctx.scale(-1, 1);
    ctx.drawImage(pic.img, -sw / 2, -sh / 2, sw, sh);
    ctx.restore();
    return;
  }
  if(bottom > p.clip){
    const k = (p.clip - top) / sh;
    ctx.drawImage(pic.img, 0, 0, pic.img.width, pic.img.height * k, p.x - sw / 2, top, sw, sh * k);
  } else ctx.drawImage(pic.img, p.x - sw / 2, top, sw, sh);
}
function shadow(ctx, p, width, alpha = 0.28){
  if(p.ground > p.clip + 2) return;
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.ground, width * p.s / 2, width * p.s / 10, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSide(ctx, project, sd, th){
  const kinds = th.side;
  const kind = kinds[Math.floor(sd.k * kinds.length)];
  const scale = 0.8 + sd.k * 0.5;
  const pic = picture(kind);
  // Wide pictures (buildings, barns) stand clear of the road's edge.
  const x = Math.sign(sd.x) * Math.max(Math.abs(sd.x), 1.25 + pic.w * scale / 2 / ROAD_W);
  const p = project(sd.seg * SEG, x, 0);
  if(!p) return;
  blit(ctx, sd.x < 0 && kind !== 'neon' && kind !== 'building' ? picture(kind + '~') : pic, p, scale);
}

function drawThing(ctx, project, t, now){
  const kind = t.kind;
  if(t.type === 'coin' || t.type === 'gem'){
    const p = project(t.z, t.x, t.h);
    if(!p) return;
    const spin = Math.abs(Math.cos(now / 220 + t.id));
    const pic = picture(kind);
    const sw = pic.w * p.s, sh = pic.h * p.s;
    if(p.y - sh >= p.clip || sw < 3) return;
    ctx.drawImage(pic.img, p.x - sw * Math.max(0.15, spin) / 2, p.y - sh, sw * Math.max(0.15, spin), sh);
    return;
  }
  if(t.type === 'faller'){
    const p = project(t.z, t.x, 0);
    if(!p) return;
    shadow(ctx, p, 520 * (1.2 - t.fall * 0.6), 0.25 + (1 - t.fall) * 0.2);
    const lift = t.fall * 3200 * p.s;
    if(t.fall > 0){
      ctx.fillStyle = 'rgba(255,140,40,0.55)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - lift - 520 * p.s, 200 * p.s, 600 * p.s, 0, 0, Math.PI * 2); ctx.fill();
    }
    blit(ctx, picture('meteor'), p, 1, false, 0, lift);
    return;
  }
  const p = project(t.z, t.x, t.type === 'ring' ? -150 : 0);
  if(!p) return;
  if(t.type === 'cross'){
    if(kind === 'tumbleweed') blit(ctx, picture(kind), p, 1, false, now / 150 * Math.sign(t.vx), Math.abs(Math.sin(now / 160)) * 120 * p.s);
    else blit(ctx, picture(t.vx < 0 ? kind + '~' : kind), p);
    return;
  }
  if(t.type === 'oncoming'){
    blit(ctx, picture(kind), p, 1, false, -now / 250);
    return;
  }
  if(t.type === 'traffic'){
    blit(ctx, picture(`car${(t.hue || 0) % RIVAL_COLORS.length}`), p);
    return;
  }
  if(t.type === 'box'){
    const bob = Math.sin(now / 200 + t.id) * 60 * p.s;
    shadow(ctx, p, 300);
    blit(ctx, picture('box'), p, 1, false, 0, 120 * p.s + bob);
    return;
  }
  blit(ctx, picture(kind), p);
}

function drawRival(ctx, project, v, now){
  const p = project(v.z, v.x, 0);
  if(!p) return;
  shadow(ctx, p, 560);
  const rot = v.spinT > 0 ? v.spinT * 9 : 0;
  blit(ctx, picture(`car${v.hue}`), p, 1, false, rot, Math.abs(Math.sin(now / 90 + v.id)) * 6 * p.s);
}

function drawCar(ctx, project, now){
  const car = game.race.car;
  const p = project(car.z, car.x, 0);
  if(!p) return;
  const scale = car.megaT > 0 ? 1.7 : 1;
  shadow(ctx, p, 600 * scale, car.h > 0 ? Math.max(0.18, 0.32 - car.h / 5000) : 0.32);
  const lift = car.h * p.s;
  let rot = car.vx * 0.12;
  if(car.spinT > 0) rot += (1 - car.spinT) * Math.PI * 2;
  if(car.air === 'ramp') rot += car.flip;
  const pic = picture('player', game.color);
  // Rocket flames out of the back.
  if(car.rocketT > 0){
    const fl = 0.7 + Math.random() * 0.5;
    for(const sx of [-170, 170]){
      ctx.fillStyle = 'rgba(255,159,28,0.85)';
      ctx.beginPath();
      ctx.ellipse(p.x + sx * p.s * scale, p.y - lift - 60 * p.s, 60 * p.s * scale, 150 * p.s * scale * fl, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,140,0.9)';
      ctx.beginPath();
      ctx.ellipse(p.x + sx * p.s * scale, p.y - lift - 60 * p.s, 30 * p.s * scale, 80 * p.s * scale * fl, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if(car.megaT > 0 && Math.floor(now / 120) % 2 && car.megaT < 1.2) ctx.globalAlpha = 0.6;
  blit(ctx, pic, { ...p, clip: Infinity }, scale, false, rot, lift + Math.abs(Math.sin(now / 70)) * 5 * p.s);
  ctx.globalAlpha = 1;
  // Skid smoke while spinning.
  if(car.spinT > 0 && Math.random() < 0.5) particles.push({ x: p.x + (Math.random() - 0.5) * 300 * p.s, y: p.y, vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random(), size: 30 * p.s * 6, alpha: 0.5, decay: 0.03, color: '#DDDDDD' });
}

function drawHud(ctx, w, h, now){
  const race = game.race, car = race.car;
  const u = h / 100;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  // The place, top left.
  if(!game.idle){
    const pop = Math.max(0, 1 - (now - game.placePop) / 400);
    const pl = ordinal(race.place);
    ctx.font = `900 ${Math.round(8 * u)}px sans-serif`;
    const tw = ctx.measureText(pl).width;
    ctx.font = `800 ${Math.round(3 * u)}px sans-serif`;
    const ow = ctx.measureText('of 6').width;
    ctx.fillStyle = 'rgba(20,26,40,0.6)';
    ctx.beginPath(); ctx.roundRect(1.6 * u, 1.6 * u, tw + ow + 5 * u, 11 * u, 3 * u); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('of 6', 4.4 * u + tw, 8.6 * u);
    ctx.fillStyle = race.place === 1 ? '#FFD23F' : '#FFFFFF';
    ctx.font = `900 ${Math.round(8 * u * (1 + pop * 0.25))}px sans-serif`;
    ctx.fillText(pl, 3.4 * u, 7.4 * u);
  }
  // A power-up's time left, top right.
  const pw = car.megaT > 0 ? ['MEGA', car.megaT / 5, '#FF7AD9'] : car.rocketT > 0 ? ['ROCKET', car.rocketT / 4, '#FF9F1C'] : null;
  if(pw){
    ctx.fillStyle = 'rgba(20,26,40,0.6)';
    ctx.beginPath(); ctx.roundRect(w - 25 * u, 1.6 * u, 23.4 * u, 9 * u, 3 * u); ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = pw[2];
    ctx.font = `900 ${Math.round(3.6 * u)}px sans-serif`;
    ctx.fillText(pw[0], w - 13.3 * u, 4.6 * u);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(w - 22 * u, 7.6 * u, 17.4 * u, 1.6 * u);
    ctx.fillStyle = pw[2]; ctx.fillRect(w - 22 * u, 7.6 * u, 17.4 * u * pw[1], 1.6 * u);
  }
  ctx.textAlign = 'center';
  // The level's name and its twist, between turns and in the countdown.
  if(game.idle || now < game.goAt){
    const def = game.track.def;
    const ly = h * 0.3;
    ctx.font = `900 ${Math.round(6 * u)}px sans-serif`;
    ctx.lineWidth = 1.1 * u; ctx.strokeStyle = INK; ctx.fillStyle = '#FFFFFF';
    ctx.strokeText(`Level ${game.track.index + 1}: ${def.name}`, w / 2, ly);
    ctx.fillText(`Level ${game.track.index + 1}: ${def.name}`, w / 2, ly);
    ctx.font = `800 ${Math.round(3.4 * u)}px sans-serif`;
    ctx.lineWidth = 0.7 * u;
    ctx.fillStyle = def.diff === 'easy' ? '#7CFFB2' : def.diff === 'medium' ? '#FFC83D' : '#FF8A8A';
    ctx.strokeText(DIFF_NAMES[def.diff], w / 2, ly + 6 * u); ctx.fillText(DIFF_NAMES[def.diff], w / 2, ly + 6 * u);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeText(def.twist, w / 2, ly + 11 * u); ctx.fillText(def.twist, w / 2, ly + 11 * u);
  }
  if(!game.idle && now < game.goAt){
    const left = Math.ceil((game.goAt - now) / 1000);
    const k = 1 - ((game.goAt - now) / 1000) % 1;
    ctx.globalAlpha = 1 - k * 0.5;
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = INK; ctx.lineWidth = u * 1.2;
    ctx.font = `900 ${Math.round(18 * u * (1.2 - k * 0.2))}px sans-serif`;
    ctx.strokeText(String(left), w / 2, h * 0.58); ctx.fillText(String(left), w / 2, h * 0.58);
  } else if(!game.idle && now - game.goAt < 700){
    ctx.globalAlpha = 1 - (now - game.goAt) / 700;
    ctx.fillStyle = '#7CFF8A'; ctx.strokeStyle = INK; ctx.lineWidth = u * 1.2;
    ctx.font = `900 ${Math.round(16 * u)}px sans-serif`;
    ctx.strokeText('GO!', w / 2, h * 0.5); ctx.fillText('GO!', w / 2, h * 0.5);
  }
  ctx.globalAlpha = 1;
  const bn = game.banner;
  const life = bn && bn.big ? 2200 : 1200;
  if(bn && now - bn.at < life){
    const k = (now - bn.at) / life;
    ctx.globalAlpha = k < 0.75 ? 1 : (1 - k) * 4;
    const pop = Math.min(1, (now - bn.at) / 140);
    ctx.font = `900 ${Math.round((bn.big ? 12 : 8) * u * (0.7 + 0.3 * pop))}px sans-serif`;
    ctx.lineWidth = u; ctx.strokeStyle = INK; ctx.fillStyle = bn.color;
    const by = h * 0.24;
    ctx.strokeText(bn.text, w / 2, by); ctx.fillText(bn.text, w / 2, by);
    if(bn.sub){
      ctx.font = `800 ${Math.round(4.2 * u)}px sans-serif`;
      ctx.lineWidth = u * 0.6; ctx.fillStyle = '#FFFFFF';
      const sy = by + (bn.big ? 9 : 7) * u;
      ctx.strokeText(bn.sub, w / 2, sy); ctx.fillText(bn.sub, w / 2, sy);
    }
  }
  ctx.restore();
}

// Between turns: the start of the level, with the next team's car. One still frame.
function renderRoadIdle(){
  const canvas = roadCanvasResizer.getCanvas();
  if(!canvas || canvas.width === 0 || state.roadRoundActive) return;
  game = newGame(true);
  // Wake up what's ahead so it's in the picture.
  stepRace(game.race, {});
  particles = []; texts = []; fx = [];
  renderRoadCanvas(performance.now(), 0);
}

/* =========================================================
   ROUND END
========================================================= */
export function cancelRoadRound(){
  if(state.roadRoundRAF) cancelAnimationFrame(state.roadRoundRAF);
  state.roadRoundRAF = null;
  stopEngine();
  if(state.roadRoundActive){
    state.roadRoundActive = false;
    const playArea = document.getElementById('roadPlayArea');
    if(playArea) playArea.classList.add('idle');
    const hint = document.getElementById('roadHint');
    if(hint) hint.classList.add('hidden');
    game = null;
    renderRoadIdle();
    const begin = document.getElementById('roadBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
}

function finishRoadRound(){
  state.roadRoundActive = false;
  state.roadRoundRAF = null;
  stopEngine();
  document.getElementById('roadPlayArea').classList.add('idle');
  document.getElementById('roadHint').classList.add('hidden');

  const team = state.roadTeams[state.roadCurrentTeam];
  team.total += state.roadScore;
  state.roadTurnsPlayed++;
  renderRoadScoreboard();

  showTurnResultModal('roadNextTeamBtn', { teams: state.roadTeams, currentTeamIndex: state.roadCurrentTeam }).then(() => {
    if(state.roadTurnsPlayed >= gameTurns('road')){ endRoadGame(); return; }
    state.roadCurrentTeam = (state.roadCurrentTeam + 1) % state.roadTeams.length;
    // A new lap of turns moves on a level (wrapping after the last).
    if(state.roadTurnsPlayed % state.roadTeams.length === 0){
      state.roadLevel = (state.roadLevel + 1) % LEVELS.length;
      syncLevelPicker();
    }
    renderRoadIdle();
    renderRoadScoreboard();
    renderRoadTurnBanner();
    document.getElementById('roadBeginTurnBtn').disabled = false;
    document.getElementById('roadTimeDisplay').textContent = '--';
    setTimerFill(document.getElementById('roadTimerFill'), 1);
  });
}

function endRoadGame(){
  const winnerText = finishTeamGame({ prefix: 'road', teams: state.roadTeams, hasTimerHud: true, setPlayAreaIdle: true });
  document.getElementById('roadTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* =========================================================
   TEST HOOKS (nothing in the app calls these)
========================================================= */
export function debugRoadInternals(){
  const race = game && game.race, car = race && race.car;
  return {
    active: state.roadRoundActive, levels: LEVELS.map(l => l.name), level: state.roadLevel,
    z: car ? car.z : 0, speed: car ? car.speed : 0, lane: car ? car.lane : 1, x: car ? car.x : 0, h: car ? car.h : 0,
    air: car ? car.air : null, spinning: car ? car.spinT > 0 : false, mega: car ? car.megaT > 0 : false, rocket: car ? car.rocketT > 0 : false,
    place: race ? race.place : 6, score: game ? game.score : 0, counts: race ? { ...race.counts } : {},
    driving: game ? !game.idle && performance.now() >= game.goAt : false, ended: game ? !!game.endAt : false, engine: !!engine
  };
}
export function debugRoadAutopilot(on){ autopilot = !!on; }
let autopilot = false;
// Clears the road ahead: nothing to hit and no cars (tests of steering).
export function debugRoadClear(){
  const race = game && game.race;
  if(!race) return false;
  for(const t of race.things){ t.done = true; t.got = true; }
  race.next = race.things.length;
  race.active = [];
  for(const v of race.rivals) v.z += 1e7;
  return true;
}

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'road',
  endGame: endRoadGame,
  getTeams: () => state.roadTeams,
  renderScoreboard: renderRoadScoreboard,
  cancelRound: cancelRoadRound
});

document.getElementById('roadBackBtn').addEventListener('click', () => goToStage(21));
// A "Next" button's handler lives in the file for the stage it goes TO.
document.getElementById('danceNextStageBtn').addEventListener('click', () => goToStage(22));
