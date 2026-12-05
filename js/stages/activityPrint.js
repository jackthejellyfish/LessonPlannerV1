/* =========================================================
   PRINTING AN ACTIVITY HANDOUT (Running dictation, Survey, Reading,
   Role-play, Word search, Bingo, Gallery walk)
   Same trick as the rules and worksheet prints: fill a hidden
   container, mark it .active-print (css/print.css hides everything
   else when printing), print, then unmark it.

   `tight` drops the container's own page padding, for prints that lay
   out whole A4 pages themselves (the Gallery walk's posters and its
   two-to-a-page answer sheets, and the bingo cards, use their own @page
   margins).
========================================================= */
export function printActivity(html, { tight = false } = {}){
  const box = document.getElementById('printableActivity');
  box.innerHTML = html;
  ['printableRules', 'printableWorksheet'].forEach(id => document.getElementById(id).classList.remove('active-print'));
  box.classList.toggle('pa-tight', tight);
  box.classList.add('active-print');
  window.print();
  setTimeout(() => box.classList.remove('active-print'), 500);
}
