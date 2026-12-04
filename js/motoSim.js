/* =========================================================
   JELLY MOTO — THE BIKE AND THE LEVELS (added 2026-12-04)
   The physics and the level shapes, with no page and no canvas, so a
   ride can be run headless: the tests ride every level on the
   autopilot to prove it can be finished. js/stages/moto.js draws it
   and runs the turns.

   THE BIKE is four points joined by sticks (Verlet): the rear and
   front wheel hubs, the seat and the rider's head. The two wheels
   are circles that roll on the ground; the seat hangs on springs
   between them (the suspension). Gas drives the rear wheel when it
   touches the ground; brake slows both. Leaning pushes one wheel up
   and the other down: on the ground that's a wheelie (or a stoppie),
   in the air it turns the bike over, and a full turn landed on the
   wheels is a flip. The head touching anything is a crash: the rider
   is back on the bike at the last checkpoint a moment later.

   THE WORLD is side-on, in units, y down (as on a canvas). A level is
   written as a list of moves along the ground (a flat, a kicker, a gap
   ...) from left to right; build() turns it into line segments. The
   ground between gaps is one polyline, filled to the bottom when
   drawn; planks float. Each segment has a kind: ground, plank,
   spring (throws the bike up) or boost (speeds it along).
========================================================= */
export const STEP = 1 / 120;
export const GRAVITY = 42;
export const WHEEL_R = 2.4;
const HEAD_R = 1.4;
const BODY_R = 1.6;
export const MAX_SPEED = 44;
const ACCEL = 46;
export const BOOST_SPEED = 62;
export const SPRING_SPEED = 36;
const SPRING_PUSH = 30;
const LEAN_GROUND = 520;      // how hard leaning tips the bike on the ground (a wheelie)
const SPIN_RATE = 7;          // radians a second, leaning in the air (a turn in 0.9 s)
const SPIN_GRIP = 10;         // how quickly the spin gets up to that
const SPIN_DECAY = 3;         // and how quickly it dies away when let go
const AIR_DRAG = 0.99964;     // per step, in the air
export const BIG_AIR_S = 0.9;
export const CRASH_S = 1.3;   // the crash shows this long, then the rider is back
const CELL = 8;
const STAR_REACH = 3.6;
const PIT_DEPTH = 9;

/* =========================================================
   LEVELS
   Written as FEATURES, each tuned (on the autopilot) to be ridden at
   full gas, joined by flat ground. Heights are UP here.
     jump S|M|L|XL [star]   a kicker, a pit and a landing slope (L and
                            XL start with a boost strip); with `star`,
                            a star hangs over the middle of the pit
     drop h                 a step down of h into a pit-free landing
     ledge h                a wall h high with a spring pad at its foot
                            that throws the bike up onto the top
     whoops n               n small bumps
     stairs n dh            n steps, each dh up (or down)
     pillars n              n gaps between short pillars, hopped at speed
     table L                a tabletop: up, L flat on top, down
     climb dh L             a smooth slope of dh over L
   and the plain moves the features are made of:
     flat L, slope L dh, hill L dh, kick L dh, bump L ht, gap L dh,
     spring L, boost L, plank dx dh L (floats; cursor stays),
     star dx dh, check (a checkpoint), finish
   Every level starts with a run-up and ends with a run-off.
========================================================= */
const JUMPS = {
  S: { kick: [12, 4], gap: [20, -3], land: [14, -2], star: 7 },
  M: { boost: 8, kick: [16, 6], gap: [30, -5], land: [16, -3], star: 9 },
  L: { boost: 12, kick: [18, 8], gap: [40, -8], land: [18, -4], star: 12 },
  XL: { boost: 14, kick: [20, 10], gap: [52, -10], land: [20, -5], star: 14 }
};

