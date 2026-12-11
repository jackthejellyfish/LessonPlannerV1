/* =========================================================
   LESSON CONTENT — Learn the rule pictures (added 2026-12-06)
   "The flashcards on the Gallery section are great: for the Learn the
   rule section the images should be like those. Do this for all the
   lessons." So each worked example on the Learn slides is now a whole
   picture, drawn by js/galleryArt.js exactly like a Gallery walk card,
   instead of two small icons side by side.

   One entry per COMPARE_DEMOS example (js/content/stage2-rules.js), in
   the same order: { alt, scene } and, where the old example can't be
   drawn as it was worded, a `caption` that replaces it. A scene is
   { bg, items: [[part, x, y, scale, options], ...] } on a 400 x 300
   board, each part standing at (x, y): see js/content/gallery.js for
   the same shorthand. The pictures carry their own labels (names,
   prices, ticks and crosses), so the example can be read off them.
========================================================= */
const P = (x, y, s, o = {}) => ['person', x, y, s, o];
const L = (text, x, y, size = 15, o = {}) => ['label', x, y, 1, Object.assign({ text, size }, o)];
const C = (text, x, y, size = 18, o = {}) => ['caption', x, y, 1, Object.assign({ text, size }, o)];
const I = (kind, x, y, s = 1, o = {}) => [kind, x, y, s, o];
const B = (text, x, y, o = {}) => ['bubble', x, y, 1, Object.assign({ text, size: 15 }, o)];
const T = (x, y, s, o = {}) => ['thought', x, y, s, o];
const YES = (x, y, s = 1) => ['tick', x, y, s, {}];
const NO = (x, y, s = 1) => ['cross', x, y, s, {}];

const RED = '#E84A4A', BLUE = '#3D7BFF', GREEN = '#2EC27E', YELLOW = '#FFC93C', PINK = '#FF6FB5', PURPLE = '#8E5CF5', ORANGE = '#FF9142', TEAL = '#1FB5A8';
const BROWN = '#5B3A29', BLACK = '#2B2B2B', BLONDE = '#E8C15A', GINGER = '#C8642A';
const HL = (t) => `<span class="hl">${t}</span>`;

// The same four comparisons, as two things (comparatives) or three
// (superlatives, so "the tallest" has a group to be the tallest of).
const COMPARATIVES = [
  { alt: 'A tall castle tower, Tower A, next to a short one, Tower B',
    scene: { bg: 'park', items: [I('cloud', 335, 70, 0.6), I('tower', 130, 258, 1.15, { h: 170 }), I('tower', 280, 258, 1.15, { h: 78, flag: BLUE }), L('Tower A', 130, 296, 16), L('Tower B', 280, 296, 16)] } },
  { alt: 'Car A goes 20 km/h and Car B goes 90 km/h',
    scene: { bg: 'park', items: [I('car', 110, 250, 1.4, { color: BLUE }), I('car', 300, 250, 1.4, { color: RED }), L('20 km/h', 110, 150, 18), L('90 km/h', 300, 150, 18), L('Car A', 110, 296, 16), L('Car B', 300, 296, 16)] } },
  { alt: 'Bag A weighs 2 kg and Bag B weighs 9 kg',
    scene: { bg: 'room', items: [I('bag', 120, 252, 1.6, { color: BLUE, text: '2 kg' }), I('bag', 290, 252, 2.6, { color: RED, text: '9 kg' }), L('Bag A', 120, 296, 16), L('Bag B', 290, 296, 16)] } },
  { alt: 'Pencil A is 20 cm long and Pencil B is 8 cm long',
    caption: `Pencil A is ${HL('longer')} than Pencil B.`,
    scene: { bg: 'plain', bgOpts: { color: '#EEF4FF' }, items: [I('pencil', 60, 105, 4, { rot: 90, color: RED }), I('pencil', 60, 215, 1.9, { rot: 90, color: BLUE }), L('Pencil A: 20 cm', 200, 175, 16), L('Pencil B: 8 cm', 255, 232, 16)] } }
];
const SUPERLATIVES = [
  { alt: 'Three castle towers: Tower A is the tallest, then Tower B, then Tower C',
    scene: { bg: 'thirds', bgOpts: { colors: ['#E3F2FF', '#E2F7E1', '#FFF4C2'] }, items: [I('tower', 66, 262, 1, { h: 178 }), I('tower', 200, 262, 1, { h: 120, flag: BLUE }), I('tower', 333, 262, 1, { h: 70, flag: GREEN }), L('Tower A', 66, 294, 15), L('Tower B', 200, 294, 15), L('Tower C', 333, 294, 15)] } },
  { alt: 'Car A goes 60 km/h, Car B goes 150 km/h and Car C goes 100 km/h',
    scene: { bg: 'thirds', bgOpts: { colors: ['#E3F2FF', '#FFE2E2', '#E2F7E1'] }, items: [I('car', 66, 240, 1, { color: BLUE }), I('car', 200, 240, 1, { color: RED }), I('car', 333, 240, 1, { color: GREEN }), L('60 km/h', 66, 150, 16), L('150 km/h', 200, 150, 16), L('100 km/h', 333, 150, 16), L('Car A', 66, 294, 15), L('Car B', 200, 294, 15), L('Car C', 333, 294, 15)] } },
  { alt: 'Bag A weighs 3 kg, Bag B weighs 12 kg and Bag C weighs 6 kg',
    scene: { bg: 'thirds', bgOpts: { colors: ['#E3F2FF', '#FFE2E2', '#E2F7E1'] }, items: [I('bag', 66, 250, 1.4, { color: BLUE, text: '3 kg' }), I('bag', 200, 250, 2.4, { color: RED, text: '12 kg' }), I('bag', 333, 250, 1.9, { color: GREEN, text: '6 kg' }), L('Bag A', 66, 294, 15), L('Bag B', 200, 294, 15), L('Bag C', 333, 294, 15)] } },
  { alt: 'Pencil A is 22 cm, Pencil B is 14 cm and Pencil C is 6 cm long',
    caption: `Pencil A is ${HL('longer')} than Pencil B — it is ${HL('the longest')}.`,
    scene: { bg: 'plain', bgOpts: { color: '#EEF4FF' }, items: [I('pencil', 40, 80, 4.2, { rot: 90, color: RED }), I('pencil', 40, 170, 2.7, { rot: 90, color: BLUE }), I('pencil', 40, 250, 1.2, { rot: 90, color: GREEN }), L('A: 22 cm', 330, 88, 16), L('B: 14 cm', 250, 178, 16), L('C: 6 cm', 160, 258, 16)] } }
];

