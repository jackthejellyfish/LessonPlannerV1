import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { escapeHtml } from '../utils.js';
import { getCurrentLesson } from '../lessons.js';
import { confirmDialog } from '../confirmDialog.js';
import { sfxCorrect, sfxFanfare } from '../audio.js';
import { WORDSEARCH_WORDS } from '../content/wordsearch.js';
import { buildWordsearch, lineCells } from '../wordsearchGrid.js';
import { printActivity } from './activityPrint.js';

/* =========================================================
   STAGE 10 — WORD SEARCH (added 2026-12-05)
   Ten of the lesson's words hidden in a 12 x 12 grid. On the board a
   student drags across a word (or taps its first and last letter) and a
   found word gets a coloured band and is ticked off the list. "Print
   puzzle" gives the same grid on paper: the puzzle is built from the
   lesson and the puzzle number, so the board and the printouts always
   match. "New puzzle" moves to the next number; "Print answers" gives
   the teacher's key.
========================================================= */
const COLORS = ['#F2994A', '#56CCF2', '#6FCF97', '#BB6BD9', '#EB5757', '#F2C94C', '#2D9CDB', '#3DBB7A', '#FF8FB1', '#9B8AFB'];

const gridEl = document.getElementById('findGrid');
const linesEl = document.getElementById('findLines');

let puzzle = null;
let puzzleKey = '';
function currentPuzzle(){
  const key = `${state.currentLesson}:${state.findPuzzle}`;
  if(key !== puzzleKey){ puzzle = buildWordsearch(WORDSEARCH_WORDS, key); puzzleKey = key; }
  return puzzle;
}

// A band over a word: from the middle of its first letter to the middle of its last.
function band(q, cls, color){
  const L = q.word.length - 1;
  return `<line class="${cls}" x1="${q.x + 0.5}" y1="${q.y + 0.5}" x2="${q.x + q.dx * L + 0.5}" y2="${q.y + q.dy * L + 0.5}"${color ? ` style="stroke:${color}"` : ''}/>`;
}

function drawBands(){
  const p = currentPuzzle();
  linesEl.innerHTML = p.placed.map((q, i) => state.findFound.has(i) ? band(q, 'fd-found', COLORS[i % COLORS.length])
    : state.findShowAll ? band(q, 'fd-answer') : '').join('')
    + '<line class="fd-live" id="findLive" x1="0" y1="0" x2="0" y2="0" visibility="hidden"/>';
}

function renderWords(){
  const n = WORDSEARCH_WORDS.length, found = state.findFound.size;
  document.getElementById('findWords').innerHTML = WORDSEARCH_WORDS.map((w, i) => {
    const f = state.findFound.has(i);
    return `<li class="fd-word${f ? ' found' : ''}${!f && state.findShowAll ? ' shown' : ''}" style="--c:${COLORS[i % COLORS.length]}">${escapeHtml(w)}</li>`;
  }).join('');
  document.getElementById('findCount').textContent = `${found} of ${n} found`;
  document.getElementById('findBar').style.width = `${(found / n) * 100}%`;
  // All found: the well done message takes the place of how to play.
  document.getElementById('findDone').classList.toggle('hidden', found < n);
  document.querySelector('#stage10 .fd-how').classList.toggle('hidden', found === n);
  document.getElementById('findShowBtn').textContent = state.findShowAll ? 'Hide answers' : 'Show answers';
}

export function renderWordsearch(){
  const p = currentPuzzle();
  gridEl.style.setProperty('--n', p.size);
  gridEl.innerHTML = p.rows.map((row, y) => [...row].map((ch, x) =>
    `<span class="fd-cell" data-x="${x}" data-y="${y}">${ch}</span>`).join('')).join('');
  linesEl.setAttribute('viewBox', `0 0 ${p.size} ${p.size}`);
  pending = null;
  drawBands();
  renderWords();
}

/* ---------- Finding a word: drag, or tap the first and last letter ---------- */
let drag = null;    // { x, y, ex, ey } while a finger or the mouse is down
let pending = null; // [x, y]: a tapped first letter, waiting for the last one

function cellAt(e){
  const r = gridEl.getBoundingClientRect(), n = currentPuzzle().size;
  const x = Math.floor(((e.clientX - r.left) / r.width) * n);
  const y = Math.floor(((e.clientY - r.top) / r.height) * n);
  return [Math.max(0, Math.min(n - 1, x)), Math.max(0, Math.min(n - 1, y))];
}

// The end of a straight line (across, down or diagonal) from (x, y)
// towards (cx, cy), kept inside the grid.
function snap(x, y, cx, cy){
  const dx = cx - x, dy = cy - y;
  if(!dx && !dy) return [x, y];
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  const ux = Math.round(Math.cos(a)), uy = Math.round(Math.sin(a));
  const n = currentPuzzle().size;
  let len = Math.max(Math.abs(dx), Math.abs(dy));
  while(len > 0 && (x + ux * len < 0 || x + ux * len >= n || y + uy * len < 0 || y + uy * len >= n)) len--;
  return [x + ux * len, y + uy * len];
}