export const LEVELS = [
  {
    id: 'beach', name: 'Sandy Beach', diff: 'easy', theme: 'beach',
    ops: [
      ['flat', 40], ['star', 14, 3], ['whoops', 2], ['flat', 10], ['jump', 'S', 1], ['flat', 12], ['check'], ['flat', 8],
      ['table', 20], ['flat', 10], ['jump', 'M', 1], ['flat', 14], ['climb', 8, 26], ['flat', 10], ['drop', 8], ['flat', 14],
      ['check'], ['flat', 8], ['pillars', 3], ['flat', 10], ['jump', 'M', 1], ['flat', 12], ['ledge', 10], ['flat', 14],
      ['star', 6, 4], ['jump', 'S'], ['flat', 16], ['finish'], ['flat', 60]
    ]
  },
  {
    id: 'reef', name: 'Coral Reef', diff: 'easy', theme: 'reef',
    ops: [
      ['flat', 40], ['jump', 'S', 1], ['flat', 12], ['whoops', 3], ['flat', 10], ['check'], ['flat', 8], ['ledge', 12],
      ['flat', 16], ['star', 8, 4], ['jump', 'M', 1], ['flat', 12], ['climb', -8, 24], ['flat', 10], ['check'], ['flat', 8],
      ['table', 24], ['flat', 12], ['jump', 'L', 1], ['flat', 14], ['check'], ['flat', 8], ['pillars', 4], ['flat', 10],
      ['jump', 'M'], ['flat', 16], ['finish'], ['flat', 60]
    ]
  },
  {
    id: 'school', name: 'Classroom Chaos', diff: 'medium', theme: 'school',
    ops: [
      ['flat', 40], ['stairs', 3, 1.6], ['flat', 10], ['star', 4, 4], ['pillars', 3], ['flat', 10], ['drop', 10], ['flat', 12],
      ['check'], ['flat', 8], ['jump', 'M', 1], ['flat', 10], ['table', 30], ['flat', 10], ['ledge', 12], ['flat', 14],
      ['star', 6, 4], ['jump', 'L', 1], ['flat', 14], ['check'], ['flat', 8], ['stairs', 3, -1.6], ['flat', 8], ['whoops', 3],
      ['flat', 10], ['jump', 'M', 1], ['flat', 10], ['jump', 'S'], ['flat', 12], ['check'], ['flat', 8], ['climb', 10, 26],
      ['flat', 8], ['jump', 'L', 1], ['flat', 16], ['finish'], ['flat', 60]
    ]
  },
  {
    id: 'candy', name: 'Candy Canyon', diff: 'medium', theme: 'candy',
    ops: [
      ['flat', 40], ['whoops', 2], ['flat', 10], ['jump', 'M', 1], ['flat', 12], ['ledge', 12], ['flat', 10], ['star', 6, 4],
      ['climb', -12, 30], ['flat', 8], ['check'], ['flat', 8], ['jump', 'L', 1], ['flat', 12], ['table', 24], ['flat', 10],
      ['pillars', 3], ['flat', 10], ['check'], ['flat', 6], ['jump', 'M', 1], ['flat', 6], ['jump', 'M'], ['flat', 12],
      ['drop', 10], ['flat', 12], ['check'], ['flat', 6], ['ledge', 10], ['flat', 12], ['jump', 'XL', 1], ['flat', 16],
      ['finish'], ['flat', 60]
    ]
  },
  {
    id: 'snow', name: 'Snowy Peaks', diff: 'medium', theme: 'snow',
    ops: [
      ['flat', 40], ['climb', 12, 30], ['flat', 10], ['climb', -20, 40], ['flat', 6], ['jump', 'L', 1], ['flat', 12], ['check'],
      ['flat', 8], ['stairs', 3, 1.6], ['flat', 8], ['jump', 'S', 1], ['flat', 10], ['climb', -14, 30], ['flat', 6],
      ['jump', 'XL', 1], ['flat', 14], ['check'], ['flat', 8], ['whoops', 3], ['flat', 10], ['ledge', 12], ['flat', 14],
      ['star', 6, 4], ['jump', 'M', 1], ['flat', 12], ['check'], ['flat', 8], ['drop', 12], ['flat', 10], ['jump', 'L', 1],
      ['flat', 16], ['finish'], ['flat', 60]
    ]
  },
  {
    id: 'ship', name: 'Pirate Shipwreck', diff: 'hard', theme: 'ship',
    ops: [
      ['flat', 40], ['jump', 'S'], ['flat', 10], ['jump', 'S', 1], ['flat', 10], ['drop', 12], ['flat', 10], ['check'], ['flat', 8],
      ['pillars', 4], ['flat', 10], ['ledge', 12], ['flat', 10], ['ledge', 10], ['flat', 14], ['star', 6, 4], ['check'],
      ['flat', 6], ['jump', 'XL', 1], ['flat', 10], ['stairs', 3, -1.6], ['flat', 8], ['check'], ['flat', 8], ['table', 30],
      ['flat', 8], ['jump', 'L', 1], ['flat', 12], ['jump', 'M', 1], ['flat', 16], ['finish'], ['flat', 60]
    ]
  },
  {
    id: 'volcano', name: 'Volcano Run', diff: 'hard', theme: 'volcano',
    ops: [
      ['flat', 40], ['climb', 10, 26], ['flat', 8], ['jump', 'M', 1], ['flat', 12], ['jump', 'L', 1], ['flat', 14], ['check'],
      ['flat', 8], ['stairs', 4, 1.6], ['flat', 8], ['jump', 'S'], ['flat', 10], ['climb', -14, 28], ['flat', 6], ['ledge', 12],
      ['flat', 10], ['check'], ['flat', 8], ['whoops', 3], ['flat', 8], ['jump', 'XL', 1], ['flat', 12], ['pillars', 4],
      ['flat', 10], ['check'], ['flat', 6], ['jump', 'M', 1], ['flat', 6], ['jump', 'M', 1], ['flat', 16], ['finish'], ['flat', 60]
    ]
  },
  {
    id: 'clouds', name: 'Cloud Castle', diff: 'hard', theme: 'clouds',
    ops: [
      ['flat', 40], ['jump', 'M', 1], ['flat', 10], ['ledge', 12], ['flat', 10], ['star', 6, 4], ['jump', 'L', 1], ['flat', 12],
      ['check'], ['flat', 8], ['pillars', 5], ['flat', 10], ['jump', 'M'], ['flat', 8], ['jump', 'M', 1], ['flat', 12], ['check'],
      ['flat', 6], ['ledge', 12], ['flat', 8], ['ledge', 12], ['flat', 14], ['star', 6, 4], ['climb', -24, 40], ['flat', 6],
      ['jump', 'XL', 1], ['flat', 14], ['check'], ['flat', 8], ['table', 30], ['flat', 8], ['jump', 'L', 1], ['flat', 16],
      ['finish'], ['flat', 60]
    ]
  }
];

