import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { beep, sfxRisingChime, sfxIncorrect, sfxTimeUp } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { WORDSEARCH_WORDS } from '../content/wordsearch.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { createTimerHud, setTimerFill } from '../hud.js';
import { isLowQuality, noteFrame } from '../quality.js';
import { startGameMusic } from '../music.js';
import { escapeHtml } from '../utils.js';
import { MIN_LEN, LESSON_BONUS, loadDictionary, setExtraWords, isWord, isLessonWord, isBlockedWord, pointsFor } from '../wordShakeGrid.js';

/* =========================================================
   STAGE 40 — WORD SNAKE (added 2026-12-08)
   "Get creative and design a new word game."

   A word chain that grows into a snake across the board. The snake
   starts as one of the lesson's words. On a team's turn (45 seconds)
   it adds as many words as it can: each must START with the snake's
   LAST letter (SNAKE -> EGG -> GREEN -> NOODLE ...). The snake grows by
   the new word, in the team's colour, and the next team carries on from
   where it ends, so every team plays the same snake.
   - Longer words score more (Word Shake's points: 3 letters 1, 4 = 2,
     5 = 3, 6 = 5, 7 = 7, 8 = 10); a lesson word is +5 more.
   - A word can only be used once in the whole game.
   - A hard letter (X, Q, Z...)? "New letter" once a turn gives an easy
     one instead.
   - The dictionary is Word Shake's (js/wordShakeGrid.js): real words
     only, rude words never.

   All DOM: letter tiles that pop in with one-off Web Animations. A
   requestAnimationFrame loop runs only for the turn's timer.
========================================================= */
const TURN_S = 45;
const EASY = 'SBCTPMFDRHWLG';
const el = (id) => document.getElementById(id);
const esc = escapeHtml;

/* =========================================================
   SETUP / TEAMS
========================================================= */
let snakeRowColors = [];

renderGameIntro('snakeSetup', {
  prefix: 'snake',
  title: 'Word Snake',
  steps: [
    'The snake starts with a word from the lesson. Look at its LAST letter.',
    'Your team has 45 seconds: say a word that STARTS with that letter, type it and press Enter. The snake grows!',
    'Keep going: every new word starts with the last letter of the one before. The next team carries on the same snake.'
  ],
  scoring: [
    { swatch: '<span class="snake-legend">EGG</span>', label: '3 letters', points: '+1' },
    { swatch: '<span class="snake-legend">GREEN</span>', label: '5 letters (6: +5, 7: +7, 8: +10)', points: '+3', tone: 'bonus' },
    { swatch: '<span class="snake-legend gold">★</span>', label: 'A word from the lesson', points: '+5 more', tone: 'bonus' }
  ],
  tip: 'Each word once in the game. Stuck on an X? Use NEW LETTER (once a turn).'
});

export function renderSnakeTeamInputs(count){
  renderTeamSetupRows('snakeTeamInputs', 'snakeAddTeamBtn', count, snakeRowColors, renderSnakeTeamInputs);
}
renderSnakeTeamInputs(2);
wireAddTeamButton('snakeTeamInputs', 'snakeAddTeamBtn', renderSnakeTeamInputs);

el('snakeStartBtn').addEventListener('click', () => {
  loadDictionary().catch(() => {});
  state.snakeTeams = readTeamsFromSetup('snake', snakeRowColors);
  state.snakeCurrentTeam = 0;
  state.snakeTurnsPlayed = 0;
  beginRounds('snake', state.snakeTeams.length);
  showGameScreen('snake');
  newSnake();
  renderSnakeScoreboard();
  renderSnakeTurnBanner();
  renderAll();
});

function renderSnakeScoreboard(){ renderTeamScoreboard('snakeTeamList', state.snakeTeams, state.snakeCurrentTeam); }
function renderSnakeTurnBanner(){ renderTurnBanner('snake', state.snakeTeams[state.snakeCurrentTeam], state.snakeTurnsPlayed + 1); }

