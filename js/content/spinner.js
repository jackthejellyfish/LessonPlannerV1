/* =========================================================
   LESSON CONTENT — Picture Spinner (Stage 12, added 2026-12-06)
   "Spinner game section, with a printout ... I make these, but having
   a section dedicated to it in each lesson would be great. An
   interactive version on the board and a printable option."

   The paper game: a circle cut into eight slices, six with a picture
   and a word and two with a "?", and a small number (the points) in
   each slice by the middle. Students put a pencil through a paperclip
   in the middle, flick the clip, and make a sentence about the picture
   it lands on, with the lesson's language (the frame box at the top).

   Per lesson:
     frame  the language box: lines with the key words in *stars*
     note   a small note beside it (like "can't = can not"), optional
     task   what to do with the picture (the board says it)
     slices six pictures: { word, say, scene }
              word   under the picture (on the board and the paper)
              say    a model sentence (shown by the board game this
                     stage began as; kept as a teacher's example, not
                     shown since the page became the handout)
              scene  a picture in the Gallery walk's shorthand
                     (js/galleryArt.js, 400 x 300, parts stand at x, y)
   Pictures are simple on purpose: one or two big things on a plain
   colour, so they read in a small slice and on a black-and-white print.
========================================================= */
const I = (kind, x, y, s = 1, o = {}) => [kind, x, y, s, o];
const P = (x, y, s, o = {}) => ['person', x, y, s, o];
const L = (text, x, y, size = 22, o = {}) => ['label', x, y, 1, Object.assign({ text, size }, o)];
const pic = (color, items) => ({ bg: 'plain', bgOpts: { color }, items });

const SKY = '#DDF0FF', MINT = '#E2F7E1', LEMON = '#FFF4C2', PEACH = '#FFE6D5', LILAC = '#EEE6FF', ROSE = '#FFE4EC';
const RED = '#E84A4A', BLUE = '#3D7BFF', GREEN = '#2EC27E', YELLOW = '#FFC93C', PINK = '#FF6FB5', PURPLE = '#8E5CF5', ORANGE = '#FF9142';
const BROWN = '#5B3A29', BLONDE = '#E8C15A';

