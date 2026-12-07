import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { beep, sfxRisingChime, sfxIncorrect, sfxTimeUp } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { ZOMBIE_QUESTIONS, bankOf } from '../content/stage17-zombies.js';
import { WORDSEARCH_WORDS } from '../content/wordsearch.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { createTimerHud, setTimerFill } from '../hud.js';
import { isLowQuality, noteFrame } from '../quality.js';
import { startGameMusic } from '../music.js';
import { escapeHtml } from '../utils.js';
import {
  SIZE, MIN_LEN, LESSON_BONUS, loadDictionary, setExtraWords, buildGrid, findPath, isWord, isCommon,
  isLessonWord, pointsFor, touching, tileText
} from '../wordShakeGrid.js';

/* =========================================================
   STAGE 33 — WORD SHAKE (added 2026-12-06)
   "Make a wordshake version (make sure to filter bad words): fun
   environment / animations."

   A team's turn: answer a question (right: 15 seconds of bonus time),
   then the letter tray SHAKES and the tiles tumble into a new 4 x 4
   grid. The team makes as many words as it can before the time runs
   out: a word is a chain of touching letters (across, down or
   diagonal), each tile once, 3 letters or more.
   - Drag across the letters and let go; or tap them one by one and tap
     the last one again (or Check); or type the word on the keyboard and
     press Enter.
   - Longer words score more: 3 letters 1, 4 = 2, 5 = 3, 6 = 5, 7 = 7,
     8 = 10. One of the lesson's words is hidden on every grid: +5.
   - When the time is up, the board shows the best words the team
     missed (common words only), so the class learns some new ones.

   The dictionary and the grids are js/wordShakeGrid.js (bad words are
   kept off the board as well as out of the dictionary).

   All DOM: 16 tiles, an SVG line for the chain, and one-off Web
   Animations for the effects. A requestAnimationFrame loop runs only
   for the timer, only during a turn.
========================================================= */
const TURN_S = 60;
const BONUS_S = 15;
const SHAKE_MS = 1100;
const TILE_COLORS = ['#FF6FB5', '#FF9F43', '#FFC93C', '#51CF66', '#4DABF7', '#B197FC', '#20C9B5', '#FF7A7A'];
const PRAISE = { 5: 'GREAT!', 6: 'SUPER!', 7: 'AMAZING!', 8: 'WOW!!!' };

const el = (id) => document.getElementById(id);

/* =========================================================
   SETUP / TEAMS
========================================================= */
let shakeRowColors = [];

renderGameIntro('shakeSetup', {
  prefix: 'shake',
  title: 'Word Shake',
  steps: [
    'Answer a question. Right? You get 15 seconds of BONUS time!',
    'SHAKE! Sixteen letters tumble into the tray. Make words from letters that TOUCH: across, down or corner to corner.',
    'Drag across the letters and let go, tap them one by one, or type the word. Find as many words as you can!'
  ],
  scoring: [
    { swatch: '<span class="shake-legend">CAT</span>', label: '3 letters', points: '+1' },
    { swatch: '<span class="shake-legend">TREE</span>', label: '4 letters', points: '+2' },
    { swatch: '<span class="shake-legend">HOUSE</span>', label: '5 letters (6: +5, 7: +7, 8: +10)', points: '+3', tone: 'bonus' },
    { swatch: '<span class="shake-legend gold">★</span>', label: 'The hidden lesson word', points: '+5 more', tone: 'bonus' }
  ],
  tip: 'Each letter only once in a word. At the end you’ll see the best words you missed!'
});

export function renderShakeTeamInputs(count){
  renderTeamSetupRows('shakeTeamInputs', 'shakeAddTeamBtn', count, shakeRowColors, renderShakeTeamInputs);
}
renderShakeTeamInputs(2);
wireAddTeamButton('shakeTeamInputs', 'shakeAddTeamBtn', renderShakeTeamInputs);

