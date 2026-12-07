/* =========================================================
   SHARED GAME INTRO SCREEN

   Every team game's setup screen was ~55 lines of near-identical
   hand-written HTML in index.html: a paragraph of prose rules, a
   legend strip, the team rows, two buttons — all stacked in one
   centred column that left most of a classroom display empty.

   This replaces all six with one screen that shows ONE thing at a
   time, in three views:

     menu   — the game's name, then "New game" / "How to play"
     howto  — the rules, then Next for what each thing is worth
     teams  — team names and colours, how many rounds, then Start game

   The point is that a class arriving at a new game sees two large
   choices rather than a wall of rules and inputs at once, and that
   whichever view IS showing gets the whole screen to fill.

   Only one view is in flow at a time, selected by `data-view` on the
   host element (see css/game-intro.css), so switching views costs a
   single attribute write and no re-render.

   WHY EACH STAGE CALLS THIS ITSELF, rather than main.js doing all
   six: every stage module wires its own buttons (`#fruitStartBtn`
   and friends) at import time. If this ran afterwards it would
   replace those elements and silently drop their listeners. Calling
   it at the top of each stage module — before that module queries
   anything — keeps the ordering correct and local, and matches the
   existing convention that a stage owns its own setup.

   The team-view ids are exactly the ones the old markup used
   (`${prefix}TeamInputs` / `${prefix}AddTeamBtn` / `${prefix}StartBtn`),
   so no stage logic and no test selector had to change.
========================================================= */

import { roundPickerHtml, wireRoundPicker, chosenRounds } from './gameRounds.js';

// `scoring` entries are { swatch, label, points, tone } where `swatch`
// is the existing per-game legend markup (those CSS classes are already
// defined in each stage's own stylesheet, so they're reused verbatim
// rather than reinvented here) and `tone` tints the points value:
// 'bonus' for rewards, 'bad' for penalties, omitted for plain scoring.
//
// Each item is a CARD (reworked 2026-11-22: "hard to see what each thing
// does"): the icon big on top, the name under it in large type that
// wraps rather than being cut off, and the points as a big coloured
// badge. A row with the points at the far end made students match a
// "+3" to its icon across half the screen.
function scoringRow({ swatch, label, points, tone }){
  const toneClass = tone === 'bad' ? ' gi-bad' : tone === 'bonus' ? ' gi-bonus' : '';
  return `
    <li class="gi-score-row${toneClass}">
      <span class="gi-score-swatch"><span class="gi-score-swatch-inner">${swatch}</span></span>
      <span class="gi-score-label">${label}</span>
      ${points ? `<span class="gi-score-points">${points}</span>` : ''}
    </li>`;
}

// As many columns as fit the count nicely: 4 or fewer in one row, then
// 3 + 3 for five or six, 4 + 4 for seven or eight.
function scoringColumns(n){
  if(n <= 4) return n;
  if(n <= 6) return 3;
  return 4;
}

function stepsSlide(steps){
  return `
    <h3 class="gi-slide-title">How to play</h3>
    <ol class="gi-steps">
      ${steps.map(step => `<li>${step}</li>`).join('')}
    </ol>
  `;
}

function scoringSlide(scoring, tip){
  return `
    <h3 class="gi-slide-title">What everything is worth</h3>
    <ul class="gi-scoring" style="--cols:${scoringColumns(scoring.length)}">${scoring.map(scoringRow).join('')}</ul>
    ${tip ? `<p class="gi-tip">${tip}</p>` : ''}
  `;
}

