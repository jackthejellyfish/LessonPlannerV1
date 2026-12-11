/* =========================================================
   IELTS LESSON PAGES (stages 33-38, added 2026-12-08)
   An IELTS lesson's own pages (js/track.js puts them first in its
   track, before the games):
   33 Aims          the objective, can-do points, focus and a warm-up
   34 Vocabulary    one word a slide: picture, form, pronunciation (IPA
                    and stress), meaning, example and collocations; the
                    word can be covered to elicit it from the picture
   41 Practice      the vocabulary handout's exercises with their
                    answers, tap to show (numbered after the games; it
                    comes after Vocabulary in the track)
   35 Speaking tips one tip a slide: phrases, and a weak and a better
                    answer to the same question
   36 Part 1        three sets of questions, phrases, a word bank and a
                    model answer
   37 Part 2        three cue cards, a plan, phrases, a word bank, a
                    model talk and the 1-minute / 2-minute timer
   38 Part 3        three sets of discussion questions, the same help
   44-47            the class activities after Part 3 (Don't Say It!,
                    Opinion Line, Be the Examiner, the Mock test):
                    js/stages/ieltsExtra.js
   Every page has a printout: the lesson plan (for the teacher), the
   vocabulary handout, the tips sheet and a support sheet for each part
   (Part 2 also prints its cue cards). js/printables.js lists them.

   Content: js/content/ielts<Theme>.js (via ieltsContent()). Pages are
   rebuilt on every visit (cheap); what the teacher has chosen (slide,
   set, revealed model answers) lives in state.
========================================================= */
import { state } from '../state.js';
import { goStep } from '../navigation.js';
import { escapeHtml } from '../utils.js';
import { galleryPicture } from '../galleryArt.js';
import { ieltsContent, ieltsParts } from '../ielts.js';
import { currentTrack, IELTS_PAGES, IELTS_PRACTICE } from '../track.js';
import { printActivity } from './activityPrint.js';
import { startClassTimer } from '../classTimer.js';
import { showIeltsMenu } from '../ieltsMenu.js';
import { renderIeltsExtra, isIeltsExtra, IELTS_EXTRA_PRINTABLES } from './ieltsExtra.js';

const el = (id) => document.getElementById(id);
const esc = escapeHtml;
const lesson = () => ieltsContent(state.currentLesson);
const LETTERS = ['A', 'B', 'C', 'D'];
const PART_KEY = { 36: 'part1', 37: 'part2', 38: 'part3' };

// "IELTS Speaking · Education · Band 4.0-5.0"
function eyebrow(){
  const p = ieltsParts(state.currentLesson);
  return p ? `IELTS Speaking &middot; ${esc(p.theme.name)} &middot; Band ${esc(p.band.range)}` : 'IELTS Speaking';
}

