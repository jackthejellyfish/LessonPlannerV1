import { escapeHtml } from './utils.js';
import { sfxFanfare, beep } from './audio.js';
import { confirmDialog } from './confirmDialog.js';
import { renderResultStandings, teamColorVars, renderTeamScoreboard, scoreboardOf, fillTeamColors, runTeamFiller, refreshScoreboardsOf } from './teamColorPicker.js';
import { teamSize, boostsFor, fairPoints } from './fairTeams.js';
import { showGameIntroMenu } from './gameIntro.js';
import { burstFromElement } from './particles.js';
import { setTimerFill } from './hud.js';
import { roundOf, roundsOf, renderRoundBox, markRoundsOver } from './gameRounds.js';
import { stopGameMusic, prepareGameMusic } from './music.js';
import { showVictory } from './victory.js';

/* =========================================================
   SHARED TEAM-GAME ORCHESTRATION
   Every team-based game (Ball Pop, Star Defender, Spin Wheel, Billiards,
   Neon Arena, Fruit Ninja) re-implemented the same
   result-modal/end-game/team-management chrome almost byte-for-byte —
   confirmed by reading them all side by side before extracting this. What's
   NOT here on purpose: each game's own turn-banner text (only Ball Pop's
   differs — "All 10 questions done" vs. everyone else's "All done"), and
   every bit of actual gameplay/scoring logic (Spin Wheel's correctness-
   gated scoring, Billiards' randomized rack, Neon Arena's lives-never-
   end-the-round-early behavior, etc.) — those stay exactly where they are,
   in each stage's own file. This module only owns the mechanical parts
   that were genuinely identical everywhere.

   IDs are built from each game's own `prefix` (e.g. 'billiards' →
   #billiardsBeginTurnBtn) — the same "pass the id, don't guess it"
   convention already used by teamColorPicker.js's renderTeamSetupRows()
   and canvasGame.js's createCanvasResizer(), just applied one layer up.
========================================================= */

// Shared by every game's showXResult(): the question-result modal's
// Promise/overlay/listener plumbing, the team-standings strip, and the
// Continue button. Deliberately minimal per explicit feedback that the
// old per-game "Turn result" tag + big "+N"/breakdown text felt cluttered —
// the standings pills ARE the result now, nothing else competes with them.
// Every game's showXResult() used to build its own bodyHtml for that now-
// removed text; none of them pass anything extra here any more.
//
// `teams`/`currentTeamIndex` are optional so this still works for any
// caller that doesn't have a team roster (none currently do, but no
// reason to force it) — when given, the modal is tinted to the acting
// team's own color (`--tc`) and a confetti burst fires from that team's
// own standings pill in the same color.
/* ---- Setup -> play, and the turn banner ----
   The same three pieces every team game had written out for itself.
   Each game still assigns its own state explicitly (state.popTeams =
   readTeamsFromSetup('pop', ...)), so every field stays grep-able;
   only the DOM work is shared. */

// The team rows on a game's setup screen, as fresh team objects.
// A team that picked no colour gets one now (js/teamColorPicker.js).
export function readTeamsFromSetup(prefix, rowColors){
  runTeamFiller(prefix);
  const inputs = Array.from(document.querySelectorAll(`#${prefix}TeamInputs input`));
  const colors = fillTeamColors(inputs.map((_, i) => rowColors[i] || null));
  // Players in each team, and so each team's fair-score boost
  // (js/fairTeams.js). Sea Ladders has no Players count: its points are
  // the square a team is on.
  const sized = !!document.querySelector(`#${prefix}TeamInputs .team-size`) && prefix !== 'sea';
  const sizes = inputs.map((_, i) => sized ? teamSize(i) : 1);
  const boosts = boostsFor(sizes);
  return inputs.map((input, i) => ({
    name: input.value.trim() || 'Team',
    color: colors[i],
    total: 0,
    size: sizes[i],
    boost: boosts[i]
  }));
}

// Swaps a game from its setup screen to its play screen.
export function showGameScreen(prefix){
  document.getElementById(`${prefix}Setup`).classList.add('hidden');
  document.getElementById(`${prefix}Game`).classList.remove('hidden');
  document.getElementById(`${prefix}GameOverBanner`).classList.add('hidden');
  const endBtn = document.getElementById(`${prefix}EndGameBtn`);
  if(endBtn) endBtn.classList.remove('hidden');
  // Render the game's music loop now, while the class gets ready, so it
  // starts with the first turn's play (js/music.js).
  prepareGameMusic(prefix);
}

