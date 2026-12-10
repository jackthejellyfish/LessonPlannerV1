/* =========================================================
   STAGE 39 — WORD RACE (added 2026-12-08)
   "A random word generator for that topic is used. Then the word is
   displayed written vertically: students then have to write a word for
   each of the letters (SNAKE: Special, Noodle, Apple, Kite, Elephant).
   Make the word generator fun and the section simple, aesthetic but
   easy to understand. Students complete this on their own and then fill
   in their answers on the TV. Word length gives varying points."

   - It opens on an intro (Play / How to play, the other games' look);
     Play spins straight away. "How to play" is in the game too.
   - The WORD MACHINE spins through the lesson's words (its word-search
     words, js/content/wordsearch.js, or an IELTS lesson's) and lands on
     one; its letters drop down the board, one under the other.
   - Students write their words on paper (Print answer sheet, or any
     paper; the timer is the top-corner one). Then each comes to the
     board: name, a word for each letter, Score it.
   - A word must start with its letter, be 3 letters or more and be a
     real word (the Word Shake dictionary, js/wordShakeGrid.js, which
     also keeps rude words out). A word the list doesn't know (a name,
     or a long word: the list stops at 8 letters) can be allowed by the
     teacher with one tap.
   - Longer words score more (POINTS below); the scoreboard keeps every
     player's best, across words, until the lesson restarts.

   A class page, not a team game: plain DOM, nothing runs between taps.
   The reel and the dropping letters are one-off Web Animations.
========================================================= */
import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { gameHeroHtml, heroAccent } from '../gameIntro.js';

// The start screen's picture and name, as every game's (js/gameIntro.js).
{
  const menu = document.querySelector('#wrIntro .gi-menu');
  const actions = menu.querySelector('.gi-menu-actions');
  const hero = document.createElement('div');
  hero.className = 'gi-hero';
  hero.innerHTML = gameHeroHtml('wr', 'Word Race');
  hero.querySelector('.gi-hero-copy').appendChild(actions);
  menu.style.setProperty('--accent', heroAccent('wr'));
  menu.appendChild(hero);
}
import { escapeHtml } from '../utils.js';
import { beep, sfxRisingChime, ensureAudio } from '../audio.js';
import { WORDSEARCH_WORDS } from '../content/wordsearch.js';
import { loadDictionary, setExtraWords, isWord, isBlockedWord, dictionaryReady } from '../wordShakeGrid.js';
import { startClassTimer } from '../classTimer.js';
import { printActivity } from './activityPrint.js';
import { getCurrentLesson } from '../lessons.js';

const el = (id) => document.getElementById(id);
const esc = escapeHtml;
const COLORS = ['#E8453C', '#F28C28', '#E5A50A', '#2FA866', '#3A86FF', '#8E5CF5', '#20B2AA', '#FF6FB5', '#6C7A89'];
const MEDALS = ['#F2C14E', '#B8C2CC', '#D08A4E'];

// Points by length. Shown on the page as the key.
const POINTS = [[3, 1], [4, 2], [5, 3], [6, 4], [7, 6]];
export function racePoints(word){
  const n = word.length;
  if(n < 3) return 0;
  return n >= 7 ? 6 : POINTS.find(([len]) => len === n)[1];
}

// The lesson's words that make a good race: letters only, 4 to 8 long.
function raceWords(){
  const all = WORDSEARCH_WORDS.map(w => String(w).toUpperCase()).filter(w => /^[A-Z]+$/.test(w));
  const good = all.filter(w => w.length >= 4 && w.length <= 8);
  return good.length ? good : all;
}

/* ---- The page ---- */
el('wrKey').innerHTML = POINTS.map(([n, p]) => `<li><span>${n === 7 ? '7+' : n} letters</span><b>${p}</b></li>`).join('');

