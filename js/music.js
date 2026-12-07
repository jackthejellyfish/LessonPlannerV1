/* =========================================================
   GAME MUSIC (2026-12-04)
   A short loop for each game, played while a team is playing its turn
   (not while the class is answering, so the teacher can be heard).
   Each game's tune suits it: a fairground waltz-ish bounce for Balloon
   Pop, a space arpeggio for Star Defender, a game-show riff for the
   wheel, lounge jazz for billiards, and so on. Jelly Dance has its own
   songs (js/stages/jellydance.js), built from the same instruments
   (js/synth.js).

   - startGameMusic('pop') at the start of a turn's play;
   - stopGameMusic() when the turn ends (showTurnResultModal), the game
     ends, the class leaves the stage or the lesson restarts. Stopping
     twice is fine.
   - The music button (top right, in games) turns it off and on and is
     remembered. Mute silences it with everything else.

   How it plays: each game's loop is rendered once into an audio buffer
   (renderLoop, below; started when the game's screen opens) and played
   as one looping source through a bus that fades in, and out on stop.
   Nothing runs on the page's thread while it plays.

   A tune: tempo, key (root MIDI note and scale), a chord per bar, a
   melody as bars of eight eighth-notes (scale degrees, '.' = rest),
   a bass line (r root, t third, f fifth, s sixth, o octave, '.' rest,
   one per eighth) and the drum hits by sixteenth (0-15).
========================================================= */
import { ensureAudio, audioOut } from './audio.js';
import * as S from './synth.js';

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11];
const PENTA_MINOR = [0, 3, 5, 7, 10];
const PENTA_MAJOR = [0, 2, 4, 7, 9];

const EVERY_8TH = [0, 2, 4, 6, 8, 10, 12, 14];
const OFFBEATS = [2, 6, 10, 14];