// "<Team>'s turn — round 2 of 5", and the footer's round box with it.
// `turnNumber` counts from 1; the game's rounds and team count come
// from js/gameRounds.js (beginRounds, when the game started).
export function renderTurnBanner(prefix, team, turnNumber){
  document.getElementById(`${prefix}TurnBanner`).innerHTML =
    `<strong>${escapeHtml(team.name)}</strong>'s turn — round ${roundOf(prefix, turnNumber)} of ${roundsOf(prefix)}`;
  renderRoundBox(prefix, turnNumber);
}

// Each team's total the last time the scoreboard showed, so the card of
// the team that just played can say what it scored this turn without
// every game having to pass its own turn score in. A total that went DOWN
// since then means the scores were reset, so it counts from zero.
const lastShownTotal = new WeakMap();

// `fair: false` for a game that has already scaled its points itself
// (Draw It!), so the team-size bonus isn't given twice.
export function showTurnResultModal(nextBtnId, { teams, currentTeamIndex, fair = true } = {}){
  // The turn is over: its music stops (js/music.js).
  stopGameMusic();
  return new Promise(resolve => {
    const modalBody = document.getElementById('popResultBody');
    const currentTeam = teams ? teams[currentTeamIndex] : null;
    let turnPoints = null, bonus = 0;
    if(currentTeam){
      const before = lastShownTotal.get(currentTeam);
      turnPoints = before == null || before > currentTeam.total ? currentTeam.total : currentTeam.total - before;
      // Teams of different sizes: a smaller team's points this turn are
      // scaled up now (js/fairTeams.js), and the footer catches up.
      if(fair) bonus = fairPoints(currentTeam, turnPoints) - turnPoints;
      if(bonus > 0){
        currentTeam.total += bonus;
        turnPoints += bonus;
        refreshScoreboardsOf(teams);
      }
    }
    if(teams) teams.forEach(t => lastShownTotal.set(t, t.total));
    modalBody.style.cssText = currentTeam ? teamColorVars(currentTeam.color) : '';
    modalBody.innerHTML = `
      ${teams ? `<p class="result-title">Scores</p>${renderResultStandings(teams, currentTeamIndex, turnPoints, bonus)}` : ''}
      <div class="modal-actions">
        <button class="btn btn-primary" id="${nextBtnId}" type="button">Continue</button>
      </div>
    `;
    document.getElementById('popResultOverlay').classList.remove('hidden');

    const activePill = modalBody.querySelector('.result-pill.active');
    if(activePill && currentTeam) burstFromElement(activePill, modalBody, currentTeam.color);

    document.getElementById(nextBtnId).addEventListener('click', () => {
      document.getElementById('popResultOverlay').classList.add('hidden');
      resolve();
    });
  });
}

/* ---- Penalty points (2026-12-06: "option to minus points for a team
   (bad behaviour) so the teacher can penalise") ----
   Every team pill in a game's footer has a small "−" button
   (renderTeamScoreboard). It opens a little picker above the pill:
   take 1, 2, 3 or 5 points. The total can go below zero. A penalty in
   the middle of a turn doesn't change what the result screen says the
   team scored THIS turn (lastShownTotal moves down with it). */
export const PENALTY_CHOICES = [1, 2, 3, 5];
let penaltyPop = null;

function closePenaltyPop(){
  if(!penaltyPop) return;
  penaltyPop.remove();
  penaltyPop = null;
  document.removeEventListener('pointerdown', onPenaltyOutside, true);
  document.removeEventListener('keydown', onPenaltyKey, true);
}
function onPenaltyOutside(e){
  if(penaltyPop && !penaltyPop.contains(e.target) && !e.target.closest('.team-penalty-btn')) closePenaltyPop();
}
function onPenaltyKey(e){ if(e.key === 'Escape') closePenaltyPop(); }

