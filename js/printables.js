/* =========================================================
   PRINTABLES (2026-12-07)
   "Have a section that is the Printables section: here there should be
   all of the printouts for that lesson, so rather than the user going
   through each section they can access all the printables in one
   section."

   A page over the lesson, opened from the printer button in the top
   corner (on every page, so it is one tap away wherever the teacher
   is). It lists every handout this lesson has, in lesson order, each
   with what it is, how many pages, a Print button and a link to its
   page. Print presses that page's own print button, so a printout is
   always exactly the one its page gives (same puzzle, same lesson).
========================================================= */
import { goToStage } from './navigation.js';
import { getCurrentLesson } from './lessons.js';
import { escapeHtml } from './utils.js';
import { currentTrack, isIeltsTrack } from './track.js';
import { IELTS_PRINTABLES } from './stages/ielts.js';

// In lesson order: the stage, its name, then its handouts.
const PRINTABLES = [
  { stage: 2, name: 'Learn', items: [
    { btn: 'printRulesBtn', title: 'The rules', what: 'Every rule card with its examples, on one sheet to keep.', pages: '1 page' }
  ] },
  { stage: 5, name: 'Running dictation', items: [
    { btn: 'dictPrintBtn', title: 'Dictation sentences', what: 'Six big sentences to cut out and stick round the room.', pages: '1 page' }
  ] },
  { stage: 6, name: 'Class survey', items: [
    { btn: 'surveyPrintBtn', title: 'Survey sheet', what: 'The questions and empty rows for names and answers. One each.', pages: '1 page' }
  ] },
  { stage: 7, name: 'Reading', items: [
    { btn: 'readingPrintBtn', title: 'Reading and answer sheet', what: 'The text, then the questions with lines. Print double-sided.', pages: '2 pages' },
    { btn: 'readingQuestionsPrintBtn', title: 'Question strips', what: 'The six questions as strips to cut out.', pages: '1 page' }
  ] },
  { stage: 9, name: 'Role-play', items: [
    { btn: 'rpPrintBtn', title: 'Role cards', what: 'Student A and Student B cards for two pairs.', pages: '1 page' }
  ] },
  { stage: 10, name: 'Word search', items: [
    { btn: 'findPrintBtn', title: 'Word search puzzle', what: 'The grid and the ten words to find.', pages: '1 page' },
    { btn: 'findAnswersPrintBtn', title: 'Word search answers', what: 'The same puzzle with every word marked, for you.', pages: '1 page' }
  ] },
  { stage: 11, name: 'Bingo', items: [
    { btn: 'bingoPrintBtn', title: 'Blank bingo cards', what: 'Four empty 3 x 3 cards. Students fill in the words.', pages: '1 page' }
  ] },
  { stage: 12, name: 'Picture Spinner', items: [
    { btn: 'spinPrintBtn', title: 'Picture spinner', what: 'The spinner, the language box and points boxes. One per pair.', pages: '1 page' }
  ] },
  { stage: 13, name: 'Gallery walk', items: [
    { btn: 'galleryPrintBtn', title: 'Gallery pictures', what: 'Six pictures with questions, one per page, for the walls.', pages: '6 pages' },
    { btn: 'galleryAnswersPrintBtn', title: 'Gallery answer sheets', what: 'Numbered lines for the answers, two to a page.', pages: '1 page' }
  ] },
  { stage: 14, name: 'Practice questions', items: [
    { btn: 'qsPrintBtn', title: 'Worksheet', what: 'Gap fill, unscramble, sentences and free writing (2 pages), then a page of answers for you.', pages: '3 pages' }
  ] }
];

// An IELTS lesson has its own pages and handouts (js/stages/ielts.js).
const listFor = () => (isIeltsTrack() ? IELTS_PRINTABLES : PRINTABLES);
// A page's number is its place in the lesson's track (the step bar's).
const placeOf = (stage) => currentTrack().stages.indexOf(stage) + 1;

const PRINTER = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/></svg>`;

let overlay = null;

function build(){
  overlay = document.createElement('div');
  overlay.className = 'printables hidden';
  overlay.id = 'printablesOverlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Printables');
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => {
    if(e.target === overlay || e.target.closest('.prt-close')){ close(); return; }
    const print = e.target.closest('[data-print]');
    if(print){
      const btn = document.getElementById(print.dataset.print);
      if(btn) btn.click();
      print.classList.add('done');
      return;
    }
    const open = e.target.closest('[data-open]');
    if(open){ close(); goToStage(Number(open.dataset.open), { direct: true }); }
  });
  document.addEventListener('keydown', (e) => { if(e.key === 'Escape' && isOpen()) close(); });
}

function render(){
  const lesson = getCurrentLesson();
  const list = listFor();
  const count = list.reduce((n, s) => n + s.items.length, 0);
  overlay.innerHTML = `
    <div class="prt-panel">
      <header class="prt-head">
        <div>
          <p class="prt-eyebrow">${escapeHtml(lesson ? lesson.title : '')}</p>
          <h2 class="prt-title">Printables</h2>
          <p class="prt-sub">Every handout for this lesson (${count}), in lesson order. Print what you need before class.</p>
        </div>
        <button class="prt-close" type="button" aria-label="Close">&times;</button>
      </header>
      <div class="prt-list">
        ${list.map(s => `
          <section class="prt-stage">
            <h3 class="prt-stage-name"><span class="prt-num">${placeOf(s.stage)}</span>${escapeHtml(s.name)}
              <button class="prt-open" type="button" data-open="${s.stage}">Open page &rarr;</button></h3>
            ${s.items.map(it => `
              <div class="prt-item">
                <div class="prt-item-text">
                  <p class="prt-item-title">${escapeHtml(it.title)} <span class="prt-pages">${it.pages}</span></p>
                  <p class="prt-item-what">${escapeHtml(it.what)}</p>
                </div>
                <button class="btn btn-primary prt-print" type="button" data-print="${it.btn}">${PRINTER}<span>Print</span></button>
              </div>`).join('')}
          </section>`).join('')}
      </div>
    </div>`;
}

export function isOpen(){ return !!overlay && !overlay.classList.contains('hidden'); }
export function openPrintables(){
  if(!overlay) build();
  render();
  overlay.classList.remove('hidden');
  overlay.querySelector('.prt-close').focus({ preventScroll: true });
}
export function close(){ if(overlay) overlay.classList.add('hidden'); }

export function initPrintables(buttonId){
  const btn = document.getElementById(buttonId);
  if(!btn) return;
  btn.innerHTML = PRINTER;
  btn.addEventListener('click', () => (isOpen() ? close() : openPrintables()));
}

// For the tests: every print button the page lists.
export function printableButtons(){ return listFor().flatMap(s => s.items.map(it => it.btn)); }
