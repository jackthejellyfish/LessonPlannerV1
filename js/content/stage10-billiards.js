/* =========================================================
   QUESTION BANK (was Billiards's; the game was removed 2026-12-08)
   Kept as part of the lesson's shared question pool: every game borrows
   from these banks (js/questionDeck.js) and Zombie Dash asks them all.
========================================================= */
const LESSON_CONTENT = {
  comparatives: {
    BILLIARDS_QUESTIONS: [
      { prompt: "What is the comparative of 'straight'?", answer: "straighter" },
      { prompt: "What is the comparative of 'round'?", answer: "rounder" },
      { prompt: "What is the comparative of 'smooth'?", answer: "smoother" },
      { prompt: "What is the comparative of 'steady'?", answer: "steadier" },
      { prompt: "What is the comparative of 'sharp'?", answer: "sharper" },
      { prompt: "What is the comparative of 'precise'?", answer: "more precise" },
      { prompt: "What is the comparative of 'skilful'?", answer: "more skilful" },
      { prompt: "What is the comparative of 'lucky'?", answer: "luckier" },
      { prompt: "What is the comparative of 'good'? (it's irregular!)", answer: "better" },
      { prompt: "What is the comparative of 'far'? (it's irregular!)", answer: "farther" },
      { prompt: "What is the comparative of 'fat'?", answer: "fatter" },
      { prompt: "What is the comparative of 'cold'?", answer: "colder" },
      { prompt: "What is the comparative of 'warm'?", answer: "warmer" },
      { prompt: "What is the comparative of 'dirty'?", answer: "dirtier" },
      { prompt: "What is the comparative of 'difficult'?", answer: "more difficult" }
    ]
  },
  health: {
    BILLIARDS_QUESTIONS: [
      { prompt: "We've got sore throats.", answer: "We should drink some hot tea." },
      { prompt: "I've got a headache.", answer: "I should take some medicine." },
      { prompt: "We've got colds.", answer: "We should stay in bed." },
      { prompt: "I've got a toothache.", answer: "I should see a dentist." },
      { prompt: "We're tired.", answer: "We should get some sleep." },
      { prompt: "I've got a runny nose.", answer: "I should blow my nose." },
      { prompt: "We've got a fever.", answer: "We should stay in bed." },
      { prompt: "I've got a stomach ache.", answer: "I should see a doctor." },
      { prompt: "We've got a cough.", answer: "We should drink some water." },
      { prompt: "I've got a backache.", answer: "I should rest." },
      { prompt: "We've got a headache.", answer: "We should take some medicine." },
      { prompt: "I've got sunburn.", answer: "I should put on some cream." },
      { prompt: "We've got hiccups.", answer: "We should drink some water." },
      { prompt: "I've got a sore knee.", answer: "I shouldn't play football." },
      { prompt: "We've got an earache.", answer: "We should see a doctor." }
    ]
  },
  'comparatives-superlatives': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Complete: 'A plane is ___ than a train.' (fast)", answer: "faster" },
      { prompt: "Complete: 'This is ___ book in the library.' (interesting)", answer: "the most interesting" },
      { prompt: "Complete: 'My room is ___ than yours.' (tidy)", answer: "tidier" },
      { prompt: "Complete: 'He is ___ boy in the class.' (tall)", answer: "the tallest" },
      { prompt: "Complete: 'Gold is ___ than silver.' (expensive)", answer: "more expensive" },
      { prompt: "Complete: 'Today is ___ day of the year.' (hot)", answer: "the hottest" },
      { prompt: "Complete: 'This test was ___ than the last one.' (easy)", answer: "easier" },
      { prompt: "Complete: 'She is ___ runner on the team.' (good)", answer: "the best" },
      { prompt: "Complete: 'A lion is ___ than a cat.' (dangerous)", answer: "more dangerous" },
      { prompt: "Complete: 'That was ___ day of my life.' (bad)", answer: "the worst" },
      { prompt: "Complete: 'The Nile is ___ river in the world.' (long)", answer: "the longest" },
      { prompt: "Complete: 'My dad is ___ than my mum.' (old)", answer: "older" },
      { prompt: "Complete: 'This is ___ shop in town.' (cheap)", answer: "the cheapest" },
      { prompt: "Complete: 'A cheetah is ___ than a horse.' (fast)", answer: "faster" },
      { prompt: "Complete: 'She is ___ girl in our class.' (funny)", answer: "the funniest" }
    ]
  },
  'will-wont': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Complete: 'I ___ see you tomorrow.'", answer: "will" },
      { prompt: "Complete: 'She ___ be late \u2014 she is never late.'", answer: "won't" },
      { prompt: "Complete: '___ you open the window, please?'", answer: "Will" },
      { prompt: "Complete: 'They ___ arrive at eight o'clock.'", answer: "will" },
      { prompt: "Complete: 'We ___ forget this holiday.'", answer: "won't" },
      { prompt: "Complete: 'It ___ snow in Da Nang.'", answer: "won't" },
      { prompt: "Complete: 'He ___ be fifteen next birthday.'", answer: "will" },
      { prompt: "Complete: 'I'm tired, so I ___ go out tonight.'", answer: "won't" },
      { prompt: "Complete: 'The film ___ start at seven.'", answer: "will" },
      { prompt: "Complete: 'Don't worry \u2014 it ___ hurt.'", answer: "won't" },
      { prompt: "Complete: 'I ___ help you with your bag.'", answer: "will" },
      { prompt: "Complete: 'She's ill, so she ___ come to school.'", answer: "won't" },
      { prompt: "Complete: 'Look at the clouds! It ___ rain.'", answer: "will" },
      { prompt: "Complete: 'I promise I ___ be late again.'", answer: "won't" },
      { prompt: "Complete: '___ it be cold tomorrow?'", answer: "Will" }
    ]
  },
  'present-perfect': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Complete: 'I ___ already eaten.'", answer: "have" },
      { prompt: "Complete: 'She ___ just arrived.'", answer: "has" },
      { prompt: "Complete: 'We ___ never been to Paris.'", answer: "have" },
      { prompt: "Complete: 'He ___ not finished yet.'", answer: "has" },
      { prompt: "Complete: '___ they left already?'", answer: "Have" },
      { prompt: "Complete: 'My phone ___ stopped working.'", answer: "has" },
      { prompt: "Complete: 'You ___ grown so tall!'", answer: "have" },
      { prompt: "Complete: 'It ___ been a long day.'", answer: "has" },
      { prompt: "Complete: 'The children ___ gone to bed.'", answer: "have" },
      { prompt: "Complete: '___ your sister ever flown on a plane?'", answer: "Has" },
      { prompt: "Complete: 'The cat ___ eaten its food.'", answer: "has" },
      { prompt: "Complete: 'I ___ never seen snow.'", answer: "have" },
      { prompt: "Complete: '___ you finished your lunch?'", answer: "Have" },
      { prompt: "Complete: 'My friends ___ gone home.'", answer: "have" },
      { prompt: "Complete: 'She ___ already done it.'", answer: "has" }
    ]
  },
  'amusement-park': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Complete: 'The roller coaster was ___.' (excite)", answer: "exciting" },
      { prompt: "Complete: 'I was very ___ on the roller coaster.' (excite)", answer: "excited" },
      { prompt: "Complete: 'The parade was long and ___.' (bore)", answer: "boring" },
      { prompt: "Complete: 'My little brother was ___.' (bore)", answer: "bored" },
      { prompt: "Complete: 'The 3D film was ___!' (amaze)", answer: "amazing" },
      { prompt: "Complete: 'We were ___ by the fireworks.' (amaze)", answer: "amazed" },
      { prompt: "Complete: 'The haunted house was ___.' (scare)", answer: "scary" },
      { prompt: "Complete: 'She was ___ of the ghost.' (scare)", answer: "scared" },
      { prompt: "Complete: 'We walked all day. It was ___.' (tire)", answer: "tiring" },
      { prompt: "Complete: 'After the park, they were very ___.' (tire)", answer: "tired" },
      { prompt: "Complete: 'The fireworks were ___!' (amaze)", answer: "amazing" },
      { prompt: "Complete: 'I was ___ in the long queue.' (bore)", answer: "bored" },
      { prompt: "Complete: 'The ghost train was ___.' (frighten)", answer: "frightening" },
      { prompt: "Complete: 'We were very ___ after the parade.' (tire)", answer: "tired" },
      { prompt: "Complete: 'The Ferris wheel was ___.' (excite)", answer: "exciting" }
    ]
  },
  'party-fun': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Short answer, yes: 'Will you bring games?'", answer: "Yes, I will." },
      { prompt: "Short answer, no: 'Will he choose the music?'", answer: "No, he won't." },
      { prompt: "Short answer, yes: 'Will she bake biscuits?'", answer: "Yes, she will." },
      { prompt: "Short answer, no: 'Will they order pizza?'", answer: "No, they won't." },
      { prompt: "Short answer, yes: 'Will Rosa set the table?'", answer: "Yes, she will." },
      { prompt: "Short answer, no: 'Will you blow up the balloons?'", answer: "No, I won't." },
      { prompt: "Short answer, yes: 'Will Dave play the music?'", answer: "Yes, he will." },
      { prompt: "Short answer, no: 'Will Tom and Ann draw the posters?'", answer: "No, they won't." },
      { prompt: "Short answer, yes: 'Will your friends set up the games?'", answer: "Yes, they will." },
      { prompt: "Short answer, no: 'Will Mr Kim serve the pizza?'", answer: "No, he won't." },
      { prompt: "Short answer, yes: 'Will you set the table?'", answer: "Yes, I will." },
      { prompt: "Short answer, no: 'Will she buy balloons?'", answer: "No, she won't." },
      { prompt: "Short answer, yes: 'Will they hang up the decorations?'", answer: "Yes, they will." },
      { prompt: "Short answer, no: 'Will Tom bake biscuits?'", answer: "No, he won't." },
      { prompt: "Short answer, yes: 'Will Mia draw the posters?'", answer: "Yes, she will." }
    ]
  },
  'at-school': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Answer with I: 'What have you got?' (a marker pen)", answer: "I've got a marker pen." },
      { prompt: "Answer with she: 'What has she got?' (a stapler)", answer: "She's got a stapler." },
      { prompt: "Answer with he: 'What has he got?' (a glue stick)", answer: "He's got a glue stick." },
      { prompt: "Answer with we: 'What have you got?' (a paintbrush)", answer: "We've got a paintbrush." },
      { prompt: "Answer with she: 'What has Mia got?' (a pencil sharpener)", answer: "She's got a pencil sharpener." },
      { prompt: "Answer with I: 'What do you want?' (pizza)", answer: "I want pizza." },
      { prompt: "Answer with he: 'What does he want?' (fish)", answer: "He wants fish." },
      { prompt: "Answer with she: 'What does she want?' (soup)", answer: "She wants soup." },
      { prompt: "Answer with they: 'What do they want?' (chicken)", answer: "They want chicken." },
      { prompt: "Answer with he: 'What does Tom want?' (steak and juice)", answer: "He wants steak and juice." },
      { prompt: "Answer with they: 'What have they got?' (colouring pencils)", answer: "They've got colouring pencils." },
      { prompt: "Answer with he: 'What has Tom got?' (a marker pen)", answer: "He's got a marker pen." },
      { prompt: "Answer with we: 'What do you want?' (pizza and juice)", answer: "We want pizza and juice." },
      { prompt: "Answer with she: 'What does Mia want?' (chicken)", answer: "She wants chicken." },
      { prompt: "Answer with I: 'What have you got?' (a pencil sharpener)", answer: "I've got a pencil sharpener." }
    ]
  },
  'months-weather': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Answer: 'When's your birthday?' (May)", answer: "It's in May." },
      { prompt: "Answer: 'When's your birthday?' (the 5th of May)", answer: "It's on the fifth of May." },
      { prompt: "Answer: 'What's the weather like?' (sun)", answer: "It's sunny." },
      { prompt: "Answer: 'What's the weather like?' (rain)", answer: "It's rainy." },
      { prompt: "Answer: 'What's the weather like?' (snow, cold)", answer: "It's snowy and cold." },
      { prompt: "Answer: 'What season is it?' (June)", answer: "It's summer." },
      { prompt: "Answer: 'What season is it?' (October)", answer: "It's autumn." },
      { prompt: "Answer: 'When's Christmas?' (the 25th of December)", answer: "It's on the twenty-fifth of December." },
      { prompt: "Answer: 'What's the weather like?' (wind)", answer: "It's windy." },
      { prompt: "Answer: 'What season is it?' (April)", answer: "It's spring." },
      { prompt: "Answer: 'What's the weather like?' (cloud)", answer: "It's cloudy." },
      { prompt: "Answer: 'What season is it?' (January)", answer: "It's winter." },
      { prompt: "Answer: 'When's your birthday?' (the 3rd of March)", answer: "It's on the third of March." },
      { prompt: "Answer: 'When's your birthday?' (August)", answer: "It's in August." },
      { prompt: "Answer: 'What's the weather like?' (fog, cold)", answer: "It's foggy and cold." }
    ]
  },
  'food-drink': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Answer: 'Is there any milk?' (yes)", answer: "Yes, there is." },
      { prompt: "Answer: 'Are there any cookies?' (no)", answer: "No, there aren't." },
      { prompt: "Answer: 'Is there a banana?' (no)", answer: "No, there isn't." },
      { prompt: "Answer: 'Are there any carrots?' (yes)", answer: "Yes, there are." },
      { prompt: "Answer: 'Is there any bread?' (no — rice)", answer: "No, there isn't any bread. But there's some rice." },
      { prompt: "Answer: 'What would you like to drink?' (water)", answer: "I'd like water, please." },
      { prompt: "Answer: 'Are you ready to order?' (a pizza)", answer: "Yes, I'll have a pizza, please." },
      { prompt: "Answer: 'Is there any juice?' (yes)", answer: "Yes, there is." },
      { prompt: "Answer: 'Are there any potatoes?' (no — carrots)", answer: "No, there aren't any potatoes. But there are some carrots." },
      { prompt: "Answer: 'Can I help you?' (a sandwich)", answer: "Can I have a sandwich, please?" },
      { prompt: "Answer: 'Is there any rice?' (yes)", answer: "Yes, there is." },
      { prompt: "Answer: 'Are there any apples?' (no)", answer: "No, there aren't." },
      { prompt: "Answer: 'Is there an egg?' (yes)", answer: "Yes, there is." },
      { prompt: "Answer: 'What would you like to eat?' (soup)", answer: "I'd like some soup, please." },
      { prompt: "Answer: 'Are there any bananas?' (yes)", answer: "Yes, there are." }
    ]
  },
  'at-the-buffet': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Answer: 'What did you have for breakfast?' (scrambled eggs)", answer: "I had scrambled eggs." },
      { prompt: "Answer: 'What did you have for lunch?' (fried rice)", answer: "I had fried rice." },
      { prompt: "Answer: 'How did the fruit salad taste?' (sweet)", answer: "It tasted sweet." },
      { prompt: "Answer: 'How did the chicken wings taste?' (spicy)", answer: "They tasted spicy." },
      { prompt: "Answer: 'What did he have for breakfast?' (cereal)", answer: "He had cereal." },
      { prompt: "Answer: 'How did the lemonade taste?' (sour)", answer: "It tasted sour." },
      { prompt: "Answer: 'What did she have for lunch?' (a tuna sandwich)", answer: "She had a tuna sandwich." },
      { prompt: "Answer: 'How did the tuna sandwiches taste?' (salty)", answer: "They tasted salty." },
      { prompt: "Answer: 'What did they have for dinner?' (chicken wings)", answer: "They had chicken wings." },
      { prompt: "Answer: 'How did the grapefruit juice taste?' (bitter)", answer: "It tasted bitter." },
      { prompt: "Answer: 'What did you have to drink?' (lemonade)", answer: "I had lemonade." },
      { prompt: "Answer: 'How did the fried rice taste?' (greasy)", answer: "It tasted greasy." },
      { prompt: "Answer: 'What did Tom have for breakfast?' (grapefruit juice)", answer: "He had grapefruit juice." },
      { prompt: "Answer: 'How did the scrambled eggs taste?' (salty)", answer: "They tasted salty." },
      { prompt: "Answer: 'What did Mia have for lunch?' (fruit salad)", answer: "She had fruit salad." }
    ]
  },
  'at-the-market': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Short answer, yes: 'Have you got any grapes?'", answer: "Yes, I have." },
      { prompt: "Short answer, no: 'Have you got any beef?'", answer: "No, I haven't." },
      { prompt: "Short answer, yes: 'Has he got any milk?'", answer: "Yes, he has." },
      { prompt: "Short answer, no: 'Has she got any cheese?'", answer: "No, she hasn't." },
      { prompt: "Short answer, yes: 'Have they got any pumpkins?'", answer: "Yes, they have." },
      { prompt: "Short answer, no: 'Has Tom got any lemons?'", answer: "No, he hasn't." },
      { prompt: "Short answer, yes: 'Has Mia got any yoghurt?'", answer: "Yes, she has." },
      { prompt: "Short answer, no: 'Have they got any lamb?'", answer: "No, they haven't." },
      { prompt: "Short answer, yes: 'Has the farmer got any watermelons?'", answer: "Yes, he has." },
      { prompt: "Short answer, no: 'Have you got any butter?'", answer: "No, I haven't." },
      { prompt: "Short answer, yes: 'Has your mum got any mushrooms?'", answer: "Yes, she has." },
      { prompt: "Short answer, no: 'Has your dad got any cucumbers?'", answer: "No, he hasn't." },
      { prompt: "Short answer, yes: 'Have we got any milk?'", answer: "Yes, we have." },
      { prompt: "Short answer, no: 'Has the shop got any beef?'", answer: "No, it hasn't." },
      { prompt: "Short answer, yes: 'Have you and Sam got any cheese?'", answer: "Yes, we have." }
    ]
  },

  'misunderstood-animals': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Add mis- or un-: 'popular'", answer: "unpopular", choices: ["unpopular","mispopular"] },
      { prompt: "Add mis- or un-: 'true'", answer: "untrue", choices: ["untrue","mistrue"] },
      { prompt: "Add mis- or un-: 'understood'", answer: "misunderstood", choices: ["misunderstood","ununderstood"] },
      { prompt: "Add mis- or un-: 'conception'", answer: "misconception", choices: ["misconception","unconception"] },
      { prompt: "Add mis- or un-: 'friendly'", answer: "unfriendly", choices: ["unfriendly","misfriendly"] },
      { prompt: "Add mis- or un-: 'behave'", answer: "misbehave", choices: ["misbehave","unbehave"] },
      { prompt: "Add mis- or un-: 'kind'", answer: "unkind", choices: ["unkind","miskind"] },
      { prompt: "Add mis- or un-: 'spell'", answer: "misspell", choices: ["misspell","unspell"] },
      { prompt: "Add mis- or un-: 'safe'", answer: "unsafe", choices: ["unsafe","missafe"] },
      { prompt: "Add mis- or un-: 'lead'", answer: "mislead", choices: ["mislead","unlead"] },
      { prompt: "Add mis- or un-: 'usual'", answer: "unusual", choices: ["unusual","misusual"] },
      { prompt: "Add mis- or un-: 'judge'", answer: "misjudge", choices: ["misjudge","unjudge"] },
      { prompt: "Add mis- or un-: 'fair'", answer: "unfair", choices: ["unfair","misfair"] },
      { prompt: "Add mis- or un-: 'take'", answer: "mistake", choices: ["mistake","untake"] },
      { prompt: "Add mis- or un-: 'healthy'", answer: "unhealthy", choices: ["unhealthy","mishealthy"] }
    ]
  },

  'hello-abc': {
    BILLIARDS_QUESTIONS: [
      { prompt: "A is for…?", answer: "apple",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Aa","size":34}],["apple",285,281.6,3.4,{}]]} },
      { prompt: "B is for…?", answer: "bear",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Bb","size":34}],["bear",285,263.1,2.5,{}]]} },
      { prompt: "C is for…?", answer: "car",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Cc","size":34}],["car",283.4,269.6,1.6,{"color":"#3D7BFF"}]]} },
      { prompt: "D is for…?", answer: "dog",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Dd","size":34}],["dog",275.8,272.1,2,{}]]} },
      { prompt: "E is for…?", answer: "egg",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Ee","size":34}],["egg",285,274.8,3.4,{}]]} },
      { prompt: "F is for…?", answer: "fish",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Ff","size":34}],["fish",302,268,3.4,{"color":"#FF9142"}]]} },
      { prompt: "G is for…?", answer: "girl",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Gg","size":34}],["person",285,268,2.2,{"shirt":"#FF6FB5","dress":true,"hairStyle":"long","hair":"#E8C15A","face":"happy","arms":"wave"}]]} },
      { prompt: "H is for…?", answer: "hat",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Hh","size":34}],["hat",285,265.8,2.2,{}]]} },
      { prompt: "L is for…?", answer: "lion",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Ll","size":34}],["lion",267.7,263.4,2.3,{}]]} },
      { prompt: "M is for…?", answer: "milk",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Mm","size":34}],["milk",285,268,3.4,{}]]} },
      { prompt: "O is for…?", answer: "octopus",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Oo","size":34}],["octopus",283.8,258.7,2.3,{}]]} },
      { prompt: "P is for…?", answer: "pencil",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Pp","size":34}],["pencil",325.8,254.4,3.4,{"color":"#E84A4A"}]]} },
      { prompt: "S is for…?", answer: "sun",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Ss","size":34}],["sun",285,244.8,1.9,{}]]} },
      { prompt: "U is for…?", answer: "umbrella",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Uu","size":34}],["umbrella",285,268,1.9,{"color":"#2EC27E"}]]} },
      { prompt: "Z is for…?", answer: "zebra",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Zz","size":34}],["zebra",275,271.1,1.5,{}]]} }
    ]
  },

  'chores-1': {
    BILLIARDS_QUESTIONS: [
      { prompt: "Answer with I: 'What do you have to do after school?' (do my homework)", answer: "I have to do my homework." },
      { prompt: "Answer with she: 'What does she have to do?' (feed her dog)", answer: "She has to feed her dog." },
      { prompt: "Answer with he: 'What does he have to do?' (go to the dentist)", answer: "He has to go to the dentist." },
      { prompt: "Answer with we: 'What do you have to do?' (water the plants)", answer: "We have to water the plants." },
      { prompt: "Answer with she: 'What does Mia have to do?' (write an email)", answer: "She has to write an email." },
      { prompt: "Answer with he: 'What does Tom have to do?' (go to his guitar lesson)", answer: "He has to go to his guitar lesson." },
      { prompt: "Answer with they: 'What do they have to do?' (clean their rooms)", answer: "They have to clean their rooms." },
      { prompt: "Answer with I: 'What do you have to do on Monday?' (go to my guitar lesson)", answer: "I have to go to my guitar lesson." },
      { prompt: "Answer with she: 'What does your sister have to do?' (wash the dishes)", answer: "She has to wash the dishes." },
      { prompt: "Answer with he: 'What does Ben have to do?' (walk his dog)", answer: "He has to walk his dog." },
      { prompt: "Answer with we: 'What do you have to do at home?' (make our beds)", answer: "We have to make our beds." },
      { prompt: "Answer with they: 'What do Sam and Lily have to do?' (feed their dog)", answer: "They have to feed their dog." },
      { prompt: "Answer with I: 'What do you have to do today?' (write an email)", answer: "I have to write an email." },
      { prompt: "Answer with she: 'What does Lily have to do?' (water the plants)", answer: "She has to water the plants." },
      { prompt: "Answer with he: 'What does your brother have to do?' (do his homework)", answer: "He has to do his homework." }
    ]
  }
};

export const BILLIARDS_QUESTIONS = [];

export function applyLesson(id){
  const data = LESSON_CONTENT[id] || LESSON_CONTENT.comparatives;
  BILLIARDS_QUESTIONS.length = 0;
  BILLIARDS_QUESTIONS.push(...data.BILLIARDS_QUESTIONS);
}
applyLesson('comparatives');
