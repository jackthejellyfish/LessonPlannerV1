import { state } from '../state.js';
import { goToStage } from '../navigation.js';
import { askTeamQuestion } from '../questionChoices.js';
import { pickQuestions } from '../questionDeck.js';
import { beginRounds, gameTurns } from '../gameRounds.js';
import { ensureAudio, audioOut, sfxRisingChime } from '../audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from '../teamColorPicker.js';
import { renderGameIntro } from '../gameIntro.js';
import { ZOMBIE_QUESTIONS, bankOf } from '../content/stage17-zombies.js';
import { createCanvasResizer } from '../canvasGame.js';
import { drawGlow, createBackdrop } from '../canvasGlow.js';
import { stepParticles, frameFactor } from '../canvasEffects.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from '../teamGameFlow.js';
import { createTimerHud, setTimerFill } from '../hud.js';
import { particleCount, noteFrame } from '../quality.js';
import * as S from '../synth.js';
import { DANCE_CHARS, drawOutfit } from '../danceCharacters.js';
import { characterRows } from '../characterPicker.js';

/* =========================================================
   STAGE 22 — JELLY DANCE (added 2026-12-02)
   "Like Dance Dance Revolution / Guitar Hero, underwater and jellyfish
   themed: fun vibrant animations and different songs/patterns that make
   the jellyfish dance."

   A team answers a question (a review mix from the other games, the
   same pool as Zombie Dash), then a song plays. Bubbles fall down four
   lanes onto four arrow pads; hit each one as it reaches its pad with
   the arrow keys (or D F J K), or tap the pad on the board. Up to four
   players, one per arrow. Every hit makes Jack the jellyfish dance the
   move for that arrow (lean left, squash, jump, lean right); a run of
   hits (a combo) earns bonuses, and at 20 in a row the party goes
   FEVER (double points, the backup dancers go wild). Ten songs in ten
   styles, easy to expert; each lap of turns moves on a song and the
   teacher can pick one between turns.

   MORE MOVES, HARDER SONGS (2026-12-04). Each arrow has three moves
   that get fancier as the combo builds (under 10, 10 to 19, FEVER),
   two arrows hit together make a move of their own (Splits, Twist,
   Wave), and every 10 in a row is a spin or, every 20, a backflip.
   The move's name shows under Jack, and once the combo is going the
   backup dancers copy him, one after another. Five new songs: reggae,
   salsa, rock, techno and drum & bass, the last two at a new Expert
   level (faster, quicker bubbles, a double note every two beats).

   THE MUSIC is synthesised (Web Audio), like every sound in this app:
   drums, bass, a chord stab and the lead tune, scheduled a moment ahead
   on the audio clock while the round runs. The NOTES are the tune: each
   note of the melody is a bubble, in the lane for how high it is (low
   notes left, high notes right), so the bubbles always land on the
   music. Easy songs keep only the notes on the beat; hard ones add the
   in-between notes and double notes.

   TIMING. Visuals and judging run on performance.now(), mapped onto
   the audio clock at the start (so a suspended or muted audio context
   never stalls the game), less the output latency so a bubble reaches
   its pad when the note is heard. Perfect within 75ms, Good within
   150ms. A press with no bubble near breaks the combo (mashing every
   arrow is not a strategy).

   FAIR SCORING (2026-12-10: "students picked the hardest level and got
   the most points despite missing a load of notes; they could just
   spam. There should be punishment for missing notes"). A missed bubble
   costs a point, and so does a press with no bubble on its arrow, so
   mashing loses points and a hard song only pays if it is played well.
   A player's points never go below 0 in a turn. Three new songs the
   same day: hip-hop, swing and K-pop.

   PLAYERS (2026-12-06: "we need a player count selector, as multiple
   people can play this"). The teacher picks 1-4 players between turns,
   like Whack-a-Jelly's lanes. One player is the original game. With
   more, each player answers a question, then gets a highway of their
   own side by side (the same bubbles on each, the same song), their
   own dancer at the top of it (Jack is player 1) and their own keys:
   A S D F, the arrows, U I O P and 7 8 9 0, or tap their own pads.
   Every player keeps their own combo and FEVER; the team scores the
   lot. "Get ready!" then Go starts the song, as in Whack.

   CHARACTERS (2026-12-06: "character selection would be great"):
   eight jellyfish with outfits, js/danceCharacters.js. Since 2026-12-07
   ("the character select should replace the team colour picker") each
   TEAM picks its dancer on the team screen, in place of a colour (the
   dancer's colour is the team's colour): that dancer is player 1. With
   more players, players 2-4 pick theirs between turns (the Dancers
   picker over the song picker). The backup dancers are three of the
   characters nobody is using.

   Performance: each song's backdrop (gradient, light beams, the highway
   and the stage) is drawn once per canvas size. Per frame: the notes,
   four pads, Jack, three backup dancers, a disco ball, particles. One
   loop per round; nothing runs between turns (one still frame).
========================================================= */
const LANES = 4;
const LANE_COLORS = ['#FF6FB5', '#4DE1FF', '#FFD84D', '#7CFF8A'];
const LANE_KEYS = [['arrowleft', 'd'], ['arrowdown', 'f'], ['arrowup', 'j'], ['arrowright', 'k']];
// Two players or more: a highway and keys each (see PLAYERS above).
const DANCE_MAX_PLAYERS = 4;
const PLAYER_KEYS = [['a', 's', 'd', 'f'], ['arrowleft', 'arrowdown', 'arrowup', 'arrowright'], ['u', 'i', 'o', 'p'], ['7', '8', '9', '0']];
const PLAYER_KEY_LABELS = ['A S D F', '\u2190 \u2193 \u2191 \u2192', 'U I O P', '7 8 9 0'];
// The team's own dancer (picked on the team screen; its colour is the
// team's colour).
function teamChar(){
  const t = state.danceTeams && state.danceTeams[state.danceCurrentTeam];
  const k = t ? DANCE_CHARS.findIndex(c => c.color === t.color) : -1;
  return k >= 0 ? k : 0;
}
// Player i's dancer: player 1 is the team's, the rest from the Dancers
// picker (one each, all different).
function charOf(i){
  if(i === 0) return DANCE_CHARS[teamChar()];
  const k = state.danceChars && state.danceChars[i];
  return DANCE_CHARS[Number.isInteger(k) ? k : i] || DANCE_CHARS[0];
}
const ARROW_ANGLE = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];   // ← ↓ ↑ → (the arrow shape points right)
const PERFECT_S = 0.075;
const GOOD_S = 0.15;
const WINDOW_S = 0.2;          // a press this close to a bubble is a try at it
const POINTS_PERFECT = 2;
const POINTS_GOOD = 1;
const COMBO_BONUS_EVERY = 10;
const COMBO_BONUS = 3;
const MISS_PENALTY = 1;        // a bubble that got away
const WHIFF_PENALTY = 1;       // a press with no bubble on its arrow
const FEVER_AT = 20;
const LEAD_IN_S = 0.35;        // from Begin to the first beat of the count-in

