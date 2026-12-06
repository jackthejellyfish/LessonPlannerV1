import { escapeHtml } from './utils.js';
import { teamColorVars } from './teamColorPicker.js';
import { isLowQuality } from './quality.js';
import { beep } from './audio.js';

/* =========================================================
   THE VICTORY SCREEN (2026-12-05: "make the victory screen more
   exciting and fun")
   Every game ends in its own play area's game-over banner
   (`#<prefix>GameOverBanner`, filled by finishTeamGame() in
   teamGameFlow.js). This builds what goes in it:
   - a trophy that drops in and bounces, with Jack the jellyfish
     dancing either side of it, under slowly turning rays;
   - the winner's name popping in letter by letter, in the winning
     team's colour (gold for a tie);
   - a podium with the top three teams rising up, scores on top;
   - confetti falling and fireworks bursting for a few seconds.

   Performance (weak classroom PCs): it is all CSS animation of
   transform and opacity on small elements, and every animation is
   finite: after about eight seconds nothing moves, however long the
   class celebrates. The game under it has stopped by then. Lite mode
   gets a third of the confetti, fewer fireworks and no rays.
========================================================= */
const CONFETTI_COLORS = ['#FFD23F', '#FF6B6B', '#4FD8F5', '#7CFFB2', '#FF6FB5', '#A78BFA', '#FFFFFF', '#FF9F1C'];

