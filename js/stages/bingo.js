import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { escapeHtml, shuffle } from '../utils.js';
import { getCurrentLesson } from '../lessons.js';
import { confirmDialog } from '../confirmDialog.js';
import { sfxRisingChime } from '../audio.js';
import { BINGO_CALLS } from '../content/bingo.js';
import { printActivity } from './activityPrint.js';

/* =========================================================
   STAGE 11 — BINGO
   Simplified 2026-12-06 ("bingo needs to be simpler: just a 3 x 3 grid,
   and the students write the words on their own card; I should be able
   to show the list of words so students can copy them down into the
   boxes they want"). It used to print 32 ready-made 4 x 4 cards and
   check a card by its number.

   Now:
   1. Print blank cards: four empty 3 x 3 cards to an A4 page.
   2. Word list: the board shows this game's twelve words, big, and the
      students copy any NINE of them into their squares, in any order.
   3. Play: "Next clue" rolls in a ball with a clue (from the lesson's
      bingo content), the teacher reads it, and "Show answer" crosses
      that word off the list on the board. Three in a row (across, down
      or corner to corner) is BINGO; all nine is a FULL HOUSE.
   "New game" picks another twelve of the lesson's twenty words.
========================================================= */
export const BINGO_WORD_COUNT = 12;   // on the board; each card holds 9 of them
const BALL_COLORS = ['#E8453C', '#F28C28', '#E5A50A', '#2FA866', '#3A86FF', '#8E5CF5'];
const ballColor = (k) => BALL_COLORS[k % BALL_COLORS.length];
const blank = (s) => escapeHtml(s).replace(/_{3,}/g, '<span class="bn-gap"></span>');

function newGame(){
  state.bingoWords = shuffle(BINGO_CALLS.map((_, i) => i)).slice(0, Math.min(BINGO_WORD_COUNT, BINGO_CALLS.length));
  state.bingoOrder = shuffle(state.bingoWords.slice());
  state.bingoCalled = 0;
  state.bingoAnswer = false;
  state.bingoView = 'words';
}

// The words whose answer has been shown, with the number of their ball.
function crossedOff(){
  const shown = state.bingoAnswer ? state.bingoCalled : state.bingoCalled - 1;
  const map = new Map();
  state.bingoOrder.slice(0, Math.max(0, shown)).forEach((idx, n) => map.set(idx, n + 1));
  return map;
}

// The words crossed off at the last render: only a newly crossed word pops.
let shownCrossed = new Set();
function renderWords(animate = true){
  const crossed = crossedOff();
  const before = shownCrossed;
  const fresh = (idx) => animate && !before.has(idx);
  shownCrossed = new Set(crossed.keys());
  // Alphabetical on the board: easy to find a word to copy or cross off.
  const words = state.bingoWords.slice().sort((a, b) => BINGO_CALLS[a].answer.localeCompare(BINGO_CALLS[b].answer));
  document.getElementById('bingoWords').innerHTML = words.map(idx => {
    const n = crossed.get(idx);
    return `<li class="bn-word${n ? ' crossed' : ''}${n && fresh(idx) ? ' pop' : ''}"${n ? ` style="--ball:${ballColor(n - 1)}"` : ''}>
      ${n ? `<span class="bn-word-n">${n}</span>` : ''}<span class="bn-word-text">${escapeHtml(BINGO_CALLS[idx].answer)}</span></li>`;
  }).join('');
}

function renderCaller(roll){
  const total = state.bingoOrder.length, k = state.bingoCalled;
  const caller = document.getElementById('bingoCaller');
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

function renderHead(){
  const k = state.bingoCalled, total = state.bingoOrder.length;
  const play = state.bingoView === 'play';
  document.getElementById('bingoHead').textContent = play
    ? (k ? `Clue ${k} of ${total}` : 'Ready to play?')
    : `Choose 9 words and write them on your card`;
  document.getElementById('bingoPanel').dataset.view = state.bingoView;
  document.querySelectorAll('#bingoViewTabs [data-view]').forEach(b => {
    const on = b.dataset.view === state.bingoView;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

export function renderBingo(){
  // A new lesson's content (or the first visit) deals a new game.
  if(!state.bingoWords.length || state.bingoWords.some(i => i >= BINGO_CALLS.length)) newGame();
  renderHead();
  renderCaller(false);
  renderWords(false);
}

document.getElementById('bingoViewTabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if(!b) return;
  state.bingoView = b.dataset.view;
  renderHead();
});
document.getElementById('bingoStartCallingBtn').addEventListener('click', () => {
  state.bingoView = 'play';
  renderHead();
});
document.getElementById('bingoCallBtn').addEventListener('click', () => {
  if(state.bingoCalled >= state.bingoOrder.length) return;
  state.bingoCalled++;
  state.bingoAnswer = false;
  renderHead();
  renderCaller(true);
  renderWords();
  sfxRisingChime([523, 659, 784]);
});
document.getElementById('bingoAnswerBtn').addEventListener('click', () => {
  state.bingoAnswer = !state.bingoAnswer;
  renderCaller(false);
  renderWords(false);
});
document.getElementById('bingoNewBtn').addEventListener('click', async () => {
  if(state.bingoCalled > 0 && state.bingoCalled < state.bingoOrder.length
    && !(await confirmDialog('Start a new game with new words? The clues called so far will be cleared.', { confirmLabel: 'New game' }))) return;
  newGame();
  renderBingo();
});

// Blank cards: four empty 3 x 3 grids to an A4 page (cut along the
// dashed lines). Every card is the same, so the teacher prints as many
// copies of the page as the class needs.
function blankCard(lesson){
  return `
    <section class="pa-bn-card pa-bn-blank">
      <header class="pa-bn-head">
        <span class="pa-bn-logo">${[...'BINGO'].map((ch, i) => `<b style="--c:${ballColor(i)}">${ch}</b>`).join('')}</span>
      </header>
      <p class="pa-bn-sub">${escapeHtml(lesson.title)} &middot; write 9 words, one in each square</p>
      <div class="pa-bn-grid pa-bn-grid3">${'<span></span>'.repeat(9)}</div>
      <p class="pa-bn-name">Name: ______________________</p>
    </section>`;
}
document.getElementById('bingoPrintBtn').addEventListener('click', () => {
  const lesson = getCurrentLesson();
  printActivity(`<div class="pa-bn-page">${blankCard(lesson).repeat(4)}</div>`, { tight: true });
});

document.getElementById('bingoBackBtn').addEventListener('click', () => goToStage(10));
document.getElementById('bingoNextBtn').addEventListener('click', () => goToStage(12));