/* =========================================================
   SONGS
   Each song: tempo, key, a four-chord loop (scale degrees, one chord a
   bar), a drum and bass style, and a tune as two 4-bar phrases (A, B),
   eight eighth-notes a bar: scale degrees 1-9 or '.' for a rest. `form`
   strings the phrases together. The chart (the bubbles) comes from the
   tune (see buildChart).
========================================================= */
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const SONGS = [
  {
    name: 'Bubble Pop', diff: 'easy', bpm: 100, root: 60, scale: MAJOR, chords: [1, 5, 6, 4], style: 'pop', scroll: 1.75,
    colors: ['#2BC4D8', '#1B6FA8', '#FF7CC8'],
    A: ['3 . 5 . 8 . 5 .', '7 . 5 . 2 . 5 .', '6 . 8 . 6 . 3 .', '4 . 6 . 5 . . .'],
    B: ['8 . 8 7 6 . 5 .', '5 . 7 . 9 . 7 .', '8 . 6 . 3 . 6 .', '4 . 3 . 2 . 1 .'],
    form: 'AB'
  },
  {
    name: 'Coral Groove', diff: 'easy', bpm: 108, root: 57, scale: MINOR, chords: [1, 6, 3, 7], style: 'funk', scroll: 1.65,
    colors: ['#FF7A5C', '#7A2E6E', '#FFD84D'],
    A: ['1 . 3 . 5 . 3 5', '6 . 5 . 3 . . .', '5 . 3 . 5 6 5 .', '4 . 2 . 4 5 . .'],
    B: ['8 . 8 . 7 . 5 .', '6 . 8 . 6 . 5 .', '5 . 3 . 5 . 8 .', '7 . 5 . 4 . 2 .'],
    form: 'AB'
  },
  {
    name: 'Tidal Twist', diff: 'medium', bpm: 118, root: 65, scale: MAJOR, chords: [1, 6, 2, 5], style: 'twist', scroll: 1.5,
    colors: ['#1FC8A8', '#0F4C6E', '#FFE45C'],
    A: ['1 3 5 . 3 5 8 .', '6 . 5 3 6 . 5 .', '2 4 6 . 4 6 9 .', '7 . 5 . 2 . 5 .'],
    B: ['8 . 5 . 8 . 9 8', '6 . 3 . 6 . 8 .', '4 . 6 . 9 . 6 .', '5 . 7 . 5 4 3 2'],
    form: 'ABA'
  },
  {
    name: 'Deep Sea Disco', diff: 'medium', bpm: 124, root: 62, scale: MINOR, chords: [1, 6, 7, 1], style: 'disco', scroll: 1.4,
    colors: ['#B04CFF', '#260B4E', '#FF4FD8'],
    A: ['1 . 1 3 5 . 3 .', '6 . 6 5 3 . 5 .', '7 . 7 5 4 . 2 .', '3 . 5 . 8 . 5 .'],
    B: ['8 . 7 8 . 8 7 5', '6 . 5 6 . 8 6 5', '7 . 5 7 . 9 7 5', '8 . 5 . 3 . 1 .'],
    form: 'ABA'
  },
  {
    name: 'Jelly Jam', diff: 'hard', bpm: 132, root: 55, scale: MAJOR, chords: [1, 5, 6, 4], style: 'jam', scroll: 1.25,
    colors: ['#FF5C8A', '#1E2A78', '#5CFFE4'],
    A: ['1 3 5 3 8 5 3 5', '2 5 7 5 9 7 5 7', '3 6 8 6 3 6 8 .', '4 6 8 6 4 . 5 .'],
    B: ['8 . 8 7 8 9 8 5', '7 . 7 5 7 9 7 5', '6 . 6 8 6 5 3 .', '4 . 5 . 6 . 7 .'],
    form: 'ABA'
  },
  // The five added 2026-12-04, each a new style.
  {
    name: 'Reef Reggae', diff: 'medium', bpm: 92, root: 57, scale: MINOR, chords: [1, 4, 6, 5], style: 'reggae', scroll: 1.6,
    colors: ['#52D681', '#0D3B2E', '#FFCE3A'],
    A: ['5 . 5 . 3 . 1 .', '4 . 4 . 6 . . .', '5 . 5 . 6 . 8 .', '7 . 5 . 3 . . .'],
    B: ['8 . . 7 . . 5 .', '6 . . 5 . . 4 .', '3 . 5 . 3 . 2 .', '1 . . . . . . .'],
    form: 'AB'
  },
  {
    name: 'Salsa Shells', diff: 'hard', bpm: 124, root: 62, scale: MINOR, chords: [1, 4, 5, 1], style: 'salsa', scroll: 1.35,
    colors: ['#FF9F1C', '#5A1846', '#2EC4B6'],
    A: ['1 3 5 . 3 . 5 6', '5 . 4 . 3 . 2 .', '4 . 6 . 8 7 6 .', '5 . 7 . 5 . . .'],
    B: ['8 . 8 7 8 . 5 .', '6 . 6 5 6 . 4 .', '5 . 5 4 5 . 7 .', '8 . 5 . 3 . 1 .'],
    form: 'ABA'
  },
  {
    name: 'Shark Rock', diff: 'hard', bpm: 140, root: 64, scale: MINOR, chords: [1, 6, 7, 1], style: 'rock', scroll: 1.3,
    colors: ['#FF3B3B', '#2B0F14', '#FFB347'],
    A: ['1 . 1 3 4 . 3 1', '6 . 5 . 4 . 3 .', '1 . 1 3 4 . 5 6', '7 . 5 . . . . .'],
    B: ['8 . 8 . 7 . 5 .', '6 . 6 . 5 . 4 .', '5 . 5 6 7 . 8 .', '7 . 6 . 5 . 3 .'],
    form: 'ABA'
  },
  {
    name: 'Tsunami Techno', diff: 'expert', bpm: 148, root: 62, scale: MINOR, chords: [1, 1, 6, 7], style: 'techno', scroll: 1.12,
    colors: ['#00F0FF', '#081A3A', '#FF00C8'],
    A: ['1 3 5 8 5 3 1 3', '6 5 3 5 6 8 6 5', '1 3 5 8 9 8 5 3', '7 5 4 2 7 5 4 .'],
    B: ['8 8 7 5 8 8 7 5', '6 6 5 3 6 6 5 3', '4 6 8 6 4 6 8 9', '8 7 5 3 2 . 1 .'],
    form: 'ABA'
  },
  {
    name: 'Abyss Rave', diff: 'expert', bpm: 160, root: 57, scale: MINOR, chords: [1, 6, 4, 5], style: 'dnb', scroll: 1.0,
    colors: ['#B6FF3B', '#120A2A', '#7A5CFF'],
    A: ['1 . 3 5 8 . 5 3', '6 . 8 6 5 3 . 5', '4 . 6 8 9 . 8 6', '5 7 5 3 2 . 3 5'],
    B: ['8 7 8 . 5 6 5 .', '6 5 6 . 3 4 3 .', '4 3 4 6 8 9 8 6', '7 . 5 . 2 . 1 .'],
    form: 'ABA'
  },
  // The three added 2026-12-10 ("a few new songs would be good too").
  {
    name: 'Octopus Hip-Hop', diff: 'easy', bpm: 88, root: 57, scale: MINOR, chords: [1, 6, 4, 5], style: 'hiphop', scroll: 1.75,
    colors: ['#8338EC', '#140D2B', '#3A86FF'],
    A: ['1 . 3 . 5 . 3 .', '6 . 5 . 3 . . .', '1 . 3 . 5 . 8 .', '7 . 5 . 4 . . .'],
    B: ['8 . . . 7 . 5 .', '6 . . . 5 . 3 .', '4 . 5 . 6 . 5 .', '3 . 2 . 1 . . .'],
    form: 'AB'
  },
  {
    name: 'Seahorse Swing', diff: 'medium', bpm: 112, root: 60, scale: MAJOR, chords: [1, 6, 2, 5], style: 'swing', scroll: 1.5,
    colors: ['#FFB703', '#3A1C5C', '#FB8500'],
    A: ['5 . 3 . 5 . 6 .', '5 . 3 . 1 . . .', '2 . 4 . 6 . 4 5', '5 . 7 . 5 . . .'],
    B: ['8 . 7 . 6 . 5 .', '6 . 5 . 4 . 3 .', '4 . 6 . 8 . 6 5', '5 . 2 . 1 . . .'],
    form: 'ABA'
  },
  {
    name: 'Starfish K-Pop', diff: 'hard', bpm: 128, root: 62, scale: MAJOR, chords: [6, 4, 1, 5], style: 'kpop', scroll: 1.3,
    colors: ['#FF66C4', '#2D1B69', '#7DF9FF'],
    A: ['3 5 6 . 5 3 2 .', '3 5 6 8 6 . 5 .', '1 3 5 . 3 5 6 .', '5 . 3 . 2 . 3 .'],
    B: ['8 . 8 9 8 . 6 .', '6 . 6 8 6 . 5 .', '4 5 6 . 8 . 9 8', '6 . 5 . 3 . 1 .'],
    form: 'ABA'
  }
];
const DIFF_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert' };
function currentSong(){ return SONGS[state.danceSong] || SONGS[0]; }

// Scale degree (1 = the key note) to a MIDI note number, and to Hz.
function degMidi(song, deg, octave = 0){
  const d = deg - 1;
  return song.root + 12 * (Math.floor(d / 7) + octave) + song.scale[((d % 7) + 7) % 7];
}
// Low notes on the left, high on the right.
const LANE_OF_DEG = [0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 3];
const parseBar = (s) => s.trim().split(/\s+/).map(t => t === '.' ? null : Number(t));

// The song's bars and its bubbles. Bar 0 is the count-in, then the tune,
// then one bar to finish on.
function buildSong(song){
  const beat = 60 / song.bpm;
  const bar = beat * 4;
  const tune = [...song.form].flatMap(p => song[p]).map(parseBar);
  const chart = [];
  tune.forEach((steps, b) => {
    steps.forEach((deg, s) => {
      if(deg == null) return;
      const off = s % 2 === 1;
      if(song.diff === 'easy' && off) return;
      if(song.diff === 'medium' && off && steps[s - 1] != null) return;   // no quick runs
      const t = (b + 1) * bar + s * beat / 2;
      const lane = LANE_OF_DEG[Math.min(LANE_OF_DEG.length - 1, deg - 1)];
      chart.push({ t, lane, hit: false, judged: false });
      // Hard: the first note of each bar is a double (two arrows at once);
      // expert: the first note of every half bar.
      if((song.diff === 'hard' && s === 0) || (song.diff === 'expert' && s % 4 === 0)){
        chart.push({ t, lane: (lane + 2) % LANES, hit: false, judged: false });
      }
    });
  });
  return { beat, bar, tune, chart, bars: tune.length + 2, end: (tune.length + 2) * bar };
}

/* =========================================================
   THE BAND (Web Audio, scheduled ahead on the audio clock)
   Everything goes through songBus, which is unplugged when a round is
   cancelled, so leaving the stage silences the song at once.
========================================================= */
let songBus = null;
// The instruments live in js/synth.js (shared with the game music);
// these play them into this round's songBus.
const kick = (ctx, t, v) => S.kick(ctx, songBus, t, v);
const noiseHit = (ctx, t, o) => S.noiseHit(ctx, songBus, t, o);
const snare = (ctx, t, v) => S.snare(ctx, songBus, t, v);
const clap = (ctx, t) => S.clap(ctx, songBus, t);
const hat = (ctx, t, v, open) => S.hat(ctx, songBus, t, v, open);
const tom = (ctx, t, f, v) => S.tom(ctx, songBus, t, f, v);
const bassNote = (ctx, t, midi, dur) => S.bassNote(ctx, songBus, t, midi, dur);
const leadNote = (ctx, t, midi, dur, wave) => S.leadNote(ctx, songBus, t, midi, dur, wave, 0.07);
const stab = (ctx, t, midis, dur, peak = 0.035, wave = 'triangle') => S.stab(ctx, songBus, t, midis, dur, peak, wave);
const blip = (ctx, t, freq, peak) => S.blip(ctx, songBus, t, freq, peak);

