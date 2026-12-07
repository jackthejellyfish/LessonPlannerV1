import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { galleryPicture } from '../galleryArt.js';
import { printActivity } from './activityPrint.js';
import { SPIN } from '../content/spinner.js';
import { escapeHtml } from '../utils.js';
import { getLesson } from '../lessons.js';

/* =========================================================
   STAGE 12 — PICTURE SPINNER (added 2026-12-06, made simple the same day)

   The teacher's paper game: a circle of eight slices, six with a
   picture and a word (js/content/spinner.js, per lesson) and two "?"
   slices, a small number (the points) in each slice, and a paperclip
   spun round a pencil in the middle. Pairs flick the clip and make a
   sentence about the picture it stops on.

   It began as a board game for teams (a spinning clip, gold slices,
   mystery cards). Feedback the same day: "the interactive page is
   overwhelming, too much going on, strip it back. The handout is great,
   use that for the board version too: just have the printout shown with
   the instructions, as students will work in pairs."

   So the board shows the handout's own spinner and language box, with
   the steps beside them, and the footer prints the sheet: the title,
   the language box, a pencil-and-paperclip picture, the spinner, and a
   points box for each player. Nothing here moves.
========================================================= */

// The eight slices, clockwise from the top. 3 and 7 are the "?"s
// (bottom right and top left, as on the paper version).
const SLICES = 8;
const SLICE_DEG = 360 / SLICES;
// The "?" slices are worth 6, the most (2026-12-07: "for the ? points
// in both the example and printout make these 6"; they used to show "?").
const POINTS = [1, 3, 5, 6, 3, 1, 4, 6];
const MYSTERY_SLICES = [3, 7];
// Points boxes on the printed sheet: one per player in a pair.
const PRINT_PLAYERS = 2;

const el = (id) => document.getElementById(id);
const frameHtml = (line) => escapeHtml(line).replace(/\*([^*]+)\*/g, '<b>$1</b>');

/* =========================================================
   THE WHEEL (an SVG, 1000 x 1000, the middle at 500, 500), the same on
   the board and on paper: white slices, the pictures in colour.
========================================================= */
const C = 500, R_WEDGE = 446, R_RIM = 482;
const polar = (deg, r) => [C + r * Math.sin(deg * Math.PI / 180), C - r * Math.cos(deg * Math.PI / 180)];
const f1 = (n) => Math.round(n * 10) / 10;
function wedgePath(k, r = R_WEDGE){
  const [x0, y0] = polar(k * SLICE_DEG, r), [x1, y1] = polar((k + 1) * SLICE_DEG, r);
  return `M${C} ${C} L${f1(x0)} ${f1(y0)} A${r} ${r} 0 0 1 ${f1(x1)} ${f1(y1)} Z`;
}
// A picture and its word sit upright in a 164 x 164 box, 308 out along
// the middle of the slice: the largest upright box that clears both
// edges of a 45-degree slice at that distance.
const BOX = 164, PIC_H = 123, BOX_D = 308;
function sliceContent(k, slice){
  const mid = k * SLICE_DEG + SLICE_DEG / 2;
  const [cx, cy] = polar(mid, BOX_D);
  const x = cx - BOX / 2, y = cy - BOX / 2;
  const pic = galleryPicture(slice.scene, slice.word)
    .replace('<svg class="gw-svg" viewBox="0 0 400 300"', `<svg x="${f1(x)}" y="${f1(y)}" width="${BOX}" height="${PIC_H}" viewBox="0 0 400 300"`);
  const size = Math.min(34, Math.floor(BOX / (slice.word.length * 0.56)));
  return `${pic}<text x="${f1(cx)}" y="${f1(y + PIC_H + size + 6)}" text-anchor="middle" font-size="${size}" class="spin-word">${escapeHtml(slice.word)}</text>`;
}
function mysteryContent(k){
  const [cx, cy] = polar(k * SLICE_DEG + SLICE_DEG / 2, 300);
  return `<text x="${f1(cx)}" y="${f1(cy + 58)}" text-anchor="middle" class="spin-q">?</text>`;
}
function pointsBadge(k){
  const [x, y] = polar(k * SLICE_DEG + SLICE_DEG / 2, 168);
  const value = String(POINTS[k]);
  return `<g class="spin-pts">
    <circle cx="${f1(x)}" cy="${f1(y)}" r="34"/>
    <text x="${f1(x)}" y="${f1(y + 13)}" text-anchor="middle">${value}</text>
  </g>`;
}

// The pencil, seen from above, and the paperclip round it: in the
// middle of the board's wheel, and as the small picture on the sheet.
const PENCIL = `<g class="spin-pencil"><polygon points="500,452 541.6,476 541.6,524 500,548 458.4,524 458.4,476"/><circle cx="500" cy="500" r="27" fill="#F3D4A0"/><circle cx="500" cy="500" r="11" fill="#3A3A46"/></g>`;
const CLIP_PATH = 'M520 506 L520 262 A20 20 0 0 0 480 262 L480 530 A30 30 0 0 0 540 530 L540 232 A40 40 0 0 0 460 232 L460 470';

