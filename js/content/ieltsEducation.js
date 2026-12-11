/* =========================================================
   IELTS SPEAKING CONTENT: EDUCATION (2026-12-08; one file a topic,
   the shape in IELTS_LESSON_TEMPLATE.md)

   EXAM is the test itself: the Part 1 and Part 3 questions and the
   Part 2 cue cards. The real test asks them whatever a student's band,
   so they are written ONCE for the topic. Each band then adds only its
   SUPPORT, keyed by the same `key`s: phrases, a word bank, a model
   answer, Level up and Keep talking (Parts 1 and 3), the talk plan
   (Part 2); and its own aims, vocabulary, tips and game questions.
   ieltsTheme() (js/content/ieltsTheme.js) joins the two into the
   lesson js/stages/ielts.js shows.

   Bands are keyed by their lower score: '4' is 4.0-5.0. A band not here
   is "coming soon" in the menu. tests/ielts-content.spec.js checks every
   band's counts.
========================================================= */
import { ieltsTheme } from './ieltsTheme.js';

const P = (x, y, s, o = {}) => ['person', x, y, s, o];
const L = (text, x, y, size = 15, o = {}) => ['label', x, y, 1, Object.assign({ text, size }, o)];
const C = (text, x, y, size = 18, o = {}) => ['caption', x, y, 1, Object.assign({ text, size }, o)];
const I = (kind, x, y, s = 1, o = {}) => [kind, x, y, s, o];

const RED = '#E84A4A', BLUE = '#3D7BFF', GREEN = '#2EC27E', YELLOW = '#FFC93C', PINK = '#FF6FB5', PURPLE = '#8E5CF5', ORANGE = '#FF9142', TEAL = '#1FB5A8';
const BROWN = '#5B3A29', BLACK = '#2B2B2B', BLONDE = '#E8C15A';

// One vocabulary item. `syl` is the word in syllables; `stress` is the
// index of the stressed one; `examples` are three sentences (the first
// is the main one); `uses` are 4-5 [phrase, sentence] pairs.
const v = (word, form, ipa, syl, stress, meaning, examples, uses, scene, alt) =>
  ({ word, form, ipa, syl, stress, meaning, examples, uses, scene, alt });
// A speaking-dice question with its sentence starters and words.
const q = (question, phrases, words) => ({ question, phrases, words });

/* =========================================================
   THE EXAM: the same at every band
========================================================= */
const EXAM = {
  part1: [
    { key: 'studies', title: 'Your studies',
      questions: [
        'Are you a student, or do you work?',
        'What do you study? (or: What do you do?)',
        'Why did you choose this subject?',
        'What do you like most about your studies?',
        'Do you prefer studying alone or with friends?'
      ] },
    { key: 'school', title: 'Your school days',
      questions: [
        'Did you like your secondary school? Why?',
        'What was your favourite subject?',
        'Did you have a teacher you liked?',
        'Did you wear a uniform at school?',
        'What did you usually do after school?'
      ] },
    { key: 'learning', title: 'Learning new things',
      questions: [
        'Do you like learning new things?',
        'What would you like to learn in the future?',
        'Do you prefer learning from books or from the internet?',
        'Is English difficult to learn? Why?',
        'How do you usually remember new words?'
      ] }
  ],
  part2: [
    { key: 'teacher', title: 'A teacher who helped you',
      topic: 'Describe a teacher who helped you.',
      points: ['who this teacher was', 'what subject he or she taught you', 'what he or she was like'],
      explain: 'and explain why this teacher helped you.',
      followUps: ['Do you still see this teacher?', 'Would you like to be a teacher?'] },
    { key: 'subject', title: 'A subject you enjoyed',
      topic: 'Describe a subject you enjoyed at school.',
      points: ['what the subject was', 'when you studied it', 'what you learned in it'],
      explain: 'and explain why you enjoyed it.',
      followUps: ['Is this subject still useful for you?', 'Did your friends enjoy it too?'] },
    { key: 'skill', title: 'A skill you want to learn',
      topic: 'Describe a skill you would like to learn.',
      points: ['what the skill is', 'how you would learn it', 'how long it would take'],
      explain: 'and explain why you want to learn it.',
      followUps: ['Do you think it would be easy to learn?', 'Who could help you learn it?'] }
  ],
  part3: [
    { key: 'today', title: 'Education today',
      questions: [
        'Is it important to go to university? Why?',
        'What makes a good teacher?',
        'Should students wear school uniforms?',
        'Is it better to study at school or at home?'
      ] },
    { key: 'technology', title: 'Technology and learning',
      questions: [
        'Do children use computers too much at school?',
        'Are online courses as good as classroom lessons?',
        'How has learning changed in the last twenty years?',
        'Will we still need teachers in the future?'
      ] },
    { key: 'skills', title: 'Skills for life',
      questions: [
        'What skills should children learn at school?',
        'Is it ever too late to learn something new?',
        'Why do some people find exams stressful?',
        'Should parents help children with their homework?'
      ] }
  ]
};

