import { state } from './state.js';
import { askTeamQuestion } from './questionChoices.js';
import { pickQuestions } from './questionDeck.js';
import { beginRounds, gameTurns } from './gameRounds.js';
import { beep, sfxRisingChime, sfxIncorrect, sfxTimeUp } from './audio.js';
import { renderTeamSetupRows, wireAddTeamButton, renderTeamScoreboard } from './teamColorPicker.js';
import { renderGameIntro } from './gameIntro.js';
import { ZOMBIE_QUESTIONS, bankOf } from './content/stage17-zombies.js';
import { WORDSEARCH_WORDS } from './content/wordsearch.js';
import { BINGO_CALLS } from './content/bingo.js';
import { createCanvasResizer } from './canvasGame.js';
import { stepParticles, frameFactor } from './canvasEffects.js';
import { showTurnResultModal, finishTeamGame, wireTeamManagementButtons, readTeamsFromSetup, showGameScreen, renderTurnBanner } from './teamGameFlow.js';
import { createTimerHud, setTimerFill } from './hud.js';
import { particleCount, noteFrame } from './quality.js';
import { startGameMusic } from './music.js';
import { escapeHtml, shuffle } from './utils.js';
import { loadDictionary, setExtraWords, dictionaryReady, isWord } from './wordShakeGrid.js';

/* =========================================================
   THE SPELLING GAMES' ENGINE (added 2026-12-06)
   "Make a balloon pop or restaurant / sushi styled spelling game: the
   user has a word and must select the correct letters, but gamify the
   letters ... or do a deep sea version. Make two versions so I can
   compare and pick the best one."

   Two games share this engine: Sushi Spell (js/stages/sushi.js: letters
   on plates going round a sushi train) and Deep Sea Spell
   (js/stages/deepsea.js: letters on fish and jellyfish). Each gives a
   SCENE (what moves, how it's drawn, what a tap hits); the engine does
   the rest: teams, the question, the word to spell, the letters it
   asks the scene for, the points and the end of the turn.

   A turn: answer a question (right: 10 seconds of bonus time), then
   spell as many of the lesson's words as you can in the time. Tap the
   letters IN ORDER as they go past.
   - The teacher picks how the words are given, between turns:
     SEE IT (the word is shown, easy), REMEMBER IT (the word shows for 3
     seconds, then hides: look, cover, spell) or CLUES (a bingo clue
     with a gap, and the number of letters; a word without a clue is
     shown for 3 seconds instead).
   - A right letter +1. A whole word +3, and +2 more with no mistakes
     (PERFECT). A wrong letter −1 (never below 0 for the turn), and in
     Remember / Clues mode the word flashes up again to help.
   - ANY WORD (2026-12-12, "an option ... where students spell any word
     not just the ones required"): no word is set. Tap any letters to
     build a word (up to 10), then Check (or Enter; Undo / Backspace
     takes the last letter back). A real word (Word Shake's dictionary,
     plus the lesson's word-search words) gets 1 point a letter, and 3
     more if it is one of the lesson's words; each word counts once a
     turn. Not a word: −1 and the letters go. The letters that come
     always include a few vowels.
   - The words: the lesson's word-search words and its one-word bingo
     answers (without a / an / the), 3 to 10 letters.
   The scene must always have the letter needed next on screen: when
   it spawns something it asks pickLetter(), which returns that letter
   when none is about.
========================================================= */
const TURN_S = 45;
const BONUS_S = 10;
const FLASH_MS = 3000;
const PEEK_MS = 1400;
const STOP = new Set(['WILL', 'WONT', 'SOME', 'WANTS', 'WERE', 'WENT', 'HAVE', 'SHOULD', 'EVER', 'NEVER', 'HAD', 'HAS', 'WAS', 'WON', 'ATE', 'SAW', 'MET', 'DONE', 'MADE', 'TAKEN', 'TASTED']);
const DECOYS = 'AEIOUSTRNLCDMPBGHFWY';
const MODES = ['see', 'memory', 'clue', 'free'];
const FREE_MAX = 10;
const FREE_BONUS = 3;
const VOWELS = 'AEIOU';
// Any word: what the letters are drawn from (common letters more often).
const FREE_MIX = 'EEEEEAAAAIIIOOOUNNNRRRTTTSSSLLLDDDGGBBCCMMPPHHFWYKV';

