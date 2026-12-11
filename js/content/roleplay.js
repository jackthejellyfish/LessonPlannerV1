/* =========================================================
   LESSON CONTENT — Role-play: an information gap (added 2026-12-05)
   Pairs get a Student A card and a Student B card. Each card has
   things the partner needs to know, so the pair HAS to talk to finish
   the task, using the lesson's language.

   - title / scene: the situation, shown on the board and on the cards.
   - a / b: each card's role, what that student knows (`know`, said in
     the second person: "You've got…") and what they must find out
     (`find`, questions with a line to write on). Whatever one card
     asks, the other card must know.
   - together: the pair's last job, once both cards are full.
   - dialogue: the model conversation on the board, six lines, A and B
     in turn. *Stars* mark the lesson's language (highlighted). It uses
     different details from the cards, so it shows HOW to talk without
     giving the answers away.
   - phrases: useful language, shown under the dialogue and on the cards.
========================================================= */
const LESSON_CONTENT = {
  comparatives: {
    title: 'Choosing a hotel',
    scene: 'You are planning a family holiday. Each of you has read about a different hotel.',
    a: {
      role: 'You read about Sunny Hotel',
      know: ['Price: £60 a night', 'The beach: 2 km away', 'The swimming pool: big', 'The rooms: small', 'The food: good'],
      find: ['How much is Star Hotel?', 'How far is the beach?', 'Is the pool big or small?', 'Are the rooms big or small?']
    },
    b: {
      role: 'You read about Star Hotel',
      know: ['Price: £85 a night', 'The beach: 200 m away', 'The swimming pool: small', 'The rooms: big', 'The food: excellent'],
      find: ['How much is Sunny Hotel?', 'How far is the beach?', 'Is the pool big or small?', 'Are the rooms big or small?']
    },
    together: 'Choose one hotel. Say why: “Star Hotel is nearer, but Sunny Hotel is cheaper.”',
    dialogue: [
      ['A', 'How much is Green Park campsite?'],
      ['B', 'It’s 20 pounds a night. How much is Lake View?'],
      ['A', 'It’s 30 pounds. Green Park is *cheaper*.'],
      ['B', 'Yes, but Lake View is *nearer* the lake.'],
      ['A', 'OK, but Green Park has got a *bigger* playground.'],
      ['B', 'I think Lake View is *better than* Green Park.']
    ],
    phrases: ['How much is…?', 'Is it near the…?', '… is cheaper than …', '… is better than …', 'Let’s choose …, because …']
  },
  health: {
    title: 'At the doctor’s',
    scene: 'Student B feels ill and goes to see the doctor. Student A is the doctor.',
    a: {
      role: 'You are the doctor',
      know: ['A headache: take some medicine, don’t watch TV', 'A sore throat: drink hot tea, don’t eat ice cream', 'A cough: rest, don’t go swimming', 'Very tired: go to bed early'],
      find: ['What’s the matter?', 'When did it start?', 'Has the patient got a fever?']
    },
    b: {
      role: 'You are the patient',
      know: ['You’ve got a headache and a cough.', 'It started on Monday.', 'You haven’t got a fever.', 'You want to go swimming on Saturday.'],
      find: ['What should I do for my headache?', 'What should I do for my cough?', 'Should I go swimming?', 'What shouldn’t I do?']
    },
    together: 'Swap: now A is ill and B is the doctor. Then tell the class the doctor’s advice.',
    dialogue: [
      ['A', 'Hello. What’s the matter?'],
      ['B', 'I’ve got a sore throat. What *should* I do?'],
      ['A', 'Oh dear. You *should* drink some hot tea.'],
      ['B', '*Should* I eat ice cream?'],
      ['A', 'No, you *shouldn’t*. And you *should* rest.'],
      ['B', 'OK. Thank you, doctor!']
    ],
    phrases: ['What’s the matter?', 'I’ve got a…', 'You should… / You shouldn’t…', 'Should I…?', 'Yes, you should. / No, you shouldn’t.']
  },
  'comparatives-superlatives': {
    title: 'Three friends',
    scene: 'Mia, Leo and Ana are friends. Each of you knows some facts about them.',
    a: {
      role: 'You have some of the facts',
      know: ['Mia is 11 years old.', 'Leo is 152 cm tall.', 'Ana is 160 cm tall.', 'Leo’s school bag is 4 kg.', 'Ana’s school bag is 6 kg.'],
      find: ['How old is Leo?', 'How old is Ana?', 'How tall is Mia?', 'How heavy is Mia’s bag?']
    },
    b: {
      role: 'You have the other facts',
      know: ['Leo is 13 years old.', 'Ana is 12 years old.', 'Mia is 145 cm tall.', 'Mia’s school bag is 3 kg.'],
      find: ['How old is Mia?', 'How tall is Leo?', 'How tall is Ana?', 'How heavy is Leo’s bag?', 'How heavy is Ana’s bag?']
    },
    together: 'Who is the oldest? Who is the tallest? Whose bag is the heaviest? Then: who is the tallest in your family?',
    dialogue: [
      ['A', 'How old is Tom?'],
      ['B', 'He’s 10. How tall is Sue?'],
      ['A', 'She’s 150 centimetres. She’s *taller than* Tom.'],
      ['B', 'And Kim is 155. So Kim is *the tallest*!'],
      ['A', 'Yes! Whose bag is *the heaviest*?'],
      ['B', 'Tom’s bag is *heavier than* Sue’s bag. Let’s check Kim’s!']
    ],
    phrases: ['How old / tall / heavy is…?', '… is older than …', '… is the tallest.', '… is the heaviest.', 'Whose … is the …?']
  },
  'will-wont': {
    title: 'When are you free?',
    scene: 'You want to meet this weekend. Look at your diary and find a time when you are both free.',
    a: {
      role: 'Look at your weekend diary',
      know: ['Saturday morning: football practice', 'Saturday afternoon: free', 'Saturday evening: a film with your family', 'Sunday morning: free', 'Sunday afternoon: swimming lesson'],
      find: ['Saturday morning?', 'Saturday afternoon?', 'Saturday evening?', 'Sunday morning?', 'Sunday afternoon?']
    },
    b: {
      role: 'Look at your weekend diary',
      know: ['Saturday morning: free', 'Saturday afternoon: shopping with Mum', 'Saturday evening: your cousin’s birthday party', 'Sunday morning: free', 'Sunday afternoon: homework'],
      find: ['Saturday morning?', 'Saturday afternoon?', 'Saturday evening?', 'Sunday morning?', 'Sunday afternoon?']
    },
    together: 'When are you both free? What will you do together? Who will bring what?',
    dialogue: [
      ['A', 'What *will* you do on Saturday morning?'],
      ['B', '*I’ll* go to the library. What about you?'],
      ['A', '*I’ll* visit my grandma. *Will* you be free on Sunday?'],
      ['B', 'Yes, I *will*. I *won’t* be busy on Sunday.'],
      ['A', 'Great! Let’s go to the park. *I’ll* bring a ball.'],
      ['B', 'OK! *I’ll* bring some snacks.']
    ],
    phrases: ['What will you do on…?', 'I’ll… / I won’t…', 'Will you be free on…?', 'Yes, I will. / No, I won’t.', 'Let’s… I’ll bring…']
  },
  'present-perfect': {
    title: 'Meet the explorers',
    scene: 'You are two famous explorers. Interview each other about your adventures.',
    a: {
      role: 'You are Max the explorer',
      know: ['You have climbed Mount Everest.', 'You have swum with dolphins.', 'You have been to the North Pole.', 'You have never seen a snake.'],
      find: ['Have you ever been to a desert?', 'Have you ever seen a tiger?', 'Have you ever slept in a tent?', 'Have you ever eaten insects?']
    },
    b: {
      role: 'You are Zara the explorer',
      know: ['You have been to the Sahara Desert.', 'You have seen a tiger.', 'You have slept in a tent many times.', 'You have never eaten insects.'],
      find: ['Have you ever climbed a mountain?', 'Have you ever swum with dolphins?', 'Have you ever been to the North Pole?', 'Have you ever seen a snake?']
    },
    together: 'Who has had more adventures? Tell the class one thing your partner has done and one thing they have never done.',
    dialogue: [
      ['A', '*Have* you ever *been* to a jungle?'],
      ['B', 'Yes, I *have*. *I’ve been* to the Amazon.'],
      ['A', 'Wow! *Have* you ever *seen* a crocodile?'],
      ['B', 'Yes, I *have*. It was very big!'],
      ['A', '*Have* you ever *eaten* snake?'],
      ['B', 'No, I *haven’t*. *I’ve never eaten* snake!']
    ],
    phrases: ['Have you ever…?', 'Yes, I have. / No, I haven’t.', 'I’ve been to…', 'I’ve never…', 'Wow! That’s amazing!']
  },
  'amusement-park': {
    title: 'Our day at the park',
    scene: 'You both went to the amusement park yesterday, but you did different things.',
    a: {
      role: 'Look at your day at the park',
      know: ['10 o’clock: you rode the roller coaster. It was exciting!', '12 o’clock: you ate pizza. It was delicious.', '2 o’clock: you went on the ghost train. You were frightened!', '4 o’clock: you waited in a long queue. It was boring.'],
      find: ['10 o’clock: What did you do? How was it?', '12 o’clock: What did you eat?', '2 o’clock: What did you do? How did you feel?', '4 o’clock: What did you do?']
    },
    b: {
      role: 'Look at your day at the park',
      know: ['10 o’clock: you rode the big wheel. It was amazing!', '12 o’clock: you ate a hot dog and an ice cream.', '2 o’clock: you went on the water ride. You got wet and you were surprised!', '4 o’clock: you watched a parade. It was interesting.'],
      find: ['10 o’clock: What did you do? How was it?', '12 o’clock: What did you eat?', '2 o’clock: What did you do? How did you feel?', '4 o’clock: What did you do?']
    },
    together: 'Who had the better day? Why? Tell the class one exciting thing and one boring thing.',
    dialogue: [
      ['A', 'What *did* you *do* at eleven o’clock?'],
      ['B', 'I *went* on the bumper cars. It *was* really *exciting*!'],
      ['A', 'Cool! What did you eat?'],
      ['B', 'I *ate* some chips. What *did* you *do* at three o’clock?'],
      ['A', 'I *saw* a magic show. I *was amazed*!'],
      ['B', 'I *was tired* at the end, but it *was* a great day!']
    ],
    phrases: ['What did you do at…?', 'I went on… / I rode… / I ate…', 'How was it? It was exciting / boring.', 'How did you feel? I was scared / excited.', 'Were you…? Yes, I was. / No, I wasn’t.']
  },
  'party-fun': {
    title: 'Planning the party',
    scene: 'Your class is planning a party. Each of you knows who will do some of the jobs.',
    a: {
      role: 'You know four party jobs',
      know: ['Anna will make the cake.', 'Tom will blow up the balloons.', 'Lily will make a poster.', 'Tom will bring some games.'],
      find: ['Who will bring the music?', 'Who will buy the drinks?', 'Who will serve the pizza?', 'Will Sara dance?']
    },
    b: {
      role: 'You know four other jobs',
      know: ['Ben will bring the music.', 'Max will buy the drinks.', 'Sara will serve the pizza.', 'Sara will sing, but she won’t dance.'],
      find: ['Who will make the cake?', 'Who will blow up the balloons?', 'Who will make a poster?', 'Will Tom bring any games?']
    },
    together: 'Now choose a job for each of you: “I’ll… / I won’t…” Tell the class.',
    dialogue: [
      ['A', '*Who will* bring the plates?'],
      ['B', 'Mia *will*. *Who will* make the sandwiches?'],
      ['A', 'Jack *will*. He’s great at cooking.'],
      ['B', '*Will* Jack bring some cups too?'],
      ['A', 'No, he *won’t*. What *will* you do?'],
      ['B', '*I’ll* play the guitar!']
    ],
    phrases: ['Who will…?', '… will. / … won’t.', 'Will … …? Yes, he will. / No, she won’t.', 'What will you do?', 'I’ll… / I won’t…']
  },
  'at-school': {
    title: 'Bags and lunch',
    scene: 'You know about two classmates, Tom and Kate. Find out the rest from your partner.',
    a: {
      role: 'You know about Tom’s and Kate’s bags',
      know: ['Tom has got two pencils and a red ruler.', 'Kate has got a glue stick and some crayons.', 'You want a cheese sandwich for lunch.'],
      find: ['What does Tom want for lunch?', 'What does Kate want for lunch?', 'What has your partner got in their bag?']
    },
    b: {
      role: 'You know about Tom’s and Kate’s lunch',
      know: ['Tom wants chicken and rice for lunch.', 'Kate wants pizza and some juice.', 'You have got a pencil case and a calculator in your bag.'],
      find: ['What has Tom got?', 'What has Kate got?', 'What does your partner want for lunch?']
    },
    together: 'Who has got a ruler? Who wants pizza? Now say what YOU have really got today.',
    dialogue: [
      ['A', 'What *has* Ben *got*?'],
      ['B', '*He’s got* a blue notebook and a rubber.'],
      ['A', 'What *does* he *want* for lunch?'],
      ['B', 'He *wants* soup. What *do* you *want*?'],
      ['A', 'I *want* noodles. What *have* you *got* in your bag?'],
      ['B', '*I’ve got* a ruler and some pens.']
    ],
    phrases: ['What has … got?', 'He’s got… / She’s got…', 'What does … want?', 'He wants… / She wants…', 'What do you want? I want…']
  },
  'months-weather': {
    title: 'Weather around the world',
    scene: 'It’s January. You are weather reporters, and each of you has the weather for different cities.',
    a: {
      role: 'You are a weather reporter in Europe and Africa',
      know: ['London: cold and rainy (it’s winter)', 'Moscow: very cold and snowy', 'Cairo: warm and sunny', 'Your birthday: think of the date!'],
      find: ['What’s the weather like in Sydney?', 'What’s the weather like in Tokyo?', 'What season is it in Sydney?', 'When’s your partner’s birthday?']
    },
    b: {
      role: 'You are a weather reporter in Asia, Australia and America',
      know: ['Sydney: hot and sunny (it’s summer there!)', 'Tokyo: cold and windy', 'Rio: hot and stormy', 'Your birthday: think of the date!'],
      find: ['What’s the weather like in London?', 'What’s the weather like in Moscow?', 'What’s the weather like in Cairo?', 'When’s your partner’s birthday?']
    },
    together: 'Which city is best for the beach in January? Which is the coldest? What season are your birthdays in?',
    dialogue: [
      ['A', 'What’s the weather like in Paris?'],
      ['B', '*It’s cloudy and windy*. What about Rome?'],
      ['A', '*It’s cool and sunny*. When’s your birthday?'],
      ['B', 'It’s *on* the fifth *of* May.'],
      ['A', 'So it’s *in* spring!'],
      ['B', 'Yes! And yours is *in* winter, *in* December.']
    ],
    phrases: ['What’s the weather like in…?', 'It’s sunny / rainy / windy / snowy.', 'It’s hot / cold / warm / cool.', 'When’s your birthday? It’s on the … of …', 'It’s in spring / summer / autumn / winter.']
  },
  'food-drink': {
    title: 'At the café',
    scene: 'Student B is hungry and goes to a café. Student A is the waiter.',
    a: {
      role: 'You are the waiter',
      know: ['There’s some soup.', 'There are some chicken sandwiches.', 'There isn’t any fish today.', 'There aren’t any chips today.', 'There’s some orange juice, but there isn’t any milk.', 'There’s some ice cream.'],
      find: ['What does the customer want to eat?', 'What does the customer want to drink?', 'Does the customer want a dessert?']
    },
    b: {
      role: 'You are the customer',
      know: ['You want some soup, some fish and some chips.', 'You want a glass of milk.', 'You want a dessert.', 'If there isn’t any, choose something else!'],
      find: ['Is there any soup?', 'Is there any fish?', 'Are there any chips?', 'Is there any milk?', 'What desserts are there?']
    },
    together: 'Check the order together: did the waiter write it right? Then swap: B is the waiter.',
    dialogue: [
      ['A', 'Hello! What would you like?'],
      ['B', '*Is there any* pasta today?'],
      ['A', 'Sorry, there *isn’t any*. There *are some* burgers.'],
      ['B', '*Can I have a* burger, please? *Are there any* salads?'],
      ['A', 'Yes, there *are*. Would you like a drink?'],
      ['B', 'Yes, please. *I’d like some* water.']
    ],
    phrases: ['Is there any…?', 'Are there any…?', 'Yes, there is. / No, there isn’t.', 'Can I have…, please?', 'I’d like some…, please.']
  },
  'at-the-buffet': {
    title: 'The hotel buffet',
    scene: 'You stayed at the same hotel, but you had different food at the buffet.',
    a: {
      role: 'Look at what you had',
      know: ['Breakfast: pancakes. They tasted sweet.', 'Lunch: tomato soup. It tasted salty.', 'Drink: lemonade. It tasted sour.', 'Dessert: chocolate cake. It tasted delicious!'],
      find: ['What did you have for breakfast? How did it taste?', 'What did you have for lunch? How did it taste?', 'What did you drink? How did it taste?', 'What did you have for dessert?']
    },
    b: {
      role: 'Look at what you had',
      know: ['Breakfast: scrambled eggs. They tasted delicious.', 'Lunch: chicken wings. They tasted spicy!', 'Drink: grapefruit juice. It tasted bitter.', 'Dessert: fruit salad. It tasted sweet.'],
      find: ['What did you have for breakfast? How did it taste?', 'What did you have for lunch? How did it taste?', 'What did you drink? How did it taste?', 'What did you have for dessert?']
    },
    together: 'Give the buffet a score out of 5 stars. What was the best food? What was the worst?',
    dialogue: [
      ['A', '*What did* you *have* for breakfast?'],
      ['B', 'I *had* toast and jam.'],
      ['A', '*How did* it *taste*?'],
      ['B', 'It *tasted sweet*. What did you have for lunch?'],
      ['A', 'I *had* noodles. They *tasted* a bit *salty*.'],
      ['B', 'Oh no! I *had* fish. It *tasted* great!']
    ],
    phrases: ['What did you have for…?', 'I had…', 'How did it taste? / How did they taste?', 'It tasted… / They tasted…', 'sweet · salty · sour · bitter · spicy · delicious']
  },
  'at-the-market': {
    title: 'Shopping for a picnic',
    scene: 'You are going on a picnic. You both went shopping at the market, at different stalls.',
    a: {
      role: 'Look in your shopping bag',
      know: ['You’ve got some bread and some cheese.', 'You’ve got some apples.', 'You haven’t got any juice.', 'You haven’t got any tomatoes or eggs.'],
      find: ['Has your partner got any tomatoes?', 'Has your partner got any juice?', 'Has your partner got any cheese?', 'Has your partner got any eggs?']
    },
    b: {
      role: 'Look in your shopping bag',
      know: ['You’ve got some tomatoes and some juice.', 'You’ve got some grapes.', 'You haven’t got any bread or cheese.', 'You haven’t got any eggs.'],
      find: ['Has your partner got any bread?', 'Has your partner got any apples?', 'Has your partner got any juice?', 'Has your partner got any eggs?']
    },
    together: 'For the picnic you need bread, cheese, tomatoes, eggs, fruit and juice. What haven’t you got? Write a shopping list.',
    dialogue: [
      ['A', '*Have* you *got any* carrots?'],
      ['B', 'Yes, I *have*. *I’ve got some* big carrots.'],
      ['A', 'Great! *Have* you *got any* milk?'],
      ['B', 'No, I *haven’t*. I *haven’t got any* milk.'],
      ['A', 'Oh no! We need *some* milk for the pancakes.'],
      ['B', 'OK. Let’s buy *some* at the shop!']
    ],
    phrases: ['Have you got any…?', 'Yes, I have. I’ve got some…', 'No, I haven’t. I haven’t got any…', 'We need some…', 'Let’s buy some…']
  },

  'misunderstood-animals': {
    title: 'Myth or fact?',
    scene: 'You are wildlife guides at a nature park. Each of you knows the truth about two animals.',
    a: {
      role: 'Guide: snakes and wasps',
      know: ['Snakes have dry skin. They aren’t slimy.', 'Snakes don’t want to fight. They try to get away.', 'Most kinds of wasp don’t sting people.', 'Wasps eat pests, so farmers like them.'],
      find: ['Are cockroaches dirty?', 'Where do most cockroaches live?', 'Do vampire bats suck blood?', 'Why do scientists study bat saliva?']
    },
    b: {
      role: 'Guide: cockroaches and bats',
      know: ['Cockroaches clean themselves all the time, like cats.', 'Most cockroaches live in forests, not in houses.', 'Vampire bats lick blood. They don’t suck it.', 'Scientists study bat saliva to make medicine.'],
      find: ['Are snakes slimy?', 'Do snakes want to attack people?', 'Do all wasps sting?', 'Why do farmers like wasps?']
    },
    together: 'Choose the most misunderstood animal. Write two sentences: the myth, and the truth.',
    dialogue: [
      ['A', 'Did you know that most sharks *don’t want to* eat people?'],
      ['B', 'No way! *Are you serious?*'],
      ['A', 'Yes! A shark *might have bitten* a surfer by mistake. It *must have thought* he was a seal.'],
      ['B', 'That’s hard to believe. Sharks *make me feel* scared.'],
      ['A', 'Not me. I *would love to see* one up close.'],
      ['B', 'Well, please don’t *make me go* in the sea with you!']
    ],
    phrases: ['No way! / Are you serious?', 'That’s hard to believe!', 'It must have… / It might have…', 'I would love to…', 'Did you know that…?']
  },

  'hello-abc': {
    title: 'Hello, new friend!',
    scene: 'It’s the first day at school. Say hello and find out about your new friend.',
    a: {
      role: 'You are Amy',
      know: ['Your name is Amy.', 'You like red.', 'Your letter is A: A is for apple.', 'Your number is three.'],
      find: ['What’s your friend’s name?', 'What colour does your friend like?', 'What is your friend’s letter?', 'What is your friend’s number?']
    },
    b: {
      role: 'You are Nick',
      know: ['Your name is Nick.', 'You like blue.', 'Your letter is D: D is for dog.', 'Your number is seven.'],
      find: ['What’s your friend’s name?', 'What colour does your friend like?', 'What is your friend’s letter?', 'What is your friend’s number?']
    },
    together: 'Draw your new friend. Write their name and their colour.',
    dialogue: [
      ['A', '*Hello!* *What’s your name?*'],
      ['B', '*My name is* Tom. What’s your name?'],
      ['A', '*My name is* Mia.'],
      ['B', 'Hello, Mia! I like *green*.'],
      ['A', 'I like *yellow*. *Y is for* yo-yo!'],
      ['B', 'Let’s count to *ten*!']
    ],
    phrases: ['Hello!', 'What’s your name?', 'My name is…', 'I like red / blue.', '___ is for ___.']
  },

  'chores-1': {
    title: 'Busy after school',
    scene: 'You know about two friends, Ben and Mia. Find out the rest from your partner.',
    a: {
      role: 'You know what Ben and Mia have to do on Monday',
      know: ['On Monday, Ben has to go to his guitar lesson.', 'On Monday, Mia has to go to the dentist.', 'After school, you have to feed your dog.'],
      find: ['What does Ben have to do on Tuesday?', 'What does Mia have to do on Tuesday?', 'What does your partner have to do after school?']
    },
    b: {
      role: 'You know what Ben and Mia have to do on Tuesday',
      know: ['On Tuesday, Ben has to water the plants.', 'On Tuesday, Mia has to write an email to her grandma.', 'After school, you have to do your homework.'],
      find: ['What does Ben have to do on Monday?', 'What does Mia have to do on Monday?', 'What does your partner have to do after school?']
    },
    together: 'Who has to go to the dentist? Who has to water the plants? Now say what YOU really have to do after school today.',
    dialogue: [
      ['A', 'What *do* you *have to* do after school?'],
      ['B', '*I have to* wash the dishes. And you?'],
      ['A', '*I have to* clean my room.'],
      ['B', 'What *does* your sister *have to* do?'],
      ['A', '*She has to* walk our dog.'],
      ['B', 'And your brother? *He has to* make his bed!']
    ],
    phrases: ['What do you have to do after school?', 'I have to…', 'What does he / she have to do?', 'He has to… / She has to…', 'On Monday, … / On Tuesday, …']
  }
};

export const ROLEPLAY = {
  title: '', scene: '', together: '',
  a: { role: '', know: [], find: [] }, b: { role: '', know: [], find: [] },
  dialogue: [], phrases: []
};

const card = (c) => ({ role: c.role, know: c.know.slice(), find: c.find.slice() });

export function applyLesson(id){
  const data = LESSON_CONTENT[id] || LESSON_CONTENT.comparatives;
  ROLEPLAY.title = data.title;
  ROLEPLAY.scene = data.scene;
  ROLEPLAY.together = data.together;
  ROLEPLAY.a = card(data.a);
  ROLEPLAY.b = card(data.b);
  ROLEPLAY.dialogue = data.dialogue.map(([who, line]) => [who, line]);
  ROLEPLAY.phrases = data.phrases.slice();
}
applyLesson('comparatives');
