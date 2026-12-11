/* =========================================================
   LESSON REGISTRY
   The one place that knows which grammar topics this app can
   teach and the handful of lesson-specific strings that don't
   belong in any one stage's content array (print titles, the
   Stage 3 question template, the page <title>). Swappable
   question banks/word lists themselves live in js/content/*.js —
   js/main.js's applyLessonContent() calls every content file's
   own applyLesson(id) and reads pageTitle from here.
========================================================= */
import { state } from './state.js';
import { isIeltsId, ieltsMeta } from './ielts.js';
import { SEA_CHARACTERS, charSvg } from './seaCharacters.js';

export const LESSONS = [
  {
    id: 'comparatives',
    title: 'Comparative Adjectives',
    tagline: 'Compare two people, animals, or things — bigger, faster, more interesting.',
    objective: 'By the end of this lesson, you will be able to form comparative adjectives correctly and use them to compare two things.',
    pageTitle: 'Comparative Adjectives — Teacher Jack\u2019s Lesson Planner',
    printRulesTitle: 'Comparative Adjectives — Rules Reference',
    printRulesSubtitle: 'Spelling rules for forming comparative adjectives',
    printWorksheetTitle: 'Comparative Adjectives — Practice Worksheet',
    printFooter: 'Comparative Adjectives — Teacher Jack\u2019s Lesson Planner',
    mcQuestionTemplate: (word) => `What is the comparative of '${word}'?`,
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now compare two people in your class.",
      "Now compare two animals you like.",
      "Now compare your town and a big city.",
      "Now compare two foods. Which one is better?",
      "Now compare two sports. Which one is more exciting?",
      "Now compare today and yesterday."
    ]
  },
  {
    id: 'health',
    title: 'Health: Should & Shouldn’t',
    tagline: 'Talk about symptoms and give advice with the modal verb should.',
    objective: 'By the end of this lesson, you will be able to talk about symptoms and give health advice using should and shouldn’t.',
    pageTitle: 'Health: Should & Shouldn’t — Teacher Jack\u2019s Lesson Planner',
    printRulesTitle: 'Health: Should & Shouldn’t — Rules Reference',
    printRulesSubtitle: 'Giving health advice with should / shouldn’t',
    printWorksheetTitle: 'Health: Should & Shouldn’t — Practice Worksheet',
    printFooter: 'Health: Should & Shouldn’t — Teacher Jack\u2019s Lesson Planner',
    mcQuestionTemplate: (word) => `You've got ${word}. What should you do?`,
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now tell your partner a problem. Your partner gives you advice.",
      "Your friend has got a cold. Now give them some advice.",
      "Now say one thing you shouldn’t do when you’re ill.",
      "Now say one thing you should do every day to stay healthy.",
      "Your friend is very tired. Now tell them what they should do.",
      "Now say what you should do when you’ve got a sore throat."
    ]
  },
  {
    id: 'comparatives-superlatives',
    title: 'Comparatives & Superlatives',
    tagline: 'Compare two things \u2014 then say which one is the best of all.',
    objective: 'By the end of this lesson, you will be able to form comparative and superlative adjectives and use them to compare two or more things.',
    pageTitle: 'Comparatives & Superlatives \u2014 Teacher Jack\u2019s Lesson Planner',
    printRulesTitle: 'Comparatives & Superlatives \u2014 Rules Reference',
    printRulesSubtitle: 'Spelling rules for comparative and superlative adjectives',
    printWorksheetTitle: 'Comparatives & Superlatives \u2014 Practice Worksheet',
    printFooter: 'Comparatives & Superlatives \u2014 Teacher Jack\u2019s Lesson Planner',
    mcQuestionTemplate: (word) => `What are the comparative and superlative of '${word}'?`,
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say who is the tallest person in your family.",
      "Now say the best food in the world. Why?",
      "Now compare two animals. Then say which animal is the biggest of all.",
      "Now say the most beautiful place you know.",
      "Now say the easiest subject at school. Is it easier than English?",
      "Now say the funniest film you’ve seen."
    ]
  },
  {
    id: 'will-wont',
    title: 'Will & Won\u2019t',
    tagline: 'Talk about the future \u2014 predictions, promises and offers.',
    objective: 'By the end of this lesson, you will be able to talk about the future using will and won\u2019t.',
    pageTitle: 'Will & Won\u2019t \u2014 Teacher Jack\u2019s Lesson Planner',
    printRulesTitle: 'Will & Won\u2019t \u2014 Rules Reference',
    printRulesSubtitle: 'Talking about the future with will and won\u2019t',
    printWorksheetTitle: 'Will & Won\u2019t \u2014 Practice Worksheet',
    printFooter: 'Will & Won\u2019t \u2014 Teacher Jack\u2019s Lesson Planner',
    mcQuestionTemplate: (word) => word  // the question speaks for itself (no 'Choose the correct answer:'),
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say one thing you will do this weekend.",
      "Now say one thing you won’t do tomorrow.",
      "Now make a prediction: what will the weather be like tomorrow?",
      "Now make a promise to your partner. Start with “I will…”.",
      "Now say what life will be like in 2050.",
      "Now ask your partner a question with “Will you…?”."
    ]
  },
  {
    id: 'present-perfect',
    title: 'Present Perfect',
    tagline: 'Talk about your experiences and things that have already happened.',
    objective: 'By the end of this lesson, you will be able to use the present perfect (have/has + past participle) to talk about experiences.',
    pageTitle: 'Present Perfect \u2014 Teacher Jack\u2019s Lesson Planner',
    printRulesTitle: 'Present Perfect \u2014 Rules Reference',
    printRulesSubtitle: 'Talking about experience with have/has + past participle',
    printWorksheetTitle: 'Present Perfect \u2014 Practice Worksheet',
    printFooter: 'Present Perfect \u2014 Teacher Jack\u2019s Lesson Planner',
    mcQuestionTemplate: (word) => word  // the question speaks for itself (no 'Choose the correct answer:'),
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say something you have done this year.",
      "Now say something you have never done.",
      "Now ask your partner: “Have you ever…?”",
      "Now say a country you have been to, or have never been to.",
      "Now say a food you have never eaten.",
      "Now say a film you have seen twice."
    ]
  },
  {
    id: 'amusement-park',
    title: 'At the Amusement Park',
    tagline: 'Say what you did with the past simple — and how it was with -ing / -ed adjectives.',
    objective: 'By the end of this lesson, you will be able to say what you did at an amusement park using the past simple, and describe how it was and how you felt with -ing and -ed adjectives.',
    pageTitle: 'At the Amusement Park — Teacher Jack\u2019s Lesson Planner',
    printRulesTitle: 'At the Amusement Park — Rules Reference',
    printRulesSubtitle: 'Past simple (regular and irregular) and -ing / -ed adjectives',
    printWorksheetTitle: 'At the Amusement Park — Practice Worksheet',
    printFooter: 'At the Amusement Park — Teacher Jack\u2019s Lesson Planner',
    mcQuestionTemplate: (word) => word  // the question speaks for itself (no 'Choose the correct answer:'),
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say what you did last weekend.",
      "Now say a ride you went on. Was it exciting or scary?",
      "Now say when you were bored. Why were you bored?",
      "Now ask your partner: “What did you do yesterday?”",
      "Now tell us about a great day out. Where did you go?",
      "Now say something amazing you saw. Were you amazed?"
    ]
  },
  {
    id: 'party-fun',
    title: 'Party Fun: Who Will…?',
    tagline: 'Plan a party — who will do each job? Ask and answer with will and won’t.',
    objective: 'By the end of this lesson, you will be able to plan a party and ask and answer questions about it with will, won’t, Who will…? and What will you do…?',
    pageTitle: 'Party Fun: Who Will…? — Teacher Jack\u2019s Lesson Planner',
    printRulesTitle: 'Party Fun: Who Will…? — Rules Reference',
    printRulesSubtitle: 'Future plans with will: positive, negative, Wh- and Yes/No questions',
    printWorksheetTitle: 'Party Fun: Who Will…? — Practice Worksheet',
    printFooter: 'Party Fun: Who Will…? — Teacher Jack\u2019s Lesson Planner',
    mcQuestionTemplate: (word) => word  // the question speaks for itself (no 'Choose the correct answer:'),
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say what you will do to help at a party.",
      "Now ask your partner: “Will you dance at the party?”",
      "Now say who will bring the cake to our class party.",
      "Now say one thing you won’t do at a party.",
      "Now ask: “Who will play the music?” Your partner answers.",
      "Now plan a party: say what you will bring."
    ]
  },
  {
    // From the Unit 2 "At School" pages: In the Classroom (have got /
    // has got) and At the Cafeteria (want / wants).
    id: 'at-school',
    title: 'At School: I’ve Got… / I Want…',
    tagline: 'Classroom things and cafeteria food — say what you’ve got and what you want.',
    objective: 'By the end of this lesson, you will be able to ask and answer What have you got? / What has she got? and What do you want? / What does he want? about classroom things and lunch.',
    pageTitle: 'At School: I’ve Got… / I Want… — Teacher Jack\u2019s Lesson Planner',
    printRulesTitle: 'At School — Rules Reference',
    printRulesSubtitle: 'have got / has got and want / wants: statements and questions',
    printWorksheetTitle: 'At School — Practice Worksheet',
    printFooter: 'At School: I’ve Got… / I Want… — Teacher Jack\u2019s Lesson Planner',
    mcQuestionTemplate: (word) => word  // the question speaks for itself (no 'Choose the correct answer:'),
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say what you’ve got in your pencil case.",
      "Now say what you want for lunch today.",
      "Now ask your partner: “What have you got?”",
      "Now say what your friend has got on their desk.",
      "Now ask your partner: “What do you want for dinner?”",
      "Now say one thing you haven’t got today."
    ]
  },
  {
    id: 'months-weather',
    title: 'Months, Weather and Seasons',
    tagline: 'Birthdays, dates and the weather — talk about the months and seasons of the year.',
    objective: 'By the end of this lesson, you will be able to say the months and dates (It’s on the fifth of May), describe the weather (It’s sunny) and talk about the seasons (It’s cold in winter).',
    pageTitle: 'Months, Weather and Seasons — Teacher Jack\u2019s Lesson Planner',
    printRulesTitle: 'Months, Weather and Seasons — Rules Reference',
    printRulesSubtitle: 'Months and dates (in / on), weather words and the four seasons',
    printWorksheetTitle: 'Months, Weather and Seasons — Practice Worksheet',
    printFooter: 'Months, Weather and Seasons — Teacher Jack\u2019s Lesson Planner',
    mcQuestionTemplate: (word) => word  // the question speaks for itself (no 'Choose the correct answer:'),
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say when your birthday is.",
      "Now say what the weather is like today.",
      "Now say your favourite season. Why do you like it?",
      "Now say what the weather is like in summer where you live.",
      "Now ask your partner: “When’s your birthday?”",
      "Now say what month it is, and what the weather is like."
    ]
  },
  {
    // Food and drink (2026-11-23): countable / uncountable nouns with
    // a / an, some / any and there is / are, plus ordering in a restaurant.
    id: 'food-drink',
    title: 'Food and Drink: Some and Any',
    tagline: 'Countable and uncountable food, some and any, and ordering in a restaurant.',
    objective: 'By the end of this lesson, you will be able to ask and answer Is there any…? / Are there any…? with a, an, some and any, and order food in a restaurant (Can I have…, please? / I’d like…).',
    pageTitle: 'Food and Drink: Some and Any — Teacher Jack’s Lesson Planner',
    printRulesTitle: 'Food and Drink — Rules Reference',
    printRulesSubtitle: 'Countable and uncountable nouns, a / an, some / any, and restaurant phrases',
    printWorksheetTitle: 'Food and Drink — Practice Worksheet',
    printFooter: 'Food and Drink: Some and Any — Teacher Jack’s Lesson Planner',
    mcQuestionTemplate: (word) => word  // the question speaks for itself (no 'Choose the correct answer:'),
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say what there is in your fridge at home.",
      "Now order your favourite meal: “Can I have…, please?”",
      "Now ask your partner: “Is there any juice in your lunch box?”",
      "Now say two things there aren’t in your kitchen.",
      "Now say what there is on your plate at lunch. Use some.",
      "Now ask your partner: “Are there any apples at home?”"
    ]
  },
  {
    // Unit 3 "At the Buffet" textbook pages (2026-11-27).
    id: 'at-the-buffet',
    title: 'At the Buffet: How Did It Taste?',
    tagline: 'Buffet food, what you had for breakfast and lunch, and how it tasted.',
    objective: 'By the end of this lesson, you will be able to ask and answer What did you have for breakfast / lunch? and How did it taste? (It tasted sweet. / They tasted spicy.)',
    pageTitle: 'At the Buffet: How Did It Taste? — Teacher Jack’s Lesson Planner',
    printRulesTitle: 'At the Buffet — Rules Reference',
    printRulesSubtitle: 'have → had, What did you have…?, How did it taste?, and taste words',
    printWorksheetTitle: 'At the Buffet — Practice Worksheet',
    printFooter: 'At the Buffet: How Did It Taste? — Teacher Jack’s Lesson Planner',
    mcQuestionTemplate: (word) => word,
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say what you had for breakfast today. How did it taste?",
      "Now ask your partner: “What did you have for lunch?”",
      "Now say a food that tasted sweet.",
      "Now say a food that tasted spicy, or sour!",
      "Now say what you had for dinner yesterday.",
      "Now ask your partner: “How did your lunch taste?”"
    ]
  },
  {
    // Unit 3 "At the Market" textbook pages (2026-11-27).
    id: 'at-the-market',
    title: 'At the Market: Have You Got Any…?',
    tagline: 'Fruit, vegetables and farm food, with have got / has got, some and any.',
    objective: 'By the end of this lesson, you will be able to say what people have got with some and any, and ask and answer Have you got any…? / Has he got any…?',
    pageTitle: 'At the Market: Have You Got Any…? — Teacher Jack’s Lesson Planner',
    printRulesTitle: 'At the Market — Rules Reference',
    printRulesSubtitle: 'have got / has got, some and any, and short answers',
    printWorksheetTitle: 'At the Market — Practice Worksheet',
    printFooter: 'At the Market: Have You Got Any…? — Teacher Jack’s Lesson Planner',
    mcQuestionTemplate: (word) => word,
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say what you’ve got in your fridge at home.",
      "Now ask your partner: “Have you got any fruit in your bag?”",
      "Now say two things you haven’t got at home.",
      "Now be the farmer: say what you’ve got at your market stall.",
      "Now say what your friend has got for lunch.",
      "Now ask your partner: “Have you got any cheese at home?”"
    ]
  },
  {
    // Misunderstood animals unit (2026-12-10): snakes, wasps, cockroaches,
    // vampire bats and the leopard seal; past speculation and infinitives.
    id: 'misunderstood-animals',
    title: 'Misunderstood Animals: It Must Have Been…',
    tagline: 'The truth about snakes, wasps and bats, with must have / might have and infinitives.',
    objective: 'By the end of this lesson, you will be able to guess what happened with must have / might have / could have + past participle (A wasp must have stung him.) and use infinitives with and without to (I would love to see it. Let me hold it.)',
    pageTitle: 'Misunderstood Animals: It Must Have Been… — Teacher Jack’s Lesson Planner',
    printRulesTitle: 'Misunderstood Animals — Rules Reference',
    printRulesSubtitle: 'must / might / may / could have + past participle, and infinitives with and without to',
    printWorksheetTitle: 'Misunderstood Animals — Practice Worksheet',
    printFooter: 'Misunderstood Animals: It Must Have Been… — Teacher Jack’s Lesson Planner',
    mcQuestionTemplate: (word) => word,
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now name an animal you think is misunderstood, and say why.",
      "Now guess: your friend has a red, itchy arm. What might have happened?",
      "Now react to a surprising fact: “No way!” or “Are you serious?”",
      "Now say one animal you would love to see up close.",
      "Now say an animal that scares you. What makes you scared of it?",
      "Now say why one “pest” is crucial for the ecosystem."
    ]
  },
  {
    // Grade 1, the very first lesson (2026-12-10): hello and names, the
    // ABC, numbers 1-10 and four colours. Lots of pictures, tiny questions.
    id: 'hello-abc',
    title: 'Hello! ABC, 1 to 10 and Colours',
    tagline: 'A first lesson: hello and your name, the ABC, 1 to 10 and four colours.',
    objective: 'By the end of this lesson, you will be able to say Hello! What’s your name? My name is…, say A is for apple, count to ten, and name red, yellow, green and blue.',
    pageTitle: 'Hello! ABC, 1 to 10 and Colours — Teacher Jack’s Lesson Planner',
    printRulesTitle: 'Hello! ABC, 1 to 10 and Colours — Rules Reference',
    printRulesSubtitle: 'Hello / What’s your name?, A is for apple, one to ten, and four colours',
    printWorksheetTitle: 'Hello! ABC, 1 to 10 and Colours — Practice Worksheet',
    printFooter: 'Hello! ABC, 1 to 10 and Colours — Teacher Jack’s Lesson Planner',
    mcQuestionTemplate: (word) => word,
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say hello to your partner!",
      "Now ask your partner: “What’s your name?”",
      "Now count to ten together!",
      "Now point to something red in the classroom.",
      "Now say the ABC together!",
      "Now find something blue, yellow or green."
    ]
  },
  {
    // From Unit 3 "After School", Lesson 1 Chores and Tasks: have to /
    // has to, What do you have to do? / What does she have to do?
    id: 'chores-1',
    title: 'Chores Lesson 1',
    tagline: 'After-school jobs: say what you have to do, and what he or she has to do.',
    objective: 'By the end of this lesson, you will be able to ask and answer What do you have to do after school? and What does she have to do? using have to and has to.',
    pageTitle: 'Chores Lesson 1 — Teacher Jack\u2019s Lesson Planner',
    printRulesTitle: 'Chores Lesson 1 — Rules Reference',
    printRulesSubtitle: 'have to / has to: what you have to do after school',
    printWorksheetTitle: 'Chores Lesson 1 — Practice Worksheet',
    printFooter: 'Chores Lesson 1 — Teacher Jack\u2019s Lesson Planner',
    mcQuestionTemplate: (word) => word,  // the question speaks for itself
    // Speaking follow-ups after a game question (js/questionChoices.js).
    followUps: [
      "Now say one thing you have to do after school today.",
      "Now ask your partner: “What do you have to do after school?”",
      "Now say what your friend has to do this evening.",
      "Now say one job your mum or dad has to do at home.",
      "Now ask your partner: “What does your brother or sister have to do?”",
      "Now say one job you have to do at the weekend."
    ]
  }
];

