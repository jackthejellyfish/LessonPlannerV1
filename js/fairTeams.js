/* =========================================================
   FAIR SCORES FOR TEAMS OF DIFFERENT SIZES (2026-12-12)
   "In some classes teams will have different numbers of members: there
   needs to be a way that makes the scoring more fair ... more fair and
   balanced."

   Every team card on a game's team screen has a Players count (− 4 +).
   While every team is the same size nothing changes. When they differ,
   a smaller team's points are scaled up to the biggest team's size:
   a team of 4 playing a team of 5 gets x1.25, so 8 points become 10.
   Only points won are scaled; penalties and points lost stay as they
   are, so a small team is never punished harder.

   Where it happens:
   - a turn's points, once, on the result screen (showTurnResultModal in
     js/teamGameFlow.js): "+10 this turn, +2 team-size bonus". The live
     score during the turn is the raw one.
   - Quiz Show and Draw It! score outside a turn, so they call
     fairPoints() as they add the points.
   - Sea Ladders has no Players count: a team's points are its square.

   The sizes belong to the class, not to one game: they are kept by team
   row for the whole session (sessionStorage), so every game's team
   screen opens with the sizes set last.
========================================================= */
export const MIN_SIZE = 1;
export const MAX_SIZE = 30;
export const DEFAULT_SIZE = 4;
const KEY = 'tj-team-sizes';

let sizes = [];
try { const saved = JSON.parse(sessionStorage.getItem(KEY) || '[]'); if(Array.isArray(saved)) sizes = saved; } catch(e){ /* private mode */ }
function save(){ try { sessionStorage.setItem(KEY, JSON.stringify(sizes)); } catch(e){ /* private mode */ } }

const clampSize = (n) => Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.round(n) || DEFAULT_SIZE));
export function teamSize(i){ return clampSize(sizes[i] || DEFAULT_SIZE); }
export function setTeamSize(i, n){ sizes[i] = clampSize(n); save(); }
// A team row was removed: the rows under it move up, and so do their sizes.
export function removeTeamSize(i){ sizes.splice(i, 1); save(); }

// Each team's multiplier: the biggest team's size over its own (1 when
// every team is the same size).
export function boostsFor(list){
  const max = Math.max(...list);
  return list.map(n => max / n);
}
export function fairOn(count){
  const list = Array.from({ length: count }, (_, i) => teamSize(i));
  return list.some(n => n !== list[0]);
}

// The points a team keeps: won points scaled by its boost, rounded.
export function fairPoints(team, points){
  return points > 0 && team && team.boost > 1 ? Math.round(points * team.boost) : points;
}

// "x1.25", "x2", "x1.5": the multiplier as the team screen shows it.
export function boostLabel(b){ return `×${Number(b.toFixed(2))}`; }
