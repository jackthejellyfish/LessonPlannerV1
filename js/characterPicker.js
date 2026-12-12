/* =========================================================
   CHARACTERS IN PLACE OF COLOURS (2026-12-07)
   "Jelly Dance: the character select should replace the team colour
   picker; also apply characters over colours for all games where this
   is relevant."

   Shared by every game whose team is a character on the screen (Jelly
   Dance's dancers, Rocket Road's cars, Jelly Sledge's sledges, Ninja
   Jump's ninjas). Sea Ladders has its own version of the same thing
   (js/seaCharacters.js), which this one copies.

   Each team row gets a button with a picture of its character instead
   of the colour swatch; tapping it opens a card of them all (the ones
   other teams have are greyed, with "taken"). A character's colour IS
   the team's colour, so the scoreboard, the result cards and everything
   else that shows a team carry on as before: the game reads the
   character back from the colour (`charOf(color)`).

   Each game gives its characters as [{ id, name, color }] and a
   `draw(canvas, character)` that paints the little picture.
========================================================= */
import { teamColorVars, teamInk, registerTeamFiller } from './teamColorPicker.js';
import { escapeHtml } from './utils.js';
import { beep } from './audio.js';

// Draws a character's picture on a canvas at its CSS size (crisp on a
// high-density screen).
export function paintThumb(canvas, draw, ch){
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 64, h = canvas.clientHeight || w;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h, ch);
}

/* Sets a team-setup screen up for characters.
   containerId   the team rows' container (renderTeamSetupRows' one)
   rowColors     the same array renderTeamSetupRows keeps the colours in
   chars         [{ id, name, color }], colours all different
   draw          (ctx, w, h, character) paints its picture
   title         the picker card's heading
   Returns { decorate(), charOf(color), close() }: call decorate() after
   every renderTeamSetupRows(). */
