/* =========================================================
   SYNTH INSTRUMENTS (2026-12-04)
   The little band behind the game music (js/music.js) and Jelly
   Dance's songs (js/stages/jellydance.js): drums, bass, lead, chords,
   all made from oscillators and a shared noise buffer, so there are no
   audio files to load. Moved here from jellydance.js so both use one
   set.

   Every instrument takes the node it plays into (`dest`), which is the
   caller's own bus: unplugging that bus silences every note it has
   already scheduled, which is how a song stops at once when a round is
   cancelled. `t` is a time on the audio clock.

   Cost: a note is one or two oscillators and a gain, started and
   stopped on the audio thread; nothing here touches the page.
========================================================= */
export const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

let noiseBuf = null;
function noiseBuffer(ctx){
  if(!noiseBuf){
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function env(ctx, dest, t, peak, attack, decay){
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(dest);
  return g;
}

export function kick(ctx, dest, t, v = 1){
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  o.connect(env(ctx, dest, t, 0.85 * v, 0.004, 0.2));
  o.start(t); o.stop(t + 0.24);
}

export function noiseHit(ctx, dest, t, { type = 'highpass', freq = 7000, q = 0.7, peak = 0.1, decay = 0.05 } = {}){
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  src.connect(f).connect(env(ctx, dest, t, peak, 0.002, decay));
  src.start(t, Math.random() * 0.3); src.stop(t + decay + 0.03);
}

export function snare(ctx, dest, t, v = 1){
  noiseHit(ctx, dest, t, { type: 'bandpass', freq: 1900, q: 0.8, peak: 0.32 * v, decay: 0.13 });
  const o = ctx.createOscillator();
  o.type = 'triangle'; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.07);
  o.connect(env(ctx, dest, t, 0.18 * v, 0.002, 0.08));
  o.start(t); o.stop(t + 0.12);
}

export function clap(ctx, dest, t, v = 1){
  for(const d of [0, 0.012, 0.024]) noiseHit(ctx, dest, t + d, { type: 'bandpass', freq: 1300, q: 1.2, peak: 0.16 * v, decay: 0.07 });
}

export function hat(ctx, dest, t, v = 1, open = false){
  noiseHit(ctx, dest, t, { type: 'highpass', freq: 7500, peak: 0.07 * v, decay: open ? 0.16 : 0.035 });
}

// A low drum (taiko, toms, a big stadium drum): a pitched thump.
export function tom(ctx, dest, t, freq = 110, v = 1){
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(freq * 1.6, t);
  o.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
  o.connect(env(ctx, dest, t, 0.6 * v, 0.003, 0.32));
  o.start(t); o.stop(t + 0.38);
  noiseHit(ctx, dest, t, { type: 'lowpass', freq: 900, peak: 0.1 * v, decay: 0.06 });
}

export function bassNote(ctx, dest, t, midi, dur, { wave = 'sawtooth', peak = 0.2, cutoff = 900 } = {}){
  const o = ctx.createOscillator();
  o.type = wave; o.frequency.value = hz(midi);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.3), t + dur); f.Q.value = 4;
  o.connect(f).connect(env(ctx, dest, t, peak, 0.005, dur));
  o.start(t); o.stop(t + dur + 0.05);
}

export function leadNote(ctx, dest, t, midi, dur, wave = 'square', peak = 0.07){
  const out = env(ctx, dest, t, peak, 0.01, dur);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 2800;
  f.connect(out);
  for(const [type, det] of [[wave, -6], ['triangle', 7]]){
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = hz(midi); o.detune.value = det;
    o.connect(f);
    o.start(t); o.stop(t + dur + 0.05);
  }
}

// A plucked or struck note that dies away fast: a marimba, a koto, a
// glockenspiel (high and sine), a music box.
export function pluck(ctx, dest, t, midi, dur = 0.3, { wave = 'triangle', peak = 0.12 } = {}){
  const o = ctx.createOscillator();
  o.type = wave; o.frequency.value = hz(midi);
  o.connect(env(ctx, dest, t, peak, 0.003, dur));
  o.start(t); o.stop(t + dur + 0.05);
}

export function stab(ctx, dest, t, midis, dur, peak = 0.035, wave = 'triangle'){
  const out = env(ctx, dest, t, peak, 0.01, dur);
  for(const m of midis){
    const o = ctx.createOscillator();
    o.type = wave; o.frequency.value = hz(m);
    o.connect(out);
    o.start(t); o.stop(t + dur + 0.05);
  }
}

export function blip(ctx, dest, t, freq, peak = 0.12){
  const o = ctx.createOscillator();
  o.type = 'sine'; o.frequency.value = freq;
  o.connect(env(ctx, dest, t, peak, 0.004, 0.12));
  o.start(t); o.stop(t + 0.16);
}
