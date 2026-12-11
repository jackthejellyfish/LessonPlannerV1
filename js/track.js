/* =========================================================
   TRACKS: which stages a lesson has, and in what order
   (2026-12-08, the IELTS section)

   Every stage is one <section id="stageN"> in index.html, and every
   Back / Next button calls goToStage(N ± 1). A normal lesson walks 36
   steps in four groups (2026-12-10): the lesson pages 1-14, the word
   games, the single-player games, then the team games, ending on Quiz
   Show (32). An IELTS lesson walks its own 23: its eleven pages (33-38,
   Practice, 41, after Vocabulary, and the class activities 44-47 after
   Part 3) and Dice, then twelve of the games in the same groups. Neither is in stage-number order. So:
   - the step bar shows the track's stages, numbered 1, 2, 3... in
     track order (js/stepper.js);
   - goToStage(N) from a Back / Next button (N is one away from the
     current stage) goes to the track's previous / next stage instead
     (resolveStage below), so no game needs to know which track it's
     in; a step bar click is a direct jump (`{ direct: true }`);
   - each game's Next button is relabelled with the track's next stage
     (js/navigation.js).
========================================================= */
import { state } from './state.js';

// Short on purpose: 32 labels share the bar (js/stepper.js).
export const STAGE_LABELS = ["Aim", "Learn", "Controlled", "Guided", "Dictation", "Survey", "Reading", "Dice", "Role-play", "Word search", "Bingo", "Picture Spinner", "Gallery", "Questions", "Balloon Pop", "Spin Wheel", "Fruit Ninja", "Whack!", "Ninja Jump", "Zombie Dash", "Jelly Dance", "Rocket Road", "Jelly Sledge", "Frog Feast", "Cake Tower", "Seal Sumo", "Sea Ladders", "Busy Bees", "Word Shake", "Sushi Spell", "Deep Sea Spell", "Quiz Show"];

// Stages added after Quiz Show's number (2026-12-08): they sit before
// it in both tracks, so nothing after them needed renumbering.
export const WORD_RACE = 39, WORD_SNAKE = 40, REEF_RESCUE = 42, DRAW_IT = 43;
const LABEL_OF = { ...Object.fromEntries(STAGE_LABELS.map((l, i) => [i + 1, l])), [WORD_RACE]: 'Word Race', [WORD_SNAKE]: 'Word Snake', [REEF_RESCUE]: 'Reef Rescue', [DRAW_IT]: 'Draw It!' };

// A track is a list of GROUPS (2026-12-10, "so many games now that the
// main bar is a bit crowded: sub menus for the lesson materials, the
// single-player games, the team games and the word games"). The step bar
// shows the group you're in as numbered circles and every other group
// as a menu (js/stepper.js); a group's stages sit together in the track,
// so Next walks through a group before the next one. Quiz Show holds
// the Finish button, so it's always last.
//   Single-player: one student at the board plays the turn.
//   Team games: several play at once (Balloon Pop's players, Whack!'s
//   players, Jelly Dance's 1-4 players: moved here 2026-12-10), or the
//   whole team (the wheel, the board game, Draw It!, the quiz).
export const GROUP_LABELS = { lesson: 'Lesson', word: 'Word games', solo: 'Single-player', team: 'Team games' };
function makeTrack(id, groups, labelOf = (n) => LABEL_OF[n]){
  const stages = groups.flatMap(g => g.stages);
  const groupIds = groups.flatMap(g => g.stages.map(() => g.id));
  return {
    id, stages, groups,
    labels: stages.map(labelOf),
    groupOf: (i) => groupIds[i]
  };
}

const MAIN = makeTrack('main', [
  { id: 'lesson', stages: STAGE_LABELS.slice(0, 14).map((_, i) => i + 1) },
  { id: 'word', stages: [29, 30, 31, WORD_RACE, WORD_SNAKE] },
  { id: 'solo', stages: [17, 19, 20, 22, 23, REEF_RESCUE] },
  { id: 'team', stages: [15, 16, 18, 21, 24, 25, 26, 27, 28, DRAW_IT, 32] }
]);

// The IELTS pages are stages 33-38, and Practice questions (41, added
// later, after Vocabulary): js/stages/ielts.js. Dice is a class activity,
// so it ends the lesson group.
export const IELTS_PRACTICE = 41;
// Four class activities after Part 3 (2026-12-11: "IELTS needs role play
// cards. Come up with three new sections for the IELTS section"):
// Don't Say It! (paraphrase), Opinion Line (Part 3 opinions), Be the
// Examiner (the band descriptors) and the Mock test (examiner and
// candidate role-play cards): js/stages/ieltsExtra.js.
export const IELTS_SAY = 44, IELTS_OPINION = 45, IELTS_EXAMINER = 46, IELTS_MOCK = 47;
export const IELTS_EXTRA = [IELTS_SAY, IELTS_OPINION, IELTS_EXAMINER, IELTS_MOCK];
export const IELTS_PAGES = [33, 34, IELTS_PRACTICE, 35, 36, 37, 38, ...IELTS_EXTRA];
const IELTS_PAGE_LABELS = { 33: 'Aims', 34: 'Vocabulary', [IELTS_PRACTICE]: 'Practice', 35: 'Speaking tips', 36: 'Part 1', 37: 'Part 2', 38: 'Part 3',
  [IELTS_SAY]: 'Don’t Say It!', [IELTS_OPINION]: 'Opinion Line', [IELTS_EXAMINER]: 'Be the Examiner', [IELTS_MOCK]: 'Mock test' };
// Whack! joined the team games on 2026-12-11 ("add jelly whacks to IELTS");
// it asks the band's collocation questions (games.whack).
const IELTS = makeTrack('ielts', [
  { id: 'lesson', stages: [...IELTS_PAGES, 8] },
  { id: 'word', stages: [29, WORD_RACE, WORD_SNAKE] },
  { id: 'solo', stages: [17, 20, REEF_RESCUE] },
  { id: 'team', stages: [15, 18, 21, DRAW_IT, 32] }
], (n) => IELTS_PAGE_LABELS[n] || LABEL_OF[n]);

export function currentTrack(){
  return /^ielts-/.test(String(state.currentLesson || '')) ? IELTS : MAIN;
}
export const isIeltsTrack = () => currentTrack() === IELTS;

// Where goToStage(num) really goes. A move of one from a stage in the
// track is that track's Back / Next; a stage not in the track goes to
// the track's first stage (a restart's goToStage(1)).
export function resolveStage(num, direct = false){
  const { stages } = currentTrack();
  const from = state.currentStage;
  const at = stages.indexOf(from);
  if(!direct && at >= 0 && Math.abs(num - from) === 1){
    const to = at + Math.sign(num - from);
    return to >= 0 && to < stages.length ? stages[to] : from;
  }
  return stages.includes(num) ? num : stages[0];
}

// The label and position (1-based) of a stage in the current track.
export function stageLabel(num){
  const t = currentTrack();
  const i = t.stages.indexOf(num);
  return i < 0 ? '' : t.labels[i];
}
export function nextInTrack(num, step = 1){
  const t = currentTrack();
  const i = t.stages.indexOf(num);
  const j = i + step;
  return i < 0 || j < 0 || j >= t.stages.length ? null : t.stages[j];
}
