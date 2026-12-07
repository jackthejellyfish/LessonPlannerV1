/* =========================================================
   WORD SHAKE: the dictionary, the grids and the word finder (no DOM).
   Added 2026-12-06 ("make a wordshake version, make sure to filter bad
   words").

   A grid is 16 letter tiles, 4 x 4 (one tile can be "QU"). A word is a
   chain of touching tiles (across, down or diagonal), each tile used
   once, 3 letters or more.

   The dictionary is data/words.txt: ENABLE (a public-domain word-game
   list), 3-8 letters, with the rude words taken out when the file was
   built; a common word is written in CAPITALS (from the
   google-10000-english "no swears" list). It is fetched the first time
   Word Shake is opened (620 KB, so it isn't part of every page load).

   Bad words, twice over: they're not in the dictionary, so they never
   score; and a grid on which one can be traced at all (even one that
   isn't a dictionary word) is thrown away and shaken again, so nobody
   can spell one on the board. The list below is ROT13, so this file
   doesn't read as a list of rude words: ROOTS are blocked inside any
   longer chain too, EXACT only as the whole word.
========================================================= */
const rot13 = (s) => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 97 + 13) % 26 + 97));
const BLOCK = {"roots": ["shpx", "fuvg", "phag", "avtt", "sntt", "snttbg", "juber", "fyhg", "ovgpu", "onfgneq", "qvyqb", "cbea", "cravf", "intva", "pyvg", "gjng", "jnax", "wvmm", "chffl", "qlxr", "ergneq", "obyybpx", "ohttre", "avccyr", "betnfz", "fcrez", "rebgvp", "pbpnvar", "xvaxl", "ubbxre", "uneybg", "znfgheo", "gvgf", "gvggl", "obbo"], "exact": ["ubeal", "frzra", "nff", "nffrf", "nefr", "nefrf", "nany", "nahf", "pbpx", "pbpxf", "pbpxl", "qvpx", "qvpxf", "cevpx", "cevpxf", "phz", "phzf", "frk", "frkl", "frkrf", "frkrq", "frkvat", "frkhny", "frkvre", "frkvrfg", "frkvyl", "encr", "encrq", "encrf", "encvat", "encvfg", "encvfgf", "uryy", "uryyf", "qnza", "qnzaf", "qnzarq", "penc", "pencf", "penccl", "penccrq", "cvff", "ohgg", "ohggf", "cbb", "cbbf", "cbbc", "cbbcf", "cbbcrq", "sneg", "snegf", "snegrq", "snegvat", "gheq", "gheqf", "ohz", "ohzf", "fynt", "fyntf", "cvzc", "cvzcf", "ubzb", "ubzbf", "fcvp", "fcvpf", "xvxr", "xvxrf", "puvax", "puvaxf", "tbbx", "tbbxf", "pbba", "pbbaf", "wnc", "wncf", "cnxv", "cnxvf", "fcnm", "fcnmm", "arteb", "artebf", "jbc", "jbcf", "xenhg", "xenhgf", "ubaxl", "ubaxvrf", "yrfob", "yrfobf", "zrgu", "zrguf", "funt", "funtf", "funttrq", "funttvat", "ahqr", "ahqrf", "ahqvgl", "obbmr", "obbmrq", "obbmrf", "obbmvat", "obbml", "ubrf", "ubbgref", "crr", "crrf", "crrq", "obat", "obatf", "anmv", "anmvf", "gvg", "gvgl", "xabo", "xabof", "fpebghz", "grfgrf", "grfgvpyr", "onyyfl", "creireg", "creiregf", "crei", "creif", "fhpx", "fhpxf", "fhpxrq", "fhpxre", "fhpxref", "fhpxvat", "fgevccre"]};
const BLOCK_ROOTS = BLOCK.roots.map(rot13);
const BLOCK_EXACT = new Set(BLOCK.exact.map(rot13));
const BLOCK_ALL = [...BLOCK_ROOTS, ...BLOCK_EXACT];

// For the tests: every blocked word and root, decoded.
export function blockedList(){ return BLOCK_ALL.slice(); }

// A word that must never count, whatever the dictionary says.
export function isBlockedWord(w){
  w = w.toLowerCase();
  return BLOCK_EXACT.has(w) || BLOCK_ROOTS.some(r => w.includes(r));
}

