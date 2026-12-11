/* =========================================================
   FIT A LESSON PAGE TO THE SCREEN (2026-12-06)

   Feedback: "Running dictation has overlap on the sentences". On a
   1080p board the sixth sentence ran under the footer, and Role-play and
   Dice did the same at other sizes. Their text sizes scale with the
   screen height (css/big-screen.css), but the title and footer around
   them are a fixed size, and how much text a page holds depends on the
   lesson (some role-plays are twice as long as others), so no one set of
   sizes fits every lesson on every screen.

   This measures instead: when the open page's content is taller than
   its .stage-body, the content is zoomed down until it fits (never
   below 60%). Most pages fit at 100% and are left alone. It runs when a
   page opens, when the window resizes and when the page's content
   changes size (a Bingo view switch, a new lesson); a ResizeObserver
   catches all three without polling.

   Only the class-activity pages use it. The games size themselves, and
   Learn (2) scrolls on purpose. Word search (10) is not here either: its
   board is sized from its own box (container units), so its side panel
   is fitted in CSS instead.
========================================================= */

const FIT_STAGES = new Set([3, 4, 5, 6, 7, 8, 9, 11, 12, 33, 34, 35, 36, 37, 38, 39, 41, 44, 45, 46, 47]);
const MIN_ZOOM = 0.6;
// On a narrow screen (a tablet held upright) a page scrolls instead
// (css/base.css): zooming a stacked page down made its text tiny
// (2026-12-07).
const NARROW = window.matchMedia('(max-width: 900px)');

let current = null;   // the .stage-body being fitted
let observer = null;
let queued = 0;

function fitNow(){
  queued = 0;
  if(!current) return;
  const body = current;
  const kids = Array.from(body.children);
  kids.forEach(k => { k.style.zoom = ''; });
  if(!body.clientHeight || NARROW.matches) return;
  const fits = () => body.scrollHeight <= body.clientHeight + 1;
  if(fits()) return;
  const setZoom = (z) => kids.forEach(k => { k.style.zoom = String(z); });
  // Zooming out also widens the room the text has to wrap in, so the
  // content ends up shorter than in proportion: scaling by have / need
  // overshot (an IELTS page fitted at 76% where 90% fits, 2026-12-08).
  // So start from that estimate, then search between it and 100% for
  // the largest zoom that still fits (six layouts, only when the page
  // opens or changes size).
  let lo = 1;
  for(let i = 0; i < 4 && !fits() && lo > MIN_ZOOM; i++){
    lo = Math.max(MIN_ZOOM, lo * (body.clientHeight / body.scrollHeight) * 0.99);
    setZoom(lo);
  }
  if(!fits()) return; // as small as it goes
  let hi = 1;
  for(let i = 0; i < 6; i++){
    const mid = (lo + hi) / 2;
    setZoom(mid);
    if(fits()) lo = mid; else hi = mid;
  }
  setZoom(lo);
}

function queueFit(){
  if(!queued) queued = requestAnimationFrame(fitNow);
}

// Called by goToStage() after the page is shown and built.
export function fitStagePage(num){
  if(observer) observer.disconnect();
  current = null;
  if(!FIT_STAGES.has(num)) return;
  const body = document.querySelector(`#stage${num} .stage-body`);
  if(!body) return;
  current = body;
  if(!observer) observer = new ResizeObserver(queueFit);
  observer.observe(body);
  Array.from(body.children).forEach(k => observer.observe(k));
  fitNow();
}

// For tests: the zoom the open page was given (1 when it fits as is).
export function debugPageZoom(){
  const k = current && current.firstElementChild;
  return k ? Number(k.style.zoom || 1) : 1;
}
