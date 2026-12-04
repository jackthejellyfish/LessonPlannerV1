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
   - overview: how it works, and the six stations as small cards;
   - check: one station big (picture, question, then the answer on a
     tap), with Previous / Next. Tapping a card opens it here.
   Revealed answers stay revealed for the lesson (state.galleryRevealed).

   The pictures are drawn as SVG by js/galleryArt.js from each
   lesson's scenes in js/content/gallery.js.
========================================================= */
const grid = document.getElementById('galleryGrid');
const overview = document.getElementById('galleryOverview');
const check = document.getElementById('galleryCheck');

function revealed(i){ return state.galleryRevealed.has(i); }

export function renderGallery(){
  grid.innerHTML = GALLERY.map((st, i) => `
    <li class="gw-card${revealed(i) ? ' revealed' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="Station ${i + 1}: ${escapeHtml(st.q)}">
      <span class="gw-card-num">${i + 1}</span>
      <span class="gw-card-pic">${galleryPicture(st.scene, st.alt)}</span>
      <span class="gw-card-q">${escapeHtml(st.q)}</span>
      <span class="gw-card-a">${escapeHtml(st.a)}</span>
    </li>`).join('');
  showView(state.galleryFocus == null ? 'overview' : 'check');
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
  showView('check');
}

grid.addEventListener('click', (e) => {
  const card = e.target.closest('.gw-card');
  if(card) openStation(Number(card.dataset.i));
});
grid.addEventListener('keydown', (e) => {
  if(e.key !== 'Enter' && e.key !== ' ') return;
  const card = e.target.closest('.gw-card');
  if(card){ e.preventDefault(); openStation(Number(card.dataset.i)); }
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
document.getElementById('galleryPrevBtn').addEventListener('click', () => { state.galleryFocus--; renderCheck(); });
document.getElementById('galleryNextStationBtn').addEventListener('click', () => { state.galleryFocus++; renderCheck(); });
document.getElementById('galleryDots').addEventListener('click', (e) => {
  const dot = e.target.closest('.gw-dot');
  if(dot){ state.galleryFocus = Number(dot.dataset.i); renderCheck(); }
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

document.getElementById('galleryBackBtn').addEventListener('click', () => goToStage(9));
document.getElementById('galleryNextBtn').addEventListener('click', () => goToStage(11));
