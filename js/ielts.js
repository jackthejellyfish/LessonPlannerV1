/* =========================================================
   IELTS SPEAKING (added 2026-12-08)
   "Let's start building out the IELTS section": from the lesson
   picker, an IELTS button opens the themes (js/ieltsMenu.js); each
   theme has a lesson per band. An IELTS lesson is its own TRACK of
   stages (js/track.js): Aims, Vocabulary, Speaking tips, Parts 1-3
   (js/stages/ielts.js), then seven of the shared games, which ask the
   lesson's own questions (applyIeltsGames below).

   A lesson id is `ielts-<theme>-<band>`, e.g. `ielts-education-4` for
   Education at band 4.0-5.0. Content lives in js/content/ielts<Theme>.js,
   keyed by band; a band with no content is "coming soon".
========================================================= */
import { EDUCATION } from './content/ieltsEducation.js';
import { POP_QUESTIONS } from './content/stage6-ballpop.js';
import { INV_QUESTIONS } from './content/stage7-stardefender.js';
import { BILLIARDS_QUESTIONS } from './content/stage10-billiards.js';
import { NEON_QUESTIONS } from './content/stage11-neonarena.js';
import { FRUIT_QUESTIONS } from './content/stage12-fruitninja.js';
import { HOOP_QUESTIONS } from './content/stage13-hoopshot.js';
import { WHACK_QUESTIONS } from './content/stage14-whack.js';
import { JUMP_QUESTIONS } from './content/stage16-ninjajump.js';
import { DICE_QUESTIONS } from './content/dice.js';
import { WORDSEARCH_WORDS } from './content/wordsearch.js';
import { applyLesson as applyReviewMix } from './content/stage17-zombies.js';

const I = (kind, x, y, s = 1, o = {}) => [kind, x, y, s, o];
const P = (x, y, s, o = {}) => ['person', x, y, s, o];

// The twelve themes, each with a small picture for its card.
export const IELTS_THEMES = [
  { id: 'education', name: 'Education', blurb: 'School, studying and learning', content: EDUCATION,
    scene: { bg: 'classroom', items: [I('desk', 200, 268, 1.3), I('book', 170, 211, 1, { color: '#3D7BFF' }), I('book', 225, 211, 1, { color: '#2EC27E' })] } },
  { id: 'technology', name: 'Technology', blurb: 'Phones, computers and the internet',
    scene: { bg: 'room', bgOpts: { wall: '#E3F1FF' }, items: [I('desk', 150, 268, 1.2), I('computer', 150, 214, 1.4), I('robot', 300, 262, 1.8)] } },
  { id: 'environment', name: 'Environment', blurb: 'Nature, pollution and the planet',
    scene: { bg: 'park', items: [I('sun', 330, 70, 1), I('tree', 120, 255, 1.3), I('tree', 250, 255, 1), I('flower', 320, 250, 1.4)] } },
  { id: 'health', name: 'Health', blurb: 'Fitness, food and staying well',
    scene: { bg: 'plain', bgOpts: { color: '#FDECEC' }, items: [I('apple', 120, 230, 2.2), I('medicine', 220, 245, 2), I('thermometer', 320, 250, 1.4, { level: 0.6, text: '37°C' })] } },
  { id: 'work', name: 'Work', blurb: 'Jobs, careers and the workplace',
    scene: { bg: 'room', bgOpts: { wall: '#EEF0F6' }, items: [I('desk', 240, 268, 1.2), I('computer', 240, 214, 1.3), P(110, 262, 1.6, { shirt: '#3B4A6B', adult: true, face: 'happy' })] } },
  { id: 'travel', name: 'Travel', blurb: 'Holidays, places and transport',
    scene: { bg: 'sky', items: [I('plane', 230, 120, 1.6), I('suitcase', 110, 268, 1.4), I('cloud', 90, 80, 0.8)] } },
  { id: 'family', name: 'Family & friends', blurb: 'Family, friends and relationships',
    scene: { bg: 'park', items: [P(120, 262, 1.6, { adult: true, shirt: '#3D7BFF' }), P(200, 262, 1.2, { shirt: '#FFC93C', face: 'happy' }), P(280, 262, 1.6, { adult: true, dress: true, shirt: '#FF6FB5', hairStyle: 'long' }), I('hearts', 200, 120, 1.2)] } },
  { id: 'hometown', name: 'Hometown', blurb: 'Where you live and your home',
    scene: { bg: 'park', items: [I('house', 160, 262, 1.6), I('tree', 300, 255, 1.1), I('sun', 340, 70, 0.9)] } },
  { id: 'hobbies', name: 'Hobbies & sport', blurb: 'Free time, sport and music',
    scene: { bg: 'plain', bgOpts: { color: '#EAF7EE' }, items: [I('guitar', 120, 260, 1.6), I('football', 230, 245, 1.5), I('paintbrush', 320, 240, 1.6)] } },
  { id: 'food', name: 'Food', blurb: 'Cooking, eating out and diets',
    scene: { bg: 'kitchen', items: [I('pizza', 140, 230, 1.5), I('bowl', 260, 240, 1.4), I('sushi', 330, 230, 1.2)] } },
  { id: 'media', name: 'Media', blurb: 'TV, news and advertising',
    scene: { bg: 'room', bgOpts: { wall: '#F3ECFF' }, items: [I('tv', 200, 220, 1.9, { screen: '#9FD8FF', text: 'NEWS' })] } },
  { id: 'culture', name: 'Culture', blurb: 'Festivals, traditions and art',
    scene: { bg: 'fair', items: [I('flag', 130, 250, 1.2, { colors: ['#E84A4A', '#fff', '#3D7BFF'] }), I('balloons', 270, 250, 1.5), I('notes', 200, 150, 1.2)] } }
];

