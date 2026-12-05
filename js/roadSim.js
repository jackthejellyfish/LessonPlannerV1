/* =========================================================
   ROCKET ROAD — THE TRACK, THE CARS AND THE RULES (2026-12-04)
   Replaced Jelly Moto ("way too hard ... strip it back and simplify:
   design a brand new racing / car game, a different style, not
   jellyfish, experimental, fun mechanics").

   A behind-the-car arcade road, drawn in fake 3D by js/stages/road.js.
   The car drives itself; the class only does two things:
     - change lane (three lanes), and
     - hop (a little jump: over a cone, a cow, even another car).
   Five rival cars start ahead; overtake them all for 1st place.
   Bumping into something just spins the car for a second (and costs
   2 points): no lives, no going back, nothing to fail.

   On the road: coins, gems, ramps (a big jump and a flip), item boxes
   (MEGA: the car grows and smashes through everything; ROCKET: very
   fast, can't be stopped, pulls the coins in), and each level's own
   twist: cows crossing, crabs, city traffic, an icy road that slides,
   rolling snowballs, jelly pads that bounce, chocolate puddles,
   tumbleweeds, falling rocks, low gravity and warp rings.

   No page, no canvas: the tests run a whole turn headless with the
   autopilot. Units: the road is 2 x ROAD_W wide, each segment SEG long.
   x across the road is in road half-widths (-1 left edge, 1 right).
========================================================= */
export const STEP = 1 / 120;
export const SEG = 200;
export const ROAD_W = 1300;
export const LANES = [-0.62, 0, 0.62];
export const TRACK_SEGS = 2400;
export const CAR_HW = 0.19;            // the car's half-width, in road half-widths
const GRAVITY = 6400;
const HOP_V = 2400, RAMP_V = 4300, PAD_V = 3500;
const SPIN_S = 1.0, SPIN_SPEED = 0.35;
const MEGA_S = 5, ROCKET_S = 4, ROCKET_SPEED = 1.45;
const ACCEL = 0.45;                     // of top speed a second
const ACTIVE_AHEAD = 170 * SEG, ACTIVE_BEHIND = 9 * SEG;   // the camera is about 8 segments behind the car

// bump: what a spin costs (never below 0), so steering round things pays.
export const POINTS = { coin: 1, gem: 3, hop: 1, leapfrog: 3, overtake: 3, stunt: 3, smash: 1, smashCar: 3, ring: 2, first: 5, bump: -2 };

/* =========================================================
   LEVELS
   speed: top speed in segments a second. gap: segments between the
   things on the road [min, max]. mix: how often each kind of thing
   comes up. blocks / crosser / oncoming: which pictures they use.
   curves / hills: how bendy and bumpy (0-1).
========================================================= */
export const LEVELS = [
  { id: 'farm', name: 'Sunny Farm', diff: 'easy', theme: 'farm', speed: 22, gap: [16, 24], curves: 0.5, hills: 0.4,
    mix: { coins: 2, block: 2, cross: 2, ramp: 1, box: 1 }, blocks: ['hay', 'cone'], crosser: 'cow',
    twist: 'Cows cross the road!' },
  { id: 'beach', name: 'Beach Drive', diff: 'easy', theme: 'beach', speed: 22, gap: [16, 24], curves: 0.6, hills: 0.3,
    mix: { coins: 2, block: 2, cross: 2, ramp: 1, box: 1 }, blocks: ['castle', 'ball'], crosser: 'crab',
    twist: 'Crabs run across. Hop over the sandcastles!' },
  { id: 'city', name: 'Neon City', diff: 'medium', theme: 'city', speed: 25, gap: [13, 20], curves: 0.7, hills: 0.3,
    mix: { coins: 2, block: 2, traffic: 3, ramp: 1, box: 1 }, blocks: ['barrier', 'cone'],
    twist: 'Busy traffic! Change lanes, or hop right over the cars.' },
  { id: 'ice', name: 'Ice Mountain', diff: 'medium', theme: 'ice', speed: 24, gap: [13, 20], curves: 0.6, hills: 0.8, slippery: true,
    mix: { coins: 2, block: 2, oncoming: 2, ramp: 1, box: 1 }, blocks: ['snowman', 'iceblock'], oncoming: 'snowball',
    twist: 'Slippery ice: the car slides! Snowballs roll down at you.' },
  { id: 'candy', name: 'Candy Land', diff: 'medium', theme: 'candy', speed: 25, gap: [13, 20], curves: 0.8, hills: 0.6,
    mix: { coins: 2, block: 2, pad: 2, puddle: 2, ramp: 1, box: 1 }, blocks: ['gumdrop', 'cupcake'],
    twist: 'Jelly pads bounce you up high. Chocolate puddles are sticky!' },
  { id: 'desert', name: 'Desert Canyon', diff: 'hard', theme: 'desert', speed: 27, gap: [11, 17], curves: 0.8, hills: 0.7,
    mix: { coins: 2, block: 3, cross: 3, ramp: 2, box: 1 }, blocks: ['rock', 'cactus'], crosser: 'tumbleweed',
    twist: 'Fast tumbleweeds and big ramps.' },
  { id: 'volcano', name: 'Volcano Run', diff: 'hard', theme: 'volcano', speed: 27, gap: [11, 17], curves: 0.7, hills: 0.9,
    mix: { coins: 2, block: 2, faller: 3, lava: 2, ramp: 1, box: 1 }, blocks: ['lavarock'],
    twist: 'Rocks fall from the sky: watch for their shadows! Hop the lava.' },
  { id: 'space', name: 'Space Highway', diff: 'hard', theme: 'space', speed: 28, gap: [11, 17], curves: 1, hills: 0.5, lowGravity: true,
    mix: { coins: 2, block: 3, ring: 2, ramp: 1, box: 1 }, blocks: ['asteroid'],
    twist: 'Low gravity: hops float! Fly through the warp rings.' }
];

