/* =========================================================
   THE GAME REGISTRY
   The team-game stages, in stage order — the one list that both
   navigation.js (fullscreen layout, cancel rounds on every move,
   re-measure on arrival) and main.js (full reset, re-measure when the
   bars change height) walk. Adding or removing a game is one line here.

   This used to be two hand-kept copies, one in each of those files,
   on the belief that sharing it would close an import cycle
   (main -> navigation -> stages -> navigation). The cycle already
   exists — navigation imports the stage modules, which import
   goToStage back — and it is harmless, because nothing calls
   goToStage while modules are still loading. It is safe for this
   list too: every function referenced below is an `export function`
   declaration, which ES modules make available before the module
   body runs. Keep it that way (no `export const fn = () => …` for
   anything listed here), or this array can capture `undefined`.

   `prefix` is the id prefix every game shares across its own markup
   (`popSetup`/`popGame`/`popBeginTurnBtn`/...), the convention
   teamColorPicker.js and teamGameFlow.js also rely on.
========================================================= */
import { cancelPopRound, renderPopTeamInputs, resizePopCanvas } from './stages/stage6-ballpop.js';
import { cancelInvRound, renderInvTeamInputs, ensureInvLayout } from './stages/stage7-stardefender.js';
import { cancelWheelRound, renderWheelTeamInputs, ensureWheelLayout } from './stages/stage8-spinwheel.js';
import { cancelBilliardsRound, renderBilliardsTeamInputs, ensureBilliardsLayout } from './stages/stage10-billiards.js';
import { cancelNeonRound, renderNeonTeamInputs, ensureNeonLayout } from './stages/stage11-neonarena.js';
import { cancelFruitRound, renderFruitTeamInputs, ensureFruitLayout } from './stages/stage12-fruitninja.js';
import { cancelHoopRound, renderHoopTeamInputs, ensureHoopLayout } from './stages/stage13-hoopshot.js';
import { cancelWhackRound, renderWhackTeamInputs, ensureWhackLayout } from './stages/stage14-whack.js';
import { cancelJumpRound, renderJumpTeamInputs, ensureJumpLayout } from './stages/stage16-ninjajump.js';
import { cancelZombieRound, renderZombieTeamInputs, ensureZombieLayout } from './stages/stage17-zombies.js';
import { cancelDanceRound, renderDanceTeamInputs, ensureDanceLayout } from './stages/jellydance.js';
import { cancelRoadRound, renderRoadTeamInputs, ensureRoadLayout } from './stages/road.js';
import { cancelSledRound, renderSledTeamInputs, ensureSledLayout } from './stages/sledge.js';
import { cancelFrogRound, renderFrogTeamInputs, ensureFrogLayout } from './stages/frogfeast.js';
import { cancelCakeRound, renderCakeTeamInputs, ensureCakeLayout } from './stages/caketower.js';
import { cancelSealRound, renderSealTeamInputs, ensureSealLayout } from './stages/sealsumo.js';
import { cancelSeaRound, renderSeaTeamInputs, ensureSeaLayout } from './stages/sealadders.js';
import { cancelBeeRound, renderBeeTeamInputs, ensureBeeLayout } from './stages/bees.js';
import { cancelShakeRound, renderShakeTeamInputs, ensureShakeLayout } from './stages/wordshake.js';
import { cancelSushiRound, renderSushiTeamInputs, ensureSushiLayout } from './stages/sushi.js';
import { cancelDeepRound, renderDeepTeamInputs, ensureDeepLayout } from './stages/deepsea.js';
import { cancelQuizRound, renderQuizTeamInputs, ensureQuizLayout } from './stages/quizshow.js';
import { stopGameMusic } from './music.js';