export const TUNES = {
  // Balloon Pop: a bright fairground bounce, glockenspiel on top.
  pop: {
    bpm: 126, root: 67, scale: MAJOR, chords: [1, 4, 5, 1, 1, 4, 5, 1],
    lead: ['5 . 3 . 5 . 8 .', '6 . 6 5 4 . . .', '4 . 2 . 4 . 7 .', '5 . 5 4 3 . . .',
      '3 5 8 . 8 . 7 .', '6 . 4 . 6 . 5 .', '4 . 6 . 5 . 2 .', '1 . 3 . 1 . . .'],
    leadInst: 'pluck', leadWave: 'sine', leadOct: 1, leadPeak: 0.13, leadDur: 0.35,
    bass: 'r . f . r . f .', bassWave: 'triangle', bassPeak: 0.24,
    drums: { kick: [0, 8], clap: [4, 12], hat: OFFBEATS }, clapV: 0.5
  },
  // Star Defender: a space patrol, an arpeggio racing under a slow tune.
  inv: {
    bpm: 128, root: 62, scale: MINOR, chords: [1, 6, 7, 1],
    lead: ['5 . . . 3 . . .', '6 . . . 5 . . .', '7 . . . 5 . . .', '8 . . . . . . .'],
    leadInst: 'lead', leadWave: 'square', leadPeak: 0.05,
    arp: { pattern: [0, 1, 2, 3, 2, 1, 2, 3], wave: 'square', oct: 1, peak: 0.035, dur: 0.09 },
    bass: 'r r r r r r r r', bassWave: 'sawtooth', bassPeak: 0.16,
    drums: { kick: [0, 8, 10], snare: [4, 12], hat: EVERY_8TH }
  },
  // Spin the Wheel: a swinging game-show riff with brass stabs.
  wheel: {
    bpm: 116, root: 60, scale: MAJOR, chords: [1, 6, 2, 5], swing: 0.55,
    lead: ['8 . 7 . 6 . 5 .', '6 . 8 . . . 5 .', '4 . 6 . 2 . 5 .', '1 . . 3 5 . . .'],
    leadInst: 'lead', leadWave: 'sawtooth', leadPeak: 0.05,
    stabs: [0, 6], stabWave: 'sawtooth', stabPeak: 0.025,
    bass: 'r . t . f . s .', bassWave: 'triangle', bassPeak: 0.24,
    drums: { kick: [0, 8], snare: [4, 12], hat: EVERY_8TH }
  },
  // Billiards: slow lounge jazz, walking bass and soft vibes.
  billiards: {
    bpm: 92, root: 65, scale: MAJOR, chords: [2, 5, 1, 6], swing: 0.6,
    lead: ['3 . . 5 . . 4 .', '2 . . . . . . .', '1 . . 3 . . 5 .', '6 . . . 5 . . .'],
    leadInst: 'pluck', leadWave: 'sine', leadPeak: 0.12, leadDur: 0.7,
    stabs: [0, 10], stabWave: 'triangle', stabPeak: 0.03,
    bass: 'r . t . f . s .', bassWave: 'triangle', bassPeak: 0.26, bassCutoff: 600,
    drums: { kick: [0], hat: [0, 4, 6, 8, 12, 14] }, hatV: 0.6
  },
  // Jelly Blaster: underwater, bubbly arpeggios in a minor key.
  neon: {
    bpm: 110, root: 69, scale: MINOR, chords: [1, 6, 3, 7],
    lead: ['5 . . 8 . . 7 .', '6 . . . 5 . . .', '3 . . 5 . . 4 .', '2 . . . . . . .'],
    leadInst: 'lead', leadWave: 'triangle', leadOct: -1, leadPeak: 0.07,
    arp: { pattern: [0, 2, 1, 3], every: 2, wave: 'sine', oct: 0, peak: 0.07, dur: 0.18 },
    bass: 'r . . r . . o .', bassWave: 'sine', bassPeak: 0.3,
    drums: { kick: [0, 6, 10], snare: [4, 12], hat: OFFBEATS }, snareV: 0.6
  },
  // Fruit Ninja: a dojo tune, koto plucks over taiko drums.
  fruit: {
    bpm: 112, root: 62, scale: PENTA_MINOR, chords: [1, 1, 4, 5],
    lead: ['1 2 3 . 5 . 4 .', '3 . 2 . 1 . . .', '4 5 6 . 5 . 3 .', '2 . . . . . . .'],
    leadInst: 'pluck', leadWave: 'triangle', leadOct: 1, leadPeak: 0.15, leadDur: 0.4,
    bass: 'r . . . f . . .', bassWave: 'triangle', bassPeak: 0.22,
    drums: { tom: [0, 6, 8, 12], hat: [4, 12] }, tomHz: 85
  },
  // Football: a stadium chant on a sports organ.
  hoop: {
    bpm: 120, root: 60, scale: MAJOR, chords: [1, 1, 4, 5],
    lead: ['1 . 1 . 3 . 5 .', '5 . 3 . 1 . . .', '4 . 4 . 6 . 8 .', '7 . 5 . . . . .'],
    leadInst: 'lead', leadWave: 'square', leadPeak: 0.06,
    bass: 'r . r . f . f .', bassWave: 'triangle', bassPeak: 0.22,
    drums: { tom: [0, 4, 8], clap: [12], hat: EVERY_8TH }, tomHz: 70, hatV: 0.5
  },
  // Whack-a-Jelly: a silly cartoon bounce, tuba and woodblock.
  whack: {
    bpm: 136, root: 65, scale: MAJOR, chords: [1, 1, 2, 5],
    lead: ['1 3 5 3 1 . 5 .', '6 . 5 . 3 . 1 .', '2 4 6 4 2 . 6 .', '5 . 4 . 2 . 5 .'],
    leadInst: 'pluck', leadWave: 'square', leadPeak: 0.07, leadDur: 0.14,
    bass: 'r . f . r . f .', bassWave: 'sine', bassPeak: 0.32,
    drums: { kick: [0, 8], snare: [4, 12], block: [6, 14] }
  },
  // Ninja Jump: fast and driving, a minor pentatonic run.
  jump: {
    bpm: 148, root: 64, scale: PENTA_MINOR, chords: [1, 1, 4, 5],
    lead: ['1 . 2 3 4 . 3 2', '1 . . . 6 5 4 .', '1 . 2 3 4 . 5 6', '5 . 4 . 3 . 2 .'],
    leadInst: 'lead', leadWave: 'square', leadPeak: 0.05,
    bass: 'r r o r r r o r', bassWave: 'sawtooth', bassPeak: 0.15,
    drums: { kick: [0, 4, 8, 10, 12], snare: [4, 12], hat: EVERY_8TH }, hatV: 0.6
  },
  // Zombie Dash: spooky organ in a harmonic minor.
  zombie: {
    bpm: 118, root: 62, scale: HARMONIC, chords: [1, 6, 4, 5],
    lead: ['5 . 6 . 5 . 4 .', '3 . . . 2 . . .', '1 . 2 . 3 . 7 .', '8 . . . . . . .'],
    leadInst: 'lead', leadWave: 'square', leadPeak: 0.05,
    stabs: [0], stabWave: 'square', stabPeak: 0.02,
    bass: 'r . r . r . o .', bassWave: 'sawtooth', bassPeak: 0.16,
    drums: { kick: [0, 8], snare: [4, 12], hat: EVERY_8TH }, hatV: 0.5
  },
  // Rocket Road: a bright arcade driving tune, a bouncing octave bass
  // and four-on-the-floor kicks.
  road: {
    bpm: 144, root: 62, scale: MAJOR, chords: [1, 5, 6, 4],
    lead: ['3 . 5 . 8 . 7 5', '7 . . 5 . . 2 .', '3 . 5 . 6 . 5 3', '4 . . . 4 5 6 .'],
    leadInst: 'lead', leadWave: 'square', leadPeak: 0.045,
    stabs: [2, 6, 10, 14], stabWave: 'triangle', stabPeak: 0.022,
    bass: 'r o r o r o r o', bassWave: 'sawtooth', bassPeak: 0.14,
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], hat: EVERY_8TH }, hatV: 0.6
  },
  // Jelly Sledge: a winter tune, sleigh-bell hats and a music-box top.
  sled: {
    bpm: 120, root: 67, scale: MAJOR, chords: [1, 4, 2, 5],
    lead: ['5 . 3 . 4 . 5 .', '6 . 5 . 3 . . .', '4 . 2 . 3 . 4 .', '5 . . . 1 . . .'],
    leadInst: 'pluck', leadWave: 'sine', leadOct: 1, leadPeak: 0.13, leadDur: 0.4,
    bass: 'r . f . r . f .', bassWave: 'triangle', bassPeak: 0.22,
    drums: { kick: [0, 8], hat: EVERY_8TH }, hatV: 0.8
  },
  // Frog Feast (2026-12-06): a boingy pond hop, woodblock croaks and a
  // plucky tune that jumps like a frog.
  frog: {
    bpm: 128, root: 62, scale: MAJOR, chords: [1, 4, 5, 1],
    lead: ['1 . 5 . 1 . 5 3', '4 . 6 . 4 . . .', '5 . 7 . 5 . 2 .', '3 . 1 . 5 . . .'],
    leadInst: 'pluck', leadWave: 'square', leadPeak: 0.06, leadDur: 0.12,
    bass: 'r . o . r . o .', bassWave: 'sine', bassPeak: 0.3,
    drums: { kick: [0, 8], block: [3, 6, 11, 14], hat: OFFBEATS }, hatV: 0.5
  },
  // Cake Tower (2026-12-06): a sweet bakery bounce, music-box on top.
  cake: {
    bpm: 132, root: 67, scale: MAJOR, chords: [1, 6, 4, 5],
    lead: ['3 . 5 . 8 . 5 .', '6 . 8 . 6 . 3 .', '4 . 6 . 8 . 6 .', '5 . 7 . 5 . . .'],
    leadInst: 'pluck', leadWave: 'sine', leadOct: 1, leadPeak: 0.13, leadDur: 0.3,
    bass: 'r . f . o . f .', bassWave: 'triangle', bassPeak: 0.22,
    drums: { kick: [0, 8], clap: [4, 12], hat: EVERY_8TH }, clapV: 0.45, hatV: 0.5
  },
  // Seal Sumo (2026-12-06): a stompy sumo march, big drums and a
  // honking tuba-ish bass.
  seal: {
    bpm: 124, root: 57, scale: MINOR, chords: [1, 1, 6, 5],
    lead: ['1 . 3 . 5 . 3 .', '1 . 3 . 6 . 5 .', '4 . 6 . 4 . 3 .', '2 . 5 . 7 . . .'],
    leadInst: 'lead', leadWave: 'square', leadPeak: 0.045,
    bass: 'r . . r o . r .', bassWave: 'sawtooth', bassPeak: 0.16,
    drums: { kick: [0, 3, 8, 11], snare: [4, 12], hat: OFFBEATS }, hatV: 0.45
  },
  // Busy Bees (2026-12-06): a bouncy garden polka, buzzy bass.
  bee: {
    bpm: 132, root: 67, scale: MAJOR, chords: [1, 4, 1, 5],
    lead: ['5 . 3 . 5 . 8 .', '6 . 4 . 6 . 8 .', '5 . 3 . 5 6 5 3', '2 . 4 . 5 . . .'],
    leadInst: 'pluck', leadWave: 'triangle', leadOct: 1, leadPeak: 0.12, leadDur: 0.22,
    bass: 'r . o . r . o .', bassWave: 'sawtooth', bassPeak: 0.12,
    drums: { kick: [0, 8], clap: [4, 12], hat: OFFBEATS }, clapV: 0.4, hatV: 0.45
  },
  // Sea Ladders (2026-12-06): a bubbly underwater calypso while a
  // character swims.
  sea: {
    bpm: 116, root: 65, scale: MAJOR, chords: [1, 4, 5, 4],
    lead: ['3 . 5 . 6 5 3 .', '4 . 6 . 8 . 6 .', '5 . 7 . 5 4 2 .', '3 . 1 . . . . .'],
    leadInst: 'pluck', leadWave: 'sine', leadOct: 1, leadPeak: 0.13, leadDur: 0.25,
    bass: 'r . o r . r o .', bassWave: 'triangle', bassPeak: 0.24,
    drums: { kick: [0, 6, 8], block: [3, 11], hat: OFFBEATS }, hatV: 0.4
  },
  // Word Shake (2026-12-06): a bouncy bubblegum pop.
  shake: {
    bpm: 128, root: 64, scale: MAJOR, chords: [1, 6, 4, 5],
    lead: ['5 . 6 5 3 . 1 .', '6 . 8 6 4 . . .', '5 . 3 . 6 . 5 .', '2 . 4 . 5 . . .'],
    leadInst: 'pluck', leadWave: 'square', leadPeak: 0.05, leadDur: 0.15,
    bass: 'r . o . r o . .', bassWave: 'triangle', bassPeak: 0.24,
    drums: { kick: [0, 8], clap: [4, 12], hat: OFFBEATS }, clapV: 0.4, hatV: 0.45
  },
  // Sushi Spell (2026-12-06): a cheerful pentatonic kitchen bounce.
  sushi: {
    bpm: 120, root: 62, scale: MAJOR, chords: [1, 4, 6, 5],
    lead: ['1 . 2 . 3 . 5 .', '6 . 5 . 3 . 2 .', '1 . 2 . 3 5 6 .', '5 . 3 . 2 . . .'],
    leadInst: 'pluck', leadWave: 'triangle', leadOct: 1, leadPeak: 0.12, leadDur: 0.24,
    bass: 'r . . r o . r .', bassWave: 'triangle', bassPeak: 0.22,
    drums: { kick: [0, 8], block: [3, 6, 11, 14], hat: OFFBEATS }, hatV: 0.4
  },
  // Deep Sea Spell (2026-12-06): a slow, dreamy underwater waltz-ish loop.
  deep: {
    bpm: 100, root: 60, scale: MAJOR, chords: [1, 6, 4, 5],
    lead: ['3 . . 5 . . 8 .', '6 . . 5 . . 3 .', '4 . . 6 . . 8 .', '7 . . 5 . . . .'],
    leadInst: 'pluck', leadWave: 'sine', leadOct: 1, leadPeak: 0.14, leadDur: 0.5,
    bass: 'r . . . o . . .', bassWave: 'sine', bassPeak: 0.3,
    drums: { kick: [0], block: [6, 10], hat: OFFBEATS }, hatV: 0.3
  },
  // Quiz Show (2026-12-06): the thinking music, a tick-tock clock under
  // a sly minor tune, while the clock runs.
  quiz: {
    bpm: 112, root: 62, scale: MINOR, chords: [1, 4, 1, 5],
    lead: ['5 . . . 3 . . .', '4 . . . 6 . . .', '5 . . . 3 . 1 .', '2 . . . 7 . . .'],
    leadInst: 'pluck', leadWave: 'triangle', leadPeak: 0.11, leadDur: 0.5,
    bass: 'r . f . r . f .', bassWave: 'triangle', bassPeak: 0.22,
    drums: { block: [0, 4, 8, 12], hat: OFFBEATS }, hatV: 0.4
  }
};

