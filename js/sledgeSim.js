/* =========================================================
   JELLY SLEDGE — THE SLEDGE AND THE LEVELS (added 2026-12-04)
   The physics and the level shapes, with no page and no canvas, so a
   run can be done headless: the tests run every level's own solution
   to prove it can be done with the ink it gives. js/stages/sledge.js
   draws it and runs the turns.

   THE WORLD is W x H units, y down, the same on every screen (the
   canvas fits it in). A level has: where the sledge starts (on a
   little slope, so it sets off by itself), the star to reach (a
   different star each level), small stars on the way, the solid
   shapes (polygons), spikes, springs, places where no line can be
   drawn, and how much ink the class gets.

   THE SLEDGE is one circle. It slides along every line (the class's
   and the level's) almost without friction, and flies off the end of
   one; so the class has to draw ramps and make it jump. Lines are
   solid from both sides.

   A RUN ends when the sledge reaches the star (won), touches spikes,
   falls out of the world, or stops for a moment (stuck).
========================================================= */
export const W = 160, H = 90;
export const STEP = 1 / 240;
export const GRAVITY = 40;
// Smaller sledge and stars since 2026-12-04 ("too difficult: make the
// levels bigger and the characters smaller so they can draw longer
// lines"): the sledge was 1.8 and the stars 3.4 / 1.6. The catch
// distances stay generous: a near miss still gets the star.
export const SLED_R = 1.2;
export const STAR_R = 2.4;      // drawn size
export const MINI_R = 1.1;
const STAR_CATCH = 5.6, MINI_CATCH = 3.0;   // sledge centre to star centre
const FRICTION = 0.99985;       // per step, along a line
const BOUNCE = 0.1;
const SPRING_SPEED = 58;
const STUCK_SPEED = 1.5, STUCK_S = 1.2;
export const RUN_MAX_S = 14;
export const POINT_GAP = 1.4;   // a drawn line keeps a point every this far

/* =========================================================
   LEVELS
   start: the sledge's place; it sits on the start ledge, which slopes
   down to the right.
   star: { kind, x, y } — kind picks the drawing (and the name).
   solids: polygons (their edges are solid; drawn filled).
   spikes / springs: [x0, y0, x1, y1] lines.
   nodraw: { x, y, w, h } boxes where a line can't go.
   minis: little stars, [x, y].
   ink: the line length the class gets.
   cactus / tree: only for drawing (which spikes are a cactus; which
   solid is a pine tree).
   solution: lines that do it, within the ink (for the tests), each as
   three points for curveLine(). Found by a search over such curves.
   Made easier 2026-12-04 (classes found it too hard): more ink, and
   stars where a rough jump still gets there (a rock pool, a wide
   shelf, a lower tree, no-draw boxes that leave room). Measured as the
   share of one-curve lines from the start ledge that win within the
   ink: easy about 40%, medium 8-25%, hard 3-16% (most were under 1%).
========================================================= */
const ledge = (x0, y0, x1, y1, d = 3) => [[x0, y0], [x1, y1], [x1, y1 + d], [x0, y0 + d]];
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