// Drum and bass patterns by style: 16 steps a bar (sixteenths) for the
// drums, 8 (eighths) for the bass: r root, o octave, f fifth, . rest.
const STYLES = {
  pop:   { kick: [0, 8, 10], snare: [4, 12], clap: [], hat: [0, 2, 4, 6, 8, 10, 12, 14], open: [], bass: 'r . r . r . o .', stabs: [0, 8], wave: 'triangle' },
  funk:  { kick: [0, 6, 10], snare: [4, 12], clap: [], hat: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], open: [14], bass: 'r . . r . r o .', stabs: [3, 11], wave: 'square' },
  twist: { kick: [0, 8], snare: [], clap: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], open: [6], bass: 'r . f . r . f .', stabs: [2, 6, 10, 14], wave: 'triangle' },
  disco: { kick: [0, 4, 8, 12], snare: [], clap: [4, 12], hat: [0, 4, 8, 12], open: [2, 6, 10, 14], bass: 'r o r o r o r o', stabs: [2, 6, 10, 14], wave: 'square' },
  jam:   { kick: [0, 4, 8, 12, 14], snare: [4, 12], clap: [12], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], open: [], bass: 'r r o r f . o r', stabs: [0, 6, 12], wave: 'sawtooth' },
  // 2026-12-04. Reggae: the one drop (kick and snare together on beat
  // three) and chords on the off-beats. Salsa: a clave on the woodblock,
  // congas on the toms. Rock: power chords. Techno: four on the floor
  // and an off-beat bass. Drum & bass: a fast broken beat.
  reggae: { kick: [8], snare: [8], clap: [], hat: [2, 6, 10, 14], open: [], bass: 'r . . r f . r .', stabs: [2, 6, 10, 14], wave: 'triangle' },
  salsa:  { kick: [0, 8], snare: [], clap: [], hat: [0, 2, 4, 6, 8, 10, 12, 14], open: [], block: [0, 3, 6, 10, 12], tom: [7, 14, 15], bass: 'r . . f . . o .', stabs: [2, 5, 9, 12], wave: 'square' },
  rock:   { kick: [0, 6, 8], snare: [4, 12], clap: [], hat: [0, 2, 4, 6, 8, 10, 12, 14], open: [14], bass: 'r r r r r r r r', stabs: [0, 8], stabWave: 'sawtooth', wave: 'sawtooth' },
  techno: { kick: [0, 4, 8, 12], snare: [], clap: [4, 12], hat: [0, 4, 8, 12], open: [2, 6, 10, 14], bass: '. r . r . r . r', stabs: [3, 11], wave: 'square' },
  dnb:    { kick: [0, 10], snare: [4, 12], clap: [], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], open: [], bass: 'r . . . o . r .', stabs: [], wave: 'sawtooth' },
  // 2026-12-10. Hip-hop: a laid-back beat with a late kick. Swing: a
  // shuffled hat and a walking bass. K-pop: four on the floor, bright
  // stabs and a bouncing bass.
  hiphop: { kick: [0, 7, 10], snare: [4, 12], clap: [], hat: [0, 2, 4, 6, 8, 10, 12, 14], open: [], bass: 'r . . r . . f .', stabs: [0], wave: 'triangle' },
  swing:  { kick: [0, 8], snare: [], clap: [4, 12], hat: [0, 3, 4, 7, 8, 11, 12, 15], open: [], bass: 'r . f . o . f .', stabs: [4, 12], wave: 'triangle' },
  kpop:   { kick: [0, 4, 8, 12], snare: [], clap: [4, 12], hat: [2, 6, 10, 14], open: [14], bass: 'r o r o f . r .', stabs: [0, 3, 6, 10], wave: 'square' }
};

const STYLE_NAMES = { pop: 'Pop', funk: 'Funk', twist: 'Twist', disco: 'Disco', jam: 'Party', reggae: 'Reggae', salsa: 'Salsa', rock: 'Rock', techno: 'Techno', dnb: 'Drum & bass', hiphop: 'Hip-hop', swing: 'Swing', kpop: 'K-pop' };

// Schedules every sixteenth whose time falls before `until` (audio time).
function scheduleMusic(ctx, until){
  const song = round.song, st = STYLES[song.style], plan = round.plan;
  const six = plan.beat / 4;
  while(round.nextStep < plan.bars * 16){
    const t = round.audioStart + round.nextStep * six;
    if(t >= until) break;
    const bar = Math.floor(round.nextStep / 16), s = round.nextStep % 16;
    round.nextStep++;
    // Already past (the tab was hidden and frames stopped): skip it, or
    // every missed note would play at once when the class comes back.
    if(t < ctx.currentTime - 0.05) continue;
    if(bar === 0){
      // The count-in: a hat on every eighth and a blip on each beat
      // (higher on the last).
      if(s % 2 === 0) hat(ctx, t, 0.7);
      if(s % 4 === 0) blip(ctx, t, s === 12 ? 1320 : 880);
      continue;
    }
    if(bar === plan.bars - 1){
      // The last bar: one big chord and a crash.
      if(s === 0){
        const ch = song.chords[0];
        kick(ctx, t, 1.1);
        noiseHit(ctx, t, { type: 'highpass', freq: 4000, peak: 0.12, decay: 1.2 });
        stab(ctx, t, [degMidi(song, ch), degMidi(song, ch + 2), degMidi(song, ch + 4), degMidi(song, ch, 1)], plan.bar * 0.9, 0.05);
        bassNote(ctx, t, degMidi(song, ch, -2), plan.bar * 0.8);
      }
      continue;
    }
    const tuneBar = bar - 1;
    const chord = song.chords[tuneBar % song.chords.length];
    if(st.kick.includes(s)) kick(ctx, t);
    if(st.snare.includes(s)) snare(ctx, t);
    if(st.clap.includes(s)) clap(ctx, t);
    if(st.hat.includes(s)) hat(ctx, t, s % 4 === 0 ? 1 : 0.6);
    if(st.open.includes(s)) hat(ctx, t, 0.9, true);
    if(st.block && st.block.includes(s)) blip(ctx, t, 1700, 0.08);
    if(st.tom && st.tom.includes(s)) tom(ctx, t, s === 15 ? 150 : 110, 0.7);
    if(st.stabs.includes(s)) stab(ctx, t, [degMidi(song, chord), degMidi(song, chord + 2), degMidi(song, chord + 4)], six * 1.6, st.stabWave ? 0.028 : 0.035, st.stabWave || 'triangle');
    if(s % 2 === 0){
      const e = s / 2;
      const b = st.bass.split(' ')[e];
      if(b !== '.'){
        const m = b === 'o' ? degMidi(song, chord, -1) : b === 'f' ? degMidi(song, chord + 4, -2) : degMidi(song, chord, -2);
        bassNote(ctx, t, m, six * 1.8);
      }
      const deg = plan.tune[tuneBar][e];
      if(deg != null){
        // A note lasts until the next one (up to a beat).
        let len = 1;
        while(e + len < 8 && plan.tune[tuneBar][e + len] == null && len < 2) len++;
        leadNote(ctx, t, degMidi(song, deg), six * 2 * len * 0.92, st.wave);
      }
    }
  }
}

