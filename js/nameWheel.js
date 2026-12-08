/* =========================================================
   NAME WHEEL (2026-12-07)
   "Wheel of names: teacher can add / remove names, for picking
   students (have this as an option for the spin wheel)."

   Opened from its own button in the top bar, on every page of a lesson
   (2026-12-07, "separate wheel of names from wheel": it was an option
   on Spin the Wheel's menu). The teacher
   types names (or pastes a class list: commas or new lines split it),
   removes one with its ×, and spins. The wheel slows down, ticking past
   the names, and the name it stops on pops up big. "Take a name off
   after it's picked" (on by default) means everyone gets a turn before
   anyone goes twice; "Put everyone back" returns them all.

   The names are kept in this browser (localStorage), so the class list
   is still there next lesson, and in every lesson.

   One SVG for the wheel; a spin only changes its transform, in a
   requestAnimationFrame loop that runs only while it spins.

   Reworked 2026-12-07 ("rework spin wheel, looks a bit janky"): a dark
   rim with pegs, a pin pointer, the wheel and the names side by side in
   the middle. One slice for each name (2026-12-08: "there should be a
   slice for each name, not just a default set of slices"); one name
   alone fills the wheel.
========================================================= */
import { beep, sfxRisingChime } from './audio.js';
import { escapeHtml } from './utils.js';
import { isLowQuality } from './quality.js';
import { confirmDialog } from './confirmDialog.js';

const STORE_KEY = 'nameWheel.v1';
const COLORS = ['#FF6B6B', '#FFA94D', '#FFD43B', '#69DB7C', '#38D9A9', '#4DABF7', '#748FFC', '#DA77F2', '#F783AC', '#A9E34B'];
const SPIN_MS = 5200;
const R = 464;          // the slices; the rim is outside them
const RIM = 481;        // the rim's middle (and the pegs')
const MAX_NAMES = 60;

