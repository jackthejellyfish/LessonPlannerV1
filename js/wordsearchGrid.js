import { seededRandom, shuffle } from './utils.js';

/* =========================================================
   WORD SEARCH GRIDS (added 2026-12-05)
   Builds the Word search stage's puzzle from a word list and a seed
   text. The same seed always gives the same grid, so the puzzle on the
   board and the printed copies on the desks match (and match again
   after a refresh). No DOM here.

   Three levels (2026-12-10, "easy shouldn't have diagonal words or
   backwards words and should be smaller"):
     easy    a 10 x 10 grid (bigger only if a word needs it), across and
             down only
     medium  12 x 12, across, down and diagonally, forwards only (the
             only level before)
     hard    14 x 14, all eight directions, backwards too
     super   15 x 15, every way and mostly diagonal or backwards, with
             six more words (WORDSEARCH_EXTRA), 2026-12-12
   A grid where a word turns up twice by chance (the filler letters
   spelling it again) is thrown away and built again.
========================================================= */
export const GRID_SIZE = 12;
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
const BACK = [[-1, 0], [0, -1], [-1, -1], [-1, 1]];
export const LEVELS = {
  easy: { size: 10, dirs: DIRS.slice(0, 2), plan: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1] },
  medium: { size: GRID_SIZE, dirs: DIRS, plan: [0, 0, 0, 1, 1, 1, 2, 2, 3, 3] },
  hard: { size: 14, dirs: [...DIRS, ...BACK], plan: [0, 1, 2, 3, 4, 5, 6, 7, 2, 6] },
  // Super hard (2026-12-12): 15 x 15, every way, mostly diagonal and
  // backwards, with the lesson's six extra words as well (16 in all).
  super: { size: 15, dirs: [...DIRS, ...BACK], plan: [2, 3, 6, 7, 4, 5, 2, 3, 6, 7, 0, 1, 4, 5, 6, 7] }
};
const FILL = 'ABCDEFGHIKLMNOPRSTUWY'; // the common letters: Q, X, Z... make filler stand out

// Every place `word` can be read in `grid` (rows of letters), in all
// eight directions, as { x, y, dx, dy }.
export function findAll(grid, word){
  const n = grid.length, hits = [];
  for(let y = 0; y < n; y++) for(let x = 0; x < n; x++){
    if(grid[y][x] !== word[0]) continue;
    for(let dx = -1; dx <= 1; dx++) for(let dy = -1; dy <= 1; dy++){
      if(!dx && !dy) continue;
      let k = 1;
      for(; k < word.length; k++){
        const cx = x + dx * k, cy = y + dy * k;
        if(cx < 0 || cy < 0 || cx >= n || cy >= n || grid[cy][cx] !== word[k]) break;
      }
      if(k === word.length) hits.push({ x, y, dx, dy });
    }
  }
  return hits;
}

export function buildWordsearch(words, seedText, level = 'medium'){
  const L = LEVELS[level] || LEVELS.medium;
  const dirs = L.dirs;
  const size = Math.max(L.size, ...words.map(w => w.length));
  const order = words.map((_, i) => i).sort((a, b) => words[b].length - words[a].length);
  for(let attempt = 0; attempt < 200; attempt++){
    const rand = seededRandom(`${seedText}#${attempt}`);
    const grid = Array.from({ length: size }, () => Array(size).fill(''));
    const placed = [];
    // A planned mix of directions (three across, three down, two each
    // diagonal, repeating): picking any free spot put most words across.
    const plan = shuffle(L.plan.slice(), rand);
    let ok = true;
    for(const [n, wi] of order.entries()){
      const word = words[wi];
      const spots = spotsFor(grid, word, [dirs[plan[n % plan.length] % dirs.length]]);
      if(!spots.length) spots.push(...spotsFor(grid, word, dirs));
      if(!spots.length){ ok = false; break; }
      const s = spots[Math.floor(rand() * spots.length)];
      for(let k = 0; k < word.length; k++) grid[s.y + s.dy * k][s.x + s.dx * k] = word[k];
      placed[wi] = { word, ...s };
    }
    if(!ok) continue;
    for(const row of grid) for(let x = 0; x < size; x++) if(!row[x]) row[x] = FILL[Math.floor(rand() * FILL.length)];
    const rows = grid.map(r => r.join(''));
    if(words.some(w => findAll(rows, w).length !== 1)) continue;
    return { size, rows, placed, level: L === LEVELS[level] ? level : 'medium' };
  }
  throw new Error(`Word search: couldn't fit ${words.join(', ')}`);
}

// Where `word` can go in the half-built grid in the given directions:
// inside the grid, crossing other words only on the same letter.
function spotsFor(grid, word, dirs){
  const size = grid.length, spots = [];
  for(const [dx, dy] of dirs){
    for(let y = 0; y < size; y++) for(let x = 0; x < size; x++){
      const ex = x + dx * (word.length - 1), ey = y + dy * (word.length - 1);
      if(ex < 0 || ex >= size || ey < 0 || ey >= size) continue;
      let fits = true, shared = 0;
      for(let k = 0; k < word.length && fits; k++){
        const c = grid[y + dy * k][x + dx * k];
        if(c && c !== word[k]) fits = false;
        if(c) shared++;
      }
      if(fits && shared < word.length) spots.push({ x, y, dx, dy });
    }
  }
  return spots;
}

// The cells from (x1, y1) to (x2, y2), if they make a straight line
// (across, down or diagonal); otherwise null.
export function lineCells(x1, y1, x2, y2){
  const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
  const len = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  if(x1 + dx * len !== x2 || y1 + dy * len !== y2) return null;
  return Array.from({ length: len + 1 }, (_, k) => [x1 + dx * k, y1 + dy * k]);
}