export const GAMES = [
  { stage: 15,  prefix: 'pop',       ensureLayout: resizePopCanvas,       cancelRound: cancelPopRound,       renderTeamInputs: renderPopTeamInputs },
  { stage: 16,  prefix: 'inv',       ensureLayout: ensureInvLayout,       cancelRound: cancelInvRound,       renderTeamInputs: renderInvTeamInputs },
  { stage: 17, prefix: 'wheel',     ensureLayout: ensureWheelLayout,     cancelRound: cancelWheelRound,     renderTeamInputs: renderWheelTeamInputs },
  { stage: 18, prefix: 'billiards', ensureLayout: ensureBilliardsLayout, cancelRound: cancelBilliardsRound, renderTeamInputs: renderBilliardsTeamInputs },
  { stage: 19, prefix: 'neon',      ensureLayout: ensureNeonLayout,      cancelRound: cancelNeonRound,      renderTeamInputs: renderNeonTeamInputs },
  { stage: 20, prefix: 'fruit',     ensureLayout: ensureFruitLayout,     cancelRound: cancelFruitRound,     renderTeamInputs: renderFruitTeamInputs },
  { stage: 21, prefix: 'hoop',      ensureLayout: ensureHoopLayout,      cancelRound: cancelHoopRound,      renderTeamInputs: renderHoopTeamInputs },
  { stage: 22, prefix: 'whack',     ensureLayout: ensureWhackLayout,     cancelRound: cancelWhackRound,     renderTeamInputs: renderWhackTeamInputs },
  { stage: 23, prefix: 'jump',      ensureLayout: ensureJumpLayout,      cancelRound: cancelJumpRound,      renderTeamInputs: renderJumpTeamInputs },
  { stage: 24, prefix: 'zombie',    ensureLayout: ensureZombieLayout,    cancelRound: cancelZombieRound,    renderTeamInputs: renderZombieTeamInputs },
  { stage: 25, prefix: 'dance',     ensureLayout: ensureDanceLayout,     cancelRound: cancelDanceRound,     renderTeamInputs: renderDanceTeamInputs },
  { stage: 26, prefix: 'road',      ensureLayout: ensureRoadLayout,      cancelRound: cancelRoadRound,      renderTeamInputs: renderRoadTeamInputs },
  { stage: 27, prefix: 'sled',      ensureLayout: ensureSledLayout,      cancelRound: cancelSledRound,      renderTeamInputs: renderSledTeamInputs },
  { stage: 28, prefix: 'frog',      ensureLayout: ensureFrogLayout,      cancelRound: cancelFrogRound,      renderTeamInputs: renderFrogTeamInputs },
  { stage: 29, prefix: 'cake',      ensureLayout: ensureCakeLayout,      cancelRound: cancelCakeRound,      renderTeamInputs: renderCakeTeamInputs },
  { stage: 30, prefix: 'seal',      ensureLayout: ensureSealLayout,      cancelRound: cancelSealRound,      renderTeamInputs: renderSealTeamInputs },
  { stage: 31, prefix: 'sea',       ensureLayout: ensureSeaLayout,       cancelRound: cancelSeaRound,       renderTeamInputs: renderSeaTeamInputs },
  { stage: 32, prefix: 'bee',       ensureLayout: ensureBeeLayout,       cancelRound: cancelBeeRound,       renderTeamInputs: renderBeeTeamInputs },
  { stage: 33, prefix: 'shake',     ensureLayout: ensureShakeLayout,     cancelRound: cancelShakeRound,     renderTeamInputs: renderShakeTeamInputs },
  { stage: 34, prefix: 'sushi',     ensureLayout: ensureSushiLayout,     cancelRound: cancelSushiRound,     renderTeamInputs: renderSushiTeamInputs },
  { stage: 35, prefix: 'deep',      ensureLayout: ensureDeepLayout,      cancelRound: cancelDeepRound,      renderTeamInputs: renderDeepTeamInputs },
  { stage: 36, prefix: 'quiz',      ensureLayout: ensureQuizLayout,      cancelRound: cancelQuizRound,      renderTeamInputs: renderQuizTeamInputs }
];

export function gameForStage(num){
  return GAMES.find(g => g.stage === num) || null;
}

export function cancelAllRounds(){
  stopGameMusic();
  GAMES.forEach(g => g.cancelRound());
}
