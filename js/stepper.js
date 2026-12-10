import { state } from './state.js';
import { goToStage } from './navigation.js';
import { currentTrack, STAGE_LABELS, GROUP_LABELS } from './track.js';

// The labels live in js/track.js with the tracks (2026-12-08); kept
// exported here for anything that read them from the step bar.
export { STAGE_LABELS };

// The step bar in groups (2026-12-10, "so many games now that the main
// bar is a bit crowded: lets do some sub menus"): the group you're in
// shows its steps as numbered circles, as before; every other group is
// one button (its name and how many steps) that drops down its list.
// Every step keeps its number in the whole track, and every step is a
// .step button in track order, open group or not.
const stepHtml = (num, i, track, group) => {
  const label = track.labels[i];
  const isActive = num === state.currentStage;
  const isDone = state.completedStages.has(num) && !isActive;
  return `
      <button class="step ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}" data-stage="${num}" data-group="${group}" title="${i + 1}. ${label}"${isActive ? ' aria-current="step"' : ''}>
        <div class="step-line"></div>
        <span class="circle">${isDone ? '✓' : i + 1}</span>
        <span class="step-label">${label}</span>
      </button>`;
};
const CHEVRON = '<svg class="sg-chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function renderStepper(){
  const stepper = document.getElementById('stepper');
  const track = currentTrack();
  closeMenus();
  stepper.dataset.track = track.id;
  let i = 0;
  stepper.innerHTML = track.groups.map(g => {
    const first = i;
    const steps = g.stages.map(num => stepHtml(num, i++, track, g.id)).join('');
    const open = g.stages.includes(state.currentStage);
    const name = GROUP_LABELS[g.id];
    if(open) return `
      <div class="sg sg-open" data-group="${g.id}">
        <span class="sg-tag">${name}</span>
        <div class="sg-steps">${steps}</div>
      </div>`;
    const done = g.stages.filter(n => state.completedStages.has(n)).length;
    return `
      <div class="sg" data-group="${g.id}">
        <button class="sg-btn" type="button" aria-expanded="false" aria-haspopup="true" title="Steps ${first + 1}-${i}">
          <span class="sg-name">${name}</span>
          <span class="sg-count${done === g.stages.length ? ' all-done' : ''}">${done ? `${done}/` : ''}${g.stages.length}</span>
          ${CHEVRON}
        </button>
        <div class="sg-menu" role="menu" aria-label="${name}">${steps}</div>
      </div>`;
  }).join('');

  stepper.querySelectorAll('.step').forEach(btn => {
    // A tap on the step you're already on does nothing. It used to run a
    // full stage exit, which cancels a game round in progress - easy to do
    // by accident on a touch board.
    btn.addEventListener('click', () => {
      closeMenus();
      const num = Number(btn.dataset.stage);
      if(num !== state.currentStage) goToStage(num, { direct: true });
    });
  });
  stepper.querySelectorAll('.sg-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const group = btn.parentElement;
      const wasOpen = group.classList.contains('menu-open');
      closeMenus();
      if(!wasOpen) openMenu(group);
    });
  });
  fitStepLabels();
}

// A group's menu hangs under its button, kept on the screen. It's
// position:fixed so the bar's own overflow can't clip it.
// Open, the menu moves to <body>, over the corner buttons and the game
// (the bar is its own stacking layer); closed, it goes back to its group.
function openMenu(group){
  const btn = group.querySelector('.sg-btn');
  const menu = group.querySelector('.sg-menu');
  group.classList.add('menu-open');
  menu.homeGroup = group;
  document.body.appendChild(menu);
  menu.classList.add('open');
  btn.setAttribute('aria-expanded', 'true');
  const r = btn.getBoundingClientRect();
  menu.style.top = `${Math.round(r.bottom + 8)}px`;
  menu.style.left = '0px';
  const w = menu.offsetWidth;
  menu.style.left = `${Math.round(Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8)))}px`;
  (menu.querySelector('.step.active, .step:not(.done)') || menu.querySelector('.step'))?.focus({ preventScroll: true });
}
export function closeMenus(){
  document.querySelectorAll('body > .sg-menu.open').forEach(menu => {
    menu.classList.remove('open');
    const g = menu.homeGroup;
    if(g && g.isConnected){ g.appendChild(menu); } else menu.remove();
  });
  document.querySelectorAll('#stepper .sg.menu-open').forEach(g => {
    g.classList.remove('menu-open');
    g.querySelector('.sg-btn')?.setAttribute('aria-expanded', 'false');
  });
}
document.addEventListener('pointerdown', (e) => { if(!e.target.closest('#stepper .sg, .sg-menu')) closeMenus(); });
document.addEventListener('keydown', (e) => { if(e.key === 'Escape') closeMenus(); });
window.addEventListener('resize', closeMenus);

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
  // Only the open group's steps are in the bar (the rest are in menus).
  const row = stepper.querySelector('.sg-open .sg-steps');
  if(!row) return;
  const n = row.children.length || 1;
  const per = row.clientWidth / n;
  const labels = () => Array.from(row.querySelectorAll('.step-label'));
  stepper.classList.toggle('labels-small', per < 56 && per >= 44);
  stepper.classList.toggle('labels-active', per < 44);
  // A track with longer labels (the IELTS one's "Speaking tips", 2026-12-08):
  // if a word is wider than its step it runs into the next label, so go a
  // size down, and to the current step's label only if that still does.
  const overflows = () => labels().some(l => l.scrollWidth > l.clientWidth + 1);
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
    const a = row.querySelector('.step.active');
    if(a) row.scrollLeft = a.offsetLeft - (row.clientWidth - a.offsetWidth) / 2;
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
