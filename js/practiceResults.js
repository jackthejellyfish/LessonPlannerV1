import { escapeHtml } from './utils.js';
import { isLowQuality } from './quality.js';
import { beep, sfxFanfare } from './audio.js';
import { confettiHtml, burstHtml } from './victory.js';

/* =========================================================
   PRACTICE RESULTS (2026-12-06: "have stats for guided [and
   controlled] at the end and a congratulations screen that is fun,
   like the game winners screen")
   Controlled practice (Stage 3) and Guided practice (Stage 4) end on
   this screen instead of a line of text: up to three stars (by how
   many were right), a headline that matches the result, Jack dancing
   either side, the stats as big tiles that count up, the questions to
   look at again (with their answers), and Try again / Next.

   It is the victory screen's look (confetti and fireworks from
   js/victory.js, css/practice-results.css): CSS transform and opacity
   only, every animation finite. The numbers count up in one short
   requestAnimationFrame run that stops on its own (under a second).

   `log` is one entry per question, in order:
     { right: bool, ms: answer time, timedOut: bool, tries: checks made,
       q: question text, a: the right answer }
========================================================= */

export function practiceStats(log){
  const total = log.length;
  const right = log.filter(e => e.right).length;
  let best = 0, run = 0;
  for(const e of log){ run = e.right ? run + 1 : 0; best = Math.max(best, run); }
  const answered = log.filter(e => e.right);
  const avgMs = answered.length ? answered.reduce((s, e) => s + e.ms, 0) / answered.length : 0;
  const fastMs = answered.length ? Math.min(...answered.map(e => e.ms)) : 0;
  const firstTry = log.filter(e => e.right && (e.tries || 1) === 1).length;
  const pct = total ? Math.round(right / total * 100) : 0;
  const stars = pct >= 90 ? 3 : pct >= 60 ? 2 : 1;   // finishing always earns one
  return { total, right, pct, best, avgMs, fastMs, firstTry, stars };
}

function headline(pct){
  if(pct === 100) return 'PERFECT!';
  if(pct >= 80) return 'Amazing work!';
  if(pct >= 60) return 'Great job!';
  if(pct >= 40) return 'Good effort!';
  return 'Keep practising!';
}

function starSVG(){
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6 L62.5 36 L95 38.5 L70 59.5 L78 92 L50 74.5 L22 92 L30 59.5 L5 38.5 L37.5 36 Z"/></svg>`;
}

const secs = (ms) => (ms / 1000).toFixed(1);

// Shows the results in `host` (the stage's .stage-body), hiding what was
// there; `hidePracticeResults(host)` puts it back.
export function showPracticeResults(host, { title, score, log, tiles, nextLabel, onRetry, onNext }){
  hidePracticeResults(host);
  const s = practiceStats(log);
  const lite = isLowQuality();
  host.classList.add('pr-showing');
  const missed = log.filter(e => !e.right);
  const words = headline(s.pct);
  let k = 0;
  const letters = [...words].map(ch => ch === ' ' ? ' '
    : `<span style="animation-delay:${(0.9 + 0.05 * k++).toFixed(2)}s">${escapeHtml(ch)}</span>`).join('');
  const tileList = tiles(s, score);
  const panel = document.createElement('div');
  panel.className = `pr-results pr-stars-${s.stars}`;
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', `${title} results`);
  panel.innerHTML = `
    <div class="pr-confetti" aria-hidden="true">${confettiHtml(lite ? 14 : 40)}</div>
    <div class="pr-bursts" aria-hidden="true">${s.stars >= 2 ? burstHtml(lite ? 2 : 4, lite) : ''}</div>
    <div class="pr-card">
      <p class="pr-eyebrow">${escapeHtml(title)} complete</p>
      <div class="pr-hero">
        <img class="pr-jack pr-jack-l" src="img/jellyfish.svg" alt="" width="64" height="64">
        <div class="pr-stars" aria-label="${s.stars} of 3 stars">
          ${[0, 1, 2].map(i => `<span class="pr-star${i < s.stars ? ' on' : ''}" style="animation-delay:${(0.25 + i * 0.28).toFixed(2)}s">${starSVG()}</span>`).join('')}
        </div>
        <img class="pr-jack pr-jack-r" src="img/jellyfish.svg" alt="" width="64" height="64">
      </div>
      <h3 class="pr-headline">${letters}</h3>
      <ul class="pr-tiles">
        ${tileList.map((t, i) => `
          <li class="pr-tile${t.big ? ' big' : ''}" style="animation-delay:${(1.3 + i * 0.12).toFixed(2)}s">
            <span class="pr-tile-val"><span class="pr-tile-num" data-to="${t.value}" data-dec="${t.dec || 0}">${t.dec ? Number(0).toFixed(t.dec) : 0}</span><span class="pr-tile-unit">${t.unit || ''}</span></span>
            <span class="pr-tile-label">${t.label}</span>
          </li>`).join('')}
      </ul>
      ${missed.length ? `
        <div class="pr-review">
          <p class="pr-review-title">Let's look at ${missed.length === 1 ? 'this one' : `these ${missed.length}`} again</p>
          <ol class="pr-review-list">
            ${missed.map(e => `<li><span class="pr-review-q">${escapeHtml(e.q)}</span><span class="pr-review-a">${escapeHtml(e.a)}</span></li>`).join('')}
          </ol>
        </div>` : `<p class="pr-allright">Every single one right. Brilliant!</p>`}
      <div class="pr-actions">
        <button class="btn btn-ghost pr-retry" type="button">↺ Try again</button>
        <button class="btn btn-primary pr-next" type="button">${escapeHtml(nextLabel)}</button>
      </div>
    </div>`;
  host.appendChild(panel);
  panel.querySelector('.pr-retry').addEventListener('click', onRetry);
  panel.querySelector('.pr-next').addEventListener('click', onNext);

  // Sound: the fanfare, then a ding per star as it lands.
  sfxFanfare();
  for(let i = 0; i < s.stars; i++) beep(880 + i * 220, 0.12, 'triangle', 0.1, 0.45 + i * 0.28);

  // The numbers count up once, in under a second, then the loop ends.
  const nums = Array.from(panel.querySelectorAll('.pr-tile-num'));
  const start = performance.now() + 1300;
  function tick(now){
    const t = Math.min(1, Math.max(0, (now - start) / 800));
    const ease = 1 - Math.pow(1 - t, 3);
    for(const el of nums){
      const to = Number(el.dataset.to), dec = Number(el.dataset.dec);
      el.textContent = (to * ease).toFixed(dec);
    }
    if(t < 1 && panel.isConnected) panel._raf = requestAnimationFrame(tick);
  }
  panel._raf = requestAnimationFrame(tick);
  return s;
}

export function hidePracticeResults(host){
  if(!host) return;
  host.classList.remove('pr-showing');
  host.querySelectorAll(':scope > .pr-results').forEach(p => {
    if(p._raf) cancelAnimationFrame(p._raf);
    p.remove();
  });
}

export { secs as practiceSecs };
