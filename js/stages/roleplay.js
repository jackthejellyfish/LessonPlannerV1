import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { escapeHtml } from '../utils.js';
import { ROLEPLAY } from '../content/roleplay.js';
import { printActivity } from './activityPrint.js';

/* =========================================================
   STAGE 9 — ROLE-PLAY (an information gap; added 2026-12-05)
   Pairs get a Student A card and a Student B card. Each card holds
   what the other student needs, so the pair has to ask and answer
   (with the lesson's language) to fill in their card, then do a last
   job together.

   The board shows the situation, the two roles and a model
   conversation. Its lines are covered: the teacher uncovers them one
   at a time (the class guesses the next line first), then pairs read
   it before they start. The cards themselves are on paper only: if
   they were on the board there'd be no gap.
========================================================= */

const marked = (s) => escapeHtml(s).replace(/\*([^*]+)\*/g, '<mark>$1</mark>');
const allShown = () => ROLEPLAY.dialogue.every((_, i) => state.rpRevealed.has(i));

export function renderRoleplay(){
  document.getElementById('rpTitle').textContent = ROLEPLAY.title;
  document.getElementById('rpScene').textContent = ROLEPLAY.scene;
  document.getElementById('rpTogether').textContent = ROLEPLAY.together;
  document.getElementById('rpRoles').innerHTML = ['a', 'b'].map(k => `
    <p class="rp-role rp-${k}"><span class="rp-who">${k.toUpperCase()}</span><span class="rp-role-text"><b>Student ${k.toUpperCase()}:</b> ${escapeHtml(ROLEPLAY[k].role)}</span></p>`).join('');
  document.getElementById('rpDialogue').innerHTML = ROLEPLAY.dialogue.map(([who, line], i) => {
    const on = state.rpRevealed.has(i);
    return `<li class="rp-line rp-${who.toLowerCase()}${on ? ' revealed' : ''}" data-i="${i}" tabindex="0" role="button" aria-pressed="${on}">
      <span class="rp-who">${who}</span>
      <span class="rp-bubble"><span class="rp-text">${marked(line)}</span><span class="rp-hidden" aria-hidden="true">Tap to show</span></span>
    </li>`;
  }).join('');
  document.getElementById('rpPhrases').innerHTML = `<span class="rp-label">Useful language</span>${
    ROLEPLAY.phrases.map(p => `<span class="rp-phrase">${escapeHtml(p)}</span>`).join('')}`;
  document.getElementById('rpRevealAllBtn').textContent = allShown() ? 'Hide all' : 'Show all';
}

function toggle(li){
  const i = Number(li.dataset.i);
  state.rpRevealed.has(i) ? state.rpRevealed.delete(i) : state.rpRevealed.add(i);
  const on = state.rpRevealed.has(i);
  li.classList.toggle('revealed', on);
  li.setAttribute('aria-pressed', String(on));
  document.getElementById('rpRevealAllBtn').textContent = allShown() ? 'Hide all' : 'Show all';
}

const dialogue = document.getElementById('rpDialogue');
dialogue.addEventListener('click', (e) => { const li = e.target.closest('.rp-line'); if(li) toggle(li); });
dialogue.addEventListener('keydown', (e) => {
  if(e.key !== 'Enter' && e.key !== ' ') return;
  const li = e.target.closest('.rp-line');
  if(li){ e.preventDefault(); toggle(li); }
});
document.getElementById('rpRevealAllBtn').addEventListener('click', () => {
  state.rpRevealed = new Set(allShown() ? [] : ROLEPLAY.dialogue.map((_, i) => i));
  renderRoleplay();
});

// One A4 page, four cards (two pairs: A and B side by side), dashed
// lines to cut along. Each card: what you know, what to ask (with a
// line to write the answer on) and the job to do together.
function cardHtml(k){
  const c = ROLEPLAY[k];
  const L = k.toUpperCase();
  return `
    <section class="pa-rp-card">
      <header class="pa-rp-head">
        <span class="pa-rp-letter">${L}</span>
        <div>
          <p class="pa-rp-kicker">Student ${L} &middot; ${escapeHtml(ROLEPLAY.title)}</p>
          <p class="pa-rp-role">${escapeHtml(c.role)}</p>
        </div>
      </header>
      <p class="pa-rp-secret">Don’t show this card to your partner!</p>
      <p class="pa-rp-scene">${escapeHtml(ROLEPLAY.scene)}</p>
      <h3>You know</h3>
      <ul class="pa-rp-know">${c.know.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
      <h3>Ask your partner</h3>
      <ol class="pa-rp-find">${c.find.map(t => `<li><span class="pa-rp-q">${escapeHtml(t)}</span><span class="pa-rp-line"></span></li>`).join('')}</ol>
      <p class="pa-rp-together"><b>Together:</b> ${escapeHtml(ROLEPLAY.together)}</p>
    </section>`;
}
document.getElementById('rpPrintBtn').addEventListener('click', () => {
  printActivity(`<div class="pa-rp-page">${cardHtml('a')}${cardHtml('b')}${cardHtml('a')}${cardHtml('b')}</div>`, { tight: true });
});

document.getElementById('rpBackBtn').addEventListener('click', () => goToStage(8));
document.getElementById('rpNextBtn').addEventListener('click', () => goToStage(10));
