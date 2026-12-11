/* =========================================================
   LESSON CONTENT — Stage 8 (Reading)
   A short reading using the lesson's language, its length matched to
   the lesson's level (2026-12-11: "reading sections should be of
   differing lengths according to complexity of lesson ... misunderstood
   animals reading is super short"): about 45 words for the Grade 1
   lesson, about 100 for A1, 150-170 for A2 (comparatives &
   superlatives, will / won't, present perfect, the amusement park) and
   about 290 for B1+ (misunderstood animals). Then
   six questions graded from easy to harder: two "find it in the text",
   two details, one "why", and a last one about the students themselves
   (its answer is an example; any sensible answer is right).
   `paragraphs` are separate paragraphs of the text.
========================================================= */
const OWN = 'Students’ own answers';
const LESSON_CONTENT = {
  comparatives: {
    title: 'My Two Pets',
    paragraphs: [
      'My name is Lucy and I have got two pets, a dog called Max and a cat called Bella. Max is bigger than Bella, and he is much louder too! Bella is smaller and quieter, but she is cleverer than Max. She can open the kitchen door!',
      'Max is faster than Bella in the garden, but Bella is better at climbing trees. In winter, Max is happier than Bella because he loves the snow. Bella thinks the snow is colder and wetter than her warm bed. Who is my favourite? That’s easy: they are both the best!'
    ],
    questions: [
      { q: 'What are the names of Lucy’s pets?', a: 'Max (a dog) and Bella (a cat).' },
      { q: 'Who is bigger, Max or Bella?', a: 'Max is bigger than Bella.' },
      { q: 'Which pet is quieter?', a: 'Bella is quieter than Max.' },
      { q: 'What can Bella open?', a: 'The kitchen door.' },
      { q: 'Why is Max happier in winter?', a: 'Because he loves the snow.' },
      { q: 'Which pet would you like, Max or Bella? Why?', a: `${OWN}, e.g. I’d like Bella because she is cleverer.` }
    ]
  },
  health: {
    title: 'A Bad Day for Tom',
    paragraphs: [
      'Tom woke up on Monday and he didn’t feel well. He had a headache and a sore throat. His mum took his temperature. “You’ve got a fever,” she said. “You shouldn’t go to school today. You should stay in bed.” Tom drank some hot lemon tea and took some medicine.',
      'In the afternoon his friend Sam called. “Can you play football?” he asked. “No, I can’t,” said Tom. “I’m ill. I should rest.” By Wednesday, Tom felt much better. He went back to school, but his teacher said, “You shouldn’t run too much today!”'
    ],
    questions: [
      { q: 'On which day did Tom feel ill?', a: 'On Monday.' },
      { q: 'What two problems did Tom have?', a: 'A headache and a sore throat.' },
      { q: 'What did his mum say he should do?', a: 'He should stay in bed (and not go to school).' },
      { q: 'What did Tom drink?', a: 'Hot lemon tea.' },
      { q: 'Why couldn’t Tom play football with Sam?', a: 'Because he was ill and he should rest.' },
      { q: 'What should you do when you have a cold?', a: `${OWN}, e.g. You should drink water and rest.` }
    ]
  },
  'comparatives-superlatives': {
    title: 'The Animal Sports Day',
    paragraphs: [
      'Every year the animals have a big sports day. This year the cheetah was the fastest animal in the race. She was faster than the horse and much faster than the tortoise! In the high jump, the kangaroo jumped higher than the frog.',
      'After lunch there was a swimming race in the lake. The dolphin was the best swimmer, of course, but the duck was much more confident than everyone thought, and she came second. The giraffe was the tallest animal, so he was the referee. He could see the whole field from up there!',
      'The elephant was the strongest animal. It lifted a heavy tree! The tortoise was the slowest, but he was the happiest animal at the end because everyone cheered for him. “This is the best day of my life!” he said. Next year the animals want an even bigger sports day, with a football match and a dance competition.'
    ],
    questions: [
      { q: 'Who was the fastest animal in the race?', a: 'The cheetah.' },
      { q: 'Who jumped higher, the kangaroo or the frog?', a: 'The kangaroo.' },
      { q: 'Who came second in the swimming race?', a: 'The duck.' },
      { q: 'Why was the giraffe the referee?', a: 'Because he was the tallest animal, so he could see the whole field.' },
      { q: 'Why was the tortoise the happiest animal?', a: 'Because everyone cheered for him.' },
      { q: 'What is the best sport, in your opinion? Why?', a: `${OWN}, e.g. Football is the best sport because it’s the most exciting.` }
    ]
  },
  'will-wont': {
    title: 'Life in 2050',
    paragraphs: [
      'What will life be like in 2050? My grandpa thinks robots will do all the housework. He says people won’t wash the dishes or clean their rooms any more! My sister thinks cars will fly, so there won’t be any traffic jams.',
      'I think children will still go to school, but they will learn with computers, not books. Maybe we will go on holiday to the Moon! I hope people will look after the planet, and the air will be cleaner. One thing is sure: I won’t stop eating pizza!',
      'My teacher has a different idea. She thinks the weather will be hotter, so our cities will need more trees. She says schools will grow their own food on the roof, and the students will look after the gardens. Will it really happen? Nobody knows, but I’ll be thirty-six in 2050, so I will find out!'
    ],
    questions: [
      { q: 'What does grandpa think robots will do?', a: 'All the housework.' },
      { q: 'Why won’t there be any traffic jams?', a: 'Because cars will fly.' },
      { q: 'How will children learn?', a: 'With computers, not books.' },
      { q: 'Why will cities need more trees, in the teacher’s opinion?', a: 'Because the weather will be hotter.' },
      { q: 'Where will schools grow their own food?', a: 'On the roof.' },
      { q: 'What will you do in 2050?', a: `${OWN}, e.g. I will be a doctor.` }
    ]
  },
  'present-perfect': {
    title: 'Ella’s Adventures',
    paragraphs: [
      'Ella is twelve, but she has already had lots of adventures. She has been to six countries. She has seen the Eiffel Tower in Paris and she has swum in the sea in Greece. She has never been on a very long flight, but she wants to fly to Australia one day.',
      'Ella has tried lots of different foods too. She has eaten sushi in Japan, but she has never tried snails! Her brother Ben has never left his country, but he has just bought a map of the world. “Have you ever been to China?” he asks Ella. “Not yet!” she says.',
      'Ella keeps a travel diary. She has written about every trip, and she has stuck tickets and photos in it. Last summer she visited her aunt in Canada. It was the best trip she has ever had, because she saw a bear! Ben has read the diary three times. “I’ve decided,” he tells Ella. “Next year I’m coming with you!”'
    ],
    questions: [
      { q: 'How many countries has Ella been to?', a: 'Six.' },
      { q: 'Where has she swum in the sea?', a: 'In Greece.' },
      { q: 'Which food has Ella never tried?', a: 'Snails.' },
      { q: 'What has Ella stuck in her travel diary?', a: 'Tickets and photos.' },
      { q: 'Why was Canada Ella’s best trip?', a: 'Because she saw a bear.' },
      { q: 'Have you ever been to another country? Where?', a: `${OWN}, e.g. Yes, I have. I’ve been to Spain.` }
    ]
  },
  'amusement-park': {
    title: 'A Day at Fun Land',
    paragraphs: [
      'Last Saturday, Mia and her family went to Fun Land. First they went on the roller coaster. It was really exciting, but Mia’s dad was frightened! Then they rode the bumper cars. Mia laughed a lot because her brother crashed into everyone. At lunchtime they ate hot dogs and candy floss.',
      'After lunch Mia wanted to go on the Big Drop, the tallest ride in the park. Her brother was too scared, so he stayed with Mum and bought a balloon. The ride went up very slowly and then fell really fast. Mia was terrified for a second, but then she felt amazing! She wanted to go again, but Dad said no.',
      'Later they waited in a long queue for the ghost train. The queue was boring, but the ride was brilliant. Mia screamed when a skeleton jumped out! In the evening they watched the fireworks. Everyone was tired but happy when they got home.'
    ],
    questions: [
      { q: 'When did Mia go to Fun Land?', a: 'Last Saturday.' },
      { q: 'Who was frightened on the roller coaster?', a: 'Mia’s dad.' },
      { q: 'Why did Mia laugh on the bumper cars?', a: 'Because her brother crashed into everyone.' },
      { q: 'Why didn’t Mia’s brother go on the Big Drop?', a: 'Because he was too scared.' },
      { q: 'How did Mia feel on the Big Drop?', a: 'Terrified for a second, then amazing.' },
      { q: 'Which ride would you like to go on? Why?', a: `${OWN}, e.g. The roller coaster, because it’s exciting.` }
    ]
  },
  'party-fun': {
    title: 'The Class Party',
    paragraphs: [
      'Our class party is on Friday and everyone will help. Who will bring the food? Lily will make a big chocolate cake, and Tom will bring pizza. Will Jack bring drinks? Yes, he will. He’ll bring orange juice and lemonade. Anna and Sophie will decorate the classroom with balloons and a big poster.',
      'What will our teacher do? She will play the music! Will we play games? Yes, we will. We’ll play musical chairs and pass the parcel. Ben won’t dance because he’s shy, but he will take photos. It will be the best party ever!'
    ],
    questions: [
      { q: 'When is the class party?', a: 'On Friday.' },
      { q: 'What will Lily make?', a: 'A big chocolate cake.' },
      { q: 'Will Jack bring drinks?', a: 'Yes, he will. (Orange juice and lemonade.)' },
      { q: 'What will the teacher do?', a: 'She will play the music.' },
      { q: 'Why won’t Ben dance?', a: 'Because he’s shy.' },
      { q: 'What will you do at a party?', a: `${OWN}, e.g. I will make a poster and dance.` }
    ]
  },
  'at-school': {
    title: 'Sam’s School Bag',
    paragraphs: [
      'Sam has got a big blue school bag. Inside, he has got three books, a pencil case and a lunch box. In his pencil case, he has got two pencils, a rubber, a ruler and some colouring pencils, but he hasn’t got a sharpener. His friend Kate has got a pink school bag with a glue stick and some scissors.',
      'Today is Sam’s birthday. He wants a new football and a computer game. Kate wants a puppy for her birthday! At lunchtime, Sam has got sandwiches and an apple. He wants chocolate too, but his mum says no!'
    ],
    questions: [
      { q: 'What colour is Sam’s school bag?', a: 'Blue.' },
      { q: 'What has Sam got in his school bag?', a: 'Three books, a pencil case and a lunch box.' },
      { q: 'What hasn’t Sam got in his pencil case?', a: 'A sharpener.' },
      { q: 'What does Sam want for his birthday?', a: 'A new football and a computer game.' },
      { q: 'What does Kate want for her birthday?', a: 'A puppy.' },
      { q: 'What have you got in your school bag?', a: `${OWN}, e.g. I’ve got a pencil case and two books.` }
    ]
  },
  'months-weather': {
    title: 'Max’s Year',
    paragraphs: [
      'Hi, I’m Max. My favourite month is July because my birthday is on the twentieth of July. In summer it’s hot and sunny, and I swim in the sea. In autumn, in September and October, it’s windy and the leaves fall from the trees. I go back to school on the fifth of September.',
      'Winter is very cold here. In December it’s snowy and we build snowmen. My sister’s birthday is on the first of December. In spring, in April, it’s rainy, so I take my umbrella everywhere. What’s the weather like today? It’s cloudy!'
    ],
    questions: [
      { q: 'What is Max’s favourite month?', a: 'July.' },
      { q: 'When is Max’s birthday?', a: 'On the twentieth of July.' },
      { q: 'What’s the weather like in autumn?', a: 'It’s windy (and the leaves fall from the trees).' },
      { q: 'When does Max go back to school?', a: 'On the fifth of September.' },
      { q: 'Why does Max take his umbrella everywhere in April?', a: 'Because it’s rainy.' },
      { q: 'When is your birthday? What’s the weather like then?', a: `${OWN}, e.g. It’s on the third of May. It’s sunny.` }
    ]
  },
  'food-drink': {
    title: 'Lunch at Luca’s Café',
    paragraphs: [
      'Hi, I’m Sofia. On Saturday I go to Luca’s Café with my dad. The waiter says, “Hi. Can I help you? Are you ready to order?” My dad says, “Yes, thanks. I’ll have a cheese pizza, please.” I’m very hungry. Is there any pasta? Yes, there is! So I have some pasta with tomato sauce.',
      'Then the waiter asks, “What would you like to drink?” I’m thirsty. I’d like some orange juice, but there isn’t any juice today, so I have water. For dessert there are some chocolate cookies, but there aren’t any cakes. Yum!'
    ],
    questions: [
      { q: 'Where do Sofia and her dad go on Saturday?', a: 'To Luca’s Café.' },
      { q: 'What does her dad order?', a: 'A cheese pizza.' },
      { q: 'Is there any pasta at the café?', a: 'Yes, there is.' },
      { q: 'Why does Sofia have water?', a: 'Because there isn’t any orange juice today.' },
      { q: 'Are there any cakes for dessert? What is there?', a: 'No, there aren’t. There are some chocolate cookies.' },
      { q: 'What would you like to order at a café?', a: `${OWN}, e.g. I’d like a sandwich and some juice, please.` }
    ]
  },
  'at-the-buffet': {
    title: 'Breakfast at the Hotel Buffet',
    paragraphs: [
      'Hi, I’m Max. Last summer my family stayed at a big hotel by the sea. Every morning there was a buffet. On the first day I had scrambled eggs and grapefruit juice. The eggs tasted good, but the juice tasted bitter! My little sister had cereal with milk. It tasted sweet.',
      'For lunch we had fried rice and chicken wings. The chicken wings tasted spicy, so I drank lots of lemonade. My dad had tuna sandwiches. They tasted salty. Then we all had fruit salad. It tasted sweet and fresh. Yum!'
    ],
    questions: [
      { q: 'Where did Max’s family stay?', a: 'At a big hotel by the sea.' },
      { q: 'What did Max have on the first day?', a: 'Scrambled eggs and grapefruit juice.' },
      { q: 'How did the grapefruit juice taste?', a: 'It tasted bitter.' },
      { q: 'What did his little sister have?', a: 'Cereal with milk.' },
      { q: 'Why did Max drink lots of lemonade?', a: 'Because the chicken wings tasted spicy.' },
      { q: 'What did you have for breakfast today? How did it taste?', a: `${OWN}, e.g. I had cereal. It tasted sweet.` }
    ]
  },
  'at-the-market': {
    title: 'Saturday at the Farmers’ Market',
    paragraphs: [
      'Every Saturday, Lucy and her grandpa go to the farmers’ market. Today Grandpa has got a big shopping bag. First they go to the fruit stall. The farmer has got some grapes and some watermelons, but he hasn’t got any lemons. Lucy loves grapes, so Grandpa buys some.',
      'Next they go to the milk stall. “Have you got any yoghurt?” asks Lucy. “Yes, I have,” says the woman. She has got some cheese and some butter too, but she hasn’t got any milk today. Now Grandpa’s bag is very heavy!'
    ],
    questions: [
      { q: 'When do Lucy and her grandpa go to the market?', a: 'Every Saturday.' },
      { q: 'What has the farmer got?', a: 'Some grapes and some watermelons.' },
      { q: 'Has the farmer got any lemons?', a: 'No, he hasn’t.' },
      { q: 'What does Grandpa buy at the fruit stall?', a: 'Some grapes.' },
      { q: 'Has the woman got any milk today?', a: 'No, she hasn’t. But she’s got some yoghurt, cheese and butter.' },
      { q: 'What have you got in your fridge at home?', a: `${OWN}, e.g. I’ve got some milk and some cheese.` }
    ]
  },

  'misunderstood-animals': {
    title: 'Vampire Bats: The Truth Exposed!',
    paragraphs: [
      'Vampire bats have a terrible reputation. In horror films they fly out of the dark to attack people and suck their blood. But this picture is completely unfair. There are about 1,400 kinds of bat in the world, and only three of them feed on blood. Most bats eat insects or fruit, and many of them help farmers by eating pests or spreading the seeds of new trees.',
      'Vampire bats don’t suck blood, either. At night, a bat lands near a sleeping farm animal, such as a cow or a horse, and walks up to it quietly. It makes a tiny cut with its sharp front teeth and gently licks the blood. Its saliva stops the blood from drying, so the bat can drink for about twenty minutes. The cow usually doesn’t even wake up!',
      'So where did the scary stories come from? Experts think that early explorers in Central and South America must have seen bats feeding on animals at night, and they told frightening stories when they got home. Later, writers may have used those stories to make their vampire books more exciting. The explorers probably didn’t mean to mislead anyone, but the myth spread quickly, and it is still hard to change.',
      'In fact, vampire bats are surprisingly kind. They live in large groups, and if one bat can’t find food, a friend will share its meal so that it doesn’t go hungry. Scientists have even learned to use something in bat saliva to make a medicine for people. So next time you see a bat, try not to judge it too quickly. It might be one of the most misunderstood animals on the planet.'
    ],
    questions: [
      { q: 'What do vampire bats do in horror films?', a: 'They fly out of the dark to attack people and suck their blood.' },
      { q: 'How many kinds of bat feed on blood?', a: 'Only three (out of about 1,400).' },
      { q: 'How does a vampire bat drink blood?', a: 'It makes a tiny cut with its teeth and licks the blood. It doesn’t suck it.' },
      { q: 'Find a word in paragraph 3 that means “make someone believe something that is not true”.', a: 'Mislead.' },
      { q: 'Why do experts think the scary stories began?', a: 'Early explorers must have seen bats feeding on animals at night, and they told frightening stories at home.' },
      { q: 'Which animal do you think is misunderstood? Why?', a: `${OWN}, e.g. Sharks. Most sharks never attack people.` }
    ]
  },

  'hello-abc': {
    title: 'Hello, I’m Amy!',
    paragraphs: [
      'Hello! My name is Amy. I am six. I like red. I have a red bag.',
      'This is my friend. His name is Nick. Nick likes blue. He has a dog. We can count to ten: one, two, three, four, five, six, seven, eight, nine, ten!'
    ],
    questions: [
      { q: 'What is her name?', a: 'Amy.' },
      { q: 'What colour does Amy like?', a: 'Red.' },
      { q: 'What is her friend’s name?', a: 'Nick.' },
      { q: 'What colour does Nick like?', a: 'Blue.' },
      { q: 'What has Nick got?', a: 'A dog.' },
      { q: 'What colour do you like?', a: `${OWN}, e.g. I like green.` }
    ]
  },

  'chores-1': {
    title: 'A Busy Week for Sam',
    paragraphs: [
      'Sam is ten, and he is very busy after school. On Monday, he has to go to his guitar lesson. On Tuesday, he has to go to the dentist. He doesn’t like the dentist! Every day, he has to feed his dog, Max, and do his homework.',
      'Sam’s sister, Lily, is busy too. She has to water the plants in the garden, and she has to write an email to her grandma in London. On Friday, Sam and Lily have no jobs. They play football in the park!'
    ],
    questions: [
      { q: 'How old is Sam?', a: 'He is ten.' },
      { q: 'What does Sam have to do on Monday?', a: 'He has to go to his guitar lesson.' },
      { q: 'What is the name of Sam’s dog?', a: 'Max.' },
      { q: 'What does Lily have to do?', a: 'She has to water the plants and write an email to her grandma.' },
      { q: 'Why do Sam and Lily like Friday?', a: 'Because they have no jobs. They play football in the park.' },
      { q: 'What do you have to do after school?', a: `${OWN}, e.g. I have to do my homework and feed my cat.` }
    ]
  }
};

export const READING = { title: '', paragraphs: [], questions: [] };

export function applyLesson(id){
  const data = LESSON_CONTENT[id] || LESSON_CONTENT.comparatives;
  READING.title = data.title;
  READING.paragraphs = data.paragraphs.slice();
  READING.questions = data.questions.map(x => ({ ...x }));
}
applyLesson('comparatives');
