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
import { currentTrack, resolveStage, nextInTrack, IELTS_PAGES } from './track.js';
import { renderIeltsStage } from './stages/ielts.js';
import { renderWordRace } from './stages/wordrace.js';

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

// `direct`: a jump to exactly this stage (the step bar, Printables'
// "Open page"). Without it, a move of one from the current stage is the
// track's Back / Next (js/track.js), so a game's buttons work in any
// track.
export function goToStage(num, { direct = false } = {}){
  num = resolveStage(num, direct);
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
  relabelNextButtons();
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
  if(IELTS_PAGES.includes(num)) renderIeltsStage(num);
  if(num === 39) renderWordRace();
  const game = gameForStage(num);
  if(game) game.ensureLayout();
  fitStagePage(num);
}

// One step along the current track (the IELTS pages' own Back / Next).
export function goStep(step){
  const to = nextInTrack(state.currentStage, step);
  if(to) goToStage(to, { direct: true });
}

// A page's Next button names the next stage of ITS track: in an IELTS
// lesson Balloon Pop's says "Next: Fruit Ninja", not "Spin the Wheel".
// The normal lesson's wording is kept and put back. Every page's button
// is set on each move (a few dozen lookups), so none is left saying the
// other track's next step.
function relabelNextButtons(){
  const track = currentTrack();
  document.querySelectorAll('#wrap > .stage').forEach(stage => {
    const btn = stage.querySelector('.footer-actions [id$="NextBtn"], .footer-actions [id$="NextStageBtn"], .footer-actions #quizFinishBtn');
    if(!btn) return;
    if(btn.dataset.mainLabel === undefined) btn.dataset.mainLabel = btn.innerHTML;
    const i = track.stages.indexOf(Number(stage.id.slice(5)));
    if(track.id === 'main' || i < 0){ if(btn.innerHTML !== btn.dataset.mainLabel) btn.innerHTML = btn.dataset.mainLabel; return; }
    const label = i < track.stages.length - 1 ? `Next: ${track.labels[i + 1]} →` : 'Finish: IELTS topics ✓';
    if(btn.textContent !== label) btn.textContent = label;
  });
}
