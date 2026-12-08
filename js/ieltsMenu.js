/* =========================================================
   IELTS MENU (2026-12-08)
   Opened by the IELTS Speaking button under the lesson cards: first
   the twelve topics, then the chosen topic's six bands. A band with a
   lesson starts it (main.js's selectLesson); the rest say "Coming
   soon". Back on a lesson's Aims page comes here, to its topic's bands.
========================================================= */
import { IELTS_THEMES, IELTS_BANDS, ieltsId, hasIeltsLesson } from './ielts.js';
import { galleryPicture } from './galleryArt.js';
import { escapeHtml as esc } from './utils.js';

let onSelect = () => {};
let onLeave = () => {};
const el = (id) => document.getElementById(id);
const COLORS = ['#3D7BFF', '#2EC27E', '#FF9F1C', '#E84A4A', '#8E5CF5', '#00A6A6'];

const readyCount = (theme) => IELTS_BANDS.filter(b => hasIeltsLesson(theme.id, b.id)).length;

function renderThemes(){
  el('ieltsSelectInner').innerHTML = `
    <div class="im-top">
      <button class="btn btn-ghost im-back" type="button" data-back="lessons">← All lessons</button>
    </div>
    <h1 class="im-title">IELTS Speaking</h1>
    <p class="lesson-select-sub im-sub">Choose a topic.</p>
    <div class="im-themes">${IELTS_THEMES.map((t, i) => {
      const n = readyCount(t);
      return `
      <button class="im-theme" type="button" data-theme="${t.id}" style="--card-color:${COLORS[i % COLORS.length]}">
        <span class="im-theme-pic">${galleryPicture(t.scene, '')}</span>
        <span class="im-theme-name">${esc(t.name)}</span>
        <span class="im-theme-blurb">${esc(t.blurb)}</span>
        <span class="im-theme-ready${n ? '' : ' none'}">${n ? `${n} of ${IELTS_BANDS.length} bands ready` : 'Coming soon'}</span>
      </button>`;
    }).join('')}</div>`;
}

function renderBands(themeId){
  const t = IELTS_THEMES.find(x => x.id === themeId);
  if(!t){ renderThemes(); return; }
  const i = IELTS_THEMES.indexOf(t);
  el('ieltsSelectInner').innerHTML = `
    <div class="im-top">
      <button class="btn btn-ghost im-back" type="button" data-back="themes">← Topics</button>
    </div>
    <div class="im-head" style="--card-color:${COLORS[i % COLORS.length]}">
      <span class="im-head-pic">${galleryPicture(t.scene, '')}</span>
      <div><p class="im-eyebrow">IELTS Speaking</p><h1 class="im-title">${esc(t.name)}</h1>
      <p class="lesson-select-sub im-sub">Choose the band you are teaching.</p></div>
    </div>
    <div class="im-bands">${IELTS_BANDS.map((b, k) => {
      const ready = hasIeltsLesson(t.id, b.id);
      return `
      <button class="im-band${ready ? '' : ' soon'}" type="button" data-lesson="${ready ? ieltsId(t.id, b.id) : ''}" ${ready ? '' : 'disabled aria-disabled="true"'} style="--band:${k}">
        <span class="im-band-range">Band ${esc(b.range)}</span>
        <span class="im-band-level">${esc(b.level)}</span>
        <span class="im-band-can">${esc(b.can)}</span>
        <span class="im-band-cta">${ready ? 'Start this lesson →' : 'Coming soon'}</span>
      </button>`;
    }).join('')}</div>`;
}

function hideMenu(){ el('ieltsSelect').classList.add('hidden'); }

// The topics, or `themeId`'s bands. Leaves the lesson or the picker
// underneath first.
export function showIeltsMenu(themeId){
  onLeave();
  if(themeId) renderBands(themeId); else renderThemes();
  el('lessonSelect').classList.add('hidden');
  el('ieltsSelect').classList.remove('hidden');
  el('ieltsSelect').scrollTop = 0;
}
export function closeIeltsMenu(){ hideMenu(); }

// onSelect(lessonId) starts a lesson; onLeave() leaves the page
// showing (stops its activity, closes the panels, hides the lesson).
export function initIeltsMenu(opts){
  onSelect = opts.onSelect;
  onLeave = opts.onLeave;
  el('ieltsEntryBtn').addEventListener('click', () => showIeltsMenu());
  el('ieltsSelect').addEventListener('click', (e) => {
    const back = e.target.closest('[data-back]');
    if(back){
      if(back.dataset.back === 'themes') renderThemes();
      else { hideMenu(); el('lessonSelect').classList.remove('hidden'); }
      return;
    }
    const theme = e.target.closest('[data-theme]');
    if(theme){ renderBands(theme.dataset.theme); el('ieltsSelect').scrollTop = 0; return; }
    const band = e.target.closest('[data-lesson]');
    if(band && band.dataset.lesson){
      hideMenu();
      onSelect(band.dataset.lesson);
    }
  });
}
