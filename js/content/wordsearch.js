/* =========================================================
   LESSON CONTENT — Word search (added 2026-12-05)
   Ten words from the lesson, hidden in a 12 x 12 grid (js/wordsearchGrid.js
   builds it). Capitals, letters only (no spaces or apostrophes), 3 to 11
   letters. For a grammar lesson, use the forms the lesson teaches
   (BIGGER, TALLEST, EATEN): finding them means reading the spelling.
========================================================= */
const LESSON_CONTENT = {
  comparatives: ['BIGGER', 'TALLER', 'FASTER', 'SMALLER', 'HEAVIER', 'OLDER', 'YOUNGER', 'LONGER', 'CHEAPER', 'HAPPIER'],
  health: ['HEADACHE', 'TOOTHACHE', 'FEVER', 'COUGH', 'COLD', 'MEDICINE', 'DOCTOR', 'DENTIST', 'REST', 'TISSUE'],
  'comparatives-superlatives': ['TALLEST', 'BIGGEST', 'FASTEST', 'SMALLEST', 'HEAVIEST', 'OLDEST', 'BEST', 'WORST', 'LONGEST', 'YOUNGEST'],
  'will-wont': ['TOMORROW', 'WEEKEND', 'HOLIDAY', 'PICNIC', 'BEACH', 'PARTY', 'SUNNY', 'RAIN', 'VISIT', 'TRAVEL'],
  'present-perfect': ['BEEN', 'SEEN', 'EATEN', 'CLIMBED', 'VISITED', 'SWUM', 'FLOWN', 'TRAVELLED', 'DRIVEN', 'WRITTEN'],
  'amusement-park': ['EXCITING', 'BORING', 'SCARED', 'AMAZED', 'TIRED', 'QUEUE', 'TICKET', 'PARADE', 'CLOWN', 'WHEEL'],
  'party-fun': ['BALLOONS', 'CAKE', 'MUSIC', 'GAMES', 'PRESENT', 'CANDLES', 'PIZZA', 'DANCE', 'POSTER', 'DRINKS'],
  'at-school': ['PENCIL', 'RULER', 'RUBBER', 'NOTEBOOK', 'CRAYONS', 'SCISSORS', 'GLUE', 'LUNCH', 'SANDWICH', 'CALCULATOR'],
  'months-weather': ['JANUARY', 'APRIL', 'JULY', 'OCTOBER', 'SUNNY', 'RAINY', 'WINDY', 'SNOWY', 'SPRING', 'AUTUMN'],
  'food-drink': ['BREAD', 'CHEESE', 'APPLE', 'MILK', 'RICE', 'PASTA', 'SOUP', 'JUICE', 'BANANA', 'WATER'],
  'at-the-buffet': ['SWEET', 'SALTY', 'SOUR', 'BITTER', 'SPICY', 'DELICIOUS', 'PANCAKES', 'NOODLES', 'SAUSAGE', 'LEMONADE'],
  'at-the-market': ['TOMATOES', 'CARROTS', 'EGGS', 'CHEESE', 'GRAPES', 'ONIONS', 'POTATOES', 'MELON', 'BEANS', 'PEPPERS'],

  'misunderstood-animals': ['VENOM', 'FANG', 'MYTH', 'PEST', 'GERMS', 'STING', 'SLIMY', 'POISON', 'DECAY', 'LETHAL'],

  'hello-abc': ['RED', 'BLUE', 'GREEN', 'YELLOW', 'HELLO', 'NAME', 'APPLE', 'BEAR', 'ONE', 'TEN'],

  'chores-1': ['GUITAR', 'DENTIST', 'EMAIL', 'HOMEWORK', 'PLANTS', 'WATER', 'FEED', 'DOG', 'LESSON', 'WRITE']
};

export const WORDSEARCH_WORDS = [];

export function applyLesson(id){
  const words = LESSON_CONTENT[id] || LESSON_CONTENT.comparatives;
  WORDSEARCH_WORDS.length = 0;
  WORDSEARCH_WORDS.push(...words);
}
applyLesson('comparatives');
