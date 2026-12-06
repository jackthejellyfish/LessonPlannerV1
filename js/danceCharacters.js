/* =========================================================
   JELLY DANCE CHARACTERS (2026-12-06)
   "Jelly dance: character selection would be great for this."

   Eight jellyfish dancers to pick from, each a colour and an outfit.
   The outfit is drawn by drawOutfit() inside the dancer's own bell
   (js/stages/jellydance.js drawJelly), so it squashes, stretches and
   spins with every move. Hats are a little loose: when the dancer
   squashes they pop up off its head and wobble back down.

   Canvas paths only (a few shapes each), so a dancer costs about the
   same to draw as before.
========================================================= */

export const DANCE_CHARS = [
  { id: 'jack',    name: 'Jack',          color: '#B7A4E6', light: '#D6CAF6', outfit: 'none' },
  { id: 'disco',   name: 'Disco Dot',     color: '#FF8FD8', light: '#FFC4EC', outfit: 'afro' },
  { id: 'dj',      name: 'DJ Wobble',     color: '#7FE8FF', light: '#C8F6FF', outfit: 'headphones' },
  { id: 'queen',   name: 'Queen Bloop',   color: '#FFD45E', light: '#FFECAA', outfit: 'crown' },
  { id: 'cowboy',  name: 'Cowboy Squish', color: '#FF9F5A', light: '#FFD2AE', outfit: 'cowboy' },
  { id: 'sir',     name: 'Sir Jiggles',   color: '#8BE38B', light: '#C9F5C9', outfit: 'tophat' },
  { id: 'party',   name: 'Party Pete',    color: '#6FA8FF', light: '#BFD8FF', outfit: 'partyhat' },
  { id: 'rocky',   name: 'Rocky',         color: '#C08BFF', light: '#E2CCFF', outfit: 'mohawk' }
];

function fillPath(ctx, color, pts){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for(let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}
function roundRect(ctx, x, y, w, h, rad, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rad);
  ctx.fill();
}
function shades(ctx, r, color, lens){
  // Two round lenses over the eyes and a bridge.
  ctx.fillStyle = lens;
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.24, r * 0.17, 0, Math.PI * 2);
  ctx.arc(r * 0.3, -r * 0.24, r * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.24, r * 0.17, 0, Math.PI * 2);
  ctx.moveTo(r * 0.47, -r * 0.24);
  ctx.arc(r * 0.3, -r * 0.24, r * 0.17, 0, Math.PI * 2);
  ctx.moveTo(-r * 0.13, -r * 0.27);
  ctx.lineTo(r * 0.13, -r * 0.27);
  ctx.stroke();
  // A glint.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(-r * 0.36, -r * 0.3, r * 0.045, 0, Math.PI * 2);
  ctx.arc(r * 0.24, -r * 0.3, r * 0.045, 0, Math.PI * 2);
  ctx.fill();
}

