import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { escapeHtml } from '../utils.js';
import { getCurrentLesson } from '../lessons.js';
import { GALLERY } from '../content/gallery.js';
import { galleryPicture } from '../galleryArt.js';
import { printActivity } from './activityPrint.js';

/* =========================================================
   STAGE 10 — GALLERY WALK (added 2026-12-04)
   Six pictures, each with a question, are printed one to an A4 page
   and stuck round the classroom. Students walk round with an answer
   sheet (printed two to a page), find each picture and write the
   answer next to its number. Back at their seats, the teacher goes
   through the stations on the board and reveals each answer.

   Two views on the board:
   - overview: how it works, and the six stations as small cards. The
     cards start covered (just their number), so the class has to find
     the pictures on the walls: the teacher taps a card to uncover it
     (or Show all), and taps an uncovered card to open it big
     (user request 2026-12-04);
   - check: one station big (picture, question, then the answer on a
     tap), with Previous / Next. Opening a station uncovers its card.
   Uncovered cards and revealed answers stay that way for the lesson
   (state.galleryShown, state.galleryRevealed).

   The pictures are drawn as SVG by js/galleryArt.js from each
   lesson's scenes in js/content/gallery.js.
========================================================= */
const grid = document.getElementById('galleryGrid');
const overview = document.getElementById('galleryOverview');
const check = document.getElementById('galleryCheck');

const showAllBtn = document.getElementById('galleryShowAllBtn');

function revealed(i){ return state.galleryRevealed.has(i); }
function shown(i){ return state.galleryShown.has(i); }

// A covered card keeps its picture in the page (hidden), so the grid is
// the same size either way and uncovering it doesn't move anything.
export function renderGallery(){
  grid.innerHTML = GALLERY.map((st, i) => `
    <li class="gw-card${shown(i) ? ' shown' : ''}${revealed(i) ? ' revealed' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="${shown(i) ? `Station ${i + 1}: ${escapeHtml(st.q)}` : `Station ${i + 1}: covered. Show it`}">
      <span class="gw-card-num">${i + 1}</span>
      <span class="gw-card-pic">${galleryPicture(st.scene, st.alt)}</span>
      <span class="gw-card-q">${escapeHtml(st.q)}</span>
      <span class="gw-card-a">${escapeHtml(st.a)}</span>
      <span class="gw-card-cover" aria-hidden="true">
        <span class="gw-cover-num">${i + 1}</span>
        <span class="gw-cover-text">Find picture ${i + 1} on the wall!</span>
      </span>
    </li>`).join('');
  syncShowAll();
  showView(state.galleryFocus == null ? 'overview' : 'check');
}

function syncShowAll(){
  showAllBtn.textContent = state.galleryShown.size === GALLERY.length ? 'Hide all' : 'Show all';
}

// Uncover one card in place (no re-render, so its picture isn't redrawn).
function uncover(card){
  const i = Number(card.dataset.i);
  state.galleryShown.add(i);
  card.classList.add('shown', 'uncovering');
  card.setAttribute('aria-label', `Station ${i + 1}: ${GALLERY[i].q}`);
  syncShowAll();
}

function showView(view){
  overview.classList.toggle('hidden', view !== 'overview');
  check.classList.toggle('hidden', view !== 'check');
  if(view === 'check') renderCheck();
}

function renderCheck(){
  const i = Math.max(0, Math.min(GALLERY.length - 1, state.galleryFocus || 0));
  state.galleryFocus = i;
  const st = GALLERY[i];
  document.getElementById('galleryPic').innerHTML = galleryPicture(st.scene, st.alt);
  document.getElementById('galleryNum').textContent = `Station ${i + 1} of ${GALLERY.length}`;
  document.getElementById('galleryQ').textContent = st.q;
  const ans = document.getElementById('galleryAnswer');
  ans.classList.toggle('revealed', revealed(i));
  ans.setAttribute('aria-pressed', String(revealed(i)));
  document.getElementById('galleryAnswerText').textContent = st.a;
  document.getElementById('galleryDots').innerHTML = GALLERY.map((_, j) =>
    `<button type="button" class="gw-dot${j === i ? ' active' : ''}${revealed(j) ? ' done' : ''}" data-i="${j}" aria-label="Station ${j + 1}">${j + 1}</button>`).join('');
  document.getElementById('galleryPrevBtn').disabled = i === 0;
  document.getElementById('galleryNextStationBtn').disabled = i === GALLERY.length - 1;
}