// Hit and miss sounds (the band keeps playing either way).
function sfxHit(lane, perfect){
  if(state.muted) return;
  const ctx = ensureAudio();
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime([880, 988, 1175, 1319][lane] * (perfect ? 2 : 1.5), t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(perfect ? 0.06 : 0.04, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g).connect(audioOut());
  o.start(t); o.stop(t + 0.1);
}
function sfxMiss(){
  if(state.muted) return;
  const ctx = ensureAudio();
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.06, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  o.connect(g).connect(audioOut());
  o.start(t); o.stop(t + 0.16);
}

/* =========================================================
   SETUP / TEAMS
========================================================= */
let danceRowColors = [];

renderGameIntro('danceSetup', {
  prefix: 'dance',
  title: 'Jelly Dance',
  steps: [
    'The teacher picks 1 to 4 players. Each player answers a question.',
    'Then the song starts! Hit each bubble just as it lands on its arrow: tap the arrow on the board, or use the keys. With two or more players, everyone gets a highway and a dancer of their own.',
    'Every hit makes your jellyfish dance. Each lap of turns is a new song.'
  ],
  scoring: [
    { swatch: '<span class="dance-legend-swatch perfect"></span>', label: 'Perfect timing', points: '+2' },
    { swatch: '<span class="dance-legend-swatch good"></span>', label: 'Good timing', points: '+1' },
    { swatch: '<span class="dance-legend-swatch combo"></span>', label: 'Every 10 in a row', points: '+3', tone: 'bonus' },
    { swatch: '<span class="dance-legend-swatch fever"></span>', label: 'FEVER: 20 in a row', points: 'double points', tone: 'bonus' },
    { swatch: '<span class="dance-legend-swatch miss"></span>', label: 'A bubble you miss', points: '−1', tone: 'bad' },
    { swatch: '<span class="dance-legend-swatch whiff"></span>', label: 'Pressing with no bubble there', points: '−1', tone: 'bad' }
  ],
  tip: 'Listen to the beat! Pressing everything loses points: only press when a bubble lands on its arrow.'
});

// A dancer for each team, in place of a colour (js/characterPicker.js).
const danceCharRows = characterRows({
  containerId: 'danceTeamInputs', rowColors: danceRowColors, chars: DANCE_CHARS, title: 'Pick your dancer!',
  draw: (ctx, w, h, ch) => drawJelly(ctx, w / 2, h * 0.6, w * 0.31, ch.color, ch.light, { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, arms: 0.2 }, 0, 'happy', ch.outfit)
});
export function renderDanceTeamInputs(count){
  renderTeamSetupRows('danceTeamInputs', 'danceAddTeamBtn', count, danceRowColors, renderDanceTeamInputs);
  danceCharRows.decorate();
}
renderDanceTeamInputs(2);
wireAddTeamButton('danceTeamInputs', 'danceAddTeamBtn', renderDanceTeamInputs);

document.getElementById('danceStartBtn').addEventListener('click', () => {
  danceCharRows.close();
  state.danceTeams = readTeamsFromSetup('dance', danceRowColors);
  state.danceCurrentTeam = 0;
  state.danceTurnsPlayed = 0;
  state.danceQuestionOrder = pickQuestions(ZOMBIE_QUESTIONS, beginRounds('dance', state.danceTeams.length));
  state.danceQuestionsAsked = 0;
  state.danceSong = 0;
  showDanceReady(false);
  syncPlayerPicker();
  showGameScreen('dance');
  renderDanceScoreboard();
  renderDanceTurnBanner();
  syncSongPicker();
  renderCharPicker();
  resizeDanceCanvas();
  renderDanceIdle();
});

function renderDanceScoreboard(){
  renderTeamScoreboard('danceTeamList', state.danceTeams, state.danceCurrentTeam);
}
function renderDanceTurnBanner(){
  renderTurnBanner('dance', state.danceTeams[state.danceCurrentTeam], state.danceTurnsPlayed + 1);
  // A new team: its own dancer is player 1.
  renderCharPicker();
  renderDanceIdle();
}

/* ---- The teacher's song picker (shown between turns) ---- */
const songPicker = document.getElementById('danceSongs');
songPicker.insertAdjacentHTML('beforeend', SONGS.map((sg, i) =>
  `<button type="button" class="lvl-${sg.diff}" data-song="${i}" title="${sg.name} (${DIFF_NAMES[sg.diff]}, ${sg.style})">${i + 1}</button>`).join(''));
function syncSongPicker(){
  songPicker.querySelectorAll('[data-song]').forEach(btn => {
    const on = Number(btn.dataset.song) === state.danceSong;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
songPicker.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-song]');
  if(!btn || state.danceRoundActive) return;
  state.danceSong = Number(btn.dataset.song);
  syncSongPicker();
  renderDanceIdle();
});

/* =========================================================
   QUESTION + TURN FLOW
========================================================= */
/* ---- The teacher's player picker (shown between turns) ---- */
function players(){ return Math.max(1, Math.min(DANCE_MAX_PLAYERS, state.dancePlayers || 1)); }
function syncPlayerPicker(){
  document.querySelectorAll('#dancePlayers [data-players]').forEach(btn => {
    const on = Number(btn.dataset.players) === players();
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
document.getElementById('dancePlayers').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-players]');
  if(!btn || state.danceRoundActive) return;
  state.dancePlayers = Number(btn.dataset.players);
  syncPlayerPicker();
  renderCharPicker();
  renderDanceIdle();
});

/* ---- The dancers (2026-12-06): each player picks a character ----
   A button per player (the dancer and its name); tapping one opens a
   card of all eight, with the ones other players have taken greyed. */
const charPicker = document.getElementById('danceChars');
const charPop = document.getElementById('danceCharPop');
function drawThumb(canvas, ch){
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const size = canvas.clientWidth || 44;
  canvas.width = canvas.height = Math.round(size * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  drawJelly(ctx, size / 2, size * 0.6, size * 0.31, ch.color, ch.light, { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, arms: 0.2 }, 0, 'happy', ch.outfit);
}
// Every player's dancer different: player 1 is the team's; a clash
// moves a later player on to the first free one.
function tidyChars(){
  if(!Array.isArray(state.danceChars)) state.danceChars = [0, 1, 2, 3];
  state.danceChars[0] = teamChar();
  const used = new Set([state.danceChars[0]]);
  for(let i = 1; i < DANCE_MAX_PLAYERS; i++){
    let k = state.danceChars[i];
    if(!Number.isInteger(k) || used.has(k)) k = DANCE_CHARS.findIndex((_, j) => !used.has(j));
    state.danceChars[i] = k;
    used.add(k);
  }
}
function renderCharPicker(){
  tidyChars();
  const n = players();
  charPicker.querySelectorAll('[data-slot]').forEach(b => b.remove());
  charPicker.insertAdjacentHTML('beforeend', Array.from({ length: n }, (_, i) => {
    const ch = charOf(i);
    // Player 1 is the team's dancer (changed on the team screen).
    if(i === 0) return `<span class="dance-char-slot team" data-slot="0" style="--c:${ch.color}" title="The team's dancer">
      <canvas aria-hidden="true"></canvas><span>${n > 1 ? '<b>P1</b> ' : ''}${ch.name}</span></span>`;
    return `<button type="button" class="dance-char-slot" data-slot="${i}" style="--c:${ch.color}" aria-label="Player ${i + 1}: ${ch.name}. Change dancer">
      <canvas aria-hidden="true"></canvas><span>${n > 1 ? `<b>P${i + 1}</b> ` : ''}${ch.name}</span></button>`;
  }).join(''));
  charPicker.querySelectorAll('[data-slot]').forEach(b => drawThumb(b.querySelector('canvas'), charOf(Number(b.dataset.slot))));
}
function openCharPop(slot){
  const n = players();
  const takenBy = new Map(Array.from({ length: n }, (_, i) => [state.danceChars[i], i]));
  charPop.innerHTML = `
    <p class="dance-char-pop-title">${n > 1 ? `Player ${slot + 1}: pick` : 'Pick'} your dancer!</p>
    <div class="dance-char-grid">${DANCE_CHARS.map((ch, k) => {
      const owner = takenBy.get(k);
      const mine = owner === slot, taken = owner !== undefined && !mine;
      return `<button type="button" class="dance-char-card${mine ? ' active' : ''}" data-char="${k}" style="--c:${ch.color}" ${taken ? 'disabled' : ''}>
        <canvas aria-hidden="true"></canvas><span>${ch.name}</span>${taken ? `<small>${owner === 0 ? 'Team' : `Player ${owner + 1}`}</small>` : ''}</button>`;
    }).join('')}</div>
    <button type="button" class="dance-char-close" aria-label="Close">&times;</button>`;
  charPop.dataset.slot = String(slot);
  charPop.classList.remove('hidden');
  charPop.querySelectorAll('[data-char]').forEach(b => drawThumb(b.querySelector('canvas'), DANCE_CHARS[Number(b.dataset.char)]));
}
function closeCharPop(){ charPop.classList.add('hidden'); }
charPicker.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-slot]');
  if(!btn || state.danceRoundActive) return;
  openCharPop(Number(btn.dataset.slot));
});
charPop.addEventListener('click', (e) => {
  if(e.target.closest('.dance-char-close')){ closeCharPop(); return; }
  const card = e.target.closest('[data-char]');
  if(!card || card.disabled) return;
  state.danceChars[Number(charPop.dataset.slot)] = Number(card.dataset.char);
  closeCharPop();
  renderCharPicker();
  renderDanceIdle();
  sfxRisingChime([659, 880]);
});

// One question per player (like Whack's lanes), running on through the
// deck's picks and picking more once they're used up.
function nextDanceQuestion(){
  if(state.danceQuestionsAsked >= state.danceQuestionOrder.length){
    state.danceQuestionOrder = state.danceQuestionOrder.concat(pickQuestions(ZOMBIE_QUESTIONS));
  }
  const n = state.danceQuestionsAsked++;
  return { q: state.danceQuestionOrder[n], n };
}
function showDanceReady(on){
  document.getElementById('danceReady').classList.toggle('hidden', !on);
  document.getElementById('dancePlayArea').classList.toggle('ready', on);
  if(on){
    document.getElementById('danceReadySub').textContent = `${players()} players: one highway each.`;
    document.getElementById('danceGoBtn').focus({ preventScroll: true });
  }
}
document.getElementById('danceBeginTurnBtn').addEventListener('click', async () => {
  closeCharPop();
  document.getElementById('danceBeginTurnBtn').disabled = true;
  const count = players();
  for(let i = 0; i < count; i++){
    const { q, n } = nextDanceQuestion();
    await askTeamQuestion(q, bankOf(q), n, { label: count > 1 ? `Player ${i + 1} of ${count}` : '' });
  }
  // One player goes straight into the song, as it always did; a group
  // gets a moment to come to the board.
  if(count > 1) showDanceReady(true);
  else startDanceRound();
});
document.getElementById('danceGoBtn').addEventListener('click', () => {
  if(state.danceRoundActive) return;
  showDanceReady(false);
  startDanceRound();
});

/* =========================================================
   CANVAS
========================================================= */
const danceCanvasResizer = createCanvasResizer('danceCanvas', 'dancePlayArea', () => {
  if(!state.danceRoundActive) renderDanceIdle();
}, { contextAttributes: { alpha: false } });
function resizeDanceCanvas(){ danceCanvasResizer.resize(); }
export function ensureDanceLayout(){
  if(state.danceTeams.length > 0){ resizeDanceCanvas(); renderDanceIdle(); }
}

// Where everything sits, in canvas pixels (from the canvas size only).
function layoutOf(w, h){
  const hw = Math.min(w * 0.44, h * 0.92);
  const x0 = (w - hw) / 2;
  const laneW = hw / LANES;
  return {
    w, h, hw, x0, laneW,
    topY: h * 0.07, padY: h * 0.84, noteR: laneW * 0.33,
    jack: { x: x0 * 0.5, y: h * 0.56, r: Math.min(x0 * 0.3, h * 0.15) },
    crowdX: x0 + hw + (w - x0 - hw) * 0.5, crowdY: h * 0.66, crowdR: Math.min((w - x0 - hw) * 0.13, h * 0.075),
    ball: { x: x0 + hw + (w - x0 - hw) * 0.5, y: h * 0.16, r: Math.min((w - x0 - hw) * 0.12, h * 0.07) }
  };
}
const laneX = (L, lane) => L.x0 + L.laneW * (lane + 0.5);
// One layout per player: the single-player stage, or `n` highways side
// by side with each player's dancer above their own highway.
function layoutsOf(w, h, n){
  if(n <= 1) return [layoutOf(w, h)];
  const margin = w * 0.03, gap = w * 0.025;
  const hw = Math.min((w - margin * 2 - gap * (n - 1)) / n, h * 0.8);
  const start = (w - (hw * n + gap * (n - 1))) / 2;
  return Array.from({ length: n }, (_, i) => {
    const x0 = start + i * (hw + gap);
    const laneW = hw / LANES;
    return {
      w, h, hw, x0, laneW, multi: true,
      topY: h * 0.3, padY: h * 0.82, noteR: Math.min(laneW * 0.33, h * 0.05),
      jack: { x: x0 + hw / 2, y: h * 0.12, r: Math.min(hw * 0.15, h * 0.075) }
    };
  });
}
const roundLayouts = (canvas) => layoutsOf(canvas.width, canvas.height, round && round.players ? round.players.length : players());

/* =========================================================
   THE ROUND
========================================================= */
let round = null;   // the round in play (or the last one, for the still frame)
let particles = [];

