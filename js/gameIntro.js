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
import { questionModeHtml, wireQuestionMode } from './questionMode.js';
import { refreshTeamSizes } from './teamColorPicker.js';

// Games that ask no lesson questions before a turn: no Questions picker.
const NO_QUESTIONS = new Set(['shake', 'snake', 'quiz']);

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
// 3 + 3 for five or six, 4 + 4 for seven or eight, 5 + 4 for nine (never
// three rows: they don't fit a 768-high screen).
function scoringColumns(n){
  if(n <= 4) return n;
  if(n <= 6) return 3;
  if(n <= 8) return 4;
  return 5;
}

// The how-to slides wear the start screen's look (2026-12-10: "the game
// intro pages are fantastic so make the how to play and rule pages match"):
// the game's name in its coloured pill over a big heading, the picture in
// its tilted frame beside the rules, and white cards that rise in one
// after another (css/game-intro.css). Word Race builds its slides with
// these too.
export function howToHeadHtml(kicker, title){
  return `<header class="gi-slide-head"><span class="gi-kicker">${kicker}</span><h3 class="gi-slide-title">${title}</h3></header>`;
}

// Each step's words sit in their own span: the step is a flex row (number,
// then words), and a bare <b> inside it would otherwise become a separate
// column of its own.
export function howToStepsHtml(prefix, title, steps, tip = ''){
  return `
    <div class="gi-howto-hero">
      <figure class="gi-hero-art gi-howto-art" aria-hidden="true">
        <span class="gi-hero-blob"></span>
        <div class="gi-hero-frame"><img src="img/games/${prefix}.webp" alt="" width="720" height="405" decoding="async"></div>
      </figure>
      <div class="gi-howto-copy">
        ${howToHeadHtml(title, 'How to play')}
        <ol class="gi-steps">${steps.map(step => `<li><span class="gi-step-text">${step}</span></li>`).join('')}</ol>
        ${tip ? `<p class="gi-tip">${tip}</p>` : ''}
      </div>
    </div>`;
}

// Two rows of cards get a tighter heading, icons and tip (gi-two-rows)
// so 1366 x 768 fits. A class on each part, not a :has() rule: :has()
// made Chrome recheck styles on every change to the page, and Balloon Pop
// fell from 45 to 29 fps under the perf test's CPU throttle (2026-12-10).
export function howToScoringHtml(title, heading, rowsHtml, cols, tip = ''){
  const rows = Math.ceil((rowsHtml.match(/<li/g) || []).length / cols);
  const two = rows > 1 ? ' gi-two-rows' : '';
  return `
    ${howToHeadHtml(title, heading).replace('class="gi-slide-head"', `class="gi-slide-head${two}"`)}
    <ul class="gi-scoring${two}" style="--cols:${cols}; --rows:${rows}">${rowsHtml}</ul>
    ${tip ? `<p class="gi-tip${two}">${tip}</p>` : ''}`;
}

// `extra`: an optional third menu button { id, label, sub } (Spin the
// Wheel's "Pick a name", 2026-12-07); the caller wires its click.
// One line under each game's name on its menu (2026-12-07 UI review: the
// menu was a name and two buttons in an empty page). From each game's
// own rules; a game not listed shows none.
const TAGLINES = {
  pop: 'Pop the balloons as they float up. Fast fingers win!',
  wheel: 'Answer right, spin the wheel, win the points.',
  fruit: 'Slice the flying fruit. Watch out for the bombs!',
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
  snake: 'Grow the snake: each word starts with the last letter.',
  wr: 'Spin a word. Write a word for every letter. Long words win!',
  reef: 'Build a reef of sea friends and stop the sea baddies reaching your castle!',
  draw: 'Copy the picture onto your whiteboard in 20 seconds!',
  sushi: 'Spell the word with the letters on the sushi plates, or any word you can make.',
  deep: 'Spell the word with the letters the sea creatures carry, or any word you can make.',
  quiz: 'Buzz in first with the right answer, or steal the points!'
};

// The start screen shows what the game IS (2026-12-10: "currently just
// New game and some text; it needs to present what the game is to get
// the students excited"): a picture of the game being played
// (img/games/<prefix>.webp, captured from the game itself at 720 x 405),
// what kind of game it is, and the game's own colour.
export const GAME_INFO = {
  pop: { kind: 'team', accent: '#FF4F81' }, wheel: { kind: 'team', accent: '#7B5CFF' },
  fruit: { kind: 'solo', accent: '#2FA866' }, whack: { kind: 'team', accent: '#3A86FF' },
  jump: { kind: 'solo', accent: '#D9480F' }, zombie: { kind: 'solo', accent: '#3BAA4B' },
  dance: { kind: 'team', accent: '#C04BE0' }, road: { kind: 'solo', accent: '#E8453C' },
  sled: { kind: 'solo', accent: '#2D9CDB' }, frog: { kind: 'team', accent: '#43A047' },
  cake: { kind: 'team', accent: '#EC407A' }, seal: { kind: 'team', accent: '#1E88E5' },
  sea: { kind: 'team', accent: '#00A6A6' }, bee: { kind: 'team', accent: '#E8A200' },
  shake: { kind: 'word', accent: '#8E44AD' }, sushi: { kind: 'word', accent: '#E85D3C' },
  deep: { kind: 'word', accent: '#1565C0' }, quiz: { kind: 'team', accent: '#6A1B9A' },
  wr: { kind: 'word', accent: '#7B3FE4' }, snake: { kind: 'word', accent: '#43A047' },
  reef: { kind: 'solo', accent: '#00897B' }, draw: { kind: 'team', accent: '#FF7A00' }
};
const KIND_LABEL = { team: 'Team game', solo: 'Single-player game', word: 'Word game' };

