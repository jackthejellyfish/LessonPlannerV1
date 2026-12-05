import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { escapeHtml, seededRandom, shuffle } from '../utils.js';
import { getCurrentLesson } from '../lessons.js';
import { confirmDialog } from '../confirmDialog.js';
import { sfxRisingChime, sfxFanfare } from '../audio.js';
import { BINGO_CALLS } from '../content/bingo.js';
import { printActivity } from './activityPrint.js';

/* =========================================================
   STAGE 11 — BINGO (added 2026-12-05)
   "Print bingo cards" gives 32 numbered cards, four to an A4 page. Each
   card has 16 of the lesson's 20 answers in a 4 x 4 grid, in its own
   order. The board is the caller: "Next clue" rolls in a ball with a
   clue, the teacher reads it, the class crosses out the answer if it's
   on their card, then "Show answer". Four in a row (across, down or
   corner to corner) is BINGO.

   A card's words come from the lesson and the card's number, so the
   board can rebuild any card: "Check a card" shows card N with the
   called answers stamped, to check a winner.
========================================================= */
export const BINGO_CARD_COUNT = 32;
const SIDE = 4;
const BALL_COLORS = ['#E8453C', '#F28C28', '#E5A50A', '#2FA866', '#3A86FF', '#8E5CF5'];
const ballColor = (k) => BALL_COLORS[k % BALL_COLORS.length];

// Card n's sixteen answers (indexes into BINGO_CALLS), the same every time.
export function bingoCard(n){
  return shuffle(BINGO_CALLS.map((_, i) => i), seededRandom(`bingo:${state.currentLesson}:${n}`)).slice(0, SIDE * SIDE);
}

// Every row, column and diagonal of a card, as cell positions.
const LINES = [
  ...Array.from({ length: SIDE }, (_, r) => Array.from({ length: SIDE }, (_, c) => r * SIDE + c)),
  ...Array.from({ length: SIDE }, (_, c) => Array.from({ length: SIDE }, (_, r) => r * SIDE + c)),
  Array.from({ length: SIDE }, (_, k) => k * SIDE + k),
  Array.from({ length: SIDE }, (_, k) => k * SIDE + (SIDE - 1 - k))
];

const calledSet = () => new Set(state.bingoOrder.slice(0, state.bingoCalled));
const blank = (s) => escapeHtml(s).replace(/_{3,}/g, '<span class="bn-gap"></span>');

function newGame(){
  state.bingoOrder = shuffle(BINGO_CALLS.map((_, i) => i));
  state.bingoCalled = 0;
  state.bingoAnswer = false;
  state.bingoCheck = null;
}

function renderCaller(roll){
  const total = BINGO_CALLS.length, k = state.bingoCalled;
  const caller = document.getElementById('bingoCaller');
  document.getElementById('bingoHead').textContent = k ? `Clue ${k} of ${total}` : 'Ready to play?';
  if(!k){
    caller.innerHTML = `
      <div class="bn-idle">
        <div class="bn-logo" aria-label="Bingo">${[...'BINGO'].map((ch, i) =>
          `<span class="bn-ball bn-ball-sm" style="--ball:${ballColor(i)};--i:${i}"><span>${ch}</span></span>`).join('')}</div>
        <p>Cards ready? Pencils ready? Press <b>First clue</b>!</p>
      </div>`;
  } else {
    const call = BINGO_CALLS[state.bingoOrder[k - 1]];
    caller.innerHTML = `
      <span class="bn-ball${roll ? ' roll' : ''}" style="--ball:${ballColor(k - 1)}"><span>${k}</span></span>
      <div class="bn-call">
        <p class="bn-clue">${blank(call.clue)}</p>
        <p class="bn-answer${state.bingoAnswer ? ' shown' : ''}" aria-live="polite">${state.bingoAnswer ? escapeHtml(call.answer) : '?'}</p>
      </div>`;
  }
  const answerBtn = document.getElementById('bingoAnswerBtn');
  answerBtn.disabled = !k;
  answerBtn.textContent = state.bingoAnswer ? 'Hide answer' : 'Show answer';
  const next = document.getElementById('bingoCallBtn');
  next.disabled = k >= total;
  next.textContent = !k ? 'First clue →' : k >= total ? 'All called!' : 'Next clue →';
}

// The answers called so far (the latest one once it's been shown).
function renderCalled(){
  const k = state.bingoCalled;
  const shown = state.bingoAnswer ? k : k - 1;
  const list = document.getElementById('bingoCalled');
  list.innerHTML = shown > 0
    ? state.bingoOrder.slice(0, shown).map((idx, n) =>
      `<li class="bn-chip" style="--ball:${ballColor(n)}"><span class="bn-chip-n">${n + 1}</span>${escapeHtml(BINGO_CALLS[idx].answer)}</li>`).join('')
    : '<li class="bn-none">No answers yet.</li>';
  list.scrollTop = list.scrollHeight; // when the list scrolls, show the latest
}