// Expands the features into plain moves.
function expand(ops){
  const out = [];
  for(const op0 of ops){
    const [op, a, b] = op0;
    switch(op){
      case 'jump': {
        const j = JUMPS[a];
        if(j.boost) out.push(['boost', j.boost]);
        out.push(['kick', ...j.kick]);
        if(b) out.push(['star', j.gap[0] / 2, j.star]);
        out.push(['gap', ...j.gap], ['hill', ...j.land]);
        break;
      }
      case 'drop': out.push(['gap', 6, -a], ['hill', 12, -2]); break;
      case 'ledge': out.push(['flat', 16], ['spring', 20], ['gap', 0, a], ['flat', 50]); break;
      case 'whoops': for(let i = 0; i < a; i++) out.push(['bump', 14, 2.5]); break;
      case 'stairs': out.push(['steps', a, 10, b]); break;
      case 'pillars': for(let i = 0; i < a; i++) out.push(['gap', 7, 0], ['flat', 9]); break;
      case 'table': out.push(['kick', 14, 5], ['flat', a], ['hill', 14, -5]); break;
      case 'climb': out.push(['hill', b, a]); break;
      default: out.push(op0);
    }
  }
  return out;
}

// Turns a level's moves into segments, stars and checkpoints.
export function build(def){
  const polys = [];           // { pts: [[x,y],...], kinds: [...], ground: bool }
  const stars = [], checks = [], extras = [];
  let x = 0, h = 0, cur = null, finishX = 0;
  const begin = () => { cur = { pts: [[x, -h]], kinds: [], ground: true }; polys.push(cur); };
  const add = (nx, nh, kind = 'ground') => { x = nx; h = nh; cur.pts.push([x, -h]); cur.kinds.push(kind); };
  const curve = (len, dh, fn) => {
    const n = Math.max(3, Math.ceil(len / 2.5)), x0 = x, h0 = h;
    for(let i = 1; i <= n; i++){ const t = i / n; add(x0 + len * t, h0 + dh * fn(t)); }
  };
  begin();
  checks.push({ x: 12, y: 0 });
  const marks = [];
  for(const [op, a, b, c] of expand(def.ops)){
    marks.push([op, Math.round(x), Math.round(h)]);
    switch(op){
      case 'flat': add(x + a, h); break;
      case 'slope': add(x + a, h + b); break;
      case 'hill': curve(a, b, (t) => (1 - Math.cos(Math.PI * t)) / 2); break;
      case 'kick': curve(a, b, (t) => t * t); break;
      case 'bump': curve(a, b, (t) => (1 - Math.cos(2 * Math.PI * t)) / 2); break;
      case 'steps': for(let i = 0; i < a; i++){ const r = Math.abs(c) * 1.8; add(x + r, h + c); add(x + b - r, h); } break;
      case 'gap': x += a; h += b; begin(); break;
      case 'spring': add(x + a, h, 'spring'); break;
      case 'boost': add(x + a, h, 'boost'); break;
      case 'plank': polys.push({ pts: [[x + a, -(h + b)], [x + a + c, -(h + b)]], kinds: ['plank'], ground: false }); break;
      case 'star': stars.push({ x: x + a, y: -(h + b) }); break;
      case 'check': checks.push({ x, y: -h }); break;
      case 'finish': finishX = x; break;
    }
  }
  let lowest = -Infinity;
  for(const p of polys) for(const [, y] of p.pts) lowest = Math.max(lowest, y);
  const deathY = lowest + 26, bottom = deathY + 60;
  // The pits between stretches of ground: water, lava (whatever the
  // level has) PIT_DEPTH below the lower edge. Falling in is a crash.
  const pits = [];
  const grounds = polys.filter(p => p.ground);
  for(let i = 0; i + 1 < grounds.length; i++){
    const a = grounds[i].pts[grounds[i].pts.length - 1], b = grounds[i + 1].pts[0];
    if(b[0] - a[0] > 0.5) pits.push({ x0: a[0], x1: b[0], y: Math.max(a[1], b[1]) + PIT_DEPTH });
  }
  // Segments: every polyline's own, plus the cliff walls of the pits and
  // the walls at either end of the level.
  const segs = [];
  const seg = (ax, ay, bx, by, kind) => segs.push({ ax, ay, bx, by, kind, stamp: 0 });
  for(const p of polys){
    for(let i = 0; i < p.pts.length - 1; i++){
      const [ax, ay] = p.pts[i], [bx, by] = p.pts[i + 1];
      if(ax === bx && ay === by) continue;
      seg(ax, ay, bx, by, p.kinds[i]);
    }
    if(p.ground){
      const [fx, fy] = p.pts[0], [lx, ly] = p.pts[p.pts.length - 1];
      seg(fx, bottom, fx, fy, 'wall');
      seg(lx, ly, lx, bottom, 'wall');
    }
  }
  const endX = x;
  seg(-4, -400, -4, bottom, 'wall');
  seg(endX, bottom, endX, -400, 'wall');
  // A grid of columns, so a wheel only checks the segments near it.
  const grid = new Map();
  segs.forEach((s) => {
    const c0 = Math.floor(Math.min(s.ax, s.bx) / CELL) - 1, c1 = Math.floor(Math.max(s.ax, s.bx) / CELL) + 1;
    for(let c = c0; c <= c1; c++){
      if(!grid.has(c)) grid.set(c, []);
      grid.get(c).push(s);
    }
  });
  return { def, polys, segs, grid, stars, checks, finishX, endX, deathY, bottom, pits, extras, marks };
}

