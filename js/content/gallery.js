/* =========================================================
   LESSON CONTENT — Gallery walk (added 2026-12-04)
   Six stations per lesson. Each is a picture (a scene drawn by
   js/galleryArt.js), a question about it in the lesson's language, and
   the answer the teacher reveals on the board afterwards. The picture
   holds what's needed to answer (names, prices, ticks and crosses), so
   students have to look, not guess.

   A scene is { bg, items: [[part, x, y, scale, options], ...] } on a
   400 x 300 board, each part standing at (x, y). The helpers below are
   only shorthand for the common parts. `alt` describes the picture for
   screen readers.
========================================================= */
const P = (x, y, s, o = {}) => ['person', x, y, s, o];
const L = (text, x, y, size = 15, o = {}) => ['label', x, y, 1, Object.assign({ text, size }, o)];
const C = (text, x, y, size = 18, o = {}) => ['caption', x, y, 1, Object.assign({ text, size }, o)];
const I = (kind, x, y, s = 1, o = {}) => [kind, x, y, s, o];
const YES = (x, y, s = 1) => ['tick', x, y, s, {}];
const NO = (x, y, s = 1) => ['cross', x, y, s, {}];

// Shirt / hair colours, so the same name looks the same within a picture.
const RED = '#E84A4A', BLUE = '#3D7BFF', GREEN = '#2EC27E', YELLOW = '#FFC93C', PINK = '#FF6FB5', PURPLE = '#8E5CF5', ORANGE = '#FF9142', TEAL = '#1FB5A8';
const BROWN = '#5B3A29', BLACK = '#2B2B2B', BLONDE = '#E8C15A', GINGER = '#C8642A';

