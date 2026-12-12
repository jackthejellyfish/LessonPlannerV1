import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, roundsOf, renderRoundBox } from '../gameRounds.js';
import { beep, sfxRisingChime, sfxCountdownTick, sfxTimeUp, sfxCorrect } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard, teamColorVars } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { ZOMBIE_QUESTIONS, bankOf } from '../content/stage17-zombies.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen } from '../teamGameFlow.js';
import { fairPoints } from '../fairTeams.js';
import { createTimerHud, setTimerFill } from '../hud.js';
import { burstFromElement } from '../particles.js';
import { startGameMusic, stopGameMusic } from '../music.js';
import { escapeHtml, shuffle } from '../utils.js';
import { PICTURES } from '../drawPictures.js';
import { questionMode } from '../questionMode.js';

/* =========================================================
   STAGE 43 — DRAW IT! (added 2026-12-08)
   "Students are given whiteboards and have 20 seconds to draw the
   picture on the board. The game should generate a simple, easily
   drawn image with a 20 second countdown. After the round each team
   answers a question, and the team with the best picture wins the
   round, then the next round."

   A round is for every team at once:
   1. Show the picture: 3, 2, 1, then a new simple line picture
      (js/drawPictures.js) and 20 seconds. Everybody copies it.
   2. Pens down. The teacher taps the team with the best picture: +3
      (several for a tie, or nobody).
   3. Then each team answers a question in turn: right +1.
   Reordered 2026-12-11 ("they draw, then see questions, then judge the
   drawing: it feels a little janky"): the picture is judged while the
   boards are still up, and the questions come after the points.
   The rounds picker sets how many pictures. The picture stays up while
   the teacher compares the boards with it.

   No canvas and no loop beyond the countdown: the picture is SVG, its
   strokes appear one after another (opacity and transform only, and
   all at once in lite mode).
========================================================= */
const P = 'draw';
const DRAW_S = 20;
const READY_S = 3;
const RIGHT_PTS = 1;
const WIN_PTS = 3;
const el = (id) => document.getElementById(P + id);

/* ---- Setup ---- */
const rowColors = [];
renderGameIntro(`${P}Setup`, {
  prefix: P,
  title: 'Draw It!',
  steps: [
    'Every team has a whiteboard and a pen. A picture comes up on the board.',
    'You have 20 seconds to copy it! Look carefully: how many windows, petals or balloons?',
    'Pens down! Hold up your boards: the teacher picks the best picture. Then each team answers a question.'
  ],
  scoring: [
    { swatch: '<span class="draw-legend draw-legend-board"></span>', label: 'The best picture', points: `+${WIN_PTS}`, tone: 'bonus' },
    { swatch: '<span class="draw-legend draw-legend-q">?</span>', label: 'A right answer', points: `+${RIGHT_PTS}` }
  ],
  tip: 'Look carefully before you draw: how many? which way? The details win it.'
});
export function renderDrawTeamInputs(count){
  renderTeamSetupRows(`${P}TeamInputs`, `${P}AddTeamBtn`, count, rowColors, renderDrawTeamInputs);
}
renderDrawTeamInputs(2);
wireAddTeamButton(`${P}TeamInputs`, `${P}AddTeamBtn`, renderDrawTeamInputs);

el('StartBtn').addEventListener('click', () => {
  state.drawTeams = readTeamsFromSetup(P, rowColors);
  state.drawRound = 0;
  state.drawQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds(P, state.drawTeams.length));
  state.drawQuestionsAsked = 0;
  state.drawDeck = [];
  showGameScreen(P);
  toIdle();
});

function renderScoreboard(current = -1){ renderTeamScoreboard(`${P}TeamList`, state.drawTeams, current); }
function renderBanner(){
  const n = state.drawRound + 1;
  el('TurnBanner').innerHTML = `<strong>Round ${n}</strong> — everybody draws!`;
  renderRoundBox(P, state.drawRound * state.drawTeams.length + 1);
}