// The ground's surface at x: the highest walkable segment under `fromY`
// (or anywhere, if not given). Used for the autopilot and for placing
// things on the ground.
export function groundAt(lv, x, fromY = -Infinity){
  let best = null;
  for(const s of lv.grid.get(Math.floor(x / CELL)) || []){
    if(s.kind === 'wall' || s.ax === s.bx) continue;
    const lo = Math.min(s.ax, s.bx), hi = Math.max(s.ax, s.bx);
    if(x < lo || x > hi) continue;
    const t = (x - s.ax) / (s.bx - s.ax), y = s.ay + (s.by - s.ay) * t;
    if(y < fromY) continue;
    if(!best || y < best.y) best = { y, slope: Math.atan2(s.by - s.ay, s.bx - s.ax), kind: s.kind };
  }
  return best;
}

/* =========================================================
   THE BIKE
========================================================= */
// Rear hub, front hub, seat, head: x forward, y down, from the middle of
// the wheels; and each point's inverse mass (the seat is heaviest).
const LAYOUT = [[-4.2, 0, 1], [4.2, 0, 1], [-0.2, -3.8, 0.45], [-1.1, -8.6, 1.3]];
const LINKS = [[0, 1, 1], [0, 2, 0.45], [1, 2, 0.45], [2, 3, 0.7], [0, 3, 0.55], [1, 3, 0.55]];
// The engine drives the rear hub alone, so it pushes that point hard
// enough to move the whole bike: by the bike's mass over the hub's.
const DRIVE = LAYOUT.reduce((m, p) => m + 1 / p[2], 0) / (1 / LAYOUT[0][2]);

