import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { shuffle, escapeHtml } from '../utils.js';
import { sfxCorrect, sfxIncorrect, sfxCountdownTick, sfxTimeUp } from '../audio.js';
import { burstFromElement } from '../particles.js';
import { setTimerRing, TIMER_RING_CIRCUMFERENCE } from '../timerRing.js';
import { getCurrentLesson } from '../lessons.js';
import { MC_QUESTIONS } from '../content/stage3-controlled.js';
import { showPracticeResults, hidePracticeResults } from '../practiceResults.js';

/* =========================================================
   STAGE 3 — CONTROLLED PRACTICE (multiple choice)
   Each question now runs against a countdown timer. Running
   out of time counts as a miss (no score), same as a wrong
   answer, and both funnel into finishMcQuestion() to advance.
========================================================= */
export const MC_TIME_LIMIT = 10;   // seconds per controlled-practice question

export function startMcTimer(){
  cancelMcTimer();
  const arc = document.getElementById('mcTimerArc');
  const num = document.getElementById('mcTimerNum');
  setTimerRing(arc, num, MC_TIME_LIMIT, MC_TIME_LIMIT);

  const start = performance.now();
  state.mcQStart = start;
  let lastWhole = MC_TIME_LIMIT;

  function tick(now){
    const elapsed = (now - start) / 1000;
    const remaining = Math.max(0, MC_TIME_LIMIT - elapsed);
    const wholeSecond = Math.ceil(remaining);

    setTimerRing(arc, num, remaining, MC_TIME_LIMIT);

    if(wholeSecond !== lastWhole){
      lastWhole = wholeSecond;
      if(wholeSecond > 0 && wholeSecond <= 5) sfxCountdownTick(wholeSecond);
    }

    if(remaining <= 0){
      handleMcTimeout();
      return;
    }
    state.mcTimerRAF = requestAnimationFrame(tick);
  }
  state.mcTimerRAF = requestAnimationFrame(tick);
}

// Cancels the countdown AND the short pause after an answer that moves
// on to the next question. That pause used to survive leaving the stage:
// answer a question, click Next within ~1s, and question 2 (plus its
// countdown beeps and time-up sound) started up behind Guided practice,
// then kept cycling through the rest of the questions in the background.
export function cancelMcTimer(){
  if(state.mcTimerRAF) cancelAnimationFrame(state.mcTimerRAF);
  state.mcTimerRAF = null;
  if(state.mcAdvanceTimeout){
    clearTimeout(state.mcAdvanceTimeout);
    state.mcAdvanceTimeout = null;
    state.mcAdvancePending = true;   // picked up by resumeMc() on the way back in
  }
}

// Entering Stage 3 again: carry on where the learner left off.
export function resumeMc(){
  if(!state.mcStarted){ state.mcStarted = true; renderMcQuestion(); return; }
  if(state.mcAdvancePending){ state.mcAdvancePending = false; advanceMc(); return; }
  if(!state.mcAnswered) startMcTimer();
}

export function renderMcQuestion(){
  hidePracticeResults(document.querySelector('#stage3 .stage-body'));
  state.mcAnswered = false;
  const q = MC_QUESTIONS[state.mcIndex];
  document.getElementById('mcCounter').textContent = `Question ${state.mcIndex + 1} of ${MC_QUESTIONS.length}`;
  document.getElementById('mcScore').textContent = `Score: ${state.mcScore}`;
  document.getElementById('mcProgressFill').style.width = (state.mcIndex / MC_QUESTIONS.length * 100) + '%';
  document.getElementById('mcQuestion').textContent = getCurrentLesson().mcQuestionTemplate(q.word);
  document.getElementById('mcFeedback').textContent = '';
  document.getElementById('mcFeedback').style.color = 'var(--muted)';

  const optionsEl = document.getElementById('mcOptions');
  optionsEl.innerHTML = shuffle(q.options).map(opt => `<button class="mc-option" data-opt="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`).join('');
  optionsEl.querySelectorAll('.mc-option').forEach(btn => {
    btn.addEventListener('click', () => handleMcAnswer(btn, q));
  });

  startMcTimer();
}

function bumpMcScore(){
  const el = document.getElementById('mcScore');
  el.textContent = `Score: ${state.mcScore}`;
  el.classList.remove('pop');
  void el.offsetWidth; // force reflow so the animation can retrigger on back-to-back correct answers
  el.classList.add('pop');
}