el('shakeStartBtn').addEventListener('click', () => {
  loadDictionary().catch(() => {});
  state.shakeTeams = readTeamsFromSetup('shake', shakeRowColors);
  state.shakeCurrentTeam = 0;
  state.shakeTurnsPlayed = 0;
  state.shakeQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds('shake', state.shakeTeams.length));
  state.shakeQuestionsAsked = 0;
  showGameScreen('shake');
  renderShakeScoreboard();
  renderShakeTurnBanner();
  renderIdle();
});

function renderShakeScoreboard(){ renderTeamScoreboard('shakeTeamList', state.shakeTeams, state.shakeCurrentTeam); }
function renderShakeTurnBanner(){ renderTurnBanner('shake', state.shakeTeams[state.shakeCurrentTeam], state.shakeTurnsPlayed + 1); }

// The dictionary starts loading as soon as the game is opened.
export function ensureShakeLayout(){
  loadDictionary().catch(() => {});
}

/* =========================================================
   THE TURN
========================================================= */
let grid = null;           // { cells, lessonWord, words }
let path = [];             // tile indexes, in order
let found = [];            // words found this turn
let endAt = 0, bonus = false;
let locked = true;
let shakeTimeout = null;   // the shake before play starts

function nextShakeQuestion(){
  if(state.shakeQuestionsAsked >= state.shakeQuestionOrder.length){
    state.shakeQuestionOrder = state.shakeQuestionOrder.concat(pickQuestions(ZOMBIE_QUESTIONS));
  }
  const n = state.shakeQuestionsAsked++;
  return { q: state.shakeQuestionOrder[n], n };
}

el('shakeBeginTurnBtn').addEventListener('click', async () => {
  const btn = el('shakeBeginTurnBtn');
  btn.disabled = true;
  const { q, n } = nextShakeQuestion();
  const right = await askTeamQuestion(q, bankOf(q), n);
  try {
    await loadDictionary();
  } catch(e){
    showBanner('Couldn’t load the word list. Check the internet and try again.', 'bad', 4000);
    btn.disabled = false;
    return;
  }
  if(!el('shakeGame') || el('shakeGame').classList.contains('hidden')) return;
  startShakeRound(right);
});

function startShakeRound(right){
  cancelShakeRound();
  setExtraWords(WORDSEARCH_WORDS);
  grid = buildGrid(WORDSEARCH_WORDS);
  path = [];
  found = [];
  bonus = !!right;
  state.shakeScore = 0;
  state.shakeRoundActive = true;
  locked = true;
  el('shakeScoreDisplay').textContent = '0';
  el('shakePlayArea').classList.remove('idle', 'over');
  el('shakeMissed').classList.add('hidden');
  renderTiles(true);
  renderPath();
  renderWord();
  renderFound();
  renderLessonLine();
  el('shakeTray').classList.remove('shaking');
  void el('shakeTray').offsetWidth;
  el('shakeTray').classList.add('shaking');
  showBanner(bonus ? `SHAKE! +${BONUS_S} seconds bonus time!` : 'SHAKE!', 'go', SHAKE_MS);
  // A rattle while the tiles tumble.
  for(let k = 0; k < 9; k++) beep(180 + Math.random() * 260, 0.04, 'square', 0.04, k * 0.09);
  const total = TURN_S + (bonus ? BONUS_S : 0);
  el('shakeTimeDisplay').textContent = String(total);
  setTimerFill(el('shakeTimerFill'), 1);
  shakeTimeout = setTimeout(() => { shakeTimeout = null; beginPlay(total); }, SHAKE_MS);
}

function beginPlay(total){
  if(!state.shakeRoundActive) return;
  locked = false;
  el('shakeTray').classList.remove('shaking');
  for(const t of tileEls()) t.classList.remove('drop');
  startGameMusic('shake');
  sfxRisingChime([523, 659, 784, 1047]);
  endAt = performance.now() + total * 1000;
  const updateTimerHud = createTimerHud(el('shakeTimeDisplay'), el('shakeTimerFill'), total);
  function tick(now){
    noteFrame();
    const left = Math.max(0, (endAt - now) / 1000);
    updateTimerHud(left);
    if(left <= 0){ finishShakeRound(); return; }
    state.shakeRoundRAF = requestAnimationFrame(tick);
  }
  state.shakeRoundRAF = requestAnimationFrame(tick);
}

