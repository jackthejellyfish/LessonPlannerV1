/* =========================================================
   TEAM COLOR PICKER
   A small shared component used by every team-based game's setup
   screen (Ball Pop, Star Defender, Spin Wheel, Billiards, Neon Arena,
   Fruit Ninja): a clickable swatch
   next to each team name that opens a popover grid of colors.
   Only one popover is ever open at a time; clicking outside or
   picking a color closes it.
========================================================= */
import { escapeHtml } from './utils.js';
import { teamSize, setTeamSize, removeTeamSize, fairOn, boostsFor, boostLabel } from './fairTeams.js';

/* The palette teams pick from. The original set was 12 desaturated
   mid-tones derived from the app's own muted accent colours — which is
   why it read as "a strange range of shades" rather than as colours.
   This is the full spectrum at full strength, plus the two every class
   asks for first: black and white.

   Every colour has to survive BOTH places a team colour is shown — an
   8% tint behind a white setup row, and a solid dot on a near-black
   game canvas — which is why black and white each needed CSS support
   to be usable at all (an inset hairline on the swatches, a contrast
   ring on the in-game dots). Within each row the hues step far enough
   apart that two teams can be told apart from the back of a classroom,
   which is the whole job: 24 colours, 6 to a row. */
export const TEAM_COLOR_PALETTE = [
  "#111111", "#FFFFFF", "#8A94A6", "#E01B24", "#FF6B35", "#F59F00",
  "#FFD93D", "#A3E048", "#2F9E44", "#00A676", "#0E9594", "#22C3DD",
  "#0EA5E9", "#1C64D6", "#1E3A8A", "#5B5BD6", "#8B5CF6", "#B5179E",
  "#E8366F", "#FF8FA3", "#A9714B", "#5D4037", "#64E3C2", "#495057"
];

// Up to 6 teams per game (raised from 4 on 2026-11-19).
export const MAX_TEAMS = 6;
// Teams start with NO colour (2026-12-10: "don't give the teams a default
// colour, so team 1 can always pick any colour; sometimes they want one
// that has defaulted to team 3 and it gets clumsy"). A team that hasn't
// picked one by Start game gets the first of these nobody has
// (fillTeamColors), so every team still has a colour in the game.
const DEFAULT_TEAM_COLORS = ["#1C64D6", "#E01B24", "#2F9E44", "#F59F00", "#8B5CF6", "#22C3DD"];
// A character game's own gap-filler (js/characterPicker.js, Sea Ladders):
// readTeamsFromSetup runs it first, so a team with no character gets a
// character (whose colour is the team's), not a plain default colour.
const teamFillers = new Map(); // prefix -> fill()
export function registerTeamFiller(prefix, fill){ teamFillers.set(prefix, fill); }
export function runTeamFiller(prefix){ const f = teamFillers.get(prefix); if(f) f(); }

export function fillTeamColors(colors){
  const out = colors.slice();
  out.forEach((c, i) => {
    if(c) return;
    out[i] = DEFAULT_TEAM_COLORS.find(d => !out.includes(d))
      || TEAM_COLOR_PALETTE.find(d => !out.includes(d))
      || TEAM_COLOR_PALETTE[i % TEAM_COLOR_PALETTE.length];
  });
  return out;
}

/* Text in a team's colour has to stay readable (feedback 2026-12-02:
   "when the user selects the white team you cannot see their points").
   A white score on a white result card, or a black score on the dark
   game footer, vanished. So every place that shows a team exposes
   extra custom properties next to --tc (which stays the real colour,
   for fills and tints):
   --tc-ink  the colour for text and borders on a LIGHT surface
             (white and pale colours darken, the rest are unchanged);
   --tc-lit  the colour for text on a DARK surface (black and the
             darkest blues lighten);
   --tc-on   text drawn ON a solid fill of the team colour. */