export function createBike(x, groundY){
  const y0 = groundY - WHEEL_R - 0.2;
  const pts = LAYOUT.map(([lx, ly, im]) => ({ x: x + lx, y: y0 + ly, px: x + lx, py: y0 + ly, im }));
  const links = LINKS.map(([i, j, k]) => ({ i, j, k, rest: Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y) }));
  return {
    pts, links, spin: [0, 0], turn: [0, 0], contact: [false, false], contactKind: [null, null],
    air: 0, airRot: 0, lastAng: 0, crashed: false, headHit: false, offGround: 0, boostT: 0, springT: 0
  };
}

let stampCounter = 0;
// Pushes a circle out of every segment it overlaps; returns the deepest
// contact (normal and segment) or null.
function collideCircle(lv, p, r){
  const stamp = ++stampCounter;
  let best = null, bestPen = 0;
  const c0 = Math.floor((p.x - r) / CELL), c1 = Math.floor((p.x + r) / CELL);
  for(let c = c0; c <= c1; c++){
    const list = lv.grid.get(c);
    if(!list) continue;
    for(const s of list){
      if(s.stamp === stamp) continue;
      s.stamp = stamp;
      const ex = s.bx - s.ax, ey = s.by - s.ay;
      const len2 = ex * ex + ey * ey;
      let t = ((p.x - s.ax) * ex + (p.y - s.ay) * ey) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = s.ax + ex * t, qy = s.ay + ey * t;
      let dx = p.x - qx, dy = p.y - qy;
      const d2 = dx * dx + dy * dy;
      if(d2 >= r * r) continue;
      let d = Math.sqrt(d2);
      if(d < 1e-6){ const l = Math.sqrt(len2); dx = ey / l; dy = -ex / l; d = 1; }
      else { dx /= d; dy /= d; }
      const pen = r - (d === 1 && d2 < 1e-12 ? 0 : d);
      p.x += dx * pen; p.y += dy * pen;
      if(pen > bestPen){ bestPen = pen; best = { nx: dx, ny: dy, kind: s.kind }; }
    }
  }
  return best;
}

function solveLinks(b){
  for(const l of b.links){
    const a = b.pts[l.i], c = b.pts[l.j];
    const dx = c.x - a.x, dy = c.y - a.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    const diff = (d - l.rest) / d * l.k;
    const tot = a.im + c.im;
    a.x += dx * diff * a.im / tot; a.y += dy * diff * a.im / tot;
    c.x -= dx * diff * c.im / tot; c.y -= dy * diff * c.im / tot;
  }
}

