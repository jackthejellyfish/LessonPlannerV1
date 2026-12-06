/* =========================================================
   SEA LADDERS' CHARACTERS (added 2026-12-06)
   "For this game you pick different characters rather than colours:
   make some silly fun characters to pick from."

   Eight sea creatures, each a small SVG (viewBox 0 0 100 100, standing
   on the bottom edge), each in its own colour: the colour becomes the
   team's colour everywhere else (the scoreboard, the result cards), so
   the colour picker is replaced, not lost.
========================================================= */
const INK = '#1D2430';
const eye = (x, y, r = 7, look = 1) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + look * r * 0.3}" cy="${y + 1}" r="${r * 0.5}" fill="${INK}"/><circle cx="${x + look * r * 0.3 - 1.5}" cy="${y - 1}" r="${r * 0.18}" fill="#fff"/>`;
const blush = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3" fill="#FF7FA8" opacity="0.6"/>`;
const smile = (x, y, w = 12) => `<path d="M${x - w / 2} ${y} Q${x} ${y + w * 0.6} ${x + w / 2} ${y}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;

export const SEA_CHARACTERS = [
  {
    id: 'crab', name: 'Captain Clawdia', color: '#E84A4A', line: 'Arr! Pinch pinch!',
    svg: () => `
      <g stroke="${INK}" stroke-width="3" stroke-linecap="round">
        <path d="M30 78 L16 92 M36 82 L26 96 M70 78 L84 92 M64 82 L74 96" fill="none"/>
        <path d="M28 60 Q12 52 12 36" fill="none"/><path d="M72 60 Q88 52 88 36" fill="none"/>
      </g>
      <path d="M2 30 Q4 14 16 18 L12 30 L22 28 Q22 40 10 40 Q2 40 2 30Z" fill="#E84A4A" stroke="${INK}" stroke-width="3"/>
      <path d="M98 30 Q96 14 84 18 L88 30 L78 28 Q78 40 90 40 Q98 40 98 30Z" fill="#E84A4A" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="50" cy="70" rx="30" ry="20" fill="#E84A4A" stroke="${INK}" stroke-width="3"/>
      <path d="M40 52 L38 38 M60 52 L62 38" stroke="${INK}" stroke-width="3"/>
      ${eye(38, 34, 7)}${eye(62, 34, 7)}
      <path d="M22 22 Q50 2 78 22 L72 28 Q50 18 28 28Z" fill="#2B2F3A" stroke="${INK}" stroke-width="2.5"/>
      <circle cx="50" cy="15" r="3.5" fill="#fff"/>
      ${blush(34, 74)}${blush(66, 74)}${smile(50, 72, 14)}`
  },
  {
    id: 'puffer', name: 'Sir Puffington', color: '#F59F00', line: 'I say! Splendid!',
    svg: () => `
      <path d="M86 50 L99 38 L99 64Z" fill="#F59F00" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      ${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; const x = 48 + Math.cos(a) * 38, y = 54 + Math.sin(a) * 36; const x2 = 48 + Math.cos(a) * 46, y2 = 54 + Math.sin(a) * 44; return `<path d="M${(x - Math.sin(a) * 4).toFixed(1)} ${(y + Math.cos(a) * 4).toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${(x + Math.sin(a) * 4).toFixed(1)} ${(y - Math.cos(a) * 4).toFixed(1)}" fill="#FFE08A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`; }).join('')}
      <circle cx="48" cy="54" r="38" fill="#FFC23D" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="44" cy="68" rx="24" ry="14" fill="#FFF0C2"/>
      ${eye(32, 44, 8, -1)}${eye(58, 44, 8, -1)}
      <circle cx="58" cy="44" r="11" fill="none" stroke="#B8860B" stroke-width="2.5"/>
      <path d="M68 48 Q76 60 70 72" fill="none" stroke="#B8860B" stroke-width="1.5"/>
      <ellipse cx="40" cy="64" rx="6" ry="5" fill="#E8577A" stroke="${INK}" stroke-width="2.5"/>
      <path d="M58 66 Q66 60 70 68" fill="#F59F00" stroke="${INK}" stroke-width="2.5"/>`
  },
  {
    id: 'octopus', name: 'Squidgy', color: '#8B5CF6', line: 'Eight arms, zero worries!',
    svg: () => `
      ${[18, 36, 64, 82].map((x, i) => `<path d="M${x} 62 Q${x + (i < 2 ? -10 : 10)} 80 ${x + (i < 2 ? 4 : -4)} 90 Q${x + (i < 2 ? 12 : -12)} 96 ${x + (i < 2 ? 8 : -8)} 84" fill="none" stroke="#8B5CF6" stroke-width="10" stroke-linecap="round"/>`).join('')}
      <path d="M14 62 Q14 12 50 12 Q86 12 86 62 Q50 72 14 62Z" fill="#A47BFF" stroke="${INK}" stroke-width="3"/>
      <circle cx="30" cy="30" r="4" fill="#C9B1FF"/><circle cx="68" cy="24" r="3" fill="#C9B1FF"/>
      <path d="M22 40 L46 40 L44 50 Q34 56 26 50Z M54 40 L78 40 L74 50 Q66 56 56 50Z" fill="${INK}"/>
      <path d="M46 42 L54 42" stroke="${INK}" stroke-width="3"/>
      <path d="M28 43 L34 43" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
      ${blush(26, 58)}${blush(74, 58)}${smile(50, 56, 16)}`
  },
  {
    id: 'turtle', name: 'Turbo Tim', color: '#2F9E44', line: 'Slow? Not me! ZOOM!',
    svg: () => `
      <ellipse cx="22" cy="86" rx="12" ry="7" fill="#7FD68A" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="66" cy="88" rx="12" ry="7" fill="#7FD68A" stroke="${INK}" stroke-width="3"/>
      <circle cx="80" cy="48" r="16" fill="#7FD68A" stroke="${INK}" stroke-width="3"/>
      <path d="M64 44 Q80 22 96 42 L96 46 L64 48Z" fill="#E84A4A" stroke="${INK}" stroke-width="2.5"/>
      <rect x="72" y="42" width="22" height="9" rx="4.5" fill="#9BE7FF" stroke="${INK}" stroke-width="2.5"/>
      ${smile(84, 56, 10)}
      <path d="M8 82 Q8 36 44 34 Q70 36 72 82Z" fill="#2F9E44" stroke="${INK}" stroke-width="3"/>
      <path d="M40 46 L52 52 L52 66 L40 72 L28 66 L28 52Z" fill="#45B95C" stroke="${INK}" stroke-width="2.5"/>
      <path d="M16 70 L28 66 M52 66 L66 72 M40 46 L40 36" stroke="${INK}" stroke-width="2.5"/>
      <rect x="6" y="78" width="68" height="8" rx="4" fill="#FFD93D" stroke="${INK}" stroke-width="2.5"/>
      <text x="40" y="85" text-anchor="middle" font-size="7" font-weight="900" fill="${INK}" font-family="Arial">TURBO</text>`
  },
  {
    id: 'shark', name: 'Party Fin', color: '#1C64D6', line: 'Is it a party? It’s a PARTY!',
    svg: () => `
      <path d="M6 60 L0 40 L18 54 Z M6 64 L0 84 L18 70Z" fill="#3D7BFF" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M14 62 Q40 32 74 40 Q96 46 98 62 Q90 82 60 84 Q30 84 14 62Z" fill="#5C93FF" stroke="${INK}" stroke-width="3"/>
      <path d="M44 38 L50 16 L62 40" fill="#5C93FF" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M50 18 L56 0 L66 22Z" fill="#FFD93D" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M53 10 L62 14 M51 16 L64 20" stroke="#FF6FB5" stroke-width="2.5"/>
      <circle cx="56" cy="0" r="4" fill="#FF6FB5" stroke="${INK}" stroke-width="2"/>
      <path d="M40 74 Q70 88 92 66 Q70 72 40 74Z" fill="#E8F2FF" stroke="${INK}" stroke-width="2.5"/>
      <path d="M58 74 L61 80 L64 74 L67 79 L70 73 L73 78 L76 72" fill="#fff" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      ${eye(76, 54, 7)}
      <path d="M30 60 Q34 56 36 62 M34 64 Q38 60 40 66" fill="none" stroke="${INK}" stroke-width="2"/>`
  },
  {
    id: 'jelly', name: 'Wobbles', color: '#E0457B', line: 'Wibble wobble, here I go!',
    svg: () => `
      ${[26, 40, 54, 68].map((x, i) => `<path d="M${x + 4} 60 Q${x - 4} 72 ${x + 4} 82 Q${x + 10} 92 ${x + 2} 98" fill="none" stroke="#FF9CC5" stroke-width="5" stroke-linecap="round"/>`).join('')}
      <path d="M12 62 Q12 14 50 14 Q88 14 88 62 Q80 56 72 62 Q64 56 56 62 Q48 56 40 62 Q32 56 24 62 Q18 56 12 62Z" fill="#FF8DBA" stroke="${INK}" stroke-width="3"/>
      <path d="M24 30 Q30 22 40 22" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
      <path d="M50 16 L36 6 L36 24Z M50 16 L64 6 L64 24Z" fill="#FFD93D" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="50" cy="16" r="4.5" fill="#FFD93D" stroke="${INK}" stroke-width="2.5"/>
      ${eye(38, 40, 7)}${eye(62, 40, 7)}
      ${blush(30, 50)}${blush(70, 50)}
      <ellipse cx="50" cy="52" rx="5" ry="4" fill="${INK}"/>`
  },
  {
    id: 'seahorse', name: 'Professor Neigh', color: '#FF6B35', line: 'Fascinating! Simply fascinating.',
    svg: () => `
      <path d="M44 96 Q30 92 34 80 Q38 70 50 72 Q62 74 62 60 Q62 46 52 40 Q60 34 58 22 Q56 10 42 10 Q30 10 26 20 L8 22 Q6 30 12 32 L28 32 Q32 40 40 44 Q48 50 46 60 Q34 58 26 70 Q20 84 30 94 Q36 100 46 98Z" fill="#FF8A3D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M60 30 L70 26 L64 36 L74 36 L64 44 L70 50 L60 52" fill="#FFD0A8" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M48 52 Q54 56 52 64 M50 60 Q56 64 52 70" fill="none" stroke="#D9561A" stroke-width="2.5"/>
      <circle cx="40" cy="20" r="7" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="38" cy="21" r="3.2" fill="${INK}"/>
      <circle cx="40" cy="20" r="10" fill="none" stroke="${INK}" stroke-width="2.5"/>
      <path d="M30 20 L26 21" stroke="${INK}" stroke-width="2.5"/>
      <path d="M12 34 Q18 40 24 34 Q30 40 34 34" fill="#7A4A1C" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
  },
  {
    id: 'narwhal', name: 'Noodle', color: '#0E9594', line: 'Doughnut worry, be happy!',
    svg: () => `
      <path d="M18 70 L2 58 L4 82Z" fill="#22C3DD" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M62 40 L96 6" stroke="#FFF3C4" stroke-width="7" stroke-linecap="round"/>
      <path d="M62 40 L96 6" stroke="${INK}" stroke-width="1.5" stroke-dasharray="4 4"/>
      <circle cx="82" cy="20" r="8" fill="none" stroke="#C47A3D" stroke-width="7"/>
      <circle cx="82" cy="20" r="8" fill="none" stroke="#FF8DBA" stroke-width="4" stroke-dasharray="3 2"/>
      <path d="M14 70 Q14 38 50 36 Q86 36 88 66 Q86 92 50 92 Q20 92 14 70Z" fill="#3FD3E8" stroke="${INK}" stroke-width="3"/>
      <path d="M24 76 Q50 92 80 74 Q60 82 24 76Z" fill="#DDF8FF"/>
      <circle cx="28" cy="50" r="2.5" fill="#1C8FA6"/><circle cx="36" cy="44" r="2" fill="#1C8FA6"/>
      ${eye(58, 56, 6)}${eye(76, 56, 6)}
      ${blush(52, 68)}${blush(82, 66)}${smile(67, 66, 12)}`
  }
];

export function charById(id){ return SEA_CHARACTERS.find(c => c.id === id) || SEA_CHARACTERS[0]; }
export function charByColor(color){ return SEA_CHARACTERS.find(c => c.color === color) || null; }
export function charSvg(c, cls = ''){
  return `<svg class="sea-char ${cls}" viewBox="-4 -6 108 108" aria-hidden="true">${c.svg()}</svg>`;
}
