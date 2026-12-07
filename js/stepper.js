import { state } from './state.js';
import { goToStage } from './navigation.js';

// Kept SHORT on purpose: with 33 stages the stepper gives each label
// only ~35-60px, so "Whack!" beats "Whack-a-Monster".
export const STAGE_LABELS = ["Aim", "Learn", "Controlled", "Guided", "Dictation", "Survey", "Reading", "Dice", "Role-play", "Word search", "Bingo", "Picture Spinner", "Gallery", "Questions", "Balloon Pop", "Star Defender", "Spin Wheel", "Billiards", "Jelly Blaster", "Fruit Ninja", "Football", "Whack!", "Ninja Jump", "Zombie Dash", "Jelly Dance", "Rocket Road", "Jelly Sledge", "Frog Feast", "Cake Tower", "Seal Sumo", "Sea Ladders", "Busy Bees", "Word Shake", "Sushi Spell", "Deep Sea Spell", "Quiz Show"];

// The three parts of a lesson, so the bar reads as Teach / Class
// activities / Team games at a glance (2026-12-06, "the top bar gets
// squished up"): a small gap and a tinted line between the parts.
// The first stage of each part after the first.
const GROUP_STARTS = { 5: 'class', 15: 'games' };
function groupOf(num){
  if(num >= 15) return 'games';
  if(num >= 5) return 'class';
  return 'teach';
}

export function renderStepper(){
  const stepper = document.getElementById('stepper');
  stepper.innerHTML = STAGE_LABELS.map((label, i) => {
    const num = i + 1;
    const isActive = num === state.currentStage;
    const isDone = state.completedStages.has(num) && !isActive;
    return `
      <button class="step ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}${GROUP_STARTS[num] ? ' group-start' : ''}" data-stage="${num}" data-group="${groupOf(num)}" title="${num}. ${label}"${isActive ? ' aria-current="step"' : ''}>
        <div class="step-line"></div>
        <span class="circle">${isDone ? '✓' : num}</span>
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
      if(num !== state.currentStage) goToStage(num);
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
  const per = inner / STAGE_LABELS.length;
  stepper.classList.toggle('labels-small', per < 56 && per >= 44);
  stepper.classList.toggle('labels-active', per < 44);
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