let names = [];      // everyone, in the order they were added
let out = [];        // picked and taken off (until "Put everyone back")
let removePicked = true;
let angle = 0;       // the wheel's turn, degrees clockwise
let spinning = false;
let raf = null;
let host = null;
let overlay = null;
const PERSON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>`;

function load(){
  try{
    const d = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    names = Array.isArray(d.names) ? d.names.filter(n => typeof n === 'string').slice(0, MAX_NAMES) : [];
    out = Array.isArray(d.out) ? d.out.filter(n => names.includes(n)) : [];
    removePicked = d.removePicked !== false;
  }catch(e){ names = []; out = []; }
}
function save(){
  try{ localStorage.setItem(STORE_KEY, JSON.stringify({ names, out, removePicked })); }catch(e){ /* this visit only */ }
}
const onWheel = () => names.filter(n => !out.includes(n));
// The wheel's slices: one for each name on the wheel.
const slotsFor = (list) => list.slice();
const el = (id) => document.getElementById(id);

/* ---- The wheel ---- */
const f1 = (n) => Math.round(n * 10) / 10;
function wheelSvg(slots){
  const rim = `<circle r="${RIM}" class="nw-rim"/>`;
  if(!slots.length){
    return `<circle r="${R}" class="nw-empty"/>${rim}<text class="nw-empty-text" y="-150" text-anchor="middle">Add names to spin</text>`;
  }
  const n = slots.length, S = 360 / n;
  const pt = (deg, r) => [f1(r * Math.sin(deg * Math.PI / 180)), f1(-r * Math.cos(deg * Math.PI / 180))];
  // The label runs from just outside the hub to just inside the rim.
  const room = R - 40 - 120;
  // and stays inside its slice: the slice is narrowest at the label's
  // inner end (about 0.6em a letter), so the size is solved for that.
  const longest = Math.max(...slots.map(s => s.length));
  const half = Math.sin(Math.min(S, 180) * Math.PI / 360);
  const fitWidth = n === 1 ? 60 : 0.85 * 2 * half * (R - 40) / (1 + 1.2 * half * longest);
  const size = Math.max(16, Math.floor(Math.min(60, room / longest / 0.6, fitWidth)));
  const slices = slots.map((name, k) => {
    const color = COLORS[(k + (n % COLORS.length === 1 && k === n - 1 ? 3 : 0)) % COLORS.length];
    const a0 = k * S, a1 = (k + 1) * S, mid = a0 + S / 2;
    const wedge = n === 1 ? `<circle r="${R}" fill="${color}"/>` : `<path d="M0 0 L${pt(a0, R).join(' ')} A${R} ${R} 0 ${S > 180 ? 1 : 0} 1 ${pt(a1, R).join(' ')} Z" fill="${color}"/>`;
    // A lone name sits upright above the hub.
    const label = n === 1
      ? `<text x="0" y="-290" text-anchor="middle" dominant-baseline="central" font-size="${size}">${escapeHtml(name)}</text>`
      : `<text transform="rotate(${f1(mid - 90)})" x="${R - 40}" y="0" text-anchor="end" dominant-baseline="central" font-size="${size}">${escapeHtml(name)}</text>`;
    return `<g class="nw-slice" data-k="${k}">${wedge}${label}</g>`;
  }).join('');
  // A peg on the rim at every slice edge (not when they'd be a crowd).
  const pegs = n <= 48 ? slots.map((_, k) => { const [x, y] = pt(k * S, RIM); return `<circle cx="${x}" cy="${y}" r="8"/>`; }).join('') : '';
  return `${slices}${rim}<g class="nw-pegs">${pegs}</g>`;
}
function drawWheel(){
  const list = onWheel();
  el('nwWheel').innerHTML = wheelSvg(slotsFor(list));
  el('nwWheel').style.transform = `rotate(${angle}deg)`;
  el('nwSpinBtn').disabled = spinning || !list.length;
}

/* ---- The list ---- */
function drawList(){
  el('nwNames').innerHTML = names.map((n, i) => `
    <li class="nw-chip${out.includes(n) ? ' out' : ''}" title="${out.includes(n) ? 'Picked already' : ''}">
      <span>${escapeHtml(n)}</span>
      <button type="button" class="nw-chip-x" data-i="${i}" aria-label="Remove ${escapeHtml(n)}">&times;</button>
    </li>`).join('') || '<li class="nw-none">No names yet. Type one above, or paste your class list.</li>';
  el('nwCount').textContent = `${onWheel().length} on the wheel${out.length ? `, ${out.length} picked` : ''}`;
  el('nwResetBtn').disabled = !out.length;
  el('nwClearBtn').disabled = !names.length;
}
function redraw(){ drawWheel(); drawList(); }

function addNames(text){
  const add = String(text).split(/[\n,;]+/).map(s => s.trim().replace(/\s+/g, ' ').slice(0, 24)).filter(Boolean);
  let added = 0;
  for(const n of add){
    if(names.length >= MAX_NAMES) break;
    if(names.some(m => m.toLowerCase() === n.toLowerCase())) continue;
    names.push(n);
    added++;
  }
  if(added){ save(); redraw(); }
  return added;
}

/* ---- Spinning ---- */
const easeOut = (t) => 1 - Math.pow(1 - t, 4);
function spin(){
  const list = onWheel();
  if(spinning || !list.length) return;
  spinning = true;
  el('nwSpinBtn').disabled = true;
  el('nwSide').classList.add('locked');
  const slots = slotsFor(list);
  const n = slots.length, S = 360 / n;
  const k = Math.floor(Math.random() * n);
  const mid = k * S + S / 2 + (Math.random() - 0.5) * S * 0.7;
  const start = angle;
  // Slice k's middle at the top: (mid + angle) % 360 === 0.
  const settle = ((-mid - start) % 360 + 360) % 360;
  const target = start + 360 * (5 + Math.floor(Math.random() * 2)) + settle;
  const t0 = performance.now();
  let lastSlice = Math.floor((((-start) % 360) + 360) % 360 / S);
  const wheel = el('nwWheel');
  wheel.style.willChange = 'transform';
  const step = (now) => {
    const t = Math.min(1, (now - t0) / SPIN_MS);
    angle = start + (target - start) * easeOut(t);
    wheel.style.transform = `rotate(${angle}deg)`;
    // A tick each time a slice edge passes the pointer.
    const at = Math.floor((((-angle) % 360) + 360) % 360 / S);
    if(at !== lastSlice){ lastSlice = at; beep(1200 + Math.random() * 80, 0.025, 'square', 0.05); kickPointer(); }
    if(t < 1){ raf = requestAnimationFrame(step); return; }
    raf = null;
    angle = target % 360;
    wheel.style.transform = `rotate(${angle}deg)`;
    wheel.style.willChange = '';
    landed(slots[k], k);
  };
  raf = requestAnimationFrame(step);
}
function kickPointer(){
  const p = el('nwPointer');
  if(p.getAnimations().length > 1) return;
  p.animate([{ rotate: '0deg' }, { rotate: '-20deg' }, { rotate: '0deg' }], { duration: 110, easing: 'ease-out' });
}
function landed(name, k){
  sfxRisingChime([523, 659, 784, 1047, 1319], { duration: 0.12, volume: 0.14, stagger: 0.07 });
  const slice = el('nwWheel').querySelector(`.nw-slice[data-k="${k}"]`);
  if(slice) slice.classList.add('won');
  const box = el('nwResult');
  el('nwResultName').textContent = name;
  box.classList.remove('hidden');
  box.querySelector('.nw-result-card').animate([{ transform: 'scale(.4) rotate(-6deg)', opacity: 0 }, { transform: 'scale(1.08) rotate(2deg)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }],
    { duration: 520, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  confetti(box);
  box.dataset.name = name;
  el('nwResultOk').focus({ preventScroll: true });
}
function closeResult(){
  const box = el('nwResult');
  if(box.classList.contains('hidden')) return;
  box.classList.add('hidden');
  const name = box.dataset.name;
  if(removePicked && name && !out.includes(name)) out.push(name);
  spinning = false;
  el('nwSide').classList.remove('locked');
  save();
  redraw();
}
function confetti(box){
  const count = isLowQuality() ? 14 : 40;
  for(let i = 0; i < count; i++){
    const p = document.createElement('i');
    p.className = 'nw-confetti';
    p.style.background = COLORS[i % COLORS.length];
    box.appendChild(p);
    const a = Math.random() * Math.PI * 2, d = 160 + Math.random() * 280;
    p.animate([
      { transform: 'translate(-50%, -50%) rotate(0)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 80}px)) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 }
    ], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => p.remove();
  }
}

/* ---- Showing it ---- */
export function stopNameWheel(){
  if(raf) cancelAnimationFrame(raf);
  raf = null;
  if(spinning){
    spinning = false;
    angle %= 360;
    el('nwWheel').style.willChange = '';
    el('nwSide').classList.remove('locked');
    el('nwResult').classList.add('hidden');
    drawWheel();
  }
}

// `hostId`: the (empty) element to build in; `onBack`: back to the menu.
export function initNameWheel(hostId, onBack){
  host = el(hostId);
  if(!host) return;
  load();
  host.innerHTML = `
    <div class="nw-wheel-col">
      <div class="nw-wheel-wrap">
        <svg class="nw-pointer" id="nwPointer" viewBox="0 0 60 84" aria-hidden="true"><path d="M30 80 L7 31 A25 25 0 1 1 53 31 Z"/><circle cx="30" cy="27" r="8"/></svg>
        <svg class="nw-wheel" id="nwWheel" viewBox="-500 -500 1000 1000" role="img" aria-label="The name wheel"></svg>
        <button class="nw-spin" id="nwSpinBtn" type="button">SPIN</button>
      </div>
    </div>
    <aside class="nw-side" id="nwSide">
      <h3 class="nw-title">Pick a name</h3>
      <form class="nw-add" id="nwAddForm" autocomplete="off">
        <textarea id="nwInput" rows="3" maxlength="2000" placeholder="Type names here, one on each line, or paste your class list" aria-label="Add names"></textarea>
        <div class="nw-add-row">
          <span class="nw-add-hint">Enter adds them</span>
          <button class="btn btn-primary" type="submit">Add names</button>
        </div>
      </form>
      <p class="nw-count" id="nwCount"></p>
      <ul class="nw-names" id="nwNames"></ul>
      <label class="nw-option"><input type="checkbox" id="nwRemovePicked"> Take a name off after it&rsquo;s picked</label>
      <div class="nw-actions">
        <button class="btn btn-ghost" id="nwResetBtn" type="button">Put everyone back</button>
        <button class="btn btn-ghost" id="nwClearBtn" type="button">Clear all</button>
      </div>
      <button class="btn btn-ghost nw-back" id="nwBackBtn" type="button">Close</button>
    </aside>
    <div class="nw-result hidden" id="nwResult">
      <div class="nw-result-card">
        <p class="nw-result-label">It&rsquo;s&hellip;</p>
        <p class="nw-result-name" id="nwResultName"></p>
        <button class="btn btn-primary" id="nwResultOk" type="button">OK</button>
      </div>
    </div>`;
  el('nwRemovePicked').checked = removePicked;
  el('nwSpinBtn').addEventListener('click', spin);
  // A text area, so a pasted column of names keeps its line breaks;
  // Enter adds (Shift+Enter is a new line).
  el('nwInput').addEventListener('keydown', (e) => {
    if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); el('nwAddForm').requestSubmit(); }
  });
  el('nwAddForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = el('nwInput');
    if(addNames(input.value)) input.value = '';
    input.focus();
  });
  el('nwNames').addEventListener('click', (e) => {
    const x = e.target.closest('.nw-chip-x');
    if(!x || spinning) return;
    const name = names[Number(x.dataset.i)];
    names = names.filter(n => n !== name);
    out = out.filter(n => n !== name);
    save();
    redraw();
  });
  el('nwRemovePicked').addEventListener('change', (e) => { removePicked = e.target.checked; save(); });
  el('nwResetBtn').addEventListener('click', () => { out = []; save(); redraw(); });
  el('nwClearBtn').addEventListener('click', async () => {
    if(!names.length || spinning) return;
    if(!await confirmDialog('Take every name off the list?', { confirmLabel: 'Clear all', danger: true })) return;
    names = []; out = []; save(); redraw();
  });
  el('nwResultOk').addEventListener('click', closeResult);
  el('nwResult').addEventListener('click', (e) => { if(e.target === el('nwResult')) closeResult(); });
  el('nwBackBtn').addEventListener('click', () => { stopNameWheel(); onBack(); });
  redraw();
}

/* ---- The overlay and its top-bar button ---- */
export function isNameWheelOpen(){ return !!overlay && !overlay.classList.contains('hidden'); }
export function openNameWheel(){
  if(!overlay){
    overlay = document.createElement('div');
    overlay.className = 'nw-overlay hidden';
    overlay.id = 'nameWheelOverlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Pick a name');
    overlay.innerHTML = '<div class="nw-panel"><div class="name-wheel" id="nameWheelHost"></div></div>';
    document.body.appendChild(overlay);
    initNameWheel('nameWheelHost', closeNameWheel);
    overlay.addEventListener('click', (e) => { if(e.target === overlay && !spinning) closeNameWheel(); });
    document.addEventListener('keydown', (e) => {
      if(e.key !== 'Escape' || !isNameWheelOpen()) return;
      if(!el('nwResult').classList.contains('hidden')) closeResult();
      else if(!spinning) closeNameWheel();
    });
  }
  overlay.classList.remove('hidden');
  redraw();
  el('nwInput').focus({ preventScroll: true });
}
export function closeNameWheel(){
  if(!overlay) return;
  if(!el('nwResult').classList.contains('hidden')) closeResult();
  stopNameWheel();
  overlay.classList.add('hidden');
}
export function initNameWheelButton(buttonId){
  const btn = document.getElementById(buttonId);
  if(!btn) return;
  btn.innerHTML = PERSON;
  btn.addEventListener('click', () => (isNameWheelOpen() ? closeNameWheel() : openNameWheel()));
}

// Test hooks (nothing in the app calls these).
export function debugNameWheel(){ return { names: names.slice(), out: out.slice(), onWheel: onWheel(), slots: slotsFor(onWheel()), spinning, angle }; }