function handleMcAnswer(btn, q){
  if(state.mcAnswered) return;
  state.mcAnswered = true;
  cancelMcTimer();

  const chosen = btn.dataset.opt;
  const isCorrect = chosen === q.correct;
  logMc(q, isCorrect, false);

  if(isCorrect){
    state.mcScore += 10;
    sfxCorrect();
    burstFromElement(btn, document.getElementById('stage3'), '#5C9C7C');
  } else {
    sfxIncorrect();
  }

  document.querySelectorAll('.mc-option').forEach(el => {
    el.disabled = true;
    if(el.dataset.opt === q.correct){
      el.classList.add('correct');
      el.textContent = '✓ ' + el.textContent;
    } else if(el === btn){
      el.classList.add('incorrect');
      el.textContent = '✗ ' + el.textContent;
    }
  });

  const feedback = document.getElementById('mcFeedback');
  feedback.textContent = isCorrect ? '✓ Correct!' : `✗ Not quite — the answer is '${q.correct}'.`;
  feedback.style.color = isCorrect ? 'var(--success)' : 'var(--error)';
  bumpMcScore();

  finishMcQuestion();
}

function handleMcTimeout(){
  if(state.mcAnswered) return;
  state.mcAnswered = true;
  const q = MC_QUESTIONS[state.mcIndex];
  logMc(q, false, true);

  document.querySelectorAll('.mc-option').forEach(el => {
    el.disabled = true;
    if(el.dataset.opt === q.correct){
      el.classList.add('correct');
      el.textContent = '✓ ' + el.textContent;
    }
  });

  const feedback = document.getElementById('mcFeedback');
  feedback.textContent = `⏰ Time's up! The answer was '${q.correct}'.`;
  feedback.style.color = 'var(--error)';
  sfxTimeUp();

  finishMcQuestion();
}

function logMc(q, right, timedOut){
  state.mcLog[state.mcIndex] = {
    right, timedOut,
    ms: timedOut ? MC_TIME_LIMIT * 1000 : performance.now() - state.mcQStart,
    q: getCurrentLesson().mcQuestionTemplate(q.word), a: q.correct
  };
}

// The end of the questions: the results screen (js/practiceResults.js).
function showMcResults(){
  const total = MC_QUESTIONS.length;
  showPracticeResults(document.querySelector('#stage3 .stage-body'), {
    title: 'Controlled practice',
    score: state.mcScore,
    log: state.mcLog.filter(Boolean),
    nextLabel: 'Next: Guided practice →',
    tiles: (s, score) => [
      { value: score, label: 'Points', big: true },
      { value: s.right, unit: `/${total}`, label: 'Correct' },
      { value: s.pct, unit: '%', label: 'Accuracy' },
      { value: s.avgMs / 1000, dec: 1, unit: 's', label: 'Average answer' },
      { value: s.best, label: 'Best streak' }
    ],
    onRetry: () => {
      state.mcIndex = 0;
      state.mcScore = 0;
      state.mcLog = [];
      renderMcQuestion();
    },
    onNext: () => goToStage(4)
  });
}

function finishMcQuestion(){
  state.mcAdvanceTimeout = setTimeout(() => {
    state.mcAdvanceTimeout = null;
    advanceMc();
  }, 1100);
}

function advanceMc(){
  if(state.mcIndex < MC_QUESTIONS.length - 1){
    state.mcIndex++;
    renderMcQuestion();
  } else {
    cancelMcTimer();
    document.getElementById('mcProgressFill').style.width = '100%';
    document.getElementById('mcTimerArc').style.strokeDashoffset = TIMER_RING_CIRCUMFERENCE;
    document.getElementById('mcTimerNum').textContent = '';
    document.getElementById('mcQuestion').textContent = `All done! Final score: ${state.mcScore} points`;
    document.getElementById('mcOptions').innerHTML = '';
    document.getElementById('mcFeedback').style.color = 'var(--muted)';
    showMcResults();
    document.getElementById('mcFeedback').textContent = 'Click "Next: Guided practice" when you\'re ready.';
  }
}

document.getElementById('controlledBackBtn').addEventListener('click', () => goToStage(2));
document.getElementById('controlledNextBtn').addEventListener('click', () => goToStage(4));
