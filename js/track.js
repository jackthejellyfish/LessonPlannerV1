/* =========================================================
   TRACKS: which stages a lesson has, and in what order
   (2026-12-08, the IELTS section)

   Every stage is one <section id="stageN"> in index.html, and every
   Back / Next button calls goToStage(N ± 1). A normal lesson walks
   stages 1-31, then Word Race (39), Word Snake (40), Reef Rescue (42)
   and Draw It! (43), then Quiz Show (32): 36 steps. An IELTS lesson
   walks its own list: its seven pages (33-38, and Practice, 41, after
   Vocabulary), then eleven of the games, in an order that isn't their
   stage numbers (Jelly Dance, 21, comes before Zombie Dash, 20). So:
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
const labelsOf = (stages) => stages.map(n => LABEL_OF[n]);

// A track: its stages in order, their labels, and which part of the
// lesson each is in (teach / class / games: the step bar tints them).
const MAIN_STAGES = [...STAGE_LABELS.slice(0, 31).map((_, i) => i + 1), WORD_RACE, WORD_SNAKE, REEF_RESCUE, DRAW_IT, 32];
const MAIN = {
  id: 'main',
  stages: MAIN_STAGES,
  labels: labelsOf(MAIN_STAGES),
  groupOf: (i) => (i >= 14 ? 'games' : i >= 4 ? 'class' : 'teach')
};

// The IELTS pages are stages 33-38, and Practice questions (41, added
// later, after Vocabulary): js/stages/ielts.js.
export const IELTS_PRACTICE = 41;
export const IELTS_PAGES = [33, 34, IELTS_PRACTICE, 35, 36, 37, 38];
const IELTS = {
  id: 'ielts',
  stages: [...IELTS_PAGES, 8, 15, 17, 21, 20, 29, WORD_RACE, WORD_SNAKE, REEF_RESCUE, DRAW_IT, 32],
  labels: ['Aims', 'Vocabulary', 'Practice', 'Speaking tips', 'Part 1', 'Part 2', 'Part 3', ...labelsOf([8, 15, 17, 21, 20, 29, WORD_RACE, WORD_SNAKE, REEF_RESCUE, DRAW_IT, 32])],
  groupOf: (i) => (i >= 7 ? 'games' : i >= 4 ? 'class' : 'teach')
};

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