export function applyPenalty(boardId, teamIndex, points){
  const board = scoreboardOf(boardId);
  const team = board && board.teams[teamIndex];
  if(!team) return;
  team.total -= points;
  if(lastShownTotal.has(team)) lastShownTotal.set(team, lastShownTotal.get(team) - points);
  renderTeamScoreboard(boardId, board.teams, board.currentIndex);
  // A low "uh-oh" and a red "−N" rising off the team's pill.
  beep(220, 0.16, 'square', 0.07);
  beep(165, 0.22, 'square', 0.07, 0.12);
  const pill = document.querySelector(`#${boardId} > li:nth-child(${teamIndex + 1})`);
  if(pill){
    pill.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' },
      { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 380, easing: 'ease-out' });
    const r = pill.getBoundingClientRect();
    const tag = document.createElement('span');
    tag.className = 'penalty-float';
    tag.textContent = `−${points}`;
    tag.style.left = `${r.left + r.width / 2}px`;
    tag.style.top = `${r.top}px`;
    document.body.appendChild(tag);
    tag.animate([{ transform: 'translate(-50%, 0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%, -26px) scale(1.25)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%, -70px) scale(1)', opacity: 0 }], { duration: 1300, easing: 'ease-out' }).onfinish = () => tag.remove();
  }
}

function openPenaltyPop(btn){
  closePenaltyPop();
  const boardId = btn.dataset.board, teamIndex = Number(btn.dataset.team);
  const board = scoreboardOf(boardId);
  const team = board && board.teams[teamIndex];
  if(!team) return;
  penaltyPop = document.createElement('div');
  penaltyPop.className = 'penalty-pop';
  penaltyPop.setAttribute('role', 'dialog');
  penaltyPop.setAttribute('aria-label', `Take points from ${team.name}`);
  penaltyPop.style.cssText = teamColorVars(team.color);
  penaltyPop.innerHTML = `
    <p class="penalty-pop-title">Take points from <b>${escapeHtml(team.name)}</b></p>
    <div class="penalty-pop-choices">
      ${PENALTY_CHOICES.map(n => `<button type="button" class="penalty-choice" data-points="${n}">&minus;${n}</button>`).join('')}
    </div>
    <button type="button" class="penalty-cancel">Cancel</button>`;
  document.body.appendChild(penaltyPop);
  const r = btn.getBoundingClientRect();
  const w = penaltyPop.offsetWidth, h = penaltyPop.offsetHeight;
  penaltyPop.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
  // Above the footer when there's room, else below the button.
  penaltyPop.style.top = `${r.top - h - 10 >= 8 ? r.top - h - 10 : r.bottom + 10}px`;
  penaltyPop.addEventListener('click', (e) => {
    const choice = e.target.closest('.penalty-choice');
    if(choice){ const n = Number(choice.dataset.points); closePenaltyPop(); applyPenalty(boardId, teamIndex, n); return; }
    if(e.target.closest('.penalty-cancel')) closePenaltyPop();
  });
  setTimeout(() => {
    document.addEventListener('pointerdown', onPenaltyOutside, true);
    document.addEventListener('keydown', onPenaltyKey, true);
  }, 0);
  penaltyPop.querySelector('.penalty-choice').focus({ preventScroll: true });
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.team-penalty-btn');
  if(!btn) return;
  e.stopPropagation();
  if(penaltyPop && penaltyPop.dataset.for === `${btn.dataset.board}:${btn.dataset.team}`){ closePenaltyPop(); return; }
  openPenaltyPop(btn);
  if(penaltyPop) penaltyPop.dataset.for = `${btn.dataset.board}:${btn.dataset.team}`;
});

export function computeWinnerText(teams){
  const maxScore = Math.max(...teams.map(t => t.total));
  const winners = teams.filter(t => t.total === maxScore);
  return winners.length > 1
    ? `It's a tie: ${winners.map(w => w.name).join(' & ')}!`
    : `${winners[0].name} wins!`;
}

