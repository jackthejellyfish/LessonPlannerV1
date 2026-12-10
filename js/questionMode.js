/* =========================================================
   QUESTIONS: LESSON, YOUR OWN, OR NONE (added 2026-12-10)
   "Have an option to remove the questions for all games before
   starting a game (so the teacher can just ask their own questions
   instead): the questions for a lesson yesterday were too difficult
   and it required so much clicking to get through the game."

   Every game's team screen has a Questions picker beside Rounds:
     lesson  the lesson's questions, as before (the default)
     own     the teacher asks their own question out loud; one tap,
             Right or Wrong, and the turn goes on
     none    no question at all: straight into the turn (it counts as
             a right answer, so no bonus is lost)
   Like the rounds, the choice is remembered and shared by every game.
   askTeamQuestion() (js/questionChoices.js) reads it, so no game needs
   to know; Draw It! skips its question round when it's "none".
========================================================= */
import { escapeHtml } from './utils.js';
import { sfxCorrect, sfxIncorrect } from './audio.js';
import { tickIconSVG, crossIconSVG } from './icons.js';

const STORE_KEY = 'tj-question-mode';
export const QUESTION_MODES = [
  { id: 'lesson', label: 'Lesson', note: 'The lesson’s questions pop up before each turn.' },
  { id: 'own', label: 'Your own', note: 'Ask your own question, then tap Right or Wrong.' },
  { id: 'none', label: 'None', note: 'No questions: straight into the game.' }
];
const isMode = (m) => QUESTION_MODES.some(x => x.id === m);

let mode = (() => {
  try { const m = localStorage.getItem(STORE_KEY); return isMode(m) ? m : 'lesson'; } catch(e){ return 'lesson'; }
})();

export function questionMode(){ return mode; }

export function setQuestionMode(m){
  if(!isMode(m)) return;
  mode = m;
  try { localStorage.setItem(STORE_KEY, m); } catch(e){ /* private mode: still works for this visit */ }
  // Every game's picker shows the same choice.
  document.querySelectorAll('.gi-qmode').forEach(renderPicker);
}

function renderPicker(box){
  box.querySelectorAll('[data-qmode]').forEach(b => {
    const on = b.dataset.qmode === mode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const note = box.querySelector('.gi-qmode-note');
  if(note) note.textContent = QUESTION_MODES.find(x => x.id === mode).note;
}

export function questionModeHtml(prefix){
  return `
    <div class="gi-qmode" id="${prefix}QuestionMode" role="group" aria-label="Questions">
      <span class="gi-rounds-label">Questions</span>
      <div class="gi-qmode-choices">
        ${QUESTION_MODES.map(x => `<button type="button" class="gi-qmode-btn${x.id === mode ? ' active' : ''}" data-qmode="${x.id}" aria-pressed="${x.id === mode}">${x.label}</button>`).join('')}
      </div>
      <span class="gi-qmode-note">${QUESTION_MODES.find(x => x.id === mode).note}</span>
    </div>`;
}

export function wireQuestionMode(prefix){
  const box = document.getElementById(`${prefix}QuestionMode`);
  if(!box) return;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-qmode]');
    if(b) setQuestionMode(b.dataset.qmode);
  });
}

// "Your own question": one tap, Right or Wrong. The buttons keep the
// ids of the lesson question's judge buttons.
export function askOwnQuestion(label = ''){
  return new Promise(resolve => {
    const body = document.getElementById('popQuestionBody');
    body.className = 'modal modal-question modal-own-question';
    body.innerHTML = `
      ${label ? `<p class="own-q-label">${escapeHtml(label)}</p>` : ''}
      <h3 class="own-q-title">Ask your question!</h3>
      <p class="own-q-sub">Was the answer right?</p>
      <div class="modal-judge-row own-q-row">
        <button class="judge-btn judge-correct" id="popCorrectBtn" type="button">${tickIconSVG()}<span>Right</span></button>
        <button class="judge-btn judge-wrong" id="popWrongBtn" type="button">${crossIconSVG()}<span>Wrong</span></button>
      </div>`;
    document.getElementById('popQuestionOverlay').classList.remove('hidden');
    const finish = (right) => {
      right ? sfxCorrect() : sfxIncorrect();
      document.getElementById('popQuestionOverlay').classList.add('hidden');
      resolve(right);
    };
    document.getElementById('popCorrectBtn').addEventListener('click', () => finish(true));
    document.getElementById('popWrongBtn').addEventListener('click', () => finish(false));
  });
}