/* ---- The dictionary ---- */
export const SIZE = 4;
export const MIN_LEN = 3;
let words = null;          // sorted, lower case
let wordSet = null;
let commonSet = null;
let loading = null;

export function dictionaryReady(){ return !!words; }

// Fetches and parses data/words.txt once; later calls share the promise.
export function loadDictionary(url = 'data/words.txt'){
  if(words) return Promise.resolve();
  if(loading) return loading;
  loading = fetch(url).then(r => {
    if(!r.ok) throw new Error(`Word Shake dictionary: ${r.status}`);
    return r.text();
  }).then(text => {
    const list = [], common = new Set();
    for(const line of text.split('\n')){
      if(!line || line[0] === '#') continue;
      const w = line.trim();
      if(!w) continue;
      const lower = w.toLowerCase();
      if(w !== lower) common.add(lower);
      list.push(lower);
    }
    list.sort();
    words = list;
    wordSet = new Set(list);
    commonSet = common;
  }).catch(err => { loading = null; throw err; });
  return loading;
}

// Words this lesson adds (its word-search words): they count even if
// the dictionary doesn't have them (British spellings: TRAVELLED).
let extra = new Set();
export function setExtraWords(list){
  extra = new Set(list.map(w => w.toLowerCase()).filter(w => /^[a-z]+$/.test(w) && w.length >= MIN_LEN && !isBlockedWord(w)));
}

export function isWord(w){
  w = w.toLowerCase();
  if(w.length < MIN_LEN || isBlockedWord(w)) return false;
  return extra.has(w) || (!!wordSet && wordSet.has(w));
}
export function isCommon(w){ return !!commonSet && commonSet.has(w.toLowerCase()); }
export function isLessonWord(w){ return extra.has(w.toLowerCase()); }

// Does any dictionary (or lesson) word start with p?
function hasPrefix(p){
  for(const e of extra) if(e.startsWith(p)) return true;
  if(!words) return false;
  let lo = 0, hi = words.length;
  while(lo < hi){
    const mid = (lo + hi) >> 1;
    if(words[mid] < p) lo = mid + 1; else hi = mid;
  }
  return lo < words.length && words[lo].startsWith(p);
}

/* ---- Points ---- */
const POINTS = [0, 0, 0, 1, 2, 3, 5, 7, 10];
export function pointsFor(word){
  const n = word.length;
  return n >= POINTS.length ? 12 : POINTS[n];
}
export const LESSON_BONUS = 5;

/* ---- Grids ---- */
export const neighbours = (i) => {
  const r = Math.floor(i / SIZE), c = i % SIZE, out = [];
  for(let dr = -1; dr <= 1; dr++) for(let dc = -1; dc <= 1; dc++){
    if(!dr && !dc) continue;
    const rr = r + dr, cc = c + dc;
    if(rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE) out.push(rr * SIZE + cc);
  }
  return out;
};
const NB = Array.from({ length: SIZE * SIZE }, (_, i) => neighbours(i));
export const touching = (a, b) => NB[a].includes(b);

// Our own letter mix (not any board game's dice): a weight per letter.
const VOWELS = { a: 9, e: 12, i: 8, o: 8, u: 4 };
const CONSONANTS = { t: 9, n: 7, s: 7, r: 7, l: 5, h: 4, d: 4, c: 3, m: 3, p: 3, g: 3, b: 2, f: 2, w: 2, y: 2, k: 1, v: 1, x: 0.3, j: 0.3, z: 0.3, qu: 0.3 };
function pick(weights, rand, counts){
  const entries = Object.entries(weights).filter(([l]) => (counts[l] || 0) < (l === 'e' ? 3 : 2));
  let total = entries.reduce((s, [, w]) => s + w, 0), x = rand() * total;
  for(const [l, w] of entries){ x -= w; if(x <= 0) return l; }
  return entries[entries.length - 1][0];
}