const MUSIC_VOLUME = 0.32;    // under the sound effects
const STORE_KEY = 'tj-music';

let playing = null;   // { key, bus, src } (src once the loop is rendered and started)
let wanted = null;    // the game whose music would be on, were music on

function readEnabled(){
  try{ return localStorage.getItem(STORE_KEY) !== 'off'; }catch(e){ return true; }
}
let enabled = readEnabled();
export function musicEnabled(){ return enabled; }
export function setMusicEnabled(on){
  enabled = !!on;
  try{ localStorage.setItem(STORE_KEY, enabled ? 'on' : 'off'); }catch(e){ /* this visit only */ }
  if(!enabled && playing){ const keep = wanted; stopGameMusic(); wanted = keep; }
  else if(enabled && wanted && !playing) startGameMusic(wanted);
}

function degMidi(tune, deg, oct = 0){
  const n = tune.scale.length, d = deg - 1;
  return tune.root + 12 * (Math.floor(d / n) + oct) + tune.scale[((d % n) + n) % n];
}
const parseBar = (s) => s.trim().split(/\s+/).map(x => x === '.' ? null : (/^\d+$/.test(x) ? Number(x) : x));

function prepare(tune){
  if(!tune._bars){
    tune._bars = tune.lead.map(parseBar);
    tune._bass = parseBar(tune.bass);
  }
  return tune;
}