export const LEARN_PICTURES = {
  comparatives: COMPARATIVES,
  'comparatives-superlatives': SUPERLATIVES,

  health: [
    { alt: 'A boy holds his head because it hurts; some medicine',
      scene: { bg: 'split', bgOpts: { left: '#FFE4E1', right: '#E2F7E1' }, items: [P(100, 262, 1.5, { shirt: GREEN, face: 'sick', arms: 'head' }), I('zigzag', 56, 125, 1.4), I('zigzag', 146, 120, 1.4), I('medicine', 300, 240, 2.6), I('sparkle', 350, 110, 1), L('Problem', 100, 294, 15), L('Advice', 300, 294, 15)] } },
    { alt: 'A boy with a fever, the thermometer says 39 degrees; a bed',
      scene: { bg: 'split', bgOpts: { left: '#FFE4E1', right: '#E2F7E1' }, items: [P(80, 262, 1.5, { shirt: ORANGE, face: 'sick', hair: GINGER }), I('sweat', 122, 128, 1.1), I('thermometer', 165, 250, 1.1, { level: 0.9, text: '39°C' }), I('bed', 300, 250, 1.2, { color: '#7FB2E5' }), I('zzz', 330, 150, 1), L('Problem', 100, 294, 15), L('Advice', 300, 294, 15)] } },
    { alt: 'A boy with a red, runny nose; then the boy blowing his nose with a tissue',
      scene: { bg: 'split', bgOpts: { left: '#FFE4E1', right: '#E2F7E1' }, items: [P(100, 262, 1.5, { shirt: BLUE, face: 'sad', redNose: true, scarf: RED }), I('sweat', 100, 172, 0.9, { color: '#9FD8FF' }), P(300, 262, 1.5, { shirt: BLUE, face: 'tired', redNose: true, scarf: RED, arms: 'mouth', holding: ['tissues', 0.45] }), L('Problem', 100, 294, 15), L('Advice', 300, 294, 15)] } },
    { alt: 'A girl holds her cheek with a toothache; a smiling dentist',
      scene: { bg: 'split', bgOpts: { left: '#FFE4E1', right: '#E2F7E1' }, items: [P(100, 262, 1.5, { shirt: PINK, dress: true, hairStyle: 'long', hair: BROWN, face: 'sad', arms: 'cheek' }), I('tooth', 160, 110, 1.1), P(300, 262, 1.25, { adult: true, shirt: '#FFFFFF', glasses: true, face: 'happy', arms: 'wave' }), I('sparkle', 358, 90, 0.9), L('DENTIST', 300, 40, 15, { color: '#CFEFFF' }), L('Problem', 100, 294, 15), L('Advice', 300, 294, 15)] } }
  ],

  'will-wont': [
    { alt: 'Big grey clouds and the first raindrops; a girl picks up her umbrella',
      scene: { bg: 'park', items: [I('cloud', 80, 80, 0.85, { color: '#8C97A8' }), I('cloud', 185, 60, 1, { color: '#7D889A' }), I('sweat', 70, 120, 0.9, { color: '#5B8DEF' }), I('sweat', 150, 135, 0.9, { color: '#5B8DEF' }), I('sweat', 210, 112, 0.9, { color: '#5B8DEF' }), P(300, 262, 1.5, { shirt: YELLOW, hairStyle: 'pony', hair: BROWN, face: 'think', arms: 'wave', holding: ['umbrella', 0.7, { color: BLUE }] })] } },
    { alt: 'A rocket ready to fly to Mars, the red planet, in the night sky',
      scene: { bg: 'night', items: [I('planet', 310, 128, 1.05), L('MARS', 310, 165, 16), I('rocket', 130, 240, 1.4), I('star', 230, 70, 1.1), I('star', 50, 60, 0.8), I('star', 380, 210, 0.8), L('One day…', 130, 290, 16, { color: '#FFF3B0' })] } },
    { alt: 'A girl reads her book every day before the exam; she thinks of a tick',
      scene: { bg: 'classroom', items: [C('EXAM ON FRIDAY', 200, 72, 18, { color: '#FFFFFF' }), P(110, 262, 1.5, { shirt: PURPLE, dress: true, hairStyle: 'pony', hair: BROWN, face: 'think', arms: 'hold', holding: ['book', 0.75, { color: BLUE }] }), I('desk', 300, 268, 0.9), I('notebook', 285, 228, 0.8), T(250, 175, 0.8, { item: ['tick', 1], tail: 'left' })] } },
    { alt: 'A boy on the beach with his suitcase on his birthday; a cake with a no sign',
      scene: { bg: 'beach', items: [I('sun', 345, 70, 0.9), L('Happy birthday, Leo!', 170, 44, 16, { color: '#FFF3B0' }), P(110, 268, 1.45, { shirt: ORANGE, glasses: true, face: 'happy', arms: 'wave' }), I('suitcase', 185, 268, 1.2), I('cake', 310, 262, 1.4, { candles: 0 }), I('nosign', 310, 272, 1.5), L('Leo', 110, 296, 15)] } }
  ],

  'present-perfect': [
    { alt: 'A woman next to six flags of countries she has visited, and a plane',
      scene: { bg: 'park', items: [I('plane', 330, 62, 0.8), P(80, 262, 1.35, { adult: true, shirt: TEAL, hairStyle: 'long', hair: BLACK, face: 'happy', arms: 'wave' }),
        I('flag', 160, 160, 0.8, { colors: ['#1F4E9E', '#fff', '#E8352E'] }), I('flag', 220, 160, 0.8, { colors: ['#2EA44F', '#fff', '#E8352E'] }), I('flag', 280, 160, 0.8, { colors: ['#222', '#E8352E', '#FFC93C'], horizontal: true }),
        I('flag', 160, 250, 0.8, { colors: ['#C60B1E', '#FFC400', '#C60B1E'], horizontal: true }), I('flag', 220, 250, 0.8, { colors: ['#2EA44F', '#fff', '#FF9142'] }), I('flag', 280, 250, 0.8, { colors: ['#C8102E', '#fff', '#1F4E9E'], horizontal: true }),
        I('suitcase', 362, 258, 1.1), L('6 countries!', 240, 70, 16, { color: '#FFF3B0' })] } },
    { alt: 'A boy holds the book he has finished; two new books wait on the right',
      scene: { bg: 'bedroom', items: [P(110, 262, 1.55, { shirt: RED, face: 'excited', arms: 'hold', holding: ['book', 0.8, { color: BLUE }] }), B('THE END!', 190, 100, { size: 18 }), I('book', 280, 252, 1.3, { color: GREEN }), I('book', 340, 252, 1.3, { color: YELLOW }), I('sparkle', 310, 170, 1)] } },
    { alt: 'Two children rub their full tummies; the cake plate is empty',
      scene: { bg: 'party', items: [P(80, 262, 1.4, { shirt: GREEN, face: 'yum', arms: 'tummy' }), P(170, 262, 1.4, { shirt: PINK, dress: true, hairStyle: 'bunches', hair: BLONDE, face: 'yum', arms: 'tummy' }), I('table', 310, 252, 0.7), I('plate', 310, 222, 1.5), L('No cake left!', 310, 130, 16, { color: '#FFF3B0' })] } },
    { alt: 'A happy boy with his arms up and his three medals: gold, silver and bronze',
      scene: { bg: 'park', items: [P(120, 262, 1.6, { shirt: BLUE, face: 'excited', arms: 'up' }), I('medal', 240, 176, 1.25), I('medal', 295, 176, 1.25, { color: '#C9D1DA' }), I('medal', 350, 176, 1.25, { color: '#D98C4A' }), L('This year', 295, 232, 16, { color: '#FFF3B0' })] } }
  ],

  'amusement-park': [
    { alt: 'A roller coaster; a boy with his arms up, very excited',
      scene: { bg: 'fair', items: [I('coaster', 170, 250, 1.05), P(340, 262, 1.3, { shirt: YELLOW, face: 'excited', arms: 'up' }), I('sparkle', 372, 110, 0.9)] } },
    { alt: 'A slow merry-go-round; a bored girl yawning',
      scene: { bg: 'fair', items: [I('carousel', 145, 260, 1.3), P(320, 262, 1.4, { shirt: BLUE, dress: true, hairStyle: 'curly', hair: BLACK, face: 'bored' }), I('zzz', 352, 104, 1)] } },
    { alt: 'Children in 3D glasses watch a dolphin jump out of the screen, amazed',
      scene: { bg: 'room', bgOpts: { wall: '#3A3160' }, items: [I('tv', 200, 160, 1.9, { screen: '#9FD8FF' }), I('dolphin', 200, 120, 0.85), I('sparkle', 120, 60, 0.9, { color: '#fff' }), I('sparkle', 290, 50, 0.9, { color: '#fff' }), P(70, 272, 1.2, { shirt: RED, glasses: true, face: 'surprised', arms: 'up' }), P(330, 272, 1.2, { shirt: GREEN, hairStyle: 'long', hair: BLONDE, glasses: true, face: 'surprised', arms: 'up' })] } },
    { alt: 'A haunted house ride; a scared girl holds her head',
      scene: { bg: 'fair', items: [I('ghosttrain', 140, 252, 1.35), P(310, 262, 1.55, { shirt: PURPLE, hairStyle: 'long', hair: GINGER, face: 'scared', arms: 'head' }), I('exclaim', 360, 105, 1)] } }
  ],

  'party-fun': [
    { alt: 'A boy in a chef’s hat with biscuits he will bake; Rosa with the balloons she will buy',
      scene: { bg: 'split', bgOpts: { left: '#FFF0F6', right: '#FFF4C2' }, items: [P(75, 262, 1.4, { shirt: ORANGE, apron: true, hat: 'chef', face: 'happy', arms: 'point' }), I('plate', 150, 252, 1), I('cookie', 136, 247, 1.1), I('cookie', 164, 247, 1.1), I('cookie', 150, 232, 1.1), P(300, 262, 1.45, { shirt: PINK, dress: true, hairStyle: 'long', hair: GINGER, face: 'excited', arms: 'wave', holding: ['balloons', 0.8] }), L('Me', 75, 294, 15), L('Rosa', 300, 294, 15)] } },
    { alt: 'A boy asks: Will you order the pizza? A girl answers: Yes, I will!',
      scene: { bg: 'party', items: [P(85, 262, 1.45, { shirt: BLUE, face: 'think' }), P(315, 262, 1.45, { shirt: YELLOW, hairStyle: 'pony', hair: BROWN, face: 'happy', arms: 'wave' }), B('Will you order\nthe pizza?', 135, 108), B('Yes, I will!', 285, 108, { tail: 'right' }), I('table', 200, 262, 0.55), I('pizza', 200, 238, 1.3)] } },
    { alt: 'Dave holds a football for the games; the music speaker has a cross',
      scene: { bg: 'party', items: [P(110, 262, 1.55, { shirt: GREEN, hairStyle: 'spiky', face: 'happy', arms: 'hold', holding: ['football', 1.1] }), I('speaker', 290, 250, 1.7), NO(290, 128, 1.3), L('Dave', 110, 294, 15), L('games', 200, 200, 15, { color: '#E2F7E1' })] } },
    { alt: 'Sam points with a pencil at the party poster he will draw',
      scene: { bg: 'party', items: [I('poster', 250, 205, 1.7, { text: 'PARTY!' }), P(90, 262, 1.5, { shirt: RED, face: 'happy', arms: 'point', holding: ['pencil', 0.8, { color: BLUE }] }), L('Sam', 90, 294, 15)] } }
  ],

  'at-school': [
    { alt: 'A boy holds up a colouring pencil; a girl holds up a glue stick',
      scene: { bg: 'classroom', items: [P(100, 262, 1.5, { shirt: BLUE, face: 'happy', arms: 'wave', holding: ['pencil', 1.1, { color: GREEN, rot: 0 }] }), P(300, 262, 1.5, { shirt: PINK, dress: true, hairStyle: 'pony', hair: BLACK, face: 'happy', arms: 'wave', holding: ['gluestick', 0.9] }), L('I', 100, 294, 15), L('she', 300, 294, 15)] } },
    { alt: 'A boy asks: What have you got? A girl shows her paintbrush',
      scene: { bg: 'classroom', items: [P(100, 262, 1.5, { shirt: ORANGE, face: 'think' }), P(300, 262, 1.5, { shirt: TEAL, hairStyle: 'long', hair: BLONDE, face: 'happy', arms: 'wave', holding: ['paintbrush', 1.3, { color: RED }], flip: true }), B('What have\nyou got?', 140, 100), B('A paintbrush!', 262, 100, { tail: 'right' })] } },
    { alt: 'A girl thinks of pizza; a boy thinks of fish',
      scene: { bg: 'cafe', items: [P(90, 262, 1.5, { shirt: RED, hairStyle: 'long', hair: BROWN, face: 'yum' }), T(150, 118, 1, { item: ['pizza', 1], tail: 'left' }), P(310, 262, 1.5, { shirt: BLUE, hairStyle: 'spiky', hair: BLACK, face: 'yum', flip: true }), T(250, 118, 1, { item: ['fish', 1.5], tail: 'right' }), L('I', 90, 294, 15), L('he', 310, 294, 15)] } },
    { alt: 'A girl thinks of a bowl of soup and a glass of juice',
      scene: { bg: 'cafe', items: [P(110, 262, 1.5, { shirt: PURPLE, dress: true, hairStyle: 'long', hair: BROWN, face: 'think' }), T(250, 122, 1.3, {}), I('soup', 228, 90, 0.9), I('juice', 278, 92, 0.75), I('question', 360, 210, 1.1)] } }
  ],

  'months-weather': [
    { alt: 'A calendar for May with the fifth circled; a birthday cake',
      scene: { bg: 'park', items: [I('calendar', 120, 232, 2, { month: 'MAY', day: '5', circle: true, color: GREEN }), I('cake', 290, 245, 1.8), I('balloons', 362, 176, 0.85), L('My birthday', 270, 110, 17, { color: '#FFF3B0' })] } },
    { alt: 'Summer: sun and a girl in sunglasses. Winter: snow and a snowman',
      scene: { bg: 'split', bgOpts: { left: '#FFE9A8', right: '#DCE8F6' }, items: [I('sun', 48, 70, 0.8), P(110, 262, 1.4, { shirt: YELLOW, dress: true, hairStyle: 'bunches', hair: BLONDE, glasses: true, face: 'happy', arms: 'wave' }), I('snowcloud', 300, 82, 0.8), I('snowman', 300, 262, 1.4), L('Summer', 100, 294, 15), L('Winter', 300, 294, 15)] } },
    { alt: 'Spring: a tree in blossom and flowers. Autumn: an orange tree and falling leaves',
      scene: { bg: 'split', bgOpts: { left: '#E2F7E1', right: '#FFE2B8' }, items: [I('tree', 100, 255, 1.05, { season: 'spring' }), I('flower', 30, 255, 1.2), I('flower', 170, 255, 1.2, { color: YELLOW }), I('tree', 300, 255, 1.05, { season: 'autumn' }), I('leaf', 240, 150, 1, { color: '#E8802A' }), I('leaf', 360, 200, 1, { color: '#C0392B' }), I('leaf', 365, 120, 0.9, { color: '#FFC93C' }), L('Spring', 100, 294, 15), L('Autumn', 300, 294, 15)] } },
    { alt: 'Rain is falling; a girl holds up her umbrella next to a puddle',
      scene: { bg: 'rainy', items: [I('rain', 310, 80, 1.1), P(140, 262, 1.6, { shirt: RED, hairStyle: 'long', hair: BLACK, face: 'happy', arms: 'wave', holding: ['umbrella', 0.9, { color: YELLOW }] }), I('puddle', 270, 268, 1.1)] } }
  ],

  'food-drink': [
    { alt: 'A plate of cookies and a loaf of bread on the table',
      scene: { bg: 'kitchen', items: [I('table', 200, 262, 1.9), I('plate', 130, 180, 1.6), I('cookie', 108, 177, 1.1), I('cookie', 140, 177, 1.1), I('cookie', 124, 158, 1.1), I('bread', 280, 178, 1.6), L('some cookies', 130, 112, 15), L('some bread', 280, 112, 15)] } },
    { alt: 'One apple on the left; a plate of apples on the right',
      scene: { bg: 'split', bgOpts: { left: '#FFF4C2', right: '#E2F7E1' }, items: [I('apple', 100, 210, 2.2), I('plate', 300, 216, 2), I('apple', 272, 210, 1.3), I('apple', 328, 210, 1.3), I('apple', 300, 188, 1.3), I('apple', 300, 212, 1.3), L('an apple', 100, 280, 16), L('some apples', 300, 280, 16)] } },
    { alt: 'There is juice, with a tick; there is no water, with a no sign',
      scene: { bg: 'kitchen', items: [I('table', 200, 262, 1.9), I('juice', 130, 178, 1.6), YES(130, 92, 1.3), I('water', 280, 178, 1.6), I('nosign', 280, 178, 1.6), L('juice', 130, 294, 15), L('water', 280, 294, 15)] } },
    { alt: 'Two children order at a café: some soup, and a pizza',
      scene: { bg: 'cafe', items: [P(75, 262, 1.4, { shirt: GREEN, hairStyle: 'curly', hair: BLACK, face: 'happy' }), P(325, 262, 1.4, { shirt: PINK, dress: true, hairStyle: 'long', hair: BLONDE, face: 'happy', flip: true }), B('Some soup,\nplease!', 120, 104), B('A pizza,\nplease!', 285, 104, { tail: 'right' }), I('table', 200, 262, 0.75), I('soup', 170, 229, 1), I('pizza', 236, 229, 1)] } }
  ],

  'at-the-buffet': [
    { alt: 'A boy rubs his tummy after breakfast: a bowl of cereal and a glass of grapefruit juice',
      scene: { bg: 'kitchen', items: [P(110, 262, 1.6, { shirt: ORANGE, face: 'yum', arms: 'tummy' }), I('table', 290, 262, 0.9), I('cereal', 262, 222, 1.3), I('juice', 328, 222, 1.1, { color: '#FF8A80' }), I('sun', 352, 60, 0.6), L('Breakfast', 270, 112, 18, { color: '#FFF3B0' })] } },
    { alt: 'A girl smiles at the sweet fruit salad; another girl pulls a face at the sour lemonade',
      scene: { bg: 'split', bgOpts: { left: '#E2F7E1', right: '#FFF4C2' }, items: [P(80, 262, 1.4, { shirt: PINK, hairStyle: 'long', hair: BLONDE, face: 'yum' }), I('fruitsalad', 158, 250, 1.6), I('hearts', 150, 150, 0.9), P(270, 262, 1.4, { shirt: YELLOW, dress: true, hairStyle: 'bunches', hair: BROWN, face: 'yuck' }), I('lemonade', 352, 250, 1.3), L('sweet', 100, 294, 15), L('sour', 300, 294, 15)] } },
    { alt: 'Spicy chicken wings with a chilli; greasy fried rice',
      scene: { bg: 'split', bgOpts: { left: '#FFE2E2', right: '#FFF4C2' }, items: [P(70, 262, 1.35, { shirt: RED, hairStyle: 'spiky', face: 'surprised' }), I('steam', 46, 108, 1), I('steam', 96, 104, 1), I('plate', 152, 250, 1.2), I('wings', 152, 244, 1.2), I('chili', 158, 182, 1.1), P(270, 262, 1.35, { shirt: TEAL, face: 'yuck' }), I('rice', 350, 250, 1.5), I('sweat', 336, 182, 1, { color: '#F2C14E' }), I('sweat', 366, 196, 0.8, { color: '#F2C14E' }), L('spicy', 100, 294, 15), L('greasy', 300, 294, 15)] } },
    { alt: 'A boy pulls a face at the salty soup; a girl loves the sandwiches',
      scene: { bg: 'split', bgOpts: { left: '#E3F2FF', right: '#E2F7E1' }, items: [P(75, 262, 1.35, { shirt: BLUE, face: 'yuck' }), I('soup', 155, 250, 1.5), P(270, 262, 1.35, { shirt: GREEN, hairStyle: 'pony', hair: BLACK, face: 'yum' }), I('plate', 348, 252, 1), I('sandwich', 348, 248, 1.2), YES(348, 170, 1.2), L('salty', 100, 294, 15), L('good', 300, 294, 15)] } }
  ],

  'at-the-market': [
    { alt: 'A boy at the market with a basket of grapes and lemons',
      scene: { bg: 'market', items: [I('stall', 280, 250, 1.1, { color: ORANGE }), P(110, 262, 1.6, { shirt: BLUE, hairStyle: 'spiky', hair: BROWN, face: 'happy', arms: 'carry', holding: ['basket', 0.85, { items: ['grapes', 'lemon', 'lemon'] }] }), L('some grapes', 290, 140, 15), L('some lemons', 290, 190, 15)] } },
    { alt: 'A girl with some cheese, with a tick, but no milk, with a cross',
      scene: { bg: 'market', items: [P(100, 262, 1.6, { shirt: PINK, dress: true, hairStyle: 'long', hair: GINGER, face: 'happy', arms: 'carry', holding: ['basket', 0.8, { items: ['cheese'] }] }), I('cheese', 260, 150, 1.8), YES(345, 150, 1.3), I('milk', 260, 252, 1.6), NO(345, 250, 1.3)] } },
    { alt: 'A boy asks: Have you got any grapes? A girl with a basket of grapes says: Yes, I have!',
      scene: { bg: 'market', items: [P(85, 262, 1.45, { shirt: ORANGE, face: 'think' }), P(315, 262, 1.45, { shirt: GREEN, hairStyle: 'curly', hair: BLACK, face: 'happy', arms: 'carry', holding: ['basket', 0.8, { items: ['grapes', 'grapes'] }], flip: true }), B('Have you got\nany grapes?', 135, 106), B('Yes, I have!', 282, 106, { tail: 'right' })] } },
    { alt: 'A sad boy with an empty basket thinks of lemons, with a cross',
      scene: { bg: 'market', items: [P(110, 262, 1.6, { shirt: TEAL, face: 'sad', arms: 'carry', holding: ['basket', 0.8, { items: [] }] }), T(260, 130, 1.1, { item: ['lemon', 1.3], tail: 'left' }), NO(262, 104, 1.1), I('question', 360, 230, 1)] } }
  ],

  'misunderstood-animals': [
    { alt: 'A boy with a sore red arm; a wasp flies away',
      scene: { bg: 'park', items: [P(130, 262, 1.6, { shirt: BLUE, hairStyle: 'spiky', hair: BROWN, face: 'sad', arms: 'cheek' }), I('zigzag', 168, 168, 1.4), I('wasp', 300, 130, 1.7), I('sparkle', 350, 92, 0.8), B('Ouch!', 92, 104)] } },
    { alt: 'A surprised girl looks at the long grass and thinks of a snake',
      scene: { bg: 'park', items: [P(100, 262, 1.6, { shirt: PINK, hairStyle: 'long', hair: BLONDE, face: 'surprised', arms: 'out' }), I('flower', 250, 262, 1.4), I('flower', 300, 262, 1.2), I('flower', 350, 262, 1.4), T(290, 140, 1.15, { item: ['snake', 0.55], tail: 'left' }), I('question', 360, 70, 0.9)] } },
    { alt: 'At night a small bat flies near a sleeping horse',
      scene: { bg: 'night', items: [I('horse', 150, 252, 1.4), I('zzz', 232, 120, 1), I('bat', 310, 120, 1.3), I('moon', 60, 80, 0.8)] } },
    { alt: 'A guide lets a brave boy hold a snake',
      scene: { bg: 'park', items: [P(110, 262, 1.4, { adult: true, shirt: GREEN, hat: 'farmer', hairStyle: 'pony', hair: BROWN, face: 'happy', arms: 'point' }), P(270, 262, 1.6, { shirt: ORANGE, face: 'excited', arms: 'hold', holding: ['snake', 0.7], flip: true }), B('You can hold it!', 120, 66)] } }
  ],

  'hello-abc': [
    { alt: 'Amy and Nick say hello. Amy: Hello! What’s your name? Nick: My name is Nick.',
      scene: { bg: 'park', items: [P(95, 262, 1.6, { shirt: PINK, dress: true, hairStyle: 'long', hair: BLONDE, face: 'happy', arms: 'wave' }), P(305, 262, 1.6, { shirt: YELLOW, hairStyle: 'curly', hair: BLACK, skin: '#8A5A38', face: 'happy', arms: 'wave', flip: true }), B('Hello! What’s\nyour name?', 120, 86), B('My name\nis Nick.', 290, 86, { tail: 'right' }), L('Amy', 95, 294, 16), L('Nick', 305, 294, 16)] } },
    { alt: 'Big letters A, B and C with an apple, a bear and a car',
      scene: { bg: 'plain', bgOpts: { color: '#FFF4D6' }, items: [I('tile', 70, 120, 1.2, { text: 'Aa', size: 34 }), I('tile', 200, 120, 1.2, { text: 'Bb', size: 34 }), I('tile', 330, 120, 1.2, { text: 'Cc', size: 34 }), I('apple', 70, 250, 2.4), I('bear', 200, 268, 1.3), I('car', 330, 252, 1.05, { color: BLUE })] } },
    { alt: 'Three balloons with the numbers 1, 2 and 3',
      scene: { bg: 'sky', items: [I('balloon', 100, 210, 2, { color: RED }), I('balloon', 200, 210, 2, { color: YELLOW }), I('balloon', 300, 210, 2, { color: GREEN }), L('1  one', 100, 268, 20), L('2  two', 200, 268, 20), L('3  three', 300, 268, 20)] } },
    { alt: 'Four splats of paint: red, yellow, green and blue',
      scene: { bg: 'plain', bgOpts: { color: '#F6F7FB' }, items: [I('paint', 105, 120, 1.6, { color: RED }), I('paint', 295, 120, 1.6, { color: YELLOW }), I('paint', 105, 250, 1.6, { color: GREEN }), I('paint', 295, 250, 1.6, { color: BLUE }), L('red', 105, 146, 18), L('yellow', 295, 146, 18), L('green', 105, 276, 18), L('blue', 295, 276, 18)] } }
  ],

  'chores-1': [
    { alt: 'A boy with a guitar at the door of his guitar lesson. He says: I have to go to my guitar lesson!',
      scene: { bg: 'room', items: [I('door', 300, 262, 1.4), C('Guitar lessons', 300, 92, 16, { color: BLUE }), P(120, 262, 1.6, { shirt: GREEN, hairStyle: 'short', hair: GINGER, face: 'happy', arms: 'wave' }), I('guitar', 186, 262, 1.25), B('After school…', 150, 70)] } },
    { alt: 'A girl gives her dog its food in a red dog bowl',
      scene: { bg: 'kitchen', items: [P(110, 262, 1.6, { shirt: PINK, dress: true, hairStyle: 'pony', hair: BLACK, face: 'happy', arms: 'out' }), I('dogbowl', 250, 262, 1.4), I('dog', 330, 262, 1.25), L('she', 110, 294, 15)] } },
    { alt: 'A boy at his desk writes an email on the computer',
      scene: { bg: 'bedroom', items: [I('desk', 230, 262, 1.6), I('computer', 230, 192, 1.5), I('email', 230, 152, 0.62), P(100, 262, 1.6, { shirt: ORANGE, hairStyle: 'spiky', hair: BROWN, glasses: true, face: 'think', arms: 'point' }), L('he', 100, 294, 15)] } },
    { alt: 'A girl waters the flowers with a green watering can. Someone asks: What does she have to do?',
      scene: { bg: 'park', items: [P(120, 262, 1.6, { shirt: YELLOW, dress: true, hairStyle: 'long', hair: BLACK, face: 'happy', arms: 'out' }), I('wateringcan', 196, 210, 1.3, { drops: true }), I('plantpot', 285, 262, 1.4), I('plantpot', 350, 262, 1.2, { color: YELLOW }), C('What does she have to do?', 200, 52, 17, { color: PURPLE })] } }
  ]
};
