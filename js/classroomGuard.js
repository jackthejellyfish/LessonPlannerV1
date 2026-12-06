/* =========================================================
   CLASSROOM GUARD (2026-12-06)

   Feedback: "students will accidentally right click and open inspect
   ... is there a way to disable this to reduce chaos during games?"

   A web page can't lock the browser, but it can turn off the slips
   that happen on a shared board:

     - the right-click menu (and so "Inspect"), everywhere except in a
       text box, where it is the way to paste and fix spellings;
     - the developer-tools keys: F12, Ctrl+Shift+I / J / C, Ctrl+U;
     - the browser's Back: the mouse's side buttons, Alt+Left, a
       touchpad swipe. Back would leave the app and lose the lesson's
       progress, so the page keeps one history entry in hand and steps
       forward again if Back is used;
     - during a game: reload (F5, Ctrl+R) does nothing, and closing the
       tab asks first;
     - text getting selected and pictures getting dragged by fast
       clicking in a game (css/base.css, body.fullscreen-game).

   The teacher can still open developer tools from the browser's own
   menu. Adding ?dev to the address turns all of this off for working
   on the app.
========================================================= */

const DEV = new URLSearchParams(location.search).has('dev');

const isTextField = (el) => !!(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"]'));
const inGame = () => document.body.classList.contains('fullscreen-game');

function blockDevKeys(e){
  const k = e.key;
  const ctrl = e.ctrlKey || e.metaKey;
  const devTools =
    k === 'F12' ||
    (ctrl && e.shiftKey && /^[ijck]$/i.test(k)) ||
    (ctrl && !e.shiftKey && /^u$/i.test(k));
  const back = e.altKey && (k === 'ArrowLeft' || k === 'ArrowRight');
  const reload = inGame() && (k === 'F5' || (ctrl && /^r$/i.test(k)));
  if(devTools || back || reload){
    e.preventDefault();
    e.stopPropagation();
  }
}

export function initClassroomGuard(){
  if(DEV) return;

  document.addEventListener('contextmenu', (e) => {
    if(!isTextField(e.target)) e.preventDefault();
  }, { capture: true });

  window.addEventListener('keydown', blockDevKeys, { capture: true });

  // Mouse side buttons (3 = back, 4 = forward): Chrome goes back on the
  // button's release unless that is cancelled.
  const sideButton = (e) => { if(e.button === 3 || e.button === 4) e.preventDefault(); };
  window.addEventListener('mouseup', sideButton, { capture: true });
  window.addEventListener('mousedown', sideButton, { capture: true });

  // A dragged picture or SVG leaves a ghost image under the cursor and
  // swallows the click that was meant.
  document.addEventListener('dragstart', (e) => {
    if(!isTextField(e.target)) e.preventDefault();
  });

  // Back from a swipe or the browser's own button: step forward again.
  history.pushState({ guard: true }, '', location.href);
  window.addEventListener('popstate', () => {
    history.pushState({ guard: true }, '', location.href);
  });

  // Closing or reloading the tab mid-game asks first (the browser shows
  // its own "Leave site?" box; the page can't change its words).
  // (Not under a test runner, whose page loads would stall on the box.)
  if(navigator.webdriver) return;
  window.addEventListener('beforeunload', (e) => {
    if(!inGame()) return;
    e.preventDefault();
    e.returnValue = '';
  });
}