/* =========================================================
   BAND 4.0-5.0
   Short sentences, common linking words (and, but, because, so),
   past and present; nothing a 4.0-5.0 student can't use straight away.
========================================================= */
const BAND_4 = {
  title: 'Talking about education',
  aims: {
    objective: 'By the end of this lesson, you will be able to talk about your studies, your school days and learning, and make your answers longer with a reason and an example.',
    canDo: [
      'Use ten useful words about studying and school.',
      'Answer Part 1 questions with a reason, not just yes or no.',
      'Talk for one to two minutes about a teacher, a subject or a skill.',
      'Give your opinion about education in Part 3.'
    ],
    focus: [
      { head: 'Vocabulary', text: 'Studying, exams and university: subject, degree, revise, strict...' },
      { head: 'Speaking', text: 'Part 1, Part 2 and Part 3 practice with phrases to help.' },
      { head: 'Skill', text: 'Answer + Reason + Example: make every answer longer.' }
    ],
    warmer: 'What is the most useful thing you learned at school?',
    scene: { bg: 'classroom', items: [C('Education', 200, 98, 30, { color: '#fff' }), I('desk', 200, 268, 1.2), I('book', 175, 215, 0.9, { color: BLUE }), I('book', 222, 215, 0.9, { color: GREEN }), P(80, 262, 1.6, { shirt: PURPLE, face: 'happy', arms: 'wave' }), P(330, 262, 1.6, { shirt: ORANGE, hairStyle: 'long', hair: BROWN, face: 'happy' })] }
  },

  vocab: [
    v('subject', 'noun (countable)', '/ˈsʌbdʒɪkt/', ['sub', 'ject'], 0,
      'An area of knowledge that you study at school, like maths or history.',
      [
        'My favourite subject at school was geography.',
        'Science is a difficult subject for me, but I like it.',
        'At university, you usually study one main subject.'
      ],
      [
        ['favourite subject', 'My favourite subject is history.'],
        ['study a subject', 'I want to study a subject like design.'],
        ['a difficult subject', 'Maths was a difficult subject for me.'],
        ['a useful subject', 'English is a very useful subject.'],
        ['good at a subject', 'I was good at art, but not at science.']
      ],
      { bg: 'classroom', items: [C('Maths  History  Art', 200, 92, 22, { color: '#fff' }), I('desk', 200, 268, 1.2), I('book', 160, 215, 0.9, { color: BLUE }), I('book', 205, 215, 0.9, { color: GREEN }), I('book', 250, 215, 0.9, { color: YELLOW }), P(345, 262, 1.5, { shirt: TEAL, face: 'happy' })] },
      'Books for maths, history and art on a desk in a classroom'),
    v('degree', 'noun (countable)', '/dɪˈɡriː/', ['de', 'gree'], 1,
      'The qualification you get when you finish a course at university.',
      [
        'My sister has a degree in business.',
        'She wants to get a degree in medicine.',
        'You need a degree for this job.'
      ],
      [
        ['get a degree', 'I hope to get a degree in two years.'],
        ['a degree in (business)', 'He has a degree in engineering.'],
        ['a university degree', 'A university degree can help you find a job.'],
        ['study for a degree', 'I am studying for a degree in law.'],
        ['a master’s degree', 'After my first degree, I want to do a master’s degree.']
      ],
      { bg: 'plain', bgOpts: { color: '#EAF4FF' }, items: [P(120, 262, 1.7, { shirt: PURPLE, hat: 'grad', face: 'happy', arms: 'up' }), I('certificate', 285, 225, 1.7), L('Degree in Business', 285, 110, 16), I('sparkle', 360, 70, 1.2), I('sparkle', 60, 80, 1)] },
      'A happy student in a graduation cap next to a certificate that says Degree in Business'),
    v('exam', 'noun (countable)', '/ɪɡˈzæm/', ['ex', 'am'], 1,
      'A formal test of what you know or can do.',
      [
        'I have an English exam next week, so I am a bit nervous.',
        'We had a lot of exams at the end of the year.',
        'She was happy because she passed all her exams.'
      ],
      [
        ['take an exam', 'I am taking my driving exam on Friday.'],
        ['pass an exam', 'I studied hard, so I passed the exam.'],
        ['fail an exam', 'He failed the exam, so he has to take it again.'],
        ['an exam result', 'My exam results were better than I expected.'],
        ['study for an exam', 'I study for exams in the library.']
      ],
      { bg: 'classroom', items: [C('EXAM', 200, 100, 40, { color: '#fff' }), I('clock', 350, 70, 1.1, { hour: 9, min: 0 }), I('desk', 200, 268, 1.2), I('notebook', 205, 214, 0.8), I('pencil', 240, 210, 0.9, { rot: 30, color: RED }), P(90, 262, 1.6, { shirt: BLUE, face: 'think', arms: 'head' })] },
      'A student thinking hard in a classroom with EXAM written on the board'),
    v('revise', 'verb', '/rɪˈvaɪz/', ['re', 'vise'], 1,
      'To study again what you learned before, to get ready for an exam.',
      [
        'I always revise in the library before my exams.',
        'I revise with my friends because it is more fun.',
        'How long did you revise for the test?'
      ],
      [
        ['revise for an exam', 'I need to revise for my English exam.'],
        ['revise your notes', 'Revise your notes every evening.'],
        ['revise every day', 'If you revise every day, the exam is easier.'],
        ['revise with friends', 'Sometimes I revise with friends in a café.']
      ],
      { bg: 'bedroom', items: [I('calendar', 110, 150, 1.4, { month: 'EXAM', day: '14', circle: true, color: RED }), I('desk', 270, 268, 1.2), I('notebook', 245, 214, 0.8), I('book', 300, 214, 0.9, { color: GREEN }), P(120, 262, 1.6, { shirt: GREEN, hair: BLACK, hairStyle: 'pony', face: 'think', arms: 'hold', holding: ['book', 0.6] })] },
      'A student reading a book at home, with an exam date on the calendar'),
    v('homework', 'noun (uncountable)', '/ˈhəʊmwɜːk/', ['home', 'work'], 0,
      'Work that a teacher gives you to do at home.',
      [
        'We got a lot of homework every evening.',
        'I usually do my homework after dinner.',
        'Our teacher never gave us homework at the weekend.'
      ],
      [
        ['do homework (not make)', 'I do my homework in my bedroom.'],
        ['a lot of homework', 'We had a lot of homework in my last year.'],
        ['finish your homework', 'You can watch TV when you finish your homework.'],
        ['give homework', 'Some teachers give homework every day.'],
        ['help with homework', 'My brother helped me with my homework.']
      ],
      { bg: 'bedroom', items: [L('Homework: page 12', 215, 150, 15), I('desk', 230, 268, 1.2), I('notebook', 230, 214, 0.9), I('pencil', 268, 208, 0.9, { rot: 40, color: BLUE }), P(100, 262, 1.6, { shirt: RED, face: 'bored', arms: 'head' })] },
      'A bored student at home with a notebook and a note that says Homework: page 12'),
    v('strict', 'adjective', '/strɪkt/', ['strict'], 0,
      'Making people follow the rules carefully.',
      [
        'My maths teacher was very strict about homework.',
        'My school was quite strict about uniforms.',
        'I think strict teachers are sometimes the best teachers.'
      ],
      [
        ['a strict teacher', 'We had a very strict teacher in year 9.'],
        ['strict rules', 'The school had strict rules about phones.'],
        ['strict about (homework)', 'My parents were strict about homework.'],
        ['very / quite strict', 'Our head teacher was quite strict, but fair.']
      ],
      { bg: 'classroom', items: [C('No phones!', 200, 98, 28, { color: '#fff' }), P(115, 262, 1.75, { shirt: BLACK, glasses: true, face: 'angry', arms: 'point', adult: true }), I('exclaim', 330, 120, 1.2), P(320, 262, 1.3, { shirt: YELLOW, hair: BLONDE, face: 'scared' })] },
      'An angry teacher pointing, with No phones! written on the board'),
    v('lecture', 'noun (countable)', '/ˈlektʃə/', ['lec', 'ture'], 0,
      'A long talk to a big group of students at university.',
      [
        'The lecture started at nine o’clock and lasted two hours.',
        'I sometimes find lectures boring because they are very long.',
        'She took a lot of notes during the lecture.'
      ],
      [
        ['go to a lecture', 'I go to three lectures every week.'],
        ['give a lecture', 'A famous scientist gave a lecture at our university.'],
        ['a lecture on (history)', 'We had a lecture on climate change.'],
        ['a lecture hall', 'The lecture hall had two hundred seats.'],
        ['miss a lecture', 'I missed a lecture because I was ill.']
      ],
      { bg: 'classroom', items: [C('Economics', 200, 98, 28, { color: '#fff' }), P(80, 250, 1.3, { shirt: BLUE, glasses: true, arms: 'point', adult: true, beard: true }), P(220, 296, 1.05, { shirt: RED }), P(280, 296, 1.05, { shirt: GREEN, hairStyle: 'long', hair: BLACK }), P(340, 296, 1.05, { shirt: PURPLE, hair: BLONDE })] },
      'A lecturer talking to students about economics'),
    v('online course', 'noun phrase', '/ˌɒnlaɪn ˈkɔːs/', ['on', 'line', 'course'], 2,
      'A set of lessons that you take on the internet.',
      [
        'I’m doing an online course in photography.',
        'Online courses are good because you can study at home.',
        'My father took an online course in cooking last year.'
      ],
      [
        ['do / take an online course', 'I took an online course in English last summer.'],
        ['a free online course', 'You can find a lot of free online courses.'],
        ['an online course in (cooking)', 'She is doing an online course in marketing.'],
        ['finish an online course', 'It is hard to finish an online course on your own.']
      ],
      { bg: 'room', items: [L('Online course: Photography', 220, 70, 15), I('desk', 250, 268, 1.2), I('computer', 250, 214, 1.3), P(105, 262, 1.6, { shirt: PINK, hairStyle: 'long', hair: BROWN, face: 'happy', arms: 'wave' })] },
      'A happy student at a computer doing an online photography course'),
    v('improve', 'verb', '/ɪmˈpruːv/', ['im', 'prove'], 1,
      'To get better, or to make something better.',
      [
        'I want to improve my speaking before the IELTS test.',
        'My English improved a lot when I lived in London.',
        'Reading every day helps you improve your vocabulary.'
      ],
      [
        ['improve your English', 'I watch films to improve my English.'],
        ['improve your skills', 'This job will help me improve my skills.'],
        ['improve a lot', 'Her speaking has improved a lot this year.'],
        ['improve quickly', 'Children often improve quickly in a new language.']
      ],
      { bg: 'plain', bgOpts: { color: '#EEF9F0' }, items: [P(90, 262, 1.6, { shirt: TEAL, face: 'excited', arms: 'up' }), L('Band 4.5', 220, 236, 17), L('Band 5.0', 270, 180, 17), L('Band 5.5', 320, 124, 17, { color: '#C6F6D5' }), I('sparkle', 360, 70, 1.2)] },
      'A happy student and steps going up from band 4.5 to band 5.5'),
    v('graduate', 'verb', '/ˈɡrædʒueɪt/', ['grad', 'u', 'ate'], 0,
      'To finish your studies at a university or college and get your degree.',
      [
        'He graduated from university last year.',
        'After I graduate, I want to work abroad.',
        'Most of my friends graduated two years ago.'
      ],
      [
        ['graduate from (university)', 'My mother graduated from Cairo University.'],
        ['graduate in (2024)', 'I will graduate in 2026.'],
        ['after I graduate', 'After I graduate, I want to travel.'],
        ['graduate with a degree', 'He graduated with a degree in physics.']
      ],
      { bg: 'party', items: [P(130, 262, 1.6, { shirt: PURPLE, hat: 'grad', face: 'excited', arms: 'up' }), P(230, 262, 1.6, { shirt: TEAL, hat: 'grad', hairStyle: 'long', hair: BLACK, face: 'happy', arms: 'wave' }), I('balloons', 340, 250, 1.4), L('Graduation day', 200, 110, 16)] },
      'Two students in graduation caps on graduation day')
  ],

  tips: [
    { title: 'Answer, then say why',
      text: 'Never stop at "yes" or "no". Answer the question, then give a reason with because or so.',
      phrases: ['Yes, I do, because...', 'Not really, because...', 'I’d say..., because...', '..., so I...'],
      example: { q: 'Do you like your school?', weak: 'Yes.', better: 'Yes, I do, because the teachers are friendly and I have lots of friends there.' } },
    { title: 'Add an example',
      text: 'After your reason, add an example. Answer + Reason + Example (A-R-E) makes a good Part 1 answer.',
      phrases: ['For example, ...', 'For instance, ...', '..., like ...', 'Last week, I...'],
      example: { q: 'Is English useful for you?', weak: 'Yes, it is useful.', better: 'Yes, it is, because I use it a lot. For example, I watch videos in English and I talk to tourists at work.' } },
    { title: 'Talk about the past and now',
      text: 'Show different tenses. Compare what you did before with what you do now.',
      phrases: ['When I was at school, I...', 'I used to..., but now I...', 'These days, I...', 'In the future, I’d like to...'],
      example: { q: 'Do you read a lot?', weak: 'No, I don’t read.', better: 'Not really. I used to read a lot when I was at school, but these days I’m too busy, so I listen to podcasts instead.' } },
    { title: 'Need time? Use a filler',
      text: 'It is fine to think, but don’t stay silent. Use a phrase to give yourself a few seconds.',
      phrases: ['That’s an interesting question.', 'Let me think...', 'Well, I’m not sure, but...', 'I’ve never thought about that, but...'],
      example: { q: 'What will schools be like in 50 years?', weak: '(silence) ... I don’t know.', better: 'That’s an interesting question. Let me think... I think students will use computers more and maybe study from home.' } },
    { title: 'Part 2: use the card',
      text: 'You have one minute to make notes. Write two or three key words for each point, then talk about the points in order. Try to speak for the full two minutes.',
      phrases: ['I’m going to talk about...', 'First of all, ...', 'Another thing is...', 'The reason why... is...'],
      example: { q: 'Describe a subject you enjoyed at school.', weak: 'I liked art. It was fun. That’s all.', better: 'I’m going to talk about art. I studied it at secondary school, when I was about thirteen. First of all, we learned how to draw people...' } },
    { title: 'Part 3: give your opinion',
      text: 'Part 3 questions are about people and society, not just you. Give your opinion, a reason and an example from your country.',
      phrases: ['I think...', 'In my opinion, ...', 'One reason is that...', 'For example, in my country...'],
      example: { q: 'Is it important to go to university?', weak: 'Yes, it is important.', better: 'In my opinion, it’s important for some jobs, like doctors. One reason is that you need special knowledge. But for other jobs, experience is more useful.' } }
  ],

  part1: {
    studies: {
      phrases: [
        { head: 'Answer', items: ['I’m a student at...', 'I study... at...', 'I work as a...'] },
        { head: 'Give a reason', items: ['I chose it because...', 'The thing I like most is...', 'I prefer..., because...'] },
        { head: 'Add more', items: ['Also, ...', 'For example, ...', 'In the future, I want to...'] }
      ],
      words: ['university', 'college', 'course', 'classmates', 'timetable', 'interesting', 'useful', 'challenging'],
      model: { q: 2, a: 'I chose business because I want to work for a big company in the future. Also, my father has his own shop, so I’m interested in how companies make money.' },
      levelUp: [
        ['I like it.', 'I really enjoy it. / I’m really into it.'],
        ['It is difficult.', 'It can be quite challenging at times.'],
        ['I study business.', 'I’m doing a degree in business.'],
        ['I want to get a good job.', 'I’m hoping it will lead to a well-paid job.']
      ],
      extend: [
        'Say how long you have studied it: I’ve been studying it for...',
        'Compare it with school: It’s different from school because...',
        'Talk about the future: After I graduate, I’m planning to...'
      ]
    },
    school: {
      phrases: [
        { head: 'The past', items: ['When I was at school, I...', 'I used to...', 'We had to...'] },
        { head: 'Likes', items: ['My favourite subject was..., because...', 'I really enjoyed...', 'I didn’t like..., because...'] },
        { head: 'Add more', items: ['For example, ...', 'I remember that...', 'Now I think...'] }
      ],
      words: ['uniform', 'strict', 'friendly', 'break time', 'homework', 'PE', 'science', 'timetable'],
      model: { q: 3, a: 'Yes, we did. We had to wear a white shirt and a blue jacket. I didn’t like it at first, but now I think it was a good idea, because everybody looked the same.' },
      levelUp: [
        ['The teachers were good.', 'Most of the teachers were really supportive.'],
        ['I didn’t like it.', 'To be honest, I wasn’t very keen on it.'],
        ['We had a lot of homework.', 'We were given a huge amount of homework.'],
        ['I liked my friends.', 'The best thing was spending time with my friends.']
      ],
      extend: [
        'Use used to: I used to... every day.',
        'Then and now: Back then I..., but now I...',
        'A memory: I’ll never forget the day when...'
      ]
    },
    learning: {
      phrases: [
        { head: 'Opinions', items: ['I prefer..., because it’s...', 'It’s quite difficult, because...', 'I think it’s easier to...'] },
        { head: 'The future', items: ['I’d like to learn...', 'One day, I want to...', 'I’m planning to...'] },
        { head: 'Habits', items: ['I usually...', 'It helps me to...', 'Every day, I try to...'] }
      ],
      words: ['online course', 'video', 'app', 'practise', 'improve', 'remember', 'notebook', 'skill'],
      model: { q: 4, a: 'I usually write them in a notebook with an example. Then I practise them on my phone with an app, for example on the bus to work. It helps me to remember them.' },
      levelUp: [
        ['It is good.', 'It’s really worthwhile.'],
        ['I learn on the internet.', 'I pick up a lot from online videos.'],
        ['English is hard.', 'English is tricky, especially the grammar.'],
        ['I want to learn...', 'I’ve always wanted to learn...']
      ],
      extend: [
        'Say why: The main reason is that...',
        'Give a tip: One thing that really helps me is...',
        'Two sides: It’s useful, but on the other hand...'
      ]
    }
  },

  part2: {
    teacher: {
      plan: [
        'Who: The teacher I want to talk about is... He / She taught me when I was...',
        'Subject: He / She taught us... Our lessons were...',
        'What he / she was like: He / She was very... and always...',
        'Why: This teacher helped me because... Now I...'
      ],
      phrases: [
        { head: 'Start', items: ['I’m going to talk about...', 'I’d like to describe...'] },
        { head: 'Move on', items: ['As for the subject, ...', 'Another thing is...', 'I remember that...'] },
        { head: 'Finish', items: ['So that’s why...', 'Overall, ...', 'I will never forget...'] }
      ],
      words: ['patient', 'kind', 'strict', 'funny', 'explain', 'encourage', 'confident', 'grades'],
      model: 'I’m going to talk about my English teacher, Mrs Lee. She taught me when I was fifteen, at secondary school. Her lessons were always interesting, because we played games and watched videos. As for what she was like, she was very patient and kind, but she was also quite strict about homework. I remember that I was very shy in class and I didn’t like speaking. She encouraged me to answer questions and she gave me easy books to read at home. So that’s why she helped me. My English improved a lot and I became more confident. I will never forget her.'
    },
    subject: {
      plan: [
        'What: The subject I enjoyed most was...',
        'When: I studied it at... school, when I was...',
        'What I learned: In this subject, we learned how to... We also...',
        'Why: I enjoyed it because... It was useful because...'
      ],
      phrases: [
        { head: 'Start', items: ['I’m going to talk about...', 'The subject I enjoyed most was...'] },
        { head: 'Move on', items: ['We learned how to...', 'Another thing is...', 'For example, ...'] },
        { head: 'Finish', items: ['So that’s why...', 'Overall, it was...', 'Even now, I...'] }
      ],
      words: ['experiment', 'project', 'practical', 'creative', 'useful', 'marks', 'teamwork', 'interested in'],
      model: 'I’m going to talk about science. I studied it at secondary school, when I was about thirteen. In science, we learned about plants, animals and the human body. We also did a lot of experiments in the lab, for example we made a small volcano. I enjoyed it because it was very practical. We didn’t just listen to the teacher, we did things with our hands. Another thing is that I got good marks, so I felt confident. Overall, it was my favourite subject, and even now I like watching science programmes on TV.'
    },
    skill: {
      plan: [
        'What: The skill I’d like to learn is...',
        'How: I would learn it by... / from...',
        'How long: I think it would take about...',
        'Why: I want to learn it because... It would help me to...'
      ],
      phrases: [
        { head: 'Start', items: ['I’d like to talk about...', 'One skill I really want to learn is...'] },
        { head: 'Move on', items: ['I think I would...', 'It would probably take...', 'The main reason is...'] },
        { head: 'Finish', items: ['So that’s why...', 'I hope I can... soon.', 'Overall, ...'] }
      ],
      words: ['online course', 'practise', 'lessons', 'a few months', 'useful', 'hobby', 'confident', 'improve'],
      model: 'I’d like to talk about cooking. At the moment I can only make very simple food, like eggs and rice. I would learn it with an online course, because there are a lot of free videos on the internet. I could also ask my mother, because she is a great cook. I think it would take about six months to cook well, if I practise every weekend. The main reason is that I want to live alone in the future, so I need to cook healthy food. Also, it would be a fun hobby. So that’s why I want to learn it.'
    }
  },

  part3: {
    today: {
      phrases: [
        { head: 'Give your opinion', items: ['I think...', 'In my opinion, ...', 'I’m not sure, but I think...'] },
        { head: 'Give a reason', items: ['One reason is that...', 'This is because...', 'The main reason is...'] },
        { head: 'Two sides', items: ['On the one hand, ...', 'But on the other hand, ...', 'It depends on...'] }
      ],
      words: ['qualification', 'knowledge', 'patient', 'discipline', 'equal', 'focus', 'motivated', 'society'],
      model: { q: 1, a: 'In my opinion, a good teacher is patient and explains things clearly. One reason is that students learn at different speeds. For example, in my country some classes have forty students, so a good teacher needs to help the slow students too.' },
      levelUp: [
        ['I think...', 'I strongly believe... / As far as I’m concerned, ...'],
        ['It is important.', 'It plays an important role in...'],
        ['Some people say...', 'It is often argued that...'],
        ['It is good and bad.', 'There are advantages and disadvantages.']
      ],
      extend: [
        'Give both sides: On the one hand..., but on the other hand...',
        'Your country: In my country, for instance, ...',
        'Finish with your view: So overall, I’d say that...'
      ]
    },
    technology: {
      phrases: [
        { head: 'Compare', items: ['In the past, ..., but now...', '... is better than..., because...', '... is not as good as...'] },
        { head: 'The future', items: ['I think... will...', 'Maybe in the future...', 'I don’t think... will...'] },
        { head: 'Examples', items: ['For example, in my country...', 'For instance, ...', 'A good example is...'] }
      ],
      words: ['online', 'flexible', 'cheap', 'distraction', 'screen', 'information', 'face to face', 'useful'],
      model: { q: 1, a: 'I think online courses are more flexible, because you can study at any time. But they are not as good as classroom lessons for speaking, because you can’t talk to your teacher face to face. So it depends on what you want to learn.' },
      levelUp: [
        ['Online is cheap.', 'Online courses are far more affordable.'],
        ['Children use phones a lot.', 'Children spend a lot of time on screens.'],
        ['It is better.', 'It’s much more effective.'],
        ['In the future...', 'In the years to come, ...']
      ],
      extend: [
        'Compare: Compared with twenty years ago, ...',
        'Predict: I expect that... will probably...',
        'A result: As a result, students can...'
      ]
    },
    skills: {
      phrases: [
        { head: 'Give your opinion', items: ['I believe...', 'I agree that..., because...', 'I don’t agree, because...'] },
        { head: 'Explain', items: ['This is because...', 'That’s why...', 'As a result, ...'] },
        { head: 'Examples', items: ['For example, ...', 'My grandfather, for instance, ...', 'In my experience, ...'] }
      ],
      words: ['cooking', 'money', 'pressure', 'stressful', 'nervous', 'independent', 'practical', 'responsible'],
      model: { q: 1, a: 'I don’t think it is ever too late. My grandfather, for instance, learned to use a smartphone when he was seventy. It was difficult at first, but now he sends us photos every day. That’s why I think older people can learn too, if they are motivated.' },
      levelUp: [
        ['Exams are stressful.', 'Exams put students under a lot of pressure.'],
        ['Children should learn money.', 'Children should learn how to manage money.'],
        ['It is never too late.', 'You’re never too old to learn.'],
        ['Parents should help.', 'Parents ought to support their children.']
      ],
      extend: [
        'A real example: My cousin, for example, ...',
        'A reason: This is mainly because...',
        'A condition: If children..., they will...'
      ]
    }
  },

  // ---- Don't Say It! (2026-12-11): answer a Part 1 question WITHOUT
  // its key words (examiners reward paraphrase). `banned` are the words
  // not to say; `starts` are good first sentences that avoid them.
  paraphrase: [
    { q: 'What do you study?', banned: ['study'],
      starts: ['My subject is business, at a university in the city.', 'I’m doing a course in English, and I go to classes every day.'] },
    { q: 'Do you like your teachers?', banned: ['like', 'teachers'],
      starts: ['Yes, I really enjoy their classes.', 'Yes, most of them are friendly and very helpful.'] },
    { q: 'Is English difficult to learn?', banned: ['difficult', 'learn'],
      starts: ['Yes, it’s quite hard for me, especially the grammar.', 'Some parts are not easy, for example spelling.'] },
    { q: 'Do you prefer studying alone or with friends?', banned: ['prefer', 'alone', 'friends'],
      starts: ['I’d rather work on my own, because it’s quiet.', 'I usually do better in a group with my classmates.'] },
    { q: 'What was your favourite subject at school?', banned: ['favourite', 'subject'],
      starts: ['I loved art the most.', 'The lessons I enjoyed most were history lessons.'] },
    { q: 'Did you wear a uniform at school?', banned: ['wear', 'uniform'],
      starts: ['Yes, we all had the same clothes: a white shirt and a blue jacket.', 'No, we could choose our own clothes.'] },
    { q: 'Would you like to learn a new skill?', banned: ['like', 'learn', 'skill'],
      starts: ['Yes, I’d love to be able to cook well.', 'Yes, I really want to know how to swim.'] },
    { q: 'Do you use the internet to study?', banned: ['internet', 'study'],
      starts: ['Yes, I go online every day for my homework.', 'Yes, I watch videos to practise my English.'] }
  ],

  // ---- Opinion Line (2026-12-11): a Part 3 statement; the class stands
  // on a line from Strongly disagree to Strongly agree, then says why,
  // then argues the other side. Three ideas each way, at the band's level.
  opinions: [
    { statement: 'Students should wear a school uniform.',
      for: ['Everyone looks the same, so nobody feels poor.', 'It is quick to get dressed in the morning.', 'Students feel part of the school.'],
      against: ['Students can’t show their personality.', 'Uniforms can be expensive for families.', 'They are often uncomfortable.'] },
    { statement: 'Online lessons are better than lessons in a classroom.',
      for: ['You can study at home and save time.', 'You can watch a lesson again.', 'It is cheaper: no bus or train.'],
      against: ['It is easy to lose focus at home.', 'You can’t talk to classmates face to face.', 'Some students don’t have a good computer.'] },
    { statement: 'Homework should be banned.',
      for: ['Students need time to relax and do sport.', 'Families can spend more time together.', 'Some homework is boring and not useful.'],
      against: ['Homework helps you remember the lesson.', 'It teaches you to work alone.', 'Teachers can see what students don’t understand.'] },
    { statement: 'Everyone should go to university.',
      for: ['A degree can help you get a better job.', 'You meet new people and learn a lot.', 'University teaches you to think for yourself.'],
      against: ['University is very expensive.', 'Some jobs need practical skills, not a degree.', 'Not everyone enjoys studying.'] }
  ],
  opinionPhrases: [
    { head: 'Agree', items: ['I agree, because...', 'I think this is true, because...'] },
    { head: 'Disagree', items: ['I don’t agree, because...', 'I don’t think so, because...'] },
    { head: 'In the middle', items: ['It depends. On one hand..., but on the other hand...', 'I’m not sure. Maybe...'] }
  ],

  // ---- Be the Examiner (2026-12-11): four answers to Part 1 questions,
  // at bands 4, 5, 6 and 7. The class guesses each one's band, then sees
  // it and why. `marks` are phrases in the answer, marked good or fix
  // when the band is shown.
  examiner: [
    { q: 'Do you like learning new things?', band: 4,
      a: 'Yes. I like. I like learn English and computer. Is good for job.',
      good: ['It answers the question.'],
      fix: ['Grammar: "I like learn" should be "I like learning".', 'No reason with because, and no example.', 'It repeats "I like" and stops quickly.'],
      marks: [['I like learn', 'fix'], ['Is good for job', 'fix']] },
    { q: 'What do you study?', band: 5,
      a: 'I study business at university. I chose it because my father has a company and I want to help him. It is quite difficult but interesting.',
      good: ['A clear reason with because.', 'Simple linking words: and, but.'],
      fix: ['Simple words: difficult, interesting.', 'No example to show what it is like.'],
      marks: [['because my father has a company', 'good'], ['difficult but interesting', 'fix']] },
    { q: 'Did you like your secondary school?', band: 6,
      a: 'Yes, I really enjoyed it, mostly because of my teachers. They were strict but very supportive. For example, my maths teacher stayed after class to help us revise for exams, so my grades improved a lot.',
      good: ['A reason and an example.', 'Topic words: supportive, revise, grades.', 'Easy to follow: For example..., so...'],
      fix: ['Could show more grammar, like used to or if.'],
      marks: [['mostly because of my teachers', 'good'], ['For example', 'good'], ['supportive', 'good'], ['revise for exams', 'good']] },
    { q: 'Is English difficult to learn?', band: 7,
      a: 'In some ways, yes. Pronunciation can be quite tricky, because English spelling doesn’t always match the sound. Having said that, I think it gets much easier if you hear it every day. I’ve picked up a lot of words just from watching series with subtitles.',
      good: ['A balanced answer: In some ways... Having said that...', 'Less common words: tricky, picked up.', 'Different grammar: if, the present perfect.'],
      fix: ['Nothing big. Keep going like this!'],
      marks: [['In some ways, yes', 'good'], ['tricky', 'good'], ['Having said that', 'good'], ['I’ve picked up', 'good']] }
  ],

  followUps: [
    'Now answer it like Part 1: add a reason with because.',
    'Now add an example: For example, ...',
    'Now say one more sentence about your own school days.',
    'Now use this word in a sentence about you.',
    'Now ask your partner a question with this word.',
    'Now say it again with I used to... or These days...'
  ],

  games: {
    // Which word? (the meaning)
    pop: [
      { prompt: 'Which word means "to study again what you learned, to get ready for an exam"?', answer: 'revise' },
      { prompt: 'Which word means "a long talk to a big group of students at university"?', answer: 'lecture' },
      { prompt: 'Which word means "making people follow the rules carefully"?', answer: 'strict' },
      { prompt: 'Which word means "the qualification you get after a university course"?', answer: 'degree' },
      { prompt: 'Which word means "work that a teacher gives you to do at home"?', answer: 'homework' },
      { prompt: 'Which word means "to get better, or to make something better"?', answer: 'improve' },
      { prompt: 'Which word means "to finish university and get your degree"?', answer: 'graduate' },
      { prompt: 'Which word means "an area you study at school, like maths or history"?', answer: 'subject' },
      { prompt: 'Which word means "a formal test of what you know"?', answer: 'exam' },
      { prompt: 'Which word means "lessons that you take on the internet"?', answer: 'online course' },
      { prompt: 'Answer with a reason: Do you prefer studying in the morning or at night?', answer: 'e.g. I prefer studying in the morning, because I feel fresh and the house is quiet.' },
      { prompt: 'Answer with a reason: What was your favourite subject at school?', answer: 'e.g. My favourite subject was art, because I love drawing.' },
      { prompt: 'Answer with an example: How do you remember new English words?', answer: 'e.g. I write them in a notebook. For example, I wrote ten new words yesterday.' },
      { prompt: 'Answer in a full sentence: Did you have a lot of homework at school?', answer: 'e.g. Yes, I did. We had homework every evening, so I was always busy.' },
      { prompt: 'Answer with a reason: Would you like to study abroad?', answer: 'e.g. Yes, I would, because I want to meet new people and improve my English.' }
    ],
    // Complete the sentence
    fruit: [
      { prompt: 'Complete the sentence: "She got a ___ in business from a university in London."', answer: 'degree' },
      { prompt: 'Complete the sentence: "My teacher was very ___. We couldn’t use our phones in class."', answer: 'strict' },
      { prompt: 'Complete the sentence: "I’m doing an online ___ in photography."', answer: 'course' },
      { prompt: 'Complete the sentence: "He ___ from university in 2020."', answer: 'graduated' },
      { prompt: 'Complete the sentence: "We have a maths ___ next Friday, so I need to study."', answer: 'exam' },
      { prompt: 'Complete the sentence: "Every evening I do my ___ after dinner."', answer: 'homework' },
      { prompt: 'Complete the sentence: "The ___ was two hours long and the hall was full."', answer: 'lecture' },
      { prompt: 'Complete the sentence: "Reading every day helps you ___ your English."', answer: 'improve' },
      { prompt: 'Complete the sentence: "My favourite ___ at school was history."', answer: 'subject' },
      { prompt: 'Complete the sentence: "Before a test, I ___ my notes in the library."', answer: 'revise' },
      { prompt: 'Answer with a reason: Should students wear a school uniform?', answer: 'e.g. I think they should, because everybody looks the same.' },
      { prompt: 'Answer with your opinion: What makes a good teacher?', answer: 'e.g. In my opinion, a good teacher is patient and explains things clearly.' },
      { prompt: 'Answer with the past and now: How did you study at school, and how do you study now?', answer: 'e.g. I used to study from books, but now I use videos and apps.' },
      { prompt: 'Answer with a reason: Are online courses a good idea?', answer: 'e.g. Yes, I think so, because you can study at any time.' }
    ],
    // Which is correct? (collocations)
    whack: [
      { prompt: "Which is correct? 'I do / make my homework in the evening.'", answer: 'do' },
      { prompt: "Which is correct? 'She passed / succeeded the exam easily.'", answer: 'passed' },
      { prompt: "Which is correct? 'He has a degree in / on business.'", answer: 'in' },
      { prompt: "Which is correct? 'I graduated from / of university last year.'", answer: 'from' },
      { prompt: "Which is correct? 'We take / give an exam every term.'", answer: 'take' },
      { prompt: "Which is correct? 'I was good at / in maths at school.'", answer: 'at' },
      { prompt: "Which is correct? 'I am interested in / on history.'", answer: 'in' },
      { prompt: "Which is correct? 'My teacher was strict about / with homework.'", answer: 'about' },
      { prompt: "Which is correct? 'I want to improve / grow my speaking.'", answer: 'improve' },
      { prompt: "Which is correct? 'I revise for / to my exams in the library.'", answer: 'for' }
    ],
    dice: [
      q('What was your favourite subject at school? Why?', ['My favourite subject was ___ because ___.', 'I really enjoyed ___.'], ['interesting', 'useful', 'fun', 'creative']),
      q('Do you prefer studying in the morning or at night?', ['I prefer studying ___ because ___.', 'I usually study ___.'], ['quiet', 'tired', 'fresh', 'focus']),
      q('Describe your best teacher in three words.', ['My best teacher was ___, ___ and ___.', 'He / She always ___.'], ['patient', 'strict', 'funny', 'kind']),
      q('What do you do when an exam is coming?', ['Before an exam, I ___.', 'I usually revise ___.'], ['revise', 'make notes', 'practise', 'sleep early']),
      q('Would you like to do an online course? Why?', ['I would like to do a course in ___.', 'I think online courses are ___.'], ['flexible', 'cheap', 'useful', 'boring']),
      q('What new skill would you like to learn?', ['I’d like to learn ___ because ___.', 'It would help me to ___.'], ['cook', 'drive', 'code', 'swim'])
    ],
    words: ['SUBJECT', 'DEGREE', 'EXAM', 'REVISE', 'HOMEWORK', 'STRICT', 'LECTURE', 'COURSE', 'IMPROVE', 'TEACHER']
  }
};

export const EDUCATION = ieltsTheme(EXAM, { '4': BAND_4 });