export function ensureSnakeLayout(){
  loadDictionary().catch(() => {});
  if(state.snakeTeams.length) drawSnake();
}

/* =========================================================
   THE SNAKE
   `tiles`: one { ch, color, start } a letter, in order. A new word
   shares its first letter with the snake's last, so it adds the rest;
   after a New letter it adds the whole word (with a gap tile).
========================================================= */
let tiles = [];
let used = new Set();     // every word in the game
let need = '';            // the letter the next word starts with
let turnWords = [];       // this turn's words
let jumped = false;       // New letter used this turn
let endAt = 0;
let locked = true;
let hurry = false;        // the last 10 seconds

function lessonWords(){ return WORDSEARCH_WORDS.map(w => String(w).toLowerCase()).filter(w => /^[a-z]{3,10}$/.test(w)); }

function newSnake(){
  const words = lessonWords();
  const start = words.length ? words[Math.floor(Math.random() * words.length)] : 'snake';
  tiles = [...start.toUpperCase()].map((ch, i) => ({ ch, color: '#2FA866', start: i === 0 }));
  used = new Set([start]);
  need = start[start.length - 1].toUpperCase();
  turnWords = [];
}

// Lay the tiles out like a snake: rows left to right, then right to
// left. The tile size shrinks as the snake grows; past the smallest
// size the oldest tiles slide off the start (the tail).
function drawSnake(newFrom = -1){
  const board = el('snakeBoard');
  if(!board || !board.clientWidth) return;
  const W = board.clientWidth, H = board.clientHeight;
  const n = Math.max(tiles.length + 1, 8);
  let size = Math.floor(Math.sqrt((W * H) / (n * 1.25)));
  size = Math.max(34, Math.min(110, size));
  const cols = Math.max(4, Math.floor(W / size));
  const rows = Math.max(1, Math.floor(H / size));
  const show = Math.min(tiles.length, cols * rows);
  const from = tiles.length - show;
  const rowsHtml = [];
  for(let r = 0; r * cols < show; r++){
    const cells = [];
    for(let c = 0; c < cols; c++){
      const k = from + r * cols + c;
      if(k >= tiles.length) break;
      const t = tiles[k];
      const head = k === tiles.length - 1;
      const cls = ['snake-tile'];
      if(head) cls.push('head');
      if(t.start) cls.push('start');
      if(t.gap) cls.push('gap');
      if(t.alt) cls.push('alt');
      if(k === from && from > 0) cls.push('tail');
      if(k >= newFrom && newFrom >= 0) cls.push('new');
      cells.push(`<span class="${cls.join(' ')}" style="--c:${t.color};--d:${Math.max(0, k - newFrom) * 70}ms;--i:${k}">${t.gap ? '' : t.ch}${head ? '<i class="snake-tongue"></i>' : ''}</span>`);
    }
    rowsHtml.push(`<div class="snake-row${r % 2 ? ' back' : ''}">${cells.join('')}</div>`);
  }
  board.style.setProperty('--tile', `${size}px`);
  board.style.setProperty('--cols', String(cols));
  board.innerHTML = rowsHtml.join('');
}

function renderNeed(){
  el('snakeNeed').textContent = need;
  el('snakeNeed').animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 340, easing: 'ease-out' });
  el('snakeInput').placeholder = locked ? '' : `${need}...`;
}

function renderTurnWords(){
  el('snakeCount').textContent = String(turnWords.length);
  el('snakeWords').innerHTML = turnWords.slice().reverse().map(w =>
    `<li class="snake-chip${isLessonWord(w) ? ' lesson' : ''}">${esc(w.toUpperCase())}<b>+${pointsFor(w) + (isLessonWord(w) ? LESSON_BONUS : 0)}</b></li>`).join('');
}

