/* =========================================================
   QUESTION PICTURES (2026-12-07)
   "For the questions it would be great for some of them to use the
   picture styling you have in the aim / gallery walk sections (more
   visual to help learners): apply this to all of the lessons."

   No new content per lesson: a question gets a picture when its prompt
   names something the Gallery walk can already draw (a horse, a cake,
   an umbrella...) or a feeling (tired, scared, sick...), which becomes
   a person with that face. One or two things, big, on a soft plain
   colour, in the Gallery walk's own style (js/galleryArt.js).

   Only the PROMPT is read, never the answer, so a picture never shows
   something the question doesn't already say. pictureFor() returns an
   SVG string, or '' for a question with nothing to draw.
========================================================= */
import { galleryPicture, drawPart } from './galleryArt.js';

// Each part's box at scale 1, standing at (0, 0) (measured once from
// galleryArt.js: x, y, width, height). Used to make every thing fill
// its half (or all) of the picture, whatever size it was drawn at.
const BOX = {
  person: [-23, -96, 46, 96], giraffe: [-50, -212, 127, 210], dog: [-37, -57, 83, 55], cat: [-20, -64, 57, 62],
  elephant: [-59, -102, 140, 100], mouse: [-26, -16, 42, 16], dolphin: [-54, -70, 118, 76], fish: [-26, -20, 42, 20],
  bird: [-12, -25, 35, 24], horse: [-49, -93, 111, 91], car: [-52, -54, 106, 53], bike: [-39, -52, 80, 51],
  plane: [-60, -56, 124, 62], train: [-44, -44, 88, 44], coaster: [-150, -168, 300, 168], carousel: [-80, -169, 160, 167],
  ghosttrain: [-80, -125, 160, 125], sun: [-44, -72, 88, 84], cloud: [-58, -57, 117, 57], rain: [-58, -57, 117, 105],
  snowcloud: [-58, -57, 117, 104], wind: [-56, -42, 106, 60], tree: [-62, -150, 124, 150], leaf: [-6, -24, 12, 24],
  snowman: [-44, -104, 88, 104], umbrella: [-44, -98, 88, 98], mountain: [-90, -120, 180, 120], flower: [-12, -49, 25, 49],
  moon: [-18, -60, 34, 62], apple: [-20, -40, 40, 36], banana: [-30, -26, 62, 24], orange: [-17, -39, 34, 38],
  grapes: [-21, -56, 42, 55], lemon: [-25, -29, 50, 28], egg: [-14, -36, 28, 34], milk: [-14, -52, 28, 52],
  juice: [-13, -60, 26, 60], lemonade: [-18, -60, 31, 60], tea: [-16, -44, 40, 44], bread: [-31, -43, 61, 43],
  cake: [-26, -50, 52, 50], pizza: [-22, -44, 44, 44], cookie: [-14, -28, 28, 28], sandwich: [-24, -36, 48, 34],
  icecream: [-13, -62, 26, 62], wings: [-22, -33, 52, 33], chili: [-20, -38, 40, 34], fries: [-16, -44, 32, 44],
  cereal: [-26, -31, 52, 31], fruitsalad: [-26, -33, 52, 33], soup: [-26, -42, 52, 42], sushi: [-34, -26, 68, 28],
  pumpkin: [-26, -50, 52, 51], mushroom: [-18, -34, 36, 34], carrot: [-10, -48, 20, 48], tomato: [-15, -30, 30, 30],
  cheese: [-24, -32, 48, 32], butter: [-22, -14, 44, 14], candy: [-25, -16, 50, 12], popcorn: [-14, -48, 28, 48],
  medicine: [-11, -38, 22, 38], chicken: [-28, -27, 56, 26], water: [-10, -52, 20, 52], bag: [-22, -50, 44, 50],
  shoppingbag: [-18, -46, 36, 46], book: [-20, -44, 40, 44], watch: [-13, -46, 26, 46], cap: [-22, -32, 70, 33],
  shoes: [-30, -20, 70, 20], thermometer: [-12, -92, 24, 92], calendar: [-36, -76, 72, 76], clock: [-28, -58, 56, 56],
  bed: [-60, -58, 120, 58], tissues: [-20, -37, 40, 38], pencil: [-29, -46, 34, 50], pencilcase: [-36, -22, 72, 22],
  notebook: [-20, -46, 38, 46], gluestick: [-8, -44, 17, 44], ruler: [-42, -20, 81, 28], schoolbag: [-24, -62, 48, 62],
  balloons: [-34, -90, 68, 110], suitcase: [-28, -52, 56, 55], passport: [-16, -44, 32, 44], keys: [-20, -32, 48, 20],
  tv: [-60, -80, 120, 84], robot: [-30, -87, 60, 85], house: [-60, -104, 120, 104], basket: [-34, -44, 68, 44],
  fridge: [-34, -130, 68, 130], trophy: [-26, -60, 52, 60], computer: [-34, -62, 68, 56], guitar: [-16, -90, 32, 80],
  football: [-14, -28, 28, 28], pool: [-70, -70, 140, 70], school: [-60, -104, 120, 104], tower: [-22, -160, 44, 160],
  rocket: [-30, -116, 60, 116], planet: [-40, -80, 80, 80], medal: [-16, -62, 32, 60], paintbrush: [-22, -49, 29, 56],
  rice: [-26, -38, 52, 38], ticket: [-30, -24, 60, 24], tooth: [-18, -54, 36, 53], speaker: [-37, -76, 75, 76],
  // 2026-12-10: Misunderstood Animals and the Grade 1 first lesson.
  snake: [-46, -43, 114, 39], wasp: [-32, -51, 62, 51], cockroach: [-26, -27, 76, 29], bat: [-52, -62, 104, 47],
  seal: [-62, -51, 122, 57], penguin: [-24, -62, 49, 63], spider: [-42, -41, 84, 45], jellyfish: [-24, -62, 48, 62],
  bear: [-26, -83, 52, 85], lion: [-29, -89, 73, 91], octopus: [-36, -80, 73, 84], zebra: [-49, -93, 111, 91],
  tile: [-32, -64, 64, 64], paint: [-42, -53, 89, 54], hat: [-38, -38, 76, 39], box: [-34, -63, 68, 63], star: [-28, -50, 56, 52],
  // 2026-12-12: Chores Lesson 1.
  wateringcan: [-24, -56, 75, 56], plantpot: [-21, -80, 42, 80], dogbowl: [-27, -20, 54, 21], email: [-30, -49, 63, 49], dishes: [-30, -58, 64, 58]
};