// The shared tail of every game's endXGame(): finishing sfx, the winner
// revealed in the big game-over banner, hiding the begin-turn button,
// revealing Play Again. `hasTimerHud` and `setPlayAreaIdle` are the two
// genuine structural variations found across the 8 games — timed-round
// games (Ball Pop/Star Defender/Neon Arena) reset a live timer HUD here;
// some (but not all) canvas games still need `.idle` added to their play
// area here (the rest already set it earlier in their own turn-resolution
// flow, so doing it again here would just be redundant, not wrong — this
// flag mirrors exactly what each game's original endXGame did, not what
// looked "more correct"). Callers set their own turn-banner text with the
// returned winnerText BEFORE calling this, and do so before this call —
// order matches every original endXGame.
export function finishTeamGame({ prefix, teams, hasTimerHud = false, setPlayAreaIdle = false }){
  // The end of a whole game, not just one right answer — it gets the
  // fanfare rather than reusing sfxCorrect's single-question ding.
  stopGameMusic();
  sfxFanfare();
  const winnerText = computeWinnerText(teams);

  document.getElementById(`${prefix}BeginTurnBtn`).classList.add('hidden');
  const endBtn = document.getElementById(`${prefix}EndGameBtn`);
  if(endBtn) endBtn.classList.add('hidden');
  markRoundsOver(prefix);
  if(hasTimerHud){
    document.getElementById(`${prefix}TimeDisplay`).textContent = '--';
    setTimerFill(document.getElementById(`${prefix}TimerFill`), 0);
  }
  // The victory screen: trophy, podium, confetti (js/victory.js).
  showVictory(prefix, teams, winnerText);
  document.getElementById(`${prefix}GameOverBanner`).classList.remove('hidden');
  if(setPlayAreaIdle){
    document.getElementById(`${prefix}PlayArea`).classList.add('idle');
  }
  document.getElementById(`${prefix}PlayAgainBtn`).classList.remove('hidden');

  return winnerText;
}

// The reset-scores/change-teams/end-game/play-again handlers, identical
// in every game except one genuine per-game extra (Ball Pop stops its own particle
// loop before hiding the game) — covered by the optional beforePlayAgain/
// afterPlayAgain hooks rather than forcing false uniformity onto the
// games that don't need either.
//
// End game (2026-12-04): stops the game now, whatever round it's on.
// The turn being played is dropped (as when the teacher leaves the
// stage), then the game ends as if the last round had finished: the
// team ahead wins. Built here, beside Reset scores / Change teams, so
// every game gets it from its one existing call.
export function wireTeamManagementButtons({ prefix, getTeams, renderScoreboard, cancelRound, endGame, beforePlayAgain, afterPlayAgain }){
  if(endGame){
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pop-sidebar-reset pop-end-game';
    btn.id = `${prefix}EndGameBtn`;
    btn.textContent = 'End game';
    document.getElementById(`${prefix}ChangeTeamsBtn`).after(btn);
    btn.addEventListener('click', async () => {
      if(!await confirmDialog('End the game now? The team with the most points wins.', { confirmLabel: 'End game', danger: true })) return;
      cancelRound();
      endGame();
    });
  }

  // Restart game (2026-12-10, "the menu needs simplifying: a button that
  // is just restart game, so teams and rounds can be selected"): it took
  // the place of Reset scores and Change teams. It ends the game and
  // opens the team screen straight away (the teams as they were, the
  // rounds picker); Start game begins again from 0.
  document.getElementById(`${prefix}ChangeTeamsBtn`).addEventListener('click', async () => {
    if(!await confirmDialog('Restart the game? You can change the teams and rounds, and every score starts again at 0.', { confirmLabel: 'Restart game', danger: true })) return;
    cancelRound();
    getTeams().forEach(t => lastShownTotal.delete(t));
    document.getElementById(`${prefix}PlayAgainBtn`).click();
    document.getElementById(`${prefix}NewGameBtn`)?.click();
  });

  document.getElementById(`${prefix}PlayAgainBtn`).addEventListener('click', () => {
    stopGameMusic();
    if(beforePlayAgain) beforePlayAgain();
    document.getElementById(`${prefix}Game`).classList.add('hidden');
    document.getElementById(`${prefix}PlayAgainBtn`).classList.add('hidden');
    document.getElementById(`${prefix}BeginTurnBtn`).classList.remove('hidden');
    document.getElementById(`${prefix}BeginTurnBtn`).disabled = false;
    document.getElementById(`${prefix}Setup`).classList.remove('hidden');
    showGameIntroMenu(prefix);
    if(afterPlayAgain) afterPlayAgain();
  });
}