// One step of the bike. `inp` = { gas, brake, back, fwd } (leans).
export function stepBike(b, lv, inp){
  const dt = STEP, dt2 = dt * dt;
  const [R, F, B, H] = b.pts;
  // In the air once both wheels have been off the ground a moment (they
  // skip on bumps at speed).
  const airborne = b.offGround > 0.08;
  // Leaning. On the ground it pushes the wheels opposite ways across the
  // bike (a wheelie, or a stoppie). In the air it turns the bike at a
  // steady rate while held, and the spin dies away when let go, so a
  // flip is a matter of holding the key long enough.
  const lean = b.crashed ? 0 : (inp.back ? 1 : 0) - (inp.fwd ? 1 : 0);
  if(airborne && !b.crashed){
    let cx = 0, cy = 0, m = 0;
    for(const p of b.pts){ const w = 1 / p.im; cx += p.x * w; cy += p.y * w; m += w; }
    cx /= m; cy /= m;
    const rx = F.x - R.x, ry = F.y - R.y;
    const w0 = (rx * ((F.y - F.py) - (R.y - R.py)) - ry * ((F.x - F.px) - (R.x - R.px))) / (rx * rx + ry * ry) / dt;
    const w1 = lean ? w0 + (-lean * SPIN_RATE - w0) * Math.min(1, SPIN_GRIP * dt) : w0 * (1 - SPIN_DECAY * dt);
    const dw = (w1 - w0) * dt;
    for(const p of b.pts){ p.px -= dw * -(p.y - cy); p.py -= dw * (p.x - cx); }
  } else if(lean){
    let ax = F.x - R.x, ay = F.y - R.y;
    const al = Math.hypot(ax, ay) || 1;
    ax /= al; ay /= al;
    const ux = ay, uy = -ax;      // the bike's "up"
    const L = LEAN_GROUND * dt2 * lean;
    F.x += ux * L; F.y += uy * L;
    R.x -= ux * L; R.y -= uy * L;
    H.x -= ax * L * 0.35; H.y -= ay * L * 0.35;
  }
  // Move every point on by its own velocity, and gravity.
  for(const p of b.pts){
    let vx = p.x - p.px, vy = p.y - p.py;
    if(airborne){ vx *= AIR_DRAG; vy *= AIR_DRAG; }
    p.px = p.x; p.py = p.y;
    p.x += vx; p.y += vy + GRAVITY * dt2;
  }
  for(let i = 0; i < 4; i++) solveLinks(b);

  // The wheels on the ground.
  let sprung = null, boosted = false, walled = false;
  for(let w = 0; w < 2; w++){
    const p = b.pts[w];
    const c = collideCircle(lv, p, WHEEL_R);
    b.contact[w] = !!c;
    b.contactKind[w] = c ? c.kind : null;
    if(!c){ b.turn[w] += b.spin[w] * dt; continue; }
    const tx = -c.ny, ty = c.nx;
    let vx = p.x - p.px, vy = p.y - p.py;
    let vn = vx * c.nx + vy * c.ny, vt = vx * tx + vy * ty;
    if(vn < 0) vn = -vn * 0.06;
    if(c.kind === 'spring') sprung = c;
    if(c.kind === 'boost') boosted = true;
    if(Math.abs(c.nx) > 0.7) walled = true;
    if(!b.crashed && w === 0 && inp.gas){
      const top = (c.kind === 'boost' ? BOOST_SPEED : MAX_SPEED) * dt;
      if(vt < top) vt = Math.min(top, vt + ACCEL * DRIVE * dt2 * (vt < 0 ? 2 : 1));
    }
    if(inp.brake && !b.crashed) vt *= 0.95;
    else vt *= b.crashed ? 0.97 : 0.9994;
    p.px = p.x - (c.nx * vn + tx * vt);
    p.py = p.y - (c.ny * vn + ty * vt);
    b.spin[w] = vt / dt / WHEEL_R;
    b.turn[w] += b.spin[w] * dt;
  }
  // A spring throws the whole bike off it, not just the wheel on it.
  if(sprung){
    b.springT = 0.7;
    for(const p of b.pts){
      const vn = (p.x - p.px) * sprung.nx + (p.y - p.py) * sprung.ny;
      if(vn < SPRING_SPEED * dt){ const add = SPRING_SPEED * dt - vn; p.px -= sprung.nx * add; p.py -= sprung.ny * add; }
      // ...and always at the same forward speed, so every throw follows
      // the same arc (and a slow bike can't bounce on it for ever).
      p.px = p.x - SPRING_PUSH * dt;
    }
  } else if(b.springT > 0){
    // For a moment after, it keeps drifting forward; a bike that hits
    // the wall stops dead and slides straight up it (so it doesn't tip
    // over backwards), then drifts on over the top.
    b.springT -= dt;
    for(const p of b.pts){
      if(walled){ if(p.x > p.px) p.px = p.x; }
      else if(p.x - p.px < SPRING_PUSH * dt) p.px = p.x - SPRING_PUSH * dt;
    }
  }
  // A boost strip (always flat) speeds the whole bike up, so it works
  // even when only one wheel skims it.
  if(boosted && !b.crashed){
    b.boostT = 0.4;
    for(const p of b.pts) if(p.x - p.px < BOOST_SPEED * dt * 0.9) p.px = p.x - BOOST_SPEED * dt * 0.9;
  } else if(b.boostT > 0) b.boostT -= dt;
  // The seat scrapes (no crash); the head is a crash.
  const cb = collideCircle(lv, B, BODY_R);
  b.bodyHit = !!cb;
  if(cb){
    const vx = B.x - B.px, vy = B.y - B.py;
    B.px = B.x - vx * 0.8; B.py = B.y - vy * 0.8;
  }
  b.headHit = !!collideCircle(lv, H, HEAD_R);
  for(let i = 0; i < 2; i++) solveLinks(b);

  // Air time and how far the bike has turned over in the air.
  const ang = Math.atan2(F.y - R.y, F.x - R.x);
  if(b.contact[0] || b.contact[1]) b.offGround = 0;
  else b.offGround += dt;
  if(b.contact[0] || b.contact[1]){
    b.landed = b.air > 0.2 ? { air: b.air, rot: b.airRot } : null;
    b.air = 0; b.airRot = 0;
  } else {
    b.landed = null;
    b.air += dt;
    let d = ang - b.lastAng;
    if(d > Math.PI) d -= Math.PI * 2;
    if(d < -Math.PI) d += Math.PI * 2;
    b.airRot += d;
  }
  b.lastAng = ang;
}