/* =========================================================
   DRAWING
========================================================= */
function renderTiles(drop){
  const cells = grid ? grid.cells : null;
  el('shakeGrid').innerHTML = Array.from({ length: SIZE * SIZE }, (_, i) => {
    const text = cells ? tileText(cells[i]) : '?';
    const c = TILE_COLORS[(i * 5 + 3) % TILE_COLORS.length];
    const d = drop ? `--d:${Math.round(i * 38 + Math.random() * 140)}ms;--r:${Math.round((Math.random() - 0.5) * 140)}deg;` : '';
    return `<button type="button" class="shake-tile${drop ? ' drop' : ''}${text.length > 1 ? ' qu' : ''}" data-i="${i}" style="--c:${c};${d}" aria-label="${text}" tabindex="-1"><span>${text}</span></button>`;
  }).join('');
}

function tileEls(){ return el('shakeGrid').children; }

function renderPath(){
  const tiles = tileEls();
  for(let i = 0; i < tiles.length; i++){
    tiles[i].classList.toggle('on', path.includes(i));
    tiles[i].classList.toggle('last', path[path.length - 1] === i);
  }
  el('shakePathLine').setAttribute('points', path.map(i => `${(i % SIZE) * 100 + 50},${Math.floor(i / SIZE) * 100 + 50}`).join(' '));
}

const pathWord = () => grid ? path.map(i => grid.cells[i]).join('') : '';

function renderWord(message, kind){
  const box = el('shakeWord');
  if(message){
    box.className = `shake-word msg ${kind || ''}`;
    box.textContent = message;
    return;
  }
  const w = pathWord();
  box.className = 'shake-word';
  box.innerHTML = w
    ? [...w.toUpperCase()].map(ch => `<span class="shake-word-l">${ch}</span>`).join('')
    : `<span class="shake-word-hint">${locked ? '' : 'Drag across touching letters'}</span>`;
}

function renderFound(){
  el('shakeCount').textContent = String(found.length);
  el('shakeFound').innerHTML = found.slice().reverse().map(w =>
    `<li class="shake-chip${isLessonWord(w) ? ' lesson' : ''}${w.length >= 5 ? ' long' : ''}">${escapeHtml(w.toUpperCase())}<b>+${pointsFor(w) + (isLessonWord(w) ? LESSON_BONUS : 0)}</b></li>`).join('');
}

function renderLessonLine(){
  const line = el('shakeLesson');
  if(!grid || !grid.lessonWord){ line.classList.add('hidden'); return; }
  line.classList.remove('hidden');
  const got = found.includes(grid.lessonWord);
  line.classList.toggle('got', got);
  line.innerHTML = got
    ? `★ Lesson word found: <b>${escapeHtml(grid.lessonWord.toUpperCase())}</b>`
    : `★ A lesson word is hidden here: <b>${grid.lessonWord.length} letters</b> (+${LESSON_BONUS})`;
}

let bannerTimer = null;
function showBanner(text, kind, ms = 1200){
  const b = el('shakeBanner');
  b.textContent = text;
  b.className = `shake-banner ${kind || ''}`;
  b.getAnimations().forEach(a => a.cancel());
  b.animate([{ opacity: 0, transform: 'translate(-50%, -50%) scale(.5)' }, { opacity: 1, transform: 'translate(-50%, -50%) scale(1.08)', offset: 0.6 }, { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }],
    { duration: 380, easing: 'ease-out' });
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.add('hidden'), ms);
}

