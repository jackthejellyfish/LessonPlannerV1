/* =========================================================
   LESSON CONTENT — Stage 15 (Fruit Ninja)
========================================================= */
const LESSON_CONTENT = {
  comparatives: {
    FRUIT_QUESTIONS: [
      { prompt: "What is the comparative of 'happy'?", answer: "happier" },
      { prompt: "What is the comparative of 'wide'?", answer: "wider" },
      { prompt: "What is the comparative of 'expensive'?", answer: "more expensive" },
      { prompt: "What is the comparative of 'hot'?", answer: "hotter" },
      { prompt: "What is the comparative of 'young'?", answer: "younger" },
      { prompt: "What is the comparative of 'careful'?", answer: "more careful" },
      { prompt: "What is the comparative of 'good'? (it's irregular!)", answer: "better" },
      { prompt: "What is the comparative of 'thin'?", answer: "thinner" },
      { prompt: "What is the comparative of 'interesting'?", answer: "more interesting" },
      { prompt: "What is the comparative of 'bad'? (it's irregular!)", answer: "worse" },
      { prompt: "What is the comparative of 'sweet'?", answer: "sweeter" },
      { prompt: "What is the comparative of 'late'?", answer: "later" },
      { prompt: "What is the comparative of 'healthy'?", answer: "healthier" },
      { prompt: "What is the comparative of 'wet'?", answer: "wetter" },
      { prompt: "What is the comparative of 'boring'?", answer: "more boring" }
    ]
  },
  health: {
    FRUIT_QUESTIONS: [
      { prompt: "I've got a headache.", answer: "I should take some medicine." },
      { prompt: "He's got a fever.", answer: "He should stay in bed." },
      { prompt: "She's got a runny nose.", answer: "She should blow her nose." },
      { prompt: "I've got a toothache.", answer: "I should see a dentist." },
      { prompt: "We've got a stomach ache.", answer: "We should see a doctor." },
      { prompt: "They've got a sore throat.", answer: "They should drink some hot tea." },
      { prompt: "He's got sunburn.", answer: "He should put on some cream." },
      { prompt: "I've got hiccups.", answer: "I should drink some water." },
      { prompt: "She's got a cough.", answer: "She should drink some water." },
      { prompt: "You're tired.", answer: "You should get some sleep." },
      { prompt: "He's got a toothache.", answer: "He should see a dentist." },
      { prompt: "She's got a backache.", answer: "She should rest." },
      { prompt: "You've got a cold.", answer: "You should stay in bed." },
      { prompt: "We've got runny noses.", answer: "We should blow our noses." },
      { prompt: "He's got an earache.", answer: "He should see a doctor." }
    ]
  },
  'comparatives-superlatives': {
    FRUIT_QUESTIONS: [
      { prompt: "'good' \u2014 give BOTH forms.", answer: "better / the best" },
      { prompt: "'bad' \u2014 give BOTH forms.", answer: "worse / the worst" },
      { prompt: "'far' \u2014 give BOTH forms.", answer: "farther / the farthest" },
      { prompt: "'little' \u2014 give BOTH forms.", answer: "less / the least" },
      { prompt: "'many' \u2014 give BOTH forms.", answer: "more / the most" },
      { prompt: "'beautiful' \u2014 give BOTH forms.", answer: "more beautiful / the most beautiful" },
      { prompt: "'famous' \u2014 give BOTH forms.", answer: "more famous / the most famous" },
      { prompt: "'crowded' \u2014 give BOTH forms.", answer: "more crowded / the most crowded" },
      { prompt: "'thin' \u2014 give BOTH forms.", answer: "thinner / the thinnest" },
      { prompt: "'pretty' \u2014 give BOTH forms.", answer: "prettier / the prettiest" },
      { prompt: "'big' — give BOTH forms.", answer: "bigger / the biggest" },
      { prompt: "'happy' — give BOTH forms.", answer: "happier / the happiest" },
      { prompt: "'expensive' — give BOTH forms.", answer: "more expensive / the most expensive" },
      { prompt: "'nice' — give BOTH forms.", answer: "nicer / the nicest" },
      { prompt: "'hot' — give BOTH forms.", answer: "hotter / the hottest" }
    ]
  },
  'will-wont': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'I will to go home.'", answer: "No \u2014 'I will go home.' (no 'to')" },
      { prompt: "Is this correct? 'She wills come later.'", answer: "No \u2014 'She will come later.' (no -s)" },
      { prompt: "Is this correct? 'They don't will help.'", answer: "No \u2014 'They won't help.'" },
      { prompt: "Is this correct? 'Will you to help me?'", answer: "No \u2014 'Will you help me?'" },
      { prompt: "Is this correct? 'He will be late.'", answer: "Yes \u2014 that's correct!" },
      { prompt: "Is this correct? 'I amn't will go.'", answer: "No \u2014 'I won't go.'" },
      { prompt: "Is this correct? 'It will rains tomorrow.'", answer: "No \u2014 'It will rain tomorrow.'" },
      { prompt: "Is this correct? 'We won't forget.'", answer: "Yes \u2014 that's correct!" },
      { prompt: "Is this correct? 'Do you will come?'", answer: "No \u2014 'Will you come?'" },
      { prompt: "Is this correct? 'She'll be here soon.'", answer: "Yes \u2014 that's correct!" },
      { prompt: "Is this correct? 'He won't be late.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'I will helps you.'", answer: "No — 'I will help you.'" },
      { prompt: "Is this correct? 'They'll come tomorrow.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'We willn't go.'", answer: "No — 'We won't go.'" },
      { prompt: "Is this correct? 'Will she comes to the party?'", answer: "No — 'Will she come to the party?'" }
    ]
  },
  'present-perfect': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'I have went to Japan.'", answer: "No \u2014 'I have gone to Japan.'" },
      { prompt: "Is this correct? 'She have finished.'", answer: "No \u2014 'She has finished.'" },
      { prompt: "Is this correct? 'They has eaten.'", answer: "No \u2014 'They have eaten.'" },
      { prompt: "Is this correct? 'He has broke his arm.'", answer: "No \u2014 'He has broken his arm.'" },
      { prompt: "Is this correct? 'We have seen that film.'", answer: "Yes \u2014 that's correct!" },
      { prompt: "Is this correct? 'I haven't did my homework.'", answer: "No \u2014 'I haven't done my homework.'" },
      { prompt: "Is this correct? 'Have you ever ride a horse?'", answer: "No \u2014 'Have you ever ridden a horse?'" },
      { prompt: "Is this correct? 'She hasn't been to Paris.'", answer: "Yes \u2014 that's correct!" },
      { prompt: "Is this correct? 'It has stopped raining.'", answer: "Yes \u2014 that's correct!" },
      { prompt: "Is this correct? 'I have buyed a new bike.'", answer: "No \u2014 'I have bought a new bike.'" },
      { prompt: "Is this correct? 'I have eaten breakfast.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'He has wrote a story.'", answer: "No — 'He has written a story.'" },
      { prompt: "Is this correct? 'Have she finished?'", answer: "No — 'Has she finished?'" },
      { prompt: "Is this correct? 'They have flown to Paris.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'We has seen a whale.'", answer: "No — 'We have seen a whale.'" }
    ]
  },
  'amusement-park': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'I goed on a roller coaster.'", answer: "No — 'I went on a roller coaster.'" },
      { prompt: "Is this correct? 'She watched a 3D film.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'We seed a parade.'", answer: "No — 'We saw a parade.'" },
      { prompt: "Is this correct? 'The roller coaster was excited.'", answer: "No — 'The roller coaster was exciting.'" },
      { prompt: "Is this correct? 'I was boring at the parade.'", answer: "No — 'I was bored at the parade.'" },
      { prompt: "Is this correct? 'He rided the merry-go-round.'", answer: "No — 'He rode the merry-go-round.'" },
      { prompt: "Is this correct? 'The haunted house was scary.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'They visitted a petting zoo.'", answer: "No — 'They visited a petting zoo.'" },
      { prompt: "Is this correct? 'We were amazed by the film.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'I was scaring in the haunted house.'", answer: "No — 'I was scared in the haunted house.'" },
      { prompt: "Is this correct? 'We buyed a souvenir.'", answer: "No — 'We bought a souvenir.'" },
      { prompt: "Is this correct? 'The fireworks were amazing.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'I was exciting on the ride.'", answer: "No — 'I was excited on the ride.'" },
      { prompt: "Is this correct? 'She eated candy floss.'", answer: "No — 'She ate candy floss.'" },
      { prompt: "Is this correct? 'They took lots of photos.'", answer: "Yes — that's correct!" }
    ]
  },
  'party-fun': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'I will bakes biscuits.'", answer: "No — 'I will bake biscuits.'" },
      { prompt: "Is this correct? 'Who will set the table?'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'She will to buy balloons.'", answer: "No — 'She will buy balloons.'" },
      { prompt: "Is this correct? 'Will you bring games? — Yes, I won't.'", answer: "No — 'Yes, I will.'" },
      { prompt: "Is this correct? 'He'll draw posters.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'They willn't order pizza.'", answer: "No — 'They won't order pizza.'" },
      { prompt: "Is this correct? 'Will he choose music? — No, he won't.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'What you will do for the party?'", answer: "No — 'What will you do for the party?'" },
      { prompt: "Is this correct? 'Dave will playing the music.'", answer: "No — 'Dave will play the music.'" },
      { prompt: "Is this correct? 'Will you blow up the balloons? — Yes, I'll.'", answer: "No — 'Yes, I will.' (never I'll at the end)" },
      { prompt: "Is this correct? 'Who will play the music?'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'She won't draws the posters.'", answer: "No — 'She won't draw the posters.'" },
      { prompt: "Is this correct? 'Will they bring games? — Yes, they will.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Tom wills order pizza.'", answer: "No — 'Tom will order pizza.'" },
      { prompt: "Is this correct? 'Who will sets the table?'", answer: "No — 'Who will set the table?'" }
    ]
  },
  'at-school': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'I've got a stapler.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'She have got a paintbrush.'", answer: "No — 'She has got (She's got) a paintbrush.'" },
      { prompt: "Is this correct? 'What has you got?'", answer: "No — 'What have you got?'" },
      { prompt: "Is this correct? 'He's got a glue stick.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'I wants pizza.'", answer: "No — 'I want pizza.'" },
      { prompt: "Is this correct? 'She wants fish.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'What does he wants?'", answer: "No — 'What does he want?'" },
      { prompt: "Is this correct? 'What do she want?'", answer: "No — 'What does she want?'" },
      { prompt: "Is this correct? 'We've got a pencil sharpener.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'They has got a marker pen.'", answer: "No — 'They have got (They've got) a marker pen.'" },
      { prompt: "Is this correct? 'Tom want steak.'", answer: "No — 'Tom wants steak.'" },
      { prompt: "Is this correct? 'What have they got?'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'She's got a marker pen.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'What do he want?'", answer: "No — 'What does he want?'" },
      { prompt: "Is this correct? 'I has got a paintbrush.'", answer: "No — 'I have got (I've got) a paintbrush.'" }
    ]
  },
  'months-weather': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'My birthday is on May.'", answer: "No — 'My birthday is in May.'" },
      { prompt: "Is this correct? 'It's on the fifth of June.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'It's hot and snowy in summer.'", answer: "No — 'It's hot and sunny in summer.'" },
      { prompt: "Is this correct? 'Today is the twoth of March.'", answer: "No — 'the second of March.'" },
      { prompt: "Is this correct? 'What's the weather like?'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'It's sun today.'", answer: "No — 'It's sunny today.'" },
      { prompt: "Is this correct? 'My birthday is in july.'", answer: "No — July needs a capital letter." },
      { prompt: "Is this correct? 'Leaves fall in autumn.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'It's rainy and windy.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Christmas is in the 25th of December.'", answer: "No — 'on the 25th of December.'" },
      { prompt: "Is this correct? 'It's on the first of May.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'It's snow today.'", answer: "No — 'It's snowy today.'" },
      { prompt: "Is this correct? 'My birthday is in March.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Today is the threeth of May.'", answer: "No — 'the third of May.'" },
      { prompt: "Is this correct? 'We have a party in the 4th of July.'", answer: "No — 'on the 4th of July.'" }
    ]
  },
  'food-drink': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'Is there any bread?'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'There are some water.'", answer: "No — 'There's some water.'" },
      { prompt: "Is this correct? 'Is there a apple?'", answer: "No — 'Is there an apple?'" },
      { prompt: "Is this correct? 'There aren't any cookies.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Can I have some breads, please?'", answer: "No — 'Can I have some bread, please?'" },
      { prompt: "Is this correct? 'There's some juice in the fridge.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Are there any rice?'", answer: "No — 'Is there any rice?'" },
      { prompt: "Is this correct? 'I'd like water, please.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'There isn't some milk.'", answer: "No — 'There isn't any milk.'" },
      { prompt: "Is this correct? 'Are there any potatoes?'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'There's an egg in the fridge.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Are there any milk?'", answer: "No — 'Is there any milk?'" },
      { prompt: "Is this correct? 'There aren't some apples.'", answer: "No — 'There aren't any apples.'" },
      { prompt: "Is this correct? 'Can I have a water?'", answer: "No — 'Can I have some water?'" },
      { prompt: "Is this correct? 'There are some carrots.'", answer: "Yes — that's correct!" }
    ]
  },
  'at-the-buffet': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'I haved cereal for breakfast.'", answer: "No — 'I had cereal for breakfast.'" },
      { prompt: "Is this correct? 'How did the fruit salad taste?'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'The chicken wings tasted spicy.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'What did you had for lunch?'", answer: "No — 'What did you have for lunch?'" },
      { prompt: "Is this correct? 'The lemonade tasted sour.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'How did the chicken wings taste? It tasted spicy.'", answer: "No — 'They tasted spicy.'" },
      { prompt: "Is this correct? 'She had scrambled eggs.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Yesterday the fried rice taste greasy.'", answer: "No — 'Yesterday the fried rice tasted greasy.'" },
      { prompt: "Is this correct? 'How did taste the soup?'", answer: "No — 'How did the soup taste?'" },
      { prompt: "Is this correct? 'We had tuna sandwiches for lunch.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'What you had for breakfast?'", answer: "No — 'What did you have for breakfast?'" },
      { prompt: "Is this correct? 'The grapefruit juice tasted bitter.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'He has fruit salad yesterday.'", answer: "No — 'He had fruit salad yesterday.'" },
      { prompt: "Is this correct? 'How did the fruit salad taste? They tasted sweet.'", answer: "No — 'It tasted sweet.'" },
      { prompt: "Is this correct? 'I had lemonade and chicken wings.'", answer: "Yes — that's correct!" }
    ]
  },
  'at-the-market': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'He's got some grapes.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'She hasn't got some mushrooms.'", answer: "No — 'She hasn't got any mushrooms.'" },
      { prompt: "Is this correct? 'Have you got any beef? — Yes, I have.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Has he got any milk? — No, he haven't.'", answer: "No — 'No, he hasn't.'" },
      { prompt: "Is this correct? 'I've got any cheese.'", answer: "No — 'I've got some cheese.'" },
      { prompt: "Is this correct? 'Have she got any yoghurt?'", answer: "No — 'Has she got any yoghurt?'" },
      { prompt: "Is this correct? 'We haven't got any lemons.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'He's got some milks.'", answer: "No — 'He's got some milk.'" },
      { prompt: "Is this correct? 'They've got some pumpkins.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Has you got any butter?'", answer: "No — 'Have you got any butter?'" },
      { prompt: "Is this correct? 'What has she got?'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'He hasn't got any cucumbers.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'What have he got?'", answer: "No — 'What has he got?'" },
      { prompt: "Is this correct? 'Have you got any lamb? — No, I hasn't.'", answer: "No — 'No, I haven't.'" },
      { prompt: "Is this correct? 'Has she got any grape?'", answer: "No — 'Has she got any grapes?'" }
    ]
  },

  'misunderstood-animals': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'He must have saw a snake.'", answer: "No — 'He must have seen a snake.'" },
      { prompt: "Is this correct? 'It might have been a bat.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'I would love to see a seal.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Please don't make me to look!'", answer: "No — 'Please don't make me look!'" },
      { prompt: "Is this correct? 'A wasp must have stinged him.'", answer: "No — 'A wasp must have stung him.'" },
      { prompt: "Is this correct? 'Let me hold the snake.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'She decided hold the spider.'", answer: "No — 'She decided to hold the spider.'" },
      { prompt: "Is this correct? 'We heard the lion roar.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'A snake could has bitten her.'", answer: "No — 'A snake could have bitten her.'" },
      { prompt: "Is this correct? 'Bats lick blood to stay alive.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'I want see a vampire bat.'", answer: "No — 'I want to see a vampire bat.'" },
      { prompt: "Is this correct? 'He may have been scared.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'You can to touch the penguin.'", answer: "No — 'You can touch the penguin.'" },
      { prompt: "Is this correct? 'They might have ate the fish.'", answer: "No — 'They might have eaten the fish.'" },
      { prompt: "Is this correct? 'I promise to be calm.'", answer: "Yes — that's correct!" }
    ]
  },

  'hello-abc': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'It is red.'", answer: "Yes — that's correct!",
        scene: {"bg":"plain","bgOpts":{"color":"#FFE9F0"},"items":[["apple",200,292,5,{"color":"#E84A4A"}]]} },
      { prompt: "Is this correct? 'It is blue.'", answer: "No — 'It is yellow.'",
        scene: {"bg":"plain","bgOpts":{"color":"#E4F3FF"},"items":[["sun",200,239.1,2.7,{}]]} },
      { prompt: "Is this correct? 'B is for bear.'", answer: "Yes — that's correct!",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Bb","size":34}],["bear",285,263.1,2.5,{}]]} },
      { prompt: "Is this correct? 'C is for dog.'", answer: "No — 'D is for dog.'",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Dd","size":34}],["dog",275.8,272.1,2,{}]]} },
      { prompt: "Is this correct? 'Three apples.'", answer: "Yes — that's correct!",
        scene: {"bg":"plain","bgOpts":{"color":"#FFE9F0"},"items":[["apple",110,152.8,2.7,{}],["apple",290,152.8,2.7,{}],["apple",200,277.8,2.7,{}]]} },
      { prompt: "Is this correct? 'Two balloons.'", answer: "No — 'Four balloons.'",
        scene: {"bg":"plain","bgOpts":{"color":"#E4F3FF"},"items":[["balloon",65,267,2,{"color":"#FF5A8A"}],["balloon",155,267,2,{"color":"#FF5A8A"}],["balloon",245,267,2,{"color":"#FF5A8A"}],["balloon",335,267,2,{"color":"#FF5A8A"}]]} },
      { prompt: "Is this correct? 'My name is Amy.'", answer: "Yes — that's correct!",
        scene: {"bg":"plain","bgOpts":{"color":"#E4F3FF"},"items":[["person",200,262,2.2,{"shirt":"#FF6FB5","dress":true,"hairStyle":"long","hair":"#E8C15A","face":"happy","arms":"wave"}],["label",200,296,1,{"text":"Amy","size":18}]]} },
      { prompt: "Is this correct? 'It is green.'", answer: "Yes — that's correct!",
        scene: {"bg":"plain","bgOpts":{"color":"#E8F8E4"},"items":[["car",197.2,274.8,2.8,{"color":"#2EC27E"}]]} },
      { prompt: "Is this correct? 'S is for sun.'", answer: "Yes — that's correct!",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Ss","size":34}],["sun",285,244.8,1.9,{}]]} },
      { prompt: "Is this correct? 'Five stars.'", answer: "Yes — that's correct!",
        scene: {"bg":"plain","bgOpts":{"color":"#F0EAFF"},"items":[["star",80,138.7,1.7,{}],["star",200,138.7,1.7,{}],["star",320,138.7,1.7,{}],["star",140,263.7,1.7,{}],["star",260,263.7,1.7,{}]]} },
      { prompt: "Is this correct? 'It is yellow.'", answer: "No — 'It is blue.'",
        scene: {"bg":"plain","bgOpts":{"color":"#E4F3FF"},"items":[["fish",225,272,5,{"color":"#3D7BFF"}]]} },
      { prompt: "Is this correct? 'L is for lion.'", answer: "Yes — that's correct!",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Ll","size":34}],["lion",267.7,263.4,2.3,{}]]} },
      { prompt: "Is this correct? 'One car.'", answer: "No — 'Two cars.'",
        scene: {"bg":"plain","bgOpts":{"color":"#E8F8E4"},"items":[["car",198.2,143.8,1.8,{"color":"#E84A4A"}],["car",198.2,268.8,1.8,{"color":"#E84A4A"}]]} },
      { prompt: "Is this correct? 'My name is Nick.'", answer: "No — 'My name is Tom.'",
        scene: {"bg":"plain","bgOpts":{"color":"#E4F3FF"},"items":[["person",200,262,2.2,{"face":"happy","arms":"wave","shirt":"#2EC27E","hairStyle":"spiky","hair":"#C8642A"}],["label",200,296,1,{"text":"Tom","size":18}]]} },
      { prompt: "Is this correct? 'E is for egg.'", answer: "Yes — that's correct!",
        scene: {"bg":"plain","bgOpts":{"color":"#FFF4D6"},"items":[["tile",110,220,2.2,{"text":"Ee","size":34}],["egg",285,274.8,3.4,{}]]} }
    ]
  },

  'chores-1': {
    FRUIT_QUESTIONS: [
      { prompt: "Is this correct? 'I have to do my homework.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'She have to feed her dog.'", answer: "No — 'She has to feed her dog.'" },
      { prompt: "Is this correct? 'He has to goes to the dentist.'", answer: "No — 'He has to go to the dentist.'" },
      { prompt: "Is this correct? 'We have to water the plants.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'What does she has to do?'", answer: "No — 'What does she have to do?'" },
      { prompt: "Is this correct? 'What do you have to do after school?'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'Tom has to feed her dog.'", answer: "No — 'Tom has to feed his dog.'" },
      { prompt: "Is this correct? 'They has to write an email.'", answer: "No — 'They have to write an email.'" },
      { prompt: "Is this correct? 'Mia has to go to her guitar lesson.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'What do he have to do?'", answer: "No — 'What does he have to do?'" },
      { prompt: "Is this correct? 'I has to clean my room.'", answer: "No — 'I have to clean my room.'" },
      { prompt: "Is this correct? 'My sister has to wash the dishes.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'She has to writes an email.'", answer: "No — 'She has to write an email.'" },
      { prompt: "Is this correct? 'Ben has to walk his dog.'", answer: "Yes — that's correct!" },
      { prompt: "Is this correct? 'What does your brother have to do?'", answer: "Yes — that's correct!" }
    ]
  }
};

export const FRUIT_QUESTIONS = [];

export function applyLesson(id){
  const data = LESSON_CONTENT[id] || LESSON_CONTENT.comparatives;
  FRUIT_QUESTIONS.length = 0;
  FRUIT_QUESTIONS.push(...data.FRUIT_QUESTIONS);
}
applyLesson('comparatives');