export const SPINNER = {
  comparatives: {
    frame: ['A giraffe is *taller* than a dog.', 'A mouse is *smaller* than a cat.'],
    note: 'tall → taller · big → bigger',
    task: 'Compare the two things. Use -er than.',
    slices: [
      { word: 'big', say: 'An elephant is bigger than a mouse.', scene: pic(SKY, [I('elephant', 160, 262, 1.5), I('mouse', 320, 262, 1.3)]) },
      { word: 'tall', say: 'A giraffe is taller than a dog.', scene: pic(MINT, [I('giraffe', 140, 270, 1.15), I('dog', 300, 266, 1.2)]) },
      { word: 'fast', say: 'A plane is faster than a bike.', scene: pic(SKY, [I('plane', 150, 130, 1.3), I('bike', 300, 262, 1.3)]) },
      { word: 'hot', say: 'The sun is hotter than a snowman.', scene: pic(LEMON, [I('sun', 120, 110, 1.4), I('snowman', 290, 268, 1.25)]) },
      { word: 'heavy', say: 'A car is heavier than a bike.', scene: pic(PEACH, [I('car', 130, 250, 1.5, { color: RED }), I('bike', 310, 250, 1.1)]) },
      { word: 'small', say: 'A mouse is smaller than a horse.', scene: pic(LILAC, [I('horse', 150, 268, 1.2), I('mouse', 320, 262, 1.1)]) }
    ]
  },

  health: {
    frame: ['You *should* see a doctor.', 'You *shouldn’t* go to school.'],
    note: 'shouldn’t = should not',
    task: 'What’s the matter? Give some advice with should or shouldn’t.',
    slices: [
      { word: 'a headache', say: 'You should take some medicine.', scene: pic(ROSE, [P(200, 272, 1.9, { shirt: GREEN, face: 'sick', arms: 'head' }), I('zigzag', 130, 90, 1.6), I('zigzag', 270, 86, 1.6)]) },
      { word: 'a fever', say: 'You should stay in bed.', scene: pic(PEACH, [P(160, 272, 1.9, { shirt: ORANGE, face: 'sick', hair: '#C8642A' }), I('thermometer', 300, 262, 1.5, { level: 0.9, text: '39°C' })]) },
      { word: 'a cold', say: 'You should drink some hot tea.', scene: pic(SKY, [P(170, 272, 1.9, { shirt: BLUE, face: 'sad', redNose: true, scarf: RED }), I('tissues', 310, 262, 1.6)]) },
      { word: 'a toothache', say: 'You should see a dentist.', scene: pic(LILAC, [P(170, 272, 1.9, { shirt: PINK, dress: true, hairStyle: 'long', hair: BROWN, face: 'sad', arms: 'cheek' }), I('tooth', 300, 150, 1.6)]) },
      { word: 'tired', say: 'You should go to bed early.', scene: pic('#E3E8FF', [I('bed', 200, 262, 1.5, { color: '#7FB2E5' }), I('zzz', 250, 130, 1.6), I('moon', 90, 80, 0.9)]) },
      { word: 'a stomachache', say: 'You shouldn’t eat lots of sweets.', scene: pic(MINT, [P(170, 272, 1.9, { shirt: YELLOW, face: 'sick', arms: 'tummy', hairStyle: 'spiky' }), I('candy', 310, 250, 1.6)]) }
    ]
  },

  'comparatives-superlatives': {
    frame: ['A horse is *bigger than* a dog.', 'An elephant is *the biggest*.'],
    note: 'big → bigger → the biggest',
    task: 'Compare them, then say which one is the -est.',
    slices: [
      { word: 'big', say: 'The elephant is the biggest.', scene: pic(SKY, [I('mouse', 50, 262, 1), I('dog', 135, 262, 0.95), I('elephant', 275, 266, 1.25)]) },
      { word: 'tall', say: 'The giraffe is the tallest.', scene: pic(MINT, [I('giraffe', 110, 272, 1.05), I('horse', 240, 270, 0.85), I('cat', 340, 266, 0.9)]) },
      { word: 'fast', say: 'The plane is the fastest.', scene: pic(SKY, [I('plane', 130, 110, 1), I('car', 120, 262, 0.9, { color: BLUE }), I('bike', 300, 262, 1)]) },
      { word: 'long', say: 'The train is the longest.', scene: pic(PEACH, [I('train', 200, 160, 1, { color: GREEN }), I('car', 110, 268, 0.8, { color: RED }), I('bike', 300, 268, 0.8)]) },
      { word: 'small', say: 'The mouse is the smallest.', scene: pic(LILAC, [I('cat', 80, 264, 1), I('dog', 200, 264, 1.05), I('mouse', 320, 262, 0.9)]) },
      { word: 'cold', say: 'The snowman is the coldest.', scene: pic('#E8F4FF', [I('snowman', 90, 270, 0.9), I('icecream', 210, 250, 1.6), I('tea', 320, 250, 1.6)]) }
    ]
  },

  'will-wont': {
    frame: ['In the future, I *will* fly a plane.', 'I *won’t* live on the moon.'],
    note: 'won’t = will not',
    task: 'Will you or won’t you? Talk about the future.',
    slices: [
      { word: 'go to space', say: 'I will go to space in a rocket.', scene: pic('#1E2A5A', [I('rocket', 150, 260, 1.6), I('planet', 300, 120, 0.9), I('star', 330, 230, 0.9), I('star', 60, 70, 0.7)]) },
      { word: 'drive a car', say: 'I will drive a car.', scene: pic(SKY, [I('car', 200, 250, 2.1, { color: RED })]) },
      { word: 'have a robot', say: 'I will have a robot.', scene: pic(LILAC, [I('robot', 200, 268, 2.2)]) },
      { word: 'live in a big house', say: 'I won’t live in a small house. I will live in a big house!', scene: pic(MINT, [I('house', 200, 262, 1.6), I('tree', 340, 262, 0.9)]) },
      { word: 'be a teacher', say: 'I will be a teacher.', scene: pic(LEMON, [P(200, 272, 1.9, { adult: true, shirt: PURPLE, glasses: true, face: 'happy', arms: 'point', hairStyle: 'long', hair: BROWN }), I('book', 300, 200, 1.1)]) },
      { word: 'have a dog', say: 'I will have a dog.', scene: pic(PEACH, [I('dog', 200, 264, 2)]) }
    ]
  },

  'present-perfect': {
    frame: ['*Have* you ever *ridden* a horse?', 'Yes, I *have*. / No, I *haven’t*.'],
    note: 'ride → rode → ridden',
    task: 'Ask “Have you ever…?” and answer.',
    slices: [
      { word: 'ride a horse', say: 'Have you ever ridden a horse? Yes, I have.', scene: pic(MINT, [I('horse', 200, 268, 1.7)]) },
      { word: 'eat sushi', say: 'Have you ever eaten sushi? No, I haven’t.', scene: pic(ROSE, [I('sushi', 200, 220, 3.2)]) },
      { word: 'fly in a plane', say: 'Have you ever flown in a plane? Yes, I have.', scene: pic(SKY, [I('plane', 200, 170, 1.9), I('cloud', 90, 230, 0.7)]) },
      { word: 'see a dolphin', say: 'Have you ever seen a dolphin? Yes, I have.', scene: { bg: 'sea', items: [I('dolphin', 200, 220, 1.8)] } },
      { word: 'make a snowman', say: 'Have you ever made a snowman? No, I haven’t.', scene: { bg: 'snow', items: [I('snowman', 200, 268, 1.7)] } },
      { word: 'ride a roller coaster', say: 'Have you ever ridden a roller coaster? Yes, I have!', scene: pic(LEMON, [I('coaster', 200, 262, 1.3)]) }
    ]
  },

  'amusement-park': {
    frame: ['I *rode* the roller coaster. It was *exciting*!', 'I *was excited*.'],
    note: 'exciting = the thing · excited = me',
    task: 'What did you do at the park? How was it? How did you feel?',
    slices: [
      { word: 'roller coaster', say: 'I rode the roller coaster. It was exciting! I was excited.', scene: pic(SKY, [I('coaster', 200, 262, 1.3)]) },
      { word: 'ghost train', say: 'I rode the ghost train. It was scary! I was scared.', scene: pic(LILAC, [I('ghosttrain', 200, 262, 1.3)]) },
      { word: 'carousel', say: 'I rode the carousel. It was relaxing.', scene: pic(ROSE, [I('carousel', 200, 266, 1.3)]) },
      { word: 'ice cream', say: 'I ate an ice cream. It was delicious!', scene: pic(LEMON, [I('icecream', 200, 260, 3.2)]) },
      { word: 'popcorn', say: 'I bought some popcorn.', scene: pic(PEACH, [I('popcorn', 200, 258, 3.4)]) },
      { word: 'balloons', say: 'I saw lots of balloons. They were amazing!', scene: pic(MINT, [I('balloons', 200, 240, 2)]) }
    ]
  },

  'party-fun': {
    frame: ['Who *will* bring the cake?', 'Tom *will*. / I *will*!'],
    note: 'I’ll = I will',
    task: 'Plan the party! Ask “Who will…?” and answer.',
    slices: [
      { word: 'bring the cake', say: 'Who will bring the cake? Anna will.', scene: pic(ROSE, [I('cake', 200, 250, 2.6, { candles: 3 })]) },
      { word: 'blow up the balloons', say: 'Who will blow up the balloons? I will!', scene: pic(SKY, [I('balloons', 200, 240, 2)]) },
      { word: 'play music', say: 'Who will play music? Sam will.', scene: pic(LILAC, [I('speaker', 200, 262, 2.4)]) },
      { word: 'make a poster', say: 'Who will make a poster? We will.', scene: pic(LEMON, [I('poster', 200, 250, 2.2)]) },
      { word: 'bring the drinks', say: 'Who will bring the drinks? Leo will.', scene: pic(MINT, [I('juice', 150, 250, 2.6), I('lemonade', 260, 250, 2.6, {})]) },
      { word: 'buy the pizza', say: 'Who will buy the pizza? Mum will.', scene: pic(PEACH, [I('pizza', 200, 250, 3.4)]) }
    ]
  },

  'at-school': {
    frame: ['I’*ve got* a ruler.', 'She *wants* a new pencil case.'],
    note: 'I’ve got = I have got',
    task: 'Say what you’ve got, or what you want.',
    slices: [
      { word: 'a pencil', say: 'I’ve got a yellow pencil.', scene: pic(LEMON, [I('pencil', 200, 230, 3.6, { rot: 50 })]) },
      { word: 'a ruler', say: 'He’s got a ruler.', scene: pic(SKY, [I('ruler', 200, 200, 3)]) },
      { word: 'a schoolbag', say: 'I want a new schoolbag.', scene: pic(MINT, [I('schoolbag', 200, 262, 3)]) },
      { word: 'a notebook', say: 'She’s got a blue notebook.', scene: pic(LILAC, [I('notebook', 200, 258, 3.6)]) },
      { word: 'a glue stick', say: 'Have you got a glue stick?', scene: pic(PEACH, [I('gluestick', 200, 258, 4)]) },
      { word: 'a pencil case', say: 'I want a pencil case.', scene: pic(ROSE, [I('pencilcase', 200, 230, 3.4)]) }
    ]
  },

  'months-weather': {
    frame: ['It’s *sunny* today.', 'My birthday is *in* May. It’s *on* the 5th.'],
    note: 'in + month · on + date',
    task: 'What’s the weather like? Which month or season is it?',
    slices: [
      { word: 'sunny', say: 'It’s sunny and hot. It’s summer!', scene: pic(LEMON, [I('sun', 200, 150, 2.2)]) },
      { word: 'rainy', say: 'It’s rainy. I need an umbrella.', scene: { bg: 'rainy', items: [I('umbrella', 200, 260, 2, { color: BLUE })] } },
      { word: 'snowy', say: 'It’s snowy and cold. It’s winter.', scene: { bg: 'snow', items: [I('snowman', 200, 268, 1.7)] } },
      { word: 'windy', say: 'It’s windy today.', scene: pic(SKY, [I('wind', 200, 160, 2.4), I('leaf', 300, 120, 1.4), I('leaf', 120, 210, 1.2)]) },
      { word: 'cloudy', say: 'It’s cloudy.', scene: pic('#E6ECF3', [I('cloud', 150, 140, 1.4), I('cloud', 280, 190, 1.1)]) },
      { word: 'autumn', say: 'In autumn the leaves fall. It’s in September, October and November.', scene: { bg: 'autumn', items: [I('tree', 200, 262, 1.4, { season: 'autumn' })] } }
    ]
  },

  'food-drink': {
    frame: ['There *is some* milk.', 'Are there *any* apples?'],
    note: 'some = yes · any = questions and no',
    task: 'Is there any…? Are there any…? Answer with some or any.',
    slices: [
      { word: 'milk', say: 'There is some milk.', scene: pic(SKY, [I('milk', 200, 262, 3.6)]) },
      { word: 'bread', say: 'Is there any bread? Yes, there is some bread.', scene: pic(PEACH, [I('bread', 200, 250, 3.4)]) },
      { word: 'cheese', say: 'There isn’t any cheese.', scene: pic(LEMON, [I('cheese', 200, 240, 3.6)]) },
      { word: 'apples', say: 'Are there any apples? Yes, there are some apples.', scene: pic(MINT, [I('apple', 130, 230, 2.4), I('apple', 270, 230, 2.4, { color: GREEN }), I('apple', 200, 160, 2.2)]) },
      { word: 'eggs', say: 'There are some eggs.', scene: pic(LILAC, [I('egg', 130, 240, 2.6), I('egg', 200, 240, 2.6), I('egg', 270, 240, 2.6)]) },
      { word: 'water', say: 'Is there any water?', scene: pic('#E8F6FF', [I('water', 200, 262, 3.6)]) }
    ]
  },

  'at-the-buffet': {
    frame: ['What did you have? I *had* soup.', 'How did it taste? It *tasted* good.'],
    note: 'have → had · taste → tasted',
    task: 'What did you have? How did it taste?',
    slices: [
      { word: 'soup', say: 'I had soup. It tasted salty.', scene: pic(PEACH, [I('soup', 200, 250, 3.6)]) },
      { word: 'chicken wings', say: 'I had chicken wings. They tasted spicy.', scene: pic(ROSE, [I('plate', 200, 250, 3), I('wings', 200, 236, 2.6)]) },
      { word: 'lemon', say: 'I had a lemon. It tasted sour!', scene: pic(LEMON, [I('lemon', 200, 240, 4)]) },
      { word: 'chilli', say: 'I had a chilli. It tasted hot and spicy!', scene: pic(MINT, [I('chili', 200, 230, 4)]) },
      { word: 'ice cream', say: 'I had ice cream. It tasted sweet.', scene: pic(LILAC, [I('icecream', 200, 260, 3.2)]) },
      { word: 'fries', say: 'I had fries. They tasted salty.', scene: pic(SKY, [I('fries', 200, 262, 3.6)]) }
    ]
  },

  'at-the-market': {
    frame: ['*Have* you *got any* bananas?', 'Yes, I *have*. / No, I *haven’t*.'],
    note: 'has he got any…? Yes, he has.',
    task: 'Ask “Have you got any…?” and answer.',
    slices: [
      { word: 'bananas', say: 'Have you got any bananas? Yes, I have.', scene: pic(LEMON, [I('banana', 160, 220, 3), I('banana', 250, 250, 3)]) },
      { word: 'grapes', say: 'Have you got any grapes? No, I haven’t.', scene: pic(LILAC, [I('grapes', 200, 262, 3.4)]) },
      { word: 'carrots', say: 'Has she got any carrots? Yes, she has.', scene: pic(MINT, [I('carrot', 150, 250, 3, {}), I('carrot', 250, 250, 3, {})]) },
      { word: 'tomatoes', say: 'Have you got any tomatoes?', scene: pic(ROSE, [I('tomato', 140, 240, 3), I('tomato', 260, 240, 3)]) },
      { word: 'oranges', say: 'Has he got any oranges? No, he hasn’t.', scene: pic(PEACH, [I('orange', 140, 240, 3), I('orange', 260, 240, 3)]) },
      { word: 'mushrooms', say: 'Have you got any mushrooms? Yes, I have.', scene: pic(SKY, [I('mushroom', 140, 250, 3.4), I('mushroom', 260, 250, 3)]) }
    ]
  },

  'misunderstood-animals': {
    frame: ['It *must have been* a ___!', 'It *might have been* a ___.'],
    note: 'must have = I’m sure · might have = maybe',
    task: 'Spin! Something made a noise in the dark. Guess what it was.',
    slices: [
      { word: 'snake', say: 'It might have been a snake.', scene: pic(MINT, [I('snake', 190, 230, 2.6)]) },
      { word: 'wasp', say: 'It must have been a wasp. Bzzz!', scene: pic(LEMON, [I('wasp', 200, 240, 3)]) },
      { word: 'bat', say: 'It might have been a bat.', scene: pic(LILAC, [I('bat', 200, 250, 2.8)]) },
      { word: 'spider', say: 'It could have been a spider.', scene: pic(PEACH, [I('spider', 200, 250, 3.2)]) },
      { word: 'cockroach', say: 'It must have been a cockroach!', scene: pic(ROSE, [I('cockroach', 190, 240, 3.2)]) },
      { word: 'seal', say: 'It might have been a seal.', scene: pic(SKY, [I('seal', 210, 250, 2.4)]) }
    ]
  },

  'hello-abc': {
    frame: ['*What colour* is it?', 'It is *red*!'],
    note: 'red · yellow · green · blue',
    task: 'Spin! Point to the picture and say the colour.',
    slices: [
      { word: 'apple', say: 'It is red. A red apple!', scene: pic(ROSE, [I('apple', 200, 250, 4.4)]) },
      { word: 'sun', say: 'It is yellow. The sun is yellow!', scene: pic(SKY, [I('sun', 200, 250, 2.4)]) },
      { word: 'car', say: 'It is green. A green car!', scene: pic(MINT, [I('car', 200, 250, 2.6, { color: GREEN })]) },
      { word: 'fish', say: 'It is blue. A blue fish!', scene: pic(LILAC, [I('fish', 205, 230, 5, { color: BLUE })]) },
      { word: 'balloon', say: 'It is red. A red balloon!', scene: pic(LEMON, [I('balloon', 200, 270, 3, { color: RED })]) },
      { word: 'star', say: 'It is yellow. A yellow star!', scene: pic(PEACH, [I('star', 200, 260, 3.6, { color: YELLOW })]) }
    ]
  },

  'chores-1': {
    frame: ['I *have to* feed my dog.', 'She *has to* water the plants.'],
    note: 'I / you / we / they → have to · he / she → has to',
    task: 'Spin! Say what you have to do, or what he or she has to do.',
    slices: [
      { word: 'go to my guitar lesson', say: 'I have to go to my guitar lesson.', scene: pic(LEMON, [I('guitar', 200, 270, 2.6)]) },
      { word: 'go to the dentist', say: 'He has to go to the dentist.', scene: pic(SKY, [I('tooth', 200, 262, 4)]) },
      { word: 'write an email', say: 'She has to write an email.', scene: pic(LILAC, [I('computer', 200, 262, 3), I('email', 200, 182, 1.2)]) },
      { word: 'feed my dog', say: 'I have to feed my dog.', scene: pic(PEACH, [I('dog', 250, 262, 2.2), I('dogbowl', 110, 262, 2)]) },
      { word: 'do my homework', say: 'We have to do our homework.', scene: pic(MINT, [I('notebook', 150, 262, 2.4, { color: BLUE }), I('pencil', 270, 250, 2.6, { rot: 30 })]) },
      { word: 'water the plants', say: 'She has to water the plants.', scene: pic(ROSE, [I('wateringcan', 140, 250, 2.2, { drops: true }), I('plantpot', 290, 262, 2.4)]) }
    ]
  }
};

// The live lesson's spinner (js/main.js calls applyLesson on a lesson
// change, like every content file).
export let SPIN = SPINNER.comparatives;
export function applyLesson(id){
  SPIN = SPINNER[id] || SPINNER.comparatives;
}
