/* =========================================================
   CLASS TIMER (2026-12-08, the IELTS section)
   "A simple on-screen timer": a small floating panel, opened from the
   clock button in the top corner (and by Part 2's "1 minute to prepare"
   / "2 minutes to speak"). It doesn't cover the page: the class can
   still see the cue card or the questions, and it can be dragged out of
   the way by its top bar.

   Ticks with setInterval, four times a second, and only touches the
   DOM when the shown second changes: nothing runs every frame, and
   nothing at all while it's paused or closed. The time left is worked
   out from Date.now(), so a slow PC can't make it run late.
========================================================= */
import { beep, ensureAudio } from './audio.js';

const PRESETS = [[30, '30 sec'], [60, '1 min'], [120, '2 min'], [180, '3 min'], [300, '5 min']];
const CLOCK = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg>`;

let panel = null;
let total = 60;        // the length chosen, in seconds
let left = 60;         // seconds left while paused
let endAt = 0;         // when it runs out, while running
let ticker = 0;
let shown = -1;
let label = '';

const el = (id) => document.getElementById(id);
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const running = () => !!ticker;

function build(){
  panel = document.createElement('div');
  panel.className = 'class-timer hidden';
  panel.id = 'classTimer';
  panel.setAttribute('role', 'timer');
  panel.innerHTML = `
    <div class="ct-bar" id="ctBar">
      <span class="ct-label" id="ctLabel">Timer</span>
      <button class="ct-close" id="ctClose" type="button" aria-label="Close the timer">&times;</button>
    </div>
    <div class="ct-face">
      <span class="ct-time" id="ctTime" aria-live="off">1:00</span>
      <div class="ct-track"><div class="ct-fill" id="ctFill"></div></div>
    </div>
    <div class="ct-presets">${PRESETS.map(([s, t]) => `<button type="button" data-secs="${s}">${t}</button>`).join('')}</div>
    <div class="ct-actions">
      <button class="btn btn-primary ct-go" id="ctGo" type="button">Start</button>
      <button class="btn btn-ghost" id="ctReset" type="button">Reset</button>
    </div>`;
  document.body.appendChild(panel);

  panel.querySelector('.ct-presets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-secs]');
    if(b) setTimer(Number(b.dataset.secs), '');
  });
  el('ctGo').addEventListener('click', () => (running() ? pause() : start()));
  el('ctReset').addEventListener('click', () => setTimer(total, label));
  el('ctClose').addEventListener('click', closeClassTimer);
  dragBy(el('ctBar'));
}

// Drag the panel by its top bar (pointer events: mouse, pen or a
// board's touch screen).
function dragBy(handle){
  let sx = 0, sy = 0, ox = 0, oy = 0, id = null;
  handle.addEventListener('pointerdown', (e) => {
    if(e.target.closest('button')) return;
    const r = panel.getBoundingClientRect();
    sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; id = e.pointerId;
    handle.setPointerCapture(id);
  });
  handle.addEventListener('pointermove', (e) => {
    if(e.pointerId !== id) return;
    const x = Math.max(0, Math.min(window.innerWidth - panel.offsetWidth, ox + e.clientX - sx));
    const y = Math.max(0, Math.min(window.innerHeight - panel.offsetHeight, oy + e.clientY - sy));
    panel.style.left = `${x}px`; panel.style.top = `${y}px`; panel.style.right = 'auto';
  });
  const end = (e) => { if(e.pointerId === id) id = null; };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
}

function draw(secs){
  if(secs === shown) return;
  shown = secs;
  el('ctTime').textContent = fmt(secs);
  el('ctFill').style.transform = `scaleX(${total ? secs / total : 0})`;
  panel.classList.toggle('low', secs > 0 && secs <= 10);
  panel.classList.toggle('done', secs === 0);
}
function syncButtons(){
  el('ctGo').textContent = running() ? 'Pause' : left === 0 ? 'Start again' : left < total ? 'Resume' : 'Start';
  el('ctLabel').textContent = label || 'Timer';
  panel.querySelectorAll('[data-secs]').forEach(b => b.classList.toggle('active', Number(b.dataset.secs) === total));
}

function tick(){
  const secs = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  if(secs !== shown && secs > 0 && secs <= 3) beep(660, 0.08, 'sine', 0.08);
  draw(secs);
  if(secs === 0){
    stopTicker();
    left = 0;
    beep(880, 0.25, 'triangle', 0.16);
    beep(660, 0.35, 'triangle', 0.16, 0.28);
    syncButtons();
  }
}
function stopTicker(){ clearInterval(ticker); ticker = 0; }

function start(){
  ensureAudio();
  if(left === 0) left = total;
  endAt = Date.now() + left * 1000;
  stopTicker();
  ticker = setInterval(tick, 250);
  shown = -1;
  tick();
  syncButtons();
}
function pause(){
  left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  stopTicker();
  syncButtons();
}
function setTimer(secs, name){
  stopTicker();
  total = left = secs;
  label = name;
  shown = -1;
  draw(left);
  syncButtons();
}

export function isClassTimerOpen(){ return !!panel && !panel.classList.contains('hidden'); }
export function openClassTimer(){
  if(!panel) build();
  panel.classList.remove('hidden');
  shown = -1;
  draw(running() ? Math.max(0, Math.ceil((endAt - Date.now()) / 1000)) : left);
  syncButtons();
}
// Open it set to `seconds` and start counting (Part 2's buttons).
export function startClassTimer(seconds, name = ''){
  openClassTimer();
  setTimer(seconds, name);
  start();
}
export function closeClassTimer(){
  if(!panel) return;
  stopTicker();
  left = total;
  panel.classList.add('hidden');
}
export function initClassTimer(buttonId){
  const btn = document.getElementById(buttonId);
  if(!btn) return;
  btn.innerHTML = CLOCK;
  btn.addEventListener('click', () => (isClassTimerOpen() ? closeClassTimer() : openClassTimer()));
}