function openStation(i){
  state.galleryFocus = i;
  state.galleryShown.add(i);
  showView('check');
}

// First tap uncovers a card, the next opens it big.
function tapCard(card){
  if(card.classList.contains('shown')) openStation(Number(card.dataset.i));
  else uncover(card);
}
grid.addEventListener('click', (e) => {
  const card = e.target.closest('.gw-card');
  if(card) tapCard(card);
});
grid.addEventListener('keydown', (e) => {
  if(e.key !== 'Enter' && e.key !== ' ') return;
  const card = e.target.closest('.gw-card');
  if(card){ e.preventDefault(); tapCard(card); }
});
showAllBtn.addEventListener('click', () => {
  if(state.galleryShown.size === GALLERY.length) state.galleryShown.clear();
  else GALLERY.forEach((_, i) => state.galleryShown.add(i));
  renderGallery();
});
document.getElementById('galleryCheckBtn').addEventListener('click', () => openStation(0));
document.getElementById('galleryAllBtn').addEventListener('click', () => {
  state.galleryFocus = null;
  renderGallery();
});
document.getElementById('galleryAnswer').addEventListener('click', () => {
  const i = state.galleryFocus;
  revealed(i) ? state.galleryRevealed.delete(i) : state.galleryRevealed.add(i);
  renderCheck();
});
document.getElementById('galleryPrevBtn').addEventListener('click', () => openStation(state.galleryFocus - 1));
document.getElementById('galleryNextStationBtn').addEventListener('click', () => openStation(state.galleryFocus + 1));
document.getElementById('galleryDots').addEventListener('click', (e) => {
  const dot = e.target.closest('.gw-dot');
  if(dot) openStation(Number(dot.dataset.i));
});

/* ---- Printing ----
   Pictures: one station per A4 page, the number big in the corner,
   the picture the full width of the page and the question in large
   type under it. Answer sheets: two per A4 page, cut along the dashes. */
document.getElementById('galleryPrintBtn').addEventListener('click', () => {
  const lesson = getCurrentLesson();
  printActivity(`
    <div class="pa-gallery">
      ${GALLERY.map((st, i) => `
        <section class="pa-gw-page">
          <header class="pa-gw-head">
            <span class="pa-gw-num">${i + 1}</span>
            <span class="pa-gw-label">Gallery walk<br><small>${escapeHtml(lesson.title)}</small></span>
          </header>
          <div class="pa-gw-pic">${galleryPicture(st.scene, st.alt)}</div>
          <p class="pa-gw-q">${escapeHtml(st.q)}</p>
          <p class="pa-gw-foot">Write your answer next to number ${i + 1} on your answer sheet.</p>
        </section>`).join('')}
    </div>`, { tight: true });
});

function answerSheet(lesson){
  return `
    <section class="pa-gw-sheet">
      <div class="pa-gw-sheet-head">
        <div><h2>Gallery walk</h2><p>${escapeHtml(lesson.title)}</p></div>
        <p class="pa-gw-name">Name: ______________________</p>
      </div>
      <p class="pa-gw-how">Find the pictures around the room. Write your answers here.</p>
      <ol class="pa-gw-answers">
        ${GALLERY.map(() => '<li><span class="pa-gw-line"></span><span class="pa-gw-line"></span></li>').join('')}
      </ol>
    </section>`;
}
document.getElementById('galleryAnswersPrintBtn').addEventListener('click', () => {
  const lesson = getCurrentLesson();
  printActivity(`<div class="pa-gw-sheets">${answerSheet(lesson)}<div class="pa-gw-cut"></div>${answerSheet(lesson)}</div>`, { tight: true });
});

document.getElementById('galleryBackBtn').addEventListener('click', () => goToStage(11));
document.getElementById('galleryNextBtn').addEventListener('click', () => goToStage(13));
