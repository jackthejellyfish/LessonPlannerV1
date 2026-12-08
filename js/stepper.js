import { state } from './state.js';
import { goToStage } from './navigation.js';
import { currentTrack, STAGE_LABELS } from './track.js';

// The labels live in js/track.js with the tracks (2026-12-08); kept
// exported here for anything that read them from the step bar.
export { STAGE_LABELS };

// The three parts of a lesson, so the bar reads as Teach / Class
// activities / Team games at a glance (2026-12-06, "the top bar gets
// squished up"): a small gap and a tinted line between the parts. Each
// track says which part each of its stages is in (js/track.js), and the
// circles are numbered in the track's own order.
export function renderStepper(){
  const stepper = document.getElementById('stepper');
  const track = currentTrack();
  stepper.dataset.track = track.id;
  stepper.innerHTML = track.stages.map((num, i) => {
    const label = track.labels[i];
    const group = track.groupOf(i);
    const groupStart = i > 0 && group !== track.groupOf(i - 1);
    const isActive = num === state.currentStage;
    const isDone = state.completedStages.has(num) && !isActive;
    return `
      <button class="step ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}${groupStart ? ' group-start' : ''}" data-stage="${num}" data-group="${group}" title="${i + 1}. ${label}"${isActive ? ' aria-current="step"' : ''}>
        <div class="step-line"></div>
        <span class="circle">${isDone ? '✓' : i + 1}</span>
        <span class="step-label">${label}</span>
      </button>
    `;
  }).join('');

  stepper.querySelectorAll('.step').forEach(btn => {
    // A tap on the step you're already on does nothing. It used to run a
    // full stage exit, which cancels a game round in progress - easy to do
    // by accident on a touch board.
    btn.addEventListener('click', () => {
      const num = Number(btn.dataset.stage);
      if(num !== state.currentStage) goToStage(num, { direct: true });
    });
  });
  fitStepLabels();
}

/* ---- Labels that fit (2026-12-06) ----
   32 steps share the bar. Each step's room is measured, not guessed per
   screen width (the bar is narrower in a game, where three corner
   buttons sit beside it):
     56px or more  every label, full size
     44-56px       every label, smaller ("Controlled" still clears its
                   neighbours)
     under 44px    only the current step's label (and the one under the
                   pointer), floating under its circle, so no label is
                   ever squashed into the next one. Every step keeps its
                   name as a tooltip. */
export function fitStepLabels(){
  const stepper = document.getElementById('stepper');
  if(!stepper || !stepper.firstElementChild || !stepper.getClientRects().length) return;
  const cs = getComputedStyle(stepper);
  const inner = stepper.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const per = inner / currentTrack().stages.length;
  stepper.classList.toggle('labels-small', per < 56 && per >= 44);
  stepper.classList.toggle('labels-active', per < 44);
  // A track with longer labels (the IELTS one's "Speaking tips", 2026-12-08):
  // if a word is wider than its step it runs into the next label, so go a
  // size down, and to the current step's label only if that still does.
  const overflows = () => Array.from(stepper.querySelectorAll('.step-label')).some(l => l.scrollWidth > l.clientWidth + 1);
  if(per >= 44 && overflows()){
    stepper.classList.add('labels-small');
    if(overflows()){ stepper.classList.remove('labels-small'); stepper.classList.add('labels-active'); }
  }
  // Under 30px a step (a tablet held upright, a small window: 2026-12-07,
  // the 36 circles sat on top of each other): the steps keep their size
  // and the bar scrolls sideways, the current step brought into view.
  const scroll = per < 30;
  stepper.classList.toggle('steps-scroll', scroll);
  if(scroll){
    const a = stepper.querySelector('.step.active');
    if(a) stepper.scrollLeft = a.offsetLeft - (stepper.clientWidth - a.offsetWidth) / 2;
  }
}

let fitObserver = null;
export function watchStepperFit(){
  if(fitObserver) return;
  const stepper = document.getElementById('stepper');
  if(!stepper) return;
  fitObserver = new ResizeObserver(() => fitStepLabels());
  fitObserver.observe(stepper);
}