function showLive(x1, y1, x2, y2, cls = 'fd-live'){
  const live = document.getElementById('findLive');
  live.setAttribute('class', cls);
  live.setAttribute('x1', x1 + 0.5); live.setAttribute('y1', y1 + 0.5);
  live.setAttribute('x2', x2 + 0.5); live.setAttribute('y2', y2 + 0.5);
  live.setAttribute('visibility', 'visible');
}
const hideLive = () => document.getElementById('findLive')?.setAttribute('visibility', 'hidden');

function setPending(cell){
  gridEl.querySelector('.fd-cell.pending')?.classList.remove('pending');
  pending = cell;
  if(cell) gridEl.querySelector(`.fd-cell[data-x="${cell[0]}"][data-y="${cell[1]}"]`)?.classList.add('pending');
}

let missTimer = null;
function trySelect(x1, y1, x2, y2){
  const cells = lineCells(x1, y1, x2, y2);
  if(!cells) return;
  const rows = currentPuzzle().rows;
  const text = cells.map(([x, y]) => rows[y][x]).join('');
  const back = [...text].reverse().join('');
  const i = WORDSEARCH_WORDS.findIndex((w, k) => !state.findFound.has(k) && (w === text || w === back));
  if(i < 0){
    // Not a word: show the line in red for a moment.
    showLive(x1, y1, x2, y2, 'fd-live fd-miss');
    clearTimeout(missTimer);
    missTimer = setTimeout(hideLive, 450);
    return;
  }
  state.findFound.add(i);
  drawBands();
  renderWords();
  if(state.findFound.size === WORDSEARCH_WORDS.length) sfxFanfare(); else sfxCorrect();
}

gridEl.addEventListener('pointerdown', (e) => {
  if(e.button > 0) return;
  e.preventDefault();
  const [x, y] = cellAt(e);
  drag = { x, y, ex: x, ey: y };
  gridEl.setPointerCapture(e.pointerId);
  clearTimeout(missTimer);
  showLive(x, y, x, y);
});
gridEl.addEventListener('pointermove', (e) => {
  if(!drag) return;
  const [cx, cy] = cellAt(e);
  [drag.ex, drag.ey] = snap(drag.x, drag.y, cx, cy);
  showLive(drag.x, drag.y, drag.ex, drag.ey);
});
gridEl.addEventListener('pointerup', () => {
  if(!drag) return;
  const d = drag;
  drag = null;
  hideLive();
  if(d.ex !== d.x || d.ey !== d.y){ setPending(null); trySelect(d.x, d.y, d.ex, d.ey); return; }
  // A tap: the first letter of a word, or the last one after a first.
  if(pending && (pending[0] !== d.x || pending[1] !== d.y)){
    const [sx, sy] = pending;
    setPending(null);
    const [ex, ey] = snap(sx, sy, d.x, d.y);
    trySelect(sx, sy, ex, ey);
  } else {
    setPending(pending ? null : [d.x, d.y]);
  }
});
gridEl.addEventListener('pointercancel', () => { drag = null; hideLive(); });

document.getElementById('findShowBtn').addEventListener('click', () => {
  state.findShowAll = !state.findShowAll;
  drawBands();
  renderWords();
});
document.getElementById('findNewBtn').addEventListener('click', async () => {
  const found = state.findFound.size;
  if(found > 0 && found < WORDSEARCH_WORDS.length
    && !(await confirmDialog('Start a new puzzle? The words found so far will be cleared.', { confirmLabel: 'New puzzle' }))) return;
  state.findPuzzle++;
  state.findFound = new Set();
  state.findShowAll = false;
  renderWordsearch();
});

/* ---------- Printing ---------- */
function printGrid(p, answers){
  const cells = p.rows.map(row => [...row].map(ch => `<span>${ch}</span>`).join('')).join('');
  const bands = answers ? `<svg class="pa-fd-lines" viewBox="0 0 ${p.size} ${p.size}">${p.placed.map(q => band(q, '')).join('')}</svg>` : '';
  return `<div class="pa-fd-board"><div class="pa-fd-grid" style="--n:${p.size}">${cells}</div>${bands}</div>`;
}
function printPuzzle(answers){
  const lesson = getCurrentLesson();
  const p = currentPuzzle();
  printActivity(`
    <div class="pa-fd">
      <h1>Word search${answers ? ': answers' : ''}</h1>
      <p class="pa-subtitle">${escapeHtml(lesson.title)} &middot; puzzle ${state.findPuzzle}</p>
      ${answers ? '' : '<p class="pa-line">Name: ______________________________</p>'}
      ${printGrid(p, answers)}
      <p class="pa-fd-how">Find these ${WORDSEARCH_WORDS.length} words. They go across, down and diagonally.</p>
      <ul class="pa-fd-words">${WORDSEARCH_WORDS.map(w => `<li>${escapeHtml(w)}</li>`).join('')}</ul>
      <p class="pa-footer">${lesson.printFooter}</p>
    </div>`);
}
document.getElementById('findPrintBtn').addEventListener('click', () => printPuzzle(false));
document.getElementById('findAnswersPrintBtn').addEventListener('click', () => printPuzzle(true));

document.getElementById('findBackBtn').addEventListener('click', () => goToStage(9));
document.getElementById('findNextBtn').addEventListener('click', () => goToStage(11));

// For tests: the current puzzle (rows and where each word is).
export function debugWordsearch(){ return currentPuzzle(); }