function startDanceRound(){
  cancelDanceRound();
  const song = currentSong();
  const ctx = ensureAudio();
  songBus = ctx.createGain();
  songBus.gain.value = 0.9;
  songBus.connect(audioOut());
  const plan = buildSong(song);
  const latency = Math.min(0.15, (ctx.outputLatency || 0) + (ctx.baseLatency || 0));
  round = {
    song, plan, latency,
    audioStart: ctx.currentTime + LEAD_IN_S,
    perfStart: performance.now() + LEAD_IN_S * 1000,
    nextStep: 0,
    score: 0,
    players: Array.from({ length: players() }, () => newDancer(plan)),
    movesSeen: new Set()
  };
  particles = [];
  state.danceRoundActive = true;
  state.danceScore = 0;
  document.getElementById('danceScoreDisplay').textContent = '0';
  document.getElementById('dancePlayArea').classList.remove('idle');
  document.getElementById('danceHint').textContent = round.players.length > 1
    ? round.players.map((_, i) => `P${i + 1}: ${PLAYER_KEY_LABELS[i]}`).join('  \u00b7  ') + '  \u00b7  or tap your own arrows'
    : 'Arrow keys or D F J K \u00b7 or tap the arrows when the bubbles land on them';
  document.getElementById('danceHint').classList.remove('hidden');
  resizeDanceCanvas();

  const total = plan.end + LEAD_IN_S;
  document.getElementById('danceTimeDisplay').textContent = String(Math.ceil(total));
  setTimerFill(document.getElementById('danceTimerFill'), 1);
  const updateTimerHud = createTimerHud(document.getElementById('danceTimeDisplay'), document.getElementById('danceTimerFill'), total);
  let last = performance.now();

  function tick(now){
    const dt = Math.min(50, now - last);
    noteFrame();
    last = now;
    const t = songTime(now);
    scheduleMusic(ctx, ctx.currentTime + 0.3);
    if(autoplay) autoHit(t);
    judgeMisses(t);
    stepParticles(particles, frameFactor(dt), { dragX: 0.94, dragY: 0.94, gravity: 0.12 });
    renderDanceCanvas(now);
    updateTimerHud(Math.max(0, plan.end - t));
    if(t >= plan.end + 0.3){ finishDanceRound(); return; }
    state.danceRoundRAF = requestAnimationFrame(tick);
  }
  state.danceRoundRAF = requestAnimationFrame(tick);
}

// Song time in seconds (0 = the first beat of the count-in), as heard.
function songTime(now = performance.now()){
  return round ? (now - round.perfStart) / 1000 - round.latency : 0;
}

// One player's side of the round: their own copy of the bubbles (each
// is hit or missed per player), combo, FEVER, pads and dance move.
function newDancer(plan){
  return {
    chart: plan.chart.map(n => ({ ...n })),
    score: 0, combo: 0, best: 0, perfect: 0, good: 0, missed: 0, whiffs: 0,
    fever: false,
    padFlash: [-9, -9, -9, -9], padPress: [-9, -9, -9, -9], padWhiff: [-9, -9, -9, -9],
    move: { lane: -1, at: -9, name: '' }, missAt: -9, spinAt: -9, flip: false,
    judge: null,       // { text, color, at }
    bonus: null        // { text, at }
  };
}

// A player's points never go below 0 in a turn.
function addScore(p, n){
  n = Math.max(-p.score, n);
  p.score += n;
  round.score += n;
  state.danceScore = round.score;
  document.getElementById('danceScoreDisplay').textContent = String(round.score);
}

function hitLane(pi, lane){
  if(!state.danceRoundActive || !round) return;
  const p = round.players[pi];
  if(!p) return;
  const t = songTime();
  p.padPress[lane] = t;
  // The closest bubble in this lane that's still waiting.
  let best = null, bestD = Infinity;
  for(const n of p.chart){
    if(n.judged || n.lane !== lane) continue;
    const d = Math.abs(n.t - t);
    if(d < bestD){ best = n; bestD = d; }
    if(n.t - t > WINDOW_S) break;
  }
  if(!best || bestD > WINDOW_S){
    // Nothing there: a whiff breaks the combo and costs a point.
    p.padWhiff[lane] = t;
    p.whiffs++;
    if(p.combo > 0){ p.combo = 0; p.fever = false; }
    addScore(p, -WHIFF_PENALTY);
    p.judge = { text: 'NO BUBBLE −1', color: '#FF8A8A', at: t };
    return;
  }
  best.judged = true;
  if(bestD > GOOD_S){ missNote(p, t, best); return; }
  const perfect = bestD <= PERFECT_S;
  best.hit = true;
  p.combo++;
  p.best = Math.max(p.best, p.combo);
  if(perfect) p.perfect++; else p.good++;
  const wasFever = p.fever;
  p.fever = p.combo >= FEVER_AT;
  if(p.fever && !wasFever){ p.bonus = { text: 'FEVER!', at: t }; sfxRisingChime([660, 880, 1100, 1320, 1760], { duration: 0.1, volume: 0.1, stagger: 0.04 }); }
  addScore(p, (perfect ? POINTS_PERFECT : POINTS_GOOD) * (p.fever ? 2 : 1));
  if(p.combo % COMBO_BONUS_EVERY === 0){
    addScore(p, COMBO_BONUS);
    if(!(p.fever && !wasFever)) p.bonus = { text: `${p.combo} in a row! +${COMBO_BONUS}`, at: t };
    p.spinAt = t;
    // Every 10 a spin; every 20 a backflip instead.
    p.flip = p.combo % 20 === 0;
  }
  p.judge = perfect ? { text: 'PERFECT!', color: '#FFF27A', at: t } : { text: 'GOOD', color: '#9CF6FF', at: t };
  p.padFlash[lane] = t;
  p.move = nextMove(p.move, lane, t, p.combo, p.fever);
  round.movesSeen.add(p.move.name);
  sfxHit(lane, perfect);
  burst(pi, lane, perfect);
}

function missNote(p, t, n){
  n.judged = true;
  p.missed++;
  p.combo = 0;
  p.fever = false;
  p.missAt = t;
  addScore(p, -MISS_PENALTY);
  p.judge = { text: 'MISS −1', color: '#FF8A8A', at: t };
  sfxMiss();
}
function judgeMisses(t){
  for(const p of round.players){
    for(const n of p.chart){
      if(n.t > t) break;
      if(!n.judged && t - n.t > GOOD_S) missNote(p, t, n);
    }
  }
}

function burst(pi, lane, perfect){
  const canvas = danceCanvasResizer.getCanvas();
  const L = roundLayouts(canvas)[pi] || layoutOf(canvas.width, canvas.height);
  const x = laneX(L, lane), y = L.padY;
  const n = particleCount(perfect ? 14 : 8);
  const s = canvas.height / 500;
  for(let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2, sp = (2 + Math.random() * 5) * s;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2 * s, size: (2 + Math.random() * 3) * s,
      alpha: 1, decay: 0.025 + Math.random() * 0.02, color: Math.random() < 0.3 ? '#FFFFFF' : LANE_COLORS[lane] });
  }
}

/* ---- Input: arrow keys / D F J K, and taps on the lanes ---- */
// One player: the arrows or D F J K. Two or more: a set of keys each.
const keyLane = new Map();
LANE_KEYS.forEach((keys, lane) => keys.forEach(k => keyLane.set(k, lane)));
const playerKey = new Map();
PLAYER_KEYS.forEach((keys, pi) => keys.forEach((k, lane) => playerKey.set(k, [pi, lane])));
window.addEventListener('keydown', (e) => {
  if(!state.danceRoundActive || !round) return;
  const tag = e.target.tagName;
  if(tag === 'INPUT' || tag === 'TEXTAREA') return;
  const key = e.key.toLowerCase();
  let hit = null;
  if(round.players.length === 1){
    const lane = keyLane.get(key);
    if(lane != null) hit = [0, lane];
  } else {
    const pl = playerKey.get(key);
    if(pl && pl[0] < round.players.length) hit = pl;
  }
  if(!hit) return;
  e.preventDefault();
  if(!e.repeat) hitLane(hit[0], hit[1]);
});
const danceCanvasEl = danceCanvasResizer.getCanvas();
danceCanvasEl.addEventListener('pointerdown', (e) => {
  if(!state.danceRoundActive || !round) return;
  e.preventDefault();
  const rect = danceCanvasEl.getBoundingClientRect();
  const x = e.clientX - rect.left;
  // Whose highway, with a little give either side of it.
  const Ls = layoutsOf(rect.width, rect.height, round.players.length);
  const give = Ls.length > 1 ? 0.2 : 0.5;
  const pi = Ls.findIndex(L => x >= L.x0 - L.laneW * give && x <= L.x0 + L.hw + L.laneW * give);
  if(pi < 0) return;
  const L = Ls[pi];
  hitLane(pi, Math.max(0, Math.min(LANES - 1, Math.floor((x - L.x0) / L.laneW))));
});

/* =========================================================
   DRAWING
========================================================= */
// One cached backdrop per song and number of highways.
const backdrops = new Map();
function backdropFor(song, n){
  const key = `${SONGS.indexOf(song)}:${n}`;
  if(!backdrops.has(key)) backdrops.set(key, createBackdrop((ctx, w, h) => paintStage(ctx, w, h, song, n)));
  return backdrops.get(key);
}
function paintStage(ctx, w, h, song, n = 1){
  const [c1, c2, c3] = song.colors;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, c2);
  g.addColorStop(0.65, '#07122A');
  g.addColorStop(1, '#030814');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Spotlight beams from the top corners.
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = c1;
  for(const [x0, x1, x2] of [[0.05, 0.3, 0.5], [0.95, 0.7, 0.5], [0.35, 0.2, 0.45], [0.65, 0.8, 0.55]]){
    ctx.beginPath();
    ctx.moveTo(w * x0, 0);
    ctx.lineTo(w * (x1 - 0.06), h);
    ctx.lineTo(w * (x1 + 0.06), h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ctx.fillStyle === c1 ? c3 : c1;
  }
  ctx.globalAlpha = 1;
  // The dance floor: a sandy stage edge with tiles, along the bottom.
  const floorY = h * 0.9;
  ctx.fillStyle = '#10193A';
  ctx.fillRect(0, floorY, w, h - floorY);
  const tile = h * 0.06;
  for(let x = 0, i = 0; x < w; x += tile, i++){
    ctx.fillStyle = i % 2 ? c1 : c3;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x, floorY, tile - 2, h - floorY);
  }
  ctx.globalAlpha = 1;
  // Seaweed and coral at the sides.
  ctx.fillStyle = '#1D6B5A';
  for(const fx of [0.02, 0.07, 0.93, 0.98]){
    ctx.beginPath();
    ctx.moveTo(w * fx - h * 0.015, floorY);
    ctx.quadraticCurveTo(w * fx + h * 0.04, h * 0.7, w * fx, h * 0.55);
    ctx.quadraticCurveTo(w * fx + h * 0.01, h * 0.72, w * fx + h * 0.015, floorY);
    ctx.fill();
  }
  // The highways: a dark panel, a glow line in each lane, and the pad
  // line (with several players each highway starts under its dancer).
  for(const L of layoutsOf(w, h, n)){
    const top = L.multi ? L.topY - L.noteR * 1.2 : 0;
    const bottom = L.multi ? Math.min(h, L.padY + L.noteR * 2.4) : h;
    ctx.fillStyle = 'rgba(3,8,24,0.55)';
    ctx.fillRect(L.x0, top, L.hw, bottom - top);
    for(let i = 0; i < LANES; i++){
      ctx.globalAlpha = 0.09;
      ctx.fillStyle = LANE_COLORS[i];
      ctx.fillRect(L.x0 + i * L.laneW + L.laneW * 0.08, top, L.laneW * 0.84, bottom - top);
    }
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1, h / 500);
    ctx.beginPath();
    for(let i = 0; i <= LANES; i++){ ctx.moveTo(L.x0 + i * L.laneW, top); ctx.lineTo(L.x0 + i * L.laneW, bottom); }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// An arrow pointing right, centred on (0,0), size r: drawn into the