// Small DOM confetti, one-off, transform and opacity only.
function confetti(n){
  const tray = el('shakeTray');
  const count = isLowQuality() ? Math.ceil(n / 3) : n;
  for(let k = 0; k < count; k++){
    const p = document.createElement('i');
    p.className = 'shake-confetti';
    p.style.background = TILE_COLORS[k % TILE_COLORS.length];
    tray.appendChild(p);
    const a = Math.random() * Math.PI * 2, d = 140 + Math.random() * 220;
    p.animate([
      { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d - 60}px)) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 }
    ], { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => p.remove();
  }
}

// "+3" rising from the middle of the word's last tile.
function floatPoints(text, tileIndex, gold){
  const tile = tileEls()[tileIndex];
  if(!tile) return;
  const f = document.createElement('span');
  f.className = `shake-float${gold ? ' gold' : ''}`;
  f.textContent = text;
  f.style.left = `${(tileIndex % SIZE) * 25 + 12.5}%`;
  f.style.top = `${Math.floor(tileIndex / SIZE) * 25 + 12.5}%`;
  el('shakeTray').appendChild(f);
  f.animate([
    { transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 },
    { transform: 'translate(-50%, -110%) scale(1.15)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%, -260%) scale(1)', opacity: 0 }
  ], { duration: 1100, easing: 'ease-out' }).onfinish = () => f.remove();
}

/* =========================================================
   MAKING WORDS
========================================================= */
function addTile(i){
  path.push(i);
  beep(440 + path.length * 70, 0.05, 'triangle', 0.08);
  const t = tileEls()[i];
  if(t) t.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18) rotate(-4deg)' }, { transform: 'scale(1.06)' }], { duration: 180, easing: 'ease-out' });
  renderPath();
  renderWord();
}
function clearPath(){
  path = [];
  renderPath();
  renderWord();
}

function submit(){
  if(locked || !path.length) return;
  const w = pathWord();
  const tiles = path.slice();
  if(w.length < MIN_LEN){
    renderWord('Too short! 3 letters or more', 'bad');
    nope();
  } else if(found.includes(w)){
    renderWord(`Already found: ${w.toUpperCase()}`, 'bad');
    nope();
  } else if(isWord(w)){
    found.push(w);
    const lesson = isLessonWord(w);
    const pts = pointsFor(w) + (lesson ? LESSON_BONUS : 0);
    state.shakeScore += pts;
    el('shakeScoreDisplay').textContent = String(state.shakeScore);
    el('shakeScoreDisplay').animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 300 });
    renderFound();
    renderLessonLine();
    // Each tile jumps in turn, then the points rise.
    tiles.forEach((i, k) => {
      const t = tileEls()[i];
      if(t) t.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-22%) scale(1.12)' }, { transform: 'translateY(0) scale(1)' }],
        { duration: 320, delay: k * 55, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    });
    floatPoints(`+${pts}`, tiles[tiles.length - 1], lesson);
    sfxRisingChime(w.length >= 5 ? [523, 659, 784, 1047, 1319] : [659, 784, 988]);
    if(lesson){
      showBanner(`LESSON WORD! ${w.toUpperCase()} +${LESSON_BONUS}`, 'gold', 1500);
      confetti(26);
    } else if(w.length >= 5){
      showBanner(PRAISE[Math.min(8, w.length)], 'go', 900);
      confetti(w.length >= 6 ? 22 : 12);
    }
    path = [];
    renderPath();
    renderWord(`${w.toUpperCase()} +${pts}`, 'good');
    return;
  } else {
    renderWord(`${w.toUpperCase()}? Not a word`, 'bad');
    nope();
  }
  path = [];
  renderPath();
}

function nope(){
  sfxIncorrect();
  el('shakeTray').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(0)' }], { duration: 300 });
}