export const LEVELS = [
  {
    id: 'gold', name: 'The Gold Star', diff: 'easy', theme: 'hills',
    start: [7, 16.7], star: { kind: 'gold', x: 134, y: 66 },
    solids: [ledge(3, 17.5, 21, 23), box(112, 71, 160, 90)],
    minis: [[60, 46], [96, 60]],
    ink: 110, solution: [[[21.3, 22.8], [50.3, 48.8], [63.3, 43.8]]]
  },
  {
    id: 'starfish', name: 'The Starfish', diff: 'easy', theme: 'beach',
    start: [7, 16.7], star: { kind: 'starfish', x: 124, y: 74 },
    // The starfish lies in a rock pool: land anywhere on the rock and
    // the sledge slides down into it.
    solids: [ledge(3, 17.5, 21, 23), box(0, 76, 60, 90), [[96, 66], [124, 78], [146, 68], [160, 52], [160, 90], [96, 90]]],
    spikes: [[60, 86, 96, 86]],
    nodraw: [{ x: 66, y: 34, w: 28, h: 56 }],
    minis: [[86, 40]],
    ink: 125, solution: [[[21.3, 22.8], [45.3, 40.8], [59.3, 34.8]]]
  },
  {
    id: 'cookie', name: 'The Star Cookie', diff: 'medium', theme: 'kitchen',
    start: [7, 12.7], star: { kind: 'cookie', x: 138, y: 44 },
    solids: [ledge(3, 13.5, 21, 19), box(114, 48, 160, 52), box(0, 82, 96, 90)],
    spikes: [[96, 86, 160, 86]],
    nodraw: [{ x: 96, y: 0, w: 18, h: 90 }],
    minis: [[106, 30], [70, 72]],
    ink: 160, solution: [[[21.3, 18.8], [70.3, 44.8], [83.3, 33.8]]]
  },
  {
    id: 'shooting', name: 'The Shooting Star', diff: 'medium', theme: 'night',
    start: [7, 10.7], star: { kind: 'shooting', x: 86, y: 46 },
    solids: [ledge(3, 11.5, 21, 17), box(0, 84, 46, 90), box(122, 70, 160, 90)],
    spikes: [[46, 86, 122, 86]],
    nodraw: [{ x: 50, y: 0, w: 70, h: 40 }],
    minis: [[38, 62], [70, 66]],
    ink: 160, solution: [[[21.3, 16.8], [35.3, 50.8], [55.3, 43.8]]]
  },
  {
    id: 'starfruit', name: 'The Star Fruit', diff: 'medium', theme: 'jungle',
    start: [7, 10.7], star: { kind: 'fruit', x: 118, y: 38 },
    solids: [ledge(3, 11.5, 21, 17), box(0, 80, 40, 90), box(136, 30, 144, 90), box(120, 80, 160, 90)],
    spikes: [[40, 86, 120, 86]],
    nodraw: [{ x: 44, y: 46, w: 76, h: 44 }],
    minis: [[44, 62], [90, 34]],
    ink: 115, solution: [[[21.3, 16.8], [60.3, 50.8], [79.3, 37.8]]]
  },
  {
    id: 'badge', name: "The Sheriff's Badge", diff: 'hard', theme: 'desert',
    start: [7, 10.7], star: { kind: 'badge', x: 150, y: 59 },
    solids: [ledge(3, 11.5, 21, 17), box(30, 0, 58, 28), box(0, 84, 64, 90), box(84, 56, 118, 90), box(118, 64, 160, 90)],
    spikes: [[70, 60, 70, 90], [76, 60, 76, 90], [70, 60, 76, 60]],
    nodraw: [{ x: 62, y: 44, w: 20, h: 46 }],
    cactus: [70, 60, 76, 90],
    minis: [[80, 38], [128, 46]],
    ink: 125, solution: [[[21.3, 16.8], [30.3, 58.8], [103.3, 31.8]]]
  },
  {
    id: 'treetop', name: 'The Tree-top Star', diff: 'hard', theme: 'forest',
    start: [7, 10.7], star: { kind: 'tree', x: 128, y: 50 },
    solids: [ledge(3, 11.5, 21, 17), [[110, 86], [128, 54], [146, 86]], box(0, 86, 160, 90)],
    tree: 1,
    nodraw: [{ x: 102, y: 0, w: 58, h: 86 }],
    minis: [[70, 56], [106, 34]],
    ink: 180, solution: [[[21.3, 16.8], [60.3, 70.8], [79.3, 49.8]]]
  },
  {
    id: 'north', name: 'The North Star', diff: 'hard', theme: 'arctic',
    start: [7, 38.7], star: { kind: 'north', x: 110, y: 31 },
    solids: [ledge(3, 39.5, 21, 45), box(0, 86, 80, 90), box(58, 72, 80, 86)],
    springs: [[60, 72, 78, 72]],
    spikes: [[80, 86, 160, 86]],
    nodraw: [{ x: 58, y: 0, w: 102, h: 70 }],
    minis: [[50, 66], [96, 40]],
    ink: 50, solution: [[[21.3, 44.8], [30.3, 66.8], [47.3, 65.8]]]
  }
];