// Chord tones of the chord on `deg`: root, third, fifth, octave.
function chordTones(tune, deg, oct = 0){
  return [deg, deg + 2, deg + 4, deg + (tune.scale.length)].map(d => degMidi(tune, d, oct));
}

function playStep(ctx, p, stepIndex, t){
  const { tune, bus, six } = p;
  const bars = tune._bars.length;
  const bar = Math.floor(stepIndex / 16) % bars, s = stepIndex % 16;
  const chord = tune.chords[bar % tune.chords.length];
  const d = tune.drums;
  if(d.kick && d.kick.includes(s)) S.kick(ctx, bus, t, tune.kickV ?? 1);
  if(d.snare && d.snare.includes(s)) S.snare(ctx, bus, t, tune.snareV ?? 0.8);
  if(d.clap && d.clap.includes(s)) S.clap(ctx, bus, t, tune.clapV ?? 1);
  if(d.hat && d.hat.includes(s)) S.hat(ctx, bus, t, (tune.hatV ?? 0.8) * (s % 4 === 0 ? 1 : 0.7));
  if(d.tom && d.tom.includes(s)) S.tom(ctx, bus, t, (tune.tomHz ?? 100) * (s === 0 ? 1 : 1.25), 0.8);
  if(d.block && d.block.includes(s)) S.blip(ctx, bus, t, 1500, 0.07);
  if(tune.stabs && tune.stabs.includes(s)){
    S.stab(ctx, bus, t, chordTones(tune, chord).slice(0, 3), six * 1.8, tune.stabPeak ?? 0.03, tune.stabWave ?? 'triangle');
  }
  const a = tune.arp;
  if(a && s % (a.every || 1) === 0){
    const tones = chordTones(tune, chord, a.oct || 0);
    const i = (s / (a.every || 1)) % a.pattern.length;
    S.pluck(ctx, bus, t, tones[a.pattern[i] % tones.length], a.dur, { wave: a.wave, peak: a.peak });
  }
  if(s % 2 !== 0) return;
  const e = s / 2;
  const b = tune._bass[e];
  if(b){
    const off = { r: 0, t: 2, f: 4, s: 5, o: 0 }[b] ?? 0;
    const m = degMidi(tune, chord + off, b === 'o' ? -1 : -2);
    S.bassNote(ctx, bus, t, m, six * 1.8, { wave: tune.bassWave, peak: tune.bassPeak ?? 0.2, cutoff: tune.bassCutoff ?? 900 });
  }
  const deg = tune._bars[bar][e];
  if(deg != null){
    const m = degMidi(tune, deg, tune.leadOct || 0);
    if(tune.leadInst === 'pluck'){
      S.pluck(ctx, bus, t, m, tune.leadDur ?? 0.3, { wave: tune.leadWave, peak: tune.leadPeak ?? 0.12 });
    } else {
      // A note lasts until the next one (up to a beat).
      let len = 1;
      while(e + len < 8 && tune._bars[bar][e + len] == null && len < 2) len++;
      S.leadNote(ctx, bus, t, m, six * 2 * len * 0.92, tune.leadWave, tune.leadPeak ?? 0.06);
    }
  }
}