export function bikeAngle(b){ return Math.atan2(b.pts[1].y - b.pts[0].y, b.pts[1].x - b.pts[0].x); }
export function bikeSpeed(b){ return (b.pts[2].x - b.pts[2].px) / STEP; }

/* =========================================================
   A RIDE: a bike on a level, with stars, checkpoints, crashes,
   flips and the finish. step() returns this step's events.
========================================================= */
export function createRide(lv){
  const cp = lv.checks[0];
  return {
    lv, bike: createBike(cp.x, cp.y), t: 0, stars: new Set(), check: 0, finished: false,
    crashT: -1, crashes: 0, flips: 0, airs: 0, rider: null, pending: null, events: [], upsideT: 0
  };
}

// Back on the bike at the last checkpoint (also for a bike that's stuck).
export function respawn(ride){
  const cp = ride.lv.checks[ride.check];
  ride.upsideT = 0;
  ride.bike = createBike(cp.x, cp.y);
  ride.crashT = -1;
  ride.rider = null;
  ride.pending = null;
}

function crash(ride, why){
  const b = ride.bike;
  if(b.crashed || ride.finished) return;
  b.crashed = true;
  ride.crashT = 0;
  ride.crashes++;
  ride.pending = null;
  const H = b.pts[3];
  ride.rider = { x: H.x, y: H.y, vx: (H.x - H.px) / STEP * 0.6, vy: (H.y - H.py) / STEP * 0.6 - 18, rot: 0, vr: (Math.random() < 0.5 ? -1 : 1) * 9 };
  ride.events.push({ type: 'crash', why, x: H.x, y: H.y });
}