/* ---- Pointer: drag a chain, or tap tile by tile ---- */
let dragging = false, moved = false;
function tileAt(e, inner){
  const r = el('shakeGrid').getBoundingClientRect();
  const cw = r.width / SIZE, ch = r.height / SIZE;
  const fx = (e.clientX - r.left) / cw, fy = (e.clientY - r.top) / ch;
  const c = Math.floor(fx), row = Math.floor(fy);
  if(c < 0 || c >= SIZE || row < 0 || row >= SIZE) return null;
  // Moving across, only the middle of a tile counts, so a diagonal
  // doesn't catch the tiles beside it.
  if(inner){
    const dx = fx - c - 0.5, dy = fy - row - 0.5;
    if(dx * dx + dy * dy > 0.4 * 0.4) return null;
  }
  return row * SIZE + c;
}

el('shakeGrid').addEventListener('pointerdown', (e) => {
  if(locked || !state.shakeRoundActive) return;
  const i = tileAt(e, false);
  if(i == null) return;
  e.preventDefault();
  const last = path[path.length - 1];
  if(path.length && i === last){ submit(); return; }
  if(path.length >= 2 && i === path[path.length - 2]){ path.pop(); renderPath(); renderWord(); }
  else if(path.length && !path.includes(i) && touching(last, i)) addTile(i);
  else { path = []; addTile(i); }
  dragging = true;
  moved = false;
  try { el('shakeGrid').setPointerCapture(e.pointerId); } catch(err){ /* fine */ }
});
el('shakeGrid').addEventListener('pointermove', (e) => {
  if(!dragging || locked) return;
  const i = tileAt(e, true);
  if(i == null || !path.length) return;
  const last = path[path.length - 1];
  if(i === last) return;
  if(path.length >= 2 && i === path[path.length - 2]){ path.pop(); moved = true; renderPath(); renderWord(); return; }
  if(!path.includes(i) && touching(last, i)){ addTile(i); moved = true; }
});
function endDrag(){
  if(!dragging) return;
  dragging = false;
  if(moved && path.length > 1) submit();
}
el('shakeGrid').addEventListener('pointerup', endDrag);
el('shakeGrid').addEventListener('pointercancel', () => { dragging = false; });

el('shakeCheckBtn').addEventListener('click', () => submit());
el('shakeClearBtn').addEventListener('click', () => { if(!locked) clearPath(); });

/* ---- Keyboard: type the word, Enter to check ---- */
window.addEventListener('keydown', (e) => {
  if(locked || !state.shakeRoundActive || e.ctrlKey || e.metaKey || e.altKey) return;
  if(!el('stage33') || el('stage33').classList.contains('hidden')) return;
  if(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = e.key;
  if(k === 'Enter'){ e.preventDefault(); submit(); return; }
  if(k === 'Escape'){ e.preventDefault(); clearPath(); return; }
  if(k === 'Backspace'){ e.preventDefault(); if(path.length){ path.pop(); renderPath(); renderWord(); } return; }
  if(!/^[a-zA-Z]$/.test(k)) return;
  e.preventDefault();
  let letter = k.toLowerCase();
  if(letter === 'u' && grid.cells[path[path.length - 1]] === 'qu') return;   // the u of "qu" is on its tile
  if(letter === 'q') letter = 'qu';
  const want = pathWord() + letter;
  // Keep the chain so far if it still works; otherwise find any chain.
  const last = path[path.length - 1];
  const next = path.length
    ? [...Array(SIZE * SIZE).keys()].find(i => !path.includes(i) && touching(last, i) && grid.cells[i] === letter)
    : undefined;
  if(next != null){ addTile(next); return; }
  const p = findPath(grid.cells, want);
  if(p){
    path = p.slice(0, -1);
    addTile(p[p.length - 1]);
  } else {
    beep(160, 0.08, 'square', 0.05);
    el('shakeWord').animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 160 });
  }
});

/* =========================================================
   BETWEEN TURNS
========================================================= */
// Before the first turn: a tray of "?" tiles, waiting for a shake.
function renderIdle(){
  grid = null;
  path = [];
  found = [];
  locked = true;
  renderTiles(false);
  renderPath();
  renderWord();
  el('shakeWord').innerHTML = '<span class="shake-word-hint">Ready to shake?</span>';
  renderFound();
  el('shakeLesson').classList.add('hidden');
  el('shakeMissed').classList.add('hidden');
}

