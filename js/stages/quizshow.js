import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { buildChoices, promptParts } from '../questionChoices.js';
import { pickQuestions, markAsked, homeBank } from '../questionDeck.js';
import { beginRounds, gameTurns, roundOf, roundsOf, renderRoundBox } from '../gameRounds.js';
import { beep, sfxCorrect, sfxIncorrect, sfxRisingChime, sfxCountdownTick } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard, teamColorVars } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { ZOMBIE_QUESTIONS, bankOf } from '../content/stage17-zombies.js';
import { finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen } from '../teamGameFlow.js';
import { fairPoints } from '../fairTeams.js';
import { startGameMusic, stopGameMusic } from '../music.js';
import { escapeHtml } from '../utils.js';
import { isLowQuality } from '../quality.js';

/* =========================================================
   STAGE 29 — QUIZ SHOW (added 2026-12-06)
   "Interactive quiz gameshow section: have some fun timed gameshow
   mechanics that will test students on the content: fun animations and
   gameshow styling."

   The last stage of the lesson: a TV quiz show on the board. Every team
   plays every question, buzzer style:
   - The question and its options (A to D) come up, the clock starts
     (20 seconds) and the thinking music plays.
   - The first team to BUZZ answers: press the team's number on the
     keyboard (team 1 = 1, ...) or tap its buzzer on its podium. The
     clock stops and the team says its answer; the teacher (or the team)
     taps it, or presses A to D.
   - Right: 100 points plus a speed bonus (up to 50, for the time left),
     and three right in a row is ON FIRE (+50). Wrong: that team is
     locked out and the clock runs on: the others can STEAL it.
   - The clock runs out (or every team is locked out): the answer is
     shown and nobody scores.
   - The last round is the DOUBLE POINTS final.
   A game is the usual rounds x teams questions (the team screen's
   Rounds picker), from the lesson's review mix (the questions every
   game uses), only ones that make a fair multiple-choice question.

   Jack the jellyfish hosts, in a bow tie, with a line for every moment.
   The styling is DOM and CSS (css/quizshow.css): spotlights, bulbs
   round the question, podiums in the team colours. The clock is the
   only thing that runs every frame, and only while a question is live.
========================================================= */
const QUIZ_SECONDS = 20;
const POINTS = 100;
const SPEED_BONUS = 50;
const STREAK_AT = 3;
const STREAK_BONUS = 50;
const LETTERS = ['A', 'B', 'C', 'D'];

