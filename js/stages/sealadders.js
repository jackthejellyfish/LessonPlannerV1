import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { beep, sfxRisingChime, sfxIncorrect } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard, teamColorVars, teamInk, registerTeamFiller } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { ZOMBIE_QUESTIONS, bankOf } from '../content/stage17-zombies.js';
import { finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { startGameMusic, stopGameMusic } from '../music.js';
import { escapeHtml } from '../utils.js';
import { isLowQuality } from '../quality.js';
import { SEA_CHARACTERS, charByColor, charSvg } from '../seaCharacters.js';

/* =========================================================
   STAGE 31 — SEA LADDERS (added 2026-12-06)
   "Snakes and ladders: get creative and silly. Underwater theme. For
   this game you pick different characters rather than colours: make
   some silly fun characters to pick from. Cute animations and fun
   physics would be great."

   Snakes and ladders under the sea, on a 32-square board (8 across, 4
   up, so a class gets to the treasure in a lesson):
   - Each team picks a character on the team screen (a crab in a pirate
     hat, a pufferfish with a monocle, ...) instead of a colour; the
     character's colour is the team's colour everywhere else.
   - A turn: answer a question. Right: roll the dice and hop that many
     squares (a hop each, squash and stretch). Wrong: the current holds
     you still.
   - A BUBBLE LIFT (the ladders) floats you up in a bubble; an EEL (the
     snakes) slurps you down its back. A TREASURE CHEST square: roll
     again (no question).
   - The first to the treasure (square 32) wins at once; otherwise, when
     the rounds run out, the team furthest along. A team's points ARE its
     square, so the scoreboard reads as the race; a penalty (the "−" on
     a pill) moves the character back that many squares.

   Drawing: the board is one SVG, drawn once a game; the characters are
   small DOM layers moved by CSS transforms (a requestAnimationFrame loop
   only while one is moving).
========================================================= */
// Squares a little taller than wide, so the board fills a 16:9 board.
const COLS = 8, ROWS = 4, CELL = 100, CELL_H = 120;
const LEFT = 100, TOP = 10;
const VB_W = LEFT + COLS * CELL, VB_H = TOP * 2 + ROWS * CELL_H;
const FINISH = COLS * ROWS;
const LIFTS = { 3: 14, 7: 23, 12: 20, 19: 30 };
const EELS = { 15: 5, 22: 11, 27: 21, 31: 18 };
const CHESTS = [9, 26];
const TOKEN = 66;               // a character's size, board units
const HOP_MS = 250;

function cellXY(n){
  const r = Math.floor((n - 1) / COLS), i = (n - 1) % COLS;
  const c = r % 2 === 0 ? i : COLS - 1 - i;
  return { x: LEFT + c * CELL + CELL / 2, y: TOP + (ROWS - 1 - r) * CELL_H + CELL_H / 2 };
}
const START = { x: LEFT / 2, y: TOP + (ROWS - 1) * CELL_H + CELL_H / 2 };
const posXY = (p) => p <= 0 ? START : cellXY(Math.min(FINISH, p));

/* =========================================================
   THE BOARD (SVG, 900 x 420)
========================================================= */
const f1 = (n) => Math.round(n * 10) / 10;

// An eel's back, as points from its head (the higher square) to its
// tail: a wave either side of the straight line.
function eelPoints(from, to){
  const a = cellXY(from), b = cellXY(to);
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  const px = -dy / len, py = dx / len;
  const waves = Math.max(1.5, Math.round(len / 110) + 0.5);
  return Array.from({ length: 41 }, (_, k) => {
    const t = k / 40;
    const amp = 20 * Math.sin(t * Math.PI) + 6;
    const off = amp * Math.sin(t * Math.PI * waves * 2);
    return { x: a.x + dx * t + px * off, y: a.y + dy * t + py * off };
  });
}
// A bubble lift's stream: a gentle wiggle up from the lower square.
function liftPoints(from, to){
  const a = cellXY(from), b = cellXY(to);
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  const px = -dy / len, py = dx / len;
  return Array.from({ length: 31 }, (_, k) => {
    const t = k / 30, off = 10 * Math.sin(t * Math.PI * 4);
    return { x: a.x + dx * t + px * off, y: a.y + dy * t + py * off };
  });
}
const pathOf = (pts) => 'M' + pts.map(p => `${f1(p.x)} ${f1(p.y)}`).join(' L');

function drawEel(from, to, k){
  const pts = eelPoints(from, to);
  const thirds = [pts.slice(0, 15), pts.slice(14, 29), pts.slice(28)];
  const widths = [24, 19, 12];
  const body = thirds.map((seg, i) => `<path d="${pathOf(seg)}" class="sea-eel-out" stroke-width="${widths[i] + 6}"/>`).join('') +
    thirds.map((seg, i) => `<path d="${pathOf(seg)}" class="sea-eel-body e${k}" stroke-width="${widths[i]}"/>`).join('') +
    `<path d="${pathOf(pts.slice(2, 36))}" class="sea-eel-spots" />`;
  const h = pts[0], n = pts[2];
  const ang = Math.atan2(h.y - n.y, h.x - n.x) * 180 / Math.PI;
  const head = `<g transform="translate(${f1(h.x)} ${f1(h.y)}) rotate(${f1(ang)})">
    <ellipse cx="0" cy="0" rx="24" ry="17" class="sea-eel-head e${k}"/>
    <path d="M6 6 Q16 12 22 2" fill="none" stroke="#1D2430" stroke-width="3" stroke-linecap="round"/>
    <path d="M12 8 L14 13 L17 8Z" fill="#fff" stroke="#1D2430" stroke-width="1.5"/>
    <circle cx="4" cy="-8" r="7" fill="#fff" stroke="#1D2430" stroke-width="2.5"/><circle cx="6" cy="-8" r="3.5" fill="#1D2430"/>
    <circle cx="-8" cy="-9" r="5.5" fill="#fff" stroke="#1D2430" stroke-width="2.5"/><circle cx="-6" cy="-9" r="2.8" fill="#1D2430"/>
  </g>`;
  return body + head;
}

function drawLift(from, to){
  const pts = liftPoints(from, to);
  const stream = `<path d="${pathOf(pts)}" class="sea-lift-stream"/>`;
  const bubbles = pts.filter((_, k) => k % 2 === 0).map((p, k) =>
    `<circle cx="${f1(p.x + (k % 2 ? 8 : -8))}" cy="${f1(p.y)}" r="${5 + (k * 7) % 9}" class="sea-lift-bubble"/>`).join('');
  const top = cellXY(to);
  return stream + bubbles + `<path d="M${top.x - 14} ${top.y + 30} L${top.x} ${top.y + 16} L${top.x + 14} ${top.y + 30}" class="sea-lift-arrow"/>`;
}

function drawChest(x, y, s = 1){
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-20" y="-6" width="40" height="22" rx="3" fill="#B86B2B" stroke="#1D2430" stroke-width="2.5"/>
    <path d="M-20 -6 Q0 -24 20 -6Z" fill="#D9893F" stroke="#1D2430" stroke-width="2.5"/>
    <rect x="-4" y="-8" width="8" height="10" rx="1.5" fill="#FFD84D" stroke="#1D2430" stroke-width="2"/>
    <circle cx="-12" cy="-14" r="3" fill="#FFE36B"/><circle cx="10" cy="-16" r="2.4" fill="#FFF3B0"/>
  </g>`;
}

// The board's four rows, bottom to top, each its own part of the sea
// (2026-12-06: "make the tiles and the actual board more interesting"):
// two tile colours, a darker edge for the tile's side, and the little
// things lying on its tiles.
const ROW_THEMES = [
  { name: 'Sandy Shallows', a: '#FFE2A8', b: '#FFD48A', edge: '#D9A54E', bits: ['shell', 'starfish', 'pebbles'] },
  { name: 'Coral Reef',     a: '#FFC2C7', b: '#FFAEB6', edge: '#D9737E', bits: ['coral', 'starfish', 'shell'] },
  { name: 'Kelp Forest',    a: '#C6EFB8', b: '#B0E39F', edge: '#6FB25A', bits: ['kelp', 'pebbles', 'snail'] },
  { name: 'The Deep',       a: '#CFC6FF', b: '#BDB2F8', edge: '#7D6FD1', bits: ['glow', 'shell', 'coral'] }
];

// A small thing on a tile, at (x, y), about 26 units across.
function tileBit(kind, x, y, n){
  const flip = n % 2 ? -1 : 1;
  switch(kind){
    case 'shell': return `<g transform="translate(${x} ${y}) scale(${flip} 1)"><path d="M-12 6 Q-14 -10 0 -12 Q14 -10 12 6 Z" fill="#FFF3E6" stroke="#B9826A" stroke-width="2.5" stroke-linejoin="round"/><path d="M0 6 L0 -10 M-6 6 L-5 -9 M6 6 L5 -9" stroke="#D9A58C" stroke-width="2" stroke-linecap="round"/></g>`;
    case 'starfish': return `<path transform="translate(${x} ${y}) rotate(${(n * 37) % 72})" d="M0 -13 L3.5 -4 L13 -4 L5.5 2 L8.5 11 L0 5.5 L-8.5 11 L-5.5 2 L-13 -4 L-3.5 -4 Z" fill="#FF8A5B" stroke="#C4502A" stroke-width="2" stroke-linejoin="round"/>`;
    case 'pebbles': return `<g transform="translate(${x} ${y})"><ellipse cx="-7" cy="3" rx="7" ry="5" fill="#B9C3CF"/><ellipse cx="6" cy="5" rx="5" ry="3.5" fill="#9AA6B4"/><ellipse cx="2" cy="-4" rx="4" ry="3" fill="#D3DAE2"/></g>`;
    case 'coral': return `<path transform="translate(${x} ${y + 10}) scale(${flip} 1)" d="M0 0 L0 -12 M0 -8 L-7 -16 M0 -12 L6 -20 M-7 -16 L-8 -22 M6 -20 L10 -24" fill="none" stroke="#FF6F91" stroke-width="5" stroke-linecap="round"/>`;
    case 'kelp': return `<path transform="translate(${x} ${y + 12}) scale(${flip} 1)" d="M0 0 Q-7 -8 0 -14 Q7 -20 0 -28" fill="none" stroke="#3E9E52" stroke-width="5" stroke-linecap="round"/>`;
    case 'snail': return `<g transform="translate(${x} ${y}) scale(${flip} 1)"><path d="M-12 7 L12 7 Q14 2 9 1" fill="#F4C27A" stroke="#9A6A2E" stroke-width="2" stroke-linejoin="round"/><circle cx="-2" cy="-1" r="8" fill="#E98A5D" stroke="#9A4A2E" stroke-width="2"/><path d="M-2 -1 m-4 0 a4 4 0 1 0 4 -4" fill="none" stroke="#9A4A2E" stroke-width="1.8"/></g>`;
    case 'glow': return `<g transform="translate(${x} ${y})"><circle r="9" fill="#FFF7B0" opacity="0.55"/><circle r="4.5" fill="#FFF27A" stroke="#C9A800" stroke-width="1.5"/></g>`;
  }
  return '';
}

export function boardSvg(){
  const tiles = [], bits = [], nums = [];
  for(let n = 1; n <= FINISH; n++){
    const { x, y } = cellXY(n);
    const r = Math.floor((n - 1) / COLS), c = Math.round((x - LEFT - CELL / 2) / CELL);
    const th = ROW_THEMES[r];
    const x0 = x - 46, y0 = y - CELL_H / 2 + 4, w = 92, h = CELL_H - 10;
    const special = n === FINISH ? 'finish' : CHESTS.includes(n) ? 'chest' : '';
    const face = special === 'finish' ? '#FFD84D' : special === 'chest' ? '#FFE9A8' : (r + c) % 2 ? th.b : th.a;
    const edge = special === 'finish' ? '#D99A00' : special === 'chest' ? '#D9A54E' : th.edge;
    // The tile's side (a darker copy, 6 lower), its face, and a shine.
    tiles.push(`<rect x="${x0}" y="${y0 + 6}" width="${w}" height="${h}" rx="14" fill="${edge}"/>`,
      `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="14" fill="${face}" class="sea-cell${special ? ' ' + special : ''}"/>`,
      `<rect x="${x0 + 8}" y="${y0 + 5}" width="${w - 16}" height="9" rx="4.5" fill="#fff" opacity="0.45"/>`);
    if(special === 'chest') bits.push(drawChest(x + 14, y + 28, 0.85));
    else if(!special && (n * 7) % 3 !== 0) bits.push(tileBit(th.bits[n % th.bits.length], x + (n % 2 ? 22 : 24), y + 30, n));
    if(n !== FINISH) nums.push(`<g class="sea-num-badge"><circle cx="${x - 26}" cy="${y0 + 24}" r="17"/><text x="${x - 26}" y="${y0 + 31}" class="sea-num">${n}</text></g>`);
  }
  // The route, square to square in number order: a dotted trail.
  const route = Array.from({ length: FINISH }, (_, k) => cellXY(k + 1));
  const routeD = `M${START.x + 30} ${START.y} L` + route.map(p => `${p.x} ${p.y}`).join(' L');
  // Little arrows at the end of each row, where the trail turns up.
  const turns = [];
  for(let r = 0; r < ROWS - 1; r++){
    const a = cellXY((r + 1) * COLS);
    turns.push(`<path d="M${a.x - 10} ${a.y - CELL_H / 2 + 14} L${a.x} ${a.y - CELL_H / 2} L${a.x + 10} ${a.y - CELL_H / 2 + 14}" class="sea-route-turn"/>`);
  }
  const fin = cellXY(FINISH);
  return `<svg class="sea-board-svg" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="The Sea Ladders board: 32 squares, bubble lifts up and eels down" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="seaDeep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A9FD6"/><stop offset="1" stop-color="#0B3E73"/></linearGradient>
    </defs>
    <rect width="${VB_W}" height="${VB_H}" fill="url(#seaDeep)"/>
    <polygon points="120,0 220,0 120,${VB_H} 20,${VB_H}" class="sea-ray"/><polygon points="420,0 480,0 380,${VB_H} 300,${VB_H}" class="sea-ray"/><polygon points="700,0 790,0 720,${VB_H} 600,${VB_H}" class="sea-ray"/>
    <path d="M0 ${VB_H} L0 ${VB_H - 40} Q50 ${VB_H - 70} 100 ${VB_H - 46} L100 ${VB_H}Z" fill="#E8C98A"/>
    ${[[20, 300], [70, 250], [40, 180]].map(([x, y], i) => `<path d="M${x} ${VB_H} Q${x - 14} ${y + 60} ${x + 4} ${y + 30} Q${x + 16} ${y} ${x} ${y - 30}" class="sea-weed w${i}"/>`).join('')}
    <g transform="translate(50 130)"><circle r="14" fill="none" stroke="#7A8794" stroke-width="5"/><path d="M0 14 L0 60 M-20 44 Q0 70 20 44" fill="none" stroke="#7A8794" stroke-width="5" stroke-linecap="round"/></g>
    ${tiles.join('')}
    <path d="${routeD}" class="sea-route"/>
    ${turns.join('')}
    ${bits.join('')}
    <rect x="${fin.x - 46}" y="${fin.y - CELL_H / 2 + 4}" width="92" height="${CELL_H - 10}" rx="14" class="sea-finish-ring"/>
    ${drawChest(fin.x, fin.y + 4, 1.3)}
    <text x="${fin.x}" y="${fin.y - 30}" class="sea-finish-label">32</text>
    <text x="${fin.x}" y="${fin.y + 44}" class="sea-finish-label">TREASURE!</text>
    <g class="sea-start"><rect x="8" y="${START.y + 34}" width="84" height="22" rx="8" fill="#FF9F1C" stroke="#1D2430" stroke-width="2.5"/><text x="50" y="${START.y + 50}" class="sea-start-label">START</text></g>
    ${Object.entries(LIFTS).map(([a, b]) => drawLift(Number(a), b)).join('')}
    ${Object.entries(EELS).map(([a, b], k) => drawEel(Number(a), b, k)).join('')}
    ${nums.join('')}
  </svg>`;
}

/* =========================================================
   SETUP: a character per team (in place of a colour)
========================================================= */
let seaRowColors = [];

renderGameIntro('seaSetup', {
  prefix: 'sea',
  title: 'Sea Ladders',
  steps: [
    'Pick a silly sea character for each team. Answer a question right and you roll the dice and swim that many squares.',
    'Land on a BUBBLE LIFT and float up! Land on an EEL’s head and it slurps you down to its tail. A treasure chest: roll again!',
    'The first team to reach the TREASURE wins. No winner when the rounds run out? The team furthest along wins.'
  ],
  scoring: [
    { swatch: '<span class="sea-legend lift"></span>', label: 'Bubble lift: float up', points: 'up!', tone: 'bonus' },
    { swatch: '<span class="sea-legend eel"></span>', label: 'Eel: slide down', points: 'down', tone: 'bad' },
    { swatch: '<span class="sea-legend chest"></span>', label: 'Treasure chest: roll again', points: 'again!', tone: 'bonus' },
    { swatch: '<span class="sea-legend finish">32</span>', label: 'Your points are your square', points: '1 to 32' }
  ],
  tip: 'A wrong answer? The current holds you still: no roll this turn.'
});
const hint = document.querySelector('#seaSetup .gi-panel-hint');
if(hint) hint.textContent = 'Tap a character to change it';

function rowChar(i){ return charByColor(seaRowColors[i]); }

export function renderSeaTeamInputs(count){
  renderTeamSetupRows('seaTeamInputs', 'seaAddTeamBtn', count, seaRowColors, renderSeaTeamInputs);
  // Teams start with no character (2026-12-12, as the colours do): a row
  // keeps its own if nobody above has it, else it shows a "?" to tap.
  for(let i = 0; i < count; i++){
    const mine = rowChar(i);
    if(seaRowColors[i] && (!mine || seaRowColors.slice(0, i).includes(mine.color))) seaRowColors[i] = null;
  }
  document.querySelectorAll('#seaTeamInputs .pop-team-row').forEach((row, i) => decorateRow(row, i));
}
// Start game: a team with no character gets the first one free.
registerTeamFiller('sea', () => {
  document.querySelectorAll('#seaTeamInputs .pop-team-row').forEach((row, i, rows) => {
    if(rowChar(i)) return;
    const used = new Set(seaRowColors.slice(0, rows.length).filter(Boolean));
    seaRowColors[i] = (SEA_CHARACTERS.find(c => !used.has(c.color)) || SEA_CHARACTERS[i]).color;
    decorateRow(row, i);
  });
});

function seaCharButton(row, i){
  let btn = row.querySelector('.sea-char-btn');
  if(!btn){
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sea-char-btn';
    row.insertBefore(btn, row.firstChild);
    btn.addEventListener('click', (e) => { e.stopPropagation(); openCharPicker(btn, i); });
  }
  return btn;
}

function decorateRow(row, i){
  const c = rowChar(i);
  if(!c){
    ['--tc', '--tc-ink'].forEach(p => row.style.removeProperty(p));
    row.style.borderColor = '';
    row.style.background = '';
    const sw = row.querySelector('.team-color-swatch');
    if(sw){ sw.dataset.color = ''; sw.style.background = ''; }
    const btn = seaCharButton(row, i);
    btn.classList.add('unset');
    btn.innerHTML = '';
    btn.setAttribute('aria-label', 'Pick a character');
    btn.title = 'Pick a character';
    const input = row.querySelector('input');
    if(input && SEA_CHARACTERS.some(o => o.name === input.value)) input.value = `Team ${i + 1}`;
    return;
  }
  row.style.setProperty('--tc', c.color);
  row.style.setProperty('--tc-ink', teamInk(c.color));
  row.style.borderColor = teamInk(c.color);
  row.style.background = `color-mix(in srgb, ${c.color} 10%, var(--surface))`;
  const sw = row.querySelector('.team-color-swatch');
  if(sw){ sw.dataset.color = c.color; sw.style.background = c.color; }
  const btn = seaCharButton(row, i);
  btn.classList.remove('unset');
  btn.innerHTML = charSvg(c);
  btn.setAttribute('aria-label', `Character: ${c.name}. Change it`);
  btn.title = c.name;
  const input = row.querySelector('input');
  // A name still "Team 2", or another character's name, follows the
  // character.
  if(input && (/^Team \d+$/.test(input.value) || SEA_CHARACTERS.some(o => o.name === input.value))) input.value = c.name;
}

let pickerEl = null;
function closeCharPicker(){
  if(pickerEl){ pickerEl.remove(); pickerEl = null; }
  document.removeEventListener('click', onPickerOutside, true);
  document.removeEventListener('keydown', onPickerKey);
}
function onPickerOutside(e){ if(pickerEl && !pickerEl.contains(e.target)) closeCharPicker(); }
function onPickerKey(e){ if(e.key === 'Escape') closeCharPicker(); }
function openCharPicker(anchor, i){
  closeCharPicker();
  const count = document.querySelectorAll('#seaTeamInputs .pop-team-row').length;
  const taken = seaRowColors.slice(0, count).filter((_, k) => k !== i);
  pickerEl = document.createElement('div');
  pickerEl.className = 'sea-char-pop';
  pickerEl.setAttribute('role', 'dialog');
  pickerEl.setAttribute('aria-label', 'Pick a character');
  pickerEl.innerHTML = `<p class="sea-char-pop-title">Pick a character</p><div class="sea-char-grid">${SEA_CHARACTERS.map(c => {
    const used = taken.includes(c.color);
    return `<button type="button" class="sea-char-opt${c.color === seaRowColors[i] ? ' on' : ''}" data-char="${c.id}" ${used ? 'disabled' : ''} style="${teamColorVars(c.color)}">
      ${charSvg(c)}<span class="sea-char-name">${escapeHtml(c.name)}</span>${used ? '<span class="sea-char-taken">taken</span>' : ''}
    </button>`;
  }).join('')}</div>`;
  document.body.appendChild(pickerEl);
  const r = anchor.getBoundingClientRect();
  const pw = pickerEl.offsetWidth, ph = pickerEl.offsetHeight;
  pickerEl.style.left = `${Math.max(8, Math.min(window.innerWidth - pw - 8, r.left))}px`;
  pickerEl.style.top = `${r.bottom + 8 + ph > window.innerHeight ? Math.max(8, r.top - ph - 8) : r.bottom + 8}px`;
  pickerEl.addEventListener('click', (e) => {
    const b = e.target.closest('.sea-char-opt');
    if(!b || b.disabled) return;
    const c = SEA_CHARACTERS.find(x => x.id === b.dataset.char);
    seaRowColors[i] = c.color;
    const row = document.querySelectorAll('#seaTeamInputs .pop-team-row')[i];
    if(row) decorateRow(row, i);
    beep(660, 0.06, 'triangle', 0.08);
    beep(990, 0.08, 'triangle', 0.06, 0.05);
    closeCharPicker();
  });
  setTimeout(() => {
    document.addEventListener('click', onPickerOutside, true);
    document.addEventListener('keydown', onPickerKey);
  }, 0);
}

renderSeaTeamInputs(2);
wireAddTeamButton('seaTeamInputs', 'seaAddTeamBtn', renderSeaTeamInputs);

document.getElementById('seaStartBtn').addEventListener('click', () => {
  closeCharPicker();
  state.seaTeams = readTeamsFromSetup('sea', seaRowColors).map((t, i) => Object.assign(t, { char: rowChar(i) || SEA_CHARACTERS[i], pos: 0 }));
  state.seaCurrentTeam = 0;
  state.seaTurnsPlayed = 0;
  state.seaQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds('sea', state.seaTeams.length));
  state.seaQuestionsAsked = 0;
  state.seaPhase = 'intro';
  showGameScreen('sea');
  el('seaBoard').innerHTML = boardSvg();
  buildTokens();
  renderSeaScoreboard();
  renderSeaTurnBanner();
  ensureSeaLayout();
  showTurnCard();
});

const el = (id) => document.getElementById(id);
const team = () => state.seaTeams[state.seaCurrentTeam];

function renderSeaScoreboard(){
  renderTeamScoreboard('seaTeamList', state.seaTeams, state.seaPhase === 'over' ? -1 : state.seaCurrentTeam);
}
function renderSeaTurnBanner(){
  renderTurnBanner('sea', team(), state.seaTurnsPlayed + 1);
}

// A penalty (the "−" on a team's pill) or Reset scores changes a total:
// the character moves back to match.
new MutationObserver(() => {
  if(!state.seaTeams.length || animating) return;
  let moved = false;
  state.seaTeams.forEach(t => {
    const want = Math.max(0, Math.min(FINISH - 1, t.total));
    if(want !== t.pos || t.total !== want){
      t.pos = want;
      t.total = want;
      moved = true;
    }
  });
  if(moved){ placeAll(); if(state.seaPhase !== 'over') renderSeaScoreboard(); updateCardSquare(); }
}).observe(el('seaTeamList'), { childList: true });

/* =========================================================
   THE CHARACTERS ON THE BOARD
========================================================= */
let boardPx = 0;      // the board's width in pixels (units -> px)
let animating = false;
let animToken = 0;    // bumped to abort a running animation

function buildTokens(){
  el('seaTokens').innerHTML = state.seaTeams.map((t, i) => `
    <div class="sea-token" data-team="${i}" style="${teamColorVars(t.color)}">
      <div class="sea-token-shadow"></div>
      <div class="sea-token-body">${charSvg(t.char)}</div>
      <div class="sea-token-bubble"></div>
    </div>`).join('');
  placeAll();
}

// Characters sharing a square stand side by side.
const SHARE = [[0, 0], [-20, -6], [20, -6], [-10, 14], [10, 14], [0, -20]];
// At the start they line up two by two up the sandbank.
function slotOf(i){
  const t = state.seaTeams[i];
  if(t.pos === 0){
    const k = state.seaTeams.filter((o, j) => j < i && o.pos === 0).length;
    return [k % 2 ? 20 : -20, -Math.floor(k / 2) * 62 + (k % 2 ? -14 : 0)];
  }
  const same = state.seaTeams.map((o, k) => ({ o, k })).filter(({ o }) => o.pos === t.pos);
  if(same.length < 2) return [0, 0];
  return SHARE[same.findIndex(({ k }) => k === i) % SHARE.length];
}
function setToken(i, x, y, { lift = 0, sx = 1, sy = 1, rot = 0 } = {}){
  const node = document.querySelector(`#seaTokens [data-team="${i}"]`);
  if(!node) return;
  const k = boardPx / VB_W, size = TOKEN * k;
  node.style.width = node.style.height = `${size}px`;
  node.style.transform = `translate(${(x * k - size / 2).toFixed(1)}px, ${(y * k - size * 0.62).toFixed(1)}px)`;
  const body = node.firstElementChild.nextElementSibling;
  body.style.transform = `translateY(${(-lift * k).toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
  node.firstElementChild.style.transform = `scale(${(1 - Math.min(0.5, lift / 120)).toFixed(3)})`;
  node.style.zIndex = String(Math.round(y));
}
function placeAll(){
  state.seaTeams.forEach((t, i) => {
    const p = posXY(t.pos), [ox, oy] = slotOf(i);
    setToken(i, p.x + ox, p.y + oy);
  });
  const cur = document.querySelectorAll('#seaTokens .sea-token');
  cur.forEach((n, i) => n.classList.toggle('current', i === state.seaCurrentTeam && state.seaPhase !== 'over'));
}

/* ---- Moving: a hop a square, a ride in a bubble, a slide down an eel ---- */
function run(ms, frame){
  const my = animToken;
  return new Promise(resolve => {
    const start = performance.now();
    function step(now){
      if(my !== animToken){ resolve(false); return; }
      const k = Math.min(1, (now - start) / ms);
      frame(k);
      if(k < 1) state.seaRAF = requestAnimationFrame(step);
      else resolve(true);
    }
    state.seaRAF = requestAnimationFrame(step);
  });
}

async function hop(i, from, to){
  const a = posXY(from), b = posXY(to);
  beep(440 + Math.min(to, 32) * 14, 0.06, 'triangle', 0.08);
  const ok = await run(HOP_MS, (k) => {
    const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
    const lift = Math.sin(k * Math.PI) * 46;
    // Crouch, stretch up, squash on landing.
    const sy = k < 0.15 ? 1 - k * 1.4 : k > 0.85 ? 1 - (1 - k) * 1.6 : 1.12;
    const sx = 2 - sy;
    setToken(i, x, y, { lift, sx, sy, rot: (b.x - a.x) * 0.03 * Math.sin(k * Math.PI) });
  });
  return ok;
}

async function rideLift(i, from, to){
  const pts = liftPoints(from, to);
  const node = document.querySelector(`#seaTokens [data-team="${i}"]`);
  node.classList.add('in-bubble');
  bubbleSound();
  const ok = await run(1500, (k) => {
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const p = pts[Math.min(pts.length - 1, Math.floor(e * (pts.length - 1)))];
    const wob = Math.sin(k * Math.PI * 6) * 0.06;
    setToken(i, p.x, p.y, { lift: 10, sx: 1 + wob, sy: 1 - wob, rot: Math.sin(k * Math.PI * 4) * 8 });
  });
  node.classList.remove('in-bubble');
  popBubbles(posXY(to));
  beep(1200, 0.05, 'sine', 0.08);
  return ok;
}

async function slideEel(i, from, to){
  const pts = eelPoints(from, to);
  // GULP, then a slide down its back, spinning.
  beep(150, 0.12, 'square', 0.08);
  beep(110, 0.15, 'square', 0.07, 0.1);
  for(let k = 0; k < 10; k++) beep(900 - k * 60, 0.07, 'sine', 0.06, 0.2 + k * 0.08);
  const ok = await run(1500, (k) => {
    const e = k * k * (3 - 2 * k);
    const p = pts[Math.min(pts.length - 1, Math.floor(e * (pts.length - 1)))];
    setToken(i, p.x, p.y, { lift: 6, sx: 1, sy: 1, rot: e * 720 });
  });
  return ok;
}

function bubbleSound(){
  for(let k = 0; k < 8; k++) beep(400 + k * 90 + Math.random() * 60, 0.05, 'sine', 0.06, k * 0.13);
}

function popBubbles(at){
  if(isLowQuality()) return;
  const k = boardPx / VB_W;
  const box = document.createElement('div');
  box.className = 'sea-pop';
  box.style.transform = `translate(${(at.x * k).toFixed(0)}px, ${(at.y * k - 30 * k).toFixed(0)}px)`;
  box.innerHTML = Array.from({ length: 10 }, (_, n) => {
    const a = n / 10 * Math.PI * 2, d = 30 + Math.random() * 30;
    return `<i style="--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d - 20)}px"></i>`;
  }).join('');
  el('seaTokens').appendChild(box);
  setTimeout(() => box.remove(), 900);
}

/* =========================================================
   THE TURN CARD (beside the board)
========================================================= */
function showTurnCard(message = '', kind = ''){
  const t = team();
  el('seaCard').style.cssText = teamColorVars(t.color);
  el('seaBigDie').style.cssText = teamColorVars(t.color);
  el('seaCardChar').innerHTML = charSvg(t.char);
  el('seaCardName').textContent = t.name;
  el('seaCardLine').textContent = message || `“${t.char.line}”`;
  el('seaCardLine').className = `sea-card-line ${kind}`;
  updateCardSquare();
  const phase = state.seaPhase;
  el('seaBeginTurnBtn').classList.toggle('hidden', phase !== 'intro');
  el('seaBeginTurnBtn').disabled = false;
  el('seaRollBtn').classList.toggle('hidden', phase !== 'roll');
  el('seaNextBtn').classList.toggle('hidden', phase !== 'done');
  el('seaDie').classList.toggle('hidden', !(phase === 'roll' || phase === 'rolling' || phase === 'moving' || phase === 'done'));
  if(phase === 'done'){
    const last = state.seaTurnsPlayed >= gameTurns('sea');
    el('seaNextBtn').textContent = last ? 'See the winners! ★' : `Next: ${state.seaTeams[(state.seaCurrentTeam + 1) % state.seaTeams.length].name} ▶`;
  }
}
function updateCardSquare(){
  const t = state.seaTeams[state.seaCurrentTeam];
  if(!t) return;
  el('seaCardSquare').textContent = t.pos === 0 ? 'At the start' : `Square ${t.pos} of ${FINISH}`;
}

// The dice (2026-12-06: "the dice is hard to see"): an SVG face with
// big pips, beside the character on the card, and a BIG one that
// tumbles over the middle of the board while it rolls and shows the
// number it lands on before the character swims.
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function dieFace(n){
  const pips = PIPS[n].map(k => `<circle cx="${25 + (k % 3) * 25}" cy="${25 + Math.floor(k / 3) * 25}" r="9.5"/>`).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="8" width="92" height="88" rx="20" class="sea-die-side"/><rect x="4" y="4" width="92" height="88" rx="20" class="sea-die-face"/><g class="sea-die-pips" transform="translate(0 -2)">${pips}</g></svg>`;
}
function setDie(n){
  el('seaDie').innerHTML = dieFace(n);
  el('seaDie').dataset.face = String(n);
  el('seaDie').setAttribute('aria-label', `The dice: ${n}`);
  el('seaBigDieFace').innerHTML = dieFace(n);
}

/* =========================================================
   THE TURN
========================================================= */
function nextSeaQuestion(){
  if(state.seaQuestionsAsked >= state.seaQuestionOrder.length){
    state.seaQuestionOrder = state.seaQuestionOrder.concat(pickQuestions(ZOMBIE_QUESTIONS));
  }
  const n = state.seaQuestionsAsked++;
  return { q: state.seaQuestionOrder[n], n };
}

el('seaBeginTurnBtn').addEventListener('click', async () => {
  if(state.seaPhase !== 'intro') return;
  el('seaBeginTurnBtn').disabled = true;
  state.seaPhase = 'question';
  const { q, n } = nextSeaQuestion();
  const right = await askTeamQuestion(q, bankOf(q), n);
  if(state.seaPhase !== 'question') return;
  if(right){
    state.seaPhase = 'roll';
    setDie(6);
    showTurnCard('Right! Roll the dice!', 'good');
    setTimeout(() => { if(state.seaPhase === 'roll') el('seaRollBtn').focus({ preventScroll: true }); }, 50);
  } else {
    state.seaPhase = 'done';
    state.seaTurnsPlayed++;
    sfxIncorrect();
    showTurnCard('Oh no! The current holds you still.', 'bad');
  }
});

el('seaRollBtn').addEventListener('click', () => roll());

async function roll(forced){
  if(state.seaPhase !== 'roll') return;
  state.seaPhase = 'rolling';
  showTurnCard('Rolling…');
  startGameMusic('sea');
  const die = el('seaDie'), big = el('seaBigDie');
  el('seaBigDieNum').textContent = '';
  big.classList.remove('hidden', 'landed', 'leaving');
  for(const d of [die, big]){ d.classList.remove('rolling'); void d.offsetWidth; d.classList.add('rolling'); }
  const ticker = setInterval(() => { setDie(1 + Math.floor(Math.random() * 6)); beep(700 + Math.random() * 400, 0.025, 'square', 0.03); }, 80);
  await new Promise(r => setTimeout(r, 750));
  clearInterval(ticker);
  if(state.seaPhase !== 'rolling'){ big.classList.add('hidden'); return; }
  const n = forced || state.seaForceRoll || 1 + Math.floor(Math.random() * 6);
  setDie(n);
  die.classList.remove('rolling');
  big.classList.remove('rolling');
  // The number, big, for the class to read (and count along).
  el('seaBigDieNum').textContent = `${n}!`;
  big.classList.add('landed');
  beep(523, 0.1, 'triangle', 0.1);
  await new Promise(r => setTimeout(r, 750));
  big.classList.add('leaving');
  setTimeout(() => big.classList.add('hidden'), 260);
  if(state.seaPhase !== 'rolling') return;
  await move(n);
}

async function move(n){
  const i = state.seaCurrentTeam, t = team();
  state.seaPhase = 'moving';
  showTurnCard(`${n}! Swim, ${t.char.name.split(' ')[0]}, swim!`);
  animating = true;
  animToken++;
  const from = t.pos, to = Math.min(FINISH, from + n);
  // The logical move first: leaving mid-animation lands it there.
  t.pos = to;
  for(let p = from; p < to; p++){
    if(!await hop(i, p, p + 1)) return;
  }
  let msg = '', kind = '';
  if(LIFTS[t.pos]){
    const top = LIFTS[t.pos];
    showTurnCard('A BUBBLE LIFT! Wheee, up you go!', 'good');
    t.pos = top;
    if(!await rideLift(i, to, top)) return;
    msg = `Up to square ${top}!`; kind = 'good';
  } else if(EELS[t.pos]){
    const tail = EELS[t.pos];
    showTurnCard('Uh-oh… an EEL! SLUUURP!', 'bad');
    t.pos = tail;
    if(!await slideEel(i, to, tail)) return;
    msg = `Down to square ${tail}. Oops!`; kind = 'bad';
  }
  animating = false;
  t.total = t.pos;
  placeAll();
  renderSeaScoreboard();
  stopGameMusic();
  if(t.pos >= FINISH){
    sfxRisingChime([523, 659, 784, 1047, 1319, 1568], { stagger: 0.08 });
    showTurnCard(`${t.name} found the TREASURE!`, 'good');
    t.total += 5;   // the finisher wins, whatever anyone else has
    setTimeout(() => endSeaGame(), 1200);
    state.seaPhase = 'finishing';
    return;
  }
  if(CHESTS.includes(t.pos)){
    sfxRisingChime([784, 988, 1175], { stagger: 0.07 });
    state.seaPhase = 'roll';
    showTurnCard('TREASURE CHEST! Roll again!', 'good');
    return;
  }
  sfxRisingChime(kind === 'bad' ? [392, 330] : [523, 659, 784], { stagger: 0.07 });
  state.seaTurnsPlayed++;
  state.seaPhase = 'done';
  showTurnCard(msg || `Square ${t.pos}!`, kind);
}

el('seaNextBtn').addEventListener('click', () => {
  if(state.seaPhase !== 'done') return;
  if(state.seaTurnsPlayed >= gameTurns('sea')){ endSeaGame(); return; }
  state.seaCurrentTeam = (state.seaCurrentTeam + 1) % state.seaTeams.length;
  state.seaPhase = 'intro';
  renderSeaScoreboard();
  renderSeaTurnBanner();
  placeAll();
  showTurnCard();
});

/* =========================================================
   LAYOUT, END, CANCEL
========================================================= */
export function ensureSeaLayout(){
  const col = el('seaBoardCol');
  const box = el('seaBoardBox');
  if(!col || !box) return;
  const r = col.getBoundingClientRect();
  if(!r.width || !r.height) return;
  const w = Math.floor(Math.min(r.width, r.height * VB_W / VB_H));
  box.style.width = `${w}px`;
  box.style.height = `${Math.floor(w * VB_H / VB_W)}px`;
  boardPx = w;
  if(state.seaTeams.length && !animating) placeAll();
}
new ResizeObserver(() => ensureSeaLayout()).observe(el('seaBoardCol'));

// Leaving mid-move: the move is finished at once (the characters jump
// to where they were going), so nothing is lost.
export function cancelSeaRound(){
  if(state.seaRAF) cancelAnimationFrame(state.seaRAF);
  state.seaRAF = null;
  if(animating){
    animToken++;
    animating = false;
    document.querySelectorAll('#seaTokens .in-bubble').forEach(n => n.classList.remove('in-bubble'));
    const t = team();
    if(t){
      t.total = t.pos;
      if(t.pos >= FINISH){ state.seaPhase = 'finishing'; endSeaGame(); }
      else if(CHESTS.includes(t.pos)){ state.seaPhase = 'roll'; }
      else { state.seaTurnsPlayed++; state.seaPhase = 'done'; }
      placeAll();
      renderSeaScoreboard();
      if(state.seaPhase !== 'over') showTurnCard();
    }
  } else if(state.seaPhase === 'rolling'){
    state.seaPhase = 'roll';
    el('seaDie').classList.remove('rolling');
    el('seaBigDie').classList.add('hidden');
    showTurnCard('Roll the dice!');
  }
}

function endSeaGame(){
  if(state.seaPhase === 'over') return;
  animToken++;
  animating = false;
  state.seaPhase = 'over';
  stopGameMusic();
  ['seaRollBtn', 'seaNextBtn'].forEach(id => el(id).classList.add('hidden'));
  placeAll();
  renderSeaScoreboard();
  const winnerText = finishTeamGame({ prefix: 'sea', teams: state.seaTeams, setPlayAreaIdle: true });
  el('seaTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* ---- Test hooks (nothing in the app calls these) ---- */
export function debugSeaInternals(){
  return {
    phase: state.seaPhase, current: state.seaCurrentTeam, turns: state.seaTurnsPlayed, total: gameTurns('sea'),
    pos: state.seaTeams.map(t => t.pos), scores: state.seaTeams.map(t => t.total), chars: state.seaTeams.map(t => t.char.id), animating
  };
}
// Puts the current team on square p (and skips the question): the next
// roll of n is forced.
export function debugSeaSetUp(p, n){
  const t = team();
  if(!t) return;
  t.pos = p; t.total = p;
  state.seaForceRoll = n || 0;
  state.seaPhase = 'roll';
  placeAll();
  setDie(6);
  showTurnCard('Roll the dice!');
}
export const SEA_BOARD = { LIFTS, EELS, CHESTS, FINISH };

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'sea',
  endGame: endSeaGame,
  getTeams: () => state.seaTeams,
  renderScoreboard: () => { renderSeaScoreboard(); },
  cancelRound: cancelSeaRound,
  beforePlayAgain: () => { animToken++; animating = false; state.seaPhase = 'intro'; ['seaRollBtn', 'seaNextBtn'].forEach(id => el(id).classList.add('hidden')); }
});

el('seaBackBtn').addEventListener('click', () => goToStage(26));
// A "Next" button's handler lives in the file for the stage it goes TO.
el('sealNextStageBtn').addEventListener('click', () => goToStage(27));
