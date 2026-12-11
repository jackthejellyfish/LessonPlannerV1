/* =========================================================
   STATE
   One shared, mutable state object. Every module imports the
   same live binding — reassigning it here (see resetLessonState)
   is visible to every importer immediately, per the ES module spec.

   Every field is defined ONCE, in createState() below, which serves
   both the first load and every restart. It used to be written out
   twice — an annotated initial object and a compressed copy inside
   resetLessonState() — so a field added to one and forgotten in the
   other became a value that silently survived a lesson restart.
========================================================= */
function createState(lessonId, muted){
  return {
    currentLesson: lessonId,
    currentStage: 1,
    completedStages: new Set(),
    learnIndex: 0,             // Stage 2 slide: the picture examples first, then the rules
    learnStep: 0,              // how much of that slide is shown (its gaps / examples)
    mcIndex: 0,
    mcScore: 0,
    mcAnswered: false,
    mcTimerRAF: null,
    mcAdvanceTimeout: null,  // the pause between an answer and the next question
    mcAdvancePending: false, // that pause was cut short by leaving the stage
    mcStarted: false,   // becomes true the first time the learner actually reaches stage 3
    mcLog: [],          // one entry per question answered: { right, ms, timedOut, q, a } (the results screen)
    mcQStart: 0,        // when the current question's timer started (performance.now())
    semiIndex: 0,
    semiScore: 0,
    semiBank: [],     // chips still available to click, in shuffled order
    semiAnswer: [],   // chips clicked so far, in the order clicked
    semiChecked: false,
    semiTimerRAF: null,
    semiStarted: false, // becomes true the first time the learner actually reaches stage 4
    semiLog: [],        // one entry per sentence: { right, ms, tries, q, a } (the results screen)
    semiTries: 0,       // checks made on the current sentence
    semiQStart: 0,      // when the current sentence was dealt
    dictRevealed: new Set(), // Running dictation: which sentences are showing
    readingSteps: [],        // Reading: per question 0 hidden / 1 question / 2 answer
    diceLast: null,          // Speaking dice: the previous roll (rolling it again crosses it out)
    diceActive: null,        // Speaking dice: the question the dice is on
    diceDone: new Set(),     // Speaking dice: crossed-out questions
    galleryRevealed: new Set(), // Gallery walk: which answers are showing
    galleryShown: new Set(),    // Gallery walk: which pictures the teacher has uncovered on the overview
    galleryFocus: null,      // Gallery walk: the station shown big (null = all six)
    rpRevealed: new Set(),   // Role-play: lines of the model dialogue showing
    findPuzzle: 1,           // Word search: which puzzle (the same number prints the same grid)
    findFound: new Set(),    // Word search: words found on the board
    findShowAll: false,      // Word search: answers showing
    bingoWords: [],          // Bingo: this game's twelve words (indexes into BINGO_CALLS); a card holds nine
    bingoOrder: [],          // Bingo: the order this game calls those words in
    bingoCalled: 0,          // Bingo: how many have been called
    bingoAnswer: false,      // Bingo: the latest call's answer is showing
    bingoView: 'words',      // Bingo: 'words' (the list to copy) or 'play' (the caller)
    qsStarted: false,   // Practice questions (worksheet) set up for this lesson (keeps revealed answers on revisits)
    // IELTS pages (js/stages/ielts.js, 2026-12-08)
    ieltsVocab: 0,           // Vocabulary: the word showing
    ieltsHideWord: false,    // Vocabulary: the word covered, for eliciting it from the picture
    ieltsVocabView: 0,       // Vocabulary: 0 meaning, 1 examples, 2 use it with
    ieltsTip: 0,             // Speaking tips: the tip showing
    ieltsTipStep: 0,         // Speaking tips: how many of its parts are shown (0-3)
    ieltsP2View: 'plan',     // Part 2: the help showing (plan, phrases, model, ask)
    ieltsSet: { 36: 0, 37: 0, 38: 0 }, // Parts 1-3: the set (or cue card) showing
    ieltsAsking: {},         // Parts 1 and 3: the question showing, per part and set ('36-0' -> index)
    ieltsModel: new Set(),   // Parts 1-3: which sets' model answers are showing ('36-0')
    ieltsPracticePage: 0,    // Practice questions: 0 = exercise 1, 1 = exercises 2-4
    ieltsPracticeShown: new Set(), // Practice questions: the answers showing ('match:3')
    // The four IELTS activities added 2026-12-11 (js/stages/ieltsExtra.js)
    ieltsSay: 0,             // Don't Say It!: the question showing
    ieltsSayShown: false,    // Don't Say It!: its good starts showing
    ieltsSayScores: [0, 0],  // Don't Say It!: a score per team (2-4 teams)
    ieltsOpinion: 0,         // Opinion Line: the statement showing
    ieltsOpinionView: 'say', // Opinion Line: the help showing (say, for, against, switch)
    ieltsVotes: {},          // Opinion Line: per statement, five counts (strongly disagree ... strongly agree)
    ieltsExam: 0,            // Be the Examiner: the answer showing
    ieltsExamGuess: {},      // Be the Examiner: the class's guess per answer (4-7)
    ieltsExamShown: new Set(), // Be the Examiner: answers whose band is showing
    ieltsMockTest: 0,        // Mock test: test A (0) or B (1)
    ieltsMockPart: 0,        // Mock test: 0 Part 1, 1 Part 2, 2 Part 3, 3 Feedback
    popTeams: [],
    popCurrentTeam: 0,
    popQuestionOrder: [],  // the questions this game asks, one per turn (pickQuestions, js/questionDeck.js); every game's xQuestionOrder is the same
    popTurnsPlayed: 0,
    popScore: 0,           // pops scored in the round currently in progress
    popPlayers: 2,         // how many of the team pop at once (teacher's picker, 1-5)
    popQuestionsAsked: 0,  // how far through popQuestionOrder (one question per player)
    popRoundActive: false,
    popRoundRAF: null,
    popMultiplierUntil: 0,  // performance.now() timestamp — while in the future, all scoring doubles
    wheelTeams: [],
    wheelCurrentTeam: 0,
    wheelQuestionOrder: [],
    wheelTurnsPlayed: 0,
    wheelUsedSegments: [],   // parallel boolean array, one per WHEEL_QUESTIONS segment — true once spun
    wheelRoundActive: false, // true while the spin animation is running
    wheelRoundRAF: null,
    wheelParticles: [],
    fruitTeams: [],
    fruitCurrentTeam: 0,
    fruitQuestionOrder: [],
    fruitTurnsPlayed: 0,
    fruitScore: 0,
    fruitRoundActive: false,
    fruitRoundRAF: null,
    fruitShapes: [],           // live uncut shapes + flying cut halves this round
    fruitParticles: [],
    fruitSwipeTrail: [],       // recent blade-swipe points: { x, y, createdAt }, fades and is used for cut detection
    // Stage 14 (Whack-a-Monster)
    whackTeams: [],
    whackCurrentTeam: 0,
    whackQuestionOrder: [],
    whackQuestionsAsked: 0, // one per lane each turn, so this runs ahead of the turn count
    whackTurnsPlayed: 0,
    whackScore: 0,
    whackRoundActive: false,
    whackRoundRAF: null,
    whackColumns: 4,      // lanes the jellyfish come up in (1-5), the teacher's choice
    // Stage 16 (Ninja Jump)
    jumpTeams: [],
    jumpCurrentTeam: 0,
    jumpQuestionOrder: [],
    jumpTurnsPlayed: 0,
    jumpScore: 0,
    jumpRoundActive: false,
    jumpRoundRAF: null,
    jumpLevel: 0,         // which level is up next (0-based); laps move it on, the teacher can pick
    jumpSeconds: 10,      // round length, the teacher's choice (10/15/20/30)
    zombieTeams: [],
    zombieCurrentTeam: 0,
    zombieQuestionOrder: [],
    zombieTurnsPlayed: 0,
    zombieScore: 0,
    zombieRoundActive: false,
    zombieRoundRAF: null,
    zombieLevel: 0,       // which level is up next (0-based); laps move it on, the teacher can pick
    danceTeams: [],
    danceCurrentTeam: 0,
    danceQuestionOrder: [],
    danceTurnsPlayed: 0,
    danceScore: 0,
    danceRoundActive: false,
    danceRoundRAF: null,
    danceSong: 0,         // Jelly Dance song up next (0-based); laps move it on, the teacher can pick
    dancePlayers: 1,      // Jelly Dance: how many dance at once (1-4), the teacher's picker; a highway each
    danceChars: [0, 1, 2, 3], // Jelly Dance: each player's dancer (js/danceCharacters.js), all different
    danceQuestionsAsked: 0, // how far through danceQuestionOrder (one question per player)
    roadTeams: [],
    roadCurrentTeam: 0,
    roadQuestionOrder: [],
    roadTurnsPlayed: 0,
    roadScore: 0,
    roadRoundActive: false,
    roadRoundRAF: null,
    roadLevel: 0,         // Rocket Road level up next (0-based); laps move it on, the teacher can pick
    sledTeams: [],
    sledCurrentTeam: 0,
    sledQuestionOrder: [],
    sledTurnsPlayed: 0,
    sledScore: 0,
    sledRoundActive: false,
    sledRoundRAF: null,
    sledLevel: 0,         // Jelly Sledge level up next (0-based); laps move it on, the teacher can pick
    frogTeams: [],
    frogCurrentTeam: 0,
    frogQuestionOrder: [],
    frogQuestionsAsked: 0, // how far through frogQuestionOrder (one question per player)
    frogTurnsPlayed: 0,
    frogScore: 0,
    frogRoundActive: false,
    frogRoundRAF: null,
    frogPlayers: 1,       // Frog Feast: how many frogs (players) at once, 1-4
    cakeTeams: [],
    cakeCurrentTeam: 0,
    cakeQuestionOrder: [],
    cakeQuestionsAsked: 0,
    cakeTurnsPlayed: 0,
    cakeScore: 0,
    cakeRoundActive: false,
    cakeRoundRAF: null,
    cakePlayers: 1,       // Cake Tower: how many cakes (players) at once, 1-4
    sealTeams: [],
    sealCurrentTeam: 0,
    sealQuestionOrder: [],
    sealQuestionsAsked: 0,
    sealTurnsPlayed: 0,
    sealScore: 0,
    sealRoundActive: false,
    sealRoundRAF: null,
    sealPlayers: 1,       // Seal Sumo: how many seals (players) at once, 1-4
    beeTeams: [],
    beeCurrentTeam: 0,
    beeQuestionOrder: [],
    beeQuestionsAsked: 0,
    beeTurnsPlayed: 0,
    beeScore: 0,
    beeRoundActive: false,
    beeRoundRAF: null,
    beePlayers: 1,        // Busy Bees: how many bees (players) at once, 1-4
    seaTeams: [],         // Sea Ladders: each team also has `char` (its character) and `pos` (its square, 0 = the start)
    seaCurrentTeam: 0,
    seaQuestionOrder: [],
    seaQuestionsAsked: 0,
    seaTurnsPlayed: 0,
    seaPhase: 'intro',    // intro | question | roll | rolling | moving | done | finishing | over
    seaRAF: null,
    seaForceRoll: 0,      // tests only: the next roll
    // Word Race (js/stages/wordrace.js) and Word Snake (js/stages/wordsnake.js), 2026-12-08
    raceWord: null,          // the word the machine landed on
    raceScores: [],          // { id, name, word, pts }, every player this lesson
    snakeTeams: [],
    snakeCurrentTeam: 0,
    snakeTurnsPlayed: 0,
    snakeScore: 0,
    snakeRoundActive: false,
    snakeRoundRAF: null,
    // Reef Rescue (js/stages/reef.js), 2026-12-08: each team also has
    // `towers` ([{ pad, kind, level }], its reef) and `pearls`.
    reefTeams: [],
    reefCurrentTeam: 0,
    reefQuestionOrder: [],
    reefQuestionsAsked: 0,
    reefTurnsPlayed: 0,
    reefPhase: 'idle',      // idle | question | build | wave | cheer
    reefPick: 'octo',       // the sea friend picked in the shop
    reefRoundActive: false,
    reefRoundRAF: null,
    // Draw It! (js/stages/drawit.js), 2026-12-08: a round is for every team.
    drawTeams: [],
    drawRound: 0,            // rounds finished
    drawQuestionOrder: [],
    drawQuestionsAsked: 0,
    drawPhase: 'idle',       // idle | ready | drawing | down | questions | judge | won | over
    drawDeck: [],            // the picture kinds still to come (indexes into js/drawPictures.js)
    drawLastKind: -1,
    drawPicture: null,       // { name, parts }, this round's
    drawRight: [],           // per team, this round: true / false / null (not asked yet)
    drawWinners: [],         // this round's best picture(s), picked before the questions
    shakeTeams: [],
    shakeCurrentTeam: 0,
    shakeQuestionOrder: [],
    shakeQuestionsAsked: 0,
    shakeTurnsPlayed: 0,
    shakeScore: 0,
    shakeRoundActive: false,
    shakeRoundRAF: null,
    sushiTeams: [],
    sushiCurrentTeam: 0,
    sushiQuestionOrder: [],
    sushiQuestionsAsked: 0,
    sushiTurnsPlayed: 0,
    sushiScore: 0,
    sushiRoundActive: false,
    sushiRoundRAF: null,
    sushiMode: 'memory',    // Sushi Spell: how the words are given: see | memory | clue | free (any word)
    deepTeams: [],
    deepCurrentTeam: 0,
    deepQuestionOrder: [],
    deepQuestionsAsked: 0,
    deepTurnsPlayed: 0,
    deepScore: 0,
    deepRoundActive: false,
    deepRoundRAF: null,
    deepMode: 'memory',     // Deep Sea Spell: the same
    quizTeams: [],        // Quiz Show: each team also keeps a `streak` (right in a row)
    quizQuestions: [],    // [{ q, ch: { correct, options } }], one per question of the show
    quizIndex: 0,
    quizPhase: 'intro',   // intro | starting | live | answered | over
    quizBuzzed: null,     // the team answering now
    quizLocked: [],       // teams out of this question (answered wrong)
    quizTimeLeft: 0,
    quizRAF: null,
    muted
  };
}

export let state = createState('comparatives', false);

// Restarts the whole lesson. Reassigns the exported `state` binding —
// every module that imported { state } sees the new object immediately.
// Only the lesson choice and the mute setting carry across.
export function resetLessonState(lessonId = state.currentLesson){
  state = createState(lessonId, state.muted);
}