export function getLesson(id){
  return LESSONS.find(l => l.id === id) || (isIeltsId(id) && ieltsMeta(id)) || LESSONS[0];
}

// Each lesson's sea character and colour (2026-12-12, the deck look):
// the Learn deck's cast in lesson order. The same one hosts its card on
// the lesson picker and its Aim page, so the two match at a glance.
const LESSON_CAST = ['shark', 'octopus', 'narwhal', 'jelly', 'turtle', 'puffer', 'crab', 'seahorse'];
export function lessonCharacter(id){
  const i = Math.max(0, LESSONS.findIndex(l => l.id === id));
  return SEA_CHARACTERS.find(c => c.id === LESSON_CAST[i % LESSON_CAST.length]);
}

// The picker's cards, in rows of equal width: up to three rows, so
// --cols-auto grows with the lessons (15 -> 5 a row). The last row is
// centred. `onSelect(id)` is main.js's: it owns the lesson switch.
export function renderLessonCards(onSelect){
  const container = document.getElementById('lessonCards');
  container.style.setProperty('--cols-auto', String(Math.min(6, Math.max(3, Math.ceil(LESSONS.length / 3)))));
  container.innerHTML = LESSONS.map((lesson, i) => {
    const c = lessonCharacter(lesson.id);
    return `
    <button class="lesson-card" type="button" style="--deck:${c.color};--i:${i}" data-id="${lesson.id}">
      <span class="lesson-card-head">
        <span class="lesson-card-art">${charSvg(c, 'lesson-card-char')}</span>
        <h2>${lesson.title}</h2>
      </span>
      <p>${lesson.tagline}</p>
      <span class="lesson-card-cta">Start this lesson <span aria-hidden="true">→</span></span>
    </button>`;
  }).join('');
  container.querySelectorAll('.lesson-card').forEach(btn => {
    btn.addEventListener('click', () => onSelect(btn.dataset.id));
  });
}

export function getCurrentLesson(){
  return getLesson(state.currentLesson);
}