export function trophySVG(){
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    <path d="M30 22 H14 Q8 22 9 30 Q12 50 34 54" fill="none" stroke="#E39B00" stroke-width="7" stroke-linecap="round"/>
    <path d="M90 22 H106 Q112 22 111 30 Q108 50 86 54" fill="none" stroke="#E39B00" stroke-width="7" stroke-linecap="round"/>
    <path d="M28 12 H92 V36 Q92 72 60 76 Q28 72 28 36 Z" fill="#FFC83D" stroke="#B87800" stroke-width="3"/>
    <path d="M38 18 V38 Q38 58 52 66" fill="none" stroke="#FFF1B8" stroke-width="6" stroke-linecap="round" opacity="0.8"/>
    <path d="M60 30 L64.5 39.5 L75 40.5 L67 47.5 L69.5 58 L60 52.5 L50.5 58 L53 47.5 L45 40.5 L55.5 39.5 Z" fill="#FFF6D0"/>
    <rect x="52" y="76" width="16" height="14" fill="#E39B00"/>
    <rect x="38" y="90" width="44" height="10" rx="3" fill="#FFC83D" stroke="#B87800" stroke-width="3"/>
    <rect x="32" y="100" width="56" height="12" rx="3" fill="#8B5A2B" stroke="#5E3A17" stroke-width="3"/>
  </svg>`;
}

// Each piece gets its own spot, drift, spin, size, speed and start, so
// the fall never looks like a pattern.
export function confettiHtml(count){
  let s = '';
  for(let i = 0; i < count; i++){
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const x = (i / count) * 100 + (Math.random() - 0.5) * (100 / count);
    const drift = Math.round((Math.random() - 0.5) * 160);
    const spin = Math.round(360 + Math.random() * 720) * (Math.random() < 0.5 ? -1 : 1);
    const dur = (2.6 + Math.random() * 1.8).toFixed(2);
    const delay = (Math.random() * 1.6).toFixed(2);
    const w = Math.round(7 + Math.random() * 7), h = Math.round(w * (0.4 + Math.random() * 0.6));
    const round = i % 5 === 0 ? 'border-radius:50%;' : '';
    s += `<i style="left:${x.toFixed(1)}%;width:${w}px;height:${h}px;background:${color};${round}--drift:${drift}px;--spin:${spin}deg;animation-duration:${dur}s;animation-delay:${delay}s"></i>`;
  }
  return s;
}

// A firework: a ring of sparks flying out from one spot.
export function burstHtml(n, lite){
  const spots = [[18, 26], [80, 22], [30, 62], [72, 58], [50, 16], [12, 70], [88, 68]];
  let s = '';
  for(let b = 0; b < n; b++){
    const [x, y] = spots[b % spots.length];
    const color = CONFETTI_COLORS[(b * 3) % CONFETTI_COLORS.length];
    const sparks = lite ? 8 : 12;
    const delay = (0.5 + b * 0.55).toFixed(2);
    s += `<div class="vic-burst" style="left:${x}%;top:${y}%;--c:${color}">`;
    for(let k = 0; k < sparks; k++){
      s += `<i style="--a:${Math.round(k * 360 / sparks)}deg;animation-delay:${delay}s"></i>`;
    }
    s += '</div>';
  }
  return s;
}

// Places: 1 + the number of teams with more points, so a tie shares a
// place. The top three by score stand on the podium, 2nd - 1st - 3rd.
function podiumHtml(teams){
  const ranked = teams.map(t => ({ t, place: 1 + teams.filter(o => o.total > t.total).length }))
    .sort((a, b) => a.place - b.place).slice(0, 3);
  const order = ranked.length === 3 ? [ranked[1], ranked[0], ranked[2]]
    : ranked.length === 2 ? [ranked[1], ranked[0]] : ranked;
  const label = (p) => p === 1 ? '1st' : p === 2 ? '2nd' : p === 3 ? '3rd' : `${p}th`;
  return order.map(({ t, place }) => `
    <li class="vic-step place-${Math.min(place, 3)}" style="${teamColorVars(t.color)}">
      <span class="vic-step-name">${escapeHtml(t.name)}</span>
      <span class="vic-step-score">${t.total}</span>
      <span class="vic-step-block"><span class="vic-step-place">${label(place)}</span></span>
    </li>`).join('');
}

export function showVictory(prefix, teams, winnerText){
  const banner = document.getElementById(`${prefix}GameOverBanner`);
  if(!banner) return;
  const lite = isLowQuality();
  const top = Math.max(...teams.map(t => t.total));
  const winners = teams.filter(t => t.total === top);
  const tie = winners.length > 1;
  // The name pops in a letter at a time (spaces kept as spaces).
  let i = 0;
  const letters = [...winnerText].map(ch => ch === ' '
    ? ' '
    : `<span style="animation-delay:${(0.55 + 0.045 * i++).toFixed(3)}s">${escapeHtml(ch)}</span>`).join('');
  banner.classList.add('victory');
  banner.classList.toggle('vic-tie', tie);
  banner.style.cssText = tie ? '' : teamColorVars(winners[0].color);
  banner.innerHTML = `
    <div class="vic-rays" aria-hidden="true"></div>
    <div class="vic-confetti" aria-hidden="true">${confettiHtml(lite ? 16 : 48)}</div>
    <div class="vic-bursts" aria-hidden="true">${burstHtml(lite ? 3 : 6, lite)}</div>
    <div class="vic-card">
      <div class="game-over-title">Game over</div>
      <div class="vic-hero">
        <img class="vic-jack vic-jack-l" src="img/jellyfish.svg" alt="" width="64" height="64">
        <div class="vic-trophy">${trophySVG()}<i class="vic-sparkle s1"></i><i class="vic-sparkle s2"></i><i class="vic-sparkle s3"></i><i class="vic-sparkle s4"></i></div>
        <img class="vic-jack vic-jack-r" src="img/jellyfish.svg" alt="" width="64" height="64">
      </div>
      <div class="game-over-winner" id="${prefix}GameOverWinner">${letters}</div>
      ${teams.length > 1 ? `<ol class="vic-podium">${podiumHtml(teams)}</ol>` : ''}
    </div>`;
  // A little "pop pop pop" of fireworks after the fanfare.
  [0.9, 1.4, 1.95, 2.5].forEach((t, k) => beep(700 + k * 140, 0.08, 'triangle', 0.07, t));
}