// Words (and short phrases) in a prompt -> the part that draws them.
// Longer phrases are matched first ("ice cream" before "cream").
const WORDS = {
  'roller coaster': 'coaster', 'rollercoaster': 'coaster', 'ghost train': 'ghosttrain', 'merry-go-round': 'carousel',
  'ice cream': 'icecream', 'ice-cream': 'icecream', 'fruit salad': 'fruitsalad', 'french fries': 'fries', 'chips': 'fries',
  'chicken wings': 'wings', 'shopping bag': 'shoppingbag', 'school bag': 'schoolbag', 'schoolbag': 'schoolbag',
  'pencil case': 'pencilcase', 'glue stick': 'gluestick', 'glue': 'gluestick', 'swimming pool': 'pool',
  'hot dog': null, 'television': 'tv', 'tv': 'tv', 'bicycle': 'bike', 'aeroplane': 'plane', 'airplane': 'plane',
  'sweets': 'candy', 'candy': 'candy', 'chocolate': 'candy', 'biscuit': 'cookie', 'coffee': 'tea',
  'toothache': 'tooth', 'teeth': 'tooth', 'dentist': 'tooth', 'fever': 'thermometer', 'temperature': 'thermometer',
  'tissue': 'tissues', 'runny nose': 'tissues', 'medicine': 'medicine',
  'sunny': 'sun', 'rain': 'rain', 'rainy': 'rain', 'raining': 'rain', 'cloudy': 'cloud', 'windy': 'wind',
  'snow': 'snowcloud', 'snowy': 'snowcloud', 'snowing': 'snowcloud', 'snowman': 'snowman',
  'winter': 'snowman', 'summer': 'sun', 'autumn': 'leaf', 'spring': 'flower',
  'birthday': 'cake', 'party': 'balloons', 'balloon': 'balloons', 'cinema': 'popcorn', 'film': 'popcorn', 'movie': 'popcorn',
  'swim': 'pool', 'swimming': 'pool', 'holiday': 'suitcase', 'homework': 'notebook', 'football': 'football',
  'lunch box': null, 'jellyfish': 'jellyfish', 'cockroaches': 'cockroach', 'octopuses': 'octopus', 'leopard seal': 'seal',
  'feet': null, 'mice': 'mouse', 'fish': 'fish', 'sheep': null, 'potato': null, 'tomatoes': 'tomato', 'potatoes': null,
  'watering can': 'wateringcan', 'plants': 'plantpot', 'plant': 'plantpot', 'email': 'email', 'dishes': 'dishes'
};
// Parts whose own name (or its plural) counts as a word too.
const NAMED = ['giraffe', 'dog', 'cat', 'elephant', 'mouse', 'dolphin', 'bird', 'horse', 'car', 'bike', 'plane', 'train',
  'carousel', 'cloud', 'tree', 'leaf', 'umbrella', 'mountain', 'flower', 'moon', 'apple', 'banana', 'grapes', 'lemon', 'egg',
  'milk', 'juice', 'lemonade', 'tea', 'bread', 'cake', 'pizza', 'cookie', 'sandwich', 'soup', 'cereal', 'sushi', 'pumpkin',
  'mushroom', 'carrot', 'tomato', 'cheese', 'butter', 'popcorn', 'chicken', 'water', 'bag', 'book', 'cap', 'shoes',
  'thermometer', 'calendar', 'clock', 'bed', 'pencil', 'notebook', 'ruler', 'suitcase', 'passport', 'keys', 'robot',
  'house', 'basket', 'fridge', 'trophy', 'computer', 'guitar', 'school', 'tower', 'rocket', 'planet', 'medal',
  'paintbrush', 'rice', 'ticket', 'tooth', 'speaker',
  'snake', 'wasp', 'cockroach', 'bat', 'seal', 'penguin', 'spider', 'bear', 'lion', 'octopus', 'zebra', 'hat', 'box', 'star'];