function renderAll(){
  drawSnake();
  renderNeed();
  renderTurnWords();
  el('snakeInput').value = '';
  el('snakeInput').disabled = locked;
  el('snakeAddBtn').disabled = locked;
  el('snakeJumpBtn').disabled = locked || jumped;
}

function setMessage(text, kind){
  const m = el('snakeMessage');
  m.textContent = text;
  m.className = `snake-message ${kind || ''}`;
}

/* =========================================================
   THE TURN
========================================================= */
el('snakeBeginTurnBtn').addEventListener('click', async () => {
  const btn = el('snakeBeginTurnBtn');
  btn.disabled = true;
  try{
    await loadDictionary();
  }catch(e){
    setMessage('Couldn’t load the word list. Check the internet and try again.', 'bad');
    btn.disabled = false;
    return;
  }
  if(el('snakeGame').classList.contains('hidden')) return;
  startSnakeRound();
});

function startSnakeRound(){
  cancelSnakeRound();
  setExtraWords(WORDSEARCH_WORDS);
  turnWords = [];
  jumped = false;
  locked = false;
  state.snakeScore = 0;
  state.snakeRoundActive = true;
  el('snakeScoreDisplay').textContent = '0';
  el('snakePlayArea').classList.remove('idle', 'over');
  el('snakeHint').classList.remove('hidden');
  renderAll();
  setMessage(`A word that starts with ${need}!`, '');
  el('snakeInput').focus({ preventScroll: true });
  startGameMusic('snake');
  sfxRisingChime([523, 659, 784]);
  endAt = performance.now() + TURN_S * 1000;
  hurry = false;
  el('snakePlayArea').classList.remove('hurry');
  const hud = createTimerHud(el('snakeTimeDisplay'), el('snakeTimerFill'), TURN_S);
  function tick(now){
    noteFrame();
    const left = Math.max(0, (endAt - now) / 1000);
    hud(left);
    if(left <= 10 && !hurry){ hurry = true; el('snakePlayArea').classList.add('hurry'); }
    if(left <= 0){ finishSnakeRound(); return; }
    state.snakeRoundRAF = requestAnimationFrame(tick);
  }
  state.snakeRoundRAF = requestAnimationFrame(tick);
}

export function trySnakeWord(raw){
  if(locked || !state.snakeRoundActive) return false;
  const w = String(raw || '').trim().toLowerCase();
  if(!w) return false;
  let bad = '';
  if(!/^[a-z]+$/.test(w)) bad = 'One word, letters only';
  else if(w[0] !== need.toLowerCase()) bad = `It must start with ${need}!`;
  else if(w.length < MIN_LEN) bad = '3 letters or more';
  else if(isBlockedWord(w)) bad = 'Try another word!';
  else if(used.has(w)) bad = `${w.toUpperCase()} is already in the snake`;
  else if(!isWord(w)) bad = `${w.toUpperCase()}? Not in our word list`;
  if(bad){
    setMessage(bad, 'bad');
    sfxIncorrect();
    el('snakeInput').animate([{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 220 });
    return false;
  }
  used.add(w);
  turnWords.push(w);
  const team = state.snakeTeams[state.snakeCurrentTeam];
  const color = team ? team.color : '#3A86FF';
  const from = tiles.length;
  const letters = [...w.toUpperCase()];
  // The first letter is the snake's last, unless New letter was used.
  const shared = tiles.length && tiles[tiles.length - 1].ch === letters[0] && !tiles[tiles.length - 1].gap;
  if(!shared) tiles.push({ ch: '', color: '#C9D1D9', gap: true });
  const alt = used.size % 2 === 0;   // every other word a lighter shade
  letters.slice(shared ? 1 : 0).forEach((ch, i) => tiles.push({ ch, color, alt, start: !shared && i === 0 }));
  need = letters[letters.length - 1];
  const lesson = isLessonWord(w);
  const pts = pointsFor(w) + (lesson ? LESSON_BONUS : 0);
  state.snakeScore += pts;
  el('snakeScoreDisplay').textContent = String(state.snakeScore);
  el('snakeScoreDisplay').animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 300 });
  drawSnake(from);
  renderNeed();
  renderTurnWords();
  el('snakeInput').value = '';
  setMessage(lesson ? `LESSON WORD! ${w.toUpperCase()} +${pts}` : `${w.toUpperCase()} +${pts}  Now: ${need}...`, lesson ? 'gold' : 'good');
  sfxRisingChime(w.length >= 6 ? [523, 659, 784, 1047, 1319] : [659, 784, 988]);
  celebrate(pts, lesson, w.length);
  return true;
}