export function characterRows({ containerId, rowColors, chars, draw, title = 'Pick a character' }){
  const charOf = (color) => chars.find(c => c.color === color) || null;
  const container = () => document.getElementById(containerId);
  let pop = null;
  // Thumbnails are painted when they first come into view, not when the
  // page loads: the first rows are made while the game's own file is
  // still loading, and a game's drawing code shouldn't run for a game
  // nobody has opened (Rocket Road's cars need canvas roundRect, which
  // an older classroom browser may not have).
  const io = new IntersectionObserver((entries) => {
    for(const e of entries){
      if(!e.isIntersecting) continue;
      io.unobserve(e.target);
      if(e.target._ch) paintThumb(e.target, draw, e.target._ch);
    }
  });

  // The hint over the rows says what to tap.
  const hint = container()?.closest('.gi-row')?.querySelector('.gi-panel-hint');
  if(hint) hint.textContent = 'Tap a character to change it';
  container()?.classList.add('char-rows');

  // Teams start with NO character (2026-12-12: "colour picker now has a
  // default of no colour; this needs to be applied to the games with
  // characters too"), so team 1 can have any of them. A row keeps its
  // own character if it has one nobody above has; otherwise it shows a
  // "?" to tap. Start game fills the gaps (fill, via readTeamsFromSetup).
  function decorate(){
    const rows = Array.from(container().querySelectorAll('.pop-team-row'));
    rows.forEach((_, i) => {
      const mine = charOf(rowColors[i]);
      if(rowColors[i] && (!mine || rowColors.slice(0, i).includes(mine.color))) rowColors[i] = null;
    });
    rows.forEach((row, i) => decorateRow(row, i));
  }

  // Start game: a team that picked nobody gets the first character free.
  function fill(){
    const rows = Array.from(container().querySelectorAll('.pop-team-row'));
    rows.forEach((row, i) => {
      if(charOf(rowColors[i])) return;
      const used = new Set(rowColors.slice(0, rows.length).filter(Boolean));
      rowColors[i] = (chars.find(c => !used.has(c.color)) || chars[i % chars.length]).color;
      decorateRow(row, i);
    });
  }
  registerTeamFiller(containerId.replace(/TeamInputs$/, ''), fill);

  function decorateRow(row, i){
    const c = charOf(rowColors[i]);
    if(!c){ decorateEmptyRow(row, i); return; }
    row.style.setProperty('--tc', c.color);
    row.style.setProperty('--tc-ink', teamInk(c.color));
    row.style.borderColor = teamInk(c.color);
    row.style.background = `color-mix(in srgb, ${c.color} 10%, var(--surface))`;
    const sw = row.querySelector('.team-color-swatch');
    if(sw){ sw.dataset.color = c.color; sw.style.background = c.color; }
    const btn = charButton(row, i);
    btn.classList.remove('unset');
    btn.style.cssText = teamColorVars(c.color);
    btn.setAttribute('aria-label', `Character: ${c.name}. Change it`);
    btn.title = c.name;
    const canvas = btn.querySelector('canvas');
    canvas._ch = c;
    io.unobserve(canvas);
    io.observe(canvas);
    // A name still "Team 2", or another character's name, follows the
    // character.
    const input = row.querySelector('input');
    if(input && (/^Team \d+$/.test(input.value) || chars.some(o => o.name === input.value))) input.value = c.name;
  }

  function charButton(row, i){
    let btn = row.querySelector('.char-btn');
    if(!btn){
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'char-btn';
      btn.innerHTML = '<canvas aria-hidden="true"></canvas>';
      row.insertBefore(btn, row.firstChild);
      btn.addEventListener('click', (e) => { e.stopPropagation(); open(btn, i); });
    }
    return btn;
  }

  // No character yet: a dashed "?" tile, the row untinted, "Team N".
  function decorateEmptyRow(row, i){
    ['--tc', '--tc-ink'].forEach(p => row.style.removeProperty(p));
    row.style.borderColor = '';
    row.style.background = '';
    const sw = row.querySelector('.team-color-swatch');
    if(sw){ sw.dataset.color = ''; sw.style.background = ''; }
    const btn = charButton(row, i);
    btn.classList.add('unset');
    btn.style.cssText = '';
    btn.setAttribute('aria-label', 'Pick a character');
    btn.title = 'Pick a character';
    const canvas = btn.querySelector('canvas');
    canvas._ch = null;
    io.unobserve(canvas);
    const input = row.querySelector('input');
    if(input && chars.some(o => o.name === input.value)) input.value = `Team ${i + 1}`;
  }

  function close(){
    if(pop){ pop.remove(); pop = null; }
    document.removeEventListener('click', onOutside, true);
    document.removeEventListener('keydown', onKey);
  }
  function onOutside(e){ if(pop && !pop.contains(e.target)) close(); }
  function onKey(e){ if(e.key === 'Escape') close(); }

  function open(anchor, i){
    close();
    const count = container().querySelectorAll('.pop-team-row').length;
    const taken = rowColors.slice(0, count).filter((_, k) => k !== i);
    pop = document.createElement('div');
    pop.className = 'char-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', title);
    pop.innerHTML = `<p class="char-pop-title">${escapeHtml(title)}</p><div class="char-grid">${chars.map(c => {
      const used = taken.includes(c.color);
      return `<button type="button" class="char-opt${c.color === rowColors[i] ? ' on' : ''}" data-char="${c.id}" ${used ? 'disabled' : ''} style="${teamColorVars(c.color)}">
        <canvas aria-hidden="true"></canvas><span class="char-name">${escapeHtml(c.name)}</span>${used ? '<span class="char-taken">taken</span>' : ''}
      </button>`;
    }).join('')}</div>`;
    document.body.appendChild(pop);
    pop.querySelectorAll('.char-opt').forEach(b => paintThumb(b.querySelector('canvas'), draw, chars.find(c => c.id === b.dataset.char)));
    const r = anchor.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = `${Math.max(8, Math.min(window.innerWidth - pw - 8, r.left))}px`;
    pop.style.top = `${r.bottom + 8 + ph > window.innerHeight ? Math.max(8, r.top - ph - 8) : r.bottom + 8}px`;
    pop.addEventListener('click', (e) => {
      const b = e.target.closest('.char-opt');
      if(!b || b.disabled) return;
      const c = chars.find(x => x.id === b.dataset.char);
      rowColors[i] = c.color;
      const row = container().querySelectorAll('.pop-team-row')[i];
      if(row) decorateRow(row, i);
      beep(660, 0.06, 'triangle', 0.08);
      beep(990, 0.08, 'triangle', 0.06, 0.05);
      close();
    });
    setTimeout(() => {
      document.addEventListener('click', onOutside, true);
      document.addEventListener('keydown', onKey);
    }, 0);
  }

  return { decorate, charOf, close };
}