export function wheelSvg({ withClip = false } = {}){
  const slices = SPIN.slices;
  let pi = 0;
  const parts = [];
  for(let k = 0; k < SLICES; k++){
    parts.push(`<path class="spin-wedge" d="${wedgePath(k)}" fill="#fff"/>`);
  }
  for(let k = 0; k < SLICES; k++){
    parts.push(MYSTERY_SLICES.includes(k) ? mysteryContent(k) : sliceContent(k, slices[pi++]));
    parts.push(pointsBadge(k));
  }
  const lines = Array.from({ length: SLICES }, (_, k) => {
    const [x, y] = polar(k * SLICE_DEG, R_WEDGE);
    return `M${C} ${C} L${f1(x)} ${f1(y)}`;
  }).join(' ');
  // On the board: the clip lying along a slice line (as if just
  // flicked), so the class sees how the paper version works without it
  // covering a picture.
  const clip = withClip ? `<g transform="rotate(${3 * SLICE_DEG} 500 500) translate(500 500) scale(0.85) translate(-500 -500)">
      <path class="spin-clip-wire" d="${CLIP_PATH}"/>
    </g>${PENCIL}` : '';
  return `<svg class="spin-wheel-svg" viewBox="0 0 1000 1000" role="img" aria-label="The spinner: ${escapeHtml(slices.map(s => s.word).join(', '))}" xmlns="http://www.w3.org/2000/svg">
    <circle class="spin-rim" cx="${C}" cy="${C}" r="${R_RIM}"/>
    ${parts.join('')}
    <path class="spin-lines" d="${lines}"/>
    <circle class="spin-edge" cx="${C}" cy="${C}" r="${R_WEDGE}"/>
    <circle class="spin-hub-ring" cx="${C}" cy="${C}" r="84"/>
    ${clip}
  </svg>`;
}

/* =========================================================
   THE PAGE
========================================================= */
function languageBox(){
  return `
    ${SPIN.task ? `<p class="spn-task">${escapeHtml(SPIN.task)}</p>` : ''}
    <div class="spn-frame">${SPIN.frame.map(l => `<p>${frameHtml(l)}</p>`).join('')}</div>
    ${SPIN.note ? `<p class="spn-note">${escapeHtml(SPIN.note)}</p>` : ''}`;
}

// Built on every visit (cheap, and always this lesson's content).
export function renderSpinnerPage(){
  el('spinLanguage').innerHTML = languageBox();
  el('spinWheel').innerHTML = wheelSvg({ withClip: true });
}

/* =========================================================
   PRINTING
========================================================= */
const ICON = `<svg class="pa-spin-icon" viewBox="0 0 1000 1000" aria-hidden="true">
  <circle cx="500" cy="500" r="440" fill="#fff" stroke="#222" stroke-width="16"/>
  <path d="${CLIP_PATH}" fill="none" stroke="#555" stroke-width="14" stroke-linecap="round" transform="translate(500 500) rotate(35) scale(1.35) translate(-500 -500)"/>
  <g transform="translate(500 500) scale(1.5) translate(-500 -500)">${PENCIL.replace('class="spin-pencil"', 'fill="#FFC93C" stroke="#222" stroke-width="8"')}</g>
</svg>`;

export function spinnerPrintHtml(){
  const boxes = Array.from({ length: PRINT_PLAYERS }, () => `
    <div class="pa-spin-team">
      <span class="pa-spin-team-name">Name: <i></i></span>
      <span class="pa-spin-tally"></span>
      <span class="pa-spin-points"><i></i> Points</span>
    </div>`).join('');
  return `<div class="pa-spinner">
    <h1>The Spinner Game</h1>
    <p class="pa-small">${escapeHtml(getLesson(state.currentLesson).title || '')}</p>
    <div class="pa-spin-top">
      <div class="pa-spin-frame">${SPIN.frame.map(l => `<p>${frameHtml(l)}</p>`).join('')}</div>
      ${SPIN.note ? `<div class="pa-spin-note">${escapeHtml(SPIN.note)}</div>` : ''}
      ${ICON}
    </div>
    <p class="pa-spin-how">Put a pencil through a paperclip in the middle. Flick the paperclip, then make a sentence about the picture. Write your points in your box. “?” = a free choice: any picture, for 6 points!</p>
    <div class="pa-spin-wheel">${wheelSvg()}</div>
    <div class="pa-spin-teams" style="--n:${PRINT_PLAYERS}">${boxes}</div>
  </div>`;
}
el('spinPrintBtn').addEventListener('click', () => printActivity(spinnerPrintHtml(), { tight: true }));

/* =========================================================
   NAVIGATION
========================================================= */
el('spinBackBtn').addEventListener('click', () => goToStage(11));
el('spinNextStageBtn').addEventListener('click', () => goToStage(13));