function renderCheck(){
  const view = document.getElementById('bingoCardView');
  const n = state.bingoCheck;
  view.classList.toggle('hidden', n === null);
  if(n === null) return;
  const card = bingoCard(n);
  const called = calledSet();
  const hit = card.map(i => called.has(i));
  const full = LINES.filter(line => line.every(c => hit[c]));
  const inLine = new Set(full.flat());
  const missing = Math.min(...LINES.map(line => line.filter(c => !hit[c]).length));
  const verdict = hit.every(Boolean) ? '<b>FULL HOUSE!</b> Every square is crossed out.'
    : full.length ? `<b>BINGO!</b> ${full.length > 1 ? `${full.length} lines` : 'A line'} of four.`
    : `Not yet: ${missing} more for a line.`;
  view.innerHTML = `
    <div class="bn-cardview-head">
      <h4>Card ${n}</h4>
      <button class="btn btn-ghost" id="bingoCardCloseBtn" type="button">Close</button>
    </div>
    <div class="bn-mini">${card.map((i, c) =>
      `<span class="bn-mini-cell${hit[c] ? ' hit' : ''}${inLine.has(c) ? ' line' : ''}">${escapeHtml(BINGO_CALLS[i].answer)}</span>`).join('')}</div>
    <p class="bn-verdict${full.length ? ' win' : ''}">${verdict}</p>`;
}

export function renderBingo(){
  if(state.bingoOrder.length !== BINGO_CALLS.length) newGame();
  document.getElementById('bingoCardNum').max = BINGO_CARD_COUNT;
  renderCaller(false);
  renderCalled();
  renderCheck();
}

document.getElementById('bingoCallBtn').addEventListener('click', () => {
  if(state.bingoCalled >= BINGO_CALLS.length) return;
  state.bingoCalled++;
  state.bingoAnswer = false;
  renderCaller(true);
  renderCalled();
  renderCheck();
  sfxRisingChime([523, 659, 784]);
});
document.getElementById('bingoAnswerBtn').addEventListener('click', () => {
  state.bingoAnswer = !state.bingoAnswer;
  renderCaller(false);
  renderCalled();
});
document.getElementById('bingoNewBtn').addEventListener('click', async () => {
  if(state.bingoCalled > 0 && state.bingoCalled < BINGO_CALLS.length
    && !(await confirmDialog('Start a new game? The clues called so far will be cleared.', { confirmLabel: 'New game' }))) return;
  newGame();
  renderBingo();
});

function checkCard(){
  const input = document.getElementById('bingoCardNum');
  const n = Math.round(Number(input.value));
  if(!(n >= 1 && n <= BINGO_CARD_COUNT)){ input.focus(); input.select(); return; }
  state.bingoCheck = n;
  renderCheck();
  if(document.querySelector('.bn-verdict.win')) sfxFanfare();
}
document.getElementById('bingoCheckBtn').addEventListener('click', checkCard);
document.getElementById('bingoCardNum').addEventListener('keydown', (e) => { if(e.key === 'Enter') checkCard(); });
document.getElementById('bingoCardView').addEventListener('click', (e) => {
  if(e.target.closest('#bingoCardCloseBtn')){ state.bingoCheck = null; renderCheck(); }
});

// 32 cards, four to an A4 page, cut along the dashed lines.
function printCard(n, lesson){
  return `
    <section class="pa-bn-card">
      <header class="pa-bn-head">
        <span class="pa-bn-logo">${[...'BINGO'].map((ch, i) => `<b style="--c:${ballColor(i)}">${ch}</b>`).join('')}</span>
        <span class="pa-bn-num">Card ${n}</span>
      </header>
      <p class="pa-bn-sub">${escapeHtml(lesson.title)}</p>
      <div class="pa-bn-grid">${bingoCard(n).map(i => {
        const a = BINGO_CALLS[i].answer;
        // Smaller type only for a word too wide for the square at full size.
        const long = a.split(/\s+/).some(w => w.length > 9);
        return `<span${long ? ' class="long"' : ''}>${escapeHtml(a)}</span>`;
      }).join('')}</div>
      <p class="pa-bn-name">Name: ______________________</p>
    </section>`;
}
document.getElementById('bingoPrintBtn').addEventListener('click', () => {
  const lesson = getCurrentLesson();
  const pages = [];
  for(let n = 1; n <= BINGO_CARD_COUNT; n += 4){
    pages.push(`<div class="pa-bn-page">${[n, n + 1, n + 2, n + 3].map(k => printCard(k, lesson)).join('')}</div>`);
  }
  printActivity(pages.join(''), { tight: true });
});

document.getElementById('bingoBackBtn').addEventListener('click', () => goToStage(10));
document.getElementById('bingoNextBtn').addEventListener('click', () => goToStage(12));