// `extra`: an optional third menu button { id, label, sub } (Spin the
// Wheel's "Pick a name", 2026-12-07); the caller wires its click.
// One line under each game's name on its menu (2026-12-07 UI review: the
// menu was a name and two buttons in an empty page). From each game's
// own rules; a game not listed shows none.
const TAGLINES = {
  pop: 'Pop the balloons as they float up. Fast fingers win!',
  inv: 'Fly your ship and blast everything before it gets past you.',
  wheel: 'Answer right, spin the wheel, win the points.',
  billiards: 'One shot each. Aim, set the power and let it go.',
  neon: 'Swim with Jack, blow bubbles and pop the sea creatures.',
  fruit: 'Slice the flying fruit. Watch out for the bombs!',
  hoop: 'Three kicks to beat the goalie and the wall.',
  whack: 'Bop the jellyfish before they hide again.',
  jump: 'Run, double jump and collect every ninja star.',
  zombie: 'Grab the sweets and kick beach balls at the zombies.',
  dance: 'Hit the bubbles in time with the music.',
  road: 'Change lanes, hop the cones and overtake to come first.',
  sled: 'Draw the lines and slide Jack’s sledge to the star.',
  frog: 'Flick your frog’s tongue and catch the bugs.',
  cake: 'Drop each layer and build the tallest cake.',
  seal: 'Dash your seal and bump the others into the sea.',
  sea: 'Roll the dice, ride the bubble lifts and dodge the eels.',
  bee: 'Fly through the flowers, catch the pollen, dodge the wasps.',
  shake: 'Make as many words as you can from the letters. One minute!',
  sushi: 'Spell the word with the letters on the sushi plates.',
  deep: 'Spell the word with the letters the sea creatures carry.',
  quiz: 'Buzz in first with the right answer, or steal the points!'
};