/* ---- The intro: Play, or How to play (two slides) ---- */
const EXAMPLES = ['CAT', 'KITE', 'APPLE', 'BANANA', 'ELEPHANT'];
const SLIDES = [
  `<h3 class="gi-slide-title">How to play</h3>
   <ol class="gi-steps">
     <li>Spin the word machine. Write the word <b>down the side</b> of your paper.</li>
     <li>Write a word that starts with <b>each letter</b>: 3 letters or more.</li>
     <li>When the time is up, come to the board and type your words.</li>
   </ol>`,
  `<h3 class="gi-slide-title">Long words win</h3>
   <ul class="gi-scoring" style="--cols:${POINTS.length}">${POINTS.map(([n, p], i) => `
     <li class="gi-score-row${n >= 6 ? ' gi-bonus' : ''}">
       <span class="gi-score-swatch"><span class="gi-score-swatch-inner"><span class="wr-legend">${EXAMPLES[i]}</span></span></span>
       <span class="gi-score-label">${n === 7 ? '7+' : n} letters</span>
       <span class="gi-score-points">+${p}</span>
     </li>`).join('')}</ul>
   <p class="gi-tip">A word must start with its letter and be a real word. Each word once!</p>`
];
let slide = 0;
function showIntro(view){
  el('wrIntro').classList.remove('hidden');
  el('wrLayout').classList.add('hidden');
  el('wrIntro').dataset.view = view;
  if(view === 'howto'){ slide = 0; renderSlide(); }
}
function renderSlide(){
  el('wrHowToSlide').innerHTML = SLIDES[slide];
  el('wrHowToDots').innerHTML = SLIDES.map((_, i) => `<span class="gi-slide-dot${i === slide ? ' active' : ''}"></span>`).join('');
  el('wrHowToPrevBtn').textContent = slide === 0 ? '← Back' : '← Previous';
  el('wrHowToNextBtn').textContent = slide === SLIDES.length - 1 ? (state.raceWord ? 'Back to the game →' : 'Got it →') : 'Next →';
}
function showGame(){
  el('wrIntro').classList.add('hidden');
  el('wrLayout').classList.remove('hidden');
}
el('wrPlayBtn').addEventListener('click', () => { showGame(); renderBoard(false); if(!state.raceWord) spinWord(); });
el('wrHowToBtn').addEventListener('click', () => showIntro('howto'));
el('wrRulesBtn').addEventListener('click', () => showIntro('howto'));
el('wrHowToPrevBtn').addEventListener('click', () => { if(slide === 0){ if(state.raceWord) showGame(); else showIntro('menu'); return; } slide--; renderSlide(); });
el('wrHowToNextBtn').addEventListener('click', () => {
  if(slide < SLIDES.length - 1){ slide++; renderSlide(); return; }
  if(state.raceWord) showGame(); else showIntro('menu');
});

let spinning = false;
let results = null;    // after Score it: one { word, status, pts } a letter
let entryId = 0;       // the scoreboard row this player's score went to

function renderBoard(drop = false){
  const word = state.raceWord;
  const board = el('wrBoard');
  if(!word){
    board.innerHTML = `<div class="wr-empty"><p class="wr-empty-title">Spin the word machine!</p>
      <p>It picks a word from today's lesson.</p></div>`;
    syncButtons();
    return;
  }
  board.innerHTML = `
    <label class="wr-name-row"><span>Name</span><input id="wrName" class="wr-name" type="text" list="wrNames" maxlength="24" autocomplete="off" placeholder="Who is playing?"></label>
    <datalist id="wrNames"></datalist>
    <ol class="wr-rows" style="--n:${word.length}">${[...word].map((ch, i) => `
      <li class="wr-row" style="--c:${COLORS[i % COLORS.length]};--d:${i * 110}ms;--n:${word.length}">
        <span class="wr-letter${drop ? ' drop' : ''}">${ch}</span>
        <input class="wr-input" data-i="${i}" type="text" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ch}..." aria-label="A word that starts with ${ch}">
        <span class="wr-pts" data-i="${i}"></span>
      </li>`).join('')}
    </ol>
    <div class="wr-actions">
      <button class="btn btn-primary wr-score" id="wrScoreBtn" type="button">Score it! ✓</button>
      <button class="btn btn-ghost" id="wrNextPlayerBtn" type="button">Next player</button>
      <span class="wr-total" id="wrTotal" aria-live="polite"></span>
    </div>`;
  results = null;
  syncButtons();
}

function syncButtons(){
  el('wrSpinBtn').disabled = spinning;
  el('wrSpinBtn').textContent = state.raceWord ? 'Spin a new word!' : 'Spin for a word!';
  el('wrPrintBtn').disabled = !state.raceWord;
}

/* ---- The word machine ---- */
function renderReel(word){
  el('wrReel').innerHTML = `<span class="wr-reel-word">${esc(word || '? ? ?')}</span>`;
}

