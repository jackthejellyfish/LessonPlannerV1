/* =========================================================
   DRAW IT! PICTURES (js/stages/drawit.js), 2026-12-08
   Simple line pictures a class can copy onto a whiteboard in 20
   seconds: a few strokes each, like a marker drawing. Every picture
   has its own little changes each time it comes up (how many windows,
   petals, balloons, what time the clock says...), so a picture is new
   even when the kind isn't, and the class must LOOK, not guess.

   Each maker takes ri(a, b) (a random whole number, a to b) and
   returns { name, parts }: `parts` are SVG elements in a 200 x 150 box,
   drawn in order (the page shows them one after another). Strokes are
   black and round; `class="f"` fills a small shape (an eye, a button).
========================================================= */
const pts = (a) => a.map(n => +n.toFixed(1)).join(' ');
const line = (...a) => `<polyline points="${pts(a)}"/>`;
const shape = (...a) => `<polygon points="${pts(a)}"/>`;
const circ = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const dot = (x, y, r = 3.2) => `<circle class="f" cx="${x}" cy="${y}" r="${r}"/>`;
const oval = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
const rect = (x, y, w, h, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const path = (d) => `<path d="${d}"/>`;
const smile = (x, y, w) => path(`M${x - w} ${y} Q${x} ${y + w * 0.9} ${x + w} ${y}`);
const rays = (x, y, r1, r2, n, turn = 0) => Array.from({ length: n }, (_, i) => {
  const a = turn + i / n * Math.PI * 2;
  return line(x + Math.cos(a) * r1, y + Math.sin(a) * r1, x + Math.cos(a) * r2, y + Math.sin(a) * r2);
}).join('');
const sun = (x, y, r = 12) => circ(x, y, r) + rays(x, y, r + 4, r + 11, 8);
const a = (article, noun) => `${article} ${noun}`;

export const PICTURES = [
  // A house: 1-3 windows, the door on one side or the middle, maybe a chimney, maybe the sun.
  (ri) => {
    const parts = [rect(55, 65, 90, 70), line(45, 68, 100, 25, 155, 68)];
    const doorX = [65, 92, 120][ri(0, 2)];
    parts.push(rect(doorX, 100, 18, 35), dot(doorX + 14, 118, 2));
    const spots = [[65, 75], [92, 75], [120, 75], [65, 100], [120, 100]].filter(([x, y]) => !(y === 100 && Math.abs(x - doorX) < 20));
    for(let i = 0, n = ri(1, 3); i < n; i++){ const [x, y] = spots[i * 2 % spots.length]; parts.push(rect(x, y, 16, 14), line(x + 8, y, x + 8, y + 14)); }
    if(ri(0, 1)) parts.push(line(122, 43, 122, 22, 136, 22, 136, 54), path('M129 16 q-6 -6 0 -10 q6 -4 0 -9'));
    if(ri(0, 1)) parts.push(sun(28, 30, 10));
    return { name: a('a', 'house'), parts };
  },
  // A sun with 6-12 rays and a face.
  (ri) => {
    const n = ri(6, 12);
    return { name: a('a', 'sun'), parts: [circ(100, 75, 32), rays(100, 75, 40, 58, n), dot(89, 68), dot(111, 68), smile(100, 82, 13)] };
  },
  // A cat's face: whiskers 2 or 3 a side.
  (ri) => {
    const w = ri(2, 3), parts = [circ(100, 82, 45), line(62, 58, 66, 22, 88, 40), line(112, 40, 134, 22, 138, 58), dot(84, 75, 4), dot(116, 75, 4), shape(94, 88, 106, 88, 100, 95), path('M100 95 q-6 9 -12 4 M100 95 q6 9 12 4')];
    for(let i = 0; i < w; i++){ const y = 90 + i * 7 - (w - 2) * 3; parts.push(line(80, y, 48, y - 6 + i * 6), line(120, y, 152, y - 6 + i * 6)); }
    return { name: a('a', 'cat'), parts };
  },
  // A fish: 0-3 stripes, 1-3 bubbles.
  (ri) => {
    const parts = [oval(95, 78, 50, 30), line(145, 78, 175, 55, 175, 101, 145, 78), dot(70, 70, 4), path('M50 84 q6 4 12 0')];
    for(let i = 0, n = ri(0, 3); i < n; i++) parts.push(path(`M${88 + i * 16} 52 q8 26 0 52`));
    for(let i = 0, n = ri(1, 3); i < n; i++) parts.push(circ(36 - i * 6, 52 - i * 16, 4 + i * 2));
    return { name: a('a', 'fish'), parts };
  },
  // A tree: 0-4 apples, maybe a bird.
  (ri) => {
    const parts = [line(90, 140, 92, 95), line(110, 140, 108, 95), path('M92 95 C40 100 45 40 80 42 C85 10 130 15 128 40 C165 40 165 100 108 95')];
    const apples = [[80, 60], [115, 55], [100, 78], [130, 75]];
    for(let i = 0, n = ri(0, 4); i < n; i++) parts.push(circ(apples[i][0], apples[i][1], 5));
    if(ri(0, 1)) parts.push(path('M155 30 q6 -6 12 0 q6 -6 12 0'));
    return { name: a('a', 'tree'), parts };
  },
  // A car: two or three windows, maybe a smoke puff.
  (ri) => {
    const win = ri(1, 2);
    const parts = [path('M30 105 L30 85 Q32 78 45 76 L65 76 L80 52 L130 52 L148 76 L165 78 Q172 82 172 92 L172 105 Z'), circ(62, 108, 13), circ(140, 108, 13)];
    parts.push(win === 1 ? line(86, 58, 124, 58, 136, 74, 78, 74, 86, 58) : `${line(86, 58, 103, 58, 103, 74, 78, 74, 86, 58)}${line(108, 58, 124, 58, 136, 74, 108, 74, 108, 58)}`);
    if(ri(0, 1)) parts.push(circ(18, 100, 5), circ(8, 92, 4));
    return { name: a('a', 'car'), parts };
  },
  // A boat with a sail: 1-2 flags, 1-3 waves.
  (ri) => {
    const parts = [shape(40, 100, 160, 100, 140, 122, 60, 122), line(100, 100, 100, 20), shape(104, 25, 104, 92, 150, 92)];
    if(ri(0, 1)) parts.push(shape(96, 35, 96, 92, 62, 92));
    parts.push(shape(100, 20, 120, 26, 100, 32));
    for(let i = 0, n = ri(1, 3); i < n; i++) parts.push(path(`M${20 + i * 55} 134 q12 -10 24 0 q12 10 24 0`));
    return { name: a('a', 'boat'), parts };
  },
  // A flower: 5-8 petals, 1-2 leaves.
  (ri) => {
    const n = ri(5, 8), parts = [circ(100, 50, 12)];
    for(let i = 0; i < n; i++){ const t = i / n * Math.PI * 2; parts.push(`<ellipse cx="${(100 + Math.cos(t) * 25).toFixed(1)}" cy="${(50 + Math.sin(t) * 25).toFixed(1)}" rx="13" ry="8" transform="rotate(${(t * 180 / Math.PI).toFixed(0)} ${(100 + Math.cos(t) * 25).toFixed(1)} ${(50 + Math.sin(t) * 25).toFixed(1)})"/>`); }
    parts.push(line(100, 75, 100, 140), path('M100 115 q-25 -5 -30 -22 q20 0 30 22'));
    if(ri(0, 1)) parts.push(path('M100 100 q25 -5 30 -22 q-20 0 -30 22'));
    return { name: a('a', 'flower'), parts };
  },
  // A mug: 0-3 lines of steam, maybe a heart on it.
  (ri) => {
    const parts = [path('M60 55 L65 130 Q100 140 135 130 L140 55'), oval(100, 55, 40, 9), path('M139 70 q30 0 25 25 q-3 18 -27 15')];
    for(let i = 0, n = ri(0, 3); i < n; i++) parts.push(path(`M${85 + i * 15} 38 q-8 -10 0 -18 q8 -8 0 -16`));
    if(ri(0, 1)) parts.push(path('M100 108 l-14 -14 a8 8 0 0 1 14 -8 a8 8 0 0 1 14 8 z'));
    return { name: a('a', 'cup'), parts };
  },
  // A star with a face: happy or sleepy.
  (ri) => {
    const pts5 = [];
    for(let i = 0; i < 10; i++){ const t = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 28 : 62; pts5.push(100 + Math.cos(t) * r, 80 + Math.sin(t) * r); }
    const sleepy = ri(0, 1);
    return { name: a('a', 'star'), parts: [shape(...pts5), sleepy ? path('M84 76 q6 5 12 0 M104 76 q6 5 12 0') : dot(90, 75) + dot(110, 75), smile(100, 88, 10)] };
  },
  // A rocket: 1-3 windows, maybe flames.
  (ri) => {
    const parts = [path('M80 115 L80 55 Q100 10 120 55 L120 115 Z'), line(80, 95, 60, 120, 80, 115), line(120, 95, 140, 120, 120, 115)];
    for(let i = 0, n = ri(1, 3); i < n; i++) parts.push(circ(100, 50 + i * 20, 7));
    if(ri(0, 1)) parts.push(path('M86 118 l6 18 l8 -10 l8 10 l6 -18'));
    return { name: a('a', 'rocket'), parts };
  },
  // A snowman: two or three balls, 2-4 buttons, a hat.
  (ri) => {
    const three = ri(0, 1);
    const parts = three ? [circ(100, 120, 24), circ(100, 80, 18), circ(100, 48, 14)] : [circ(100, 108, 30), circ(100, 58, 20)];
    const headY = three ? 48 : 58, hr = three ? 14 : 20;
    parts.push(dot(94, headY - 3, 2.5), dot(106, headY - 3, 2.5), shape(100, headY + 2, 100, headY + 7, 114, headY + 4));
    parts.push(rect(88, headY - hr - 18, 24, 16), line(80, headY - hr - 2, 120, headY - hr - 2));
    const by = three ? 74 : 95;
    for(let i = 0, n = ri(2, 4); i < n; i++) parts.push(dot(100, by + i * 9, 2.8));
    return { name: a('a', 'snowman'), parts };
  },
  // An umbrella: 3-6 raindrops.
  (ri) => {
    const parts = [path('M40 75 Q100 0 160 75 Q145 65 130 75 Q115 65 100 75 Q85 65 70 75 Q55 65 40 75'), path('M100 75 L100 125 Q100 135 90 135 Q82 135 82 127')];
    const drops = [[30, 25], [55, 15], [150, 20], [172, 40], [20, 55], [178, 70]];
    for(let i = 0, n = ri(3, 6); i < n; i++) parts.push(path(`M${drops[i][0]} ${drops[i][1]} q-5 8 0 10 q5 -2 0 -10`));
    return { name: a('an', 'umbrella'), parts };
  },
  // An apple: a leaf, maybe a bite and a worm.
  (ri) => {
    const bite = ri(0, 1);
    const parts = [bite ? path('M100 50 C60 30 40 70 55 105 C65 130 90 135 100 125 C110 135 135 130 145 105 Q130 100 135 88 Q128 78 140 70 C135 45 115 40 100 50') : path('M100 50 C60 30 40 70 55 105 C65 130 90 135 100 125 C110 135 135 130 145 105 C160 70 140 30 100 50'), line(100, 50, 104, 28), path('M104 34 q18 -12 26 0 q-12 10 -26 0')];
    if(ri(0, 1)) parts.push(path('M70 80 q6 -8 12 0 q6 8 12 0'), dot(94, 79, 2));
    return { name: a('an', 'apple'), parts };
  },
  // An ice cream: 1-3 scoops (each one sits on top of the last), a cherry or not.
  (ri) => {
    const n = ri(1, 3), parts = [shape(78, 95, 122, 95, 100, 145), line(87, 108, 110, 120), line(113, 108, 90, 120)];
    for(let i = 0; i < n; i++){ const y = 82 - i * 23; parts.push(path(`M${i ? 82 : 78} ${y + 12} A${i ? 19 : 23} 21 0 1 1 ${i ? 118 : 122} ${y + 12}`)); }
    const top = 82 - (n - 1) * 23 - 20;
    if(ri(0, 1)) parts.push(circ(100, top - 4, 5), path(`M100 ${top - 9} q4 -8 10 -10`));
    return { name: a('an', 'ice cream'), parts };
  },
  // 1-4 balloons on strings.
  (ri) => {
    const n = ri(1, 4), xs = [[100], [80, 120], [65, 100, 135], [50, 85, 120, 155]][n - 1], parts = [];
    xs.forEach((x, i) => { const y = 50 + (i % 2) * 10; parts.push(oval(x, y, 17, 22), shape(x - 4, y + 25, x + 4, y + 25, x, y + 21), path(`M${x} ${y + 25} q-6 20 0 35 q6 15 ${(100 - x) * 0.4} 30`)); });
    return { name: n === 1 ? a('a', 'balloon') : `${['', '', 'two', 'three', 'four'][n]} balloons`, parts };
  },
  // A robot's head: 1-3 antennae, square or round eyes.
  (ri) => {
    const sq = ri(0, 1), parts = [rect(55, 45, 90, 80, 8), rect(45, 70, 10, 26), rect(145, 70, 10, 26)];
    for(let i = 0, n = ri(1, 3); i < n; i++){ const x = 100 + (i - (n - 1) / 2) * 24; parts.push(line(x, 45, x, 25), circ(x, 20, 5)); }
    parts.push(sq ? rect(70, 62, 18, 18) + rect(112, 62, 18, 18) : circ(79, 71, 10) + circ(121, 71, 10));
    parts.push(rect(75, 98, 50, 14), line(87, 98, 87, 112), line(100, 98, 100, 112), line(113, 98, 113, 112));
    return { name: a('a', 'robot'), parts };
  },
  // A snail: the shell's spiral, eyes on stalks.
  () => ({ name: a('a', 'snail'), parts: [path('M30 125 L150 125 Q170 125 170 108 L168 92'), path('M60 125 C40 70 110 40 135 80 C150 110 100 125 90 100 C82 80 115 75 115 95'), line(160, 95, 152, 62), line(170, 95, 178, 64), dot(152, 60), dot(178, 62), smile(168, 108, 4)] }),
  // A cloud: rain, or a lightning bolt, or both.
  (ri) => {
    const kind = ri(0, 2), parts = [path('M45 85 Q25 85 30 65 Q35 45 60 52 Q65 25 95 30 Q115 15 135 35 Q165 30 165 60 Q180 80 155 85 Z')];
    if(kind !== 1) for(let i = 0; i < 4; i++) parts.push(line(60 + i * 25, 98, 54 + i * 25, 112));
    if(kind !== 0) parts.push(line(110, 88, 98, 112, 112, 112, 100, 140));
    return { name: kind === 1 ? 'a storm cloud' : a('a', 'rain cloud'), parts };
  },
  // A kite: 2-4 bows on its tail.
  (ri) => {
    const parts = [shape(100, 15, 135, 60, 100, 110, 65, 60), line(100, 15, 100, 110), line(65, 60, 135, 60), path('M100 110 q-20 15 0 25 q20 10 5 15')];
    for(let i = 0, n = ri(2, 4); i < n; i++){ const y = 118 + i * 9, x = 100 + (i % 2 ? 6 : -8); parts.push(shape(x - 7, y - 4, x + 7, y + 4, x + 7, y - 4, x - 7, y + 4)); }
    return { name: a('a', 'kite'), parts };
  },
  // Mountains: two or three peaks, snow on top, maybe a flag.
  (ri) => {
    const three = ri(0, 1);
    const parts = [three ? line(10, 135, 55, 60, 85, 100, 115, 40, 150, 95, 170, 70, 195, 135) : line(15, 135, 70, 45, 110, 110, 140, 70, 190, 135)];
    parts.push(three ? line(100, 65, 108, 70, 115, 62, 122, 70, 130, 64) : line(56, 68, 64, 74, 70, 66, 77, 74, 84, 68));
    if(ri(0, 1)) parts.push(three ? line(115, 40, 115, 18) + shape(115, 18, 132, 24, 115, 30) : line(70, 45, 70, 22) + shape(70, 22, 87, 28, 70, 34));
    return { name: 'mountains', parts };
  },
  // A clock: the hands at a random hour.
  (ri) => {
    const h = ri(1, 12), m = [0, 15, 30, 45][ri(0, 3)];
    const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2 - Math.PI / 2, ma = m / 60 * Math.PI * 2 - Math.PI / 2;
    const parts = [circ(100, 78, 55), rays(100, 78, 46, 52, 12, -Math.PI / 2), line(100, 78, 100 + Math.cos(ha) * 25, 78 + Math.sin(ha) * 25), line(100, 78, 100 + Math.cos(ma) * 40, 78 + Math.sin(ma) * 40), dot(100, 78, 4)];
    return { name: a('a', 'clock'), parts };
  },
  // A spider on its thread.
  (ri) => {
    const parts = [line(100, 0, 100, 60), oval(100, 82, 18, 22), circ(100, 56, 10), dot(96, 55, 2.2), dot(104, 55, 2.2)];
    for(let s = -1; s <= 1; s += 2) for(let i = 0; i < 4; i++){ const y = 72 + i * 8; parts.push(line(100 + s * 16, y, 100 + s * 40, y - 12 + i * 4, 100 + s * 52, y + 8 + i * 4)); }
    if(ri(0, 1)) parts.push(smile(100, 88, 6));
    return { name: a('a', 'spider'), parts };
  },
  // A butterfly: dots or circles on its wings.
  (ri) => {
    const spots = ri(1, 3);
    const parts = [oval(100, 80, 6, 30), path('M96 70 C60 20 25 45 45 75 C30 95 60 115 96 90'), path('M104 70 C140 20 175 45 155 75 C170 95 140 115 104 90'), path('M98 52 q-8 -20 -18 -22 M102 52 q8 -20 18 -22')];
    for(let i = 0; i < spots; i++) parts.push(circ(70 - i * 6, 60 + i * 16, 6), circ(130 + i * 6, 60 + i * 16, 6));
    return { name: a('a', 'butterfly'), parts };
  },
  // A slice of pizza: 2-5 pieces of pepperoni.
  (ri) => {
    const parts = [path('M45 40 Q100 15 155 40 L100 140 Z'), path('M45 40 Q100 15 155 40 Q155 52 148 52 Q100 30 52 52 Q45 52 45 40')];
    const spots = [[85, 65], [115, 62], [100, 90], [90, 112], [112, 80]];
    for(let i = 0, n = ri(2, 5); i < n; i++) parts.push(circ(spots[i][0], spots[i][1], 7));
    return { name: 'a slice of pizza', parts };
  },
  // A bird on a branch, beak open or shut.
  (ri) => {
    const sing = ri(0, 1);
    const parts = [line(20, 115, 180, 105), oval(95, 80, 30, 22), circ(122, 60, 14), dot(126, 57, 2.6), path('M85 78 q12 -12 24 2 q-12 10 -24 -2'), line(68, 75, 45, 62, 48, 84, 68, 85), line(88, 100, 88, 112), line(102, 100, 102, 110)];
    parts.push(sing ? line(135, 56, 150, 52, 137, 62) + line(137, 63, 150, 70, 135, 66) + path('M158 40 q6 -6 4 -14 M165 50 q8 -4 10 -12') : shape(135, 58, 152, 62, 135, 66));
    return { name: a('a', 'bird'), parts };
  },
  // A pair of glasses, round or square.
  (ri) => {
    const sq = ri(0, 1);
    const parts = [sq ? rect(35, 55, 55, 40, 6) + rect(110, 55, 55, 40, 6) : circ(62, 75, 27) + circ(138, 75, 27), path('M89 70 q11 -10 22 0'), line(35, 68, 15, 58), line(165, 68, 185, 58)];
    return { name: 'glasses', parts };
  },
  // A turtle: 3-6 spots on its shell.
  (ri) => {
    const parts = [path('M45 105 Q50 45 100 45 Q150 45 155 105 Z'), line(45, 105, 155, 105), circ(170, 92, 14), dot(174, 88, 2.6), oval(65, 112, 10, 7), oval(135, 112, 10, 7), line(45, 100, 30, 105, 45, 106)];
    const spots = [[80, 80], [100, 65], [120, 80], [100, 92], [70, 96], [130, 96]];
    for(let i = 0, n = ri(3, 6); i < n; i++) parts.push(circ(spots[i][0], spots[i][1], 7));
    return { name: a('a', 'turtle'), parts };
  },
  // A smiling moon and 1-4 little stars.
  (ri) => {
    const parts = [path('M110 25 A50 50 0 1 0 110 125 A70 70 0 0 1 110 25'), dot(74, 64, 3), smile(75, 82, 6)];
    const spots = [[140, 35], [165, 70], [135, 100], [175, 120]];
    for(let i = 0, n = ri(1, 4); i < n; i++){ const [x, y] = spots[i]; parts.push(line(x - 7, y, x + 7, y), line(x, y - 7, x, y + 7)); }
    return { name: a('a', 'moon'), parts };
  }
];