// In the bell's own frame (its middle at 0, 0, its top at about -0.93r).
// `pose` is the dancer's pose: a squash (sy < 1) lifts the hat.
export function drawOutfit(ctx, r, outfit, pose, now){
  if(!outfit || outfit === 'none') return;
  const lift = Math.max(0, 1 - pose.sy) * r * 2.4 + Math.max(0, pose.arms - 0.5) * r * 0.3;
  const tilt = Math.sin(now / 170) * 0.05 - pose.rot * 0.35;
  const hat = (draw) => {
    ctx.save();
    ctx.translate(0, -r * 0.82 - lift);
    ctx.rotate(tilt);
    draw();
    ctx.restore();
  };
  switch(outfit){
    case 'afro': {
      ctx.fillStyle = '#6A2C91';
      ctx.beginPath();
      for(const [x, y, s] of [[-0.78, -0.62, 0.34], [-0.5, -0.98, 0.4], [0, -1.12, 0.44], [0.5, -0.98, 0.4], [0.78, -0.62, 0.34]]){
        ctx.moveTo(r * x + r * s, r * y - lift * 0.4);
        ctx.arc(r * x, r * y - lift * 0.4, r * s, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.fillStyle = '#8E44B8';
      ctx.beginPath();
      ctx.arc(-r * 0.2, -r * 1.2 - lift * 0.4, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      shades(ctx, r, '#2A2F3A', '#FFD84D');
      break;
    }
    case 'headphones': {
      ctx.strokeStyle = '#2A2F3A';
      ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.beginPath();
      ctx.arc(0, -r * 0.18, r * 1.0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      for(const side of [-1, 1]){
        roundRect(ctx, side * r * 1.02 - r * 0.17, -r * 0.5, r * 0.34, r * 0.56, r * 0.14, '#2A2F3A');
        roundRect(ctx, side * r * 1.02 - r * 0.1, -r * 0.42, r * 0.2, r * 0.4, r * 0.08, '#FF4FA3');
      }
      break;
    }
    case 'crown':
      hat(() => {
        fillPath(ctx, '#FFC93C', [[-r * 0.46, 0], [-r * 0.5, -r * 0.5], [-r * 0.24, -r * 0.24], [0, -r * 0.62], [r * 0.24, -r * 0.24], [r * 0.5, -r * 0.5], [r * 0.46, 0]]);
        ctx.fillStyle = '#E8475F';
        ctx.beginPath(); ctx.arc(0, -r * 0.14, r * 0.09, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4DA3FF';
        ctx.beginPath();
        ctx.arc(-r * 0.28, -r * 0.1, r * 0.06, 0, Math.PI * 2);
        ctx.arc(r * 0.28, -r * 0.1, r * 0.06, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    case 'cowboy':
      hat(() => {
        ctx.fillStyle = '#8B5A2B';
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.95, r * 0.17, 0, 0, Math.PI * 2); ctx.fill();
        roundRect(ctx, -r * 0.46, -r * 0.56, r * 0.92, r * 0.58, [r * 0.3, r * 0.3, r * 0.06, r * 0.06], '#A06A35');
        roundRect(ctx, -r * 0.46, -r * 0.16, r * 0.92, r * 0.13, 0, '#5B3A1E');
        ctx.fillStyle = '#FFD84D';
        ctx.beginPath(); ctx.arc(r * 0.2, -r * 0.1, r * 0.06, 0, Math.PI * 2); ctx.fill();
      });
      break;
    case 'tophat':
      hat(() => {
        ctx.fillStyle = '#22252E';
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.62, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
        roundRect(ctx, -r * 0.38, -r * 0.8, r * 0.76, r * 0.82, r * 0.05, '#22252E');
        roundRect(ctx, -r * 0.38, -r * 0.24, r * 0.76, r * 0.14, 0, '#E8475F');
      });
      // A monocle and its chain.
      ctx.strokeStyle = '#E0A800';
      ctx.lineWidth = Math.max(1, r * 0.055);
      ctx.beginPath();
      ctx.arc(r * 0.3, -r * 0.24, r * 0.19, 0, Math.PI * 2);
      ctx.moveTo(r * 0.44, -r * 0.12);
      ctx.quadraticCurveTo(r * 0.62, r * 0.05, r * 0.5, r * 0.2);
      ctx.stroke();
      break;
    case 'partyhat':
      hat(() => {
        fillPath(ctx, '#FF6B6B', [[-r * 0.38, 0], [r * 0.38, 0], [r * 0.08, -r * 0.95]]);
        ctx.strokeStyle = '#FFE36B';
        ctx.lineWidth = Math.max(1.5, r * 0.08);
        ctx.beginPath();
        ctx.moveTo(-r * 0.26, -r * 0.3); ctx.lineTo(r * 0.3, -r * 0.18);
        ctx.moveTo(-r * 0.12, -r * 0.6); ctx.lineTo(r * 0.2, -r * 0.52);
        ctx.stroke();
        ctx.fillStyle = '#FFE36B';
        ctx.beginPath(); ctx.arc(r * 0.08, -r * 0.98, r * 0.13, 0, Math.PI * 2); ctx.fill();
      });
      // A bow tie under the smile.
      fillPath(ctx, '#FF6B6B', [[0, r * 0.12], [-r * 0.24, r * 0.02], [-r * 0.24, r * 0.24]]);
      fillPath(ctx, '#FF6B6B', [[0, r * 0.12], [r * 0.24, r * 0.02], [r * 0.24, r * 0.24]]);
      ctx.fillStyle = '#C93C3C';
      ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.06, 0, Math.PI * 2); ctx.fill();
      break;
    case 'mohawk': {
      const spikes = ['#FF4FA3', '#FF9142', '#FFE36B', '#FF9142', '#FF4FA3'];
      spikes.forEach((c, i) => {
        const x = (i - 2) * r * 0.2;
        const tall = (i === 2 ? 0.62 : i % 2 ? 0.5 : 0.38) * r + lift * 0.5;
        fillPath(ctx, c, [[x - r * 0.12, -r * 0.82], [x + r * 0.12, -r * 0.82], [x + Math.sin(now / 150 + i) * r * 0.04, -r * 0.82 - tall]]);
      });
      shades(ctx, r, '#14161C', '#14161C');
      break;
    }
  }
}