function luminance(hex){
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
  if(!m) return 0.3;
  const n = parseInt(m[1], 16);
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
export function teamInk(color){
  const L = luminance(color);
  if(L > 0.8) return '#5B6670';                                      // white: slate grey
  if(L > 0.4) return `color-mix(in srgb, ${color} 55%, #1d2327)`;     // yellow, lime, pink...
  return color;
}
export function teamLit(color){
  const L = luminance(color);
  if(L < 0.02) return '#E9ECEF';                                      // black: near-white
  if(L < 0.09) return `color-mix(in srgb, ${color} 45%, #ffffff)`;    // navy, brown, charcoal
  return color;
}
export function teamOn(color){
  return luminance(color) > 0.4 ? '#1d2327' : '#ffffff';
}
export function teamColorVars(color){
  return `--tc:${color};--tc-ink:${teamInk(color)};--tc-lit:${teamLit(color)};--tc-on:${teamOn(color)}`;
}

let openPopover = null;
let openAnchor = null;

function closeOpenPopover(){
  if(openPopover) openPopover.remove();
  openPopover = null;
  openAnchor = null;
  document.removeEventListener('click', handleOutsideClick, true);
  document.removeEventListener('keydown', handleEscape, true);
}

function handleOutsideClick(e){
  if(openPopover && !openPopover.contains(e.target) && e.target !== openAnchor){
    closeOpenPopover();
  }
}

function handleEscape(e){
  if(e.key === 'Escape') closeOpenPopover();
}

// A colour another team already has is shown at FULL colour with a bold
// cross and that team's number on it. It used to be faded to 20%, which
// turned it into a pale pastel that students took for a different,
// free colour (feedback 2026-11-22). Tapping one shakes it and says who
// has it, rather than doing nothing.
function openColorPopover(anchorBtn, currentColor, onChange, getUsedColors){
  closeOpenPopover();

  const used = getUsedColors(); // [{ color, team }] for every OTHER row
  const popover = document.createElement('div');
  popover.className = 'team-color-popover';
  popover.innerHTML = TEAM_COLOR_PALETTE.map(color => {
    const owner = color !== currentColor ? used.find(u => u.color === color) : null;
    return `<button type="button" class="team-color-option${owner ? ' taken' : ''}${color === currentColor ? ' selected' : ''}"
      style="background:${color}" data-color="${color}" ${owner ? `aria-disabled="true" data-owner="${owner.team}"` : ''}
      aria-label="${owner ? `Taken by Team ${owner.team}` : `Pick ${color}`}">${owner ? `<span class="taken-badge">${owner.team}</span>` : ''}</button>`;
  }).join('') + '<p class="team-color-note" aria-live="polite"></p>';
  document.body.appendChild(popover);

  const rect = anchorBtn.getBoundingClientRect();
  const popoverWidth = popover.offsetWidth;
  let left = rect.left;
  if(left + popoverWidth > window.innerWidth - 8) left = window.innerWidth - popoverWidth - 8;
  popover.style.top = (rect.bottom + 6) + 'px';
  popover.style.left = Math.max(8, left) + 'px';

  popover.querySelectorAll('.team-color-option:not(.taken)').forEach(opt => {
    opt.addEventListener('click', (e) => {
      e.stopPropagation();
      onChange(opt.dataset.color);
      closeOpenPopover();
    });
  });
  const note = popover.querySelector('.team-color-note');
  popover.querySelectorAll('.team-color-option.taken').forEach(opt => {
    opt.addEventListener('click', (e) => {
      e.stopPropagation();
      note.textContent = `Team ${opt.dataset.owner} already has this colour. Pick another one!`;
      note.classList.add('show');
      opt.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' },
        { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 320, easing: 'ease-out' });
    });
  });

  openPopover = popover;
  openAnchor = anchorBtn;
  // Deferred so the click that opened this popover doesn't immediately close it.
  setTimeout(() => {
    document.addEventListener('click', handleOutsideClick, true);
    document.addEventListener('keydown', handleEscape, true);
  }, 0);
}

// Builds one color-swatch button. `onChange(color)` fires when the
// teacher picks a new color; `getUsedColors()` returns [{ color, team }]
// for every OTHER row, so this row's popover can mark those as taken
// (and by whom) and keep every team visually distinct.
function createColorSwatchButton(initialColor, onChange, getUsedColors){
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'team-color-swatch';
  setSwatchColor(btn, initialColor);
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if(openAnchor === btn){ closeOpenPopover(); return; }
    openColorPopover(btn, btn.dataset.color, (color) => {
      setSwatchColor(btn, color);
      onChange(color);
    }, getUsedColors);
  });
  return btn;
}

// `color` also becomes the swatch's own text color, so the popover-ring
// CSS (`box-shadow: 0 0 0 2px currentColor`) always matches without the
// two ever being able to drift out of sync.
// No colour yet: an empty dashed circle that says "pick".
function setSwatchColor(btn, color){
  btn.classList.toggle('unset', !color);
  btn.style.background = color || '';
  btn.style.color = color || '';
  btn.dataset.color = color || '';
  btn.setAttribute('aria-label', color ? 'Choose team color' : 'Pick a team colour');
}

// A team's row previews its own chosen color live (tinted background +
// matching border) rather than staying a plain, identical-looking input
// for every team — the row itself is the team's little "identity card".
// Also exposes the color as --tc (same custom-property convention
// renderTeamScoreboard/renderResultStandings already use) so the row's
// own CSS can derive further color-mix() effects — its hover/focus glow
// — from one source instead of duplicating the color in JS per effect.
function applyRowColorStyle(row, color){
  if(!color){
    ['--tc', '--tc-ink'].forEach(p => row.style.removeProperty(p));
    row.style.borderColor = '';
    row.style.background = '';
    return;
  }
  row.style.setProperty('--tc', color);
  row.style.setProperty('--tc-ink', teamInk(color));
  row.style.borderColor = teamInk(color);
  row.style.background = `color-mix(in srgb, ${color} 8%, var(--surface))`;
}