// The lesson's spelling words: [{ word, clue }], capitals, letters only.
export function spellWords(){
  const out = new Map();
  for(const w of WORDSEARCH_WORDS){
    const W = w.toUpperCase();
    if(/^[A-Z]{3,10}$/.test(W) && !STOP.has(W)) out.set(W, null);
  }
  for(const { answer, clue } of BINGO_CALLS){
    const W = answer.replace(/^(a|an|the)\s+/i, '').toUpperCase();
    if(!/^[A-Z]{3,10}$/.test(W) || STOP.has(W)) continue;
    out.set(W, clue);
  }
  return [...out].map(([word, clue]) => ({ word, clue }));
}

export function createSpellGame(cfg){
  const P = cfg.prefix;
  const scene = cfg.scene;
  const el = (id) => document.getElementById(P + id);
  const S = (k) => state[P + k];
  const set = (k, v) => { state[P + k] = v; };

  /* ---- Setup ---- */
  const rowColors = [];
  renderGameIntro(`${P}Setup`, { prefix: P, title: cfg.title, ...cfg.intro });
  function renderTeamInputs(count){
    renderTeamSetupRows(`${P}TeamInputs`, `${P}AddTeamBtn`, count, rowColors, renderTeamInputs);
  }
  renderTeamInputs(2);
  wireAddTeamButton(`${P}TeamInputs`, `${P}AddTeamBtn`, renderTeamInputs);

  el('StartBtn').addEventListener('click', () => {
    set('Teams', readTeamsFromSetup(P, rowColors));
    set('CurrentTeam', 0);
    set('TurnsPlayed', 0);
    set('QuestionOrder', pickQuestions(ZOMBIE_QUESTIONS, beginRounds(P, S('Teams').length)));
    set('QuestionsAsked', 0);
    syncModes();
    showGameScreen(P);
    renderScoreboard();
    renderBanner();
    resize();
    renderIdle();
  });
  function renderScoreboard(){ renderTeamScoreboard(`${P}TeamList`, S('Teams'), S('CurrentTeam')); }
  function renderBanner(){ renderTurnBanner(P, S('Teams')[S('CurrentTeam')], S('TurnsPlayed') + 1); }

  /* ---- The teacher's mode picker (between turns) ---- */
  const mode = () => MODES.includes(S('Mode')) ? S('Mode') : 'memory';
  function syncModes(){
    document.querySelectorAll(`#${P}Modes [data-mode]`).forEach(b => {
      const on = b.dataset.mode === mode();
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  el('Modes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if(!b || S('RoundActive')) return;
    set('Mode', b.dataset.mode);
    syncModes();
    if(mode() === 'free') loadDictionary().catch(() => {});
  });

  /* ---- The question, then the round ---- */
  function nextQuestion(){
    if(S('QuestionsAsked') >= S('QuestionOrder').length) set('QuestionOrder', S('QuestionOrder').concat(pickQuestions(ZOMBIE_QUESTIONS)));
    const n = S('QuestionsAsked');
    set('QuestionsAsked', n + 1);
    return { q: S('QuestionOrder')[n], n };
  }
  el('BeginTurnBtn').addEventListener('click', async () => {
    el('BeginTurnBtn').disabled = true;
    const { q, n } = nextQuestion();
    const right = await askTeamQuestion(q, bankOf(q), n);
    if(el('Game').classList.contains('hidden')) return;
    startRound(right);
  });

  /* ---- The canvas ---- */
  const resizer = createCanvasResizer(`${P}Canvas`, `${P}PlayArea`, () => { if(!S('RoundActive')) renderIdle(); }, { contextAttributes: { alpha: false } });
  function resize(){ resizer.resize(); }
  function ensureLayout(){ if(S('Teams').length > 0){ resize(); renderIdle(); } }
  const worldWidth = () => {
    const c = resizer.getCanvas();
    return c && c.height ? c.width / c.height * 100 : 178;
  };

  /* ---- The round ---- */
  let round = null;
  let particles = [];

  // What the scene gets to call.
  const api = {
    get need(){ return round && round.word ? round.word[round.filled] : null; },
    get word(){ return round ? round.word : ''; },
    pickLetter(world){
      const r = round;
      if(r && r.free) return freeLetter(world);
      if(!r || !r.word) return DECOYS[Math.floor(Math.random() * DECOYS.length)];
      const need = r.word[r.filled];
      const about = world.items.some(it => it.letter === need && scene.available(it, world));
      if(!about) return need;
      const x = Math.random();
      if(x < 0.3) return r.word[Math.min(r.word.length - 1, r.filled + (Math.random() < 0.5 ? 0 : 1))];
      if(x < 0.62) return r.word[Math.floor(Math.random() * r.word.length)];
      return DECOYS[Math.floor(Math.random() * DECOYS.length)];
    },
    puff(x, y, colors, n = 12, speed = 0.8){
      const count = particleCount(n);
      for(let i = 0; i < count; i++){
        const a = Math.random() * Math.PI * 2, sp = (0.3 + Math.random() * 0.7) * speed;
        particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.25, size: 0.6 + Math.random() * 0.8, alpha: 1, decay: 0.028, color: colors[i % colors.length] });
      }
    },
    // Where letter slot i is, in world units (for things that fly there).
    slotPos(i){
      const slot = el('Order').querySelectorAll('.spell-slot')[i];
      const c = resizer.getCanvas();
      if(!slot || !c) return { x: worldWidth() / 2, y: 8 };
      const a = slot.getBoundingClientRect(), b = c.getBoundingClientRect();
      const k = 100 / Math.max(1, b.height);
      return { x: (a.left + a.width / 2 - b.left) * k, y: (a.top + a.height / 2 - b.top) * k };
    },
    float(x, y, text, color = '#FFFFFF', size = 6){
      if(!round) return;
      if(round.floats.length > 10) round.floats.shift();
      round.floats.push({ x, y, text, color, size, life: 900 });
    }
  };

  // Any word: a few vowels are always about; the rest by how common.
  function freeLetter(world){
    const vowels = world.items.filter(it => it.letter && VOWELS.includes(it.letter) && scene.available(it, world)).length;
    if(vowels < 3) return VOWELS[Math.floor(Math.random() * VOWELS.length)];
    return FREE_MIX[Math.floor(Math.random() * FREE_MIX.length)];
  }

  function startRound(right){
    cancelRound();
    resize();
    const list = shuffle(spellWords());
    const m = mode();
    if(m === 'free'){
      loadDictionary().catch(() => {});
      setExtraWords(WORDSEARCH_WORDS);
    }
    // Clues mode: the words that have a clue first.
    if(m === 'clue') list.sort((a, b) => (b.clue ? 1 : 0) - (a.clue ? 1 : 0));
    round = {
      list, idx: -1, word: '', clue: null, filled: 0, mistakes: 0, flashUntil: 0,
      score: 0, elapsed: 0, total: (TURN_S + (right ? BONUS_S : 0)) * 1000, t: 0,
      // The scene the class was looking at carries on (2026-12-07: it was
      // swapped for a new one when the turn began, "visual glitches on
      // the begin turn"); its letters pop in once the word is known.
      floats: [], banner: null, world: idleWorld && Math.abs(idleWorld.W - worldWidth()) < 0.5 ? idleWorld : scene.create(worldWidth(), api)
    };
    round.free = m === 'free';
    round.typed = '';
    round.found = [];
    round.checking = false;
    round.fromIdle = round.world === idleWorld;
    idleWorld = null;
    particles = [];
    set('RoundActive', true);
    set('Score', 0);
    el('ScoreDisplay').textContent = '0';
    el('PlayArea').classList.remove('idle');
    el('Hint').textContent = round.free ? 'Tap any letters to make a word, then Check' : hintText;
    el('Hint').classList.remove('hidden');
    if(round.free) renderFree(true); else nextWord();
    for(const it of round.world.items) if(!it.letter){ it.letter = api.pickLetter(round.world); it.pop = 1 + Math.random() * 0.6; }
    if(right) showBanner(`+${BONUS_S} seconds bonus time!`, '#7CFF8A', 1400);
    startGameMusic(P);
    sfxRisingChime([523, 659, 784, 1047]);
    const total = round.total / 1000;
    el('TimeDisplay').textContent = String(total);
    setTimerFill(el('TimerFill'), 1);
    const updateTimerHud = createTimerHud(el('TimeDisplay'), el('TimerFill'), total);
    let last = performance.now();
    function tick(now){
      const dt = Math.min(50, now - last);
      last = now;
      noteFrame();
      const r = round;
      r.elapsed += dt;
      r.t += dt / 1000;
      scene.step(r.world, dt / 1000, api);
      for(const it of r.world.items) if(it.pop > 0) it.pop = Math.max(0, it.pop - dt / 260);
      stepParticles(particles, frameFactor(dt), { gravity: 0.02, dragX: 0.97, dragY: 0.97 });
      draw();
      if(r.flashUntil && r.elapsed > r.flashUntil){ r.flashUntil = 0; renderOrder(); }
      updateTimerHud(Math.max(0, (r.total - r.elapsed) / 1000));
      if(r.elapsed >= r.total){ finishRound(); return; }
      set('RoundRAF', requestAnimationFrame(tick));
    }
    set('RoundRAF', requestAnimationFrame(tick));
  }

  function nextWord(){
    const r = round;
    r.idx++;
    if(r.idx >= r.list.length){ r.list = shuffle(r.list); r.idx = 0; }
    const { word, clue } = r.list[r.idx];
    r.word = word;
    r.clue = mode() === 'clue' ? clue : null;
    r.filled = 0;
    r.mistakes = 0;
    // Remember it (and a clue-less word in Clues mode): shown, then hidden.
    r.flashUntil = mode() === 'see' || r.clue ? 0 : r.elapsed + FLASH_MS;
    renderOrder(true);
  }

  const hintText = el('Hint').textContent;

  // Any word: the letters tapped so far, one empty slot for the next,
  // Undo / Check, and the words found this turn.
  function renderFree(fresh){
    const r = round;
    const box = el('Order');
    box.classList.remove('hidden');
    const n = r.typed.length;
    const slots = [...r.typed].map(ch => `<span class="spell-slot filled">${ch}</span>`).join('')
      + (n < FREE_MAX ? '<span class="spell-slot next"></span>' : '');
    const found = r.found.slice(-6).map(w => `<span class="spell-found-word">${w}</span>`).join('');
    box.innerHTML = `
      <span class="spell-order-label">Any word${r.found.length ? ` · ${r.found.length} found` : ''}</span>
      <div class="spell-slots" style="--n:${Math.max(7, n + 1)}">${slots}</div>
      <div class="spell-free-actions">
        <button type="button" class="btn btn-ghost spell-free-btn" data-free="undo"${n ? '' : ' disabled'}>⌫ Undo</button>
        <button type="button" class="btn btn-primary spell-free-btn" data-free="check"${n ? '' : ' disabled'}>✓ Check</button>
      </div>
      ${found ? `<div class="spell-found">${found}</div>` : ''}`;
    if(fresh) box.querySelector('.spell-slots').animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, easing: 'ease-out' });
  }
  el('Order').addEventListener('click', (e) => {
    const b = e.target.closest('[data-free]');
    if(!b || !round || !round.free) return;
    if(b.dataset.free === 'undo') freeUndo(); else freeCheck();
  });
  document.addEventListener('keydown', (e) => {
    if(!round || !round.free || !S('RoundActive') || !el('PlayArea').offsetParent) return;
    if(e.key === 'Enter'){ e.preventDefault(); freeCheck(); }
    else if(e.key === 'Backspace'){ e.preventDefault(); freeUndo(); }
  });
  function freeUndo(){
    const r = round;
    if(!r || r.checking || !r.typed) return;
    r.typed = r.typed.slice(0, -1);
    beep(330, 0.06, 'triangle', 0.08);
    renderFree();
  }
  function freeCheck(){
    const r = round;
    if(!r || r.checking || !r.typed) return;
    const word = r.typed;
    const lesson = spellWords().some(w => w.word === word) || WORDSEARCH_WORDS.some(w => w.toUpperCase() === word);
    if(word.length < 3){
      showBanner('3 letters or more!', '#FFB347', 1100);
      return;
    }
    if(r.found.includes(word)){
      showBanner('Already spelled!', '#FFB347', 1100);
      r.typed = '';
      renderFree();
      return;
    }
    if(lesson || isWord(word)){
      const pts = word.length + (lesson ? FREE_BONUS : 0);
      addScore(pts);
      r.found.push(word);
      sfxRisingChime([523, 659, 784, 1047, 1319]);
      showBanner(lesson ? `${cfg.doneText} LESSON WORD! +${pts}` : `${cfg.doneText} +${pts}`, lesson ? '#FFD84D' : '#7CFF8A', 1300);
      if(scene.wordDone) scene.wordDone(r.world, api, word);
      r.checking = true;
      el('Order').classList.add('done');
      setTimeout(() => {
        if(round !== r || !S('RoundActive')) return;
        el('Order').classList.remove('done');
        r.checking = false;
        r.typed = '';
        renderFree(true);
      }, 700);
    } else {
      addScore(-1);
      sfxIncorrect();
      showBanner(dictionaryReady() ? 'Not a word! −1' : 'Not on the list! −1', '#FF6B6B', 1200);
      r.typed = '';
      renderFree();
      el('Order').animate([{ transform: 'translateX(-50%) translateX(-8px)' }, { transform: 'translateX(-50%) translateX(8px)' }, { transform: 'translateX(-50%)' }], { duration: 220 });
    }
  }

  // The word bar at the top: the slots, filled as they're spelled.
  function renderOrder(fresh){
    const r = round;
    const box = el('Order');
    if(!r){ box.innerHTML = ''; box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    const flashing = r.flashUntil > 0;
    const show = mode() === 'see' || flashing;
    const slots = [...r.word].map((ch, i) => {
      const cls = i < r.filled ? 'filled' : i === r.filled ? 'next' : '';
      const text = i < r.filled || show ? ch : '';
      return `<span class="spell-slot ${cls}${i >= r.filled && show ? ' ghost' : ''}">${text}</span>`;
    }).join('');
    const top = r.clue
      ? `<span class="spell-clue">${escapeHtml(r.clue).replace(/_{3,}/g, '<i class="spell-gap"></i>')}</span>`
      : flashing ? `<span class="spell-flash">Look… remember it!<i style="animation-duration:${Math.max(200, r.flashUntil - r.elapsed)}ms"></i></span>` : '';
    box.innerHTML = `
      <span class="spell-order-label">${escapeHtml(cfg.orderLabel)} ${r.idx + 1}</span>
      ${top ? `<div class="spell-top">${top}</div>` : ''}
      <div class="spell-slots" style="--n:${r.word.length}">${slots}</div>`;
    if(fresh) box.querySelector('.spell-slots').animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
  }

  function addScore(pts){
    const r = round;
    r.score = Math.max(0, r.score + pts);
    set('Score', r.score);
    el('ScoreDisplay').textContent = String(r.score);
  }

  /* ---- A tap ---- */
  const canvasEl = resizer.getCanvas();
  canvasEl.addEventListener('pointerdown', (e) => {
    if(!S('RoundActive') || !round) return;
    e.preventDefault();
    const rect = canvasEl.getBoundingClientRect();
    const k = 100 / Math.max(1, rect.height);
    const x = (e.clientX - rect.left) * k, y = (e.clientY - rect.top) * k;
    const item = scene.hit(round.world, x, y);
    if(item) tapItem(item);
  });

  function tapItem(item){
    const r = round;
    if(r && r.free){
      if(r.checking) return;
      if(r.typed.length >= FREE_MAX){ showBanner('Check your word!', '#FFB347', 900); return; }
      const slot = r.typed.length;
      r.typed += item.letter;
      beep(520 + Math.min(slot, 8) * 60, 0.08, 'triangle', 0.12);
      renderFree();
      scene.take(r.world, item, api, slot);
      return;
    }
    if(!r || !r.word) return;
    if(item.letter === r.word[r.filled]){
      const slot = r.filled;
      r.filled++;
      addScore(1);
      beep(520 + slot * 60, 0.08, 'triangle', 0.12);
      scene.take(r.world, item, api, slot);
      renderOrder();
      const s = el('Order').querySelectorAll('.spell-slot')[slot];
      if(s) s.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
      if(r.filled >= r.word.length) wordDone();
    } else {
      r.mistakes++;
      addScore(-1);
      sfxIncorrect();
      scene.miss(r.world, item, api);
      api.float(item.x, item.y - 6, '−1', '#FF6B6B', 5);
      if(mode() !== 'see'){ r.flashUntil = r.elapsed + PEEK_MS; renderOrder(); }
      el('Order').animate([{ transform: 'translateX(-50%) translateX(-8px)' }, { transform: 'translateX(-50%) translateX(8px)' }, { transform: 'translateX(-50%)' }], { duration: 220 });
    }
  }

  function wordDone(){
    const r = round;
    const perfect = r.mistakes === 0;
    const bonus = 3 + (perfect ? 2 : 0);
    addScore(bonus);
    sfxRisingChime([523, 659, 784, 1047, 1319]);
    showBanner(perfect ? `${cfg.doneText} PERFECT! +${bonus}` : `${cfg.doneText} +${bonus}`, perfect ? '#FFD84D' : '#7CFF8A', 1300);
    if(scene.wordDone) scene.wordDone(r.world, api, r.word);
    // The finished word stays a moment, then the next one.
    const word = r.word;
    r.word = '';
    el('Order').classList.add('done');
    setTimeout(() => {
      if(round !== r || !S('RoundActive')) return;
      el('Order').classList.remove('done');
      nextWord();
    }, 900, word);
  }

  function showBanner(text, color, ms){
    if(round) round.banner = { text, color, life: ms, max: ms };
  }

  /* ---- Drawing ---- */
  function draw(){
    const canvas = resizer.getCanvas();
    const ctx = resizer.getContext();
    if(!canvas || !ctx || !canvas.width || !round) return;
    const u = canvas.height / 100;
    scene.draw(ctx, canvas, round.world, u, round.t, api);
    for(const p of particles){
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x * u, p.y * u, p.size * u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawFloats(ctx, u);
    drawBannerText(ctx, canvas, u);
  }
  function drawFloats(ctx, u){
    const r = round;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for(const f of r.floats){
      f.life -= 16;
      f.y -= 0.07;
      ctx.globalAlpha = Math.min(1, Math.max(0, f.life) / 300);
      ctx.font = `900 ${Math.round(f.size * u)}px Nunito, Arial, sans-serif`;
      ctx.strokeStyle = 'rgba(20,20,40,0.8)';
      ctx.lineWidth = f.size * u * 0.2;
      ctx.strokeText(f.text, f.x * u, f.y * u);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x * u, f.y * u);
    }
    ctx.globalAlpha = 1;
    r.floats = r.floats.filter(f => f.life > 0);
  }
  function drawBannerText(ctx, canvas, u){
    const b = round.banner;
    if(!b) return;
    b.life -= 16;
    if(b.life <= 0){ round.banner = null; return; }
    const k = b.life / b.max;
    const pop = 1 + Math.max(0, k - 0.85) * 2;
    ctx.globalAlpha = Math.min(1, b.life / 250);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(8 * u * pop)}px Nunito, Arial, sans-serif`;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(30,20,10,0.85)';
    ctx.lineWidth = 1.8 * u;
    ctx.strokeText(b.text, canvas.width / 2, 36 * u);
    ctx.fillStyle = b.color;
    ctx.fillText(b.text, canvas.width / 2, 36 * u);
    ctx.globalAlpha = 1;
  }

  // Between turns: the scene, still, with no letters yet (they pop in
  // when the turn begins). The same scene is kept until then.
  let idleWorld = null;
  function renderIdle(){
    const canvas = resizer.getCanvas();
    const ctx = resizer.getContext();
    if(!canvas || !ctx || !canvas.width) return;
    const W = worldWidth();
    if(!idleWorld || Math.abs(idleWorld.W - W) > 0.5){
      idleWorld = scene.create(W, api);
      for(const it of idleWorld.items) it.letter = '';
    }
    scene.draw(ctx, canvas, idleWorld, canvas.height / 100, 1.2, api);
    if(!round) el('Order').classList.add('hidden');
  }

  /* ---- End of a turn / the game ---- */
  function cancelRound(){
    if(S('RoundRAF')) cancelAnimationFrame(S('RoundRAF'));
    set('RoundRAF', null);
    if(S('RoundActive')){
      set('RoundActive', false);
      round = null;
      el('PlayArea').classList.add('idle');
      el('Hint').classList.add('hidden');
      el('Order').classList.add('hidden');
      el('Order').classList.remove('done');
      el('Hint').textContent = hintText;
      el('BeginTurnBtn').disabled = false;
      renderIdle();
    }
  }

  function finishRound(){
    set('RoundActive', false);
    set('RoundRAF', null);
    sfxTimeUp();
    el('PlayArea').classList.add('idle');
    el('Hint').classList.add('hidden');
    el('Order').classList.add('hidden');
    el('Order').classList.remove('done');
    el('Hint').textContent = hintText;
    const team = S('Teams')[S('CurrentTeam')];
    team.total += round.score;
    set('TurnsPlayed', S('TurnsPlayed') + 1);
    round = null;
    renderScoreboard();
    renderIdle();
    showTurnResultModal(`${P}NextTeamBtn`, { teams: S('Teams'), currentTeamIndex: S('CurrentTeam') }).then(() => {
      if(S('TurnsPlayed') >= gameTurns(P)){ endGame(); return; }
      set('CurrentTeam', (S('CurrentTeam') + 1) % S('Teams').length);
      renderScoreboard();
      renderBanner();
      el('BeginTurnBtn').disabled = false;
      el('TimeDisplay').textContent = '--';
      setTimerFill(el('TimerFill'), 1);
    });
  }

  function endGame(){
    const winnerText = finishTeamGame({ prefix: P, teams: S('Teams'), hasTimerHud: true, setPlayAreaIdle: true });
    el('TurnBanner').innerHTML = `All done — ${winnerText}`;
  }

  wireTeamManagementButtons({
    prefix: P,
    endGame,
    getTeams: () => S('Teams'),
    renderScoreboard,
    cancelRound
  });

  return {
    renderTeamInputs, ensureLayout, cancelRound,
    // Test hooks.
    debug(){
      const r = round;
      return {
        active: S('RoundActive'), mode: mode(), word: r ? r.word : '', filled: r ? r.filled : 0,
        typed: r ? r.typed : '', found: r ? r.found.slice() : [],
        score: r ? r.score : 0, mistakes: r ? r.mistakes : 0, words: spellWords().map(w => w.word),
        items: r ? r.world.items.filter(it => scene.available(it, r.world)).map(it => ({ letter: it.letter, x: it.x, y: it.y })) : [],
        idleLetters: idleWorld ? idleWorld.items.filter(it => it.letter).length : null,
        fromIdle: r ? !!r.fromIdle : null
      };
    },
    // Taps the first thing carrying `letter` (the next needed one by default).
    debugTap(letter){
      const r = round;
      if(!r) return false;
      const want = letter || r.word[r.filled];
      const item = r.world.items.find(it => it.letter === want && scene.available(it, r.world));
      if(!item) return false;
      tapItem(item);
      return true;
    },
    debugSkip(ms){ if(round) round.elapsed += ms; },
    // Any word: puts letters in the tray as if tapped, then Check.
    debugFree(word){
      if(!round || !round.free) return false;
      round.typed = word.toUpperCase().slice(0, FREE_MAX);
      renderFree();
      return true;
    },
    debugFreeCheck(){ freeCheck(); }
  };
}