for(const k of NAMED){
  if(!(k in WORDS)) WORDS[k] = k;
  for(const pl of [k + 's', k + 'es', k.replace(/y$/, 'ies'), k.replace(/f$/, 'ves')]) if(!(pl in WORDS)) WORDS[pl] = k;
}
for(const [w, k] of Object.entries(WORDS)) if(k && !w.endsWith('s') && !(w + 's' in WORDS)) WORDS[w + 's'] = k;
// "orange" is a colour as often as a fruit: only "an orange" / "oranges".
WORDS['oranges'] = 'orange';
WORDS['an orange'] = 'orange';

// Feelings: a person with that face.
const FEELINGS = {
  sad: 'sad', unhappy: 'sad', upset: 'sad', sick: 'sick', ill: 'sick', headache: 'sick', 'stomach ache': 'sick',
  'stomachache': 'sick', 'sore throat': 'sick', cough: 'sick', 'a cold': 'sick', 'the flu': 'sick',
  scared: 'scared', afraid: 'scared', frightened: 'scared',
  excited: 'excited', bored: 'bored', tired: 'tired', sleepy: 'tired',
  angry: 'angry', surprised: 'surprised', amazed: 'surprised',
  happy: 'happy', delicious: 'yum', yummy: 'yum', tasty: 'yum', hungry: 'yum', disgusting: 'yuck', yucky: 'yuck'
};
const SHE = /\b(she|her|girl|mum|mother|sister|grandma|aunt|woman|lady)\b/i;
const HE = /\b(he|his|him|boy|dad|father|brother|grandpa|uncle|man)\b/i;