// The word inside a sentence, marked (graduate -> "graduated"), every
// time it appears: the slides mark it, and Hide the word blanks it.
function markWord(sentence, word){
  const stem = word.replace(/e$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return esc(sentence).replace(new RegExp(`\\b(${stem}\\w*)`, 'gi'), '<mark>$1</mark>');
}
// "SUB·ject": the stressed syllable in capitals.
const stressed = (w) => w.syl.map((s, i) => (i === w.stress ? `<b>${esc(s.toUpperCase())}</b>` : esc(s))).join('<span class="ie-dot">&middot;</span>');
const stressedText = (w) => w.syl.map((s, i) => (i === w.stress ? s.toUpperCase() : s)).join('·');

// The Speaking dice's six colours (css/reading-dice.css): each word,
// tip and question gets one, so the card, its badge and its tile match.
const FACES = [['#E8453C', '#B32D25'], ['#F28C28', '#C0651A'], ['#E5A50A', '#A97803'], ['#2FA866', '#1E7A48'], ['#3A86FF', '#2560C4'], ['#8E5CF5', '#6537C4']];
const face = (i) => `--face:${FACES[i % 6][0]};--face-dark:${FACES[i % 6][1]};`;

// The strip of tiles under a card (the dice's six questions): one per
// word / tip / question, the open one raised.
function strip(items, active, attr, label, { hideText = false } = {}){
  return `<ol class="ie-tiles" style="--n:${items.length}" aria-label="${label}">${items.map((t, k) => `
    <li><button class="ie-tile${k === active ? ' active' : ''}" type="button" ${attr}="${k}" style="${face(k)}" aria-current="${k === active}">
      <span class="ie-tile-num">${k + 1}</span><span class="ie-tile-text">${hideText ? '?' : esc(t)}</span></button></li>`).join('')}</ol>`;
}

/* =========================================================
   33  AIMS
========================================================= */
function renderAims(){
  const c = lesson();
  const a = c.aims;
  el('ieAims').innerHTML = `
    <div class="ie-aims-grid">
      <div class="ie-card ie-aims-card" style="${face(4)}">
        <p class="ie-eyebrow">${eyebrow()}</p>
        <h3 class="ie-aims-title">${esc(c.title)}</h3>
        <p class="ie-objective">${esc(a.objective)}</p>
        <div class="ie-divider"></div>
        <p class="ie-label">By the end of this lesson, you can</p>
        <ul class="ie-cando">${a.canDo.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
      <div class="ie-aims-side">
        <div class="ie-frame">${galleryPicture(a.scene, c.title)}</div>
        <div class="ie-card ie-warmer" style="${face(2)}"><p class="ie-label">Warm-up</p><p class="ie-warmer-q">${esc(a.warmer)}</p></div>
      </div>
    </div>
    <div class="ie-focus">${a.focus.map((f, i) => `
      <div class="ie-focus-card" style="${face(i * 2)}"><span>${esc(f.head)}</span><p>${esc(f.text)}</p></div>`).join('')}
    </div>`;
}

/* =========================================================
   34  VOCABULARY
   One word a slide, like a dice question: the picture in a frame,
   the word big on a card in its own colour, and one thing at a time
   under it: the meaning, then three examples, then the words it goes
   with (each in a sentence). → walks through those, then on to the
   next word, like a slide show. Hide the word blanks it everywhere.
========================================================= */
const VOCAB_VIEWS = ['Meaning', 'Examples', 'Use it with'];
function renderVocab(){
  const words = lesson().vocab;
  const i = Math.min(state.ieltsVocab, words.length - 1);
  const w = words[i];
  const view = state.ieltsVocabView;
  const hide = state.ieltsHideWord;
  let body;
  if(view === 0){
    body = `<p class="ie-meaning">${esc(w.meaning)}</p>`;
  } else if(view === 1){
    body = `<ol class="ie-examples">${w.examples.map(x => `<li>${markWord(x, w.word)}</li>`).join('')}</ol>`;
  } else {
    body = `<ul class="ie-uses">${w.uses.map(([p, s]) => `
      <li><span class="ie-use-phrase">${markWord(p, w.word)}</span>${s ? `<span class="ie-use-say">${markWord(s, w.word)}</span>` : ''}</li>`).join('')}</ul>`;
  }
  el('ieVocab').innerHTML = `
    <div class="ie-vocab-layout">
      <div class="ie-frame">${galleryPicture(w.scene, w.alt)}</div>
      <div class="ie-card ie-word-card${hide ? ' covered' : ''}" style="${face(i)}">
        <div class="ie-word-head">
          <span class="ie-badge">${i + 1}</span>
          <div class="ie-word-main">
            <h3 class="ie-word"><span class="ie-word-text">${esc(w.word)}</span><span class="ie-word-cover" aria-hidden="true">?</span></h3>
            <p class="ie-pron"><span class="ie-form">${esc(w.form)}</span><span class="ie-ipa">${esc(w.ipa)}</span><span class="ie-syl">${stressed(w)}</span></p>
          </div>
          <button class="btn btn-ghost ie-cover-btn" type="button" id="ieCoverBtn" aria-pressed="${hide}">${hide ? 'Show the word' : 'Hide the word'}</button>
        </div>
        <div class="ie-views" role="tablist" aria-label="About the word">
          ${VOCAB_VIEWS.map((v, k) => `<button class="ie-view${k === view ? ' active' : ''}" type="button" role="tab" aria-selected="${k === view}" data-view="${k}">${v}</button>`).join('')}
        </div>
        <div class="ie-view-body" data-shown="${view}">${body}</div>
      </div>
    </div>
    ${strip(words.map(x => x.word), i, 'data-word', 'The words', { hideText: hide })}`;
  el('ieVocabCount').textContent = `${i + 1} / ${words.length}`;
  el('ieVocabPrevSlide').disabled = i === 0 && view === 0;
  el('ieVocabNextSlide').disabled = i === words.length - 1 && view === VOCAB_VIEWS.length - 1;
  el('ieVocabNextBtn').classList.toggle('nudge', i === words.length - 1 && view === VOCAB_VIEWS.length - 1);
}
function showWord(i, view = 0){
  const n = lesson().vocab.length;
  state.ieltsVocab = Math.max(0, Math.min(n - 1, i));
  state.ieltsVocabView = view;
  renderVocab();
}
// → : the next part of this word, then the next word. ← goes back.
function stepVocab(d){
  const n = lesson().vocab.length, last = VOCAB_VIEWS.length - 1;
  let i = state.ieltsVocab, v = state.ieltsVocabView + d;
  if(v > last){ if(i >= n - 1) return; i++; v = 0; }
  if(v < 0){ if(i <= 0) return; i--; v = last; }
  showWord(i, v);
}
el('ieVocab').addEventListener('click', (e) => {
  const b = e.target.closest('[data-word]');
  if(b){ showWord(Number(b.dataset.word)); return; }
  const v = e.target.closest('[data-view]');
  if(v){ state.ieltsVocabView = Number(v.dataset.view); renderVocab(); return; }
  if(e.target.closest('#ieCoverBtn')){ state.ieltsHideWord = !state.ieltsHideWord; renderVocab(); }
});
el('ieVocabPrevSlide').addEventListener('click', () => stepVocab(-1));
el('ieVocabNextSlide').addEventListener('click', () => stepVocab(1));

/* =========================================================
   41  PRACTICE QUESTIONS (2026-12-08: "a questions and answers
   section ... for the questions in the vocab handout, styled like the
   one in the other part of the site")
   The vocabulary handout's exercises on the board, in the lesson's
   Practice questions style (css/stage9-questions.css: a column per
   exercise, five-ish rows sharing its height). The class works on the
   printed sheet; the teacher taps a question for its answer, or an
   exercise's Show button for all of them. Two screens: 1 Match on its
   own (ten words and ten meanings need the width), then 2 Complete,
   3 Circle and 4 Stress side by side. 5 Your turn is free speaking,
   on paper only.
   The same items, in the same order, as the printout (vocabPractice).
========================================================= */
const ABC = 'abcdefghijklmnopqrstuvwxyz';
const PRACTICE_PAGES = [['match'], ['gap', 'circle', 'stress']];
// The gap-fill and "which is correct" prompts without their game wording.
const gapPlain = (p) => p.replace(/^Complete the sentence:\s*/, '').replace(/^"|"$/g, '');
const collPlain = (p) => p.replace(/^Which is correct\?\s*/, '').replace(/^'|'$/g, '');

function practiceExercises(){
  const { c, gaps, colls, order, stressWords } = vocabPractice();
  const blank = (ans) => `<span class="ws-blank"><span class="ws-ans">${esc(ans)}</span></span>`;
  return {
    match: {
      num: 1, title: 'Match the word to its meaning', desc: 'Which meaning (a-j) goes with each word?',
      items: c.vocab.map((w, i) => `<span class="ipq-word">${esc(w.word)}</span><span class="ipq-letter"><span class="ws-ans">${ABC[order.indexOf(i)]}</span></span>`),
      means: order.map((k, j) => ({ letter: ABC[j], word: k, text: c.vocab[k].meaning }))
    },
    gap: {
      num: 2, title: 'Complete the sentences', desc: 'Use a word from the box.',
      box: [...new Set(gaps.map(x => x.answer))].sort((x, y) => x.localeCompare(y)),
      items: gaps.map(g => esc(gapPlain(g.prompt)).replace(/_{2,}/, blank(g.answer)))
    },
    circle: {
      num: 3, title: 'Circle the correct word', desc: 'Which word is right in each sentence?',
      items: colls.map(g => esc(collPlain(g.prompt)).replace(/(\S+) \/ (\S+)/, (m, a, b) =>
        `<span class="ipq-opt${a === g.answer ? ' ok' : ''}">${a}</span><span class="ws-slash"> / </span><span class="ipq-opt${b === g.answer ? ' ok' : ''}">${b}</span>`))
    },
    stress: {
      num: 4, title: 'Stress', desc: 'Say the word. Which syllable is strong?',
      items: stressWords.map(w => `<span class="ipq-syls">${w.syl.map((x, k) => `<span class="ipq-syl${k === w.stress ? ' on' : ''}">${esc(x)}</span>`).join('')}</span>`)
    }
  };
}

function practiceColumn(key, ex){
  const shown = state.ieltsPracticeShown;
  const all = ex.items.every((_, i) => shown.has(`${key}:${i}`));
  const item = (html, i) => {
    const on = shown.has(`${key}:${i}`);
    return `<li class="ws-item${on ? ' revealed' : ''}" data-key="${key}:${i}" tabindex="0" role="button" aria-pressed="${on}">
      <span class="ws-item-num">${i + 1}</span><div class="ws-item-body"><p class="ws-item-text">${html}</p></div></li>`;
  };
  let body = `<ol class="ws-list">${ex.items.map(item).join('')}</ol>`;
  if(key === 'match'){
    const hit = new Set(ex.items.map((_, i) => i).filter(i => shown.has(`match:${i}`)));
    body = `<div class="ipq-match-grid">${body}
      <ol class="ipq-means" aria-label="The meanings">${ex.means.map(m => `
        <li class="${hit.has(m.word) ? 'hit' : ''}" data-word="${m.word}"><span class="ipq-mean-letter">${m.letter}</span><span class="ipq-mean-text">${esc(m.text)}</span></li>`).join('')}</ol></div>`;
  }
  if(key === 'gap') body = `<p class="ipq-box">${ex.box.map(w => `<span>${esc(w)}</span>`).join('')}</p>${body}`;
  return `
    <section class="ws-col ipq-col ipq-${key}" data-ex="${key}">
      <header class="ws-col-head">
        <span class="ws-col-num">${ex.num}</span>
        <div class="ws-col-titles">
          <h3 class="ws-col-title">${esc(ex.title)}</h3>
          <p class="ws-col-desc">${esc(ex.desc)}</p>
        </div>
        <button class="ws-col-reveal" type="button" data-ex="${key}">${all ? 'Hide' : 'Show'}</button>
      </header>
      ${body}
    </section>`;
}

function renderPractice(){
  const page = Math.min(state.ieltsPracticePage, PRACTICE_PAGES.length - 1);
  const exs = practiceExercises();
  const board = el('iePractice');
  board.dataset.page = String(page);
  board.innerHTML = PRACTICE_PAGES[page].map(k => practiceColumn(k, exs[k])).join('');
  el('iePracticeCount').textContent = `${page + 1} / ${PRACTICE_PAGES.length}`;
  el('iePracticePrevSlide').disabled = page === 0;
  el('iePracticeNextSlide').disabled = page === PRACTICE_PAGES.length - 1;
  el('iePracticeNextBtn').classList.toggle('nudge', page === PRACTICE_PAGES.length - 1);
  syncPractice(exs);
}
// Classes and labels in place, so a reveal never rebuilds the board
// (and never replays every answer's fade).
function syncPractice(exs = practiceExercises()){
  const shown = state.ieltsPracticeShown;
  const board = el('iePractice');
  board.querySelectorAll('.ws-item').forEach(li => {
    const on = shown.has(li.dataset.key);
    li.classList.toggle('revealed', on);
    li.setAttribute('aria-pressed', String(on));
  });
  board.querySelectorAll('.ipq-means li').forEach(li => li.classList.toggle('hit', shown.has(`match:${li.dataset.word}`)));
  const allOf = (k) => exs[k].items.every((_, i) => shown.has(`${k}:${i}`));
  board.querySelectorAll('.ws-col-reveal').forEach(b => { b.textContent = allOf(b.dataset.ex) ? 'Hide' : 'Show'; });
  el('iePracticeRevealAllBtn').textContent = Object.keys(exs).every(allOf) ? 'Hide all answers' : 'Show all answers';
}
function setExercise(exs, k, on){
  exs[k].items.forEach((_, i) => (on ? state.ieltsPracticeShown.add(`${k}:${i}`) : state.ieltsPracticeShown.delete(`${k}:${i}`)));
}
function showPracticePage(page){
  state.ieltsPracticePage = Math.max(0, Math.min(PRACTICE_PAGES.length - 1, page));
  renderPractice();
}
function togglePracticeItem(li){
  const k = li.dataset.key, shown = state.ieltsPracticeShown;
  if(shown.has(k)) shown.delete(k); else shown.add(k);
  syncPractice();
}
el('iePractice').addEventListener('click', (e) => {
  const b = e.target.closest('.ws-col-reveal');
  if(b){
    const exs = practiceExercises();
    const k = b.dataset.ex;
    setExercise(exs, k, !exs[k].items.every((_, i) => state.ieltsPracticeShown.has(`${k}:${i}`)));
    syncPractice(exs);
    return;
  }
  const li = e.target.closest('.ws-item');
  if(li) togglePracticeItem(li);
});
el('iePractice').addEventListener('keydown', (e) => {
  if(e.key !== 'Enter' && e.key !== ' ') return;
  const li = e.target.closest('.ws-item');
  if(!li) return;
  e.preventDefault();
  togglePracticeItem(li);
});
el('iePracticeRevealAllBtn').addEventListener('click', () => {
  const exs = practiceExercises();
  const on = !Object.keys(exs).every(k => exs[k].items.every((_, i) => state.ieltsPracticeShown.has(`${k}:${i}`)));
  Object.keys(exs).forEach(k => setExercise(exs, k, on));
  syncPractice(exs);
});
el('iePracticePrevSlide').addEventListener('click', () => showPracticePage(state.ieltsPracticePage - 1));
el('iePracticeNextSlide').addEventListener('click', () => showPracticePage(state.ieltsPracticePage + 1));

/* =========================================================
   35  SPEAKING TIPS
   A tip is built up a click at a time, like a slide show: the tip,
   then the exam question and a too-short answer (the class makes it
   better), then the better answer, then the phrases to say it with.
   Each part not shown yet is a dashed box: tap it, or press →.
========================================================= */
const TIP_STEPS = 3;   // parts after the tip itself
function renderTips(){
  const tips = lesson().tips;
  const i = Math.min(state.ieltsTip, tips.length - 1);
  const t = tips[i];
  const s = state.ieltsTipStep;
  const slot = (n, label, html) => (s >= n
    ? `<div class="ie-reveal shown" data-step="${n}">${html}</div>`
    : `<button class="ie-reveal" type="button" data-step="${n}"><span class="ie-reveal-label">${label}</span><span class="ie-reveal-tap">Tap to show</span></button>`);
  el('ieTips').innerHTML = `
    <div class="ie-card ie-tip-card" style="${face(i)}">
      <div class="ie-tip-head">
        <span class="ie-badge">${i + 1}</span>
        <div>
          <h3 class="ie-tip-title">${esc(t.title)}</h3>
          <p class="ie-tip-text">${esc(t.text)}</p>
        </div>
      </div>
      <div class="ie-divider"></div>
      <div class="ie-tip-grid">
        <div class="ie-tip-answers">
          ${slot(1, 'The question, and a short answer', `
            <p class="ie-label">Question</p><p class="ie-ex-q">${esc(t.example.q)}</p>
            <div class="ie-ex weak"><span class="ie-ex-tag">Too short</span><p>${esc(t.example.weak)}</p></div>`)}
          ${slot(2, 'A better answer', `
            <div class="ie-ex better"><span class="ie-ex-tag">Better</span><p>${esc(t.example.better)}</p></div>`)}
        </div>
        ${slot(3, 'Say it like this', `
          <p class="ie-label">Say it like this</p>
          <ul class="ie-phrases">${t.phrases.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`)}
      </div>
    </div>
    ${strip(tips.map(x => x.title), i, 'data-tip', 'The tips')}`;
  el('ieTipCount').textContent = `${i + 1} / ${tips.length}`;
  el('ieTipPrevSlide').disabled = i === 0 && s === 0;
  el('ieTipNextSlide').disabled = i === tips.length - 1 && s === TIP_STEPS;
  el('ieTipsNextBtn').classList.toggle('nudge', i === tips.length - 1 && s === TIP_STEPS);
}
function showTip(i, step = 0){
  const n = lesson().tips.length;
  state.ieltsTip = Math.max(0, Math.min(n - 1, i));
  state.ieltsTipStep = step;
  renderTips();
}
function stepTip(d){
  const n = lesson().tips.length;
  let i = state.ieltsTip, s = state.ieltsTipStep + d;
  if(s > TIP_STEPS){ if(i >= n - 1) return; i++; s = 0; }
  if(s < 0){ if(i <= 0) return; i--; s = TIP_STEPS; }
  showTip(i, s);
}
el('ieTips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tip]');
  if(b){ showTip(Number(b.dataset.tip)); return; }
  const r = e.target.closest('button.ie-reveal');
  if(r){ state.ieltsTipStep = Math.max(state.ieltsTipStep, Number(r.dataset.step)); renderTips(); }
});
el('ieTipPrevSlide').addEventListener('click', () => stepTip(-1));
el('ieTipNextSlide').addEventListener('click', () => stepTip(1));