/* ---- Rendering a loop ----
   A tune's loop (its lead's bars) is rendered once, off the main thread,
   into an audio buffer, and played as ONE looping buffer source. Played
   live, every note was one to four new audio nodes (about 50 a second)
   made on the page's thread while the game ran; under the test
   harness's 6x CPU throttle that churn now and then tipped a game into
   growing frame stalls (Jelly Dance, whose songs are played live, still
   can: its chart is timed to them). Rendered, the music costs the game
   nothing while it plays.

   Two passes are rendered and the second kept, so notes ringing over
   the end of the loop are heard again at its start: the join is
   seamless. Mono at 32kHz: about 1-2MB a loop; the last few games'
   loops are kept for the visit. */
const RENDER_RATE = 32000;
const KEEP_LOOPS = 4;
const loops = new Map();   // key -> Promise<AudioBuffer|null>, oldest first

function renderLoop(key){
  let pending = loops.get(key);
  if(pending){ loops.delete(key); loops.set(key, pending); return pending; }
  const tune = prepare(TUNES[key]);
  const six = 60 / tune.bpm / 4;
  const steps = tune._bars.length * 16;
  const loopLen = Math.round(steps * six * RENDER_RATE);
  pending = (async () => {
    const off = new OfflineAudioContext(1, loopLen * 2, RENDER_RATE);
    const bus = off.createGain();
    bus.connect(off.destination);
    const p = { tune, bus, six };
    for(let step = 0; step < steps * 2; step++){
      let t = step * six;
      // Swing: the second eighth of each beat comes a little late.
      if(tune.swing && step % 4 === 2) t += six * (tune.swing - 0.5) * 2;
      playStep(off, p, step, t);
    }
    const full = await off.startRendering();
    const loop = new AudioBuffer({ numberOfChannels: 1, length: loopLen, sampleRate: RENDER_RATE });
    loop.copyToChannel(full.getChannelData(0).subarray(loopLen, loopLen * 2), 0);
    return loop;
  })().catch(() => null);
  loops.set(key, pending);
  while(loops.size > KEEP_LOOPS) loops.delete(loops.keys().next().value);
  return pending;
}