/* ---- The picture ---- */
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function nextPicture(){
  // Every kind once before any comes back, and never the same twice running.
  if(!state.drawDeck.length){
    const last = state.drawLastKind;
    state.drawDeck = shuffle(PICTURES.map((_, i) => i));
    if(state.drawDeck[0] === last) state.drawDeck.push(state.drawDeck.shift());
  }
  const k = state.drawDeck.shift();
  state.drawLastKind = k;
  return PICTURES[k](ri);
}
function pictureSvg(pic){
  return `<svg class="draw-svg" viewBox="-6 -6 212 162" role="img" aria-label="${escapeHtml(pic.name)}">
    ${pic.parts.map((p, i) => `<g class="draw-part" style="--i:${i}">${p}</g>`).join('')}</svg>`;
}

/* ---- Phases ---- */
let token = 0;        // bumps on cancel, so a stale await stops
let timer = null;
let snapshot = null;  // the totals before this round, for a cancel

function setPhase(p){
  state.drawPhase = p;
  el('PlayArea').dataset.phase = p;
  el('PlayArea').classList.toggle('idle', p === 'idle');
}

function toIdle(){
  setPhase('idle');
  renderScoreboard();
  renderBanner();
  el('Board').innerHTML = `<div class="draw-cover"><span class="draw-cover-q">?</span><p>What will you draw?</p></div>`;
  el('Side').innerHTML = `
    <p class="draw-side-title">Round ${state.drawRound + 1}</p>
    <ol class="draw-how"><li>Whiteboards and pens ready!</li><li>Copy the picture: ${DRAW_S} seconds.</li><li>Best picture wins.</li>${questionMode() === 'none' ? '' : '<li>Answer a question.</li>'}</ol>`;
  el('BeginTurnBtn').disabled = false;
  el('TimeDisplay').textContent = String(DRAW_S);
  setTimerFill(el('TimerFill'), 1);
}

el('BeginTurnBtn').addEventListener('click', () => {
  if(state.drawPhase !== 'idle') return;
  el('BeginTurnBtn').disabled = true;
  snapshot = state.drawTeams.map(t => t.total);
  state.drawRight = state.drawTeams.map(() => null);
  state.drawWinners = [];
  state.drawPicture = nextPicture();
  readyCountdown(++token);
});

// 3, 2, 1, then the picture.
function readyCountdown(my){
  setPhase('ready');
  el('Side').innerHTML = '<p class="draw-side-title">Pens ready!</p><p class="draw-side-note">Look at the board.</p>';
  let n = READY_S;
  const show = () => {
    el('Board').innerHTML = `<div class="draw-cover"><span class="draw-count">${n}</span></div>`;
    beep(n > 0 ? 660 : 990, 0.12, 'triangle', 0.12);
  };
  show();
  timer = setInterval(() => {
    if(my !== token){ clearInterval(timer); return; }
    n--;
    if(n > 0){ show(); return; }
    clearInterval(timer);
    timer = null;
    startDrawing(my);
  }, 800);
}

function startDrawing(my){
  setPhase('drawing');
  const pic = state.drawPicture;
  el('Board').innerHTML = `${pictureSvg(pic)}<p class="draw-name">${escapeHtml(pic.name)}</p>`;
  el('Side').innerHTML = `
    <p class="draw-side-title">Draw it!</p>
    <div class="draw-clock" id="drawClock"><b id="drawClockNum">${DRAW_S}</b><span>seconds</span></div>
    <button class="btn btn-ghost draw-stop" id="drawStopBtn" type="button">Pens down now</button>`;
  document.getElementById('drawStopBtn').addEventListener('click', () => { if(my === token && state.drawPhase === 'drawing') pensDown(my); });
  sfxRisingChime([523, 659, 784]);
  startGameMusic(P);
  const hud = createTimerHud(el('TimeDisplay'), el('TimerFill'), DRAW_S);
  const clockNum = document.getElementById('drawClockNum');
  const clock = document.getElementById('drawClock');
  const end = performance.now() + DRAW_S * 1000;
  let lastSec = DRAW_S;
  timer = setInterval(() => {
    if(my !== token){ clearInterval(timer); return; }
    const left = Math.max(0, (end - performance.now()) / 1000);
    hud(left);
    const sec = Math.ceil(left);
    if(sec !== lastSec){
      lastSec = sec;
      clockNum.textContent = String(sec);
      if(sec <= 5 && sec > 0){ sfxCountdownTick(sec); clock.classList.add('hurry'); clock.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); }
    }
    if(left <= 0) pensDown(my);
  }, 100);
}