export async function spinWord(){
  if(spinning) return;
  const words = raceWords();
  if(!words.length) return;
  ensureAudio();
  loadDictionary().catch(() => {});
  const pool = words.filter(w => w !== state.raceWord);
  const pick = (pool.length ? pool : words)[Math.floor(Math.random() * (pool.length || words.length))];
  // A reel of 16 random words, landing on the pick.
  const reelWords = Array.from({ length: 16 }, () => words[Math.floor(Math.random() * words.length)]).concat(pick);
  const reel = el('wrReel');
  reel.innerHTML = reelWords.map(w => `<span class="wr-reel-word">${esc(w)}</span>`).join('');
  spinning = true;
  syncButtons();
  el('wrMachine').classList.add('spinning');
  const dur = 2300;
  const steps = reelWords.length - 1;
  const anim = reel.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-100 * steps / reelWords.length}%)` }],
    { duration: dur, easing: 'cubic-bezier(.12,.75,.25,1)', fill: 'forwards' });
  // Clicks that slow down with the reel.
  for(let k = 0; k < 14; k++){
    const t = (1 - Math.pow(1 - k / 14, 2.2)) * (dur / 1000) * 0.92;
    beep(700 + (k % 2) * 120, 0.03, 'square', 0.04, t);
  }
  await anim.finished.catch(() => {});
  anim.cancel();
  renderReel(pick);
  el('wrMachine').classList.remove('spinning');
  el('wrReel').firstElementChild.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  spinning = false;
  state.raceWord = pick;
  sfxRisingChime([523, 659, 784, 1047]);
  renderBoard(true);
}

/* ---- Scoring ---- */
function check(word, letter, seen){
  const w = word.trim().toLowerCase();
  if(!w) return { status: 'empty', pts: 0, note: '' };
  if(!/^[a-z]+$/.test(w)) return { status: 'bad', pts: 0, note: 'One word, letters only' };
  if(w[0] !== letter.toLowerCase()) return { status: 'bad', pts: 0, note: `Start with ${letter}!` };
  if(w.length < 3) return { status: 'bad', pts: 0, note: '3 letters or more' };
  if(isBlockedWord(w)) return { status: 'bad', pts: 0, note: 'Try another word' };
  if(seen.has(w)) return { status: 'bad', pts: 0, note: 'Used twice' };
  seen.add(w);
  if(isWord(w)) return { status: 'good', pts: racePoints(w), note: '' };
  return { status: 'check', pts: racePoints(w), note: 'Not in our word list' };
}

async function scoreIt(){
  const word = state.raceWord;
  if(!word || results) return;
  const btn = el('wrScoreBtn');
  btn.disabled = true;
  try{ await loadDictionary(); }catch(e){ /* every word is then "check": the teacher decides */ }
  setExtraWords(WORDSEARCH_WORDS);
  const inputs = [...document.querySelectorAll('#wrBoard .wr-input')];
  const seen = new Set();
  results = inputs.map((inp, i) => ({ word: inp.value.trim(), ...check(inp.value, word[i], seen) }));
  inputs.forEach(inp => { inp.readOnly = true; });
  const nameBox = el('wrName');
  const name = (nameBox.value.trim() || `Player ${state.raceScores.length + 1}`).slice(0, 24);
  nameBox.readOnly = true;
  entryId = Date.now();
  state.raceScores.push({ id: entryId, name, word, pts: 0 });
  showResults(true);
}

const total = () => results.reduce((n, r) => n + (r.status === 'good' || r.allowed ? r.pts : 0), 0);

function showResults(animate){
  results.forEach((r, i) => {
    const row = document.querySelectorAll('#wrBoard .wr-row')[i];
    const pts = row.querySelector('.wr-pts');
    row.className = `wr-row ${r.allowed ? 'good' : r.status}`;
    if(r.status === 'good' || r.allowed) pts.innerHTML = `<b>+${r.pts}</b>`;
    else if(r.status === 'check') pts.innerHTML = `<span>${esc(r.note)}</span><button class="wr-allow" type="button" data-allow="${i}">Allow ✓</button>`;
    else if(r.status === 'empty') pts.innerHTML = '<span>—</span>';
    else pts.innerHTML = `<span>${esc(r.note)}</span>`;
    if(animate) pts.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.15)', offset: 0.7 }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 360, delay: i * 120, easing: 'ease-out', fill: 'backwards' });
  });
  const t = total();
  const entry = state.raceScores.find(e => e.id === entryId);
  if(entry) entry.pts = t;
  el('wrTotal').innerHTML = `Total: <b>${t}</b>`;
  if(animate){
    results.forEach((r, i) => { if(r.status === 'good') beep(520 + i * 90, 0.08, 'triangle', 0.08, i * 0.12); });
  }
  el('wrScoreBtn').disabled = true;
  renderScores(entryId);
}

function nextPlayer(){
  results = null;
  renderBoard(false);
  const first = document.querySelector('#wrBoard .wr-name');
  if(first) first.focus();
}

function renderScores(highlight){
  const list = state.raceScores.slice().sort((a, b) => b.pts - a.pts || a.id - b.id);
  el('wrScores').innerHTML = list.length
    ? list.map((e, i) => `<li class="${e.id === highlight ? 'new' : ''}">
        <span class="wr-rank" style="${i < 3 ? `--m:${MEDALS[i]}` : ''}">${i + 1}</span>
        <span class="wr-who"><b>${esc(e.name)}</b><small>${esc(e.word)}</small></span>
        <span class="wr-score-pts">${e.pts}</span></li>`).join('')
    : '<li class="wr-scores-empty"><span class="wr-trophy" aria-hidden="true">1</span>No scores yet. Who will be first?</li>';
}

/* ---- Events ---- */
el('wrSpinBtn').addEventListener('click', spinWord);
el('wrMachine').addEventListener('click', (e) => { if(e.target.closest('.wr-window')) spinWord(); });
el('wrTimerBtn').addEventListener('click', () => startClassTimer(180, 'Word Race'));
el('wrClearScoresBtn').addEventListener('click', () => { state.raceScores = []; renderScores(); });
el('wrBoard').addEventListener('click', (e) => {
  if(e.target.closest('#wrScoreBtn')){ scoreIt(); return; }
  if(e.target.closest('#wrNextPlayerBtn')){ nextPlayer(); return; }
  const a = e.target.closest('[data-allow]');
  if(a && results){ results[Number(a.dataset.allow)].allowed = true; beep(880, 0.1, 'triangle', 0.08); showResults(false); }
});
// Enter moves down the letters; on the last one it scores.
el('wrBoard').addEventListener('keydown', (e) => {
  if(e.key !== 'Enter') return;
  const t = e.target;
  if(t.id === 'wrName'){ e.preventDefault(); const f = document.querySelector('#wrBoard .wr-input'); if(f) f.focus(); return; }
  if(!t.classList.contains('wr-input')) return;
  e.preventDefault();
  const next = document.querySelector(`#wrBoard .wr-input[data-i="${Number(t.dataset.i) + 1}"]`);
  if(next) next.focus(); else scoreIt();
});
// The names from Pick a name, to choose from.
el('wrBoard').addEventListener('focusin', (e) => {
  if(e.target.id !== 'wrName') return;
  let names = [];
  try{ names = JSON.parse(localStorage.getItem('nameWheel.v1') || '{}').names || []; }catch(err){ names = []; }
  el('wrNames').innerHTML = names.filter(n => typeof n === 'string').map(n => `<option value="${esc(n)}"></option>`).join('');
});

