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

// stage -> [pill, character, what the character says]. The IELTS
// activity pages (44-47) have characters of their own, so no host.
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
  33: ['IELTS Speaking', 'seahorse', 'Here’s what we’ll do today.'],
  34: ['Vocabulary', 'narwhal', 'Guess the word from the picture!'],
  41: ['Vocabulary', 'turtle', 'Answer, then check!'],
  35: ['Strategy', 'puffer', 'Make your answers longer.'],
  36: ['Part 1', 'shark', 'Answer, reason, example!'],
  37: ['Part 2', 'octopus', 'One minute to plan, two to speak.'],
  38: ['Part 3', 'jelly', 'Give your opinion and say why.'],
  44: ['Class game', null],
  45: ['Class game', null],
  46: ['Class game', null],
  47: ['Role-play', null]
};

export function initDeckHeads(){
  for(const [n, [pill, who, say]] of Object.entries(HEADS)){
    const stage = document.getElementById(`stage${n}`);
    const h2 = stage && stage.querySelector(':scope > h2');
    if(!h2 || stage.querySelector(':scope > .deck-head')) continue;
    const c = who ? charById(who) : null;
    const head = document.createElement('header');
    head.className = 'deck-head';
    head.innerHTML = `<div class="deck-head-title"><span class="deck-kicker">${pill}</span></div>` +
      (c ? `<div class="deck-head-host">${charSvg(c, 'deck-head-char')}<p class="deck-head-bubble">${say}</p></div>` : '');
    stage.insertBefore(head, h2);
    head.firstChild.appendChild(h2);
    stage.classList.add('decked');
    stage.style.setProperty('--deck', c ? c.color : '#0E9594');
  }
}