const HOST_LINES = {
  welcome: ['Welcome to the QUIZ SHOW! Are you ready?', 'Good evening and welcome to the show!', 'Lights! Cameras! Questions!'],
  ask: ['Fingers on buzzers!', 'Here it comes…', 'Think fast!', 'Who knows this one?'],
  buzz: ['{team} buzzed first! What’s your answer?', 'Go on, {team}!', '{team}, the floor is yours!'],
  right: ['CORRECT! Brilliant, {team}!', 'Yes, yes, YES! Well done, {team}!', 'That’s right! The crowd goes wild!'],
  wrong: ['Ooh, so close! Can anyone steal it?', 'Not quite! Buzz in, everybody else!', 'Oh no! Who can steal the points?'],
  none: ['Time’s up! Nobody got it.', 'Oh dear! Let’s see the answer.'],
  final: ['It’s the FINAL ROUND: double points!'],
  fire: ['{team} are ON FIRE!']
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const say = (key, team) => pick(HOST_LINES[key]).replace('{team}', team ? team.name : '');

/* =========================================================
   SETUP / TEAMS
========================================================= */
let quizRowColors = [];

renderGameIntro('quizSetup', {
  prefix: 'quiz',
  title: 'Quiz Show',
  steps: [
    'A question and four answers come up, and the clock starts.',
    'Know it? BUZZ! Press your team’s number (team 1 presses 1) or tap your buzzer. The first team to buzz answers.',
    'Wrong answer? Your team is out for that question, and the others can steal it. The last round is worth double!'
  ],
  scoring: [
    { swatch: '<span class="quiz-legend-swatch right"></span>', label: 'Right answer', points: '+100' },
    { swatch: '<span class="quiz-legend-swatch fast"></span>', label: 'Speed bonus: the faster, the more', points: 'up to +50', tone: 'bonus' },
    { swatch: '<span class="quiz-legend-swatch fire"></span>', label: 'ON FIRE: 3 right in a row', points: '+50', tone: 'bonus' },
    { swatch: '<span class="quiz-legend-swatch final"></span>', label: 'The final round', points: 'double points', tone: 'bonus' }
  ],
  tip: 'Don’t buzz too soon! A wrong answer lets the other teams steal the points.'
});

export function renderQuizTeamInputs(count){
  renderTeamSetupRows('quizTeamInputs', 'quizAddTeamBtn', count, quizRowColors, renderQuizTeamInputs);
}
renderQuizTeamInputs(2);
wireAddTeamButton('quizTeamInputs', 'quizAddTeamBtn', renderQuizTeamInputs);

// The show's questions: the review mix, only those with a fair set of
// options (three or four preferred over Yes / No).
function pickShowQuestions(count){
  const pool = pickQuestions(ZOMBIE_QUESTIONS, count * 4);
  const out = [], twos = [], seen = new Set();
  for(const q of pool){
    if(seen.has(q.prompt)) continue;
    seen.add(q.prompt);
    const ch = buildChoices(q, homeBank(q) || bankOf(q));
    if(!ch) continue;
    (ch.options.length >= 3 ? out : twos).push({ q, ch });
  }
  const all = out.concat(twos);
  // A small lesson: go round again rather than run short.
  const first = all.length;
  for(let i = 0; first && all.length < count; i++) all.push(all[i % first]);
  return all.slice(0, count);
}

document.getElementById('quizStartBtn').addEventListener('click', () => {
  state.quizTeams = readTeamsFromSetup('quiz', quizRowColors).map(t => Object.assign(t, { streak: 0 }));
  state.quizIndex = 0;
  state.quizQuestions = pickShowQuestions(beginRounds('quiz', state.quizTeams.length));
  state.quizPhase = 'intro';
  showGameScreen('quiz');
  renderQuizScoreboard();
  renderQuizBanner();
  renderPodiums();
  resetStage();
  hostSays(say('welcome'));
  document.getElementById('quizBeginTurnBtn').textContent = 'Start the show! ▶';
});

function renderQuizScoreboard(){
  renderTeamScoreboard('quizTeamList', state.quizTeams, state.quizBuzzed ?? -1);
}
// The podiums show the same totals as the footer, including a penalty
// taken there (js/teamGameFlow.js re-renders the footer list only).
new MutationObserver(() => {
  document.querySelectorAll('#quizPodiums [data-score]').forEach(node => {
    const t = state.quizTeams[Number(node.dataset.score)];
    if(t && !node.dataset.counting) node.textContent = String(t.total);
  });
}).observe(document.getElementById('quizTeamList'), { childList: true });
function renderQuizBanner(){
  const n = state.quizIndex + 1, total = state.quizQuestions.length;
  document.getElementById('quizTurnBanner').innerHTML = `<strong>Question ${Math.min(n, total)}</strong> of ${total}`;
  // Round k is the k-th set of (one question per team).
  renderRoundBox('quiz', Math.min(n, total));
}
const isFinal = () => roundsOf('quiz') > 1 && roundOf('quiz', state.quizIndex + 1) === roundsOf('quiz');

/* =========================================================
   THE STAGE
========================================================= */
const el = (id) => document.getElementById(id);

function hostSays(text){
  const b = el('quizHostLine');
  b.textContent = text;
  b.classList.remove('pop');
  void b.offsetWidth;
  b.classList.add('pop');
}

function renderPodiums(){
  el('quizPodiums').innerHTML = state.quizTeams.map((t, i) => `
    <div class="quiz-podium" data-team="${i}" style="${teamColorVars(t.color)}">
      <button class="quiz-buzzer" type="button" data-buzz="${i}" aria-label="${escapeHtml(t.name)}: buzz">
        <span class="quiz-buzzer-cap"></span><span class="quiz-buzzer-key">${i + 1}</span>
      </button>
      <div class="quiz-podium-body">
        <span class="quiz-podium-name">${escapeHtml(t.name)}</span>
        <span class="quiz-podium-score" data-score="${i}">${t.total}</span>
        <span class="quiz-podium-fire" aria-hidden="true">ON FIRE</span>
      </div>
    </div>`).join('');
  syncPodiums();
}
function syncPodiums(){
  document.querySelectorAll('#quizPodiums .quiz-podium').forEach(p => {
    const i = Number(p.dataset.team);
    const t = state.quizTeams[i];
    p.classList.toggle('locked', state.quizLocked.includes(i));
    p.classList.toggle('buzzed', state.quizBuzzed === i);
    p.classList.toggle('fire', (t.streak || 0) >= STREAK_AT);
    p.querySelector('.quiz-buzzer').disabled = state.quizPhase !== 'live' || state.quizLocked.includes(i);
  });
}
function countUp(i, from, to){
  const node = document.querySelector(`#quizPodiums [data-score="${i}"]`);
  if(!node) return;
  const start = performance.now();
  node.dataset.counting = '1';
  function step(now){
    const k = Math.min(1, (now - start) / 700);
    node.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
    if(k < 1 && node.isConnected) requestAnimationFrame(step);
    else delete node.dataset.counting;
  }
  requestAnimationFrame(step);
}

function showBanner(text, kind){
  const b = el('quizBanner');
  b.textContent = text;
  b.className = `quiz-banner show ${kind || ''}`;
  clearTimeout(showBanner.t);
  showBanner.t = setTimeout(() => b.classList.remove('show'), 1500);
}

function resetStage(){
  state.quizPhase = state.quizPhase === 'over' ? 'over' : 'intro';
  state.quizBuzzed = null;
  state.quizLocked = [];
  el('quizCard').classList.add('waiting');
  el('quizQNum').textContent = 'Get ready…';
  el('quizKind').textContent = '';
  el('quizQ').innerHTML = '<span class="quiz-q-logo">QUIZ<b>SHOW</b></span>';
  el('quizOptions').innerHTML = '';
  el('quizNextBtn').classList.add('hidden');
  el('quizPlayArea').classList.add('idle');
  setClock(1, QUIZ_SECONDS);
  el('quizStage').classList.remove('final');
  syncPodiums();
}

/* ---- The clock ---- */
const CLOCK_LEN = 2 * Math.PI * 44;
function setClock(frac, secs){
  el('quizClockArc').style.strokeDashoffset = String(CLOCK_LEN * (1 - Math.max(0, Math.min(1, frac))));
  el('quizClockNum').textContent = String(Math.ceil(secs));
  el('quizClock').classList.toggle('hurry', secs <= 5 && state.quizPhase === 'live');
}
function runClock(){
  cancelAnimationFrame(state.quizRAF);
  let last = performance.now();
  let lastWhole = Math.ceil(state.quizTimeLeft);
  function tick(now){
    const dt = Math.min(100, now - last);
    last = now;
    if(state.quizPhase !== 'live') return;
    if(state.quizBuzzed == null){
      state.quizTimeLeft = Math.max(0, state.quizTimeLeft - dt / 1000);
      const whole = Math.ceil(state.quizTimeLeft);
      if(whole !== lastWhole){
        lastWhole = whole;
        if(whole <= 5 && whole > 0) sfxCountdownTick(whole);
      }
      setClock(state.quizTimeLeft / QUIZ_SECONDS, state.quizTimeLeft);
      if(state.quizTimeLeft <= 0){ timeUp(); return; }
    }
    state.quizRAF = requestAnimationFrame(tick);
  }
  state.quizRAF = requestAnimationFrame(tick);
}

/* =========================================================
   A QUESTION
========================================================= */
function askQuestion(){
  const item = state.quizQuestions[state.quizIndex];
  if(!item){ endQuizGame(); return; }
  const { q, ch } = item;
  markAsked(q);
  state.quizPhase = 'live';
  state.quizBuzzed = null;
  state.quizLocked = [];
  state.quizTimeLeft = QUIZ_SECONDS;
  el('quizPlayArea').classList.remove('idle');
  el('quizNextBtn').classList.add('hidden');
  renderQuizBanner();
  renderQuizScoreboard();
  const final = isFinal();
  el('quizStage').classList.toggle('final', final);
  const parts = promptParts(q);
  const card = el('quizCard');
  card.classList.remove('waiting', 'flip');
  void card.offsetWidth;
  card.classList.add('flip');
  el('quizQNum').textContent = `Question ${state.quizIndex + 1}${final ? ' · DOUBLE POINTS' : ''}`;
  el('quizKind').textContent = parts.kind || '';
  el('quizQ').innerHTML = parts.html + (parts.hint ? ` <span class="quiz-q-hint">${escapeHtml(parts.hint)}</span>` : '');
  el('quizOptions').innerHTML = ch.options.map((o, i) => `
    <button class="quiz-option" type="button" data-opt="${i}" style="--i:${i}" disabled>
      <span class="quiz-option-letter">${LETTERS[i]}</span><span class="quiz-option-text">${escapeHtml(o)}</span>
    </button>`).join('');
  el('quizOptions').dataset.count = String(ch.options.length);
  syncPodiums();
  setClock(1, QUIZ_SECONDS);
  if(final && state.quizIndex > 0 && roundOf('quiz', state.quizIndex) !== roundOf('quiz', state.quizIndex + 1)){
    showBanner('FINAL ROUND! DOUBLE POINTS', 'final');
    hostSays(say('final'));
  } else {
    hostSays(say('ask'));
  }
  startGameMusic('quiz');
  beep(523, 0.08, 'triangle', 0.08);
  beep(784, 0.12, 'triangle', 0.08, 0.08);
  runClock();
}

function buzz(i){
  if(state.quizPhase !== 'live' || state.quizBuzzed != null || state.quizLocked.includes(i)) return;
  const team = state.quizTeams[i];
  if(!team) return;
  state.quizBuzzed = i;
  stopGameMusic();
  // The buzzer: a loud two-tone BZZT.
  beep(220, 0.32, 'square', 0.1);
  beep(330, 0.32, 'square', 0.07);
  hostSays(say('buzz', team));
  document.querySelectorAll('#quizOptions .quiz-option').forEach(b => { b.disabled = b.classList.contains('out'); });
  el('quizPlayArea').classList.add('answering');
  el('quizPlayArea').style.cssText = teamColorVars(team.color);
  renderQuizScoreboard();
  syncPodiums();
}

function choose(opt){
  if(state.quizPhase !== 'live' || state.quizBuzzed == null) return;
  const item = state.quizQuestions[state.quizIndex];
  const btn = document.querySelector(`#quizOptions [data-opt="${opt}"]`);
  if(!btn || btn.classList.contains('out')) return;
  const i = state.quizBuzzed;
  const team = state.quizTeams[i];
  el('quizPlayArea').classList.remove('answering');
  if(item.ch.options[opt] === item.ch.correct){
    // RIGHT: points, the speed bonus, maybe ON FIRE.
    state.quizPhase = 'answered';
    cancelAnimationFrame(state.quizRAF);
    const mult = isFinal() ? 2 : 1;
    const speed = Math.round(SPEED_BONUS * (state.quizTimeLeft / QUIZ_SECONDS) / 10) * 10;
    team.streak = (team.streak || 0) + 1;
    const fire = team.streak === STREAK_AT ? STREAK_BONUS : 0;
    const pts = fairPoints(team, (POINTS + speed) * mult + fire); // a smaller team's points scale up (js/fairTeams.js)
    const before = team.total;
    team.total += pts;
    state.quizTeams.forEach((t, k) => { if(k !== i) t.streak = 0; });
    btn.classList.add('right');
    sfxCorrect();
    sfxRisingChime([659, 784, 988, 1319], { stagger: 0.07 });
    showBanner(`CORRECT! +${pts}`, 'right');
    hostSays(fire ? say('fire', team) : say('right', team));
    countUp(i, before, team.total);
    confettiFrom(i, team.color);
    revealDone();
  } else {
    // WRONG: this team is out; the clock runs on for the others.
    btn.classList.add('wrong', 'out');
    btn.disabled = true;
    team.streak = 0;
    state.quizLocked.push(i);
    state.quizBuzzed = null;
    sfxIncorrect();
    beep(196, 0.25, 'sawtooth', 0.06, 0.15);
    beep(147, 0.4, 'sawtooth', 0.06, 0.4);
    const anyLeft = state.quizTeams.some((_, k) => !state.quizLocked.includes(k));
    document.querySelectorAll('#quizOptions .quiz-option').forEach(b => { b.disabled = true; });
    if(!anyLeft){ timeUp(true); return; }
    showBanner('WRONG! STEAL IT!', 'wrong');
    hostSays(say('wrong'));
    startGameMusic('quiz');
    syncPodiums();
    renderQuizScoreboard();
  }
}

function timeUp(allOut = false){
  if(state.quizPhase !== 'live') return;
  state.quizPhase = 'answered';
  cancelAnimationFrame(state.quizRAF);
  stopGameMusic();
  el('quizPlayArea').classList.remove('answering');
  setClock(0, 0);
  showBanner(allOut ? 'NOBODY GOT IT!' : "TIME'S UP!", 'wrong');
  hostSays(say('none'));
  beep(392, 0.18, 'square', 0.07);
  beep(330, 0.18, 'square', 0.07, 0.2);
  beep(262, 0.4, 'square', 0.07, 0.4);
  state.quizTeams.forEach(t => { t.streak = 0; });
  const item = state.quizQuestions[state.quizIndex];
  document.querySelectorAll('#quizOptions .quiz-option').forEach(b => {
    if(item.ch.options[Number(b.dataset.opt)] === item.ch.correct) b.classList.add('right', 'reveal');
  });
  revealDone();
}

// After a question: the scores update and Next comes up.
function revealDone(){
  document.querySelectorAll('#quizOptions .quiz-option').forEach(b => { b.disabled = true; });
  state.quizBuzzed = null;
  renderQuizScoreboard();
  syncPodiums();
  const last = state.quizIndex + 1 >= state.quizQuestions.length;
  el('quizNextBtn').textContent = last ? 'See the winners! ★' : 'Next question →';
  el('quizNextBtn').classList.remove('hidden');
  setTimeout(() => { if(state.quizPhase === 'answered') el('quizNextBtn').focus({ preventScroll: true }); }, 50);
}

function confettiFrom(i, color){
  const podium = document.querySelector(`#quizPodiums [data-team="${i}"]`);
  if(!podium) return;
  const n = isLowQuality() ? 8 : 18;
  const box = document.createElement('div');
  box.className = 'quiz-confetti';
  box.innerHTML = Array.from({ length: n }, (_, k) => {
    const a = -Math.PI / 2 + (k / (n - 1) - 0.5) * 2.2;
    const d = 60 + Math.random() * 80;
    const c = k % 3 === 0 ? color : ['#FFD84D', '#FFFFFF', '#7CFF8A', '#FF6FB5'][k % 4];
    return `<i style="--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px;--c:${c};--r:${Math.round(Math.random() * 360)}deg"></i>`;
  }).join('');
  podium.appendChild(box);
  setTimeout(() => box.remove(), 1300);
}

/* ---- Buttons and keys ---- */
el('quizBeginTurnBtn').addEventListener('click', () => {
  if(state.quizPhase !== 'intro') return;
  showBanner("LET'S PLAY!", 'right');
  sfxRisingChime([392, 523, 659, 784, 1047], { stagger: 0.06 });
  state.quizPhase = 'starting';
  el('quizPlayArea').classList.remove('idle');
  setTimeout(() => { if(state.quizPhase === 'starting') askQuestion(); }, 900);
});
el('quizNextBtn').addEventListener('click', () => {
  if(state.quizPhase !== 'answered') return;
  state.quizIndex++;
  if(state.quizIndex >= state.quizQuestions.length){ endQuizGame(); return; }
  askQuestion();
});
el('quizPodiums').addEventListener('click', (e) => {
  const b = e.target.closest('[data-buzz]');
  if(b) buzz(Number(b.dataset.buzz));
});
el('quizOptions').addEventListener('click', (e) => {
  const b = e.target.closest('[data-opt]');
  if(b && !b.disabled) choose(Number(b.dataset.opt));
});
window.addEventListener('keydown', (e) => {
  if(state.quizPhase !== 'live' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if(!document.getElementById('stage32') || document.getElementById('stage32').classList.contains('hidden')) return;
  const k = e.key.toLowerCase();
  if(/^[1-6]$/.test(k)){ e.preventDefault(); buzz(Number(k) - 1); return; }
  const opt = LETTERS.indexOf(k.toUpperCase());
  if(opt >= 0 && state.quizBuzzed != null){ e.preventDefault(); choose(opt); }
});

/* =========================================================
   END / CANCEL
========================================================= */
export function ensureQuizLayout(){ /* DOM only: nothing to measure */ }

// Leaving the stage mid-question: the question is dropped (asked again
// on return), the clock and music stop.
export function cancelQuizRound(){
  cancelAnimationFrame(state.quizRAF);
  state.quizRAF = null;
  if(state.quizPhase === 'live' || state.quizPhase === 'starting' || state.quizPhase === 'answered'){
    const wasAnswered = state.quizPhase === 'answered';
    if(wasAnswered) state.quizIndex++;
    state.quizPhase = 'intro';
    if(el('quizPlayArea')) el('quizPlayArea').classList.remove('answering');
    if(state.quizTeams.length && state.quizIndex < state.quizQuestions.length){
      resetStage();
      renderQuizBanner();
      el('quizBeginTurnBtn').textContent = 'Carry on ▶';
      hostSays('Welcome back! Ready for the next question?');
    }
  }
}

function endQuizGame(){
  cancelAnimationFrame(state.quizRAF);
  state.quizPhase = 'over';
  stopGameMusic();
  el('quizNextBtn').classList.add('hidden');
  const winnerText = finishTeamGame({ prefix: 'quiz', teams: state.quizTeams, setPlayAreaIdle: true });
  document.getElementById('quizTurnBanner').innerHTML = `All done — ${winnerText}`;
  hostSays(`That’s the show! ${winnerText} Thanks for playing!`);
}

/* ---- Test hooks (nothing in the app calls these) ---- */
export function debugQuizInternals(){
  const item = state.quizQuestions[state.quizIndex];
  return {
    phase: state.quizPhase, index: state.quizIndex, total: state.quizQuestions.length,
    buzzed: state.quizBuzzed, locked: state.quizLocked.slice(), timeLeft: state.quizTimeLeft,
    correct: item ? item.ch.options.indexOf(item.ch.correct) : -1,
    options: item ? item.ch.options.length : 0,
    scores: state.quizTeams.map(t => t.total), final: isFinal()
  };
}

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'quiz',
  endGame: endQuizGame,
  getTeams: () => state.quizTeams,
  renderScoreboard: () => { renderQuizScoreboard(); renderPodiums(); },
  cancelRound: cancelQuizRound,
  beforePlayAgain: () => { cancelAnimationFrame(state.quizRAF); state.quizPhase = 'intro'; }
});

document.getElementById('quizBackBtn').addEventListener('click', () => goToStage(31));
// A "Next" button's handler lives in the file for the stage it goes TO.
document.getElementById('deepNextStageBtn').addEventListener('click', () => goToStage(32));