// Renders one row per team into `containerId`: a color swatch + a name
// input + (once there are more than `min` teams) a remove button.
// `rowColors` is mutated in place and persists across re-renders (e.g.
// when "+ Add team" grows the list), so previously-picked colors and
// typed names both survive — the caller just needs to preserve/restore
// input values the same way it always did. `renderFn` is the caller's
// own `renderXTeamInputs` — passed back in so the remove button can
// re-render one row fewer itself, the same self-re-invoking pattern
// every stage's "+ Add team" handler already used.
export function renderTeamSetupRows(containerId, addBtnId, count, rowColors, renderFn, min = 2){
  const wrap = document.getElementById(containerId);
  wrap.innerHTML = '';
  for(let i = 0; i < count; i++){
    const row = document.createElement('div');
    row.className = 'pop-team-row';
    applyRowColorStyle(row, rowColors[i]);

    const swatch = createColorSwatchButton(rowColors[i], (color) => {
      rowColors[i] = color;
      applyRowColorStyle(row, color);
    }, () => rowColors.map((color, idx) => ({ color, team: idx + 1 })).filter((u, idx) => idx !== i && u.color));

    const input = document.createElement('input');
    input.type = 'text';
    input.value = `Team ${i + 1}`;
    input.maxLength = 16;
    input.setAttribute('aria-label', `Name for team ${i + 1}`);

    // The name, and under it how many players the team has (fair scores
    // for teams of different sizes, js/fairTeams.js).
    const main = document.createElement('div');
    main.className = 'team-row-main';
    main.appendChild(input);
    main.appendChild(createSizeStepper(i, wrap));

    row.appendChild(swatch);
    row.appendChild(main);

    if(count > min && renderFn){
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'pop-team-row-remove';
      removeBtn.textContent = '✕';
      removeBtn.setAttribute('aria-label', `Remove ${input.value}`);
      removeBtn.addEventListener('click', () => {
        const names = Array.from(wrap.querySelectorAll('input')).map(inp => inp.value);
        names.splice(i, 1);
        rowColors.splice(i, 1);
        removeTeamSize(i);
        renderFn(count - 1);
        document.querySelectorAll(`#${containerId} input`).forEach((inp, idx) => { if(names[idx]) inp.value = names[idx]; });
      });
      row.appendChild(removeBtn);
    }

    wrap.appendChild(row);
  }
  rowColors.length = count;
  document.getElementById(addBtnId).disabled = count >= MAX_TEAMS;
  renderFairNote(wrap);
}

// Players: − n +. A change re-tells every row its multiplier.
function createSizeStepper(i, wrap){
  const box = document.createElement('div');
  box.className = 'team-size';
  box.innerHTML = `<span class="team-size-label">Players</span>
    <button type="button" class="team-size-btn" data-step="-1" aria-label="One player fewer">&minus;</button>
    <b class="team-size-n" aria-live="polite">${teamSize(i)}</b>
    <button type="button" class="team-size-btn" data-step="1" aria-label="One player more">+</button>
    <span class="team-size-boost"></span>`;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('.team-size-btn');
    if(!b) return;
    e.stopPropagation();
    setTeamSize(i, teamSize(i) + Number(b.dataset.step));
    box.querySelector('.team-size-n').textContent = teamSize(i);
    renderFairNote(wrap);
  });
  return box;
}

// The sizes are shared by every game (js/fairTeams.js): a team screen
// shows the latest ones whenever it opens.
export function refreshTeamSizes(containerId){
  const wrap = document.getElementById(containerId);
  if(!wrap) return;
  wrap.querySelectorAll('.team-size-n').forEach((n, i) => { n.textContent = teamSize(i); });
  renderFairNote(wrap);
}

// Each row's "x1.25" tag, and the line under the teams that says what
// fair scoring does, only while the teams are different sizes.
function renderFairNote(wrap){
  const rows = Array.from(wrap.querySelectorAll('.pop-team-row'));
  const on = fairOn(rows.length);
  const boosts = boostsFor(rows.map((_, i) => teamSize(i)));
  rows.forEach((row, i) => {
    const tag = row.querySelector('.team-size-boost');
    if(tag) tag.textContent = on && boosts[i] > 1 ? `${boostLabel(boosts[i])} points` : '';
  });
  const note = wrap.closest('.gi-form')?.querySelector('.gi-fair-note');
  if(note){
    note.classList.toggle('on', on);
    note.innerHTML = on
      ? '<b>Fair scores are on.</b> The teams are different sizes, so a smaller team’s points are scaled up to match the biggest team.'
      : 'Teams the same size? Nothing changes. Different sizes? Set the players and the scores stay fair.';
  }
}

