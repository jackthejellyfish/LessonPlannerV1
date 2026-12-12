/* =========================================================
   THE IELTS PAGES' DECK LOOK (2026-12-12)
   "I feel like the IELTS pages feel super cluttered and so many colours
   and a bit confusing ... redo the IELTS stuff according to the new
   design styles in the other parts of the course."
   Every IELTS page is now built like a Learn / Aim slide (css/deck.css,
   css/stage2-rules.css): one frame, one colour (the IELTS violet, set
   in css/ielts.css), a solid panel in that colour beside plain white
   cards, one sea character, and the Learn deck's dots in the footer
   where the strip of rainbow tiles used to be.
   Shared by js/stages/ielts.js and js/stages/ieltsExtra.js.
========================================================= */
import { escapeHtml } from '../utils.js';
import { charById, charSvg } from '../seaCharacters.js';

const esc = escapeHtml;

// The pill on a panel or slide: "Word 3 of 10".
export const kicker = (text) => `<span class="ie-kicker">${text}</span>`;

// A sea character with a speech bubble (the Learn and Aim slides').
export const host = (id, say) =>
  `<div class="ie-host">${charSvg(charById(id), 'ie-host-char')}${say ? `<p class="ie-bubble">${say}</p>` : ''}</div>`;

// The footer's dots: one per word / tip / question, the open one filled.
// Each carries `attr` (data-word, data-q ...), so the page's own click
// handler (on its stage) takes the class there.
export function setDots(id, labels, active, attr){
  const box = document.getElementById(id);
  if(!box) return;
  box.innerHTML = labels.map((t, k) => `<button class="demo-dot${k === active ? ' active' : ''}" type="button" ${attr}="${k}" aria-label="${esc(t)}" aria-current="${k === active}"></button>`).join('');
}