// The size of each kind of thing, in road units: hw = half-width (in
// road half-widths), top = how high it stands (a hop or a jump must be
// higher than this to clear it). Pictures are in js/stages/road.js.
export const SIZES = {
  coin: { hw: 0.2, top: 0 }, gem: { hw: 0.2, top: 0 }, box: { hw: 0.2, top: 0 }, ring: { hw: 0.3, top: 0 },
  ramp: { hw: 0.24, top: 0 }, pad: { hw: 0.24, top: 0 }, puddle: { hw: 0.25, top: 0 }, lava: { hw: 0.25, top: 60 },
  hay: { hw: 0.2, top: 300 }, cone: { hw: 0.12, top: 260 }, castle: { hw: 0.2, top: 320 }, ball: { hw: 0.15, top: 300 },
  barrier: { hw: 0.24, top: 280 }, snowman: { hw: 0.17, top: 380 }, iceblock: { hw: 0.2, top: 320 },
  gumdrop: { hw: 0.18, top: 300 }, cupcake: { hw: 0.18, top: 340 }, rock: { hw: 0.2, top: 330 }, cactus: { hw: 0.14, top: 380 },
  lavarock: { hw: 0.2, top: 320 }, asteroid: { hw: 0.22, top: 340 },
  cow: { hw: 0.24, top: 340 }, crab: { hw: 0.17, top: 220 }, tumbleweed: { hw: 0.17, top: 300 },
  snowball: { hw: 0.22, top: 380 }, car: { hw: 0.2, top: 300 }, meteor: { hw: 0.2, top: 330 }
};
const HAZARDS = new Set(['block', 'cross', 'oncoming', 'traffic', 'faller', 'lava']);