/* ---- A word added: "+3" over the head; for a long word or a lesson
   word a banner and a burst of leaves too, and the snake wiggles. All
   one-off Web Animations on a few elements, removed when done. */
const LEAVES = ['#2FA866', '#7CC25E', '#FFD23F', '#FF8FB1', '#8EC5FF'];
const PRAISE = { 6: 'SSSUPER!', 7: 'SSSENSATIONAL!', 8: 'SSSPECTACULAR!' };
function celebrate(pts, lesson, len){
  const area = el('snakePlayArea');
  const headEl = el('snakeBoard').querySelector('.snake-tile.head');
  if(!area || !headEl) return;
  const a = area.getBoundingClientRect(), h = headEl.getBoundingClientRect();
  const x = h.left - a.left + h.width / 2, y = h.top - a.top + h.height / 2;
  const float = document.createElement('span');
  float.className = `snake-float${lesson ? ' gold' : ''}`;
  float.textContent = `+${pts}`;
  float.style.left = `${x}px`; float.style.top = `${y}px`;
  area.appendChild(float);
  float.animate([{ transform: 'translate(-50%, -50%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%, -150%) scale(1.15)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%, -260%) scale(1)', opacity: 0 }],
    { duration: 1000, easing: 'ease-out' }).finished.then(() => float.remove(), () => float.remove());
  headEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3, .8)' }, { transform: 'scale(.9, 1.15)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
  if(!(lesson || len >= 6) || isLowQuality()) return;
  const banner = document.createElement('div');
  banner.className = `snake-banner${lesson ? ' gold' : ''}`;
  banner.textContent = lesson ? 'LESSON WORD!' : (PRAISE[Math.min(len, 8)] || 'SSSUPER!');
  area.appendChild(banner);
  banner.animate([{ transform: 'translate(-50%, -50%) scale(.3) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1.1) rotate(2deg)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%, -50%) scale(1) rotate(0)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%, -70%) scale(.9)', opacity: 0 }],
    { duration: 1300, easing: 'ease-out' }).finished.then(() => banner.remove(), () => banner.remove());
  for(let k = 0; k < 14; k++){
    const leaf = document.createElement('i');
    leaf.className = 'snake-leaf';
    leaf.style.left = `${x}px`; leaf.style.top = `${y}px`; leaf.style.background = LEAVES[k % LEAVES.length];
    area.appendChild(leaf);
    const ang = (k / 14) * Math.PI * 2 + Math.random() * 0.4, dist = 70 + Math.random() * 90;
    leaf.animate([{ transform: 'translate(-50%, -50%) rotate(0) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist + 40}px)) rotate(${200 + Math.random() * 300}deg) scale(.6)`, opacity: 0 }],
      { duration: 900 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.4,1)' }).finished.then(() => leaf.remove(), () => leaf.remove());
  }
  el('snakeBoard').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-1deg)' }, { transform: 'rotate(1deg)' }, { transform: 'rotate(0)' }], { duration: 420 });
}

el('snakeAddBtn').addEventListener('click', () => { trySnakeWord(el('snakeInput').value); el('snakeInput').focus({ preventScroll: true }); });
el('snakeInput').addEventListener('keydown', (e) => {
  if(e.key === 'Enter'){ e.preventDefault(); trySnakeWord(el('snakeInput').value); }
});
// New letter: once a turn, an easy letter in place of a hard one.
el('snakeJumpBtn').addEventListener('click', () => {
  if(locked || jumped) return;
  jumped = true;
  const choices = [...EASY].filter(c => c !== need);
  need = choices[Math.floor(Math.random() * choices.length)];
  el('snakeJumpBtn').disabled = true;
  renderNeed();
  setMessage(`New letter: ${need}`, '');
  for(let k = 0; k < 4; k++) beep(300 + k * 120, 0.05, 'triangle', 0.06, k * 0.06);
});

/* =========================================================
   END OF A TURN / THE GAME
========================================================= */
export function cancelSnakeRound(){
  if(state.snakeRoundRAF) cancelAnimationFrame(state.snakeRoundRAF);
  state.snakeRoundRAF = null;
  if(state.snakeRoundActive){
    state.snakeRoundActive = false;
    locked = true;
    const area = el('snakePlayArea');
    if(area){ area.classList.add('idle'); area.classList.remove('hurry'); }
    el('snakeHint').classList.add('hidden');
    el('snakeBeginTurnBtn').disabled = false;
    renderAll();
  }
}

function finishSnakeRound(){
  state.snakeRoundActive = false;
  state.snakeRoundRAF = null;
  locked = true;
  sfxTimeUp();
  setMessage(`TIME! ${turnWords.length} word${turnWords.length === 1 ? '' : 's'}`, 'time');
  el('snakeHint').classList.add('hidden');
  el('snakePlayArea').classList.remove('hurry');
  el('snakePlayArea').classList.add('idle', 'over');
  renderAll();
  const team = state.snakeTeams[state.snakeCurrentTeam];
  team.total += state.snakeScore;
  state.snakeTurnsPlayed++;
  renderSnakeScoreboard();

  showTurnResultModal('snakeNextTeamBtn', { teams: state.snakeTeams, currentTeamIndex: state.snakeCurrentTeam }).then(() => {
    if(state.snakeTurnsPlayed >= gameTurns('snake')){ endSnakeGame(); return; }
    state.snakeCurrentTeam = (state.snakeCurrentTeam + 1) % state.snakeTeams.length;
    turnWords = [];
    renderSnakeScoreboard();
    renderSnakeTurnBanner();
    renderTurnWords();
    setMessage(`Next: a word that starts with ${need}`, '');
    el('snakeBeginTurnBtn').disabled = false;
    el('snakeTimeDisplay').textContent = '--';
    setTimerFill(el('snakeTimerFill'), 1);
  });
}

function endSnakeGame(){
  const winnerText = finishTeamGame({ prefix: 'snake', teams: state.snakeTeams, hasTimerHud: true, setPlayAreaIdle: true });
  el('snakeTurnBanner').innerHTML = `All done — ${winnerText}`;
}

window.addEventListener('resize', () => { if(!el('stage40').classList.contains('hidden') && state.snakeTeams.length) drawSnake(); });

/* =========================================================
   TEST HOOKS (nothing in the app calls these)
========================================================= */
export function debugSnakeInternals(){
  return { active: state.snakeRoundActive, locked, need, tiles: tiles.map(t => t.ch).join(''), used: [...used], turnWords: turnWords.slice(), score: state.snakeScore };
}
export function debugSnakeSkip(ms){ endAt -= ms; }

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'snake',
  endGame: endSnakeGame,
  getTeams: () => state.snakeTeams,
  renderScoreboard: renderSnakeScoreboard,
  cancelRound: cancelSnakeRound,
  afterPlayAgain: () => { el('snakePlayArea').classList.remove('over'); newSnake(); renderAll(); setMessage('', ''); }
});

// Back / Next by the track (js/track.js): a step of one from 40 goes to
// the track's neighbours (Word Race before, Quiz Show after).
el('snakeBackBtn').addEventListener('click', () => goToStage(39));
el('snakeNextStageBtn').addEventListener('click', () => goToStage(41));