export function stepRide(ride, inp){
  ride.events = [];
  const b = ride.bike, lv = ride.lv;
  ride.t += STEP;
  stepBike(b, lv, ride.finished ? { brake: true } : b.crashed ? {} : inp);
  if(b.crashed){
    ride.crashT += STEP;
    const r = ride.rider;
    r.vy += GRAVITY * STEP; r.x += r.vx * STEP; r.y += r.vy * STEP; r.rot += r.vr * STEP;
    if(ride.crashT >= CRASH_S){ respawn(ride); ride.events.push({ type: 'respawn' }); }
    return ride.events;
  }
  if(ride.finished) return ride.events;
  const [R, F, B, H] = b.pts;
  // Lying upside down on the ground (on the seat, say) is a crash too.
  if(Math.cos(bikeAngle(b)) < -0.2 && (b.bodyHit || b.offGround === 0)) ride.upsideT += STEP;
  else ride.upsideT = 0;
  if(b.headHit) crash(ride, 'head');
  else if(B.y > lv.deathY || lv.pits.some(p => B.x > p.x0 && B.x < p.x1 && B.y > p.y)) crash(ride, 'fall');
  else if(ride.upsideT > 0.6) crash(ride, 'upside');
  if(b.crashed) return ride.events;

  // A landing counts (a flip, big air) once the bike has stayed on its
  // wheels for a moment; a crash straight after cancels it.
  if(b.landed){
    const turns = Math.floor((Math.abs(b.landed.rot) + 0.9) / (Math.PI * 2));
    if(turns > 0 || b.landed.air >= BIG_AIR_S) ride.pending = { ...b.landed, turns, at: ride.t };
  }
  if(ride.pending && ride.t - ride.pending.at > 0.25){
    const p = ride.pending;
    ride.pending = null;
    if(p.turns > 0){ ride.flips += p.turns; ride.events.push({ type: 'flip', turns: p.turns, back: p.rot < 0, x: B.x, y: B.y }); }
    if(p.air >= BIG_AIR_S){ ride.airs++; ride.events.push({ type: 'air', air: p.air, x: B.x, y: B.y }); }
  }
  lv.stars.forEach((s, i) => {
    if(ride.stars.has(i)) return;
    for(const p of [B, H, R, F]){
      if(Math.hypot(p.x - s.x, p.y - s.y) < STAR_REACH){ ride.stars.add(i); ride.events.push({ type: 'star', i, x: s.x, y: s.y }); break; }
    }
  });
  while(ride.check + 1 < lv.checks.length && B.x >= lv.checks[ride.check + 1].x){
    ride.check++;
    ride.events.push({ type: 'check', i: ride.check, x: lv.checks[ride.check].x, y: lv.checks[ride.check].y });
  }
  if(B.x >= lv.finishX){ ride.finished = true; ride.events.push({ type: 'finish', t: ride.t }); }
  return ride.events;
}

// A careful rider, for the tests (and to check a level can be done):
// full gas, and leaning to keep the bike parallel to the ground ahead.
export function autopilot(ride){
  const b = ride.bike;
  const [R, F, B] = b.pts;
  const ang = bikeAngle(b);
  const g = groundAt(ride.lv, B.x + 6, B.y - 4) || groundAt(ride.lv, B.x + 6);
  const target = g ? Math.max(-0.7, Math.min(0.7, g.slope)) : 0;
  let err = ang - target;
  if(err > Math.PI) err -= Math.PI * 2;
  if(err < -Math.PI) err += Math.PI * 2;
  // Turning speed, so it eases off before it gets there.
  const rate = (ang - b.lastAngAP) / STEP || 0;
  b.lastAngAP = ang;
  const k = err + rate * 0.12;
  return { gas: true, brake: false, back: k > 0.08, fwd: k < -0.08 };
}
