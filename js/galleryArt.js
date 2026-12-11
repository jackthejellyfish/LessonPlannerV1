/* =========================================================
   GALLERY WALK PICTURES (added 2026-12-04)
   The six pictures each lesson's Gallery walk hangs round the room are
   drawn here as flat SVG, from a small kit of parts: people (with a
   face for how they feel and a pose for what they're doing), animals,
   food, weather, school things and a few symbols (tick, cross, speech
   and thought bubbles, labels). A picture is a SCENE: a background and
   a list of parts placed on a 400 x 300 board (see js/content/gallery.js).

   Every part is drawn with its base at (0, 0), growing upward, so a
   scene places it by where it stands. A child is about 95 units tall.
   SVG, not images: the same picture is a small card on the board and a
   whole A4 page in print, sharp at both sizes, and nothing to download.
   Bold outlines so the posters still read when printed in black and
   white. No gradients (ids would clash between the six pictures on the
   page, and flat colour prints better).
========================================================= */
const INK = '#2D2A32';
const SKIN = ['#F7D7BD', '#E5B48E', '#C08A5F', '#8A5A38'];
const S = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const S1 = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
const FONT = `font-family="Arial, Helvetica, sans-serif" font-weight="700"`;

// Rough width of a line of bold Arial, for sizing labels and bubbles.
function textWidth(t, size){
  let w = 0;
  for(const ch of String(t)) w += /[A-Z@MW]/.test(ch) ? 0.74 : /[mw]/.test(ch) ? 0.9 : /[ .,:;'!|il’]/.test(ch) ? 0.3 : /[0-9]/.test(ch) ? 0.56 : 0.58;
  return w * size;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function text(t, x, y, size = 16, fill = INK, anchor = 'middle', extra = ''){
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" ${FONT} ${extra}>${esc(t)}</text>`;
}
// A thick limb with an outline: the outline stroke, then the colour.
function limb(d, color, w = 7){
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 2.6}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const dot = (x, y, r, fill = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

/* =========================================================
   PEOPLE
   person({ skin, hair, hairStyle, shirt, pants, dress, face, arms, hat, adult })
   face: happy sad sick scared excited bored tired think yuck yum surprised angry
   arms: down up hold head tummy wave point out mouth throat
========================================================= */
const ARMS = {
  down:   [['M13 -58 Q19 -46 19 -35'], ['M-13 -58 Q-19 -46 -19 -35']],
  up:     [['M13 -58 Q23 -70 27 -86'], ['M-13 -58 Q-23 -70 -27 -86']],
  hold:   [['M13 -58 Q18 -46 7 -44'], ['M-13 -58 Q-18 -46 -7 -44']],
  head:   [['M13 -58 Q27 -66 16 -86'], ['M-13 -58 Q-27 -66 -16 -86']],
  tummy:  [['M13 -58 Q19 -48 5 -42'], ['M-13 -58 Q-19 -48 -5 -42']],
  wave:   [['M13 -58 Q26 -64 30 -84'], ['M-13 -58 Q-19 -46 -19 -35']],
  point:  [['M13 -58 Q28 -57 40 -60'], ['M-13 -58 Q-19 -46 -19 -35']],
  out:    [['M13 -58 Q24 -50 31 -42'], ['M-13 -58 Q-24 -50 -31 -42']],
  mouth:  [['M13 -58 Q26 -54 18 -64'], ['M-13 -58 Q-19 -46 -19 -35']],
  throat: [['M13 -58 Q20 -54 5 -63'], ['M-13 -58 Q-19 -46 -19 -35']],
  carry:  [['M13 -58 Q22 -48 24 -38'], ['M-13 -58 Q-22 -48 -24 -38']],
  cheek:  [['M13 -58 Q25 -62 16 -73'], ['M-13 -58 Q-19 -46 -19 -35']]
};
// Where each hand ends up, so a scene can put a thing in it.
const HAND = { down: [19, -35], up: [27, -86], hold: [0, -44], out: [31, -42], wave: [30, -84], point: [40, -60], mouth: [20, -62], carry: [24, -38] };

const GRIP = { umbrella: 34, icecream: 12, gluestick: 14, lemonade: 22, juice: 22, balloons: 18, shoppingbag: 44, bag: 48, passport: 12, popcorn: 12, sandwich: 8, tissues: 8, paintbrush: 26, book: 22, football: 14, medal: 40 };
function held([kind, sc = 0.5, extra = {}], arms, side){
  const hand = HAND[arms];
  if(!hand || arms === 'hold') return place(kind, 0, -24, sc, extra);
  return place(kind, hand[0] * side, hand[1] + (GRIP[kind] == null ? 6 : GRIP[kind]) * sc, sc, extra);
}

function hairBack(style, color){
  if(style === 'long') return `<path d="M-18 -80 Q-20 -99 0 -98 Q20 -99 18 -80 L20 -56 L10 -58 L10 -76 L-10 -76 L-10 -58 L-20 -56 Z" fill="${color}" ${S}/>`;
  if(style === 'pony') return `<path d="M14 -86 Q30 -86 28 -66 Q26 -58 22 -62 Q24 -72 14 -76 Z" fill="${color}" ${S}/>`;
  if(style === 'bunches') return `<circle cx="-19" cy="-80" r="7" fill="${color}" ${S}/><circle cx="19" cy="-80" r="7" fill="${color}" ${S}/>`;
  return '';
}
function hairFront(style, color){
  switch(style){
    case 'bald': return `<path d="M-15 -76 Q-17 -84 -13 -86 M15 -76 Q17 -84 13 -86" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
    case 'curly': return [[-12, -88], [-4, -94], [5, -94], [13, -88], [-16, -80], [16, -80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${color}" ${S1}/>`).join('');
    case 'spiky': return `<path d="M-16 -80 L-15 -92 L-9 -88 L-6 -99 L0 -90 L5 -99 L8 -88 L15 -93 L16 -80 Q8 -86 0 -85 Q-9 -86 -16 -80 Z" fill="${color}" ${S}/>`;
    case 'long': case 'pony': case 'bunches':
      return `<path d="M-16 -79 Q-17 -97 0 -96 Q17 -97 16 -79 Q12 -87 4 -86 Q-2 -91 -8 -86 Q-13 -86 -16 -79 Z" fill="${color}" ${S}/>`;
    default: return `<path d="M-16 -79 Q-17 -97 0 -96 Q17 -97 16 -79 Q10 -88 1 -86 Q-9 -89 -16 -79 Z" fill="${color}" ${S}/>`;
  }
}
function face(kind){
  const eyes = (r = 2.2) => dot(-6, -79, r) + dot(6, -79, r);
  const blush = `<circle cx="-10" cy="-72" r="2.8" fill="#F4919E" opacity="0.75"/><circle cx="10" cy="-72" r="2.8" fill="#F4919E" opacity="0.75"/>`;
  const line = (d) => `<path d="${d}" fill="none" ${S1}/>`;
  switch(kind){
    case 'sad': return eyes() + line('M-6 -68 Q0 -73 6 -68') + line('M-9 -85 L-3 -83 M9 -85 L3 -83');
    case 'sick': return line('M-9 -79 L-3 -79 M3 -79 L9 -79') + line('M-6 -69 Q-3 -72 0 -69 Q3 -66 6 -69') + `<circle cx="-11" cy="-73" r="3" fill="#9CD67E" opacity="0.8"/><circle cx="11" cy="-73" r="3" fill="#9CD67E" opacity="0.8"/>`;
    case 'scared': return `<circle cx="-6" cy="-79" r="4" fill="#fff" ${S1}/><circle cx="6" cy="-79" r="4" fill="#fff" ${S1}/>` + dot(-6, -79, 1.6) + dot(6, -79, 1.6) +
      `<ellipse cx="0" cy="-68" rx="3.6" ry="4.6" fill="${INK}"/>` + line('M-10 -87 L-3 -85 M10 -87 L3 -85');
    case 'excited': return line('M-9 -78 L-6 -82 L-3 -78 M3 -78 L6 -82 L9 -78') + `<path d="M-7 -72 Q0 -60 7 -72 Z" fill="#8E2E3D" ${S1}/>` + blush;
    case 'bored': return line('M-9 -78 L-3 -78 M3 -78 L9 -78') + line('M-9 -81 L-3 -81 M3 -81 L9 -81') + line('M-4 -69 L4 -69');
    case 'tiredhappy': return line('M-9 -79 Q-6 -76 -3 -79 M3 -79 Q6 -76 9 -79') + line('M-5 -71 Q0 -67 5 -71') + blush;
    case 'tired': return line('M-9 -79 Q-6 -76 -3 -79 M3 -79 Q6 -76 9 -79') + line('M-3 -69 Q0 -71 3 -69');
    case 'think': return dot(-5, -81, 2.2) + dot(7, -81, 2.2) + line('M-1 -69 L5 -70');
    case 'yuck': return line('M-9 -81 L-3 -78 M9 -81 L3 -78') + line('M-6 -70 Q0 -74 6 -70') + `<path d="M-1 -70 Q1 -64 4 -70" fill="#E2677A" ${S1}/>`;
    case 'yum': return line('M-9 -78 L-6 -81 L-3 -78 M3 -78 L6 -81 L9 -78') + line('M-6 -71 Q0 -65 6 -71') + `<path d="M2 -69 Q6 -64 7 -70" fill="#E2677A" ${S1}/>` + blush;
    case 'surprised': return `<circle cx="-6" cy="-79" r="3" fill="#fff" ${S1}/><circle cx="6" cy="-79" r="3" fill="#fff" ${S1}/>` + dot(-6, -79, 1.4) + dot(6, -79, 1.4) + `<ellipse cx="0" cy="-68" rx="3" ry="3.6" fill="${INK}"/>`;
    case 'angry': return eyes() + line('M-10 -84 L-3 -81 M10 -84 L3 -81') + line('M-5 -68 Q0 -72 5 -68');
    case 'sleep': return line('M-9 -79 Q-6 -76 -3 -79 M3 -79 Q6 -76 9 -79') + `<ellipse cx="0" cy="-69" rx="2.4" ry="2" fill="${INK}"/>`;
    default: return eyes() + line('M-6 -71 Q0 -65 6 -71') + blush;
  }
}
function hat(kind, color){
  switch(kind){
    case 'party': return `<path d="M-11 -92 L0 -122 L11 -92 Z" fill="${color || '#FF5A8A'}" ${S}/><path d="M-6 -104 L6 -100 M-3 -112 L4 -110" ${S1}/>${dot(0, -123, 4, '#FFD84D')}`;
    case 'crown': return `<path d="M-13 -92 L-15 -110 L-7 -100 L0 -114 L7 -100 L15 -110 L13 -92 Z" fill="#FFC93C" ${S}/>`;
    case 'farmer': return `<ellipse cx="0" cy="-92" rx="27" ry="5" fill="#D9B45A" ${S}/><path d="M-14 -92 Q-14 -108 0 -108 Q14 -108 14 -92 Z" fill="#E8C66B" ${S}/><path d="M-14 -96 L14 -96" stroke="#A0522D" stroke-width="3"/>`;
    case 'chef': return `<path d="M-12 -92 L-12 -104 Q-20 -106 -16 -114 Q-12 -122 -4 -116 Q0 -124 6 -117 Q14 -122 17 -113 Q19 -106 12 -104 L12 -92 Z" fill="#fff" ${S}/>`;
    case 'cap': return `<path d="M-16 -86 Q-16 -102 0 -102 Q16 -102 16 -86 Z" fill="${color || '#E84A4A'}" ${S}/><path d="M12 -88 L30 -86 L16 -84 Z" fill="${color || '#E84A4A'}" ${S}/>`;
    // A graduation cap (2026-12-08, the IELTS Education lesson).
    case 'grad': return `<path d="M-15 -88 L-15 -100 L15 -100 L15 -88 Z" fill="#2B2B2B" ${S}/><path d="M-32 -104 L0 -115 L32 -104 L0 -94 Z" fill="#2B2B2B" ${S}/><path d="M24 -106 L26 -88" stroke="#FFC93C" stroke-width="2.5"/>${dot(26, -87, 3.4, '#FFC93C')}`;
    case 'beanie': return `<path d="M-17 -84 Q-17 -104 0 -104 Q17 -104 17 -84 Z" fill="${color || '#3D7BFF'}" ${S}/>${dot(0, -106, 5, '#fff')}<rect x="-18" y="-88" width="36" height="7" rx="3" fill="#fff" ${S1}/>`;
    default: return '';
  }
}
function person(o = {}){
  const skin = o.skin || SKIN[0];
  const shirt = o.shirt || '#4C8DF6';
  const pants = o.pants || '#3B4A6B';
  const hair = o.hair || '#5B3A29';
  const style = o.hairStyle || 'short';
  const arms = ARMS[o.arms || 'down'] || ARMS.down;
  let s = '';
  // Legs (or a dress), shoes.
  if(o.dress){
    s += limb('M-7 -26 L-7 -6', skin, 5) + limb('M7 -26 L7 -6', skin, 5);
  } else {
    s += `<path d="M-13 -34 L-12 -6 L-2 -6 L-1 -26 L1 -26 L2 -6 L12 -6 L13 -34 Z" fill="${pants}" ${S}/>`;
  }
  s += `<ellipse cx="-8" cy="-4" rx="7.5" ry="3.8" fill="${o.shoes || '#3A3340'}" ${S1}/><ellipse cx="8" cy="-4" rx="7.5" ry="3.8" fill="${o.shoes || '#3A3340'}" ${S1}/>`;
  s += hairBack(style, hair);
  // Body.
  if(o.dress) s += `<path d="M-13 -62 L13 -62 L23 -24 L-23 -24 Z" fill="${shirt}" ${S}/>`;
  else s += `<path d="M-15 -57 Q-15 -62 -9 -62 L9 -62 Q15 -62 15 -57 L14 -32 L-14 -32 Z" fill="${shirt}" ${S}/>`;
  if(o.apron) s += `<path d="M-9 -54 L9 -54 L11 -30 L-11 -30 Z" fill="#fff" ${S1}/>`;
  // Arms behind the head only when they reach up to it.
  const armsSvg = arms.map(([d]) => limb(d, shirt, 7)).join('') +
    arms.map(([d]) => { const m = d.match(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)$/); return m ? `<circle cx="${m[1]}" cy="${m[2]}" r="4" fill="${skin}" ${S1}/>` : ''; }).join('');
  const handsOnHead = o.arms === 'head';
  if(!handsOnHead) s += armsSvg;
  s += `<circle cx="0" cy="-78" r="16" fill="${skin}" ${S}/>`;
  s += hairFront(style, hair);
  s += face(o.face);
  if(o.glasses) s += `<circle cx="-6" cy="-79" r="4.6" fill="none" ${S1}/><circle cx="6" cy="-79" r="4.6" fill="none" ${S1}/><path d="M-1.4 -79 L1.4 -79" ${S1}/>`;
  if(o.beard) s += `<path d="M-14 -74 Q-12 -58 0 -58 Q12 -58 14 -74 Q8 -66 0 -66 Q-8 -66 -14 -74 Z" fill="${hair}" ${S1}/>`;
  if(o.hat) s += hat(o.hat, o.hatColor);
  if(handsOnHead) s += armsSvg;
  if(o.redNose) s += dot(0, -74, 3, '#E2525C');
  if(o.scarf) s += `<path d="M-12 -63 L12 -63 L12 -57 L-12 -57 Z M6 -58 L10 -44 L4 -44 L2 -58 Z" fill="${o.scarf}" ${S1}/>`;
  // Something in the hands: in front of the tummy for "hold", else
  // gripped in the hand (GRIP: how far below its top the hand holds it).
  if(o.holding) s += held(o.holding, o.arms, 1);
  if(o.holdingLeft) s += held(o.holdingLeft, o.arms, -1);
  return o.adult ? `<g transform="scale(1.18)">${s}</g>` : s;
}

/* =========================================================
   ANIMALS
========================================================= */
const ANIMALS = {
  giraffe(){
    return `<path d="M-30 -60 L-28 -2 M-14 -60 L-14 -2 M14 -60 L14 -2 M28 -60 L30 -2" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M-30 -60 L-28 -2 M-14 -60 L-14 -2 M14 -60 L14 -2 M28 -60 L30 -2" stroke="#F2C14E" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="0" cy="-74" rx="40" ry="22" fill="#F2C14E" ${S}/>
      <path d="M22 -86 L40 -178 L56 -176 L42 -80 Z" fill="#F2C14E" ${S}/>
      <ellipse cx="54" cy="-184" rx="20" ry="12" fill="#F2C14E" ${S} transform="rotate(20 54 -184)"/>
      <path d="M44 -196 L42 -208 M52 -196 L52 -208" ${S}/>${dot(42, -209, 3, '#A0522D')}${dot(52, -209, 3, '#A0522D')}
      ${dot(52, -188, 2.4)}<path d="M64 -178 Q68 -176 70 -180" fill="none" ${S1}/>
      ${[[-18, -80], [4, -70], [-6, -86], [20, -76], [-26, -68], [34, -110], [40, -140], [46, -160], [30, -96]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4.5" fill="#C97B2E"/>`).join('')}
      <path d="M-40 -74 Q-52 -66 -50 -52" fill="none" ${S}/>`;
  },
  dog(o){
    const c = o.color || '#C98B4E';
    return `<path d="M-22 -18 L-22 -2 M-10 -18 L-10 -2 M12 -18 L12 -2 M22 -18 L22 -2" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
      <path d="M-22 -18 L-22 -2 M-10 -18 L-10 -2 M12 -18 L12 -2 M22 -18 L22 -2" stroke="${c}" stroke-width="5.4" stroke-linecap="round"/>
      <ellipse cx="0" cy="-24" rx="28" ry="14" fill="${c}" ${S}/>
      <path d="M-26 -28 Q-40 -38 -36 -48" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M-26 -28 Q-40 -38 -36 -48" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="28" cy="-42" r="15" fill="${c}" ${S}/>
      <path d="M18 -52 Q10 -46 14 -32 Q20 -38 22 -48 Z" fill="#7A4E2D" ${S1}/>
      ${dot(31, -45, 2.4)}<ellipse cx="42" cy="-40" rx="4" ry="3" fill="${INK}"/><path d="M34 -34 Q38 -31 41 -34" fill="none" ${S1}/>`;
  },
  cat(o){
    const c = o.color || '#9AA3AD';
    return `<path d="M18 -12 Q40 -14 36 -40" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M18 -12 Q40 -14 36 -40" fill="none" stroke="${c}" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M-18 -2 Q-22 -30 0 -32 Q22 -30 18 -2 Z" fill="${c}" ${S}/>
      <circle cx="0" cy="-42" r="15" fill="${c}" ${S}/>
      <path d="M-13 -50 L-12 -64 L-3 -55 Z M13 -50 L12 -64 L3 -55 Z" fill="${c}" ${S}/>
      ${dot(-5, -44, 2.2)}${dot(5, -44, 2.2)}<path d="M-2 -39 L2 -39 L0 -37 Z" fill="#E2677A"/>
      <path d="M-4 -36 Q0 -33 4 -36 M-8 -38 L-20 -40 M-8 -36 L-20 -34 M8 -38 L20 -40 M8 -36 L20 -34" fill="none" ${S1}/>`;
  },
  elephant(){
    const c = '#A8B3C4';
    return `<rect x="-42" y="-40" width="16" height="38" rx="5" fill="${c}" ${S}/><rect x="-18" y="-40" width="16" height="38" rx="5" fill="${c}" ${S}/>
      <rect x="14" y="-40" width="16" height="38" rx="5" fill="${c}" ${S}/><rect x="36" y="-40" width="14" height="38" rx="5" fill="${c}" ${S}/>
      <ellipse cx="2" cy="-56" rx="54" ry="34" fill="${c}" ${S}/>
      <circle cx="52" cy="-74" r="28" fill="${c}" ${S}/>
      <path d="M38 -90 Q18 -98 18 -74 Q18 -52 38 -58 Z" fill="#C9D1DD" ${S}/>
      <path d="M74 -70 Q86 -44 76 -18 Q72 -12 68 -18 Q76 -42 64 -62 Z" fill="${c}" ${S}/>
      ${dot(60, -80, 3)}<path d="M70 -62 Q80 -58 76 -52" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <path d="M-52 -60 Q-62 -50 -58 -40" fill="none" ${S}/>`;
  },
  mouse(){
    return `<path d="M-10 -4 Q-24 -2 -26 -12" fill="none" ${S1}/><ellipse cx="0" cy="-7" rx="11" ry="7" fill="#B5A9A1" ${S1}/>
      <circle cx="9" cy="-12" r="4.2" fill="#E8C2C8" ${S1}/>${dot(12, -7, 1.3)}${dot(15, -5, 1.4, '#E2677A')}`;
  },
  dolphin(){
    return `<path d="M-46 -8 Q-30 -60 22 -54 Q40 -52 50 -42 L64 -40 L50 -34 Q30 -30 6 -26 Q-24 -22 -36 6 Q-40 -4 -46 -8 Z" fill="#5BA8D9" ${S}/>
      <path d="M-4 -52 L6 -70 L12 -52 Z" fill="#5BA8D9" ${S}/>
      <path d="M-40 4 L-54 -2 L-46 -10 L-30 -4 Z" fill="#5BA8D9" ${S}/>
      <path d="M-8 -30 Q8 -28 30 -34" fill="none" stroke="#DDF0FA" stroke-width="5" stroke-linecap="round"/>
      ${dot(34, -46, 2.6)}`;
  },
  fish(o){
    const c = o.color || '#FF9142';
    return `<ellipse cx="0" cy="-10" rx="16" ry="10" fill="${c}" ${S}/><path d="M-14 -10 L-26 -20 L-26 0 Z" fill="${c}" ${S}/>${dot(8, -12, 2)}`;
  },
  bird(o){
    return `<ellipse cx="0" cy="-10" rx="12" ry="9" fill="${o.color || '#FF6F61'}" ${S}/><circle cx="10" cy="-18" r="7" fill="${o.color || '#FF6F61'}" ${S}/><path d="M16 -19 L23 -17 L16 -15 Z" fill="#FFC93C" ${S1}/>${dot(11, -20, 1.6)}<path d="M-6 -12 Q0 -22 4 -10" fill="none" ${S1}/>`;
  },
  horse(){
    const c = '#A0673A';
    return `<path d="M-30 -38 L-30 -2 M-18 -38 L-18 -2 M18 -38 L18 -2 M30 -38 L30 -2" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M-30 -38 L-30 -2 M-18 -38 L-18 -2 M18 -38 L18 -2 M30 -38 L30 -2" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="0" cy="-48" rx="38" ry="18" fill="${c}" ${S}/>
      <path d="M26 -58 L40 -92 Q52 -96 62 -80 L56 -74 L44 -76 L38 -52 Z" fill="${c}" ${S}/>
      <path d="M36 -88 Q26 -80 26 -60" fill="none" stroke="#3B2A1E" stroke-width="6" stroke-linecap="round"/>${dot(48, -86, 2.4)}
      <path d="M-38 -50 Q-52 -40 -48 -22" fill="none" stroke="#3B2A1E" stroke-width="6" stroke-linecap="round"/>`;
  },
  // Added 2026-12-10 for Misunderstood Animals: the animals people get wrong.
  snake(o){
    const c = o.color || '#5DBB63';
    const body = 'M-46 -6 Q-34 -30 -14 -12 Q4 4 20 -14 Q30 -26 38 -30';
    return `<path d="${body}" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="${body}" fill="none" stroke="${c}" stroke-width="10.4" stroke-linecap="round"/>
      <path d="M-40 -12 L-36 -16 M-24 -20 L-20 -20 M-6 -6 L-2 -4 M12 -8 L16 -12" stroke="#2F7D3A" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="44" cy="-34" rx="12" ry="9" fill="${c}" ${S}/>${dot(47, -38, 2.4)}
      <path d="M55 -31 L64 -31 L68 -35 M64 -31 L68 -27" fill="none" stroke="#E8352E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  },
  wasp(){
    return `<ellipse cx="-6" cy="-36" rx="8" ry="13" fill="#DDF3FF" opacity="0.9" ${S1} transform="rotate(-20 -6 -36)"/><ellipse cx="6" cy="-34" rx="7" ry="11" fill="#DDF3FF" opacity="0.9" ${S1} transform="rotate(16 6 -34)"/>
      <path d="M-22 -16 L-32 -14 L-22 -11 Z" fill="${INK}"/>
      <ellipse cx="-4" cy="-16" rx="19" ry="11" fill="#FFC93C" ${S}/>
      <path d="M-12 -26 Q-15 -16 -12 -6 M-2 -27 Q-5 -16 -2 -5" fill="none" stroke="${INK}" stroke-width="5"/>
      <circle cx="20" cy="-19" r="8" fill="#FFC93C" ${S}/>${dot(23, -21, 2.2)}<path d="M22 -26 Q24 -34 30 -36 M18 -26 Q16 -34 20 -38" fill="none" ${S1}/>
      <path d="M-8 -6 L-10 0 M2 -6 L4 0" ${S1}/>`;
  },
  cockroach(){
    const c = '#8B4A2B';
    return `<path d="M-14 -10 L-24 0 M-2 -8 L-4 2 M10 -10 L18 0 M-14 -14 L-26 -22 M-2 -16 L-6 -26 M10 -14 L18 -24" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="-2" cy="-12" rx="22" ry="10" fill="${c}" ${S}/><path d="M-2 -21 L-2 -3" stroke="#5E2F1A" stroke-width="2"/>
      <ellipse cx="22" cy="-12" rx="7" ry="6" fill="#5E2F1A" ${S}/>${dot(25, -14, 1.6, '#fff')}
      <path d="M27 -16 Q40 -30 50 -26 M27 -10 Q42 -6 50 -12" fill="none" ${S1}/>`;
  },
  bat(o){
    const c = o.color || '#4A3B5C';
    const wing = 'M-6 -36 Q-26 -50 -52 -42 Q-46 -34 -44 -24 Q-36 -30 -28 -22 Q-20 -30 -10 -22 Z';
    return `<path d="${wing}" fill="${c}" ${S}/><path d="${wing}" fill="${c}" ${S} transform="scale(-1 1)"/>
      <ellipse cx="0" cy="-28" rx="10" ry="13" fill="${c}" ${S}/>
      <path d="M-8 -50 L-10 -62 L-2 -54 Z M8 -50 L10 -62 L2 -54 Z" fill="${c}" ${S1}/><circle cx="0" cy="-46" r="10" fill="${c}" ${S}/>
      ${dot(-4, -48, 2.2, '#fff')}${dot(4, -48, 2.2, '#fff')}<path d="M-3 -40 L-2 -37 L-1 -40 M1 -40 L2 -37 L3 -40" fill="#fff" stroke="#fff" stroke-width="1"/>`;
  },
  seal(o){
    const c = o.color || '#8C97A6';
    return `<path d="M-48 -4 Q-42 -30 -8 -32 Q20 -34 32 -46 Q44 -56 52 -44 Q56 -30 42 -20 Q22 -4 -20 -2 Z" fill="${c}" ${S}/>
      <path d="M-46 -6 L-62 -16 L-58 -2 L-62 6 Z" fill="${c}" ${S}/><path d="M8 -12 Q14 0 26 2 Q16 -2 14 -14" fill="${c}" ${S1}/>
      ${o.spots === false ? '' : [[-26, -18], [-12, -24], [2, -16], [-34, -10], [14, -26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#4A5260"/>`).join('')}
      ${dot(42, -46, 2.6)}<ellipse cx="54" cy="-42" rx="3" ry="2.4" fill="${INK}"/><path d="M48 -38 L60 -36 M48 -36 L58 -32" ${S1}/>`;
  },
  penguin(){
    return `<ellipse cx="-8" cy="-2" rx="8" ry="3.4" fill="#FF9F1C" ${S1}/><ellipse cx="8" cy="-2" rx="8" ry="3.4" fill="#FF9F1C" ${S1}/>
      <ellipse cx="0" cy="-32" rx="19" ry="30" fill="#2B2D3A" ${S}/><ellipse cx="0" cy="-28" rx="12" ry="22" fill="#fff"/>
      <path d="M-18 -40 Q-28 -26 -22 -14 M18 -40 Q28 -26 22 -14" fill="none" stroke="#2B2D3A" stroke-width="6" stroke-linecap="round"/>
      ${dot(-5, -48, 2.4, '#fff')}${dot(5, -48, 2.4, '#fff')}${dot(-5, -48, 1.2)}${dot(5, -48, 1.2)}<path d="M-5 -42 L0 -36 L5 -42 Z" fill="#FF9F1C" ${S1}/>`;
  },
  spider(){
    // Four legs a side: out from the body, up to a knee, down to the ground.
    const legs = 'M-8 -22 L-30 -34 L-40 -20 M-9 -18 L-34 -22 L-42 -4 M-9 -14 L-28 -8 L-32 2 M-7 -10 L-20 -2 L-22 4';
    const leg = `<path d="${legs}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    return leg + `<g transform="scale(-1 1)">${leg}</g>` +
      `<circle cx="0" cy="-18" r="12" fill="#3A3340" ${S}/><circle cx="0" cy="-34" r="7" fill="#3A3340" ${S}/>${dot(-3, -35, 1.8, '#fff')}${dot(3, -35, 1.8, '#fff')}`;
  },
  jellyfish(o){
    const c = o.color || '#FF8FC8';
    return `<path d="M-14 -30 Q-18 -16 -12 -4 M-4 -30 Q-8 -14 -2 0 M6 -30 Q2 -14 8 -2 M16 -30 Q12 -18 18 -6" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
      <path d="M-24 -30 Q-24 -62 0 -62 Q24 -62 24 -30 Q12 -26 0 -30 Q-12 -26 -24 -30 Z" fill="${c}" ${S}/>${dot(-7, -44, 2.4)}${dot(7, -44, 2.4)}<path d="M-4 -38 Q0 -35 4 -38" fill="none" ${S1}/>`;
  },
  // Added 2026-12-10 for the Grade 1 first lesson (A is for apple...).
  bear(o){
    const c = o.color || '#A0673A', l = '#D9A86C';
    return `<ellipse cx="0" cy="-26" rx="26" ry="24" fill="${c}" ${S}/><ellipse cx="0" cy="-22" rx="15" ry="15" fill="${l}"/>
      <ellipse cx="-16" cy="-4" rx="10" ry="6" fill="${c}" ${S}/><ellipse cx="16" cy="-4" rx="10" ry="6" fill="${c}" ${S}/>
      <circle cx="-15" cy="-76" r="7" fill="${c}" ${S}/><circle cx="15" cy="-76" r="7" fill="${c}" ${S}/>
      <circle cx="0" cy="-62" r="19" fill="${c}" ${S}/><ellipse cx="0" cy="-55" rx="9" ry="7" fill="${l}" ${S1}/>
      ${dot(-7, -66, 2.4)}${dot(7, -66, 2.4)}<ellipse cx="0" cy="-58" rx="3.4" ry="2.6" fill="${INK}"/><path d="M-3 -52 Q0 -49 3 -52" fill="none" ${S1}/>`;
  },
  lion(){
    const c = '#F2B84B';
    return `<path d="M22 -16 Q40 -16 40 -34" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M22 -16 Q40 -16 40 -34" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>${dot(40, -36, 4, '#B5651D')}
      <ellipse cx="0" cy="-22" rx="24" ry="20" fill="${c}" ${S}/><ellipse cx="-12" cy="-3" rx="9" ry="5" fill="${c}" ${S}/><ellipse cx="12" cy="-3" rx="9" ry="5" fill="${c}" ${S}/>
      <circle cx="0" cy="-60" r="29" fill="#C9752B" ${S}/>
      <circle cx="0" cy="-58" r="18" fill="${c}" ${S}/><circle cx="-14" cy="-72" r="5" fill="${c}" ${S1}/><circle cx="14" cy="-72" r="5" fill="${c}" ${S1}/>
      ${dot(-6, -62, 2.4)}${dot(6, -62, 2.4)}<path d="M-3 -55 L3 -55 L0 -51 Z" fill="${INK}"/><path d="M0 -51 Q-4 -46 -7 -49 M0 -51 Q4 -46 7 -49" fill="none" ${S1}/>`;
  },
  octopus(o){
    const c = o.color || '#FF8A65';
    const arms = [-24, -14, -4, 6, 16, 26].map((x, i) => { const d = `M${x * 0.8} -34 Q${x} -14 ${x + (i % 2 ? 8 : -8)} -6 Q${x + (i % 2 ? 14 : -14)} -2 ${x + (i % 2 ? 10 : -10)} 4`; return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`; }).join('');
    return `${arms}<ellipse cx="0" cy="-54" rx="26" ry="26" fill="${c}" ${S}/>
      <circle cx="-9" cy="-56" r="6" fill="#fff" ${S1}/><circle cx="9" cy="-56" r="6" fill="#fff" ${S1}/>${dot(-8, -55, 2.6)}${dot(10, -55, 2.6)}<path d="M-6 -44 Q0 -40 6 -44" fill="none" ${S1}/>`;
  },
  zebra(){
    const c = '#FFFFFF';
    return `<path d="M-30 -38 L-30 -2 M-18 -38 L-18 -2 M18 -38 L18 -2 M30 -38 L30 -2" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M-30 -38 L-30 -2 M-18 -38 L-18 -2 M18 -38 L18 -2 M30 -38 L30 -2" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="0" cy="-48" rx="38" ry="18" fill="${c}" ${S}/>
      <path d="M-22 -64 Q-18 -48 -24 -32 M-8 -66 Q-4 -48 -10 -30 M6 -66 Q10 -48 4 -30 M20 -62 Q22 -50 18 -36" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <path d="M26 -58 L40 -92 Q52 -96 62 -80 L56 -74 L44 -76 L38 -52 Z" fill="${c}" ${S}/>
      <path d="M34 -66 L44 -64 M38 -76 L48 -74" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M36 -88 Q26 -80 26 -60" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>${dot(48, -86, 2.4)}
      <path d="M-38 -50 Q-52 -40 -48 -22" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  }
};

/* =========================================================
   VEHICLES AND RIDES
========================================================= */
const VEHICLES = {
  car(o){
    const c = o.color || '#E84A4A';
    return `<path d="M-52 -14 L-52 -28 Q-50 -34 -40 -36 L-26 -36 L-14 -54 L22 -54 L36 -36 L48 -34 Q54 -32 54 -24 L54 -14 Z" fill="${c}" ${S}/>
      <path d="M-20 -38 L-10 -50 L4 -50 L4 -38 Z M10 -50 L20 -50 L30 -38 L10 -38 Z" fill="#CFEFFF" ${S1}/>
      <circle cx="-30" cy="-12" r="11" fill="#333" ${S}/><circle cx="-30" cy="-12" r="4" fill="#ccc"/>
      <circle cx="32" cy="-12" r="11" fill="#333" ${S}/><circle cx="32" cy="-12" r="4" fill="#ccc"/>
      <circle cx="50" cy="-28" r="3" fill="#FFE58A"/>`;
  },
  bike(o){
    const c = o.color || '#2EC27E';
    return `<circle cx="-24" cy="-16" r="15" fill="none" stroke="${INK}" stroke-width="3.4"/><circle cx="26" cy="-16" r="15" fill="none" stroke="${INK}" stroke-width="3.4"/>
      <path d="M-24 -16 L-6 -42 L18 -42 L26 -16 M-6 -42 L2 -16 L18 -42 M-24 -16 L2 -16 M-6 -42 L-10 -50 M16 -46 L20 -52 L28 -52" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-16 -51 L-4 -51" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  },
  plane(){
    return `<path d="M-60 -20 Q-60 -32 -44 -32 L44 -32 Q62 -30 64 -20 Q62 -12 44 -10 L-44 -10 Q-60 -10 -60 -20 Z" fill="#F4F6FA" ${S}/>
      <path d="M-50 -30 L-60 -56 L-44 -56 L-30 -32 Z" fill="#3D7BFF" ${S}/><path d="M-10 -20 L18 -20 L-6 6 L-20 6 Z" fill="#3D7BFF" ${S}/>
      ${[-30, -16, -2, 12, 26].map(x => `<circle cx="${x}" cy="-24" r="3.4" fill="#9FD8FF" ${S1}/>`).join('')}<path d="M46 -28 Q56 -27 58 -22 L46 -22 Z" fill="#9FD8FF" ${S1}/>`;
  },
  train(o){
    const c = o.color || '#7B4FD6';
    return `<rect x="-44" y="-44" width="88" height="34" rx="8" fill="${c}" ${S}/><rect x="-34" y="-38" width="22" height="16" rx="3" fill="#CFEFFF" ${S1}/><rect x="-4" y="-38" width="22" height="16" rx="3" fill="#CFEFFF" ${S1}/>
      <circle cx="-26" cy="-8" r="8" fill="#333" ${S1}/><circle cx="26" cy="-8" r="8" fill="#333" ${S1}/>`;
  },
  coaster(){
    // A track with a big drop and a cart on the top.
    return `<path d="M-150 -10 Q-110 -10 -90 -60 Q-60 -150 -20 -150 Q10 -150 30 -80 Q50 -10 90 -40 Q120 -66 150 -30" fill="none" stroke="#E84A4A" stroke-width="7" stroke-linecap="round"/>
      <path d="M-150 -10 Q-110 -10 -90 -60 Q-60 -150 -20 -150 Q10 -150 30 -80 Q50 -10 90 -40 Q120 -66 150 -30" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="2 9"/>
      ${[[-90, -60], [-60, -130], [-20, -150], [20, -110], [60, -30], [110, -54]].map(([x, y]) => `<path d="M${x} ${y} L${x} 0" stroke="#9A9AA8" stroke-width="4"/>`).join('')}
      <g transform="translate(-20 -152)"><rect x="-22" y="-16" width="44" height="18" rx="5" fill="#FFC93C" ${S}/><circle cx="-12" cy="4" r="4" fill="#333"/><circle cx="12" cy="4" r="4" fill="#333"/></g>`;
  },
  carousel(){
    const horse = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M-12 2 L-14 12 M-4 3 L-4 13 M6 3 L7 13 M12 1 L15 11" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="0" cy="0" rx="15" ry="7.5" fill="${c}" ${S1}/><path d="M9 -3 L15 -16 Q22 -20 26 -12 L22 -9 L18 -11 L15 -2 Z" fill="${c}" ${S1}/><path d="M14 -15 Q8 -12 8 -4" fill="none" stroke="#C0392B" stroke-width="3"/><path d="M-15 -2 Q-22 2 -20 10" fill="none" stroke="#C0392B" stroke-width="3"/>${dot(21, -14, 1.3)}</g>`;
    const horses = [-46, 0, 46].map((x, i) => `<path d="M${x} -110 L${x} -30" stroke="#C9A227" stroke-width="3"/>` + horse(x, -62 + (i % 2) * 10, ['#fff', '#FFB3D1', '#B3E5FF'][i])).join('');
    return `<rect x="-72" y="-30" width="144" height="16" rx="4" fill="#C0392B" ${S}/><rect x="-66" y="-14" width="132" height="12" fill="#8E2E2E" ${S}/>
      ${horses}
      <path d="M-80 -110 L0 -150 L80 -110 Z" fill="#FF5A8A" ${S}/>
      <path d="M-80 -110 Q-66 -100 -53 -110 Q-40 -100 -27 -110 Q-14 -100 0 -110 Q14 -100 27 -110 Q40 -100 53 -110 Q66 -100 80 -110" fill="#FFC93C" ${S}/>
      <path d="M0 -150 L0 -162" ${S}/>${dot(0, -164, 5, '#FFC93C')}`;
  },
  ghosttrain(){
    return `<path d="M-80 0 L-80 -100 Q0 -150 80 -100 L80 0 Z" fill="#4A3B6B" ${S}/>
      <path d="M-44 0 L-44 -60 Q0 -96 44 -60 L44 0 Z" fill="#1B1530" ${S}/>
      <path d="M-14 -50 Q-14 -76 2 -76 Q18 -76 18 -50 L18 -34 L12 -40 L7 -34 L2 -40 L-3 -34 L-8 -40 L-14 -34 Z" fill="#fff" ${S}/>${dot(-3, -60, 2.6)}${dot(9, -60, 2.6)}<ellipse cx="3" cy="-50" rx="3" ry="4" fill="${INK}"/>
      ${text('GHOST TRAIN', 0, -97, 12, '#FFC93C')}
`;
  }
};

/* =========================================================
   WEATHER AND NATURE
========================================================= */
const NATURE = {
  sun(){
    const rays = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return `M${(Math.cos(a) * 32).toFixed(1)} ${(-30 + Math.sin(a) * 32).toFixed(1)} L${(Math.cos(a) * 44).toFixed(1)} ${(-30 + Math.sin(a) * 44).toFixed(1)}`; }).join(' ');
    return `<path d="${rays}" stroke="#F2A900" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-30" r="24" fill="#FFD23F" ${S}/>${dot(-8, -33, 2.4)}${dot(8, -33, 2.4)}<path d="M-8 -24 Q0 -18 8 -24" fill="none" ${S1}/>`;
  },
  cloud(o){
    const c = o.color || '#FFFFFF';
    return `<path d="M-44 0 Q-60 0 -58 -16 Q-56 -30 -40 -28 Q-36 -50 -12 -48 Q4 -64 24 -50 Q46 -52 46 -32 Q62 -28 58 -12 Q56 0 42 0 Z" fill="${c}" ${S}/>`;
  },
  rain(){
    return NATURE.cloud({ color: '#AEB7C6' }) + `<path d="M-36 12 L-42 26 M-14 12 L-20 26 M8 12 L2 26 M30 12 L24 26 M-26 34 L-32 48 M-2 34 L-8 48 M20 34 L14 48" stroke="#3D7BFF" stroke-width="3.4" stroke-linecap="round"/>`;
  },
  snowcloud(){
    return NATURE.cloud({ color: '#D7DEE8' }) + [[-34, 16], [-10, 22], [14, 14], [36, 24], [-22, 38], [2, 42], [26, 40]].map(([x, y]) => `<path d="M${x - 5} ${y} L${x + 5} ${y} M${x} ${y - 5} L${x} ${y + 5} M${x - 3.5} ${y - 3.5} L${x + 3.5} ${y + 3.5} M${x + 3.5} ${y - 3.5} L${x - 3.5} ${y + 3.5}" stroke="#7FA7D9" stroke-width="2" stroke-linecap="round"/>`).join('');
  },
  wind(){
    return `<path d="M-50 -20 L20 -20 Q36 -20 36 -32 Q36 -42 26 -42 Q18 -42 18 -34 M-40 -4 L36 -4 Q50 -4 50 8 Q50 18 40 18 Q32 18 32 10 M-56 -36 L-6 -36" fill="none" stroke="#7FA7D9" stroke-width="4" stroke-linecap="round"/>`;
  },
  tree(o){
    const season = o.season || 'summer';
    let top = '';
    if(season === 'winter'){
      top = `<path d="M0 -60 L-26 -110 M0 -76 L24 -120 M0 -90 L-10 -134 M-14 -88 L-38 -98 M12 -98 L36 -104" stroke="#7A4E2D" stroke-width="6" stroke-linecap="round"/>
        <path d="M-30 -108 l8 -3 M20 -120 l8 -2 M-12 -134 l6 -2" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
    } else {
      const c = season === 'autumn' ? '#E8802A' : season === 'spring' ? '#7FD08A' : '#3FAE5A';
      top = `<circle cx="0" cy="-110" r="40" fill="${c}" ${S}/><circle cx="-34" cy="-84" r="28" fill="${c}" ${S}/><circle cx="34" cy="-84" r="28" fill="${c}" ${S}/>`;
      if(season === 'autumn') top += `<circle cx="-10" cy="-118" r="6" fill="#C0392B"/><circle cx="20" cy="-96" r="6" fill="#FFC93C"/><circle cx="-30" cy="-88" r="6" fill="#C0392B"/>`;
      if(season === 'spring') top += [[-12, -122], [16, -110], [-30, -86], [34, -80], [4, -92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#FFB3D1" ${S1}/>`).join('');
      if(season === 'apple') top += [[-12, -112], [16, -100], [-30, -80], [30, -84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#E84A4A" ${S1}/>`).join('');
    }
    return `<path d="M-10 0 L-8 -70 L8 -70 L10 0 Z" fill="#8B5A33" ${S}/>${top}`;
  },
  leaf(o){
    return `<path d="M0 0 Q-12 -10 0 -24 Q12 -10 0 0 Z M0 0 L0 -20" fill="${o.color || '#E8802A'}" ${S1}/>`;
  },
  snowman(){
    return `<circle cx="0" cy="-26" r="26" fill="#fff" ${S}/><circle cx="0" cy="-66" r="18" fill="#fff" ${S}/>${dot(-6, -70, 2.4)}${dot(6, -70, 2.4)}
      <path d="M0 -64 L14 -61 L0 -60 Z" fill="#FF8C1A" ${S1}/><path d="M-20 -84 L20 -84 M-12 -84 L-12 -104 L12 -104 L12 -84" fill="#333" ${S}/>
      ${dot(0, -40, 2.4)}${dot(0, -28, 2.4)}<path d="M-24 -44 L-44 -60 M24 -44 L44 -60" stroke="#7A4E2D" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M-14 -50 L14 -50 L14 -45 L-14 -45 Z" fill="#E84A4A" ${S1}/>`;
  },
  umbrella(o){
    const c = o.color || '#E84A4A';
    return `<path d="M0 -60 L0 -6 Q0 0 -6 0 Q-12 0 -12 -6" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M-44 -56 Q-40 -96 0 -98 Q40 -96 44 -56 Q33 -64 22 -56 Q11 -64 0 -56 Q-11 -64 -22 -56 Q-33 -64 -44 -56 Z" fill="${c}" ${S}/>`;
  },
  mountain(o){
    const h = o.h || 120, w = o.w || 90;
    return `<path d="M${-w} 0 L0 ${-h} L${w} 0 Z" fill="${o.color || '#8E9AAF'}" ${S}/>
      <path d="M${-w * 0.28} ${-h * 0.72} L0 ${-h} L${w * 0.28} ${-h * 0.72} L${w * 0.12} ${-h * 0.78} L0 ${-h * 0.7} L${-w * 0.12} ${-h * 0.78} Z" fill="#fff" ${S1}/>`;
  },
  flower(o){
    const c = o.color || '#FF6FB5';
    return `<path d="M0 0 L0 -30" stroke="#3FAE5A" stroke-width="3"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a * Math.PI / 180) * 7).toFixed(1)}" cy="${(-36 + Math.sin(a * Math.PI / 180) * 7).toFixed(1)}" r="6" fill="${c}" ${S1}/>`).join('')}${dot(0, -36, 4, '#FFD23F')}`;
  },
  moon(){
    return `<path d="M10 -60 Q-22 -50 -18 -22 Q-12 4 16 2 Q-4 -18 10 -60 Z" fill="#FFF1A8" ${S}/>`;
  },
  star(o){
    const r = 10, inner = 4.4;
    const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? inner : r; return `${(Math.cos(a) * rr).toFixed(1)},${(-10 + Math.sin(a) * rr).toFixed(1)}`; }).join(' ');
    return `<polygon points="${pts}" fill="${o.color || '#FFD23F'}" ${S1}/>`;
  },
  puddle(){ return `<ellipse cx="0" cy="-4" rx="40" ry="7" fill="#7FB2E5" ${S1}/>`; },
  wave(){ return `<path d="M-60 0 Q-45 -14 -30 0 Q-15 -14 0 0 Q15 -14 30 0 Q45 -14 60 0" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`; }
};

/* =========================================================
   FOOD AND DRINK (about 30-40 units across)
========================================================= */
const FOOD = {
  apple(o){ const c = o.color || '#E84A4A'; return `<path d="M0 -6 Q-20 2 -20 -18 Q-20 -36 0 -30 Q20 -36 20 -18 Q20 2 0 -6 Z" fill="${c}" ${S}/><path d="M0 -30 L2 -40" ${S}/><path d="M2 -36 Q12 -44 14 -34 Q6 -32 2 -36 Z" fill="#3FAE5A" ${S1}/><path d="M-12 -22 Q-12 -28 -7 -29" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`; },
  banana(){ return `<path d="M-26 -22 Q-20 0 10 -2 Q26 -4 30 -20 Q22 -10 8 -12 Q-12 -12 -20 -26 Z" fill="#FFD84D" ${S}/><path d="M-26 -22 L-30 -26 M30 -20 L32 -24" ${S}/>`; },
  orange(){ return `<circle cx="0" cy="-18" r="17" fill="#FF9F1C" ${S}/>${dot(-5, -22, 1.2, '#D9770F')}${dot(4, -14, 1.2, '#D9770F')}${dot(6, -24, 1.2, '#D9770F')}<path d="M0 -35 Q6 -42 12 -38 Q6 -34 0 -35 Z" fill="#3FAE5A" ${S1}/>`; },
  grapes(){ return [[0, -8], [-8, -16], [8, -16], [-14, -26], [0, -24], [14, -26], [-7, -34], [7, -34], [0, -42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#8E5CF5" ${S1}/>`).join('') + `<path d="M0 -48 L2 -56" ${S}/><path d="M2 -52 Q12 -58 14 -48 Q6 -48 2 -52 Z" fill="#3FAE5A" ${S1}/>`; },
  lemon(){ return `<ellipse cx="0" cy="-15" rx="20" ry="14" fill="#FFE14D" ${S}/><path d="M-20 -15 L-25 -16 M20 -15 L25 -14" ${S}/>`; },
  egg(){ return `<path d="M0 -2 Q-14 -2 -14 -16 Q-12 -36 0 -36 Q12 -36 14 -16 Q14 -2 0 -2 Z" fill="#FFF8EC" ${S}/>`; },
  milk(){ return `<path d="M-14 0 L-14 -40 L0 -52 L14 -40 L14 0 Z" fill="#fff" ${S}/><path d="M-14 -40 L14 -40" ${S1}/><rect x="-10" y="-30" width="20" height="16" rx="2" fill="#3D7BFF"/>${text('MILK', 0, -18, 7, '#fff')}`; },
  juice(o){ const c = o.color || '#FF9F1C'; return `<path d="M-13 -44 L-10 0 L10 0 L13 -44 Z" fill="#EAF6FF" ${S}/><path d="M-12 -34 L-9.6 -3 L9.6 -3 L12 -34 Z" fill="${c}"/><path d="M4 -44 L10 -60" stroke="#E84A4A" stroke-width="3" stroke-linecap="round"/>`; },
  lemonade(){ return FOOD.juice({ color: '#FFF09A' }) + `<circle cx="-10" cy="-44" r="8" fill="#FFE14D" ${S1}/><path d="M-10 -44 L-16 -48 M-10 -44 L-4 -48 M-10 -44 L-10 -51" ${S1}/>`; },
  tea(){ return `<path d="M-16 -26 L-13 -4 Q-12 0 -8 0 L8 0 Q12 0 13 -4 L16 -26 Z" fill="#fff" ${S}/><path d="M16 -20 Q26 -20 24 -12 Q22 -6 14 -8" fill="none" ${S}/><path d="M-6 -32 Q-10 -38 -6 -44 M2 -32 Q-2 -38 2 -44 M10 -32 Q6 -38 10 -44" fill="none" stroke="#9AA3AD" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="0" cy="-25" rx="15" ry="3" fill="#B56B2F"/>`; },
  bread(){ return `<path d="M-30 0 L-30 -22 Q-34 -40 -14 -40 Q0 -46 14 -40 Q34 -40 30 -22 L30 0 Z" fill="#E0A45A" ${S}/><path d="M-18 -26 L-10 -36 M-4 -26 L4 -36 M10 -26 L18 -36" fill="none" ${S1}/>`; },
  cake(o){ return `<rect x="-26" y="-30" width="52" height="30" rx="4" fill="#FFB3D1" ${S}/><path d="M-26 -22 Q-18 -14 -10 -22 Q-2 -14 6 -22 Q14 -14 26 -22" fill="none" stroke="#fff" stroke-width="3"/>
    ${(o.candles === 0 ? [] : [-12, 0, 12]).map(x => `<rect x="${x - 2}" y="-44" width="4" height="14" fill="#7FB2E5" ${S1}/><path d="M${x} -50 Q${x + 4} -46 ${x} -44 Q${x - 4} -46 ${x} -50 Z" fill="#FFC93C"/>`).join('')}`; },
  pizza(){ return `<circle cx="0" cy="-22" r="22" fill="#F2B35A" ${S}/><circle cx="0" cy="-22" r="17" fill="#FFD36E"/>${[[-7, -27], [7, -29], [0, -16], [-9, -15], [9, -17]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#D9453C"/>`).join('')}`; },
  cookie(){ return `<circle cx="0" cy="-14" r="14" fill="#D9A066" ${S}/>${[[-5, -18], [5, -12], [-2, -8], [6, -20]].map(([x, y]) => dot(x, y, 2, '#5B3A29')).join('')}`; },
  sandwich(){ return `<path d="M-24 -6 L0 -36 L24 -6 Z" fill="#F7E1A8" ${S}/><path d="M-21 -10 L21 -10" stroke="#7FD08A" stroke-width="4"/><path d="M-24 -6 L24 -6 L24 -2 L-24 -2 Z" fill="#F7E1A8" ${S1}/>`; },
  icecream(){ return `<path d="M-12 -30 L0 0 L12 -30 Z" fill="#E0A45A" ${S}/><path d="M-8 -22 L4 -30 M-4 -12 L8 -24" ${S1}/><circle cx="0" cy="-38" r="13" fill="#FFB3D1" ${S}/><circle cx="0" cy="-52" r="10" fill="#B5F0D0" ${S}/>`; },
  wings(){ return [[-12, 0], [10, 4], [0, -10]].map(([x, r]) => `<g transform="translate(${x} -12) rotate(${r * 6})"><ellipse cx="0" cy="-6" rx="10" ry="8" fill="#C8642A" ${S}/><path d="M6 -2 L16 6" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`).join(''); },
  chili(){ return `<path d="M-20 -24 Q-6 -2 18 -4 Q22 -6 18 -10 Q-2 -12 -14 -30 Z" fill="#E8352E" ${S}/><path d="M-16 -28 Q-20 -36 -14 -38" fill="none" stroke="#3FAE5A" stroke-width="4" stroke-linecap="round"/>`; },
  fries(){ return `${[-10, -4, 2, 8].map((x, i) => `<rect x="${x - 2.5}" y="${-44 + i % 2 * 4}" width="5" height="24" fill="#FFD84D" ${S1}/>`).join('')}<path d="M-16 -26 L16 -26 L12 0 L-12 0 Z" fill="#E84A4A" ${S}/>`; },
  bowl(o){ return `<path d="M-26 -22 Q-24 0 0 0 Q24 0 26 -22 Z" fill="${o.color || '#7FB2E5'}" ${S}/>`; },
  cereal(){ return `${[[-14, -24], [-6, -27], [4, -25], [12, -24], [-2, -22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#E0A45A" ${S1}/>`).join('')}` + FOOD.bowl({ color: '#FFE8A3' }); },
  fruitsalad(){ return `${[[-12, -26, '#E84A4A'], [-2, -28, '#FFD84D'], [8, -26, '#8E5CF5'], [14, -24, '#3FAE5A'], [2, -24, '#FF9F1C']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}" ${S1}/>`).join('')}` + FOOD.bowl({ color: '#B5F0D0' }); },
  soup(){ return `<ellipse cx="0" cy="-22" rx="24" ry="5" fill="#F29E4C"/>` + FOOD.bowl({ color: '#fff' }) + `<path d="M-6 -30 Q-10 -36 -6 -42 M4 -30 Q0 -36 4 -42" fill="none" stroke="#9AA3AD" stroke-width="2.4" stroke-linecap="round"/>`; },
  sushi(){ return `<ellipse cx="0" cy="-4" rx="34" ry="6" fill="#fff" ${S}/>${[-16, 0, 16].map(x => `<rect x="${x - 7}" y="-22" width="14" height="14" rx="3" fill="#fff" ${S1}/><rect x="${x - 7}" y="-26" width="14" height="6" rx="2" fill="#FF8A65" ${S1}/>`).join('')}`; },
  pumpkin(){ return `<ellipse cx="-12" cy="-20" rx="14" ry="20" fill="#FF8C1A" ${S}/><ellipse cx="12" cy="-20" rx="14" ry="20" fill="#FF8C1A" ${S}/><ellipse cx="0" cy="-20" rx="12" ry="21" fill="#FFA033" ${S}/><path d="M0 -40 Q2 -48 6 -50" fill="none" stroke="#3FAE5A" stroke-width="4" stroke-linecap="round"/>`; },
  mushroom(){ return `<rect x="-5" y="-16" width="10" height="16" rx="3" fill="#F7EBDD" ${S}/><path d="M-18 -16 Q-18 -34 0 -34 Q18 -34 18 -16 Z" fill="#C98B4E" ${S}/>`; },
  carrot(){ return `<path d="M-4 0 L-10 -34 L10 -34 Z" fill="#FF8C1A" ${S}/><path d="M-2 -34 L-8 -46 M0 -34 L0 -48 M2 -34 L8 -46" stroke="#3FAE5A" stroke-width="3.4" stroke-linecap="round"/><path d="M-6 -22 L-2 -22 M-4 -12 L0 -12" ${S1}/>`; },
  tomato(){ return `<circle cx="0" cy="-15" r="15" fill="#E8352E" ${S}/><path d="M-7 -30 L0 -26 L7 -30 L3 -24 L-3 -24 Z" fill="#3FAE5A" ${S1}/>`; },
  cheese(){ return `<path d="M-24 0 L-24 -18 L20 -32 L24 -18 L24 0 Z" fill="#FFD23F" ${S}/><path d="M-24 -18 L24 -18" ${S1}/>${dot(-10, -8, 3, '#E8B11A')}${dot(8, -10, 2.4, '#E8B11A')}${dot(14, -4, 2, '#E8B11A')}`; },
  butter(){ return `<rect x="-22" y="-14" width="44" height="14" rx="3" fill="#FFF1A8" ${S}/><rect x="-22" y="-14" width="44" height="6" rx="2" fill="#5B8DEF" ${S1}/>`; },
  candy(){ return [[-14, '#FF5A8A'], [0, '#3D7BFF'], [14, '#2EC27E']].map(([x, c]) => `<g transform="translate(${x} -10)"><circle r="6" fill="${c}" ${S1}/><path d="M-6 0 L-11 -4 L-11 4 Z M6 0 L11 -4 L11 4 Z" fill="${c}" ${S1}/></g>`).join(''); },
  popcorn(){ return `${[[-8, -38], [0, -42], [8, -38], [-4, -34], [5, -33]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#FFF8DC" ${S1}/>`).join('')}<path d="M-14 -32 L14 -32 L10 0 L-10 0 Z" fill="#fff" ${S}/><path d="M-6 -32 L-5 0 M5 -32 L4 0" stroke="#E84A4A" stroke-width="4"/>`; },
  medicine(){ return `<rect x="-11" y="-30" width="22" height="30" rx="4" fill="#fff" ${S}/><rect x="-7" y="-38" width="14" height="9" rx="2" fill="#E84A4A" ${S1}/><path d="M0 -21 L0 -9 M-6 -15 L6 -15" stroke="#E84A4A" stroke-width="3.4" stroke-linecap="round"/>`; },
  plate(){ return `<ellipse cx="0" cy="-5" rx="34" ry="7" fill="#fff" ${S}/><ellipse cx="0" cy="-6" rx="22" ry="4" fill="none" stroke="#D8DCE3" stroke-width="2"/>`; },
  chicken(){ return `<ellipse cx="0" cy="-14" rx="22" ry="13" fill="#D98A3D" ${S}/><path d="M16 -8 L28 -2 M-16 -8 L-28 -2" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`; },
  water(){ return `<path d="M-10 -44 L-10 -6 Q-10 0 -4 0 L4 0 Q10 0 10 -6 L10 -44 Z" fill="#CFEFFF" ${S}/><rect x="-6" y="-52" width="12" height="8" rx="2" fill="#3D7BFF" ${S1}/>`; }
};

/* =========================================================
   THINGS (school, home, party, travel)
========================================================= */
const THINGS = {
  bag(o){ const c = o.color || '#3D7BFF'; return `<path d="M-10 -36 Q-10 -50 0 -50 Q10 -50 10 -36" fill="none" stroke="${INK}" stroke-width="4"/><rect x="-22" y="-38" width="44" height="38" rx="7" fill="${c}" ${S}/>${o.text ? text(o.text, 0, -14, 13, '#fff') : ''}`; },
  shoppingbag(o){ const c = o.color || '#F2C14E'; return `<path d="M-8 -34 Q-8 -46 0 -46 Q8 -46 8 -34" fill="none" stroke="${INK}" stroke-width="3"/><path d="M-16 -34 L16 -34 L18 0 L-18 0 Z" fill="${c}" ${S}/>`; },
  book(o){ const c = o.color || '#E84A4A'; return `<rect x="-20" y="-44" width="40" height="44" rx="3" fill="${c}" ${S}/><rect x="-14" y="-38" width="28" height="10" rx="2" fill="#fff" opacity="0.85"/><path d="M-20 -6 L20 -6" stroke="#fff" stroke-width="3"/>${o.text ? text(o.text, 0, -16, 9, '#fff') : ''}`; },
  pricetag(o){ return `<path d="M-30 -14 L-18 -28 L30 -28 L30 0 L-18 0 Z" fill="#FFF3B0" ${S}/>${dot(-18, -14, 3, '#fff')}${text(o.text || '£5', 6, -7, 17)}`; },
  watch(){ return `<rect x="-7" y="-46" width="14" height="46" rx="4" fill="#7B4FD6" ${S}/><circle cx="0" cy="-23" r="13" fill="#fff" ${S}/><path d="M0 -23 L0 -31 M0 -23 L6 -20" ${S1}/>`; },
  cap(){ return `<path d="M-22 -4 Q-22 -32 0 -32 Q22 -32 22 -4 Z" fill="#E84A4A" ${S}/><path d="M14 -7 Q40 -12 48 -2 Q32 2 14 0 Z" fill="#C8362F" ${S}/>`; },
  shoes(){ return `<path d="M-30 0 L-30 -14 Q-30 -20 -24 -20 L-14 -20 Q-10 -12 0 -10 L4 0 Z" fill="#3D7BFF" ${S}/><path d="M6 0 L6 -14 Q6 -20 12 -20 L22 -20 Q26 -12 36 -10 L40 0 Z" fill="#3D7BFF" ${S}/>`; },
  thermometer(o){ const lv = o.level == null ? 0.5 : o.level; const c = lv > 0.6 ? '#E8352E' : lv < 0.3 ? '#3D7BFF' : '#FF9F1C'; return `<rect x="-8" y="-92" width="16" height="80" rx="8" fill="#fff" ${S}/><rect x="-3.5" y="${-14 - 72 * lv}" width="7" height="${72 * lv + 4}" fill="${c}"/><circle cx="0" cy="-12" r="12" fill="${c}" ${S}/>${o.text ? text(o.text, 0, -100, 16, c) : ''}`; },
  calendar(o){
    return `<rect x="-36" y="-70" width="72" height="70" rx="6" fill="#fff" ${S}/><path d="M-36 -64 Q-36 -70 -30 -70 L30 -70 Q36 -70 36 -64 L36 -50 L-36 -50 Z" fill="${o.color || '#E84A4A'}" ${S}/>
      <path d="M-20 -76 L-20 -64 M20 -76 L20 -64" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      ${text(o.month || 'MAY', 0, -54, o.month && o.month.length > 6 ? 11 : 14, '#fff')}${text(o.day || '5', 0, -14, 30)}${o.circle ? `<circle cx="0" cy="-25" r="20" fill="none" stroke="#E84A4A" stroke-width="3"/>` : ''}`;
  },
  clock(o){ const h = (o.hour || 3) % 12, m = o.min || 0; const ha = (h + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    return `<circle cx="0" cy="-30" r="28" fill="#fff" ${S}/>${[0, 3, 6, 9].map(i => { const a = i * Math.PI / 6; return dot((Math.sin(a) * 22).toFixed(1), (-30 - Math.cos(a) * 22).toFixed(1), 2); }).join('')}
      <path d="M0 -30 L${(Math.sin(ha) * 13).toFixed(1)} ${(-30 - Math.cos(ha) * 13).toFixed(1)}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M0 -30 L${(Math.sin(ma) * 20).toFixed(1)} ${(-30 - Math.cos(ma) * 20).toFixed(1)}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`; },
  bed(o){ return `<rect x="-60" y="-30" width="120" height="22" rx="4" fill="#8B5A33" ${S}/><rect x="-60" y="-58" width="12" height="50" rx="3" fill="#8B5A33" ${S}/><path d="M-60 -8 L-60 0 M60 -8 L60 0" ${S}/>
    <rect x="-46" y="-44" width="26" height="14" rx="6" fill="#fff" ${S}/><path d="M-20 -30 L-20 -46 Q20 -52 58 -44 L58 -30 Z" fill="${o.color || '#7FB2E5'}" ${S}/>`; },
  tissues(){ return `<rect x="-20" y="-24" width="40" height="24" rx="3" fill="#7FD08A" ${S}/><path d="M-6 -24 Q-8 -40 0 -36 Q8 -42 6 -24 Z" fill="#fff" ${S1}/>`; },
  pencil(o){ const c = o.color || '#FFC93C'; return `<g transform="rotate(${o.rot == null ? -30 : o.rot})"><rect x="-4.5" y="-44" width="9" height="36" fill="${c}" ${S1}/><path d="M-4.5 -8 L0 2 L4.5 -8 Z" fill="#F7D9A8" ${S1}/>${dot(0, 0, 1.6)}<rect x="-4.5" y="-50" width="9" height="6" fill="#FF9AA8" ${S1}/></g>`; },
  pencilcase(o){ return `<rect x="-36" y="-22" width="72" height="22" rx="10" fill="${o.color || '#8E5CF5'}" ${S}/><path d="M-30 -16 L30 -16" stroke="#FFD84D" stroke-width="2.4" stroke-dasharray="4 3"/>`; },
  notebook(o){ const c = o.color || '#3D7BFF'; return `<rect x="-18" y="-46" width="36" height="46" rx="3" fill="${c}" ${S}/>${[-38, -30, -22, -14, -6].map(y => `<circle cx="-18" cy="${y}" r="2.2" fill="#fff" ${S1}/>`).join('')}<rect x="-8" y="-36" width="20" height="8" rx="2" fill="#fff"/>`; },
  gluestick(){ return `<rect x="-8" y="-34" width="16" height="34" rx="3" fill="#FFD84D" ${S}/><rect x="-8" y="-44" width="16" height="12" rx="3" fill="#E84A4A" ${S}/>${text('GLUE', 0, -12, 6)}`; },
  ruler(){ return `<g transform="rotate(-12)"><rect x="-40" y="-12" width="80" height="12" rx="2" fill="#FFE58A" ${S}/>${Array.from({ length: 9 }, (_, i) => `<path d="M${-32 + i * 8} -12 L${-32 + i * 8} ${i % 2 ? -8 : -5}" ${S1}/>`).join('')}</g>`; },
  schoolbag(o){ const c = o.color || '#2EC27E'; return `<path d="M-12 -52 Q-12 -62 0 -62 Q12 -62 12 -52" fill="none" stroke="${INK}" stroke-width="4"/><rect x="-24" y="-54" width="48" height="54" rx="10" fill="${c}" ${S}/><rect x="-16" y="-26" width="32" height="20" rx="5" fill="${c}" ${S1}/><path d="M-24 -38 L24 -38" ${S1}/>`; },
  balloon(o){ const c = o.color || '#FF5A8A'; return `<path d="M0 -36 Q-4 -18 2 0" fill="none" ${S1}/><path d="M0 -36 Q-20 -40 -18 -60 Q-14 -76 0 -76 Q14 -76 18 -60 Q20 -40 0 -36 Z" fill="${c}" ${S}/><path d="M-8 -64 Q-8 -70 -3 -71" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`; },
  balloons(){ return [['#FF5A8A', -16, 0], ['#3D7BFF', 0, -14], ['#FFD84D', 16, 0]].map(([c, x, y]) => `<g transform="translate(${x} ${y})">${THINGS.balloon({ color: c })}</g>`).join('') + `<path d="M-16 0 L0 20 L0 6 M16 0 L0 20" fill="none" ${S1}/>`; },
  speaker(){ return `<rect x="-20" y="-50" width="40" height="50" rx="5" fill="#3A3340" ${S}/><circle cx="0" cy="-16" r="11" fill="#6B6475" ${S1}/><circle cx="0" cy="-38" r="6" fill="#6B6475" ${S1}/>` + SYMBOLS.notes({}); },
  poster(o){ return `<rect x="-40" y="-60" width="80" height="60" rx="3" fill="${o.color || '#FFF3B0'}" ${S}/>${text(o.text || 'PARTY!', 0, -36, 15, '#E84A4A')}${[-24, -8, 8, 24].map((x, i) => `<circle cx="${x}" cy="-14" r="5" fill="${['#FF5A8A', '#3D7BFF', '#2EC27E', '#FFD84D'][i]}"/>`).join('')}`; },
  suitcase(o){ return `<rect x="-8" y="-52" width="16" height="10" rx="3" fill="none" stroke="${INK}" stroke-width="4"/><rect x="-28" y="-44" width="56" height="40" rx="6" fill="${o.color || '#E8802A'}" ${S}/><path d="M-14 -44 L-14 -4 M14 -44 L14 -4" ${S1}/>${dot(-18, -1, 4, '#333')}${dot(18, -1, 4, '#333')}`; },
  passport(){ return `<rect x="-16" y="-44" width="32" height="44" rx="3" fill="#1F4E9E" ${S}/><circle cx="0" cy="-26" r="8" fill="none" stroke="#FFD84D" stroke-width="2"/>${text('PASSPORT', 0, -8, 5.5, '#FFD84D')}`; },
  flag(o){ const cs = o.colors || ['#1F4E9E', '#fff', '#E8352E']; const w = 54, h = 36; const bands = o.horizontal ? cs.map((c, i) => `<rect x="2" y="${-80 + i * h / cs.length}" width="${w}" height="${h / cs.length}" fill="${c}"/>`).join('') : cs.map((c, i) => `<rect x="${2 + i * w / cs.length}" y="-80" width="${w / cs.length}" height="${h}" fill="${c}"/>`).join('');
    return `<path d="M0 0 L0 -84" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${bands}${o.circle ? dot(2 + w / 2, -80 + h / 2, 10, o.circle) : ''}<rect x="2" y="-80" width="${w}" height="${h}" fill="none" ${S}/>${o.text ? text(o.text, 28, -30, 13) : ''}`; },
  keys(){ return `<circle cx="-10" cy="-22" r="10" fill="none" stroke="#C9A227" stroke-width="5"/><path d="M0 -22 L28 -22 M20 -22 L20 -14 M26 -22 L26 -16" stroke="#C9A227" stroke-width="5" stroke-linecap="round"/>`; },
  tv(o){ return `<rect x="-60" y="-80" width="120" height="74" rx="6" fill="#3A3340" ${S}/><rect x="-52" y="-73" width="104" height="60" rx="3" fill="${o.screen || '#9FD8FF'}"/><path d="M-20 -6 L-26 4 M20 -6 L26 4" ${S}/>${o.text ? text(o.text, 0, -36, 16, INK) : ''}`; },
  robot(o){ return `<rect x="-18" y="-46" width="36" height="34" rx="5" fill="#B8C4D8" ${S}/><rect x="-14" y="-74" width="28" height="24" rx="5" fill="#B8C4D8" ${S}/>${dot(-6, -63, 3.4, '#3D7BFF')}${dot(6, -63, 3.4, '#3D7BFF')}<path d="M-6 -55 L6 -55" ${S1}/><path d="M0 -74 L0 -82" ${S}/>${dot(0, -84, 3.4, '#E84A4A')}
    <path d="M-12 -12 L-12 -2 M12 -12 L12 -2" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M-18 -40 L-30 -28 M18 -40 L30 -${o.arm || 52}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${o.holding ? place(o.holding[0], 32, -(o.arm || 52) + 2, o.holding[1] || 0.5) : ''}`; },
  house(o){ return `<rect x="-50" y="-60" width="100" height="60" fill="${o.color || '#FFE8A3'}" ${S}/><path d="M-60 -58 L0 -104 L60 -58 Z" fill="#C0392B" ${S}/><rect x="-12" y="-36" width="24" height="36" fill="#8B5A33" ${S}/><rect x="-40" y="-48" width="20" height="18" fill="#CFEFFF" ${S1}/><rect x="20" y="-48" width="20" height="18" fill="#CFEFFF" ${S1}/>`; },
  basket(o){ const inside = (o.items || []).map((it, i, a) => { const x = (i - (a.length - 1) / 2) * 24; return place(it, x, -22, 0.6); }).join(''); return `${inside}<path d="M-34 -24 L34 -24 L26 0 L-26 0 Z" fill="#D9A066" ${S}/><path d="M-30 -14 L30 -14 M-12 -24 L-10 0 M10 -24 L8 0" ${S1}/><path d="M-26 -24 Q0 -64 26 -24" fill="none" stroke="#A0673A" stroke-width="5"/>`; },
  stall(o){ const stripes = Array.from({ length: 8 }, (_, i) => `<path d="M${-100 + i * 25} -150 L${-75 + i * 25} -150 L${-75 + i * 25} -128 Q${-87.5 + i * 25} -118 ${-100 + i * 25} -128 Z" fill="${i % 2 ? '#fff' : (o.color || '#E84A4A')}" ${S1}/>`).join('');
    return `<path d="M-96 -128 L-96 0 M96 -128 L96 0" stroke="#8B5A33" stroke-width="6"/><rect x="-104" y="-44" width="208" height="44" fill="#C98B4E" ${S}/>${stripes}${o.text ? `<rect x="-50" y="-174" width="100" height="24" rx="4" fill="#fff" ${S}/>${text(o.text, 0, -156, 15)}` : ''}`; },
  table(o){ return `<rect x="-${o.w || 80}" y="-44" width="${(o.w || 80) * 2}" height="10" rx="3" fill="${o.color || '#C98B4E'}" ${S}/><path d="M-${(o.w || 80) - 10} -34 L-${(o.w || 80) - 10} 0 M${(o.w || 80) - 10} -34 L${(o.w || 80) - 10} 0" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`; },
  fridge(o){ return `<rect x="-34" y="-130" width="68" height="130" rx="6" fill="${o.open ? '#fff' : '#E6EEF5'}" ${S}/><path d="M-34 -84 L34 -84" ${S}/>${o.open ? '<path d="M-26 -110 L26 -110 M-26 -60 L26 -60 M-26 -34 L26 -34" stroke="#C8D2DD" stroke-width="3"/>' : '<path d="M24 -110 L24 -96 M24 -74 L24 -56" stroke="#9AA3AD" stroke-width="4" stroke-linecap="round"/>'}`; },
  door(){ return `<rect x="-26" y="-110" width="52" height="110" rx="3" fill="#A0673A" ${S}/>${dot(16, -54, 3.4, '#FFD84D')}`; },
  certificate(){ return `<rect x="-40" y="-56" width="80" height="56" rx="3" fill="#FFFBEA" ${S}/><path d="M-30 -44 L30 -44 M-30 -34 L30 -34 M-30 -24 L8 -24" stroke="#C9B37A" stroke-width="3" stroke-linecap="round"/><path d="M22 -10 L17 4 M30 -10 L35 4" stroke="#E84A4A" stroke-width="4" stroke-linecap="round"/>${dot(26, -16, 9, '#E84A4A')}`; },
  desk(){ return `<rect x="-56" y="-44" width="112" height="10" rx="2" fill="#C98B4E" ${S}/><path d="M-48 -34 L-48 0 M48 -34 L48 0" stroke="#9AA3AD" stroke-width="5" stroke-linecap="round"/>`; },
  trophy(){ return `<path d="M-18 -60 L18 -60 Q18 -30 0 -26 Q-18 -30 -18 -60 Z" fill="#FFC93C" ${S}/><path d="M-18 -54 Q-30 -52 -24 -40 Q-20 -36 -14 -38 M18 -54 Q30 -52 24 -40 Q20 -36 14 -38" fill="none" ${S}/><path d="M-4 -26 L-4 -12 L4 -12 L4 -26" fill="#FFC93C" ${S1}/><rect x="-14" y="-12" width="28" height="12" rx="2" fill="#8B5A33" ${S}/>`; },
  computer(){ return `<rect x="-34" y="-62" width="68" height="44" rx="4" fill="#3A3340" ${S}/><rect x="-28" y="-56" width="56" height="32" fill="#9FD8FF"/><path d="M-10 -18 L-14 -6 L14 -6 L10 -18" fill="#9AA3AD" ${S1}/>`; },
  // Added 2026-12-12 for Chores Lesson 1 (water the plants, feed my dog,
  // write an email, wash the dishes).
  wateringcan(o){ const c = o.color || '#2EC27E';
    return `<path d="M-18 -34 Q-18 -56 0 -56 Q16 -56 14 -34" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/>` +
      `<path d="M14 -20 L40 -44" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M14 -20 L40 -44" stroke="${c}" stroke-width="6" stroke-linecap="round"/>` +
      `<ellipse cx="42" cy="-46" rx="5" ry="8" transform="rotate(45 42 -46)" fill="${c}" ${S1}/>` +
      `<rect x="-24" y="-36" width="42" height="36" rx="6" fill="${c}" ${S}/><path d="M-18 -26 L12 -26" stroke="#fff" stroke-width="3" opacity="0.6" stroke-linecap="round"/>` +
      (o.drops ? [[48, -32], [55, -24], [46, -18]].map(([x, y]) => `<path d="M${x} ${y - 6} Q${x + 3.5} ${y} ${x} ${y + 1.5} Q${x - 3.5} ${y} ${x} ${y - 6} Z" fill="#4FB3F2" ${S1}/>`).join('') : ''); },
  plantpot(o){ const c = o.color || '#FF6FB5';
    return `<path d="M0 -30 L0 -60" stroke="#3FAE5A" stroke-width="3.5"/><path d="M0 -38 Q-18 -42 -21 -56 Q-5 -56 0 -40 Z M0 -46 Q17 -50 21 -62 Q5 -64 0 -48 Z" fill="#3FAE5A" ${S1}/>` +
      [0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a * Math.PI / 180) * 7).toFixed(1)}" cy="${(-67 + Math.sin(a * Math.PI / 180) * 7).toFixed(1)}" r="6" fill="${c}" ${S1}/>`).join('') + dot(0, -67, 4, '#FFD23F') +
      `<path d="M-17 -30 L17 -30 L12 0 L-12 0 Z" fill="#D9774B" ${S}/><rect x="-21" y="-35" width="42" height="8" rx="2" fill="#C4623A" ${S1}/>`; },
  dogbowl(o){ return `<path d="M-19 -14 Q-12 -21 -4 -18 Q2 -23 9 -18 Q15 -21 19 -14 Z" fill="#9B6538" ${S1}/><path d="M-27 -15 L27 -15 L21 0 L-21 0 Z" fill="${o.color || '#E84A4A'}" ${S}/>${text('DOG', 0, -4, 9, '#fff')}`; },
  email(o){ return `<rect x="-30" y="-40" width="60" height="40" rx="4" fill="${o.color || '#fff'}" ${S}/><path d="M-28 -38 L0 -16 L28 -38" fill="none" ${S}/><circle cx="24" cy="-40" r="9" fill="#E84A4A" ${S1}/>${text('1', 24, -36, 11, '#fff')}`; },
  dishes(){ return [0, 1, 2, 3].map(i => `<ellipse cx="0" cy="${-6 - i * 7}" rx="30" ry="6" fill="#fff" ${S}/>`).join('') +
    [[-24, -44, 6], [18, -50, 5], [30, -38, 4], [-8, -54, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#DDF3FF" ${S1}/>`).join(''); },
  guitar(){ return `<path d="M0 -10 Q-18 -10 -16 -26 Q-14 -34 -8 -36 Q-14 -44 -6 -50 Q0 -52 6 -50 Q14 -44 8 -36 Q14 -34 16 -26 Q18 -10 0 -10 Z" fill="#E8802A" ${S}/>${dot(0, -30, 4, '#5B3A29')}<rect x="-3" y="-90" width="6" height="42" fill="#5B3A29" ${S1}/>`; },
  football(){ return `<circle cx="0" cy="-14" r="14" fill="#fff" ${S}/><path d="M0 -19 L4.8 -15.5 L3 -10 L-3 -10 L-4.8 -15.5 Z M0 -19 L0 -27 M4.8 -15.5 L12 -18 M3 -10 L7.5 -3 M-3 -10 L-7.5 -3 M-4.8 -15.5 L-12 -18" fill="${INK}" stroke="${INK}" stroke-width="1.6"/><path d="M-4 -27.4 L4 -27.4 L0 -24 Z M10 -23 L13.6 -17 L9.8 -16.4 Z M-10 -23 L-13.6 -17 L-9.8 -16.4 Z M4 -1 L10 -4 L7 -6 Z M-4 -1 L-10 -4 L-7 -6 Z" fill="${INK}"/>`; },
  pool(){ return `<rect x="-70" y="-40" width="140" height="40" rx="6" fill="#4FB3F2" ${S}/><path d="M-60 -26 Q-50 -32 -40 -26 Q-30 -20 -20 -26 Q-10 -32 0 -26 Q10 -20 20 -26 Q30 -32 40 -26 Q50 -20 60 -26" fill="none" stroke="#fff" stroke-width="3"/><path d="M48 -40 L48 -70 M62 -40 L62 -70 M48 -50 L62 -50 M48 -60 L62 -60" stroke="#9AA3AD" stroke-width="4" stroke-linecap="round"/>`; },
  school(o){ return THINGS.house({ color: '#F2D4B0' }) + `<rect x="-36" y="-92" width="72" height="18" rx="3" fill="#fff" ${S1}/>` + text(o.text || 'SCHOOL', 0, -78, 12); },
  broom(){ return `<path d="M0 0 L0 -70" stroke="#8B5A33" stroke-width="4" stroke-linecap="round"/><path d="M-12 14 L-6 -2 L6 -2 L12 14 Z" fill="#E8C66B" ${S1}/>`; },
  list(o){ const rows = o.rows || []; const h = 30 + rows.length * 26; return `<rect x="-56" y="${-h}" width="112" height="${h}" rx="4" fill="#FFFDF2" ${S}/>${text(o.title || 'My list', 0, -h + 20, 13, '#5B8DEF')}` +
    rows.map(([t, ok], i) => { const y = -h + 46 + i * 26; return text(t, -44, y, 15, INK, 'start') + (ok === true ? `<path d="M30 ${y - 6} L36 ${y} L48 ${y - 14}" fill="none" stroke="#1E9E57" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` : ok === false ? `<path d="M32 ${y - 14} L46 ${y} M46 ${y - 14} L32 ${y}" stroke="#D93A3A" stroke-width="4" stroke-linecap="round"/>` : ''); }).join(''); },
  // Added 2026-12-06 for the Learn-the-rule pictures.
  // A castle tower: `h` tall (default 120), with a window per 40 units.
  tower(o){ const h = o.h || 120, c = o.color || '#C9B79C'; const wins = Math.max(1, Math.floor((h - 50) / 40));
    return `<rect x="-22" y="${-h}" width="44" height="${h}" fill="${c}" ${S}/>` +
      [-22, -6, 10].map(x => `<rect x="${x}" y="${-h - 10}" width="12" height="11" fill="${c}" ${S1}/>`).join('') +
      Array.from({ length: wins }, (_, i) => `<rect x="-6" y="${-h + 22 + i * 40}" width="12" height="18" rx="6" fill="#3A3340"/>`).join('') +
      `<path d="M-10 0 L-10 -20 Q0 -30 10 -20 L10 0 Z" fill="#8B5A33" ${S1}/>` +
      `<path d="M0 ${-h - 10} L0 ${-h - 40}" ${S1}/><path d="M0 ${-h - 40} L22 ${-h - 33} L0 ${-h - 26} Z" fill="${o.flag || '#E84A4A'}" ${S1}/>`; },
  rocket(o){ const c = o.color || '#E84A4A';
    return `<path d="M-10 -14 Q0 14 10 -14 Z" fill="#FFC93C" ${S1}/><path d="M-5 -14 Q0 2 5 -14 Z" fill="#FF7A1A"/>` +
      `<path d="M-16 -14 L-30 0 L-26 -34 Z M16 -14 L30 0 L26 -34 Z" fill="${c}" ${S}/>` +
      `<path d="M-16 -14 L-16 -70 Q-16 -100 0 -116 Q16 -100 16 -70 L16 -14 Z" fill="#F4F6FA" ${S}/>` +
      `<path d="M-14 -88 Q0 -98 14 -88 Q10 -106 0 -114 Q-10 -106 -14 -88 Z" fill="${c}" ${S1}/>` +
      `<circle cx="0" cy="-62" r="8" fill="#9FD8FF" ${S}/>`; },
  planet(o){ const c = o.color || '#E0704A'; const r = 40;
    return `<circle cx="0" cy="${-r}" r="${r}" fill="${c}" ${S}/>` +
      [[-14, -56, 8], [12, -30, 6], [18, -58, 4], [-12, -22, 5]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="#000" opacity="0.14"/>`).join(''); },
  medal(o){ const c = o.color || '#FFC93C';
    return `<path d="M-12 -62 L-2 -30 L6 -32 L-2 -62 Z" fill="#3D7BFF" ${S1}/><path d="M12 -62 L2 -30 L-6 -32 L2 -62 Z" fill="#E84A4A" ${S1}/>` +
      `<circle cx="0" cy="-18" r="16" fill="${c}" ${S}/><circle cx="0" cy="-18" r="9" fill="none" stroke="#fff" stroke-width="2.4" opacity="0.8"/>`; },
  paintbrush(o){ const c = o.color || '#3D7BFF';
    return `<g transform="rotate(${o.rot == null ? -20 : o.rot})"><rect x="-3.5" y="-50" width="7" height="34" rx="3" fill="#C98B4E" ${S1}/><rect x="-5" y="-18" width="10" height="7" fill="#B8C4D8" ${S1}/>` +
      `<path d="M-5 -11 Q-6 2 0 6 Q6 2 5 -11 Z" fill="${c}" ${S1}/></g>`; },
  rice(){ return `<path d="M-22 -20 Q-18 -38 0 -38 Q18 -38 22 -20 Z" fill="#F7E4A0" ${S1}/>` +
      [[-10, -26, '#3FAE5A'], [4, -30, '#E8352E'], [12, -24, '#3FAE5A'], [-2, -22, '#FF9F1C']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="3" fill="${c}"/>`).join('') + FOOD.bowl({ color: '#fff' }); },
  ticket(o){ return `<path d="M-30 -24 L30 -24 L30 -16 Q24 -12 30 -8 L30 0 L-30 0 L-30 -8 Q-24 -12 -30 -16 Z" fill="#FFC93C" ${S}/>${text(o.text || 'TICKET', 0, -7, 10)}`; },
  // Added 2026-12-10 for the Grade 1 first lesson: a big letter or
  // number card, a splat of paint in a colour, a sun hat, a box, a star.
  tile(o){ const t = String(o.text || 'A'); const size = o.size || (t.length > 2 ? 26 : t.length > 1 ? 34 : 42);
    return `<rect x="-32" y="-64" width="64" height="64" rx="12" fill="${o.color || '#FFF4C2'}" ${S}/>${text(t, 0, -32 + size * 0.36, size, o.ink || INK)}`; },
  paint(o){ const c = o.color || '#E84A4A';
    return `<path d="M-30 -10 Q-38 -30 -18 -36 Q-12 -54 8 -46 Q28 -52 30 -32 Q44 -20 28 -6 Q18 4 0 -2 Q-20 6 -30 -10 Z" fill="${c}" ${S}/>` +
      `<circle cx="38" cy="-48" r="5" fill="${c}" ${S1}/><circle cx="-38" cy="-44" r="4" fill="${c}" ${S1}/><circle cx="44" cy="-4" r="3.4" fill="${c}" ${S1}/>` +
      `<path d="M-14 -30 Q-10 -38 -2 -38" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity="0.7"/>`; },
  hat(o){ const c = o.color || '#E8B04B';
    return `<ellipse cx="0" cy="-8" rx="38" ry="9" fill="${c}" ${S}/><path d="M-20 -10 Q-22 -38 0 -38 Q22 -38 20 -10 Z" fill="${c}" ${S}/><path d="M-20 -16 Q0 -10 20 -16 L20 -10 Q0 -4 -20 -10 Z" fill="${o.band || '#E84A4A'}" ${S1}/>`; },
  box(o){ const c = o.color || '#FF8FC8';
    return `<rect x="-30" y="-44" width="60" height="44" rx="3" fill="${c}" ${S}/><rect x="-34" y="-54" width="68" height="12" rx="3" fill="${c}" ${S}/><path d="M0 -54 L0 0" stroke="#fff" stroke-width="6"/><path d="M0 -54 Q-16 -70 -12 -58 Q-8 -52 0 -54 Q8 -52 12 -58 Q16 -70 0 -54 Z" fill="#fff" ${S1}/>`; },
  star(o){ const c = o.color || '#FFC93C';
    return `<path d="M0 -50 L8 -32 L28 -31 L13 -18 L18 2 L0 -9 L-18 2 L-13 -18 L-28 -31 L-8 -32 Z" fill="${c}" ${S}/>`; }
};

/* =========================================================
   SYMBOLS AND LABELS
========================================================= */
const SYMBOLS = {
  tick(){ return `<path d="M-18 -18 L-6 -4 L20 -34" fill="none" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M-18 -18 L-6 -4 L20 -34" fill="none" stroke="#1E9E57" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`; },
  cross(){ return `<path d="M-14 -32 L14 -4 M14 -32 L-14 -4" fill="none" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/><path d="M-14 -32 L14 -4 M14 -32 L-14 -4" fill="none" stroke="#D93A3A" stroke-width="7" stroke-linecap="round"/>`; },
  nosign(){ return `<circle cx="0" cy="-30" r="28" fill="none" stroke="#D93A3A" stroke-width="6"/><path d="M-20 -50 L20 -10" stroke="#D93A3A" stroke-width="6"/>`; },
  label(o){ const t = o.text || ''; const size = o.size || 14; const w = Math.max(30, textWidth(t, size) + 18);
    return `<rect x="${-w / 2}" y="${-size - 10}" width="${w}" height="${size + 10}" rx="${(size + 10) / 2}" fill="${o.color || '#FFFFFF'}" ${S1}/>${text(t, 0, -7, size, o.ink || INK)}`; },
  caption(o){ return text(o.text || '', 0, 0, o.size || 16, o.color || INK, o.anchor || 'middle'); },
  bubble(o){
    const lines = String(o.text || '').split('\n');
    const size = o.size || 14;
    const w = o.w || Math.max(...lines.map(l => textWidth(l, size))) + 26;
    const h = lines.length * (size + 4) + 14;
    const right = o.tail === 'right';
    const a = right ? w / 2 - 22 : -w / 2 + 22, b = right ? w / 2 - 6 : -w / 2 + 6, c = right ? w / 2 - 34 : -w / 2 + 34;
    return `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="12" fill="#fff" ${S}/>` +
      `<path d="M${a} -1 L${b} 14 L${c} -1" fill="#fff" ${S}/><path d="M${Math.min(a, c) + 2} 0 L${Math.max(a, c) - 2} 0" stroke="#fff" stroke-width="3.6"/>` +
      lines.map((l, i) => text(l, 0, -h + 7 + (i + 1) * (size + 4) - 3, size)).join('');
  },
  thought(o){
    const r = o.r || 34;
    return `<circle cx="${o.tail === 'right' ? 26 : -26}" cy="8" r="4" fill="#fff" ${S1}/><circle cx="${o.tail === 'right' ? 16 : -16}" cy="-4" r="6.5" fill="#fff" ${S1}/>
      <ellipse cx="0" cy="${-r - 8}" rx="${r * 1.35}" ry="${r}" fill="#fff" ${S}/>` +
      (o.item ? place(o.item[0], 0, -14 - r * 0.35, o.item[1] || 0.8, o.item[2] || {}) : '') + (o.text ? text(o.text, 0, -r - 3, o.size || 15) : '');
  },
  zigzag(){ return `<path d="M-6 0 L-2 -8 L-8 -12 L-2 -22 M6 0 L10 -8 L4 -12 L10 -22" fill="none" stroke="#E84A4A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`; },
  sweat(o){ return `<path d="M0 -14 Q-6 -4 0 0 Q6 -4 0 -14 Z" fill="${o.color || '#7FC8F8'}" ${S1}/>`; },
  steam(){ return `<path d="M-8 0 Q-14 -8 -8 -16 Q-2 -24 -8 -32 M8 0 Q2 -8 8 -16 Q14 -24 8 -32" fill="none" stroke="#9AA3AD" stroke-width="3" stroke-linecap="round"/>`; },
  zzz(){ return `${text('Z', 0, 0, 14, '#5B8DEF')}${text('Z', 10, -14, 18, '#5B8DEF')}${text('Z', 22, -32, 22, '#5B8DEF')}`; },
  notes(){ return `<path d="M24 -44 L24 -64 L36 -68 L36 -48" fill="none" ${S}/><ellipse cx="21" cy="-44" rx="4.4" ry="3.4" fill="${INK}"/><ellipse cx="33" cy="-48" rx="4.4" ry="3.4" fill="${INK}"/><path d="M-30 -58 L-30 -76 L-24 -72" fill="none" ${S}/><ellipse cx="-33" cy="-58" rx="4.4" ry="3.4" fill="${INK}"/>`; },
  sparkle(o){ return [[0, 0, 8], [14, -14, 5], [-12, -18, 4]].map(([x, y, r]) => `<path d="M${x} ${y - r * 1.6} L${x + r * 0.4} ${y - r * 0.4} L${x + r * 1.6} ${y} L${x + r * 0.4} ${y + r * 0.4} L${x} ${y + r * 1.6} L${x - r * 0.4} ${y + r * 0.4} L${x - r * 1.6} ${y} L${x - r * 0.4} ${y - r * 0.4} Z" fill="${o.color || '#FFD23F'}" ${S1}/>`).join(''); },
  hearts(){ return [[0, 0, 1], [16, -14, 0.7]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 Q-14 -10 -12 -20 Q-8 -28 0 -20 Q8 -28 12 -20 Q14 -10 0 0 Z" fill="#FF5A8A" ${S1}/>`).join(''); },
  tooth(){ return `<path d="M-12 -30 Q-14 -40 -4 -38 Q0 -36 4 -38 Q14 -40 12 -30 Q10 -18 8 -4 Q6 2 3 -4 L0 -14 L-3 -4 Q-6 2 -8 -4 Q-10 -18 -12 -30 Z" fill="#fff" ${S}/><path d="M-18 -44 L-12 -48 M18 -44 L12 -48 M0 -48 L0 -54" stroke="#E84A4A" stroke-width="3" stroke-linecap="round"/>`; },
  question(){ return text('?', 0, 0, 40, '#3D7BFF'); },
  exclaim(){ return text('!', 0, 0, 40, '#E84A4A'); },
  arrow(o){ return `<path d="M-30 -10 L20 -10" stroke="${o.color || INK}" stroke-width="5" stroke-linecap="round"/><path d="M14 -20 L30 -10 L14 0 Z" fill="${o.color || INK}"/>`; },
  smell(){ return `<path d="M-10 0 Q-16 -8 -10 -16 Q-4 -24 -10 -32 M0 -4 Q-6 -12 0 -20 Q6 -28 0 -36 M10 0 Q4 -8 10 -16 Q16 -24 10 -32" fill="none" stroke="#7FB069" stroke-width="3" stroke-linecap="round"/>`; },
  bunting(o){ const n = o.n || 8, w = o.w || 400; return `<path d="M${-w / 2} -10 Q0 10 ${w / 2} -10" fill="none" stroke="${INK}" stroke-width="2"/>` + Array.from({ length: n }, (_, i) => { const x = -w / 2 + (i + 0.5) * w / n; const y = -10 + 20 * (1 - Math.pow((x / (w / 2)), 2)) * 0.5; return `<path d="M${x - 10} ${y - 2} L${x + 10} ${y - 2} L${x} ${y + 16} Z" fill="${['#FF5A8A', '#FFD84D', '#3D7BFF', '#2EC27E'][i % 4]}" ${S1}/>`; }).join(''); }
};

const ART = Object.assign({ person }, ANIMALS, VEHICLES, NATURE, FOOD, THINGS, SYMBOLS);
export const ART_KINDS = Object.keys(ART);

// One part, placed: drawn at (x, y), scaled, mirrored with `flip`.
function place(kind, x, y, s = 1, o = {}){
  const fn = ART[kind];
  if(!fn){ console.error(`Gallery walk: no picture part called "${kind}"`); return ''; }
  const sx = o.flip ? -s : s;
  return `<g transform="translate(${x} ${y}) scale(${sx} ${s})">${fn(o)}</g>`;
}

// One part on its own (the Aim page's example icons, js/questionPictures.js).
export function drawPart(kind, x = 0, y = 0, s = 1, o = {}){ return place(kind, x, y, s, o); }

/* =========================================================
   BACKGROUNDS (400 x 300)
========================================================= */
const GROUND = 250;
const BACKGROUNDS = {
  park: () => `<rect width="400" height="300" fill="#BFE6FF"/><path d="M0 230 Q100 205 210 228 Q310 248 400 222 L400 300 L0 300 Z" fill="#8CD47E"/><rect y="${GROUND}" width="400" height="${300 - GROUND}" fill="#7CC46E"/>`,
  sky: () => `<rect width="400" height="300" fill="#BFE6FF"/>`,
  room: (o) => `<rect width="400" height="300" fill="${o.wall || '#FFF4DC'}"/><rect y="${GROUND}" width="400" height="${300 - GROUND}" fill="#D9B48A"/><path d="M0 ${GROUND} L400 ${GROUND}" stroke="${INK}" stroke-width="2"/>`,
  bedroom: () => BACKGROUNDS.room({ wall: '#E3E8FF' }) + `<rect x="300" y="40" width="70" height="60" fill="#BFE6FF" ${S}/><path d="M335 40 L335 100 M300 70 L370 70" ${S1}/>`,
  kitchen: () => `<rect width="400" height="300" fill="#FFF9EE"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 40} 120 L${i * 40} ${GROUND}" stroke="#EFE3CF" stroke-width="2"/>`).join('')}<path d="M0 160 L400 160 M0 200 L400 200" stroke="#EFE3CF" stroke-width="2"/><rect y="${GROUND}" width="400" height="${300 - GROUND}" fill="#C9D4E0"/><path d="M0 ${GROUND} L400 ${GROUND}" stroke="${INK}" stroke-width="2"/>`,
  classroom: () => `<rect width="400" height="300" fill="#FFF4DC"/><rect x="90" y="30" width="220" height="110" rx="4" fill="#2F6B4F" stroke="#8B5A33" stroke-width="7"/><rect y="${GROUND}" width="400" height="${300 - GROUND}" fill="#D9B48A"/><path d="M0 ${GROUND} L400 ${GROUND}" stroke="${INK}" stroke-width="2"/>`,
  beach: () => `<rect width="400" height="300" fill="#9FDBFF"/><rect y="160" width="400" height="70" fill="#3FA9E8"/><path d="M0 230 Q200 214 400 230 L400 300 L0 300 Z" fill="#F7D89A"/>`,
  sea: () => `<rect width="400" height="300" fill="#9FDBFF"/><rect y="170" width="400" height="130" fill="#3FA9E8"/>`,
  snow: () => `<rect width="400" height="300" fill="#DDE9F5"/><path d="M0 232 Q120 214 220 230 Q320 246 400 228 L400 300 L0 300 Z" fill="#FFFFFF" stroke="#C8D6E5" stroke-width="2"/>${[[30, 40], [80, 90], [140, 30], [200, 70], [260, 40], [330, 80], [370, 30], [60, 160], [170, 140], [300, 150], [380, 180], [110, 200]].map(([x, y]) => dot(x, y, 3.4, '#fff')).join('')}`,
  autumn: () => `<rect width="400" height="300" fill="#FFE2B8"/><path d="M0 232 Q140 214 260 232 Q330 242 400 230 L400 300 L0 300 Z" fill="#C8A26B"/>`,
  rainy: () => `<rect width="400" height="300" fill="#C5CEDB"/><path d="M0 236 L400 236 L400 300 L0 300 Z" fill="#8FA88A"/>${Array.from({ length: 22 }, (_, i) => { const x = (i * 37) % 400, y = (i * 53) % 200 + 10; return `<path d="M${x} ${y} L${x - 5} ${y + 14}" stroke="#5B8DEF" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>`; }).join('')}`,
  night: () => `<rect width="400" height="300" fill="#1E2A5A"/>${[[40, 40], [120, 70], [200, 30], [280, 60], [350, 30], [90, 120], [320, 120]].map(([x, y]) => dot(x, y, 2.2, '#FFF1A8')).join('')}<rect y="${GROUND}" width="400" height="${300 - GROUND}" fill="#2E4A3A"/>`,
  fair: () => `<rect width="400" height="300" fill="#BFE6FF"/><rect y="${GROUND}" width="400" height="${300 - GROUND}" fill="#E8C98E"/>` + `<g transform="translate(200 24)">${SYMBOLS.bunting({ w: 420, n: 10 })}</g>`,
  party: () => `<rect width="400" height="300" fill="#FFF0F6"/><rect y="${GROUND}" width="400" height="${300 - GROUND}" fill="#D9B48A"/><path d="M0 ${GROUND} L400 ${GROUND}" stroke="${INK}" stroke-width="2"/><g transform="translate(200 24)">${SYMBOLS.bunting({ w: 420, n: 10 })}</g>`,
  market: () => `<rect width="400" height="300" fill="#CFEFFF"/><rect y="${GROUND}" width="400" height="${300 - GROUND}" fill="#C9B79C"/>`,
  cafe: () => `<rect width="400" height="300" fill="#FCE9D9"/><rect y="0" width="400" height="14" fill="#E84A4A"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 40}" y="14" width="20" height="14" fill="#E84A4A"/>`).join('')}<rect y="${GROUND}" width="400" height="${300 - GROUND}" fill="#B98A5E"/><path d="M0 ${GROUND} L400 ${GROUND}" stroke="${INK}" stroke-width="2"/>`,
  plain: (o) => `<rect width="400" height="300" fill="${o.color || '#F6F7FB'}"/>`,
  split: (o) => `<rect width="200" height="300" fill="${o.left || '#FFF4C2'}"/><rect x="200" width="200" height="300" fill="${o.right || '#DDEBFF'}"/><path d="M200 0 L200 300" stroke="${INK}" stroke-width="3" stroke-dasharray="8 6"/>`,
  thirds: (o) => [0, 1, 2].map(i => `<rect x="${i * 133.3}" width="133.4" height="300" fill="${(o.colors || ['#FFF4C2', '#E2F7E1', '#DDEBFF'])[i]}"/>`).join('') + `<path d="M133.3 0 L133.3 300 M266.7 0 L266.7 300" stroke="${INK}" stroke-width="3" stroke-dasharray="8 6"/>`
};

/* =========================================================
   THE PICTURE
   scene = { bg: 'park', bgOpts: {...}, items: [[kind, x, y, scale, opts], ...] }
========================================================= */
export function galleryPicture(scene, alt = ''){
  const bgFn = BACKGROUNDS[scene.bg] || BACKGROUNDS.plain;
  const items = (scene.items || []).map(([kind, x, y, s, o]) => place(kind, x, y, s, o || {})).join('');
  return `<svg class="gw-svg" viewBox="0 0 400 300" role="img" aria-label="${esc(alt)}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">` +
    `<rect width="400" height="300" fill="#fff"/>${bgFn(scene.bgOpts || {})}${items}<rect x="1" y="1" width="398" height="298" fill="none" stroke="${INK}" stroke-width="2"/></svg>`;
}