// current path (caller fills).
function arrowPath(ctx, r){
  ctx.moveTo(r * 0.62, 0);
  ctx.lineTo(r * 0.02, -r * 0.55);
  ctx.lineTo(r * 0.02, -r * 0.22);
  ctx.lineTo(-r * 0.55, -r * 0.22);
  ctx.lineTo(-r * 0.55, r * 0.22);
  ctx.lineTo(r * 0.02, r * 0.22);
  ctx.lineTo(r * 0.02, r * 0.55);
  ctx.closePath();
}

function drawPads(ctx, L, p, t, beatPulse){
  for(let lane = 0; lane < LANES; lane++){
    const x = laneX(L, lane), y = L.padY;
    const since = t - p.padFlash[lane];
    const press = t - p.padPress[lane];
    const whiff = t - p.padWhiff[lane];
    const r = L.noteR * (1.08 + 0.05 * beatPulse + (press < 0.1 ? 0.08 * (1 - press / 0.1) : 0));
    if(since < 0.25) drawGlow(ctx, x, y, r * 2.6, LANE_COLORS[lane], 0.8 * (1 - since / 0.25), 1.6);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = whiff < 0.2 ? 'rgba(120,120,140,0.55)' : 'rgba(10,16,40,0.85)';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.strokeStyle = since < 0.15 ? '#FFFFFF' : LANE_COLORS[lane];
    ctx.stroke();
    ctx.rotate(ARROW_ANGLE[lane]);
    ctx.globalAlpha = 0.55 + (since < 0.2 ? 0.45 : 0);
    ctx.fillStyle = LANE_COLORS[lane];
    ctx.beginPath(); arrowPath(ctx, r * 0.95); ctx.fill();
    ctx.restore();
    // A ring that bursts out on a hit.
    if(since < 0.3){
      ctx.globalAlpha = 1 - since / 0.3;
      ctx.strokeStyle = LANE_COLORS[lane];
      ctx.lineWidth = Math.max(2, r * 0.12);
      ctx.beginPath(); ctx.arc(x, y, r * (1 + since * 3.5), 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

// The bubbles on screen: a few batched fills (body by lane, the rims,
// the shines, the arrows) rather than five per bubble.
function drawNotes(ctx, L, p, t){
  const song = round.song;
  const span = L.padY - L.topY;
  const r = L.noteR;
  const live = [], missed = [];
  for(const n of p.chart){
    const ahead = n.t - t;
    if(ahead > song.scroll) break;
    if(n.hit || (n.judged && ahead < -0.25)) continue;
    const y = L.padY - (ahead / song.scroll) * span;
    if(y < L.topY - r) continue;
    (n.judged ? missed : live).push({ x: laneX(L, n.lane), y, lane: n.lane });
  }
  const draw = (list, alpha) => {
    if(!list.length) return;
    ctx.globalAlpha = alpha;
    for(let lane = 0; lane < LANES; lane++){
      ctx.fillStyle = LANE_COLORS[lane];
      ctx.beginPath();
      for(const b of list) if(b.lane === lane){ ctx.moveTo(b.x + r, b.y); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); }
      ctx.fill();
    }
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    ctx.beginPath();
    for(const b of list){ ctx.moveTo(b.x + r, b.y); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    for(const b of list){ ctx.moveTo(b.x - r * 0.16, b.y - r * 0.42); ctx.ellipse(b.x - r * 0.38, b.y - r * 0.42, r * 0.22, r * 0.12, 0, 0, Math.PI * 2); }
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    for(const b of list){
      ctx.setTransform(1, 0, 0, 1, b.x, b.y);
      ctx.rotate(ARROW_ANGLE[b.lane]);
      arrowPath(ctx, r * 0.8);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  draw(missed, 0.35);
  draw(live, 1);
}

// A jellyfish dancer. `pose` = { dx, dy, rot, sx, sy, arms (0-1, tentacles up) }.
function drawJelly(ctx, x, y, r, color, light, pose, now, face = 'happy', outfit = 'none'){
  ctx.save();
  ctx.translate(x + pose.dx, y + pose.dy);
  ctx.rotate(pose.rot);
  // Tentacles: hanging and waving, flung up when it's dancing hard.
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, r * 0.13);
  ctx.beginPath();
  for(let i = 0; i < 4; i++){
    const sx0 = (-0.55 + i * 0.37) * r, sy0 = r * 0.22 * pose.sy;
    const up = pose.arms;
    const side = i < 2 ? -1 : 1;
    const len = r * 1.25;
    const wave = Math.sin(now / 130 + i * 1.5) * r * 0.22;
    const ex = sx0 + side * up * r * 0.9 + wave * (1 - up) - pose.rot * r * 0.8;
    const ey = sy0 + len * (1 - up * 1.6);
    ctx.moveTo(sx0, sy0);
    ctx.quadraticCurveTo(sx0 + wave + side * up * r * 0.3, sy0 + len * 0.5 * (1 - up), ex, ey);
  }
  ctx.stroke();
  ctx.scale(pose.sx, pose.sy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-r, r * 0.2);
  ctx.bezierCurveTo(-r, -r * 1.3, r, -r * 1.3, r, r * 0.2);
  for(let i = 5; i > 0; i--){
    const x1 = -r + (i - 1) * r * 0.4;
    ctx.quadraticCurveTo(x1 + r * 0.2, r * 0.42, x1, r * 0.2);
  }
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.ellipse(-r * 0.42, -r * 0.55, r * 0.28, r * 0.14, -0.55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(242,155,168,0.85)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.55, -r * 0.02, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.55, -r * 0.02, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2A2F3A';
  ctx.fillStyle = '#2A2F3A';
  ctx.lineWidth = Math.max(1.2, r * 0.08);
  if(face === 'joy'){
    // ^ ^ eyes and a big open smile.
    ctx.beginPath();
    for(const ex of [-0.3, 0.3]){ ctx.moveTo(r * (ex - 0.12), -r * 0.18); ctx.lineTo(r * ex, -r * 0.32); ctx.lineTo(r * (ex + 0.12), -r * 0.18); }
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -r * 0.06, r * 0.18, 0, Math.PI); ctx.fill();
  } else if(face === 'oops'){
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.24, r * 0.1, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.24, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); ctx.arc(0, r * 0.02, r * 0.09, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.24, r * 0.11, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.24, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.27, -r * 0.28, r * 0.035, 0, Math.PI * 2);
    ctx.arc(r * 0.33, -r * 0.28, r * 0.035, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); ctx.arc(0, -r * 0.08, r * 0.15, 0.3, Math.PI - 0.3); ctx.stroke();
  }
  drawOutfit(ctx, r, outfit, pose, now);
  ctx.restore();
}

const ease = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);

/* ---- The moves (2026-12-04) ----
   Three per arrow, by how the combo is going: under 10, 10 to 19, and
   FEVER. Two arrows hit together (a double note, or two players at
   once) make a move of their own. */
const MOVES = [
  ['Lean left', 'Slide left', 'Shimmy'],
  ['Squash', 'Wiggle', 'Bounce'],
  ['Jump', 'Star jump', 'Float'],
  ['Lean right', 'Slide right', 'Shimmy']
];
const MOVE_S = 0.4;          // how long a move lasts
const TOGETHER_S = 0.07;     // two hits this close are one double move

function nextMove(prev, lane, t, combo, fever){
  const tier = fever ? 2 : combo >= 10 ? 1 : 0;
  if(prev && prev.lane !== lane && prev.lane >= 0 && !prev.double && t - prev.at < TOGETHER_S){
    const pair = [prev.lane, lane].sort().join('');
    const name = pair === '03' ? 'Splits' : pair === '12' ? 'Twist' : 'Wave';
    return { lane, at: t, name, double: true, side: lane < prev.lane ? -1 : 1 };
  }
  return { lane, at: t, name: MOVES[lane][tier], tier, side: lane === 0 ? -1 : 1 };
}

// Adds the move `m`, `since` seconds in, to a pose (Jack's or a backup
// dancer's).
function applyMove(pose, m, since, r){
  if(!m || since < 0 || since >= MOVE_S) return;
  const e = 1 - ease(since / MOVE_S);
  const k = since / MOVE_S;
  const side = m.side;
  switch(m.name){
    case 'Lean left': case 'Lean right':
      pose.dx += side * r * 0.45 * e; pose.rot += side * 0.42 * e; pose.arms = 0.6 * e; break;
    case 'Slide left': case 'Slide right':
      pose.dx += side * r * 0.85 * e; pose.rot -= side * 0.18 * e; pose.sy *= 1 - 0.1 * e; pose.arms = 0.35 * e; break;
    case 'Shimmy':
      pose.dx += Math.sin(since * 42) * r * 0.16 * e; pose.rot += Math.sin(since * 42) * 0.16 * e; pose.arms = 0.55 * e; break;
    case 'Squash':
      pose.sy *= 1 - 0.28 * e; pose.sx *= 1 + 0.22 * e; pose.dy += r * 0.25 * e; break;
    case 'Wiggle':
      pose.rot += Math.sin(since * 34) * 0.3 * e; pose.sx *= 1 + 0.08 * e; break;
    case 'Bounce':
      pose.dy -= Math.abs(Math.sin(since * 22)) * r * 0.45 * e; pose.sy *= 1 + 0.1 * e; pose.arms = 0.4 * e; break;
    case 'Jump':
      pose.dy -= r * 0.7 * e; pose.sy *= 1 + 0.16 * e; pose.sx *= 1 - 0.1 * e; pose.arms = 0.9 * e; break;
    case 'Star jump':
      pose.dy -= r * 0.8 * e; pose.sx *= 1 + 0.25 * e; pose.sy *= 1 - 0.08 * e; pose.arms = Math.max(pose.arms, e); break;
    case 'Float':
      pose.dy -= r * 0.6 * Math.sin(Math.PI * k); pose.rot += Math.sin(since * 9) * 0.2; pose.arms = 0.9 * (1 - k); break;
    case 'Splits':
      pose.sx *= 1 + 0.45 * e; pose.sy *= 1 - 0.3 * e; pose.dy += r * 0.3 * e; pose.arms = e; break;
    case 'Twist':
      pose.rot += Math.sin(since * 26) * 0.5 * e; pose.arms = 0.7 * e; break;
    case 'Wave':
      pose.dy -= Math.sin(since * 20) * r * 0.3 * e; pose.arms = (0.5 + 0.5 * Math.sin(since * 20)) * e; break;
  }
}

// Jack's pose: a bob on every beat, the move for the last arrow hit,
// a wobble on a miss and, every 10 in a row, a spin (every 20 a
// backflip).
function jackPose(p, t, r, beatPhase){
  const pose = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, arms: 0 };
  const bob = beatPhase < 0.18 ? 1 - beatPhase / 0.18 : 0;
  pose.sy *= 1 - 0.07 * bob; pose.sx *= 1 + 0.05 * bob; pose.dy += r * 0.06 * bob;
  applyMove(pose, p.move, t - p.move.at, r);
  const miss = t - p.missAt;
  if(miss < 0.45) pose.rot += Math.sin(miss * 45) * 0.14 * (1 - miss / 0.45);
  const spin = t - p.spinAt;
  if(spin < 0.6){
    const k = ease(spin / 0.6);
    if(p.flip){ pose.rot -= Math.PI * 2 * k; pose.dy -= r * 1.1 * Math.sin(Math.PI * spin / 0.6); pose.arms = 0.8; }
    else pose.rot += Math.PI * 2 * k;
  }
  if(p.fever) pose.arms = Math.max(pose.arms, 0.35 + 0.25 * bob);   // tentacles splayed out, not flipped over the bell
  return pose;
}

// The backup dancers: three of the characters nobody picked.
function crowdChars(){
  const taken = new Set(Array.from({ length: players() }, (_, i) => charOf(i).id));
  return DANCE_CHARS.filter(c => !taken.has(c.id)).slice(0, 3);
}
function drawCrowd(ctx, L, p, t, now, beatIndex, beatPhase){
  crowdChars().forEach(({ color: c, light, outfit }, i) => {
    const x = L.crowdX + (i - 1) * L.crowdR * 2.6;
    const y = L.crowdY + (i === 1 ? -L.crowdR * 0.6 : 0);
    const on = p.fever || ((beatIndex + i) % 3 === 0);
    const hop = on && beatPhase < 0.5 ? Math.sin(beatPhase * Math.PI * 2) : 0;
    const pose = { dx: 0, dy: -hop * L.crowdR * (p.fever ? 0.9 : 0.5), rot: Math.sin(now / 300 + i * 2) * 0.12, sx: 1, sy: 1 + hop * 0.08, arms: p.fever ? 0.35 + 0.2 * hop : hop * 0.5 };
    // Once the combo is going they copy Jack's move, one after another.
    if(p.combo >= 10) applyMove(pose, p.move, t - p.move.at - (i + 1) * 0.09, L.crowdR);
    drawJelly(ctx, x, y, L.crowdR, c, light, pose, now, p.fever ? 'joy' : 'happy', outfit);
  });
}

// A disco ball: a turning grid of tiles, with flecks of light.
function drawDiscoBall(ctx, L, now, fever){
  const { x, y, r } = L.ball;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - r); ctx.stroke();
  drawGlow(ctx, x, y, r * 2.4, fever ? '#FF7CF0' : '#BFEFFF', fever ? 0.6 : 0.35, 1.6);
  ctx.fillStyle = '#B8C4D8';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  const turn = (now / 900) % 1;
  for(const lit of [false, true]){
    ctx.fillStyle = lit ? '#FFFFFF' : 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    for(let row = -2; row <= 2; row++){
      const yy = y + row * r * 0.36;
      const half = Math.sqrt(Math.max(0, 1 - Math.pow(row * 0.36, 2))) * r;
      for(let col = 0; col < 6; col++){
        if((Math.sin((col + row) * 1.7 + now / 200) > 0.4) !== lit) continue;
        const u = ((col / 6 + turn) % 1) * 2 - 1;      // -1..1 round the ball
        ctx.rect(x + u * half - r * 0.1, yy - r * 0.1, r * 0.16, r * 0.16);
      }
    }
    ctx.fill();
  }
}

function drawHud(ctx, Ls, t, scale){
  // The count-in, once, in the middle of the stage.
  drawCountIn(ctx, Ls[0].multi ? Ls[0].w / 2 : Ls[0].x0 + Ls[0].hw / 2, Ls[0].h * (Ls[0].multi ? 0.5 : 0.42), t, scale);
  round.players.forEach((p, i) => drawPlayerHud(ctx, Ls[i], p, i, t, Ls[0].multi ? scale * 0.8 : scale));
}
function drawCountIn(ctx, cx, cy, t, scale){
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if(t < round.plan.bar && t > -LEAD_IN_S){
    const beat = Math.floor(t / round.plan.beat);
    const word = beat <= 0 ? '3' : beat === 1 ? '2' : beat === 2 ? '1' : 'DANCE!';
    const k = (t / round.plan.beat) % 1;
    ctx.globalAlpha = 1 - k * 0.6;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round((word.length > 1 ? 48 : 72) * scale * (1.15 - k * 0.15))}px sans-serif`;
    ctx.fillText(word, cx, cy);
  }
  ctx.restore();
}
function drawPlayerHud(ctx, L, p, pi, t, scale){
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = L.x0 + L.hw / 2;
  const comboY = L.multi ? L.topY + (L.padY - L.topY) * 0.3 : L.h * 0.3;
  if(p.combo >= 3){
    ctx.fillStyle = p.fever ? '#FF9CF2' : '#FFFFFF';
    ctx.font = `900 ${Math.round(40 * scale)}px sans-serif`;
    ctx.fillText(String(p.combo), cx, comboY);
    ctx.font = `800 ${Math.round(14 * scale)}px sans-serif`;
    ctx.fillText(p.fever ? 'FEVER COMBO x2' : 'COMBO', cx, comboY + 30 * scale);
  }
  if(p.judge && t - p.judge.at < 0.5){
    const k = (t - p.judge.at) / 0.5;
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = p.judge.color;
    ctx.font = `900 ${Math.round(30 * scale * (1.2 - k * 0.2))}px sans-serif`;
    ctx.fillText(p.judge.text, cx, L.padY - L.noteR * 2.2 - k * 12 * scale);
  }
  // The move's name, under the dancer (beside it with several players).
  if(p.move && p.move.name && t - p.move.at < 0.6){
    const k = (t - p.move.at) / 0.6;
    ctx.globalAlpha = 1 - k * k;
    ctx.fillStyle = p.move.double ? '#FFF27A' : '#FFFFFF';
    ctx.font = `900 ${Math.round((p.move.double ? 24 : 19) * scale)}px sans-serif`;
    ctx.fillText(p.move.name.toUpperCase() + '!', L.jack.x, L.multi ? L.topY - L.noteR * 0.2 : Math.min(L.h * 0.86, L.jack.y + L.jack.r * 2.5));
  }
  if(p.bonus && t - p.bonus.at < 1.1){
    const k = (t - p.bonus.at) / 1.1;
    ctx.globalAlpha = 1 - k * k;
    ctx.fillStyle = '#FFF27A';
    ctx.font = `900 ${Math.round(26 * scale)}px sans-serif`;
    ctx.fillText(p.bonus.text, cx, L.multi ? comboY - 40 * scale - k * 20 * scale : L.jack.y - L.jack.r * 2.4 - k * 20 * scale);
  }
  ctx.globalAlpha = 1;
  if(L.multi){
    // Whose highway: the player, their keys and their points, under the pads.
    ctx.fillStyle = charOf(pi).color;
    ctx.font = `900 ${Math.round(18 * scale)}px sans-serif`;
    ctx.fillText(`P${pi + 1}  ${p.score}`, cx, Math.min(L.h - 12 * scale, L.padY + L.noteR * 1.75));
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `800 ${Math.round(12 * scale)}px sans-serif`;
    ctx.fillText(PLAYER_KEY_LABELS[pi], cx, Math.min(L.h - 2 * scale, L.padY + L.noteR * 1.75 + 17 * scale));
  }
  // Song progress: a thin bar along the top of the highway.
  const prog = Math.max(0, Math.min(1, t / round.plan.end));
  const y = L.multi ? L.topY - L.noteR * 1.2 : 0;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(L.x0, y, L.hw, 5 * scale);
  ctx.fillStyle = round.song.colors[0];
  ctx.fillRect(L.x0, y, L.hw * prog, 5 * scale);
  ctx.restore();
}

function renderDanceCanvas(now = performance.now()){
  const canvas = danceCanvasResizer.getCanvas();
  if(!canvas || canvas.width === 0 || !round) return;
  const ctx = danceCanvasResizer.getContext();
  const Ls = roundLayouts(canvas);
  const L = Ls[0];
  const scale = canvas.height / 500;
  const t = songTime(now);
  const beatPos = Math.max(0, t / round.plan.beat);
  const beatIndex = Math.floor(beatPos), beatPhase = beatPos % 1;
  const beatPulse = t > 0 && beatPhase < 0.2 ? 1 - beatPhase / 0.2 : 0;
  const fever = round.players.some(p => p.fever);

  backdropFor(round.song, Ls.length)(ctx, canvas);
  // Disco lights sweep over the stage in FEVER only (sprites; none in
  // lite mode). Measured at 1440p, CPU 6x: three big moving lights all
  // song long took Jelly Dance to 45fps; without them it holds ~60.
  // The stage's own light beams (in the backdrop) colour it otherwise.
  const [c1, , c3] = round.song.colors;
  if(fever){
    for(let i = 0; i < 2; i++){
      const a = now / (1400 + i * 300) + i * 2.1;
      drawGlow(ctx, canvas.width * (0.5 + Math.sin(a) * 0.45), canvas.height * (0.35 + Math.cos(a * 1.3) * 0.25),
        canvas.height * 0.3, i % 2 ? c1 : c3, 0.25 + 0.1 * beatPulse, 1.4);
    }
  }
  if(fever && beatPulse > 0){
    ctx.globalAlpha = 0.07 * beatPulse;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
  }

  if(!L.multi) drawDiscoBall(ctx, L, now, fever);
  round.players.forEach((p, i) => {
    drawPads(ctx, Ls[i], p, t, beatPulse);
    drawNotes(ctx, Ls[i], p, t);   // over the pads: a bubble lands ON its arrow
  });

  // Jack on his spotlight (and with several players, each player's
  // dancer above their own highway).
  round.players.forEach((p, i) => {
    const Lp = Ls[i], jr = Lp.jack.r;
    if(!Lp.multi) drawGlow(ctx, Lp.jack.x, Lp.jack.y + jr * 1.5, jr * 1.6, round.song.colors[0], 0.45 + 0.2 * beatPulse, 1.5);
    const face = t - p.missAt < 0.45 ? 'oops' : (t - p.move.at < 0.4 || p.fever) ? 'joy' : 'happy';
    const ch = charOf(i);
    drawJelly(ctx, Lp.jack.x, Lp.jack.y, jr, ch.color, ch.light, jackPose(p, t, jr, t > 0 ? beatPhase : 1), now, face, ch.outfit);
  });
  if(!L.multi) drawCrowd(ctx, L, round.players[0], t, now, beatIndex, t > 0 ? beatPhase : 1);

  // Particles, batched and additive.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.restore();
  drawHud(ctx, Ls, t, scale);
}

// Between turns: the next song's stage, Jack waiting, and the song's
// name. One still frame.
function renderDanceIdle(){
  const canvas = danceCanvasResizer.getCanvas();
  if(!canvas || canvas.width === 0 || state.danceRoundActive) return;
  const ctx = danceCanvasResizer.getContext();
  const song = currentSong();
  const n = players();
  const Ls = layoutsOf(canvas.width, canvas.height, n);
  const L = Ls[0];
  const scale = canvas.height / 500;
  const now = performance.now();
  backdropFor(song, n)(ctx, canvas);
  const still = { padFlash: [-9, -9, -9, -9], padPress: [-9, -9, -9, -9], padWhiff: [-9, -9, -9, -9], fever: false,
    combo: 0, move: { lane: -1, at: -9 }, missAt: -9, spinAt: -9 };
  if(!L.multi) drawDiscoBall(ctx, L, now, false);
  Ls.forEach((Lp, i) => {
    drawPads(ctx, Lp, still, 5, 0);
    const ch = charOf(i), c = ch.color;
    drawJelly(ctx, Lp.jack.x, Lp.jack.y, Lp.jack.r, c, ch.light, { dx: 0, dy: 0, rot: (i % 2 ? 0.08 : -0.08), sx: 1, sy: 1, arms: 0.4 }, now, 'happy', ch.outfit);
    if(Lp.multi){
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c;
      ctx.font = `900 ${Math.round(16 * scale)}px sans-serif`;
      ctx.fillText(`Player ${i + 1}`, Lp.x0 + Lp.hw / 2, Math.min(Lp.h - 12 * scale, Lp.padY + Lp.noteR * 1.75));
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = `800 ${Math.round(11 * scale)}px sans-serif`;
      ctx.fillText(PLAYER_KEY_LABELS[i], Lp.x0 + Lp.hw / 2, Math.min(Lp.h - 2 * scale, Lp.padY + Lp.noteR * 1.75 + 15 * scale));
      ctx.restore();
    }
  });
  if(!L.multi) drawCrowd(ctx, L, still, 5, now, 0, 0.9);
  if(!state.danceTeams.length) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = L.multi ? canvas.width / 2 : L.x0 + L.hw / 2;
  const ty = canvas.height * (L.multi ? 0.36 : 0.2);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(28 * scale)}px sans-serif`;
  ctx.fillText(`Song ${SONGS.indexOf(song) + 1}: ${song.name}`, cx, ty);
  ctx.fillStyle = song.colors[0];
  ctx.font = `800 ${Math.round(15 * scale)}px sans-serif`;
  ctx.fillText(`${DIFF_NAMES[song.diff]} · ${STYLE_NAMES[song.style]} · ${song.bpm} beats a minute`, cx, ty + 30 * scale);
  ctx.restore();
}

/* =========================================================
   ROUND END
========================================================= */
function stopMusic(){
  if(songBus){
    try{ songBus.disconnect(); }catch(e){ /* already gone */ }
    songBus = null;
  }
}

export function cancelDanceRound(){
  if(state.danceRoundRAF) cancelAnimationFrame(state.danceRoundRAF);
  state.danceRoundRAF = null;
  stopMusic();
  // Leaving at "Get ready!": the questions were answered, so the same
  // team starts again from Begin turn.
  const ready = document.getElementById('danceReady');
  if(ready && !ready.classList.contains('hidden')){
    showDanceReady(false);
    const begin = document.getElementById('danceBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
  if(state.danceRoundActive){
    state.danceRoundActive = false;
    const playArea = document.getElementById('dancePlayArea');
    if(playArea) playArea.classList.add('idle');
    const hint = document.getElementById('danceHint');
    if(hint) hint.classList.add('hidden');
    renderDanceIdle();
    const begin = document.getElementById('danceBeginTurnBtn');
    if(begin) begin.disabled = false;
  }
}

function finishDanceRound(){
  state.danceRoundActive = false;
  state.danceRoundRAF = null;
  // Let the last chord ring, then unplug.
  const bus = songBus;
  songBus = null;
  setTimeout(() => { try{ bus && bus.disconnect(); }catch(e){ /* gone */ } }, 1500);
  document.getElementById('dancePlayArea').classList.add('idle');
  document.getElementById('danceHint').classList.add('hidden');

  const team = state.danceTeams[state.danceCurrentTeam];
  team.total += state.danceScore;
  state.danceTurnsPlayed++;
  renderDanceScoreboard();
  renderDanceIdle();

  showTurnResultModal('danceNextTeamBtn', { teams: state.danceTeams, currentTeamIndex: state.danceCurrentTeam }).then(() => {
    if(state.danceTurnsPlayed >= gameTurns('dance')){ endDanceGame(); return; }
    state.danceCurrentTeam = (state.danceCurrentTeam + 1) % state.danceTeams.length;
    // A new lap of turns moves on a song (wrapping after the last).
    if(state.danceTurnsPlayed % state.danceTeams.length === 0){
      state.danceSong = (state.danceSong + 1) % SONGS.length;
      syncSongPicker();
    }
    renderDanceIdle();
    renderDanceScoreboard();
    renderDanceTurnBanner();
    document.getElementById('danceBeginTurnBtn').disabled = false;
    document.getElementById('danceTimeDisplay').textContent = '--';
    setTimerFill(document.getElementById('danceTimerFill'), 1);
  });
}

function endDanceGame(){
  const winnerText = finishTeamGame({ prefix: 'dance', teams: state.danceTeams, hasTimerHud: true, setPlayAreaIdle: true });
  document.getElementById('danceTurnBanner').innerHTML = `All done — ${winnerText}`;
}

/* =========================================================
   TEST HOOKS (nothing in the app calls these)
========================================================= */
let autoplay = false;
// Hits every bubble dead on time, so a test (or a screenshot) can play a
// round without a person.
export function debugDanceAutoplay(on){ autoplay = !!on; }
function autoHit(t){
  round.players.forEach((p, pi) => {
    for(const n of p.chart){
      if(n.t > t) break;
      if(!n.judged && t - n.t >= 0) hitLane(pi, n.lane);
    }
  });
}
// Player 1's numbers (the whole game, with one player); `players` has
// everyone's.
export function debugDanceInternals(){
  const p = round && round.players ? round.players[0] : null;
  return {
    song: state.danceSong, songs: SONGS.length, active: state.danceRoundActive,
    notes: round ? round.plan.chart.length : 0, songTime: round ? songTime() : 0,
    score: round ? round.score : 0, combo: p ? p.combo : 0, best: p ? p.best : 0,
    perfect: p ? p.perfect : 0, good: p ? p.good : 0, missed: p ? p.missed : 0, whiffs: p ? p.whiffs : 0,
    next: p ? (p.chart.find(n => !n.judged) || null) : null,
    move: p && p.move ? p.move.name : '',
    players: round && round.players ? round.players.map(x => ({ score: x.score, combo: x.combo, missed: x.missed, perfect: x.perfect })) : [],
    movesSeen: round && round.movesSeen ? [...round.movesSeen] : [],
    styles: SONGS.map(sg => sg.style), diffs: SONGS.map(sg => sg.diff),
    bus: !!songBus,
    dancers: Array.from({ length: players() }, (_, i) => charOf(i).id),
    crowd: crowdChars().map(c => c.id)
  };
}

/* =========================================================
   TEAM MANAGEMENT + NAVIGATION
========================================================= */
wireTeamManagementButtons({
  prefix: 'dance',
  endGame: endDanceGame,
  getTeams: () => state.danceTeams,
  renderScoreboard: renderDanceScoreboard,
  cancelRound: cancelDanceRound
});

document.getElementById('danceBackBtn').addEventListener('click', () => goToStage(20));
// A "Next" button's handler lives in the file for the stage it goes TO.
document.getElementById('zombieNextStageBtn').addEventListener('click', () => goToStage(21));