// A smooth line from a through b (pulling it) to c: how the stored
// solutions are written.
export function curveLine([a, b, c], n = 24){
  const pts = [];
  for(let i = 0; i <= n; i++){
    const t = i / n, u = 1 - t;
    pts.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]);
  }
  return pts;
}
export function solutionLines(def){ return (def.solution || []).map(c => curveLine(c)); }

// Turns a level into segments to collide with.
export function buildLevel(def){
  const segs = [];
  const seg = (ax, ay, bx, by, kind) => segs.push({ ax, ay, bx, by, kind });
  // Springs first: a spring lies on its block's top edge, and if the
  // edge were checked first it would push the sledge clear of the spring
  // (exactly one radius away) before the spring got a look.
  for(const [ax, ay, bx, by] of def.springs || []) seg(ax, ay, bx, by, 'spring');
  for(const poly of def.solids || []){
    for(let i = 0; i < poly.length; i++){
      const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
      seg(ax, ay, bx, by, 'solid');
    }
  }
  for(const [ax, ay, bx, by] of def.spikes || []) seg(ax, ay, bx, by, 'spike');
  // The sides of the world are walls: the sledge bounces back in.
  seg(0, -60, 0, H + 20, 'solid');
  seg(W, -60, W, H + 20, 'solid');
  return { def, segs };
}

/* ---- Drawing lines ----
   A line is a list of points. inkOf() is the length of all of them. */