// After a turn: the best words this grid had that nobody found.
function renderMissed(){
  if(!grid) return;
  const missed = grid.words.filter(w => !found.includes(w) && (isCommon(w) || isLessonWord(w))).slice(0, 10);
  const box = el('shakeMissed');
  box.classList.remove('hidden');
  box.innerHTML = `
    <p class="shake-missed-head">This tray had <b>${grid.words.length}</b> words! Some you missed:</p>
    <ul class="shake-missed-list">${missed.map(w => `<li${isLessonWord(w) ? ' class="lesson"' : ''}>${escapeHtml(w.toUpperCase())}</li>`).join('') || '<li>None! You found them all!</li>'}</ul>`;
}

/* =========================================================
   END OF A TURN / THE GAME
========================================================= */
export function cancelShakeRound(){
  if(state.shakeRoundRAF) cancelAnimationFrame(state.shakeRoundRAF);
  state.shakeRoundRAF = null;
  clearTimeout(shakeTimeout);
  shakeTimeout = null;
  dragging = false;
  if(state.shakeRoundActive){
    state.shakeRoundActive = false;
    locked = true;
    const area = el('shakePlayArea');
    if(area) area.classList.add('idle');
    el('shakeHint').classList.add('hidden');
    el('shakeTray').classList.remove('shaking');
    el('shakeBeginTurnBtn').disabled = false;
    renderIdle();
  }
}

function finishShakeRound(){
  state.shakeRoundActive = false;
  clearTimeout(bannerTimer);
  el('shakeBanner').classList.add('hidden');
  state.shakeRoundRAF = null;
  locked = true;
  dragging = false;
  path = [];
  renderPath();
  renderWord('TIME!', 'time');
  sfxTimeUp();
  el('shakeHint').classList.add('hidden');
  el('shakePlayArea').classList.add('idle', 'over');
  renderMissed();
  const team = state.shakeTeams[state.shakeCurrentTeam];
  team.total += state.shakeScore;
  state.shakeTurnsPlayed++;
  renderShakeScoreboard();

  showTurnResultModal('shakeNextTeamBtn', { teams: state.shakeTeams, currentTeamIndex: state.shakeCurrentTeam }).then(() => {
    if(state.shakeTurnsPlayed >= gameTurns('shake')){ endShakeGame(); return; }
    state.shakeCurrentTeam = (state.shakeCurrentTeam + 1) % state.shakeTeams.length;
    renderShakeScoreboard();
    renderShakeTurnBanner();
    el('shakeBeginTurnBtn').disabled = false;
    el('shakeTimeDisplay').textContent = '--';
    setTimerFill(el('shakeTimerFill'), 1);
  });
}

function endShakeGame(){
  const winnerText = finishTeamGame({ prefix: 'shake', teams: state.shakeTeams, hasTimerHud: true, setPlayAreaIdle: true });
  el('shakeTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* =========================================================
   TEST HOOKS (nothing in the app calls these)
========================================================= */
export function debugShakeInternals(){
  return {
    active: state.shakeRoundActive, locked,
    cells: grid ? grid.cells.slice() : [],
    words: grid ? grid.words.slice() : [],
    lessonWord: grid ? grid.lessonWord : null,
    found: found.slice(), path: path.slice(), score: state.shakeScore
  };
}
export function debugShakeSkip(ms){ endAt -= ms; }

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'shake',
  endGame: endShakeGame,
  getTeams: () => state.shakeTeams,
  renderScoreboard: renderShakeScoreboard,
  cancelRound: cancelShakeRound,
  afterPlayAgain: () => { el('shakePlayArea').classList.remove('over'); renderIdle(); }
});

el('shakeBackBtn').addEventListener('click', () => goToStage(32));
// A "Next" button's handler lives in the file for the stage it goes TO.
el('beeNextStageBtn').addEventListener('click', () => goToStage(33));