async function pensDown(my){
  clearInterval(timer);
  timer = null;
  stopGameMusic();
  sfxTimeUp();
  setPhase('down');
  el('TimeDisplay').textContent = '0';
  setTimerFill(el('TimerFill'), 0);
  el('Board').insertAdjacentHTML('beforeend', '<div class="draw-stamp">Pens down!</div>');
  el('Side').innerHTML = '<p class="draw-side-title">Pens down!</p><p class="draw-side-note">Hold up your boards.</p>';
  await wait(1400);
  if(my !== token) return;
  judge(my);
}
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// Each team's question, in team order.
function nextQuestion(){
  if(state.drawQuestionsAsked >= state.drawQuestionOrder.length) state.drawQuestionOrder = state.drawQuestionOrder.concat(pickQuestions(ZOMBIE_QUESTIONS));
  const n = state.drawQuestionsAsked;
  state.drawQuestionsAsked = n + 1;
  return { q: state.drawQuestionOrder[n], n };
}
async function askQuestions(my){
  setPhase('questions');
  for(let i = 0; i < state.drawTeams.length; i++){
    const t = state.drawTeams[i];
    renderScoreboard(i);
    renderSideQuestions(i);
    const { q, n } = nextQuestion();
    const right = await askTeamQuestion(q, bankOf(q), n, { label: `${t.name}'s question` });
    if(my !== token || el('Game').classList.contains('hidden')) return;
    state.drawRight[i] = !!right;
    if(right){ t.total += fairPoints(t, RIGHT_PTS); renderScoreboard(i); }
  }
  renderSideQuestions(-1);
  await wait(900);
  if(my !== token) return;
  endRound(my);
}
function renderSideQuestions(now){
  el('Side').innerHTML = `
    <p class="draw-side-title">Questions</p>
    ${state.drawWinners && state.drawWinners.length ? `<p class="draw-side-note">Best picture: ${state.drawWinners.map(w => escapeHtml(state.drawTeams[w].name)).join(' &amp; ')} +${WIN_PTS}</p>` : ''}
    <ul class="draw-teams">${state.drawTeams.map((t, i) => {
      const r = state.drawRight[i];
      const mark = r === true ? '<span class="draw-mark good">Right +1</span>' : r === false ? '<span class="draw-mark bad">Wrong</span>' : i === now ? '<span class="draw-mark">Answering...</span>' : '';
      return `<li class="draw-team${i === now ? ' now' : ''}" style="${teamColorVars(t.color)}"><i></i><b>${escapeHtml(t.name)}</b>${mark}</li>`;
    }).join('')}</ul>`;
}

// The teacher picks the best picture: one team, or several for a tie
// (2026-12-10: "I should be able to give points to more than one team,
// for example if it's a tie"). Tap each winner, then Give the points.
function judge(my){
  setPhase('judge');
  renderScoreboard();
  el('Side').innerHTML = `
    <p class="draw-side-title">Who drew it best?</p>
    <p class="draw-side-note">Boards up! Compare them with the picture. Tap the winner, or every team in a tie.</p>
    <div class="draw-pick">${state.drawTeams.map((t, i) => `
      <button class="draw-pick-btn" type="button" data-team="${i}" aria-pressed="false" style="${teamColorVars(t.color)}">
        <i></i><b>${escapeHtml(t.name)}</b><span>+${WIN_PTS}</span>
      </button>`).join('')}</div>
    <button class="btn btn-primary draw-award" id="drawAwardBtn" type="button" disabled>Pick the winner</button>
    <button class="btn btn-ghost draw-nobody" type="button">No winner this round</button>`;
  const chosen = () => Array.from(el('Side').querySelectorAll('.draw-pick-btn.chosen')).map(b => Number(b.dataset.team));
  el('Side').onclick = (e) => {
    if(my !== token || state.drawPhase !== 'judge') return;
    const pick = e.target.closest('.draw-pick-btn');
    if(pick){
      if(pick.disabled) return;
      const on = !pick.classList.contains('chosen');
      pick.classList.toggle('chosen', on);
      pick.setAttribute('aria-pressed', String(on));
      const n = chosen().length;
      const award = el('AwardBtn');
      award.disabled = n === 0;
      award.textContent = n === 0 ? 'Pick the winner' : n === 1 ? `Give +${WIN_PTS} points` : `Give +${WIN_PTS} to ${n} teams`;
      return;
    }
    if(e.target.closest('.draw-award')){
      const winners = chosen();
      if(!winners.length) return;
      el('Side').onclick = null;
      win(winners, my);
      return;
    }
    if(e.target.closest('.draw-nobody')){
      el('Side').onclick = null;
      win([], my);
    }
  };
}