// Renders a game's loop ahead of its first turn (teamGameFlow.js calls
// this when a game's screen opens), so the music starts with the play.
export function prepareGameMusic(key){
  if(TUNES[key] && enabled) renderLoop(key);
}

export function startGameMusic(key){
  const tune = TUNES[key];
  if(!tune) return;
  wanted = key;
  if(!enabled) return;
  if(playing) stopGameMusic();
  wanted = key;
  const ctx = ensureAudio();
  const bus = ctx.createGain();
  bus.gain.value = 0.0001;
  bus.connect(audioOut());
  const me = { key, bus, src: null };
  playing = me;
  renderLoop(key).then((buf) => {
    // Stopped, or another game's music started, while it rendered.
    if(playing !== me || !buf) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(bus);
    src.start(now + 0.02);
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.exponentialRampToValueAtTime(MUSIC_VOLUME, now + 0.5);
    me.src = src;
  });
}

export function stopGameMusic(){
  wanted = null;
  if(!playing) return;
  const { bus, src } = playing;
  playing = null;
  const ctx = ensureAudio();
  const now = ctx.currentTime;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setTargetAtTime(0.0001, now, 0.06);
  if(src){ try{ src.stop(now + 0.4); }catch(e){ /* already stopped */ } }
  setTimeout(() => { try{ bus.disconnect(); }catch(e){ /* already gone */ } }, 450);
}

// For the tests: how loud a game's rendered loop is (its RMS level),
// and how long; a loop rendered silent would otherwise go unnoticed.
export async function debugLoopLevel(key){
  const buf = await renderLoop(key);
  if(!buf) return null;
  const d = buf.getChannelData(0);
  let sum = 0;
  for(let i = 0; i < d.length; i++) sum += d[i] * d[i];
  return { rms: Math.sqrt(sum / d.length), seconds: buf.duration };
}

// For the tests: which game's music is playing, if any, and whether
// its loop has started (it waits for the render the first time).
export function musicStatus(){
  return { playing: playing ? playing.key : null, sounding: !!(playing && playing.src), wanted, enabled, loops: [...loops.keys()] };
}