const LESSON_CONTENT = {
  comparatives: [
    { q: 'Look at the giraffe and the dog. Write a sentence with tall.', a: 'The giraffe is taller than the dog.', alt: 'A tall giraffe next to a small dog',
      scene: { bg: 'park', items: [I('sun', 345, 70, 0.9), I('giraffe', 120, 262, 1.05), I('dog', 290, 262, 1.6)] } },
    { q: 'Which is faster, the car or the bike? Write a sentence.', a: 'The car is faster than the bike.', alt: 'A red car going 100 km/h and a green bike going 15 km/h',
      scene: { bg: 'park', items: [I('cloud', 300, 60, 0.7), I('car', 110, 258, 1.5), I('bike', 300, 258, 1.5), L('100 km/h', 110, 150, 20), L('15 km/h', 300, 150, 20)] } },
    { q: 'Look at the two bags. Write a sentence with heavy.', a: 'The red bag is heavier than the blue bag.', alt: 'A big red bag that weighs 9 kg and a small blue bag that weighs 2 kg',
      scene: { bg: 'room', items: [I('bag', 120, 252, 2.6, { color: RED, text: '9 kg' }), I('bag', 290, 252, 1.6, { color: BLUE, text: '2 kg' })] } },
    { q: 'Compare Monday and Tuesday. Use hot.', a: 'Monday is hotter than Tuesday.', alt: 'Monday is sunny and 30 degrees; Tuesday is snowy and 5 degrees',
      scene: { bg: 'split', bgOpts: { left: '#FFE9A8', right: '#DCE8F6' }, items: [I('sun', 72, 112, 1), I('thermometer', 160, 250, 1.6, { level: 0.85, text: '30°C' }), I('snowcloud', 268, 82, 0.9), I('thermometer', 360, 250, 1.6, { level: 0.15, text: '5°C' }), L('Monday', 80, 290, 18), L('Tuesday', 280, 290, 18)] } },
    { q: 'Fill the gap: The mouse is ___ than the elephant. (small)', a: 'The mouse is smaller than the elephant.', alt: 'A big grey elephant and a tiny mouse',
      scene: { bg: 'park', items: [I('elephant', 150, 258, 1.45), I('mouse', 330, 258, 2.2), I('flower', 380, 258, 0.9)] } },
    { q: 'Look at the prices. Write a sentence with expensive.', a: 'The watch is more expensive than the cap.', alt: 'A watch for £80 and a cap for £10',
      scene: { bg: 'plain', bgOpts: { color: '#EEF4FF' }, items: [I('watch', 110, 200, 2.4), I('pricetag', 110, 275, 1.6, { text: '£80' }), I('cap', 280, 180, 2.2), I('pricetag', 290, 275, 1.6, { text: '£10' })] } }
  ],
  health: [
    { q: 'Ben has got a headache. What should he do?', a: 'He should take some medicine (and rest).', alt: 'Ben holds his head because it hurts; there is some medicine',
      scene: { bg: 'bedroom', items: [P(140, 262, 1.6, { shirt: GREEN, face: 'sick', arms: 'head' }), I('zigzag', 92, 118, 1.6), I('zigzag', 196, 112, 1.6), I('medicine', 300, 250, 2.2), L('Ben', 140, 296, 16)] } },
    { q: 'Lucy has got a toothache. Write advice with shouldn’t.', a: 'She shouldn’t eat sweets.', alt: 'Lucy holds her cheek with a toothache; sweets with a no sign',
      scene: { bg: 'kitchen', items: [P(130, 262, 1.6, { shirt: PINK, dress: true, hair: BROWN, hairStyle: 'long', face: 'sad', arms: 'cheek' }), I('tooth', 200, 110, 1.2), I('candy', 300, 225, 2), I('nosign', 300, 256, 1.6), L('Lucy', 130, 296, 16)] } },
    { q: 'Sam has got a cold. Should he go swimming?', a: 'No, he shouldn’t. He should stay at home.', alt: 'Sam has a red nose, a scarf and a tissue; a swimming pool with a question mark',
      scene: { bg: 'room', bgOpts: { wall: '#E6F2FF' }, items: [P(120, 262, 1.6, { shirt: BLUE, face: 'sick', redNose: true, scarf: RED, arms: 'hold', holding: ['tissues', 0.5] }), I('pool', 295, 250, 1.3), I('question', 295, 150, 1.5), L('Sam', 120, 296, 16)] } },
    { q: 'Mia has got a sore throat. What should she drink?', a: 'She should drink some hot tea.', alt: 'Mia holds her throat; a cup of hot tea',
      scene: { bg: 'kitchen', items: [P(130, 262, 1.6, { shirt: PURPLE, hair: BLACK, hairStyle: 'pony', face: 'sick', arms: 'throat' }), I('table', 300, 252, 0.8), I('tea', 300, 217, 1.8), L('Mia', 130, 296, 16)] } },
    { q: 'Tom has got a fever. Should he go to school?', a: 'No, he shouldn’t. He should stay in bed.', alt: 'Tom feels ill; the thermometer says 39 degrees; a bed',
      scene: { bg: 'bedroom', items: [P(95, 262, 1.5, { shirt: ORANGE, face: 'sick', hair: GINGER }), I('sweat', 140, 128, 1.2), I('thermometer', 190, 250, 1.4, { level: 0.9, text: '39°C' }), I('bed', 315, 252, 1.05, { color: '#7FB2E5' }), L('Tom', 95, 296, 16)] } },
    { q: 'Leo has got a stomach ache. Write advice with shouldn’t.', a: 'He shouldn’t eat any more cake.', alt: 'Leo holds his tummy; a big cake on the table',
      scene: { bg: 'party', items: [P(120, 262, 1.6, { shirt: TEAL, face: 'sick', arms: 'tummy', hairStyle: 'spiky' }), I('table', 300, 252, 0.8), I('cake', 300, 217, 2, { candles: 0 }), L('Leo', 120, 296, 16)] } }
  ],
  'comparatives-superlatives': [
    { q: 'Which animal is the biggest? Write a sentence.', a: 'The elephant is the biggest.', alt: 'A mouse, a dog and an elephant',
      scene: { bg: 'park', items: [I('mouse', 50, 258, 2), I('dog', 140, 258, 1.4), I('elephant', 290, 258, 1.25)] } },
    { q: 'Who is the tallest? Write a sentence.', a: 'Cara is the tallest.', alt: 'Amy is 1.20 metres, Ben is 1.45 metres and Cara is 1.70 metres tall',
      scene: { bg: 'classroom', items: [P(80, 262, 1.15, { shirt: RED, dress: true, hairStyle: 'bunches', hair: BLONDE }), P(200, 262, 1.45, { shirt: GREEN, hair: BROWN }), P(320, 262, 1.75, { shirt: PURPLE, hairStyle: 'long', hair: BLACK }),
        L('Amy 1.20 m', 80, 296, 14), L('Ben 1.45 m', 200, 296, 14), L('Cara 1.70 m', 320, 296, 14)] } },
    { q: 'Which is the most expensive? Write a sentence.', a: 'The bike is the most expensive.', alt: 'A cap for £5, shoes for £30 and a bike for £200',
      scene: { bg: 'thirds', items: [I('cap', 60, 190, 1.5), I('pricetag', 66, 262, 1.3, { text: '£5' }), I('shoes', 200, 200, 1.6), I('pricetag', 200, 262, 1.3, { text: '£30' }), I('bike', 333, 210, 1.5), I('pricetag', 333, 262, 1.3, { text: '£200' })] } },
    { q: 'Which mountain is the highest?', a: 'Snow Top is the highest (mountain).', alt: 'Three mountains: Blue Hill 900 m, Snow Top 4,500 m and Red Peak 2,000 m',
      scene: { bg: 'sky', items: [I('cloud', 330, 50, 0.6), I('mountain', 70, 262, 1, { h: 80, w: 70, color: '#7FA7D9' }), I('mountain', 200, 262, 1, { h: 210, w: 95 }), I('mountain', 330, 262, 1, { h: 130, w: 75, color: '#C98B6B' }),
        C('900 m', 70, 250, 15), C('4,500 m', 200, 250, 17), C('2,000 m', 330, 250, 15), L('Blue Hill', 66, 294, 15), L('Snow Top', 200, 294, 15), L('Red Peak', 334, 294, 15)] } },
    { q: 'Fill the gap: The red car is ___ than the blue car. (fast)', a: 'The red car is faster than the blue car.', alt: 'A red car going 200 km/h and a blue car going 120 km/h',
      scene: { bg: 'park', items: [I('car', 110, 258, 1.5, { color: RED }), I('car', 300, 258, 1.5, { color: BLUE }), L('200 km/h', 110, 150, 20), L('120 km/h', 300, 150, 20)] } },
    { q: 'Which day was the hottest? Write a sentence.', a: 'Tuesday was the hottest day.', alt: 'Monday 20 degrees, Tuesday 32 degrees, Wednesday 25 degrees',
      scene: { bg: 'thirds', bgOpts: { colors: ['#FFF4C2', '#FFD9B8', '#FFEBC7'] }, items: [I('thermometer', 66, 250, 1.6, { level: 0.5, text: '20°C' }), I('thermometer', 200, 250, 1.6, { level: 0.92, text: '32°C' }), I('thermometer', 333, 250, 1.6, { level: 0.68, text: '25°C' }),
        L('Monday', 66, 290, 15), L('Tuesday', 200, 290, 15), L('Wednesday', 333, 290, 15)] } }
  ],
  'will-wont': [
    { q: 'Look at the weather for tomorrow. Will it be sunny?', a: 'No, it won’t. It will rain.', alt: 'A TV weather report for tomorrow shows a rain cloud',
      scene: { bg: 'room', items: [I('tv', 200, 250, 2.6, { screen: '#CFE3F7' }), I('rain', 200, 120, 1.2), L('TOMORROW', 200, 36, 18, { color: '#FFF3B0' })] } },
    { q: 'What will Sam do on Saturday?', a: 'He will play football.', alt: 'A calendar shows Saturday; Sam is thinking about football',
      scene: { bg: 'park', items: [I('calendar', 95, 200, 1.7, { month: 'SATURDAY', day: '★', color: BLUE }), P(270, 262, 1.5, { shirt: RED, face: 'happy' }), ['thought', 315, 112, 1, { item: ['football', 1.6], tail: 'left' }], L('Sam', 270, 296, 16)] } },
    { q: 'Fill the gap: “I ___ carry your bags!”', a: 'I will (I’ll) carry your bags!', alt: 'A woman carries two heavy bags; a boy offers to help',
      scene: { bg: 'park', items: [P(110, 262, 1.4, { adult: true, shirt: PURPLE, dress: true, hairStyle: 'long', hair: BROWN, face: 'tired', arms: 'carry', holding: ['shoppingbag', 0.9], holdingLeft: ['shoppingbag', 0.9, { color: '#7FD08A' }] }), I('sweat', 160, 92, 1.1),
        P(290, 262, 1.5, { shirt: GREEN, face: 'happy', arms: 'wave' }), ['bubble', 270, 92, 1, { text: 'I ___ carry\nyour bags!', size: 17, tail: 'right' }]] } },
    { q: 'Write a prediction: robots / clean / our houses', a: 'Robots will clean our houses.', alt: 'A robot sweeps the floor; the sign says 2050',
      scene: { bg: 'room', bgOpts: { wall: '#E8F6F2' }, items: [I('robot', 190, 252, 2.4, { arm: 30 }), I('broom', 268, 248, 1.3), I('sparkle', 320, 240, 1.4), L('The future: 2050', 200, 46, 18, { color: '#FFF3B0' })] } },
    { q: 'Emma doesn’t like cheese. Will she eat the cheese pizza?', a: 'No, she won’t.', alt: 'Emma pulls a face at a cheese pizza',
      scene: { bg: 'cafe', items: [P(120, 262, 1.6, { shirt: YELLOW, hairStyle: 'long', hair: GINGER, face: 'yuck' }), I('table', 300, 252, 0.8), I('pizza', 300, 217, 2), ['thought', 220, 84, 0.9, { item: ['cheese', 1.1], tail: 'left' }], NO(222, 60, 1.1), L('Emma', 120, 296, 16)] } },
    { q: 'Where will the Smiths go next summer?', a: 'They will go to Spain.', alt: 'The Smith family with a suitcase; a plane and a Spanish flag; next summer',
      scene: { bg: 'sky', items: [I('plane', 290, 90, 1.2), I('flag', 300, 250, 1.4, { colors: ['#C60B1E', '#FFC400', '#C60B1E'], horizontal: true }), L('SPAIN', 340, 290, 16), P(80, 262, 1.5, { adult: true, shirt: BLUE, hair: BROWN }), P(150, 262, 1.2, { shirt: PINK, dress: true, hairStyle: 'pony', hair: BROWN }), I('suitcase', 210, 262, 1.3),
        L('Next summer', 110, 40, 18, { color: '#FFF3B0' })] } }
  ],
  'present-perfect': [
    { q: 'Has Mia been to Japan?', a: 'No, she hasn’t.', alt: 'Mia’s travel flags: France with a tick, Italy with a tick, Japan with a cross',
      scene: { bg: 'plain', bgOpts: { color: '#EEF4FF' }, items: [P(65, 262, 1.5, { shirt: TEAL, hairStyle: 'long', hair: BLACK, arms: 'hold', holding: ['passport', 0.6] }), L('Mia', 65, 296, 16),
        I('flag', 145, 200, 1, { colors: ['#1F4E9E', '#fff', '#E8352E'] }), I('flag', 235, 200, 1, { colors: ['#1E9E57', '#fff', '#E8352E'] }), I('flag', 320, 200, 1, { colors: ['#fff'], circle: '#D9263B' }),
        L('France', 172, 230, 13), L('Italy', 262, 230, 13), L('Japan', 347, 230, 13), YES(172, 280), YES(262, 280), NO(347, 280)] } },
    { q: 'Has Tom ever eaten sushi? Write a sentence with never.', a: 'He has never eaten sushi.', alt: 'Tom looks at a plate of sushi and says Never!',
      scene: { bg: 'cafe', items: [P(120, 262, 1.6, { shirt: BLUE, face: 'surprised', hairStyle: 'curly', hair: BLACK }), ['bubble', 160, 92, 1, { text: 'Never!', size: 20 }], I('table', 300, 252, 0.8), I('sushi', 300, 210, 1.7), L('Tom', 120, 296, 16)] } },
    { q: 'Put the words in order: just / we / finished / have / our homework', a: 'We have just finished our homework.', alt: 'Two happy children at a desk with finished homework and a big tick',
      scene: { bg: 'classroom', items: [P(130, 262, 1.4, { shirt: RED, arms: 'up', face: 'excited' }), P(270, 262, 1.4, { shirt: GREEN, hairStyle: 'bunches', hair: BROWN, dress: true, arms: 'up', face: 'excited' }), I('desk', 200, 268, 1.2), I('notebook', 200, 206, 1), YES(200, 120, 1.6)] } },
    { q: 'What has Dad lost?', a: 'He has lost his keys.', alt: 'Dad looks worried; he is thinking about his keys',
      scene: { bg: 'room', items: [I('door', 340, 250, 1.4), P(140, 262, 1.4, { adult: true, shirt: BLUE, hairStyle: 'bald', hair: BROWN, beard: true, face: 'think', arms: 'head' }), ['thought', 260, 110, 1, { item: ['keys', 1.4], tail: 'left' }], I('question', 320, 70, 1.1), L('Dad', 140, 296, 16)] } },
    { q: 'Has Ben ever seen a dolphin?', a: 'No, he hasn’t. (He has never seen a dolphin.)', alt: 'A dolphin jumps in the sea; Ana has a tick and Ben has a cross',
      scene: { bg: 'beach', items: [I('dolphin', 200, 175, 1.3), I('wave', 200, 182, 1), P(65, 268, 1.25, { shirt: PINK, hairStyle: 'pony', hair: BROWN, face: 'excited', arms: 'up' }), P(335, 268, 1.25, { shirt: BLUE, face: 'sad' }), YES(110, 160), NO(375, 160), L('Ana', 65, 296, 15), L('Ben', 335, 296, 15)] } },
    { q: 'Have they watched the film yet?', a: 'Yes, they have. They have already watched it.', alt: 'Two friends with popcorn; the TV says The End',
      scene: { bg: 'room', bgOpts: { wall: '#F3E8FF' }, items: [I('tv', 200, 170, 1.6, { screen: '#2B2B3A' }), C('THE END', 200, 118, 22, { color: '#FFD84D' }), P(72, 268, 1.2, { shirt: ORANGE, arms: 'hold', holding: ['popcorn', 0.7] }), P(328, 268, 1.2, { shirt: TEAL, hairStyle: 'long', hair: BLONDE, arms: 'hold', holding: ['popcorn', 0.7] })] } }
  ],
  'amusement-park': [
    { q: 'How was the roller coaster? Use exciting or excited.', a: 'It was exciting.', alt: 'A big roller coaster and a child with arms in the air',
      scene: { bg: 'fair', items: [I('coaster', 180, 250, 1.1), P(345, 262, 1.25, { shirt: YELLOW, face: 'excited', arms: 'up' })] } },
    { q: 'How did Mia feel on the ghost train?', a: 'She was scared (frightened).', alt: 'Mia looks scared next to the ghost train',
      scene: { bg: 'fair', items: [I('ghosttrain', 140, 252, 1.4), P(310, 262, 1.55, { shirt: PINK, hairStyle: 'long', hair: BLACK, face: 'scared', arms: 'head' }), L('Mia', 310, 296, 16)] } },
    { q: 'What did Leo eat yesterday?', a: 'He ate an ice cream.', alt: 'Leo eating an ice cream; the sign says yesterday',
      scene: { bg: 'fair', items: [P(170, 262, 1.7, { shirt: GREEN, face: 'yum', arms: 'mouth', holding: ['icecream', 0.9] }), L('Yesterday', 320, 120, 20, { color: '#FFF3B0' }), L('Leo', 170, 296, 16)] } },
    { q: 'How was the queue? Use boring or bored.', a: 'It was boring.', alt: 'A long queue of bored children and a clock',
      scene: { bg: 'fair', items: [I('clock', 345, 110, 1.2, { hour: 4, min: 30 }), ...[50, 110, 170, 230, 290].map((x, i) => P(x, 262, 1.15, { shirt: [RED, BLUE, YELLOW, PURPLE, GREEN][i], face: 'bored', hairStyle: ['short', 'long', 'curly', 'pony', 'spiky'][i], hair: [BROWN, BLONDE, BLACK, GINGER, BROWN][i] })), C('QUEUE', 170, 140, 18)] } },
    { q: 'Write the past: We ___ the carousel. (ride)', a: 'We rode the carousel.', alt: 'A colourful carousel with horses',
      scene: { bg: 'fair', items: [I('carousel', 200, 260, 1.45), C('last Saturday', 200, 290, 18)] } },
    { q: 'How did they feel at the end of the day?', a: 'They were tired but happy.', alt: 'Night time; two children yawning and smiling',
      scene: { bg: 'night', items: [I('moon', 330, 110, 1.1), P(140, 268, 1.4, { shirt: RED, face: 'tiredhappy' }), P(260, 268, 1.4, { shirt: BLUE, hairStyle: 'long', hair: BROWN, face: 'tiredhappy' }), I('zzz', 185, 118, 1.1), I('hearts', 80, 130, 1.1)] } }
  ],
  'party-fun': [
    { q: 'Who will blow up the balloons?', a: 'Anna will.', alt: 'Anna holds lots of balloons',
      scene: { bg: 'party', items: [P(190, 262, 1.5, { shirt: PINK, dress: true, hairStyle: 'bunches', hair: BROWN, face: 'excited', arms: 'wave', holding: ['balloons', 0.9] }), L('Anna', 200, 296, 16)] } },
    { q: 'What will Tom bring to the party?', a: 'He will bring the cake.', alt: 'Tom carries a birthday cake',
      scene: { bg: 'party', items: [P(200, 262, 1.6, { shirt: BLUE, face: 'happy', arms: 'hold', holding: ['cake', 0.7] }), L('Tom', 200, 296, 16)] } },
    { q: 'Will Leo play the music?', a: 'Yes, he will.', alt: 'Leo stands next to a music speaker with a tick',
      scene: { bg: 'party', items: [P(140, 262, 1.6, { shirt: GREEN, hairStyle: 'spiky', face: 'excited', arms: 'point' }), I('speaker', 300, 250, 2), YES(300, 75, 1.4), L('Leo', 140, 296, 16)] } },
    { q: 'Will Sara serve the pizza?', a: 'No, she won’t.', alt: 'Sara and a pizza with a cross',
      scene: { bg: 'party', items: [P(130, 262, 1.6, { shirt: YELLOW, hairStyle: 'long', hair: BLACK, face: 'sad' }), I('table', 300, 252, 0.8), I('pizza', 300, 217, 2), NO(300, 112, 1.4), L('Sara', 130, 296, 16)] } },
    { q: 'Who will make the poster?', a: 'Ben and Kim will.', alt: 'Ben and Kim with a party poster',
      scene: { bg: 'party', items: [I('poster', 200, 190, 1.7), P(75, 262, 1.4, { shirt: RED, arms: 'point' }), P(325, 262, 1.4, { shirt: PURPLE, hairStyle: 'pony', hair: GINGER, arms: 'wave', flip: true }), L('Ben', 75, 296, 15), L('Kim', 325, 296, 15)] } },
    { q: 'What will Mia wear to the party?', a: 'She will wear a pink dress and a crown.', alt: 'Mia in a pink dress and a crown',
      scene: { bg: 'party', items: [P(200, 262, 1.6, { shirt: PINK, dress: true, hairStyle: 'long', hair: BLONDE, hat: 'crown', face: 'excited', arms: 'up' }), I('sparkle', 300, 140, 1.3), L('Mia', 200, 296, 16)] } }
  ],
  'at-school': [
    { q: 'What has Mia got?', a: 'She has got a pencil case and three pencils.', alt: 'Mia with a purple pencil case and three pencils',
      scene: { bg: 'classroom', items: [P(100, 262, 1.6, { shirt: TEAL, hairStyle: 'long', hair: BLACK }), I('desk', 280, 268, 1.1), I('pencilcase', 280, 224, 1.3), I('pencil', 250, 200, 1, { color: RED, rot: -20 }), I('pencil', 280, 196, 1, { color: BLUE, rot: 0 }), I('pencil', 310, 200, 1, { color: GREEN, rot: 20 }), L('Mia', 100, 296, 16)] } },
    { q: 'What does Ben want?', a: 'He wants a blue notebook.', alt: 'Ben is thinking about a blue notebook',
      scene: { bg: 'classroom', items: [P(130, 262, 1.6, { shirt: ORANGE, face: 'think' }), ['thought', 280, 150, 1.1, { item: ['notebook', 1, { color: BLUE }], tail: 'left' }], L('Ben', 130, 296, 16)] } },
    { q: 'Has Kim got a glue stick?', a: 'Yes, she has.', alt: 'Kim holds a glue stick; a tick',
      scene: { bg: 'classroom', items: [P(160, 262, 1.6, { shirt: PURPLE, hairStyle: 'pony', hair: BROWN, arms: 'wave', holding: ['gluestick', 0.8] }), YES(310, 200, 2), L('Kim', 160, 296, 16)] } },
    { q: 'Has Tom got a ruler?', a: 'No, he hasn’t.', alt: 'Tom and a ruler with a cross',
      scene: { bg: 'classroom', items: [P(130, 262, 1.6, { shirt: RED, face: 'sad' }), I('ruler', 290, 230, 1.6), NO(290, 160, 1.6), L('Tom', 130, 296, 16)] } },
    { q: 'What does Sara want for lunch?', a: 'She wants pizza.', alt: 'Sara is hungry and thinking about pizza',
      scene: { bg: 'cafe', items: [P(130, 262, 1.6, { shirt: GREEN, hairStyle: 'curly', hair: BLACK, face: 'yum', arms: 'tummy' }), ['thought', 285, 150, 1.1, { item: ['pizza', 1], tail: 'left' }], L('Sara', 130, 296, 16)] } },
    { q: 'What have Ana and Leo got?', a: 'They have got new school bags.', alt: 'Ana and Leo with new school bags',
      scene: { bg: 'classroom', items: [P(110, 262, 1.5, { shirt: PINK, hairStyle: 'bunches', hair: GINGER }), I('schoolbag', 170, 262, 1.1, { color: YELLOW }), P(260, 262, 1.5, { shirt: BLUE, hairStyle: 'spiky', hair: BLACK }), I('schoolbag', 320, 262, 1.1, { color: GREEN }), C('NEW!', 200, 90, 26, { color: RED }), L('Ana', 110, 296, 15), L('Leo', 260, 296, 15)] } }
  ],
  'months-weather': [
    { q: 'When is Lily’s birthday?', a: 'It’s in July. (It’s on the twelfth of July.)', alt: 'A calendar for July with the 12th circled; a birthday cake',
      scene: { bg: 'party', items: [I('calendar', 120, 230, 2, { month: 'JULY', day: '12', circle: true }), I('cake', 290, 235, 2), L('Lily’s birthday', 290, 120, 17, { color: '#FFF3B0' })] } },
    { q: 'What’s the weather like?', a: 'It’s snowy and cold.', alt: 'A snowy day; a child in a hat next to a snowman',
      scene: { bg: 'snow', items: [I('snowcloud', 200, 66, 1), I('snowman', 280, 262, 1.6), P(120, 262, 1.5, { shirt: RED, hat: 'beanie', hatColor: BLUE, scarf: YELLOW, redNose: true, face: 'happy' })] } },
    { q: 'When is the school trip?', a: 'It’s on the fifth of May.', alt: 'A calendar for May with the 5th circled; the sign says school trip',
      scene: { bg: 'park', items: [I('calendar', 130, 230, 2, { month: 'MAY', day: '5', circle: true, color: GREEN }), I('train', 300, 250, 1.4, { color: YELLOW }), L('School trip', 300, 150, 18, { color: '#FFF3B0' })] } },
    { q: 'Which season is it? What’s the weather like?', a: 'It’s summer. It’s hot and sunny.', alt: 'A sunny beach with a child in sunglasses and an ice cream',
      scene: { bg: 'beach', items: [I('sun', 330, 80, 1.3), P(140, 268, 1.5, { shirt: YELLOW, glasses: true, face: 'happy', arms: 'wave', holding: ['icecream', 0.7] }), I('umbrella', 260, 262, 1.6, { color: ORANGE })] } },
    { q: 'What’s the weather like today?', a: 'It’s windy and rainy.', alt: 'Rain and wind; a child holds an umbrella',
      scene: { bg: 'rainy', items: [I('rain', 300, 80, 1.1), I('wind', 290, 190, 1.3), P(130, 262, 1.6, { shirt: GREEN, face: 'surprised', arms: 'wave', holding: ['umbrella', 0.9, { color: BLUE }] }), I('puddle', 230, 268, 1)] } },
    { q: 'Which season is it?', a: 'It’s autumn. The leaves fall from the trees.', alt: 'A tree with orange leaves falling',
      scene: { bg: 'autumn', items: [I('tree', 140, 255, 1.4, { season: 'autumn' }), I('leaf', 250, 130, 1.2, { color: '#E8802A' }), I('leaf', 300, 190, 1, { color: '#C0392B' }), I('leaf', 230, 240, 1.1, { color: '#FFC93C' }), I('leaf', 340, 110, 0.9, { color: '#C0392B' }), P(320, 262, 1.3, { shirt: ORANGE, scarf: RED, hairStyle: 'pony', hair: BROWN })] } }
  ],
  'food-drink': [
    { q: 'Is there any bread on the table?', a: 'Yes, there is. (There is some bread.)', alt: 'A table with some bread and three apples',
      scene: { bg: 'kitchen', items: [I('table', 200, 262, 1.9), I('bread', 140, 180, 1.8), I('apple', 245, 180, 1.2), I('apple', 285, 180, 1.2), I('apple', 265, 150, 1.2)] } },
    { q: 'Are there any eggs in the fridge?', a: 'No, there aren’t (any eggs).', alt: 'An open fridge with milk and cheese but no eggs',
      scene: { bg: 'kitchen', items: [I('fridge', 140, 260, 1.7, { open: true }), I('milk', 112, 158, 0.9), I('cheese', 162, 158, 0.9), I('juice', 140, 202, 0.6), I('egg', 282, 170, 1.5), I('egg', 318, 170, 1.5), I('nosign', 300, 186, 1.5), C('eggs?', 300, 240, 22)] } },
    { q: 'Fill the gap: There’s ___ orange on the plate. (a / an)', a: 'There’s an orange on the plate.', alt: 'One orange on a plate',
      scene: { bg: 'kitchen', items: [I('table', 200, 262, 1.6), I('plate', 200, 196, 2.2), I('orange', 200, 192, 2.6)] } },
    { q: 'Fill the gap: “I’d like ___ orange juice, please.”', a: 'I’d like some orange juice, please.', alt: 'A girl in a café asks for orange juice',
      scene: { bg: 'cafe', items: [P(120, 262, 1.6, { shirt: PURPLE, hairStyle: 'long', hair: GINGER, face: 'happy' }), ['bubble', 250, 95, 1, { text: 'I’d like ___\norange juice, please.', size: 16 }], I('table', 300, 262, 0.8), I('juice', 300, 227, 1.6)] } },
    { q: 'Fill the gap: “Can I ___ a chicken sandwich, please?”', a: 'Can I have a chicken sandwich, please?', alt: 'A boy orders a sandwich from a waiter',
      scene: { bg: 'cafe', items: [P(100, 262, 1.5, { shirt: BLUE, face: 'happy' }), P(310, 262, 1.4, { adult: true, shirt: BLACK, apron: true, hat: 'chef', face: 'happy', arms: 'hold', holding: ['sandwich', 0.8] }), ['bubble', 170, 90, 1, { text: 'Can I ___ a chicken\nsandwich, please?', size: 15 }]] } },
    { q: 'Write a sentence with some and any: cookies / cakes', a: 'There are some cookies, but there aren’t any cakes.', alt: 'A plate of cookies; a cake with a cross',
      scene: { bg: 'kitchen', items: [I('table', 200, 262, 1.9), I('plate', 130, 182, 1.8), I('cookie', 105, 178, 1.2), I('cookie', 140, 180, 1.2), I('cookie', 122, 160, 1.2), I('cookie', 158, 166, 1.2), I('cake', 305, 160, 1.5, { candles: 0 }), I('nosign', 305, 170, 1.5)] } }
  ],
  'at-the-buffet': [
    { q: 'What did Max have for breakfast?', a: 'He had cereal.', alt: 'Max eating a bowl of cereal; the sign says breakfast',
      scene: { bg: 'kitchen', items: [P(120, 262, 1.6, { shirt: ORANGE, face: 'yum', arms: 'mouth' }), I('table', 290, 262, 0.9), I('cereal', 290, 222, 1.7), I('sun', 352, 72, 0.7), L('Breakfast', 260, 110, 18, { color: '#FFF3B0' }), L('Max', 120, 296, 16)] } },
    { q: 'How did the lemonade taste?', a: 'It tasted sour.', alt: 'A girl drinks lemonade and makes a sour face',
      scene: { bg: 'cafe', items: [P(140, 262, 1.6, { shirt: YELLOW, hairStyle: 'bunches', hair: BROWN, face: 'yuck', arms: 'mouth', holding: ['lemonade', 0.8] }), I('table', 300, 262, 0.8), I('lemon', 285, 227, 1.6), I('lemon', 325, 227, 1.3)] } },
    { q: 'How did the chicken wings taste?', a: 'They tasted spicy.', alt: 'A boy eats chicken wings with chillies; he is very hot',
      scene: { bg: 'cafe', items: [P(120, 262, 1.6, { shirt: RED, face: 'surprised', hairStyle: 'spiky' }), I('steam', 85, 112, 1.2), I('steam', 160, 108, 1.2), I('table', 300, 262, 0.8), I('plate', 300, 229, 1.4), I('wings', 300, 222, 1.4), I('chili', 340, 150, 1.4)] } },
    { q: 'How did the fruit salad taste?', a: 'It tasted sweet.', alt: 'A happy girl eating a bowl of fruit salad',
      scene: { bg: 'kitchen', items: [P(130, 262, 1.6, { shirt: PINK, hairStyle: 'long', hair: BLONDE, face: 'yum' }), I('hearts', 190, 110, 1.2), I('table', 300, 262, 0.8), I('fruitsalad', 300, 227, 1.8)] } },
    { q: 'What did they have for lunch?', a: 'They had tuna sandwiches and lemonade.', alt: 'Two friends with sandwiches and lemonade; the sign says lunch',
      scene: { bg: 'cafe', items: [P(80, 262, 1.35, { shirt: BLUE }), P(320, 262, 1.35, { shirt: GREEN, hairStyle: 'pony', hair: BLACK }), I('table', 200, 262, 1), I('sandwich', 160, 218, 1.2), I('sandwich', 205, 218, 1.2), I('lemonade', 250, 218, 1), L('Lunch', 200, 100, 20, { color: '#FFF3B0' })] } },
    { q: 'How did the fries taste? Use salty or greasy.', a: 'They tasted salty and greasy.', alt: 'A carton of fries dripping with oil and covered with salt',
      scene: { bg: 'cafe', items: [I('fries', 200, 250, 3.4), I('sweat', 172, 126, 1.4, { color: '#F2C14E' }), I('sweat', 236, 150, 1.2, { color: '#F2C14E' }), I('sparkle', 320, 120, 1.3, { color: '#fff' }), I('sparkle', 90, 160, 1, { color: '#fff' })] } }
  ],
  'at-the-market': [
    { q: 'What has Anna got?', a: 'She’s got some grapes and some lemons.', alt: 'Anna holds a basket with grapes and lemons',
      scene: { bg: 'market', items: [I('stall', 200, 250, 1.4, { color: GREEN }), P(200, 270, 1.6, { shirt: PINK, hairStyle: 'pony', hair: BROWN, arms: 'hold', holding: ['basket', 0.9, { items: ['grapes', 'lemon'] }] }), L('Anna', 200, 296, 16)] } },
    { q: 'Has Tom got any mushrooms?', a: 'No, he hasn’t.', alt: 'Tom’s basket has carrots; mushrooms with a cross',
      scene: { bg: 'market', items: [P(120, 262, 1.6, { shirt: BLUE, arms: 'hold', holding: ['basket', 0.9, { items: ['carrot', 'carrot'] }] }), I('mushroom', 300, 220, 2.2), NO(300, 140, 1.5), L('Tom', 120, 296, 16)] } },
    { q: 'What has the farmer got?', a: 'He’s got some big pumpkins.', alt: 'A farmer with three big pumpkins',
      scene: { bg: 'park', items: [P(100, 262, 1.5, { adult: true, shirt: GREEN, hat: 'farmer', beard: true, hair: GINGER }), I('pumpkin', 230, 262, 1.6), I('pumpkin', 320, 262, 1.9), I('pumpkin', 275, 222, 1.3)] } },
    { q: 'Has Mr Green got any carrots?', a: 'Yes, he has. (He’s got some carrots.)', alt: 'Mr Green’s market stall with carrots and tomatoes',
      scene: { bg: 'market', items: [P(200, 262, 1.3, { adult: true, shirt: '#7FB069', apron: true, hairStyle: 'bald', hair: BROWN, face: 'happy', arms: 'wave' }), I('stall', 200, 262, 1.5, { color: GREEN, text: 'MR GREEN' }), I('carrot', 90, 198, 1.1), I('carrot', 112, 198, 1.1), I('carrot', 134, 198, 1.1), I('tomato', 270, 198, 1.1), I('tomato', 300, 198, 1.1), I('tomato', 285, 176, 1.1)] } },
    { q: 'Write a sentence with some and any: cheese / butter', a: 'They’ve got some cheese, but they haven’t got any butter.', alt: 'Two children with cheese (tick) and butter (cross)',
      scene: { bg: 'market', items: [P(70, 262, 1.4, { shirt: ORANGE }), P(150, 262, 1.4, { shirt: TEAL, hairStyle: 'long', hair: BLACK }), I('cheese', 260, 150, 2.2), YES(345, 150, 1.4), I('butter', 260, 250, 2.4), NO(345, 250, 1.4)] } },
    { q: 'Look at Ben’s list. What hasn’t he got?', a: 'He hasn’t got any eggs.', alt: 'Ben’s shopping list: apples tick, bananas tick, eggs cross',
      scene: { bg: 'market', items: [P(110, 262, 1.6, { shirt: YELLOW, hairStyle: 'curly', hair: BROWN, face: 'think' }), I('list', 285, 260, 1.5, { title: 'Ben’s list', rows: [['apples', true], ['bananas', true], ['eggs', false]] }), L('Ben', 110, 296, 16)] } }
  ],

  'misunderstood-animals': [
    { q: 'Look at his arm. What must have happened?', a: 'A wasp must have stung him.', alt: 'A boy with a sore red arm and a wasp flying away',
      scene: { bg: 'park', items: [P(130, 262, 1.6, { shirt: BLUE, face: 'sad', arms: 'cheek' }), I('zigzag', 168, 168, 1.4), I('wasp', 300, 130, 1.7), L('Sam', 130, 296, 16)] } },
    { q: 'What might the noise in the grass have been?', a: 'It might have been a snake.', alt: 'A surprised girl, long grass and a question mark',
      scene: { bg: 'park', items: [P(100, 262, 1.6, { shirt: PINK, hairStyle: 'long', hair: BLONDE, face: 'surprised', arms: 'out' }), I('flower', 250, 262, 1.4), I('flower', 300, 262, 1.2), I('flower', 350, 262, 1.4), I('question', 300, 140, 1.2), C('Ssss…', 300, 190, 22)] } },
    { q: 'How does a vampire bat get its food?', a: 'It licks blood from a sleeping animal.', alt: 'A bat at night near a sleeping horse',
      scene: { bg: 'night', items: [I('horse', 150, 252, 1.4), I('zzz', 232, 120, 1), I('bat', 310, 120, 1.3), I('moon', 60, 80, 0.8)] } },
    { q: 'What did the guide let him do?', a: 'She let him hold the snake.', alt: 'A guide and a boy holding a snake',
      scene: { bg: 'park', items: [P(110, 262, 1.4, { adult: true, shirt: GREEN, hat: 'farmer', hairStyle: 'pony', hair: BROWN, arms: 'point' }), P(270, 262, 1.6, { shirt: ORANGE, face: 'excited', arms: 'hold', holding: ['snake', 0.7], flip: true })] } },
    { q: 'What did they hear the lion do?', a: 'They heard the lion roar.', alt: 'Two scared children and a lion saying ROAR',
      scene: { bg: 'park', items: [P(70, 262, 1.4, { shirt: TEAL, face: 'scared' }), P(140, 262, 1.4, { shirt: YELLOW, hairStyle: 'bunches', hair: BLACK, face: 'scared', dress: true }), I('lion', 290, 262, 1.7), ['bubble', 300, 80, 1, { text: 'ROAR!', size: 20 }]] } },
    { q: 'What did the leopard seal try to do?', a: 'It tried to give the photographer a penguin.', alt: 'A diver with a camera, a leopard seal and a penguin in the sea',
      scene: { bg: 'sea', items: [P(90, 262, 1.4, { adult: true, shirt: BLACK, glasses: true, face: 'surprised', arms: 'point' }), I('seal', 260, 250, 1.6), I('penguin', 350, 210, 1.1), I('hearts', 260, 150, 1)] } }
  ],

  'hello-abc': [
    { q: 'What’s her name?', a: 'Her name is Amy.', alt: 'A girl waving, with the name Amy',
      scene: { bg: 'park', items: [P(200, 262, 1.9, { shirt: PINK, dress: true, hairStyle: 'long', hair: BLONDE, arms: 'wave' }), L('Amy', 200, 296, 18)] } },
    { q: 'How many balloons?', a: 'Five balloons.', alt: 'Five balloons',
      scene: { bg: 'sky', items: [I('balloon', 60, 240, 1.8, { color: RED }), I('balloon', 130, 210, 1.8, { color: YELLOW }), I('balloon', 200, 240, 1.8, { color: GREEN }), I('balloon', 270, 210, 1.8, { color: BLUE }), I('balloon', 340, 240, 1.8, { color: RED })] } },
    { q: 'What colour is the car?', a: 'It is blue.', alt: 'A blue car',
      scene: { bg: 'park', items: [I('car', 200, 262, 2.6, { color: BLUE })] } },
    { q: 'B is for…?', a: 'B is for bear.', alt: 'The letter B and a bear',
      scene: { bg: 'plain', bgOpts: { color: '#FFF4D6' }, items: [I('tile', 110, 200, 2, { text: 'Bb', size: 34 }), I('bear', 290, 262, 2.4)] } },
    { q: 'What colour is the sun?', a: 'It is yellow.', alt: 'A sunny sky over a park',
      scene: { bg: 'park', items: [I('sun', 200, 200, 1.9), I('tree', 60, 262, 0.9), I('flower', 330, 262, 1.4)] } },
    { q: 'How many apples? What colour are they?', a: 'Three apples. They are red.', alt: 'Three red apples on a table',
      scene: { bg: 'kitchen', items: [I('table', 200, 262, 1.6), I('apple', 130, 182, 1.8), I('apple', 200, 182, 1.8), I('apple', 270, 182, 1.8)] } }
  ],

  'chores-1': [
    { q: 'What does Ben have to do after school?', a: 'He has to go to the dentist.', alt: 'Ben sits with a dentist, who looks at his teeth',
      scene: { bg: 'room', items: [P(290, 262, 1.4, { adult: true, shirt: '#E6F3FF', hairStyle: 'short', hair: BLACK, glasses: true, face: 'happy', arms: 'point' }), P(140, 262, 1.6, { shirt: RED, face: 'scared' }), I('tooth', 215, 110, 1.6), L('Ben', 140, 296, 16), C('Dentist', 290, 70, 16, { color: BLUE })] } },
    { q: 'What does Lily have to do?', a: 'She has to water the plants.', alt: 'Lily waters three flower pots with a watering can',
      scene: { bg: 'park', items: [P(100, 262, 1.6, { shirt: PURPLE, dress: true, hairStyle: 'bunches', hair: GINGER, arms: 'out' }), I('wateringcan', 176, 210, 1.3, { drops: true }), I('plantpot', 255, 262, 1.2), I('plantpot', 310, 262, 1.2, { color: YELLOW }), I('plantpot', 365, 262, 1.2, { color: RED }), L('Lily', 100, 296, 16)] } },
    { q: 'What do Tom and Sam have to do?', a: 'They have to do their homework.', alt: 'Tom and Sam at a desk with notebooks and a book',
      scene: { bg: 'bedroom', items: [I('desk', 200, 262, 1.9), I('notebook', 160, 214, 1, { color: BLUE }), I('book', 240, 214, 0.9, { color: GREEN, text: 'MATHS' }), P(80, 262, 1.5, { shirt: ORANGE, face: 'think' }), P(320, 262, 1.5, { shirt: TEAL, hairStyle: 'curly', hair: BLACK, face: 'think' }), C('HOMEWORK', 200, 86, 20, { color: RED }), L('Tom', 80, 296, 15), L('Sam', 320, 296, 15)] } },
    { q: 'What does Kate have to do?', a: 'She has to feed her dog.', alt: 'Kate puts food in her dog’s red bowl',
      scene: { bg: 'kitchen', items: [P(120, 262, 1.6, { shirt: GREEN, hairStyle: 'long', hair: BLONDE, arms: 'out' }), I('dogbowl', 230, 262, 1.4), I('dog', 320, 262, 1.3), L('Kate', 120, 296, 16)] } },
    { q: 'What does Leo have to do?', a: 'He has to write an email.', alt: 'Leo at a computer, writing an email',
      scene: { bg: 'bedroom', items: [I('desk', 240, 262, 1.6), I('computer', 240, 192, 1.5), I('email', 240, 152, 0.62), P(110, 262, 1.6, { shirt: BLUE, hairStyle: 'spiky', hair: BLACK, arms: 'point' }), L('Leo', 110, 296, 16)] } },
    { q: 'What does Mia have to do on Monday?', a: 'She has to go to her guitar lesson.', alt: 'Mia with her guitar; the calendar says Monday',
      scene: { bg: 'room', items: [I('calendar', 300, 200, 1.6, { month: 'MONDAY', day: '4:00' }), P(110, 262, 1.6, { shirt: PINK, dress: true, hairStyle: 'pony', hair: BROWN, face: 'happy', arms: 'wave' }), I('guitar', 176, 262, 1.25), L('Mia', 110, 296, 16)] } }
  ]
};

export const GALLERY = [];

export function applyLesson(id){
  GALLERY.length = 0;
  GALLERY.push(...(LESSON_CONTENT[id] || LESSON_CONTENT.comparatives));
}
applyLesson('comparatives');

// For the tests: every lesson's stations.
export function allGalleryLessons(){ return LESSON_CONTENT; }