// Wires the "+ Add team" click handler shared by every stage's setup
// screen — same preserve-names-then-re-render logic every stage used
// to duplicate individually.
export function wireAddTeamButton(containerId, addBtnId, renderFn, max = MAX_TEAMS){
  document.getElementById(addBtnId).addEventListener('click', () => {
    const current = document.querySelectorAll(`#${containerId} input`).length;
    if(current >= max) return;
    const names = Array.from(document.querySelectorAll(`#${containerId} input`)).map(i => i.value);
    renderFn(current + 1);
    document.querySelectorAll(`#${containerId} input`).forEach((input, i) => { if(names[i]) input.value = names[i]; });
  });
}

// The in-game team scoreboard list — identical markup across every
// team-based game (Ball Pop/Star Defender/Spin Wheel/Billiards/
// Neon Arena/Fruit Ninja), previously copy-pasted once per stage.
//
// Every pill has a small "−" button (2026-12-06: "option to minus points
// for a team, for bad behaviour"): js/teamGameFlow.js opens the penalty
// picker from it. The board remembers its teams so that picker can find
// the team and redraw the board without knowing which game it's in.
const scoreboards = new Map(); // containerId -> { teams, currentIndex }
export function scoreboardOf(containerId){ return scoreboards.get(containerId) || null; }

// Redraws every footer board showing these teams (the team-size bonus
// is added on the result screen, after the game drew its board).
export function refreshScoreboardsOf(teams){
  for(const [id, b] of scoreboards) if(b.teams === teams && document.getElementById(id)) renderTeamScoreboard(id, b.teams, b.currentIndex);
}

export function renderTeamScoreboard(containerId, teams, currentIndex){
  scoreboards.set(containerId, { teams, currentIndex });
  document.getElementById(containerId).innerHTML = teams.map((t, i) => `
    <li class="${i === currentIndex ? 'active' : ''}" style="${teamColorVars(t.color)}">
      ${i === currentIndex ? '<span class="turn-badge">▶ Current turn</span>' : ''}
      <span class="name"><span class="dot" style="background:${t.color}"></span>${escapeHtml(t.name)}</span>
      <span class="pop-score">${t.total}</span>
      <button type="button" class="team-penalty-btn" data-board="${containerId}" data-team="${i}"
        title="Take points away from ${escapeHtml(t.name)}" aria-label="Take points away from ${escapeHtml(t.name)}">&minus;</button>
    </li>
  `).join('');
}

// A row of team-standings cards for the turn-result modal — same colored
// visual language as renderTeamScoreboard() above (color-mix tint driven
// by --tc), but bigger and score-first: the score is the large, dominant
// number up top (the exciting part), the team name a smaller label below
// it — deliberately the reverse order of the sidebar scoreboard, which
// leads with the name. The team that just played gets the highlighted/
// glowing treatment so it's obvious whose result this was.
// The turn-result scoreboard (reworked 2026-11-22: equal cards in a
// centred grid sized to the team count, so the modal hugs its contents).
// `turnPoints` is what the team that just played scored this turn (shown
// as a small tag on its card); the leader gets a tag of its own.
// `bonus`: the part of turnPoints that was the team-size bonus (js/fairTeams.js).
export function renderResultStandings(teams, currentIndex, turnPoints = null, bonus = 0){
  const top = Math.max(...teams.map(t => t.total));
  const leaders = teams.filter(t => t.total === top).length;
  const showLead = top > 0 && leaders < teams.length;
  const cols = teams.length <= 4 ? teams.length : 3;
  return `
    <div class="result-standings" style="--cols:${cols}">
      ${teams.map((t, i) => {
        const active = i === currentIndex;
        const tag = active
          ? `<span class="result-pill-tag">${turnPoints > 0 ? `+${turnPoints} this turn` : 'Just played'}</span>`
          : '';
        // Every card keeps the lead line's space (hidden when not leading)
        // so the scores and names in a row line up.
        const lead = `<span class="result-pill-lead${showLead && t.total === top ? '' : ' is-empty'}" aria-hidden="${!(showLead && t.total === top)}">&#9733; In the lead</span>`;
        return `
        <div class="result-pill${active ? ' active' : ''}" style="${teamColorVars(t.color)}">
          ${tag}
          <span class="result-pill-score">${t.total}</span>
          <span class="result-pill-name"><span class="result-pill-dot" style="background:${t.color}"></span>${escapeHtml(t.name)}</span>
          ${active && bonus > 0 ? `<span class="result-pill-bonus">incl. +${bonus} team-size bonus</span>` : ''}
          ${lead}
        </div>`;
      }).join('')}
    </div>
  `;
}