async function win(winners, my){
  setPhase('won');
  state.drawWinners = winners;
  if(winners.length){
    for(const i of winners){
      const t = state.drawTeams[i];
      t.total += fairPoints(t, WIN_PTS);
      const btn = el('Side').querySelector(`.draw-pick-btn[data-team="${i}"]`);
      if(btn) burstFromElement(btn, el('PlayArea'), t.color);
    }
    sfxCorrect();
    const first = state.drawTeams[winners[0]];
    const names = winners.map(i => escapeHtml(state.drawTeams[i].name)).join(' &amp; ');
    el('Board').insertAdjacentHTML('beforeend', `<div class="draw-winner" style="${teamColorVars(first.color)}"><span>${winners.length > 1 ? 'A tie!' : 'Best picture'}</span><b>${names}</b><em>+${WIN_PTS}</em></div>`);
    renderScoreboard(winners[0]);
    await wait(1500);
  }
  if(my !== token) return;
  // Then the questions (none when the teacher has them off,
  // js/questionMode.js).
  if(questionMode() === 'none'){ endRound(my); return; }
  askQuestions(my);
}

async function endRound(my){
  const winners = state.drawWinners || [];
  snapshot = null;
  state.drawRound++;
  // The scores, with the winner's pill lit (no pill, with no winner).
  await showTurnResultModal(`${P}NextTeamBtn`, { teams: state.drawTeams, currentTeamIndex: winners.length === 1 ? winners[0] : undefined, fair: false });
  if(my !== token) return;
  if(state.drawRound >= roundsOf(P)){ endGame(); return; }
  toIdle();
}

export function cancelDrawRound(){
  const busy = state.drawPhase && state.drawPhase !== 'idle' && state.drawPhase !== 'over';
  token++;
  clearInterval(timer);
  timer = null;
  el('Side').onclick = null;
  if(!busy) return;
  if(snapshot){ state.drawTeams.forEach((t, i) => { t.total = snapshot[i]; }); snapshot = null; }
  if(state.drawTeams.length) toIdle();
}

function endGame(){
  setPhase('over');
  const winnerText = finishTeamGame({ prefix: P, teams: state.drawTeams, hasTimerHud: true, setPlayAreaIdle: true });
  el('TurnBanner').innerHTML = `All done — ${winnerText}`;
}

wireTeamManagementButtons({
  prefix: P,
  endGame,
  getTeams: () => state.drawTeams,
  renderScoreboard: () => renderScoreboard(),
  cancelRound: cancelDrawRound
});

export function ensureDrawLayout(){ /* DOM only: nothing to size */ }

// Test hooks (nothing in the app calls these).
export function debugDraw(){
  return { phase: state.drawPhase, round: state.drawRound, winners: (state.drawWinners || []).slice(), picture: state.drawPicture ? state.drawPicture.name : null, right: state.drawRight ? state.drawRight.slice() : [], totals: state.drawTeams.map(t => t.total), kinds: PICTURES.length };
}
// Every picture kind, drawn a few times: for checking they're all valid.
export function debugDrawAll(times = 3){
  const out = [];
  for(let k = 0; k < PICTURES.length; k++) for(let n = 0; n < times; n++) out.push(PICTURES[k](ri));
  return out.map(p => ({ name: p.name, parts: p.parts.length, svg: pictureSvg(p) }));
}
export function debugDrawSkip(){
  // Ends the drawing now (as Pens down now does).
  if(state.drawPhase === 'drawing') pensDown(token);
}

document.getElementById('drawBackBtn').addEventListener('click', () => goToStage(42));
document.getElementById('drawNextStageBtn').addEventListener('click', () => goToStage(44));