// The bands, by their lower score. `level` and `can` are for the
// teacher choosing a band.
export const IELTS_BANDS = [
  { id: '2', range: '2.0–3.0', level: 'Starter', can: 'Single words and short phrases about very familiar things.' },
  { id: '3', range: '3.0–4.0', level: 'Elementary', can: 'Short, simple sentences, joined with and, but and because.' },
  { id: '4', range: '4.0–5.0', level: 'Pre-intermediate', can: 'Answers with a reason and an example, in the past and present.' },
  { id: '5', range: '5.0–6.0', level: 'Intermediate', can: 'Longer answers, less common words, comparing and contrasting.' },
  { id: '6', range: '6.0–7.0', level: 'Upper-intermediate', can: 'Develop ideas with a range of tenses, linking and collocations.' },
  { id: '7', range: '7.0–8.0', level: 'Advanced', can: 'Fluent, precise and flexible, with idioms and abstract ideas.' }
];

export const ieltsId = (theme, band) => `ielts-${theme}-${band}`;
export const isIeltsId = (id) => /^ielts-/.test(String(id || ''));

function parse(id){
  const m = String(id || '').match(/^ielts-([a-z]+)-(\d)$/);
  if(!m) return null;
  const theme = IELTS_THEMES.find(t => t.id === m[1]);
  const band = IELTS_BANDS.find(b => b.id === m[2]);
  return theme && band ? { theme, band } : null;
}

// The lesson's content, or null if it isn't written yet.
export function ieltsContent(id){
  const p = parse(id);
  return p && p.theme.content ? p.theme.content[p.band.id] || null : null;
}
export function ieltsParts(id){ return parse(id); }
export const hasIeltsLesson = (theme, band) => !!ieltsContent(ieltsId(theme, band));

// The lesson as js/lessons.js describes every lesson: titles for the
// page, the print footers and the game follow-ups.
export function ieltsMeta(id){
  const p = parse(id);
  const c = ieltsContent(id);
  if(!p || !c) return null;
  const name = `IELTS Speaking: ${p.theme.name} (Band ${p.band.range})`;
  return {
    id,
    title: name,
    tagline: c.title,
    objective: c.aims.objective,
    pageTitle: `${name} — Teacher Jack’s Lesson Planner`,
    printFooter: `${name} — Teacher Jack’s Lesson Planner`,
    printRulesTitle: name, printRulesSubtitle: c.title, printWorksheetTitle: name,
    mcQuestionTemplate: (word) => `Which word means "${word}"?`,
    followUps: c.followUps,
    ielts: { theme: p.theme, band: p.band }
  };
}

// The shared games ask the lesson's own questions. Every bank the
// question deck borrows from (js/questionDeck.js) is filled, the ones
// with no IELTS questions left empty, so no other lesson's questions
// can turn up; then the review mix (Zombie Dash, Jelly Dance, the Quiz
// Show) is rebuilt from them. Picking any other lesson puts the banks
// back (main.js runs every content file's applyLesson first).
const fill = (arr, items) => { arr.length = 0; arr.push(...items); };
export function applyIeltsGames(id){
  const c = ieltsContent(id);
  if(!c) return;
  const g = c.games;
  fill(POP_QUESTIONS, g.pop.map(x => ({ ...x })));
  fill(FRUIT_QUESTIONS, g.fruit.map(x => ({ ...x })));
  fill(WHACK_QUESTIONS, g.whack.map(x => ({ ...x })));
  [INV_QUESTIONS, BILLIARDS_QUESTIONS, NEON_QUESTIONS, HOOP_QUESTIONS, JUMP_QUESTIONS].forEach(b => fill(b, []));
  fill(DICE_QUESTIONS, g.dice.map(x => ({ ...x })));
  fill(WORDSEARCH_WORDS, g.words.slice());
  applyReviewMix(id);
}
