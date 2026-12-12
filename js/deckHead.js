/* =========================================================
   PAGE HEADERS IN THE LEARN DECK'S STYLE (2026-12-12)
   "Apply the new visual style for Learn to Aim too and other sections
   of the website so there is consistency across the site (still needs
   to be readable and not overwhelming)."

   Every lesson page (3-14) and IELTS page keeps its own content; only
   its title changes: the plain centred <h2> becomes a header like the
   Learn slides': a pill in the page's colour, the title beside it, and
   one of the games' sea characters with a one-line instruction in a
   speech bubble. The page gets a faint wash of the same colour.

   The <h2> itself is moved, not rebuilt, so its text (and anything that
   reads it) is unchanged. Built once at start-up; the pages are static,
   so nothing here animates after the page has appeared.
========================================================= */
import { charById, charSvg } from './seaCharacters.js';

// stage -> [pill, character, what the character says].
const HEADS = {
  3: ['Practice', 'turtle', 'Pick the right answer!'],
  4: ['Practice', 'octopus', 'Put the words in order!'],
  5: ['Pair work', 'shark', 'Run, read, remember, write!'],
  6: ['Speaking', 'jelly', 'Ask your classmates!'],
  7: ['Reading', 'narwhal', 'Read it, then answer!'],
  8: ['Speaking', 'puffer', 'Roll the dice and talk!'],
  9: ['Pair work', 'crab', 'Ask and answer!'],
  10: ['Words', 'seahorse', 'Find the hidden words!'],
  11: ['Words', 'turtle', 'Listen and cross it off!'],
  12: ['Pair work', 'octopus', 'Spin it and say it!'],
  13: ['Moving', 'shark', 'Look, walk and write!'],
  14: ['Writing', 'narwhal', 'Answer, then check!'],
  // IELTS pages: the title alone (2026-12-12, "super cluttered ... so
  // many colours"). Each page's slide has its own character, and the
  // colour is the IELTS violet for every page (css/ielts.css).
  33: null, 34: null, 41: null, 35: null, 36: null, 37: null, 38: null,
  44: null, 45: null, 46: null, 47: null
};

export function initDeckHeads(){
  for(const [n, spec] of Object.entries(HEADS)){
    const stage = document.getElementById(`stage${n}`);
    const h2 = stage && stage.querySelector(':scope > h2');
    if(!h2 || stage.querySelector(':scope > .deck-head')) continue;
    const [pill, who, say] = spec || [];
    const c = who ? charById(who) : null;
    const head = document.createElement('header');
    head.className = 'deck-head';
    head.innerHTML = `<div class="deck-head-title">${pill ? `<span class="deck-kicker">${pill}</span>` : ''}</div>` +
      (c ? `<div class="deck-head-host">${charSvg(c, 'deck-head-char')}<p class="deck-head-bubble">${say}</p></div>` : '');
    stage.insertBefore(head, h2);
    head.firstChild.appendChild(h2);
    stage.classList.add('decked');
    if(spec) stage.style.setProperty('--deck', c ? c.color : '#0E9594');
  }
}
