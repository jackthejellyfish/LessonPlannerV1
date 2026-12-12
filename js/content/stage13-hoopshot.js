/* =========================================================
   QUESTION BANK (was Football (Hoop Shot)'s; the game was removed 2026-12-08)
   Kept as part of the lesson's shared question pool: every game borrows
   from these banks (js/questionDeck.js) and Zombie Dash asks them all.

   This game's angle is QUESTION FORMS: turning a statement into a
   question, or asking for information. No other stage drills that —
   the games before it all ask a learner to produce or correct a
   statement — so playing six games in a row doesn't become the same
   exercise six times.
========================================================= */
const LESSON_CONTENT = {
  comparatives: {
    HOOP_QUESTIONS: [
      { prompt: "Make it a question: 'Tom is taller than Sam.'", answer: "Is Tom taller than Sam?" },
      { prompt: "Make it a question: 'The car is faster than the bus.'", answer: "Is the car faster than the bus?" },
      { prompt: "Make it a question: 'Maths is harder than English.'", answer: "Is maths harder than English?" },
      { prompt: "Make it a question: 'Your bag is heavier than mine.'", answer: "Is your bag heavier than mine?" },
      { prompt: "Make it a question: 'Summer is hotter than winter.'", answer: "Is summer hotter than winter?" },
      { prompt: "Make it a question: 'Dogs are noisier than cats.'", answer: "Are dogs noisier than cats?" },
      { prompt: "Make it a question: 'He is older than you.'", answer: "Is he older than you?" },
      { prompt: "Make it a question: 'The film was better than the book.'", answer: "Was the film better than the book?" },
      { prompt: "Make it a question: 'They were busier yesterday.'", answer: "Were they busier yesterday?" },
      { prompt: "Ask your partner which is faster, a bike or a motorbike.", answer: "Which is faster, a bike or a motorbike?" },
      { prompt: "Make it a question: 'Your sister is younger than you.'", answer: "Is your sister younger than you?" },
      { prompt: "Make it a question: 'Cats are quieter than dogs.'", answer: "Are cats quieter than dogs?" },
      { prompt: "Make it a question: 'The test was easier than last week.'", answer: "Was the test easier than last week?" },
      { prompt: "Ask your partner which is bigger, an elephant or a whale.", answer: "Which is bigger, an elephant or a whale?" },
      { prompt: "Ask your partner who is older, their mum or their dad.", answer: "Who is older, your mum or your dad?" }
    ]
  },
  health: {
    HOOP_QUESTIONS: [
      { prompt: "Make it a question: 'He should see a dentist.'", answer: "Should he see a dentist?" },
      { prompt: "Make it a question: 'I should stay in bed.'", answer: "Should I stay in bed?" },
      { prompt: "Make it a question: 'She should take some medicine.'", answer: "Should she take some medicine?" },
      { prompt: "Make it a question: 'We should call a doctor.'", answer: "Should we call a doctor?" },
      { prompt: "Make it a question: 'They should rest.'", answer: "Should they rest?" },
      { prompt: "Make it a question: 'You should drink some water.'", answer: "Should you drink some water?" },
      { prompt: "Ask someone what is wrong with them.", answer: "What's the matter?" },
      { prompt: "Ask your partner for advice about a headache.", answer: "What should I do about a headache?" },
      { prompt: "Make it a question: 'He should go to hospital.'", answer: "Should he go to hospital?" },
      { prompt: "Ask your partner for advice: eat more fruit", answer: "Should I eat more fruit?", choices: ["Should I eat more fruit?", "Do I should eat more fruit?", "Should I to eat more fruit?"] },
      { prompt: "Make it a question: 'She should stay at home.'", answer: "Should she stay at home?" },
      { prompt: "Ask your partner what's wrong with their brother.", answer: "What's the matter with your brother?" },
      { prompt: "Make it a question: 'They should go to bed early.'", answer: "Should they go to bed early?" },
      { prompt: "Ask your partner for advice about a cold.", answer: "What should I do about a cold?" },
      { prompt: "Make it a question: 'I should take some medicine.'", answer: "Should I take some medicine?" }
    ]
  },
  'comparatives-superlatives': {
    HOOP_QUESTIONS: [
      { prompt: "Make it a question: 'Everest is the tallest mountain.'", answer: "Is Everest the tallest mountain?" },
      { prompt: "Make it a question: 'She is the best student.'", answer: "Is she the best student?" },
      { prompt: "Make a question: who / tall / person / in the class", answer: "Who is the tallest person in the class?", choices: ["Who is the tallest person in the class?", "Who is the taller person in the class?", "Who is the most tall person in the class?"] },
      { prompt: "Make a question: which / big / city / in your country", answer: "Which is the biggest city in your country?", choices: ["Which is the biggest city in your country?", "Which is the bigest city in your country?", "Which is the most big city in your country?"] },
      { prompt: "Make it a question: 'That was the worst film.'", answer: "Was that the worst film?" },
      { prompt: "Make it a question: 'Gold is more expensive than silver.'", answer: "Is gold more expensive than silver?" },
      { prompt: "Ask your partner the most beautiful place they know.", answer: "What is the most beautiful place you know?" },
      { prompt: "Make it a question: 'This is the easiest exercise.'", answer: "Is this the easiest exercise?" },
      { prompt: "Make a question: who / fast / runner / in the school", answer: "Who is the fastest runner in the school?", choices: ["Who is the fastest runner in the school?", "Who is the most fast runner in the school?", "Who is faster runner in the school?"] },
      { prompt: "Make it a question: 'July is hotter than May.'", answer: "Is July hotter than May?" },
      { prompt: "Make it a question: 'The Nile is the longest river.'", answer: "Is the Nile the longest river?" },
      { prompt: "Make a question for your partner: who / old / person / in your family", answer: "Who is the oldest person in your family?", choices: ["Who is the oldest person in your family?", "Who is the older person in your family?", "Who is the most old person in your family?"] },
      { prompt: "Make it a question: 'A cheetah is faster than a lion.'", answer: "Is a cheetah faster than a lion?" },
      { prompt: "Make a question: what / good / film", answer: "What is the best film?", choices: ["What is the best film?", "What is the goodest film?", "What is the most good film?"] },
      { prompt: "Make it a question: 'They were the happiest children.'", answer: "Were they the happiest children?" }
    ]
  },
  'will-wont': {
    HOOP_QUESTIONS: [
      { prompt: "Make it a question: 'It will rain tomorrow.'", answer: "Will it rain tomorrow?" },
      { prompt: "Make it a question: 'She will help me.'", answer: "Will she help me?" },
      { prompt: "Make it a question: 'They will come to the party.'", answer: "Will they come to the party?" },
      { prompt: "Ask your partner what they will do at the weekend.", answer: "What will you do at the weekend?" },
      { prompt: "Make it a question: 'He will be late.'", answer: "Will he be late?" },
      { prompt: "Ask your partner where they will be in ten years.", answer: "Where will you be in ten years?" },
      { prompt: "Make it a question: 'We will need our coats.'", answer: "Will we need our coats?" },
      { prompt: "Ask if the shop will open on Sunday.", answer: "Will the shop open on Sunday?" },
      { prompt: "Make it a question: 'You will like this film.'", answer: "Will you like this film?" },
      { prompt: "Make a question with will: who / win / the match", answer: "Who will win the match?", choices: ["Who will win the match?", "Who will wins the match?", "Who wills win the match?"] },
      { prompt: "Make it a question: 'They will win the match.'", answer: "Will they win the match?" },
      { prompt: "Ask your partner what they will eat tonight.", answer: "What will you eat tonight?" },
      { prompt: "Make it a question: 'It will be cold.'", answer: "Will it be cold?" },
      { prompt: "Ask when the bus will arrive.", answer: "When will the bus arrive?" },
      { prompt: "Make it a question: 'Your sister will call me.'", answer: "Will your sister call me?" }
    ]
  },
  'present-perfect': {
    HOOP_QUESTIONS: [
      { prompt: "Make it a question: 'You have been to Japan.'", answer: "Have you been to Japan?" },
      { prompt: "Make it a question: 'She has finished her homework.'", answer: "Has she finished her homework?" },
      { prompt: "Ask your partner if they have ever ridden a horse.", answer: "Have you ever ridden a horse?" },
      { prompt: "Make it a question: 'They have eaten lunch.'", answer: "Have they eaten lunch?" },
      { prompt: "Ask if the bus has arrived.", answer: "Has the bus arrived?" },
      { prompt: "Make it a question: 'He has lost his keys.'", answer: "Has he lost his keys?" },
      { prompt: "Ask your partner how many countries they have visited.", answer: "How many countries have you visited?" },
      { prompt: "Make it a question: 'We have met before.'", answer: "Have we met before?" },
      { prompt: "Ask your partner if they have ever eaten sushi.", answer: "Have you ever eaten sushi?" },
      { prompt: "Make it a question: 'It has stopped raining.'", answer: "Has it stopped raining?" },
      { prompt: "Make it a question: 'She has been to Paris.'", answer: "Has she been to Paris?" },
      { prompt: "Ask your partner if they have ever seen snow.", answer: "Have you ever seen snow?" },
      { prompt: "Make it a question: 'They have bought a dog.'", answer: "Have they bought a dog?" },
      { prompt: "Ask your partner if they have done their homework.", answer: "Have you done your homework?" },
      { prompt: "Make it a question: 'The film has started.'", answer: "Has the film started?" }
    ]
  },
  'amusement-park': {
    HOOP_QUESTIONS: [
      { prompt: "Ask your partner what they did at the amusement park.", answer: "What did you do at the amusement park?" },
      { prompt: "Ask your partner about the roller coaster.", answer: "How was the roller coaster?" },
      { prompt: "Make it a question: 'You watched a 3D film.'", answer: "Did you watch a 3D film?" },
      { prompt: "Make it a question: 'She went on the roller coaster.'", answer: "Did she go on the roller coaster?" },
      { prompt: "Ask your partner how they felt in the haunted house.", answer: "How did you feel in the haunted house?" },
      { prompt: "Make it a question: 'They saw a parade.'", answer: "Did they see a parade?" },
      { prompt: "Ask your partner about the 3D film.", answer: "How was the 3D film?" },
      { prompt: "Make it a question: 'He rode the merry-go-round.'", answer: "Did he ride the merry-go-round?" },
      { prompt: "Ask your partner what they ate at the park.", answer: "What did you eat at the park?" },
      { prompt: "Ask your partner which attraction they visited first.", answer: "Which attraction did you visit first?" },
      { prompt: "Make it a question: 'You bought a souvenir.'", answer: "Did you buy a souvenir?" },
      { prompt: "Ask your partner how the parade was.", answer: "How was the parade?" },
      { prompt: "Make it a question: 'They ate candy floss.'", answer: "Did they eat candy floss?" },
      { prompt: "Ask your partner how they felt on the roller coaster.", answer: "How did you feel on the roller coaster?" },
      { prompt: "Make it a question: 'She won a prize.'", answer: "Did she win a prize?" }
    ]
  },
  'party-fun': {
    HOOP_QUESTIONS: [
      { prompt: "Ask your partner what they will do for the party.", answer: "What will you do for the party?" },
      { prompt: "Make a question with will: who / set / the table", answer: "Who will set the table?", choices: ["Who will set the table?", "Who will sets the table?", "Will who set the table?"] },
      { prompt: "Make it a question: 'You will bring games.'", answer: "Will you bring games?" },
      { prompt: "Make it a question: 'He will choose the music.'", answer: "Will he choose the music?" },
      { prompt: "Ben will serve the pizza. Ask the question: '___ will serve the pizza?'", answer: "Who", choices: ["Who", "What", "Where"] },
      { prompt: "Make it a question: 'Rosa will bake biscuits.'", answer: "Will Rosa bake biscuits?" },
      { prompt: "Make a question with will: who / blow up / the balloons", answer: "Who will blow up the balloons?", choices: ["Who will blow up the balloons?", "Who will blows up the balloons?", "Will who blow up the balloons?"] },
      { prompt: "Make it a question: 'They will hang up the decorations.'", answer: "Will they hang up the decorations?" },
      { prompt: "Ask your partner what Tom will do for the party.", answer: "What will Tom do for the party?" },
      { prompt: "Make it a question: 'She will set up the games.'", answer: "Will she set up the games?" },
      { prompt: "The answer is 'Rosa will.' What is the question? (bake biscuits)", answer: "Who will bake biscuits?", choices: ["Who will bake biscuits?", "What will Rosa bake?", "Will Rosa bake biscuits?"] },
      { prompt: "Make it a question: 'Ann will buy balloons.'", answer: "Will Ann buy balloons?" },
      { prompt: "The answer is 'Tom will.' What is the question? (draw the posters)", answer: "Who will draw the posters?", choices: ["Who will draw the posters?", "What will Tom draw?", "Will Tom draw the posters?"] },
      { prompt: "Make it a question: 'We will order pizza.'", answer: "Will we order pizza?" },
      { prompt: "Ask your partner if they will play the music.", answer: "Will you play the music?" }
    ]
  },
  'at-school': {
    HOOP_QUESTIONS: [
      { prompt: "Ask your partner what they have got.", answer: "What have you got?" },
      { prompt: "Ask what Mia has got.", answer: "What has Mia got?" },
      { prompt: "Ask your partner what they want for lunch.", answer: "What do you want?" },
      { prompt: "Ask what he wants.", answer: "What does he want?" },
      { prompt: "Ask what she has got.", answer: "What has she got?" },
      { prompt: "Ask what Tom wants.", answer: "What does Tom want?" },
      { prompt: "Ask what they have got.", answer: "What have they got?" },
      { prompt: "Ask what your friends want.", answer: "What do your friends want?" },
      { prompt: "Tell your partner you have a paintbrush.", answer: "I've got a paintbrush." },
      { prompt: "Make a sentence about you: want / soup and juice", answer: "I want soup and juice.", choices: ["I want soup and juice.", "I wants soup and juice.", "I am want soup and juice."] },
      { prompt: "Ask what your teacher has got.", answer: "What has your teacher got?" },
      { prompt: "Ask what they want.", answer: "What do they want?" },
      { prompt: "Tell your partner you have got a stapler.", answer: "I've got a stapler." },
      { prompt: "Ask what Mia wants.", answer: "What does Mia want?" },
      { prompt: "Make a sentence: Tom / want / fish", answer: "Tom wants fish.", choices: ["Tom wants fish.", "Tom want fish.", "Tom is want fish."] }
    ]
  },
  'months-weather': {
    HOOP_QUESTIONS: [
      { prompt: "Ask your partner about their birthday.", answer: "When's your birthday?" },
      { prompt: "Ask about the weather today.", answer: "What's the weather like today?" },
      { prompt: "Ask your partner about their favourite season.", answer: "What's your favourite season?" },
      { prompt: "Ask which month it is.", answer: "What month is it?" },
      { prompt: "Ask about the date today.", answer: "What's the date today?" },
      { prompt: "Say when your birthday is: March", answer: "My birthday is in March.", choices: ["My birthday is in March.", "My birthday is on March.", "My birthday is at March."] },
      { prompt: "Tell your partner it is raining.", answer: "It's rainy." },
      { prompt: "Make a question: weather / like / summer", answer: "What's the weather like in summer?", choices: ["What's the weather like in summer?", "What's the weather like on summer?", "How's the weather like in summer?"] },
      { prompt: "Tell your partner it's the 3rd of April today.", answer: "It's the third of April." },
      { prompt: "Ask when Ana's birthday is.", answer: "When's Ana's birthday?" },
      { prompt: "Ask your partner about the weather in winter. Use like.", answer: "What's the weather like in winter?", choices: ["What's the weather like in winter?", "What's the weather like on winter?", "How's the weather like in winter?"] },
      { prompt: "Tell your partner your birthday is on the 8th of May.", answer: "My birthday is on the eighth of May." },
      { prompt: "Ask your partner when their mum's birthday is.", answer: "When's your mum's birthday?" },
      { prompt: "Say what the weather is like today: cold + windy", answer: "It's cold and windy today.", choices: ["It's cold and windy today.", "It's cold and wind today.", "Is cold and windy today."] },
      { prompt: "Ask which season it is.", answer: "What season is it?" }
    ]
  },
  'food-drink': {
    HOOP_QUESTIONS: [
      { prompt: "Ask the waiter for a chicken sandwich.", answer: "Can I have a chicken sandwich, please?" },
      { prompt: "You're the waiter. Ask if the customer is ready.", answer: "Are you ready to order?" },
      { prompt: "You're the waiter. Ask about drinks.", answer: "What would you like to drink?" },
      { prompt: "Ask if there is any bread.", answer: "Is there any bread?" },
      { prompt: "Ask if there are any cookies.", answer: "Are there any cookies?" },
      { prompt: "Order a cheese pizza with 'I'll have'.", answer: "I'll have a cheese pizza, please." },
      { prompt: "Order water with 'I'd like'.", answer: "I'd like water, please." },
      { prompt: "You're the waiter. Say hello and offer help.", answer: "Hi. Can I help you?" },
      { prompt: "Make it negative: 'There is some milk.'", answer: "There isn't any milk.", choices: ["There isn't any milk.", "There isn't some milk.", "There aren't any milk."] },
      { prompt: "Make it positive: 'There aren't any apples.'", answer: "There are some apples.", choices: ["There are some apples.", "There are any apples.", "There is some apples."] },
      { prompt: "Ask if there is any rice.", answer: "Is there any rice?" },
      { prompt: "Ask if there are any bananas.", answer: "Are there any bananas?" },
      { prompt: "Order soup with 'Can I have'.", answer: "Can I have some soup, please?" },
      { prompt: "Make it negative: 'There are some eggs.'", answer: "There aren't any eggs.", choices: ["There aren't any eggs.", "There aren't some eggs.", "There isn't any eggs."] },
      { prompt: "You're the customer. Order juice with 'I'll have'.", answer: "I'll have some juice, please." }
    ]
  },
  'at-the-buffet': {
    HOOP_QUESTIONS: [
      { prompt: "Ask your partner what they had for breakfast.", answer: "What did you have for breakfast?" },
      { prompt: "Ask your partner what they had for lunch.", answer: "What did you have for lunch?" },
      { prompt: "Ask how the fruit salad tasted.", answer: "How did the fruit salad taste?" },
      { prompt: "Ask how the chicken wings tasted.", answer: "How did the chicken wings taste?" },
      { prompt: "Make it a question: 'You had cereal.'", answer: "Did you have cereal?" },
      { prompt: "Ask what Tom had for dinner.", answer: "What did Tom have for dinner?" },
      { prompt: "Say it about yesterday: 'I have scrambled eggs for breakfast.'", answer: "I had scrambled eggs for breakfast.", choices: ["I had scrambled eggs for breakfast.", "I haved scrambled eggs for breakfast.", "I has scrambled eggs for breakfast."] },
      { prompt: "Say it about yesterday: 'The lemonade tastes sweet.'", answer: "The lemonade tasted sweet.", choices: ["The lemonade tasted sweet.", "The lemonade tasted sweetly.", "The lemonade was tasted sweet."] },
      { prompt: "Ask how the tuna sandwiches tasted.", answer: "How did the tuna sandwiches taste?" },
      { prompt: "Make it a question: 'She had fried rice.'", answer: "Did she have fried rice?" },
      { prompt: "Ask what your partner had to drink.", answer: "What did you have to drink?" },
      { prompt: "Make a sentence about yesterday: the chicken wings / taste / spicy", answer: "The chicken wings tasted spicy.", choices: ["The chicken wings tasted spicy.", "The chicken wings taste spicy yesterday.", "The chicken wings was tasted spicy."] },
      { prompt: "Ask how the grapefruit juice tasted.", answer: "How did the grapefruit juice taste?" },
      { prompt: "Make it a question: 'They had fruit salad.'", answer: "Did they have fruit salad?" },
      { prompt: "Ask what Mia had for lunch.", answer: "What did Mia have for lunch?" }
    ]
  },
  'at-the-market': {
    HOOP_QUESTIONS: [
      { prompt: "Ask your partner if they have got any grapes.", answer: "Have you got any grapes?" },
      { prompt: "Ask if he has got any milk.", answer: "Has he got any milk?" },
      { prompt: "Ask what she has got.", answer: "What has she got?" },
      { prompt: "Make it a question: 'She's got some cheese.'", answer: "Has she got any cheese?" },
      { prompt: "Make it positive: 'I haven't got any lemons.'", answer: "I've got some lemons.", choices: ["I've got some lemons.", "I've got any lemons.", "I've some got lemons."] },
      { prompt: "Make it negative: 'He has got some mushrooms.'", answer: "He hasn't got any mushrooms.", choices: ["He hasn't got any mushrooms.", "He hasn't got some mushrooms.", "He haven't got any mushrooms."] },
      { prompt: "Make it a question: 'They've got some pumpkins.'", answer: "Have they got any pumpkins?" },
      { prompt: "Ask the farmer if he has got any watermelons.", answer: "Have you got any watermelons?" },
      { prompt: "Ask what Tom has got.", answer: "What has Tom got?" },
      { prompt: "Make it a question: 'You've got some beef.'", answer: "Have you got any beef?" },
      { prompt: "Ask your partner if their mum has got any butter.", answer: "Has your mum got any butter?" },
      { prompt: "Make it positive: 'She hasn't got any yoghurt.'", answer: "She's got some yoghurt.", choices: ["She's got some yoghurt.", "She's got any yoghurt.", "She've got some yoghurt."] },
      { prompt: "Make it a question: 'He's got some cucumbers.'", answer: "Has he got any cucumbers?" },
      { prompt: "Ask what they have got.", answer: "What have they got?" },
      { prompt: "Ask if she has got any lamb.", answer: "Has she got any lamb?" }
    ]
  },

  'misunderstood-animals': {
    HOOP_QUESTIONS: [
      { prompt: "Which word means 'very important'?", answer: "crucial" },
      { prompt: "Which word means 'very, very dirty'?", answer: "filthy" },
      { prompt: "Which word means 'ready to attack or fight'?", answer: "aggressive" },
      { prompt: "Which word means 'good for you, or helpful'?", answer: "beneficial" },
      { prompt: "Which word means 'false'?", answer: "untrue" },
      { prompt: "Which word means 'wet and slippery'?", answer: "slimy" },
      { prompt: "Which word means 'tiny living things that make you ill'?", answer: "germs" },
      { prompt: "Which word means 'a wrong idea that many people believe'?", answer: "misconception" },
      { prompt: "Which word means 'an animal that people don't want in their home'?", answer: "pest" },
      { prompt: "Which word means 'not liked by many people'?", answer: "unpopular" },
      { prompt: "Which word means 'to break down slowly, like old fruit'?", answer: "decay" },
      { prompt: "Which word means 'the poison in a snake's bite'?", answer: "venom" },
      { prompt: "Which word means 'a long, sharp tooth'?", answer: "fang" },
      { prompt: "Which word means 'it can kill you'?", answer: "lethal" },
      { prompt: "Which word means 'so horrible it makes you feel sick'?", answer: "disgusting" }
    ]
  },

  'hello-abc': {
    HOOP_QUESTIONS: [
      { prompt: "Say hello!", answer: "Hello!",
        scene: {"bg":"plain","bgOpts":{"color":"#E8F8E4"},"items":[["person",200,262,2.2,{"shirt":"#FFC93C","hairStyle":"curly","hair":"#2B2B2B","skin":"#8A5A38","face":"happy","arms":"wave"}],["label",200,296,1,{"text":"Nick","size":18}]]} },
      { prompt: "Ask his name.", answer: "What's your name?",
        scene: {"bg":"plain","bgOpts":{"color":"#FFEFDF"},"items":[["person",200,262,2.2,{"face":"think","arms":"down","shirt":"#3D7BFF"}],["question",290,110,1.4,{}]]} },
      { prompt: "She is Amy. What does she say?", answer: "My name is Amy.",
        scene: {"bg":"plain","bgOpts":{"color":"#E4F3FF"},"items":[["person",200,262,2.2,{"shirt":"#FF6FB5","dress":true,"hairStyle":"long","hair":"#E8C15A","face":"happy","arms":"wave"}],["label",200,296,1,{"text":"Amy","size":18}]]} },
      { prompt: "He is Nick. What does he say?", answer: "My name is Nick.",
        scene: {"bg":"plain","bgOpts":{"color":"#E4F3FF"},"items":[["person",200,262,2.2,{"shirt":"#FFC93C","hairStyle":"curly","hair":"#2B2B2B","skin":"#8A5A38","face":"happy","arms":"wave"}],["label",200,296,1,{"text":"Nick","size":18}]]} },
      { prompt: "He is Tom. What does he say?", answer: "My name is Tom.",
        scene: {"bg":"plain","bgOpts":{"color":"#E8F8E4"},"items":[["person",200,262,2.2,{"face":"happy","arms":"wave","shirt":"#2EC27E","hairStyle":"spiky","hair":"#C8642A"}],["label",200,296,1,{"text":"Tom","size":18}]]} },
      { prompt: "She is Mia. What does she say?", answer: "My name is Mia.",
        scene: {"bg":"plain","bgOpts":{"color":"#F0EAFF"},"items":[["person",200,262,2.2,{"face":"happy","arms":"wave","shirt":"#8E5CF5","dress":true,"hairStyle":"bunches","hair":"#2B2B2B"}],["label",200,296,1,{"text":"Mia","size":18}]]} },
      { prompt: "Say hello to Amy!", answer: "Hello, Amy!",
        scene: {"bg":"plain","bgOpts":{"color":"#FFE9F0"},"items":[["person",200,262,2.2,{"shirt":"#FF6FB5","dress":true,"hairStyle":"long","hair":"#E8C15A","face":"happy","arms":"wave"}],["label",200,296,1,{"text":"Amy","size":18}]]} },
      { prompt: "Say hello to Nick!", answer: "Hello, Nick!",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["person",200,262,2.2,{"shirt":"#FFC93C","hairStyle":"curly","hair":"#2B2B2B","skin":"#8A5A38","face":"happy","arms":"wave"}],["label",200,296,1,{"text":"Nick","size":18}]]} },
      { prompt: "Tell me your name!", answer: "My name is ___." },
      { prompt: "Say goodbye!", answer: "Goodbye!",
        scene: {"bg":"plain","bgOpts":{"color":"#FFEFDF"},"items":[["person",200,262,2.2,{"face":"happy","arms":"wave","shirt":"#8E5CF5","dress":true,"hairStyle":"bunches","hair":"#2B2B2B"}],["label",200,296,1,{"text":"Mia","size":18}],["bubble",300,70,1,{"text":"Bye!","size":16}]]} },
      { prompt: "The teacher says 'Hello!' What do you say?", answer: "Hello!" },
      { prompt: "Nick asks 'What's your name?' What does Amy say?", answer: "My name is Amy." },
      { prompt: "Say hello to your teacher!", answer: "Hello, teacher!" },
      { prompt: "She is Sara. What does she say?", answer: "My name is Sara.",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["person",200,262,2.2,{"face":"happy","arms":"wave","shirt":"#FFC93C","dress":true,"hairStyle":"pony","hair":"#5B3A29"}],["label",200,296,1,{"text":"Sara","size":18}]]} },
      { prompt: "He is Ben. What does he say?", answer: "My name is Ben.",
        scene: {"bg":"plain","bgOpts":{"color":"#E4F3FF"},"items":[["person",200,262,2.2,{"face":"happy","arms":"wave","shirt":"#E84A4A","hair":"#E8C15A"}],["label",200,296,1,{"text":"Ben","size":18}]]} }
    ]
  },

  'chores-1': {
    HOOP_QUESTIONS: [
      { prompt: "Ask your partner what they have to do after school.", answer: "What do you have to do after school?" },
      { prompt: "Ask what Mia has to do.", answer: "What does Mia have to do?" },
      { prompt: "Ask what he has to do.", answer: "What does he have to do?" },
      { prompt: "Make a sentence about you with have to: do / homework", answer: "I have to do my homework.", choices: ["I have to do my homework.", "I has to do my homework.", "I have do my homework."] },
      { prompt: "Ask what they have to do.", answer: "What do they have to do?" },
      { prompt: "Make a sentence with have to: Tom / go to the dentist", answer: "Tom has to go to the dentist.", choices: ["Tom has to go to the dentist.", "Tom have to go to the dentist.", "Tom has go to the dentist."] },
      { prompt: "Ask what your partner's sister has to do.", answer: "What does your sister have to do?" },
      { prompt: "Make a sentence about you with have to: feed / dog", answer: "I have to feed my dog.", choices: ["I have to feed my dog.", "I has to feed my dog.", "I have to feeding my dog."] },
      { prompt: "Ask what Ben has to do on Monday.", answer: "What does Ben have to do on Monday?" },
      { prompt: "Make a sentence with have to: Lily / water the plants", answer: "Lily has to water the plants.", choices: ["Lily has to water the plants.", "Lily have to water the plants.", "Lily has to waters the plants."] },
      { prompt: "Ask what your teacher has to do after school.", answer: "What does your teacher have to do after school?" },
      { prompt: "Make a sentence about you with have to: write / an email", answer: "I have to write an email.", choices: ["I have to write an email.", "I has to write an email.", "I have to writing an email."] },
      { prompt: "Ask what your friends have to do.", answer: "What do your friends have to do?" },
      { prompt: "Make a sentence with have to: Mia / go to her guitar lesson", answer: "Mia has to go to her guitar lesson.", choices: ["Mia has to go to her guitar lesson.", "Mia have to go to her guitar lesson.", "Mia has go to her guitar lesson."] },
      { prompt: "Ask what she has to do at home.", answer: "What does she have to do at home?" }
    ]
  }
};

export const HOOP_QUESTIONS = [];

export function applyLesson(id){
  const data = LESSON_CONTENT[id] || LESSON_CONTENT.comparatives;
  HOOP_QUESTIONS.length = 0;
  HOOP_QUESTIONS.push(...data.HOOP_QUESTIONS);
}
applyLesson('comparatives');
