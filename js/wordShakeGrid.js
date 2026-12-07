/* =========================================================
   WORD SHAKE: the dictionary, the letters and the word finder (no DOM).
   Added 2026-12-06 ("make a wordshake version, make sure to filter bad
   words"); made free-letter 2026-12-07 ("no need to connect words with
   lines: just make as many words as you can with the letters").

   A tray is 16 letter tiles, 4 x 4. A word is made from ANY of the
   tiles, in any order, each tile used once, 3 letters or more; the
   tiles don't have to touch.

   The dictionary is data/words.txt: ENABLE (a public-domain word-game
   list), 3-8 letters, with the rude words taken out when the file was
   built; a common word is written in CAPITALS (from the
   google-10000-english "no swears" list). It is fetched the first time
   Word Shake is opened (620 KB, so it isn't part of every page load).

   Bad words: they're not in the dictionary and are blocked below, so
   they never score and are never shown back (the game says "Try another
   word" without repeating it). And a tray whose letters could spell one
   of the worst ones (ROOTS) is thrown away and shaken again. Blocking
   every EXACT word that way too would throw away 98 trays in 100 (16
   free letters spell a lot), so those are only kept from scoring. The
   list is ROT13, so this file doesn't read as a list of rude words.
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

/* ---- Points ---- */
const POINTS = [0, 0, 0, 1, 2, 3, 5, 7, 10];
export function pointsFor(word){
  const n = word.length;
  return n >= POINTS.length ? 12 : POINTS[n];
}
export const LESSON_BONUS = 5;

/* ---- Trays ---- */
// Our own letter mix (not any board game's): a weight per letter. No Q
// (without a U beside it, a Q is a dead tile).
const VOWELS = { a: 9, e: 12, i: 8, o: 8, u: 4 };
const CONSONANTS = { t: 9, n: 7, s: 7, r: 7, l: 5, h: 4, d: 4, c: 3, m: 3, p: 3, g: 3, b: 2, f: 2, w: 2, y: 2, k: 1, v: 1, x: 0.3, j: 0.3, z: 0.3 };
function pick(weights, rand, counts){
  const entries = Object.entries(weights).filter(([l]) => (counts[l] || 0) < (l === 'e' ? 3 : 2));
  let total = entries.reduce((s, [, w]) => s + w, 0), x = rand() * total;
  for(const [l, w] of entries){ x -= w; if(x <= 0) return l; }
  return entries[entries.length - 1][0];
}

export function letterCounts(cells){
  const c = {};
  for(const l of cells) c[l] = (c[l] || 0) + 1;
  return c;
}
// Can `word` be made from these letters (each tile once)?
export function canMake(word, counts){
  const left = {};
  for(const ch of word.toLowerCase()){
    left[ch] = (left[ch] || 0) + 1;
    if(left[ch] > (counts[ch] || 0)) return false;
  }
  return true;
}

// Which tiles make `word`, in its order, keeping the tiles already
// chosen where they still fit (for typing). null if it can't be made.
export function tilesFor(cells, word, keep = []){
  const out = [];
  const used = new Set();
  word = word.toLowerCase();
  for(let k = 0; k < word.length; k++){
    let i = keep[k] != null && cells[keep[k]] === word[k] && !used.has(keep[k]) ? keep[k] : -1;
    if(i < 0) i = cells.findIndex((c, j) => c === word[k] && !used.has(j));
    if(i < 0) return null;
    used.add(i);
    out.push(i);
  }
  return out;
}

function randomTray(rand, plant){
  const cells = [];
  const counts = {};
  let planted = null;
  if(plant && plant.length <= 9){
    for(const ch of plant){ cells.push(ch); counts[ch] = (counts[ch] || 0) + 1; }
    planted = plant;
  }
  const vowelsHave = cells.filter(c => VOWELS[c]).length;
  let vowelsWant = Math.max(0, (rand() < 0.5 ? 5 : 6) - vowelsHave);
  while(cells.length < SIZE * SIZE){
    const l = pick(vowelsWant-- > 0 ? VOWELS : CONSONANTS, rand, counts);
    cells.push(l);
    counts[l] = (counts[l] || 0) + 1;
  }
  return { cells: shuffleCells(cells, rand), planted };
}

export function shuffleCells(cells, rand = Math.random){
  const a = cells.slice();
  for(let i = a.length - 1; i > 0; i--){
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Every word these letters make (lower case), longest first.
export function solveLetters(cells){
  const counts = letterCounts(cells);
  const found = new Set();
  for(const w of extra) if(canMake(w, counts)) found.add(w);
  if(words) for(const w of words) if(w.length >= MIN_LEN && w.length <= cells.length && canMake(w, counts) && !isBlockedWord(w)) found.add(w);
  return [...found].sort((a, b) => b.length - a.length || a.localeCompare(b));
}

function spellsWorst(counts){
  return BLOCK_ROOTS.some(w => canMake(w, counts));
}

// A good tray: plenty of words (and common ones), one of 6+ letters,
// none of the worst words in it, and a lesson word's letters in it
// when one fits (3-9 letters).
export function buildGrid(lessonWords = [], rand = Math.random){
  const fits = lessonWords.map(w => w.toLowerCase()).filter(w => /^[a-z]+$/.test(w) && w.length >= MIN_LEN && w.length <= 9 && !isBlockedWord(w));
  let best = null;
  for(let tries = 0; tries < 300; tries++){
    const plant = fits.length ? fits[Math.floor(rand() * fits.length)] : null;
    const { cells, planted } = randomTray(rand, plant);
    if(spellsWorst(letterCounts(cells))) continue;
    const all = solveLetters(cells);
    const common = all.filter(isCommon).length;
    const longest = all.length ? all[0].length : 0;
    const score = Math.min(all.length, 120) + common + (longest >= 6 ? 10 : 0) + (planted ? 25 : 0);
    if(!best || score > best.score) best = { cells, planted, all, score };
    if(all.length >= 60 && common >= 20 && longest >= 6 && (planted || !fits.length)) break;
  }
  if(!best){
    const { cells, planted } = randomTray(rand, null);
    best = { cells, planted, all: solveLetters(cells) };
  }
  return { cells: best.cells, lessonWord: best.planted, words: best.all };
}

export const tileText = (t) => t.toUpperCase();