export function renderGameIntro(setupId, { prefix, title, steps, scoring = [], tip = '', extra = null }){
  const host = document.getElementById(setupId);
  if(!host) return;

  // Spin the Wheel has no per-item scoring, so its how-to is a single
  // slide; every other game gets rules then points.
  const slides = scoring.length
    ? [stepsSlide(steps), scoringSlide(scoring, tip)]
    : [stepsSlide(steps) + (tip ? `<p class="gi-tip">${tip}</p>` : '')];

  host.classList.add('game-intro');
  host.dataset.view = 'menu';
  host.innerHTML = `
    <section class="gi-view gi-menu">
      <h2 class="gi-game-title">${title}</h2>
      ${TAGLINES[prefix] ? `<p class="gi-tagline">${TAGLINES[prefix]}</p>` : ''}
      <div class="gi-menu-actions">
        <button class="gi-menu-btn gi-menu-btn-primary" id="${prefix}NewGameBtn" type="button">
          <span class="gi-menu-btn-label">New game</span>
          <span class="gi-menu-btn-sub">Pick teams and play</span>
        </button>
        <button class="gi-menu-btn" id="${prefix}HowToBtn" type="button">
          <span class="gi-menu-btn-label">How to play</span>
          <span class="gi-menu-btn-sub">Rules and points</span>
        </button>
        ${extra ? `<button class="gi-menu-btn gi-menu-btn-extra" id="${extra.id}" type="button">
          <span class="gi-menu-btn-label">${extra.label}</span>
          <span class="gi-menu-btn-sub">${extra.sub}</span>
        </button>` : ''}
      </div>
    </section>

    <section class="gi-view gi-howto" aria-label="How to play">
      <div class="gi-slide" id="${prefix}HowToSlide"></div>
      <nav class="gi-slide-nav">
        <button class="btn btn-ghost" id="${prefix}HowToPrevBtn" type="button">← Back</button>
        <div class="gi-slide-dots" id="${prefix}HowToDots"></div>
        <button class="btn btn-primary" id="${prefix}HowToNextBtn" type="button">Next →</button>
      </nav>
    </section>

    <section class="gi-view gi-teams" aria-label="Team setup">
      <header class="gi-teams-head">
        <span class="gi-eyebrow">${title}</span>
        <h3 class="gi-slide-title">Who is playing?</h3>
      </header>
      <div class="gi-setup">
        <div class="gi-setup-panel gi-setup-teams">
          <p class="gi-panel-label"><span class="gi-panel-num">1</span>Teams <span class="gi-panel-hint">tap a colour to change it</span></p>
          <div class="gi-team-grid">
            <div class="pop-team-inputs" id="${prefix}TeamInputs"></div>
            <button class="gi-add-team" id="${prefix}AddTeamBtn" type="button"><span class="gi-add-plus">+</span>Add team</button>
          </div>
        </div>
        <div class="gi-setup-panel gi-setup-side">
          <p class="gi-panel-label"><span class="gi-panel-num">2</span>Rounds</p>
          ${roundPickerHtml(prefix)}
          <div class="gi-summary" id="${prefix}SetupSummary" aria-live="polite"></div>
          <button class="btn btn-primary gi-start" id="${prefix}StartBtn" type="button">Start game <span aria-hidden="true">&#9654;</span></button>
          <button class="gi-back-link" id="${prefix}TeamsBackBtn" type="button">← Back</button>
        </div>
      </div>
    </section>
  `;

  /* ---- the live summary: teams x rounds = turns, and the turn order ---- */
  const summaryEl = document.getElementById(`${prefix}SetupSummary`);
  const inputsEl = document.getElementById(`${prefix}TeamInputs`);
  function renderSummary(){
    const rows = Array.from(inputsEl.querySelectorAll('.pop-team-row'));
    const teams = rows.length, rounds = chosenRounds();
    const dots = rows.map(row => `<i style="background:${row.querySelector('.team-color-swatch')?.dataset.color || '#888'}"></i>`).join('');
    summaryEl.innerHTML = `
      <div class="gi-sum-maths">
        <span class="gi-sum-n"><b>${teams}</b>teams</span><span class="gi-sum-op">&times;</span>
        <span class="gi-sum-n"><b>${rounds}</b>${rounds === 1 ? 'round' : 'rounds'}</span><span class="gi-sum-op">=</span>
        <span class="gi-sum-n gi-sum-total"><b>${teams * rounds}</b>turns</span>
      </div>
      <p class="gi-sum-order"><span class="gi-sum-dots">${dots}</span>Every team plays ${rounds === 1 ? 'once' : `${rounds} times`}</p>`;
  }
  new MutationObserver(renderSummary).observe(inputsEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-color'] });
  document.getElementById(`${prefix}Rounds`).addEventListener('click', () => setTimeout(renderSummary, 0));

  /* ---- view switching ---- */
  const setView = (view) => { host.dataset.view = view; };
  document.getElementById(`${prefix}NewGameBtn`).addEventListener('click', () => { renderSummary(); setView('teams'); });
  document.getElementById(`${prefix}TeamsBackBtn`).addEventListener('click', () => setView('menu'));
  wireRoundPicker(prefix);

  /* ---- how-to slideshow ---- */
  let slideIndex = 0;
  const slideEl = document.getElementById(`${prefix}HowToSlide`);
  const dotsEl = document.getElementById(`${prefix}HowToDots`);
  const prevBtn = document.getElementById(`${prefix}HowToPrevBtn`);
  const nextBtn = document.getElementById(`${prefix}HowToNextBtn`);

  function renderSlide(){
    slideEl.innerHTML = slides[slideIndex];
    dotsEl.innerHTML = slides.map((_, i) =>
      `<span class="gi-slide-dot${i === slideIndex ? ' active' : ''}"></span>`).join('');
    // Back on the first slide leaves the how-to entirely rather than
    // being a dead button; Next on the last one does the same, so the
    // deck always has a way out at both ends.
    prevBtn.textContent = slideIndex === 0 ? '← Back' : '← Previous';
    nextBtn.textContent = slideIndex === slides.length - 1 ? 'Got it →' : 'Next →';
  }

  prevBtn.addEventListener('click', () => {
    if(slideIndex === 0){ setView('menu'); return; }
    slideIndex--;
    renderSlide();
  });
  nextBtn.addEventListener('click', () => {
    if(slideIndex === slides.length - 1){ setView('menu'); return; }
    slideIndex++;
    renderSlide();
  });
  document.getElementById(`${prefix}HowToBtn`).addEventListener('click', () => {
    slideIndex = 0;
    renderSlide();
    setView('howto');
  });

  renderSlide();
}

// Returns a game's intro to the menu. The setup screen is re-shown by
// several flows that don't go through this module — Play Again, Change
// teams, Restart lesson, picking a new lesson — and without this it
// would reappear on whichever view happened to be open when the game
// started, usually the team list.
export function showGameIntroMenu(prefix){
  // `${prefix}Setup` is the same id convention every game already uses
  // for this container, and the one renderGameIntro was handed.
  const host = document.getElementById(`${prefix}Setup`);
  if(host) host.dataset.view = 'menu';
}