/* ---- Print: the word down the side of a page, four to a sheet ---- */
el('wrPrintBtn').addEventListener('click', () => {
  const word = state.raceWord;
  if(!word) return;
  const lesson = getCurrentLesson();
  const card = `
    <div class="pa-wr-card">
      <p class="pa-wr-head"><b>Word Race</b> &middot; ${esc(lesson ? lesson.title : '')} &middot; Name: <i></i></p>
      <ol class="pa-wr-rows">${[...word].map(ch => `<li><span>${ch}</span><i></i><em></em></li>`).join('')}</ol>
      <p class="pa-wr-key">${POINTS.map(([n, p]) => `${n === 7 ? '7+' : n} letters = ${p}`).join(' &middot; ')} &middot; Total: <i class="short"></i></p>
    </div>`;
  printActivity(`<div class="pa-wr">${card.repeat(word.length > 6 ? 2 : 4)}</div>`);
});

export function renderWordRace(){
  // A new lesson (or a restart) opens on the intro; back from the next
  // game, it carries on where it was.
  if(state.raceWord) showGame(); else showIntro('menu');
  renderBoard(false);
  renderReel(state.raceWord);
  renderScores();
  if(!dictionaryReady()) loadDictionary().catch(() => {});
}

// Back / Next by the track: goToStage() maps a step of one to the
// track's neighbour (js/track.js), whichever track the lesson is on.
el('wrBackBtn').addEventListener('click', () => goToStage(38));
el('wrNextBtn').addEventListener('click', () => goToStage(40));
// Deep Sea Spell's and Word Shake's Next buttons (goToStage(32) / (30))
// come here by the track (js/track.js): no handler needed here.

// For the tests.
export function debugWordRace(){ return { word: state.raceWord, spinning, results: results ? results.map(r => ({ ...r })) : null, scores: state.raceScores.map(s => ({ ...s })) }; }