/* ---- A seeded random, so a level is the same every time ---- */
function rng(seed){
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ease = (a, b, t) => a + (b - a) * ((-Math.cos(t * Math.PI) / 2) + 0.5);

/* =========================================================
   THE TRACK
   segs[i] = { curve, y0, y1, side } — curve bends the road (it builds
   up as you look further), y0 / y1 the height at its start and end.
   things: what's on the road, by z. side: scenery beside the road.
========================================================= */
export function buildTrack(index, seed = 7 + index * 101){
  const def = LEVELS[index];
  const r = rng(seed);
  const segs = [];
  let y = 0;
  const add = (enter, hold, leave, curve, dy) => {
    const y0 = y, total = enter + hold + leave;
    for(let i = 0; i < total; i++){
      const c = i < enter ? ease(0, curve, i / enter) : i < enter + hold ? curve : ease(curve, 0, (i - enter - hold) / leave);
      const ya = ease(y0, y0 + dy, i / total), yb = ease(y0, y0 + dy, (i + 1) / total);
      segs.push({ curve: c, y0: ya, y1: yb });
    }
    y += dy;
  };
  add(10, 30, 10, 0, 0);   // a straight start
  while(segs.length < TRACK_SEGS + 200){
    const n = 25 + Math.floor(r() * 40);
    const roll = r();
    const curve = roll < 0.35 * def.curves + 0.1 ? (r() < 0.5 ? -1 : 1) * (1.5 + r() * 3.5 * def.curves) : 0;
    const hill = r() < 0.6 ? (r() - 0.5) * 2 * 2600 * def.hills : 0;
    // Keep the road from wandering far up or down overall.
    const dy = Math.abs(y + hill) > 4000 ? -hill : hill;
    add(Math.ceil(n * 0.3), Math.ceil(n * 0.4), Math.ceil(n * 0.3), curve, dy);
  }
  const L = segs.length;

  // Scenery beside the road (pictures only): one picture on each side
  // every few segments, at different distances out.
  const side = [];
  for(let i = 4; i < L; i += 2 + Math.floor(r() * 3)){
    side.push({ seg: i, x: (r() < 0.5 ? -1 : 1) * (1.45 + r() * 1.8), k: r() });
  }

  // What's on the road.
  const things = [];
  const put = (type, kind, x, z, extra = {}) => things.push({ type, kind, x, z, ...extra });
  const weights = Object.entries(def.mix);
  const totalW = weights.reduce((s, [, w]) => s + w, 0);
  const pick = () => { let v = r() * totalW; for(const [k, w] of weights){ v -= w; if(v < 0) return k; } return weights[0][0]; };
  const lane = () => Math.floor(r() * 3);
  const g = GRAVITY * (def.lowGravity ? 0.45 : 1);
  const topV = def.speed * SEG;
  let last = '';
  for(let s = 40; s < L - 60;){
    let kind = pick();
    if(kind === last && kind !== 'coins') kind = 'coins';
    last = kind;
    const z = s * SEG;
    const ln = lane();
    if(kind === 'coins'){
      // A line of coins, sometimes snaking into the next lane.
      const n = 3 + Math.floor(r() * 3);
      const snake = r() < 0.4;
      let l = ln;
      for(let i = 0; i < n; i++){
        if(snake && i === Math.floor(n / 2)) l = l === 1 ? (r() < 0.5 ? 0 : 2) : 1;
        put('coin', 'coin', LANES[l], z + i * SEG * 1.4, { h: 220 });
      }
      if(r() < 0.25) put('gem', 'gem', LANES[l], z + n * SEG * 1.4 + SEG * 2, { h: 260 });
      s += Math.ceil(n * 1.4);
    } else if(kind === 'block'){
      // One or two in a row; always a lane left free.
      const two = def.diff !== 'easy' && r() < 0.5;
      const lanes = two ? [0, 1, 2].filter(l => l !== ln) : [ln];
      for(const l of lanes) put('block', def.blocks[Math.floor(r() * def.blocks.length)], LANES[l], z);
      // Coins over a block reward a hop.
      if(r() < 0.35) put('coin', 'coin', lanes[0] === undefined ? 0 : LANES[lanes[0]], z, { h: 560 });
    } else if(kind === 'ramp'){
      // A ramp, with coins and a gem along the jump.
      put('ramp', 'ramp', LANES[ln], z);
      for(let i = 1; i <= 5; i++){
        const t = 0.2 * i, h = RAMP_V * t - g * t * t / 2;
        if(h > 150) put(i === 3 ? 'gem' : 'coin', i === 3 ? 'gem' : 'coin', LANES[ln], z + topV * t, { h });
      }
    } else if(kind === 'box'){
      put('box', 'box', LANES[ln], z, { h: 200 });
      if(r() < 0.5) put('box', 'box', LANES[(ln + 1 + Math.floor(r() * 2)) % 3], z, { h: 200 });
    } else if(kind === 'cross'){
      // Walks across the road and back; the fast ones are tumbleweeds.
      const fast = def.crosser === 'tumbleweed';
      put('cross', def.crosser, (r() < 0.5 ? -1 : 1) * (1.1 + r() * 0.3), z, { vx: (fast ? 0.75 : 0.32) * (r() < 0.5 ? 1 : -1) });
    } else if(kind === 'traffic'){
      put('traffic', 'car', LANES[ln], z + SEG * 20, { vz: topV * (0.25 + r() * 0.15), hue: Math.floor(r() * 6) });
    } else if(kind === 'oncoming'){
      put('oncoming', def.oncoming, LANES[ln], z + SEG * 30, { vz: -topV * 0.35 });
    } else if(kind === 'faller'){
      put('faller', 'meteor', LANES[ln], z, { fall: 1 });
    } else if(kind === 'lava'){
      put('lava', 'lava', LANES[ln], z);
    } else if(kind === 'pad'){
      put('pad', 'pad', LANES[ln], z);
      for(let i = 1; i <= 3; i++){ const t = 0.22 * i, h = PAD_V * t - g * t * t / 2; put('coin', 'coin', LANES[ln], z + topV * t, { h }); }
    } else if(kind === 'puddle'){
      put('puddle', 'puddle', LANES[ln], z);
    } else if(kind === 'ring'){
      put('ring', 'ring', LANES[ln], z, { h: 280 });
    }
    s += def.gap[0] + Math.floor(r() * (def.gap[1] - def.gap[0]));
  }
  things.sort((a, b) => a.z - b.z);
  things.forEach((t, i) => { t.id = i; t.z0 = t.z; t.x0 = t.x; });

  // The rivals: five cars spread out ahead, a bit slower than you.
  const rivals = [];
  // Driving well, the car catches the last one after about 18 seconds.
  const gaps = [8, 22, 40, 62, 88];
  for(let i = 0; i < 5; i++){
    rivals.push({ id: i, z: gaps[i] * SEG, lane: [2, 0, 1, 2, 0][i], x: LANES[[2, 0, 1, 2, 0][i]], speed: topV * (0.66 + 0.03 * i),
      hue: i, spinT: 0, passed: false, ahead: true, laneT: 2 + r() * 3 });
  }
  return { def, index, segs, side, things, rivals, length: L * SEG, gravity: g, topV };
}

// Which segment a z is in, and the road's height there.
export function segAt(track, z){
  const n = track.segs.length;
  return track.segs[((Math.floor(z / SEG) % n) + n) % n];
}
export function roadY(track, z){
  const s = segAt(track, z);
  const t = (z % SEG) / SEG;
  return s.y0 + (s.y1 - s.y0) * t;
}

/* =========================================================
   A RACE (one team's turn)
========================================================= */
export function createRace(track){
  return {
    track, t: 0,
    car: { z: 0, x: LANES[1], vx: 0, lane: 1, speed: 0, h: 0, vh: 0, air: null, spinT: 0, megaT: 0, rocketT: 0, slowT: 0, flip: 0 },
    rivals: track.rivals.map(v => ({ ...v })),
    things: track.things.map(t => ({ ...t, done: false })),
    next: 0,             // the next thing not yet woken up
    active: [],          // things near enough to move and to hit
    score: 0, counts: { coin: 0, gem: 0, hop: 0, leapfrog: 0, overtake: 0, stunt: 0, smash: 0, ring: 0, spin: 0, box: 0 },
    place: 6, first: false, events: []
  };
}

// input: { lane: -1 | 0 | 1 (a change asked for this step), hop: bool }
export function stepRace(race, input = {}){
  const ev = race.events = [];
  const tr = race.track, def = tr.def, car = race.car, dt = STEP;
  race.t += dt;

  // Steering: a change of lane moves the target; the car follows on a
  // spring (a wobbly one on ice). No steering while spinning.
  if(input.lane && car.spinT <= 0){
    const l = Math.max(0, Math.min(2, car.lane + input.lane));
    if(l !== car.lane){ car.lane = l; ev.push({ type: 'lane' }); }
  }
  const k = def.slippery ? 26 : 70, damp = def.slippery ? 3.2 : 2 * Math.sqrt(70);
  car.vx += (k * (LANES[car.lane] - car.x) - damp * car.vx) * dt;
  car.x += car.vx * dt;

  // Speed.
  const top = tr.topV * (car.rocketT > 0 ? ROCKET_SPEED : 1);
  if(car.spinT > 0){
    car.spinT -= dt;
    car.speed += (tr.topV * SPIN_SPEED - car.speed) * Math.min(1, dt * 6);
  } else if(car.slowT > 0){
    car.slowT -= dt;
    car.speed += (tr.topV * 0.5 - car.speed) * Math.min(1, dt * 5);
  } else if(car.speed < top){
    car.speed = Math.min(top, car.speed + tr.topV * ACCEL * dt * (car.speed < tr.topV * 0.5 ? 2 : 1) + (car.rocketT > 0 ? tr.topV * 3 * dt : 0));
  } else car.speed += (top - car.speed) * Math.min(1, dt * 2);
  car.megaT = Math.max(0, car.megaT - dt);
  car.rocketT = Math.max(0, car.rocketT - dt);
  car.zPrev = car.z;
  car.z += car.speed * dt;

  // Hops and jumps.
  if(input.hop && !car.air && car.spinT <= 0){ car.air = 'hop'; car.vh = HOP_V; ev.push({ type: 'hopStart' }); }
  if(car.air){
    car.vh -= tr.gravity * dt;
    car.h += car.vh * dt;
    if(car.air === 'ramp') car.flip += dt * Math.PI * 2 / (2 * RAMP_V / tr.gravity) * 0.98;
    if(car.h <= 0){
      const kind = car.air;
      car.h = 0; car.vh = 0; car.air = null; car.flip = 0;
      if(kind === 'ramp'){ score(race, 'stunt', POINTS.stunt); ev.push({ type: 'stunt', z: car.z }); }
      ev.push({ type: 'land', from: kind });
    }
  }

  // Wake up what's coming; let go of what's behind.
  const things = race.things;
  while(race.next < things.length && things[race.next].z0 < car.z + ACTIVE_AHEAD){ race.active.push(things[race.next]); race.next++; }
  // (Passed things stay a moment: the camera, behind the car, still sees them.)
  race.active = race.active.filter(t => !t.got && t.z > car.z - ACTIVE_BEHIND);

  // Moving things, and what the car reaches this step.
  for(const t of race.active){
    if(t.type === 'cross'){
      t.x += t.vx * dt;
      if(t.x > 1.35 || t.x < -1.35) t.vx = -t.vx;
    } else if(t.type === 'oncoming' || t.type === 'traffic'){
      t.z += t.vz * dt;
    } else if(t.type === 'faller' && t.fall > 0){
      // A rock falls as the car comes: it lands well before the car gets there.
      const d = t.z - car.z;
      t.fall = Math.max(0, Math.min(1, (d - 26 * SEG) / (26 * SEG)));
    }
    // Reached: the car has come level with it (or it with the car).
    if(!t.done && t.z <= car.z){ t.done = true; reach(race, t, ev); }
  }

  // Magnet: with the rocket on, coins in the next lanes come in.
  if(car.rocketT > 0){
    for(const t of race.active){
      if((t.type === 'coin' || t.type === 'gem') && !t.done && t.z - car.z < 8 * SEG && t.z - car.z > 0){
        t.x += (car.x - t.x) * Math.min(1, dt * 8);
        t.h += (Math.max(car.h, 150) - t.h) * Math.min(1, dt * 8);
      }
    }
  }

  // Rivals.
  stepRivals(race, ev);
  race.place = 1 + race.rivals.filter(v => v.ahead).length;
  if(race.place === 1 && !race.first){ race.first = true; score(race, 'first', POINTS.first); ev.push({ type: 'first' }); }
  return ev;
}

function score(race, what, n){
  race.score += n;
  if(what in race.counts) race.counts[what]++;
}

function overlaps(car, t){
  const s = SIZES[t.kind] || { hw: 0.2 };
  return Math.abs(car.x - t.x) < CAR_HW + s.hw;
}

// The car has just reached thing t.
function reach(race, t, ev){
  const car = race.car, tr = race.track;
  const s = SIZES[t.kind] || { hw: 0.2, top: 0 };
  const hit = overlaps(car, t);
  const pos = { x: t.x, z: t.z, h: t.h || 0, kind: t.kind };
  if(t.type === 'coin' || t.type === 'gem'){
    if(hit && Math.abs(car.h - t.h) < 420){
      t.got = true;
      score(race, t.type, POINTS[t.type]);
      ev.push({ type: t.type, ...pos });
    }
    return;
  }
  if(!hit){ if(HAZARDS.has(t.type)) ev.push({ type: 'near', ...pos }); return; }
  switch(t.type){
    case 'box': {
      t.got = true;
      const what = race.t % 2 < 1 ? 'mega' : 'rocket';
      if(what === 'mega') car.megaT = MEGA_S; else car.rocketT = ROCKET_S;
      race.counts.box++;
      ev.push({ type: 'power', what, ...pos });
      return;
    }
    case 'ramp':
      if(car.h < 60){ car.air = 'ramp'; car.vh = RAMP_V; car.flip = 0.001; ev.push({ type: 'ramp', ...pos }); }
      return;
    case 'pad':
      if(car.h < 60){ car.air = 'pad'; car.vh = PAD_V; ev.push({ type: 'pad', ...pos }); }
      return;
    case 'puddle':
      if(car.h < 60 && car.megaT <= 0 && car.rocketT <= 0){ car.slowT = 1.1; ev.push({ type: 'splat', ...pos }); }
      return;
    case 'ring':
      if(Math.abs(car.h - t.h) < 600){
        t.got = true;
        score(race, 'ring', POINTS.ring);
        car.speed = Math.max(car.speed, tr.topV * 1.25);
        ev.push({ type: 'ring', ...pos });
      }
      return;
  }
  // A hazard.
  if(t.type === 'faller' && t.fall > 0) return;
  if(car.h > s.top){
    score(race, 'hop', POINTS.hop);
    ev.push({ type: 'hop', ...pos });
  } else if(car.megaT > 0 || car.rocketT > 0){
    t.got = true;
    score(race, 'smash', POINTS.smash);
    ev.push({ type: 'smash', ...pos });
  } else {
    spin(race, ev, pos);
  }
}

function spin(race, ev, pos){
  const car = race.car;
  if(car.spinT > 0) return;
  car.spinT = SPIN_S;
  car.slowT = 0;
  race.counts.spin++;
  race.score = Math.max(0, race.score + POINTS.bump);
  ev.push({ type: 'spin', ...pos });
}

function stepRivals(race, ev){
  const car = race.car, dt = STEP, tr = race.track;
  for(const v of race.rivals){
    const was = v.z > car.zPrev;    // before this step (both had moved: compare like with like)
    if(v.spinT > 0){ v.spinT -= dt; v.z += v.speed * 0.3 * dt; }
    else v.z += v.speed * dt;
    // Change lane now and then, and to get round what's in the way.
    v.laneT -= dt;
    const blocked = race.active.some(t => HAZARDS.has(t.type) && !t.got && Math.abs(t.x - LANES[v.lane]) < 0.3 && t.z > v.z && t.z - v.z < 6 * SEG);
    if(blocked || v.laneT <= 0){
      const options = [v.lane - 1, v.lane + 1].filter(l => l >= 0 && l <= 2 &&
        !race.active.some(t => HAZARDS.has(t.type) && !t.got && Math.abs(t.x - LANES[l]) < 0.3 && t.z > v.z && t.z - v.z < 8 * SEG));
      if(options.length) v.lane = options[Math.floor((race.t * 7 + v.id) % options.length)];
      v.laneT = 2.5 + ((v.id * 1.7 + race.t) % 3);
    }
    v.x += (LANES[v.lane] - v.x) * Math.min(1, dt * 3);
    const now = v.z > car.z;
    if(was && !now){
      // The car has come level with this rival from behind.
      const side = Math.abs(car.x - v.x) < CAR_HW * 2;
      if(side && car.h <= SIZES.car.top && car.megaT <= 0 && car.rocketT <= 0 && v.spinT <= 0){
        // Into the back of it: a spin, like anything else, and it stays ahead.
        car.z = v.z - 60;
        spin(race, ev, { x: v.x, z: v.z, h: 0, kind: 'car' });
        continue;
      }
      if(side && car.h > SIZES.car.top){ score(race, 'leapfrog', POINTS.leapfrog); ev.push({ type: 'leapfrog', x: v.x, z: v.z, h: 0 }); }
      else if(side){ v.spinT = 1.4; score(race, 'smash', POINTS.smashCar); ev.push({ type: 'smashCar', x: v.x, z: v.z, h: 0 }); }
      v.ahead = false;
      if(!v.passed){ v.passed = true; score(race, 'overtake', POINTS.overtake); ev.push({ type: 'overtake', x: v.x, z: v.z, place: 1 + race.rivals.filter(r => r.z > car.z).length }); }
    } else if(!was && now){
      v.ahead = true;
      ev.push({ type: 'passedBy', x: v.x, z: v.z });
    }
  }
}

/* =========================================================
   AUTOPILOT (the tests, the speed tests)
   Looks ahead in each lane; keeps to a clear lane, picks up coins,
   hops what it can't get round.
========================================================= */
export function autopilot(race){
  const car = race.car;
  // Hazards matter close up; coins are worth heading for from further
  // off (a lane change takes a few segments).
  const look = 14 * SEG, lookCoins = 24 * SEG;
  const danger = [Infinity, Infinity, Infinity], coins = [0, 0, 0];
  for(const t of race.active){
    const d = t.z - car.z;
    if(t.done || d < 0 || d > lookCoins) continue;
    // Where a crosser will be when the car gets there (as well as now).
    const later = t.type === 'cross' ? t.x + t.vx * d / Math.max(car.speed, 1) : t.x;
    for(let l = 0; l < 3; l++){
      if(Math.abs(t.x - LANES[l]) > 0.35 && Math.abs(later - LANES[l]) > 0.35) continue;
      if(d <= look){
        if(HAZARDS.has(t.type) && !(t.type === 'faller' && t.fall > 0.6)) danger[l] = Math.min(danger[l], d);
        if(t.type === 'puddle') danger[l] = Math.min(danger[l], d + 4 * SEG);
      }
      if(t.type === 'coin' || t.type === 'gem' || t.type === 'box' || t.type === 'ramp') coins[l] += (t.type === 'coin' ? 1 : 3) * (d < look ? 1 : 0.7);
    }
  }
  for(const v of race.rivals){
    const d = v.z - car.z;
    if(d > 0 && d < 8 * SEG) danger[v.lane] = Math.min(danger[v.lane], d);
  }
  const value = (l) => Math.min(danger[l], look) / SEG * 2 + coins[l] - Math.abs(l - car.lane) * 1.5;
  let best = car.lane;
  for(const l of [car.lane - 1, car.lane + 1]) if(l >= 0 && l <= 2 && value(l) > value(best) + 1) best = l;
  // Hop when something the car would hit is about 0.4 s off (so it's
  // near the top of the hop when it gets there), unless it's changing
  // lane to get round it and there's still time.
  let soon = Infinity;
  for(const t of race.active){
    if(t.done || t.got || !HAZARDS.has(t.type) || (t.type === 'faller' && t.fall > 0.6)) continue;
    const rel = car.speed - (t.vz || 0), d = t.z - car.z;
    if(d <= 0 || rel <= 0 || d / rel > 0.6) continue;
    const tt = d / rel;
    const x = t.type === 'cross' ? t.x + t.vx * tt : t.x;
    if(Math.abs(x - car.x) < CAR_HW + (SIZES[t.kind] || { hw: 0.2 }).hw + 0.05) soon = Math.min(soon, tt);
  }
  for(const v of race.rivals){
    const rel = car.speed - (v.spinT > 0 ? v.speed * 0.3 : v.speed), d = v.z - car.z;
    if(d > 0 && rel > 0 && d / rel < 0.6 && Math.abs(v.x - car.x) < CAR_HW * 2 + 0.05) soon = Math.min(soon, d / rel);
  }
  const hop = !car.air && car.spinT <= 0 && soon < 0.4 && (best === car.lane || soon < 0.25);
  return { lane: Math.sign(best - car.lane), hop };
}