/* =========================================================
   36-38  PARTS 1, 2 AND 3
   Parts 1 and 3 are the Speaking dice's card: the question being
   asked, big, with the phrases and word bank under it, and the set's
   questions as tiles below (tap one, or ← →). Part 2 is the cue card
   beside a card of help, one thing at a time.
========================================================= */
const phraseCols = (groups) => `<div class="ie-pcols">${groups.map(g => `
  <div class="ie-pcol"><p class="ie-pcol-head">${esc(g.head)}</p><ul>${g.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>`;
const wordChips = (words) => `<div class="ie-words">${words.map(w => `<span>${esc(w)}</span>`).join('')}</div>`;

function setTabs(num, sets, si){
  return `
    <div class="ie-sets" role="tablist" aria-label="${num === 37 ? 'Cue cards' : 'Question sets'}">
      ${sets.map((s, k) => `<button class="ie-set-btn${k === si ? ' active' : ''}" type="button" role="tab" aria-selected="${k === si}" data-set="${k}"><span class="ie-set-letter">${LETTERS[k]}</span>${esc(s.title)}</button>`).join('')}
    </div>`;
}

function renderQuestions(num, sets, si){
  const set = sets[si];
  const id = `${num}-${si}`;
  const k = Math.min(state.ieltsAsking[id] || 0, set.questions.length - 1);
  const showModel = state.ieltsModel.has(id);
  const help = showModel
    ? `<div class="ie-model"><p class="ie-label">Model answer</p><p class="ie-model-q">${esc(set.model.q)}</p><p class="ie-model-a">${esc(set.model.a)}</p></div>`
    : `<div class="ie-help-grid">
        <div><p class="ie-label">Helpful phrases</p>${phraseCols(set.phrases)}</div>
        <div><p class="ie-label">Word bank</p>${wordChips(set.words)}</div>
      </div>`;
  el(`iePart${num - 35}`).innerHTML = `${setTabs(num, sets, si)}
    <div class="ie-card ie-q-card" style="${face(k)}">
      <div class="ie-q-head">
        <span class="ie-badge">${k + 1}</span>
        <p class="ie-question">${esc(set.questions[k])}</p>
        <button class="btn btn-ghost ie-model-btn" type="button" data-model aria-pressed="${showModel}">${showModel ? 'Back to the phrases' : 'Model answer'}</button>
      </div>
      <div class="ie-divider"></div>
      ${help}
    </div>
    ${strip(set.questions, k, 'data-q', 'The questions')}`;
  const n = set.questions.length;
  const c = el(`ieP${num - 35}Count`);
  if(c) c.textContent = `${k + 1} / ${n}`;
  const prev = el(`ieP${num - 35}PrevSlide`), next = el(`ieP${num - 35}NextSlide`);
  if(prev) prev.disabled = k === 0;
  if(next) next.disabled = k === n - 1;
}

const P2_VIEWS = [['plan', 'Plan your talk'], ['phrases', 'Phrases'], ['model', 'Model answer'], ['ask', 'Then ask']];
function renderPart2(sets, si){
  const set = sets[si];
  const view = state.ieltsP2View;
  let body;
  if(view === 'plan') body = `<ol class="ie-plan">${set.plan.map(p => {
    const [k, ...rest] = p.split(': ');
    return `<li><b>${esc(k)}</b><span>${esc(rest.join(': '))}</span></li>`;
  }).join('')}</ol>`;
  else if(view === 'phrases') body = `${phraseCols(set.phrases)}<p class="ie-label ie-gap-top">Word bank</p>${wordChips(set.words)}`;
  else if(view === 'model') body = `<p class="ie-model-a">${esc(set.model)}</p>`;
  else body = `<ul class="ie-ask">${set.followUps.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`;
  el('iePart2').innerHTML = `${setTabs(37, sets, si)}
    <div class="ie-p2-layout">
      <div class="ie-p2-left">
        <div class="ie-cuecard">
          <p class="ie-cuecard-tag">Part 2 &middot; Card ${LETTERS[si]}</p>
          <h3 class="ie-cuecard-topic">${esc(set.topic)}</h3>
          <p class="ie-cuecard-say">You should say:</p>
          <ul class="ie-cuecard-points">${set.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
          <p class="ie-cuecard-explain">${esc(set.explain)}</p>
        </div>
        <div class="ie-p2-bar">
          <button class="btn btn-ghost ie-timer-btn" type="button" data-timer="60" data-label="Prepare">1 minute to prepare</button>
          <button class="btn btn-primary ie-timer-btn" type="button" data-timer="120" data-label="Speak">2 minutes to speak</button>
        </div>
      </div>
      <div class="ie-card ie-p2-card" style="${face(si * 2 + 1)}">
        <div class="ie-views" role="tablist" aria-label="Help with the talk">
          ${P2_VIEWS.map(([k, t]) => `<button class="ie-view${k === view ? ' active' : ''}" type="button" role="tab" aria-selected="${k === view}" data-p2view="${k}">${t}</button>`).join('')}
        </div>
        <div class="ie-view-body">${body}</div>
      </div>
    </div>`;
}

function renderPart(num){
  const sets = lesson()[PART_KEY[num]];
  const si = Math.min(state.ieltsSet[num] || 0, sets.length - 1);
  if(num === 37) renderPart2(sets, si); else renderQuestions(num, sets, si);
}

function stepQuestion(num, d){
  const sets = lesson()[PART_KEY[num]];
  const si = state.ieltsSet[num] || 0;
  const id = `${num}-${si}`;
  const n = sets[si].questions.length;
  state.ieltsAsking[id] = Math.max(0, Math.min(n - 1, (state.ieltsAsking[id] || 0) + d));
  renderPart(num);
}

[36, 37, 38].forEach(num => {
  el(`iePart${num - 35}`).addEventListener('click', (e) => {
    const si = state.ieltsSet[num] || 0;
    const id = `${num}-${si}`;
    const set = e.target.closest('[data-set]');
    if(set){ state.ieltsSet[num] = Number(set.dataset.set); renderPart(num); return; }
    const qb = e.target.closest('[data-q]');
    if(qb){ state.ieltsAsking[id] = Number(qb.dataset.q); renderPart(num); return; }
    const pv = e.target.closest('[data-p2view]');
    if(pv){ state.ieltsP2View = pv.dataset.p2view; renderPart(num); return; }
    if(e.target.closest('[data-model]')){
      if(state.ieltsModel.has(id)) state.ieltsModel.delete(id); else state.ieltsModel.add(id);
      renderPart(num);
      return;
    }
    const t = e.target.closest('[data-timer]');
    if(t) startClassTimer(Number(t.dataset.timer), t.dataset.label);
  });
});
[[1, 36], [3, 38]].forEach(([p, num]) => {
  el(`ieP${p}PrevSlide`).addEventListener('click', () => stepQuestion(num, -1));
  el(`ieP${p}NextSlide`).addEventListener('click', () => stepQuestion(num, 1));
});

// Arrow keys: the slides on Vocabulary and Tips, the two screens of
// Practice, the questions on Parts 1 and 3.
window.addEventListener('keydown', (e) => {
  if(e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const n = state.currentStage;
  if(!IELTS_PAGES.includes(n) || el(`stage${n}`).classList.contains('hidden')) return;
  const d = e.key === 'ArrowRight' ? 1 : -1;
  if(n === 34) stepVocab(d);
  else if(n === IELTS_PRACTICE) showPracticePage(state.ieltsPracticePage + d);
  else if(n === 35) stepTip(d);
  else if(n === 36 || n === 38) stepQuestion(n, d);
});

export function renderIeltsStage(num){
  if(!lesson()) return;
  if(num === 33) renderAims();
  else if(num === 34) renderVocab();
  else if(num === IELTS_PRACTICE) renderPractice();
  else if(num === 35) renderTips();
  else if(isIeltsExtra(num)) renderIeltsExtra(num);
  else renderPart(num);
}

/* ---- Back / Next ----
   The pages walk the IELTS track (js/track.js); Back on the Aims page
   goes to the theme's bands. */
el('ieAimsBackBtn').addEventListener('click', () => showIeltsMenu());
[['ieAims', 0], ['ieVocab', 0], ['iePractice', 0], ['ieTips', 0], ['ieP1', 0], ['ieP2', 0], ['ieP3', 0]].forEach(([p]) => {
  const back = el(`${p}BackBtn`);
  if(back && p !== 'ieAims') back.addEventListener('click', () => goStep(-1));
  el(`${p}NextBtn`).addEventListener('click', () => goStep(1));
});

/* =========================================================
   PRINTOUTS
========================================================= */
function head(title, sub, { name = true } = {}){
  return `
    <header class="ip-head">
      <p class="ip-eyebrow">${eyebrow()}</p>
      <h1>${esc(title)}</h1>
      ${sub ? `<p class="ip-sub">${esc(sub)}</p>` : ''}
      ${name ? '<p class="ip-name">Name: <i></i> Date: <i class="short"></i></p>' : ''}
    </header>`;
}
const AREBOX = `
  <div class="ip-are">
    <p class="ip-are-title">Make your answers longer</p>
    <p><b>A</b>nswer &rarr; <b>R</b>eason (because...) &rarr; <b>E</b>xample (For example, ...)</p>
  </div>`;
const lines = (n) => Array.from({ length: n }, () => '<div class="ip-line"></div>').join('');
const ipGroups = (groups) => `<div class="ip-groups">${groups.map(g => `<div class="ip-group"><p class="ip-group-head">${esc(g.head)}</p><ul>${g.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>`;
const ipWords = (words) => `<p class="ip-words"><b>Word bank:</b> ${words.map(esc).join(' &middot; ')}</p>`;

// The teacher's plan: every stage of the track with a suggested time.
const PLAN = {
  Aims: [5, 'Share the aims. Ask the warm-up question to pairs, then a few students.'],
  Vocabulary: [15, 'One word a slide: show the picture with the word hidden and elicit it, then drill the stress and read the example.'],
  Practice: [10, 'Pairs do the exercises; tap each one on the board to check the answer.'],
  'Speaking tips': [10, 'Read each tip; students make the weak answer better before you show the better one.'],
  'Part 1': [10, 'Pairs ask and answer a set; they use the phrases. Show the model answer, then change sets.'],
  'Part 2': [15, 'Give out the planning sheet. 1 minute to make notes, 2 minutes to speak, then the follow-up questions.'],
  'Part 3': [10, 'Small groups discuss a set. Each student gives an opinion, a reason and an example.'],
  'Don’t Say It!': [8, 'Teams take turns: answer the question for 30 seconds without the red words. Show the good starts if they are stuck.'],
  'Opinion Line': [10, 'Read the statement; students stand on the line and tap their place. A few say why, then everyone argues the other side for a minute.'],
  'Be the Examiner': [10, 'Read each answer aloud. The class picks a band, then show it and talk about what was good and what to fix.'],
  'Mock test': [20, 'Pairs with the role-play cards: the examiner asks Test A, Parts 1 to 3, then gives feedback. Swap roles for Test B.']
};
function printPlan(){
  const c = lesson();
  const t = currentTrack();
  const games = t.labels.filter(l => !PLAN[l]);
  const rows = t.labels.filter(l => PLAN[l]).map((l, i) => `
    <tr><td class="ip-n">${i + 1}</td><td><b>${esc(l)}</b></td><td>${esc(PLAN[l][1])}</td><td class="ip-t">${PLAN[l][0]} min</td></tr>`).join('');
  printActivity(`
    <div class="ip-page">
      ${head('Lesson plan', c.title, { name: false })}
      <div class="ip-box"><p class="ip-box-title">Aims</p><p>${esc(c.aims.objective)}</p>
        <ul class="ip-ticks">${c.aims.canDo.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <table class="ip-table ip-plan">
        <thead><tr><th>#</th><th>Stage</th><th>What happens</th><th>Time</th></tr></thead>
        <tbody>${rows}
          <tr><td class="ip-n">${t.labels.filter(l => PLAN[l]).length + 1}</td><td><b>Games</b></td><td>Choose one or two: ${esc(games.join(', '))}. They ask this lesson's words and questions.</td><td class="ip-t">20 min</td></tr>
        </tbody>
      </table>
      <div class="ip-box"><p class="ip-box-title">Materials</p>
        <p>Vocabulary handout &middot; tips sheet &middot; Part 1, 2 and 3 support sheets &middot; Part 2 cue cards &middot; Don’t Say It! cards &middot; mock test role-play cards (all on the Printables page). The on-screen timer and Pick a name are in the top corner.</p></div>
      <div class="ip-box"><p class="ip-box-title">Warm-up question</p><p>${esc(c.aims.warmer)}</p></div>
    </div>`);
}

// Vocabulary: the reference page and two pages of practice. The
// answers print on their own (Print answers), so the handout can be
// copied for the class without them.
// A fixed shuffle (the same every print), never leaving an item in its
// own place: the meanings in the matching mustn't line up with the words.
function mixed(list){
  // A seeded shuffle (the same every print), tried until nothing is in
  // its own place and no two neighbours follow on (b after a).
  let seed = 20261208;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for(let tries = 0; tries < 200; tries++){
    const order = list.map((_, i) => i);
    for(let i = order.length - 1; i > 0; i--){ const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if(!order.some((k, i) => k === i || (i && k === order[i - 1] + 1))) return order;
  }
  return list.map((_, i) => (i + 3) % list.length);
}
function vocabPractice(){
  const c = lesson();
  const gaps = c.games.fruit.filter(x => !/^e\.g\./.test(x.answer)).slice(0, 8);
  const colls = c.games.whack.slice(0, 6);
  const order = mixed(c.vocab);                 // the meanings' order, a-j
  const stressWords = c.vocab.filter(w => w.syl.length > 1);
  return { c, gaps, colls, order, stressWords };
}
function vocabReferencePage(){
  const c = lesson();
  return `
    <div class="ip-page">
      ${head('Vocabulary', c.title)}
      <table class="ip-table ip-vocab">
        <thead><tr><th>Word</th><th>Say it</th><th>Meaning</th><th>Example</th></tr></thead>
        <tbody>${c.vocab.map(w => `
          <tr><td><b>${esc(w.word)}</b><span class="ip-form">${esc(w.form)}</span></td>
            <td><span class="ip-ipa">${esc(w.ipa)}</span><span class="ip-syl">${esc(stressedText(w))}</span></td>
            <td>${esc(w.meaning)}</td><td>${markWord(w.example, w.word)}</td></tr>`).join('')}
        </tbody>
      </table>
      <div class="ip-box"><p class="ip-box-title">Words that go together</p>
        <p class="ip-colls">${c.vocab.map(w => w.collocations.map(esc).join(', ')).join(' &middot; ')}</p></div>
    </div>`;
}
// The two practice pages. `first`: they start the printout (no page
// break before them).
function vocabPracticePages(first){
  const { c, gaps, colls, order, stressWords } = vocabPractice();
  // A-Z, so the box doesn't give the answers away in order.
  const box = [...new Set(gaps.map(x => x.answer))].sort((x, y) => x.localeCompare(y));
  const gapText = (p) => esc(gapPlain(p)).replace(/_{2,}/, '<span class="ip-gap"></span>');
  const collText = (p) => esc(collPlain(p)).replace(/(\S+) \/ (\S+)/, '<b>$1 / $2</b>');
  return `
    <div class="ip-page${first ? '' : ' ip-break'}">
      ${head('Vocabulary practice', c.title)}
      <h2 class="ip-h2">1. Match the word to its meaning</h2>
      <div class="ip-match">
        <ol class="ip-match-words">${c.vocab.map(w => `<li><b>${esc(w.word)}</b><i></i></li>`).join('')}</ol>
        <ol class="ip-match-means">${order.map((k, i) => `<li><span>${ABC[i]}</span>${esc(c.vocab[k].meaning)}</li>`).join('')}</ol>
      </div>
      <h2 class="ip-h2">2. Complete the sentences</h2>
      <p class="ip-wordbox">${box.map(esc).join(' &nbsp;&middot;&nbsp; ')}</p>
      <ol class="ip-list">${gaps.map(g => `<li>${gapText(g.prompt)}</li>`).join('')}</ol>
    </div>
    <div class="ip-page ip-break">
      ${head('Vocabulary practice', `${c.title} (continued)`, { name: false })}
      <h2 class="ip-h2">3. Circle the correct word</h2>
      <ol class="ip-list">${colls.map(g => `<li>${collText(g.prompt)}</li>`).join('')}</ol>
      <h2 class="ip-h2">4. Say the words. Circle the syllable with the stress.</h2>
      <ol class="ip-stress">${stressWords.map(w => `<li>${w.syl.map(x => `<span>${esc(x)}</span>`).join('')}</li>`).join('')}</ol>
      <h2 class="ip-h2">5. Your turn: answer each question. Use a word from this lesson and say why.</h2>
      <ol class="ip-list ip-yours">${c.part1.map(set => set.questions[1]).map(qq => `<li>${esc(qq)}${lines(2)}</li>`).join('')}</ol>
    </div>`;
}
function printVocab(){ printActivity(vocabReferencePage() + vocabPracticePages(false)); }
function printPractice(){ printActivity(vocabPracticePages(true)); }
function printVocabAnswers(){
  const { c, gaps, colls, order, stressWords } = vocabPractice();
  const letterOf = (wi) => ABC[order.indexOf(wi)];
  printActivity(`
    <div class="ip-page">
      ${head('Vocabulary practice: answers', `${c.title} (for the teacher)`, { name: false })}
      <div class="ip-key">
        <section><h2 class="ip-h2">1. Match the word to its meaning</h2>
          <ol class="ip-list ip-key-cols">${c.vocab.map((w, i) => `<li>${esc(w.word)}: <b>${letterOf(i)}</b></li>`).join('')}</ol></section>
        <section><h2 class="ip-h2">2. Complete the sentences</h2>
          <ol class="ip-list ip-key-cols">${gaps.map(g => `<li><b>${esc(g.answer)}</b></li>`).join('')}</ol></section>
        <section><h2 class="ip-h2">3. Circle the correct word</h2>
          <ol class="ip-list">${colls.map(g => `<li><b>${esc(g.answer)}</b></li>`).join('')}</ol></section>
        <section><h2 class="ip-h2">4. Stress</h2>
          <ol class="ip-list ip-key-cols">${stressWords.map(w => `<li>${esc(stressedText(w))}</li>`).join('')}</ol></section>
        <section><h2 class="ip-h2">5. Your turn</h2>
          <p>Answers will vary. Check each one uses a word from the lesson correctly, with a reason (because...).</p></section>
      </div>
    </div>`);
}

function printTips(){
  const c = lesson();
  printActivity(`
    <div class="ip-page">
      ${head('Speaking tips and phrases', c.title)}
      ${AREBOX}
      <div class="ip-tips">${c.tips.map((t, i) => `
        <div class="ip-tip">
          <p class="ip-tip-title">${i + 1}. ${esc(t.title)}</p>
          <p class="ip-tip-text">${esc(t.text)}</p>
          <p class="ip-tip-phrases">${t.phrases.map(esc).join(' &middot; ')}</p>
          <p class="ip-tip-q">Q: ${esc(t.example.q)}</p>
          <p class="ip-tip-weak"><span>Too short</span>${esc(t.example.weak)}</p>
          <p class="ip-tip-better"><span>Better</span>${esc(t.example.better)}</p>
        </div>`).join('')}
      </div>
    </div>`);
}

// Parts 1 and 3: a page for each set, so one set can be printed
// alone: the questions, the phrases and word bank, then "Level up"
// (a simple phrase and a stronger one) and "Keep talking" (ways to
// make the answer longer), for the students who are ready for more.
function printSupport(num){
  const c = lesson();
  const sets = c[PART_KEY[num]];
  const part = num === 36 ? 1 : 3;
  const sub = part === 1
    ? 'Part 1: the examiner asks about you. Answer, give a reason, add an example.'
    : 'Part 3: the examiner asks about people and society. Give your opinion, a reason and an example.';
  printActivity(sets.map((s, i) => `
    <div class="ip-page${i ? ' ip-break' : ''}">
      ${head(`Part ${part} support sheet · Set ${LETTERS[i]}: ${s.title}`, sub)}
      ${AREBOX}
      <section class="ip-set">
        <p class="ip-set-title">The questions</p>
        <ol class="ip-qs">${s.questions.map(qq => `<li>${esc(qq)}</li>`).join('')}</ol>
        ${ipGroups(s.phrases)}
        ${ipWords(s.words)}
      </section>
      ${s.levelUp && s.levelUp.length ? `
      <section class="ip-level">
        <div class="ip-level-col">
          <p class="ip-box-title">Level up your language</p>
          <table class="ip-table ip-swap"><thead><tr><th>Instead of...</th><th>Try...</th></tr></thead>
            <tbody>${s.levelUp.map(([a, b]) => `<tr><td>${esc(a)}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</tbody></table>
        </div>
        <div class="ip-level-col">
          <p class="ip-box-title">Keep talking</p>
          <ul class="ip-extend">${s.extend.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      </section>` : ''}
      <div class="ip-box ip-model-box"><p class="ip-box-title">Example answer</p>
        <p><b>${esc(s.model.q)}</b> ${esc(s.model.a)}</p></div>
      <p class="ip-notes-head">My notes</p>${lines(4)}
    </div>`).join(''));
}

// Part 2: a cue card a page, with room for the minute of notes, so one
// card can be printed for a pair or a group.
const cueCard = (s, i) => `
  <div class="ip-cue">
    <p class="ip-cue-tag">Part 2 &middot; Card ${LETTERS[i]}</p>
    <p class="ip-cue-topic">${esc(s.topic)}</p>
    <p class="ip-cue-say">You should say:</p>
    <ul>${s.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
    <p class="ip-cue-explain">${esc(s.explain)}</p>
  </div>`;
const cuePage = (s, i, first) => `
  <div class="ip-page${first ? '' : ' ip-break'}">
    <p class="ip-cut">${eyebrow()} &middot; Part 2 &middot; you have 1 minute to make notes, then speak for 1 to 2 minutes</p>
    ${cueCard(s, i)}
    <p class="ip-notes-title">My notes: two or three key words for each point</p>
    <div class="ip-cue-notes">${[...s.points, s.explain.replace(/^and /, '').replace(/\.$/, '')].map(p => `
      <div class="ip-cue-note"><p>${esc(p.charAt(0).toUpperCase() + p.slice(1))}</p></div>`).join('')}
    </div>
    <p class="ip-words ip-cue-words"><b>Useful words:</b> ${s.words.map(esc).join(' &middot; ')}</p>
  </div>`;
function printCards(only){
  const c = lesson();
  const which = only == null ? c.part2.map((_, i) => i) : [only];
  printActivity(which.map((i, k) => cuePage(c.part2[i], i, k === 0)).join(''));
}
function printPart2(){
  const c = lesson();
  printActivity(c.part2.map((s, i) => `
    <div class="ip-page${i ? ' ip-break' : ''}">
      ${head(`Part 2 planning sheet · Card ${LETTERS[i]}`, 'You have 1 minute to make notes. Write two or three key words for each point, then speak for 2 minutes.')}
      <section class="ip-set ip-p2">
        <p class="ip-set-title">${esc(s.topic)}</p>
        <table class="ip-table ip-planner"><tbody>${s.plan.map(p => {
          const [k, ...rest] = p.split(': ');
          return `<tr><td class="ip-plan-k">${esc(k)}</td><td><span class="ip-frame">${esc(rest.join(': '))}</span><div class="ip-line"></div><div class="ip-line"></div></td></tr>`;
        }).join('')}</tbody></table>
        ${ipGroups(s.phrases)}
        ${ipWords(s.words)}
      </section>
      <div class="ip-box ip-model-box"><p class="ip-box-title">Then the examiner may ask</p>
        <ul class="ip-extend">${s.followUps.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>
    </div>`).join(''));
}

el('ieltsPlanPrintBtn').addEventListener('click', printPlan);
el('ieltsVocabPrintBtn').addEventListener('click', printVocab);
el('ieltsPracticePrintBtn').addEventListener('click', printPractice);
el('ieltsVocabAnswersPrintBtn').addEventListener('click', printVocabAnswers);
el('ieltsTipsPrintBtn').addEventListener('click', printTips);
el('ieltsP1PrintBtn').addEventListener('click', () => printSupport(36));
el('ieltsCardsPrintBtn').addEventListener('click', () => printCards());
el('ieltsCardPrintBtn').addEventListener('click', () => printCards(state.ieltsSet[37] || 0));
[0, 1, 2].forEach(i => el(`ieltsCard${i}PrintBtn`).addEventListener('click', () => printCards(i)));
el('ieltsP2PrintBtn').addEventListener('click', printPart2);
el('ieltsP3PrintBtn').addEventListener('click', () => printSupport(38));

// For js/printables.js: every IELTS handout, in track order.
export const IELTS_PRINTABLES = [
  { stage: 33, name: 'Aims', items: [
    { btn: 'ieltsPlanPrintBtn', title: 'Lesson plan', what: 'The aims and every stage with what happens and a time, for you.', pages: '1 page' }
  ] },
  { stage: 34, name: 'Vocabulary', items: [
    { btn: 'ieltsVocabPrintBtn', title: 'Vocabulary handout', what: 'The ten words (form, pronunciation, meaning, example), then two pages of practice: matching, gap fill, collocations, stress and your turn.', pages: '3 pages' }
  ] },
  { stage: IELTS_PRACTICE, name: 'Practice questions', items: [
    { btn: 'ieltsPracticePrintBtn', title: 'Practice worksheet', what: 'Just the two practice pages of the vocabulary handout, the same exercises as on the board.', pages: '2 pages' },
    { btn: 'ieltsVocabAnswersPrintBtn', title: 'Practice answers', what: 'The answers to every practice exercise, for you.', pages: '1 page' }
  ] },
  { stage: 35, name: 'Speaking tips', items: [
    { btn: 'ieltsTipsPrintBtn', title: 'Tips and phrases', what: 'Every tip with its phrases, and a weak and a better answer.', pages: '1 page' }
  ] },
  { stage: 36, name: 'Part 1', items: [
    { btn: 'ieltsP1PrintBtn', title: 'Part 1 support sheet', what: 'A page for each set: the questions, phrases, a word bank, Level up and Keep talking for stronger students, an example answer and space for notes.', pages: '3 pages' }
  ] },
  { stage: 37, name: 'Part 2', items: [
    { btn: 'ieltsCardsPrintBtn', title: 'Cue cards (all three)', what: 'A card a page, with boxes for the minute of notes.', pages: '3 pages' },
    { btn: 'ieltsCard0PrintBtn', title: 'Cue card A', what: 'Just card A, with its notes boxes.', pages: '1 page' },
    { btn: 'ieltsCard1PrintBtn', title: 'Cue card B', what: 'Just card B, with its notes boxes.', pages: '1 page' },
    { btn: 'ieltsCard2PrintBtn', title: 'Cue card C', what: 'Just card C, with its notes boxes.', pages: '1 page' },
    { btn: 'ieltsP2PrintBtn', title: 'Part 2 planning sheet', what: 'A page for each card: a note frame for each point, phrases, a word bank and the follow-up questions.', pages: '3 pages' }
  ] },
  { stage: 38, name: 'Part 3', items: [
    { btn: 'ieltsP3PrintBtn', title: 'Part 3 support sheet', what: 'A page for each set of discussion questions: phrases, a word bank, Level up and Keep talking, an example answer and space for notes.', pages: '3 pages' }
  ] },
  ...IELTS_EXTRA_PRINTABLES
];