// A random chain of touching tiles, `len` long (or null).
function randomPath(len, rand){
  const start = Math.floor(rand() * SIZE * SIZE);
  const path = [start];
  const go = () => {
    if(path.length === len) return true;
    const opts = NB[path[path.length - 1]].filter(n => !path.includes(n)).sort(() => rand() - 0.5);
    for(const n of opts){
      path.push(n);
      if(go()) return true;
      path.pop();
    }
    return false;
  };
  return go() ? path : null;
}

// Splits a word into tiles ("queen" -> qu, e, e, n).
function tilesOf(word){
  const out = [];
  for(let i = 0; i < word.length; i++){
    if(word[i] === 'q' && word[i + 1] === 'u'){ out.push('qu'); i++; }
    else out.push(word[i]);
  }
  return out;
}

function randomGrid(rand, plant){
  const cells = new Array(SIZE * SIZE).fill(null);
  const counts = {};
  let planted = null;
  if(plant){
    const tiles = tilesOf(plant);
    const path = randomPath(tiles.length, rand);
    if(path){
      path.forEach((cell, k) => { cells[cell] = tiles[k]; counts[tiles[k]] = (counts[tiles[k]] || 0) + 1; });
      planted = plant;
    }
  }
  const free = cells.map((c, i) => c ? -1 : i).filter(i => i >= 0);
  const vowelsHave = cells.filter(c => c && VOWELS[c]).length;
  const vowelsWant = Math.max(0, (rand() < 0.5 ? 5 : 6) - vowelsHave);
  free.sort(() => rand() - 0.5).forEach((cell, k) => {
    const l = pick(k < vowelsWant ? VOWELS : CONSONANTS, rand, counts);
    cells[cell] = l;
    counts[l] = (counts[l] || 0) + 1;
  });
  return { cells, planted };
}

// Can `target` be traced on these cells? Returns the path or null.
export function findPath(cells, target){
  target = target.toLowerCase();
  if(!target) return [];
  const path = [];
  const go = (i, pos) => {
    const t = cells[i];
    if(!target.startsWith(t, pos)) return false;
    path.push(i);
    const next = pos + t.length;
    if(next === target.length) return true;
    for(const n of NB[i]) if(!path.includes(n) && go(n, next)) return true;
    path.pop();
    return false;
  };
  for(let i = 0; i < cells.length; i++) if(go(i, 0)) return path.slice();
  return null;
}

// Every word on the grid (lower case), longest first.
export function solveGrid(cells){
  const found = new Set();
  const used = new Array(cells.length).fill(false);
  const go = (i, s) => {
    s += cells[i];
    if(!hasPrefix(s)) return;
    if(s.length >= MIN_LEN && isWord(s)) found.add(s);
    used[i] = true;
    for(const n of NB[i]) if(!used[n]) go(n, s);
    used[i] = false;
  };
  for(let i = 0; i < cells.length; i++) go(i, '');
  return [...found].sort((a, b) => b.length - a.length || a.localeCompare(b));
}

function tracesBlocked(cells){
  return BLOCK_ALL.some(w => findPath(cells, w));
}

// A good grid: plenty of words (and common ones), one of 5+ letters, no
// rude chain anywhere, and the lesson word hidden on it when one fits.
// `lessonWords`: the lesson's words; one of 3-8 letters is planted.
export function buildGrid(lessonWords = [], rand = Math.random){
  const fits = lessonWords.map(w => w.toLowerCase()).filter(w => /^[a-z]+$/.test(w) && w.length >= MIN_LEN && w.length <= 8 && !isBlockedWord(w));
  let best = null;
  for(let tries = 0; tries < 400; tries++){
    const plant = fits.length ? fits[Math.floor(rand() * fits.length)] : null;
    const { cells, planted } = randomGrid(rand, plant);
    if(tracesBlocked(cells)) continue;
    const all = solveGrid(cells);
    const common = all.filter(isCommon).length;
    const longest = all.length ? all[0].length : 0;
    const score = Math.min(all.length, 60) + common * 2 + (longest >= 5 ? 10 : 0) + (planted ? 15 : 0);
    if(!best || score > best.score) best = { cells, planted, all, score };
    if(all.length >= 30 && common >= 12 && longest >= 5 && (planted || !fits.length)) break;
  }
  return { cells: best.cells, lessonWord: best.planted, words: best.all };
}

export const tileText = (t) => t === 'qu' ? 'Qu' : t.toUpperCase();
