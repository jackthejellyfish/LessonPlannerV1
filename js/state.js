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
    learnIndex: 0,             // Stage 2 slide: the rules first, then the worked examples
    mcIndex: 0,
    mcScore: 0,
    mcAnswered: false,
    mcTimerRAF: null,
    mcAdvanceTimeout: null,  // the pause between an answer and the next question
    mcAdvancePending: false, // that pause was cut short by leaving the stage
    mcStarted: false,   // becomes true the first time the learner actually reaches stage 3
    semiIndex: 0,
    semiScore: 0,
    semiBank: [],     // chips still available to click, in shuffled order
    semiAnswer: [],   // chips clicked so far, in the order clicked
    semiChecked: false,
    semiTimerRAF: null,
    semiStarted: false, // becomes true the first time the learner actually reaches stage 4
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
    bingoOrder: [],          // Bingo: the order this game calls the words in (indexes)
    bingoCalled: 0,          // Bingo: how many have been called
    bingoAnswer: false,      // Bingo: the latest call's answer is showing
    bingoCheck: null,        // Bingo: the card number being checked (null = none)
    qsStarted: false,   // Practice questions (worksheet) set up for this lesson (keeps revealed answers on revisits)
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
    invTeams: [],
    invCurrentTeam: 0,
    invQuestionOrder: [],
    invTurnsPlayed: 0,
    invScore: 0,
    invLives: 3,
    invRoundActive: false,
    invRoundRAF: null,
    invShip: { x: 90, targetX: 90, vx: 0 },  // world units: 100 tall, worldW wide
    invProjectiles: [],
    invEnemies: [],
    invPickups: [],
    invParticles: [],
    invShockwaves: [],      // expanding rings fired on every enemy kill: { x, y, color, big, createdAt }
    invStars: [],           // starfield background positions, generated once on first render
    invRapidFireUntil: 0,
    invSpreadUntil: 0,      // Spread Shot power-up: 3 bolts at once until this time (ms)
    invLastShotAt: 0,
    invBossSpawnedThisRound: false,
    invBossTimeout: null,
    wheelTeams: [],
    wheelCurrentTeam: 0,
    wheelQuestionOrder: [],
    wheelTurnsPlayed: 0,
    wheelUsedSegments: [],   // parallel boolean array, one per WHEEL_QUESTIONS segment — true once spun
    wheelRoundActive: false, // true while the spin animation is running
    wheelRoundRAF: null,
    wheelParticles: [],
    billiardsTeams: [],
    billiardsCurrentTeam: 0,
    billiardsQuestionOrder: [],
    billiardsTurnsPlayed: 0,
    billiardsTurnScore: 0,     // points earned so far in the shot currently in progress
    billiardsBalls: [],        // cue ball + object balls this turn: {x,y,vx,vy,r,value,color,isCue,pocketed}
    billiardsShotFired: false, // true once the cue ball is struck, until the shot resolves
    billiardsRoundActive: false,
    billiardsRoundRAF: null,
    billiardsParticles: [],
    neonTeams: [],
    neonCurrentTeam: 0,
    neonQuestionOrder: [],
    neonTurnsPlayed: 0,
    neonScore: 0,
    neonLives: 3,
    neonRoundActive: false,
    neonRoundRAF: null,
    neonPlayer: { x: 95, y: 55 },  // world units: the arena is 100 tall, worldW wide
    neonBullets: [],
    neonShrapnel: [],          // Nova Bomb's flying shrapnel — see triggerNeonNovaBomb
    neonEnemies: [],
    neonPickups: [],
    neonParticles: [],
    neonPowerUntil: 0,         // Power Core pickup — piercing, double-damage shots until this time (ms)
    neonOverdriveUntil: 0,     // Overdrive pickup — faster fire and faster bolts until this time
    neonSpreadUntil: 0,        // Spread Core pickup — 5-bolt fan until this time
    neonLastShotAt: 0,
    neonInvulnUntil: 0,        // brief invulnerability window after a life is lost
    neonBossSpawnedThisRound: false,
    neonBossTimeout: null,
    neonLevel: 0,              // Jelly Blaster level up next (0-based); laps move it on, the teacher can pick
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
    // Stage 13 (Hoop Shot)
    hoopTeams: [],
    hoopCurrentTeam: 0,
    hoopQuestionOrder: [],
    hoopTurnsPlayed: 0,
    hoopScore: 0,
    hoopShotsLeft: 0,
    hoopRoundActive: false,
    hoopRoundRAF: null,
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
