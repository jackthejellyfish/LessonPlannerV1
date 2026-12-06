import { state } from './state.js';
import { renderStepper } from './stepper.js';
import { cancelMcTimer, resumeMc } from './stages/stage3-controlled.js';
import { cancelSemiTimer, loadSemiItem, startSemiTimer } from './stages/stage4-guided.js';
import { initQs } from './stages/stage9-questions.js';
import { renderDictation } from './stages/dictation.js';
import { renderSurvey } from './stages/survey.js';
import { renderReading } from './stages/reading.js';
import { renderDice, cancelDiceRoll } from './stages/dice.js';
import { renderGallery } from './stages/gallery.js';
import { renderRoleplay } from './stages/roleplay.js';
import { renderWordsearch } from './stages/wordsearch.js';
import { renderBingo } from './stages/bingo.js';
import { renderSpinnerPage } from './stages/spinner.js';
import { gameForStage, cancelAllRounds } from './games.js';
import { enterFooterLayout, exitFooterLayout } from './fullscreenLayout.js';
import { fitStagePage } from './pageFit.js';

// The team-game stages take over the full viewport while active — the
// team scoreboard and HUD relocate into that stage's footer bar (see
// css/fullscreen-game.css and js/fullscreenLayout.js). Looked up at call
// time, not cached at load: this module and js/games.js are in an import
// cycle, so GAMES isn't guaranteed to exist while this file is loading.
const isFullscreenStage = (num) => gameForStage(num) !== null;

// Stops everything the current stage might have running: the Stage 3/4
// countdowns (and Stage 3's pause before its next question), the dice
// roll and any game round. Without this a
// hidden stage keeps counting down and plays its beeps and time-up sound
// over whatever is on screen. Every way out of a stage goes through here:
// moving stage, Restart, and opening the lesson picker.
export function stopStageActivity(){
  cancelMcTimer();
  cancelSemiTimer();
  cancelDiceRoll();
  cancelAllRounds();
}

export function goToStage(num){
  stopStageActivity();

  const prevNum = state.currentStage;
  if(isFullscreenStage(prevNum) && prevNum !== num){
    exitFooterLayout(document.getElementById('stage' + prevNum));
  }

  state.completedStages.add(state.currentStage);
  state.currentStage = num;
  document.querySelectorAll('.stage').forEach(s => s.classList.add('hidden'));
  document.getElementById('stage' + num).classList.remove('hidden');
  document.body.classList.toggle('fullscreen-game', isFullscreenStage(num));
  if(isFullscreenStage(num)){
    enterFooterLayout(document.getElementById('stage' + num));
  }
  renderStepper();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if(num === 3) resumeMc();
  if(num === 4){
    if(!state.semiStarted){ state.semiStarted = true; loadSemiItem(); }
    else if(!state.semiChecked){ startSemiTimer(); }
  }
  // First visit only (per lesson): this used to run on every visit, so
  // popping to another stage and back wiped everything students had typed.
  // Built fresh on every visit (cheap, and always this lesson's content);
  // the dictation's revealed sentences live in state.
  // Stage numbers since 2026-12-05 (Free practice and Jelly Maze gone,
  // Practice questions moved up to follow the Gallery walk; Role-play,
  // Word search and Bingo added after the dice).
  if(num === 5) renderDictation();
  if(num === 6) renderSurvey();
  if(num === 7) renderReading();
  if(num === 8) renderDice();
  if(num === 9) renderRoleplay();
  if(num === 10) renderWordsearch();
  if(num === 11) renderBingo();
  if(num === 12) renderSpinnerPage();
  if(num === 13) renderGallery();
  if(num === 14 && !state.qsStarted){ state.qsStarted = true; initQs(); }
  const game = gameForStage(num);
  if(game) game.ensureLayout();
  fitStagePage(num);
}