// The picture, the kind of game, the name and the line under it: the
// top of every game's menu (Word Race's own intro uses it too).
export function gameHeroHtml(prefix, title){
  const info = GAME_INFO[prefix] || { kind: 'team', accent: 'var(--primary)' };
  return `
      <figure class="gi-hero-art" aria-hidden="true">
        <span class="gi-hero-blob"></span>
        <div class="gi-hero-frame"><img src="img/games/${prefix}.webp" alt="" width="720" height="405" loading="lazy" decoding="async"></div>
      </figure>
      <div class="gi-hero-copy">
        <span class="gi-kicker">${KIND_LABEL[info.kind]}</span>
        <h2 class="gi-game-title">${title}</h2>
        ${TAGLINES[prefix] ? `<p class="gi-tagline">${TAGLINES[prefix]}</p>` : ''}`;
}
export const heroAccent = (prefix) => (GAME_INFO[prefix] || {}).accent || 'var(--primary)';

export function renderGameIntro(setupId, { prefix, title, steps, scoring = [], tip = '', extra = null }){
  const host = document.getElementById(setupId);
  if(!host) return;

  // Spin the Wheel has no per-item scoring, so its how-to is a single
  // slide; every other game gets rules then points.
  const slides = scoring.length
    ? [howToStepsHtml(prefix, title, steps),
       howToScoringHtml(title, 'What everything is worth', scoring.map(scoringRow).join(''), scoringColumns(scoring.length), tip)]
    : [howToStepsHtml(prefix, title, steps, tip)];

  host.classList.add('game-intro');
  // The game's colour, for the start screen and the how-to alike.
  host.style.setProperty('--accent', heroAccent(prefix));
  host.dataset.view = 'menu';
  host.innerHTML = `
    <section class="gi-view gi-menu">
     <div class="gi-hero">
      ${gameHeroHtml(prefix, title)}
      <div class="gi-menu-actions">
        <button class="gi-menu-btn gi-menu-btn-primary" id="${prefix}NewGameBtn" type="button">
          <span class="gi-menu-btn-label">Let’s play!</span>
          <span class="gi-menu-btn-sub">Pick teams and go</span>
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
      </div>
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
        <div class="gi-teams-titles">
          <span class="gi-kicker">${title}</span>
          <h3 class="gi-slide-title">Who is playing?</h3>
        </div>
        <figure class="gi-teams-art" aria-hidden="true">
          <div class="gi-teams-frame"><img src="img/games/${prefix}.webp" alt="" width="720" height="405" loading="lazy" decoding="async"></div>
        </figure>
      </header>
      <div class="gi-form">
        <div class="gi-row gi-card gi-card-teams">
          <p class="gi-row-label"><span class="gi-card-label">Teams</span><span class="gi-panel-hint">Tap the circle to pick a colour</span></p>
          <div class="gi-team-grid">
            <div class="pop-team-inputs" id="${prefix}TeamInputs"></div>
            <button class="gi-add-team" id="${prefix}AddTeamBtn" type="button"><span class="gi-add-plus">+</span>Add team</button>
          </div>
          <p class="gi-fair-note" aria-live="polite"></p>
        </div>
        <div class="gi-card-pair">
          ${NO_QUESTIONS.has(prefix) ? '' : `<div class="gi-row gi-card">
            <p class="gi-row-label"><span class="gi-card-label">Questions</span></p>
            ${questionModeHtml(prefix)}
          </div>`}
          <div class="gi-row gi-card">
            <p class="gi-row-label"><span class="gi-card-label">Rounds</span></p>
            <div class="gi-row-body">
              ${roundPickerHtml(prefix)}
              <p class="gi-summary" id="${prefix}SetupSummary" aria-live="polite"></p>
            </div>
          </div>
        </div>
        <div class="gi-form-foot">
          <button class="gi-back-link" id="${prefix}TeamsBackBtn" type="button">← Back</button>
          <button class="btn btn-primary gi-start" id="${prefix}StartBtn" type="button">Start game <span aria-hidden="true">&#9654;</span></button>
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
    summaryEl.innerHTML = `<span class="gi-sum-dots">${dots}</span>Every team plays ${rounds === 1 ? 'once' : `${rounds} times`}: <b>${teams * rounds} turns</b>`;
  }
  new MutationObserver(renderSummary).observe(inputsEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-color'] });
  document.getElementById(`${prefix}Rounds`).addEventListener('click', () => setTimeout(renderSummary, 0));

  /* ---- view switching ---- */
  const setView = (view) => { host.dataset.view = view; };
  document.getElementById(`${prefix}NewGameBtn`).addEventListener('click', () => { refreshTeamSizes(`${prefix}TeamInputs`); renderSummary(); setView('teams'); });
  document.getElementById(`${prefix}TeamsBackBtn`).addEventListener('click', () => setView('menu'));
  wireRoundPicker(prefix);
  wireQuestionMode(prefix);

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