export function lineLength(pts){
  let d = 0;
  for(let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return d;
}
export function inkOf(lines){ return lines.reduce((d, l) => d + lineLength(l), 0); }
export function inNoDraw(def, x, y){
  if(x < 0 || x > W || y < 0 || y > H) return true;
  return (def.nodraw || []).some(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
}
// Adds a point to the line being drawn, if it's far enough from the
// last one and there's ink for it. Returns false once the line can't
// go on (out of ink, or into a no-draw box): the line ends there.
export function extendLine(def, line, x, y, inkLeft){
  if(inNoDraw(def, x, y)) return false;
  const last = line[line.length - 1];
  if(!last){ line.push([x, y]); return true; }
  let d = Math.hypot(x - last[0], y - last[1]);
  if(d < POINT_GAP) return true;
  if(d > inkLeft){
    if(inkLeft < POINT_GAP) return false;
    const k = inkLeft / d;
    x = last[0] + (x - last[0]) * k; y = last[1] + (y - last[1]) * k; d = inkLeft;
    line.push([x, y]);
    return false;
  }
  // A long jump (a fast hand): check the boxes along the way too.
  const n = Math.ceil(d / POINT_GAP);
  for(let i = 1; i < n; i++){
    const t = i / n;
    if(inNoDraw(def, last[0] + (x - last[0]) * t, last[1] + (y - last[1]) * t)) return false;
  }
  line.push([x, y]);
  return true;
}

/* =========================================================
   A RUN
========================================================= */
export function createRun(level, lines){
  const def = level.def;
  const segs = level.segs.slice();
  for(const l of lines) for(let i = 1; i < l.length; i++) segs.push({ ax: l[i - 1][0], ay: l[i - 1][1], bx: l[i][0], by: l[i][1], kind: 'line' });
  return {
    level, segs, x: def.start[0], y: def.start[1], vx: 0, vy: 0, ang: 0, t: 0,
    contact: false, slowT: 0, minis: new Set(), result: null, events: [], air: 0
  };
}

export function stepRun(run){
  run.events = [];
  if(run.result) return run.events;
  const dt = STEP, def = run.level.def;
  run.t += dt;
  run.vy += GRAVITY * dt;
  run.x += run.vx * dt;
  run.y += run.vy * dt;
  let contact = null;
  for(const s of run.segs){
    const ex = s.bx - s.ax, ey = s.by - s.ay;
    const len2 = ex * ex + ey * ey;
    if(len2 < 1e-9) continue;
    let t = ((run.x - s.ax) * ex + (run.y - s.ay) * ey) / len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    let dx = run.x - (s.ax + ex * t), dy = run.y - (s.ay + ey * t);
    const d2 = dx * dx + dy * dy;
    if(d2 >= SLED_R * SLED_R) continue;
    if(s.kind === 'spike'){ run.result = 'spikes'; run.events.push({ type: 'fail', why: 'spikes' }); return run.events; }
    const d = Math.sqrt(d2) || 1e-6;
    dx /= d; dy /= d;
    run.x += dx * (SLED_R - d);
    run.y += dy * (SLED_R - d);
    const vn = run.vx * dx + run.vy * dy;
    if(s.kind === 'spring'){
      run.vx += dx * (SPRING_SPEED - vn); run.vy += dy * (SPRING_SPEED - vn);
      run.events.push({ type: 'spring', x: run.x, y: run.y });
      continue;
    }
    if(vn < 0){
      run.vx -= (1 + BOUNCE) * vn * dx; run.vy -= (1 + BOUNCE) * vn * dy;
      if(vn < -14 && run.air > 0.15) run.events.push({ type: 'land', x: run.x, y: run.y, hard: -vn });
    }
    contact = { nx: dx, ny: dy };
  }
  if(contact){
    run.vx *= FRICTION; run.vy *= FRICTION;
    run.air = 0;
    // Sit along the line, facing the way it's going.
    const tx = -contact.ny, ty = contact.nx;
    let a = Math.atan2(ty, tx);
    if(run.vx * tx + run.vy * ty < 0) a = Math.atan2(-ty, -tx);
    run.ang = turnTo(run.ang, a, 0.2);
  } else {
    run.air += dt;
    run.ang = turnTo(run.ang, Math.atan2(run.vy, run.vx) * 0.5, 0.02);
  }
  run.contact = !!contact;
  const star = starAt(def, run.t);
  if(Math.hypot(run.x - star.x, run.y - star.y) < STAR_CATCH){
    run.result = 'star';
    run.events.push({ type: 'star', x: star.x, y: star.y });
    return run.events;
  }
  (def.minis || []).forEach(([mx, my], i) => {
    if(!run.minis.has(i) && Math.hypot(run.x - mx, run.y - my) < MINI_CATCH){
      run.minis.add(i);
      run.events.push({ type: 'mini', i, x: mx, y: my });
    }
  });
  if(run.y > H + 8){ run.result = 'fell'; run.events.push({ type: 'fail', why: 'fell' }); return run.events; }
  const speed = Math.hypot(run.vx, run.vy);
  run.slowT = speed < STUCK_SPEED ? run.slowT + dt : 0;
  if(run.slowT > STUCK_S || run.t > RUN_MAX_S){ run.result = 'stuck'; run.events.push({ type: 'fail', why: 'stuck' }); }
  return run.events;
}
// Where the star is, t seconds into a run (the shooting star moves,
// the same way every run).
export function starAt(def, t){
  const s = def.star;
  if(!s.move) return s;
  const [ax, ay, period] = s.move;
  const a = (t / period) * Math.PI * 2;
  return { kind: s.kind, x: s.x + Math.sin(a) * ax, y: s.y - Math.abs(Math.sin(a)) * ay };
}
function turnTo(a, b, k){
  let d = b - a;
  while(d > Math.PI) d -= Math.PI * 2;
  while(d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}

// Runs to the end, headless (the tests, and checking a level).
export function simulate(level, lines, maxS = RUN_MAX_S + 1){
  const run = createRun(level, lines);
  const path = [];
  for(let i = 0; i < maxS / STEP && !run.result; i++){
    stepRun(run);
    if(i % 24 === 0) path.push([run.x, run.y]);
  }
  return { result: run.result, t: run.t, minis: run.minis.size, x: run.x, y: run.y, path };
}
export { ledge, box };