const PHRASES = Object.keys(WORDS).concat(Object.keys(FEELINGS)).sort((a, b) => b.length - a.length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
// (Not "boring", "exciting", "scary": those describe a thing, not how
// someone feels, and the -ed / -ing lesson asks exactly which is which.)
const FIND = new RegExp(`\\b(${PHRASES.map(esc).join('|')})\\b`, 'gi');

const BG = ['#FFF4D6', '#E4F3FF', '#E8F8E4', '#FFE9F0', '#F0EAFF', '#FFEFDF'];
function hash(t){ let h = 7; for(let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }

// The things a prompt names, in order, at most two (a feeling counts
// as one: the person). `exclude`: the two options of a "Which is
// correct? 'a / b'" question: a thing named in one of them is left out
// (a picture of the tea would answer "drink hot tea / eat ice cream").
export function pictureThings(prompt, exclude = []){
  const text = String(prompt || '');
  const banned = new Set(exclude.flatMap(o => pictureThings(o).map(t => t.kind)));
  const found = [];
  const seen = new Set();
  let m;
  FIND.lastIndex = 0;
  while((m = FIND.exec(text)) && found.length < 2){
    const w = m[1].toLowerCase();
    if(w in FEELINGS){
      if(seen.has('person') || banned.has('person')) continue;
      seen.add('person');
      found.push({ kind: 'person', face: FEELINGS[w] });
    } else {
      const k = WORDS[w];
      if(!k || seen.has(k) || banned.has(k)) continue;
      seen.add(k);
      found.push({ kind: k });
    }
  }
  return found;
}

function personOpts(face, text){
  const she = SHE.test(text) && !HE.test(text);
  const o = { face: face === 'happy' ? undefined : face };
  if(she) Object.assign(o, { hairStyle: 'long', hair: '#7A4A2A', shirt: '#F06C9B' });
  if(face === 'tired') o.arms = 'down';
  return o;
}

// Puts each thing in its slot, scaled to fill it, standing on y = 262.
function layout(things, text){
  const n = things.length;
  const slots = n === 1 ? [[200, 300, 200]] : [[108, 170, 180], [292, 170, 180]];
  return things.map((t, i) => {
    const [cx, maxW, maxH] = slots[i];
    const [bx, by, bw, bh] = BOX[t.kind];
    const s = Math.min(maxW / bw, maxH / bh, t.kind === 'person' ? 2.1 : 3.4);
    const x = cx - (bx + bw / 2) * s;
    const y = 262 - (by + bh) * s;
    const o = t.kind === 'person' ? personOpts(t.face, text) : {};
    return [t.kind, Math.round(x), Math.round(y), +s.toFixed(2), o];
  });
}

const cache = new Map();
export function pictureFor(q, exclude = []){
  const text = String((q && q.prompt) || '');
  if(!text) return '';
  // A question can bring its own picture (2026-12-10, the Grade 1 lesson:
  // "What colour is it?" needs a red balloon, "How many?" three stars).
  if(q.scene) return galleryPicture(q.scene, q.alt || '');
  const key = text + '\u0000' + exclude.join('|');
  if(cache.has(key)) return cache.get(key);
  const things = pictureThings(text, exclude);
  let svg = '';
  if(things.length){
    const color = BG[hash(text) % BG.length];
    const alt = things.map(t => t.kind === 'person' ? `someone ${t.face === 'happy' ? 'happy' : t.face}` : t.kind).join(' and ');
    svg = galleryPicture({ bg: 'plain', bgOpts: { color }, items: layout(things, text) }, alt);
  }
  cache.set(key, svg);
  return svg;
}

// One part alone, fitted to a small icon (the Aim page's examples fall
// back to this for a thing they have no icon of their own for).
export function partIcon(kind, o = {}, cls = 'aim-example-svg'){
  const b = BOX[kind];
  if(!b) return '';
  const pad = Math.max(b[2], b[3]) * 0.08;
  return `<svg viewBox="${b[0] - pad} ${b[1] - pad} ${b[2] + pad * 2} ${b[3] + pad * 2}" class="${cls}" aria-hidden="true">${drawPart(kind, 0, 0, 1, o)}</svg>`;
}
