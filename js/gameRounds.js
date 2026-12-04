/* =========================================================
   GAME ROUNDS (added 2026-12-04)
   The teacher picks how many rounds a game lasts on its team screen.
   A round is one turn for every team, so a game is rounds x teams
   turns long and every team gets the same number of turns. (It used
   to be a flat ten turns, so with three teams one team had a turn
   fewer than the others.)

   The choice is remembered (localStorage) and shared by every game:
   a class that likes short games sets it once. Each game fixes its
   own count when it starts (beginRounds), so changing the picker in
   another game's setup can't change a game that's being played.

   The footer shows "Round 2/5" with a pip per round (renderRoundBox,
   called from renderTurnBanner in js/teamGameFlow.js). The End game
   button that stops a game early lives there too.
========================================================= */
const STORE_KEY = 'tj-game-rounds';
export const ROUND_CHOICES = [1, 2, 3, 4, 5, 6, 8, 10];
// Five rounds of two teams is the ten turns every game used to last.
export const DEFAULT_ROUNDS = 5;

function readStored(){
  try{
    const n = Number(localStorage.getItem(STORE_KEY));
    return ROUND_CHOICES.includes(n) ? n : DEFAULT_ROUNDS;
  }catch(e){ return DEFAULT_ROUNDS; }
}
let chosen = readStored();

export function chosenRounds(){ return chosen; }

export function setChosenRounds(n){
  if(!ROUND_CHOICES.includes(n)) return;
  chosen = n;
  try{ localStorage.setItem(STORE_KEY, String(n)); }catch(e){ /* private mode: still works for this visit */ }
  // Every game's picker shows the same choice.
  document.querySelectorAll('.gi-round-btn').forEach(b => {
    const on = Number(b.dataset.rounds) === n;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

// prefix -> { rounds, teams } for the game being played.
const games = new Map();

// Fixes a game's length as it starts; returns its number of turns.
export function beginRounds(prefix, teamCount){
  const g = { rounds: chosen, teams: Math.max(1, teamCount) };
  games.set(prefix, g);
  return g.rounds * g.teams;
}
function current(prefix){ return games.get(prefix) || { rounds: chosen, teams: 2 }; }

export function gameTurns(prefix){
  const g = current(prefix);
  return g.rounds * g.teams;
}
export function roundsOf(prefix){ return current(prefix).rounds; }
// Turn numbers count from 1: with two teams, turns 1 and 2 are round 1.
export function roundOf(prefix, turnNumber){
  return Math.min(roundsOf(prefix), Math.max(1, Math.ceil(turnNumber / current(prefix).teams)));
}

/* ---- The picker on a game's team screen (js/gameIntro.js) ---- */
export function roundPickerHtml(prefix){
  return `
    <div class="gi-rounds" id="${prefix}Rounds" role="group" aria-labelledby="${prefix}RoundsLabel">
      <span class="gi-rounds-label" id="${prefix}RoundsLabel">Rounds</span>
      <div class="gi-rounds-choices">
        ${ROUND_CHOICES.map(n => `<button type="button" class="gi-round-btn${n === chosen ? ' active' : ''}" data-rounds="${n}" aria-pressed="${n === chosen}">${n}</button>`).join('')}
      </div>
      <span class="gi-rounds-note">Every team plays once a round</span>
    </div>`;
}

export function wireRoundPicker(prefix){
  const el = document.getElementById(`${prefix}Rounds`);
  if(!el) return;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.gi-round-btn');
    if(b) setChosenRounds(Number(b.dataset.rounds));
  });
}

/* ---- "Round 2/5" in the footer ----
   Built next to the game's turn banner (inside .pop-turn-box, which
   js/fullscreenLayout.js moves into the footer), so no game's markup
   had to change. One pip per round: done, this one, still to come. */
export function renderRoundBox(prefix, turnNumber){
  const banner = document.getElementById(`${prefix}TurnBanner`);
  if(!banner) return;
  let box = document.getElementById(`${prefix}RoundBox`);
  if(!box){
    box = document.createElement('div');
    box.className = 'round-box';
    box.id = `${prefix}RoundBox`;
    banner.after(box);
  }
  const total = roundsOf(prefix);
  const now = roundOf(prefix, turnNumber);
  box.classList.remove('over');
  box.innerHTML = `
    <span class="round-box-label">Round</span>
    <span class="round-box-num"><b>${now}</b>/${total}</span>
    <span class="round-pips" aria-hidden="true">${Array.from({ length: total }, (_, i) =>
      `<i class="${i + 1 < now ? 'done' : i + 1 === now ? 'now' : ''}"></i>`).join('')}</span>`;
  box.setAttribute('aria-label', `Round ${now} of ${total}`);
}

export function markRoundsOver(prefix){
  const box = document.getElementById(`${prefix}RoundBox`);
  if(!box) return;
  box.classList.add('over');
  const label = box.querySelector('.round-box-label');
  if(label) label.textContent = 'Game over';
}
