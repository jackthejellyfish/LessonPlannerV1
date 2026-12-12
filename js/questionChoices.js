/* =========================================================
   MULTIPLE-CHOICE VERSIONS OF THE GAME QUESTIONS
   Feedback 2026-11-20: mix some multiple-choice questions in with the
   open ones. Every game's question bank is plain {prompt, answer}, so
   rather than hand-write options for ~1000 questions, the options are
   built from the question itself, by its shape:
   - "Which is correct? '... in / on ...'": the two words either side
     of the slash;
   - "In or on? '...'": the two words in the prompt;
   - "Is this correct? '...'": Yes / No (the full answer is shown after);
   - "Put the words in order: ...": the right sentence and two wrong
     orders of the same words;
   - anything else with a short answer: the answer and two other
     answers from the same game's bank.
   Open questions ("e.g. ..." answers, Spin the Wheel) are never
   multiple choice. buildChoices() returns null whenever it can't make
   a fair set of options, and the question is then asked the usual way.
========================================================= */
import { pictureFor } from './questionPictures.js';
import { shuffle, showQuestionModal, escapeHtml, seededRandom } from './utils.js';
import { markAsked, homeBank } from './questionDeck.js';
import { getCurrentLesson } from './lessons.js';
import { questionMode, askOwnQuestion } from './questionMode.js';

const norm = (t) => String(t).toLowerCase().replace(/[’`]/g, "'").replace(/[.,!?;:"]/g, '').replace(/\s+/g, ' ').trim();
// The answer without a teacher's note in brackets: "Pizza is better
// than salad. (or the other way round!)" -> "Pizza is better than salad."
const stripNote = (t) => String(t).replace(/\s*\([^)]*\)\s*$/, '').trim();
const words = (t) => String(t).trim().split(/\s+/);

// The quoted sentence inside a prompt, if any (straight or curly quotes;
// an apostrophe inside a word is not a quote).
function quoted(prompt){
  const m = prompt.match(/['‘"“](.+)['’"”]\s*$/);
  return m ? m[1] : null;
}

// Words that can't end an option: "the most / the tallest" was cut
// after "most" ("the tallest / the most tall boy"), so take one more.
// Same for "to" / "don't" ("choose / to choose the music" gave "to").
const DANGLING = new Set(['the', 'a', 'an', 'most', 'more', 'very', 'to', "don't", "doesn't", "didn't", 'not']);
function slashChoices(prompt, answer){
  const q = quoted(prompt);
  if(!q || q.split(' / ').length !== 2) return null;
  const [before, after] = q.split(' / ');
  const n = words(answer).length;
  const clean = (t) => t.replace(/^[^\w'’]+|[^\w'’]+$/g, '');
  const a = norm(answer);
  const bw = words(before), aw = words(after);
  let right = null, wrong = null;
  if(norm(clean(bw.slice(-n).join(' '))) === a){
    right = clean(bw.slice(-n).join(' '));
    let k = Math.min(n, aw.length);
    while(k < aw.length && DANGLING.has(norm(aw[k - 1]))) k++;
    wrong = clean(aw.slice(0, k).join(' '));
  } else if(norm(clean(aw.slice(0, n).join(' '))) === a){
    right = clean(aw.slice(0, n).join(' '));
    wrong = clean(bw.slice(-Math.min(n, bw.length)).join(' '));
  }
  if(!right || !wrong || norm(right) === norm(wrong)) return null;
  return [right, wrong];
}

function orChoices(prompt, answer){
  const m = prompt.match(/^([\w'’-]+) or ([\w'’-]+)\?/i);
  if(!m) return null;
  const opts = [m[1].toLowerCase(), m[2].toLowerCase()];
  const a = norm(answer);
  if(!opts.includes(a)) return null;
  // Same case as the answer, or a capital letter gives it away
  // ("It" against "they" in "It or they? '___ tasted sweet.'").
  const other = opts.find(o => o !== a);
  return [answer, /^[A-Z]/.test(answer) ? other.charAt(0).toUpperCase() + other.slice(1) : other];
}

function yesNoChoices(answer){
  const a = norm(answer);
  if(a.startsWith('yes')) return ['Yes, it’s correct', 'No, it’s wrong'];
  if(a.startsWith('no')) return ['No, it’s wrong', 'Yes, it’s correct'];
  return null;
}

// Two wrong orders of the answer. The prompt's own chunks ("visited /
// we / the petting zoo") are swapped, so a wrong option never splits a
// chunk the question kept together, and words keep the case the prompt
// gives them (so "Rosa" stays capitalised and "leaves" doesn't).
function wordOrderChoices(prompt, answer){
  const sentence = stripNote(answer);
  const end = (sentence.match(/[.?!]$/) || [''])[0];
  const body = sentence.replace(/[.?!]$/, '').trim();
  const chunks = prompt.slice(prompt.indexOf(':') + 1).split(' / ').map(c => c.trim()).filter(c => /\w/.test(c));
  // Put the chunks in the answer's order, matching longest first.
  const target = norm(body);
  const order = [];
  const left = chunks.slice();
  let pos = 0;
  while(pos < target.length && left.length){
    const fits = left.filter(c => target.startsWith(norm(c), pos) &&
      (pos + norm(c).length === target.length || target[pos + norm(c).length] === ' '));
    if(!fits.length) break;
    const c = fits.sort((x, y) => norm(y).length - norm(x).length)[0];
    order.push(c);
    left.splice(left.indexOf(c), 1);
    pos += norm(c).length + 1;
  }
  const parts = (order.length === chunks.length && !left.length) ? order : null;
  if(!parts || parts.length < 3) return null;
  const say = (arr) => {
    const t = arr.join(' ');
    return t.charAt(0).toUpperCase() + t.slice(1) + end;
  };
  const right = sentence.replace(/\s+/g, ' ');
  // Swaps of two chunks: neighbours first (the most tempting mistakes),
  // then any two. Never the two either side of "and" / "or": "juice and
  // soup" for "soup and juice" is just as right.
  const both = (i) => /^(and|or)$/i.test(parts[i] || '');
  const swaps = [];
  for(let i = 0; i < parts.length; i++) for(let j = i + 1; j < parts.length; j++){
    if(j === i + 2 && both(i + 1)) continue;
    swaps.push([i, j]);
  }
  const ordered = shuffle(swaps.filter(([i, j]) => j === i + 1)).concat(shuffle(swaps.filter(([i, j]) => j !== i + 1)));
  // Nor one that just turns it into a question ("Is Everest the tallest
  // mountain..."): a helping verb moved to the front.
  const AUX = /^(is|are|was|were|am|will|can|do|does|did|have|has|should|would)$/i;
  const wrong = new Set();
  for(const [i, j] of ordered){
    const arr = parts.slice();
    [arr[i], arr[j]] = [arr[j], arr[i]];
    if(AUX.test(arr[0]) && !AUX.test(parts[0])) continue;
    const t = say(arr);
    if(norm(t) !== norm(right)) wrong.add(t);
    if(wrong.size === 3) break;
  }
  if(!wrong.size) return null;
  return [right, ...wrong];
}

// Other answers from the same bank that look like this one (similar
// length), so the wrong options aren't obviously wrong by shape alone.
function bankChoices(q, bank){
  const answer = stripNote(q.answer);
  if(words(answer).length > 7) return null;
  const n = words(answer).length;
  const seen = new Set([norm(answer)]);
  const pool = [];
  for(const other of shuffle(bank)){
    if(other === q) continue;
    const a = stripNote(other.answer);
    if(/^e\.g\./i.test(a) || /—|–/.test(a)) continue;
    if(Math.abs(words(a).length - n) > 2) continue;
    if(seen.has(norm(a))) continue;
    seen.add(norm(a));
    pool.push(a);
    if(pool.length === 3) break;
  }
  if(!pool.length) return null;
  return [answer, ...pool];
}

/* ---- Four options where it's safe (feedback 2026-12-02: "lots of
   questions have only two options; make it four when possible") ----
   "Which is correct? 'a / b'" and "X or Y?" questions come with one
   right and one wrong option. These add up to two more wrong ones, but
   only kinds that are wrong in ANY sentence (so the app never marks a
   right answer wrong):
   - a word from a small family gets other members that can't fit:
     in / on -> at, to; have / has -> is, are; some / any -> lots, every;
   - a comparative gets "more taller", a superlative "the most hottest";
   - a modal + verb gets "will seeing" / "will to see";
   - have / has + participle gets the other auxiliary ("has seen" when
     the right one is "have seen": the subject only agrees with one).
   "Is this correct?" stays Yes / No. */
const FAMILIES = [
  [['in', 'on', 'at'], ['at', 'to', 'in']],
  [['have', 'has'], ['is', 'are']],
  [["haven't", "hasn't"], ["isn't", "aren't"]],
  [['is', 'are'], ['be', 'am']],
  [['was', 'were'], ['be', 'been']],
  [['some', 'any'], ['lots', 'every']],
  [['will', "won't"], ['wills', 'will to']],
  [['should', "shouldn't"], ['shoulds', 'should to']],
  [['it', 'they'], ['he', 'she']],
  [['want', 'wants'], ['wanting', 'to want']],
  [['do', 'does', 'did'], ['done', 'doing']],
  [['taste', 'tasted', 'tastes'], ['tasting']]
];
const IRREGULAR = { worse: ['more worse', 'worser'], better: ['more better', 'gooder'], 'the worst': ['the most worst', 'the worstest'] };
const MODALS = new Set(['will', 'should', "shouldn't", "won't", 'can', "can't", 'must', 'did', 'does', 'do', "don't", "doesn't", "didn't", 'would']);
const asCase = (model, t) => /^[A-Z]/.test(model) ? t.charAt(0).toUpperCase() + t.slice(1) : t;
function extraWrong(right, wrong){
  const r = norm(right), w = norm(wrong);
  const out = [];
  for(const [fam, extra] of FAMILIES){
    if(fam.includes(r) && fam.includes(w)) out.push(...extra.filter(e => e !== r && e !== w).map(e => asCase(right, e)));
  }
  let m;
  // Only a real comparative pair: "taller / more tall", "hotter / hoter"
  // (not "bitter / sweet": "more bitter" is fine English).
  const sameWord = (a, b) => a.slice(0, 3) === b.replace(/^(more|most|the most|the) /, '').slice(0, 3);
  if(!out.length && /^[a-z]+er$/.test(r) && (/^more /.test(w) || /er$/.test(w)) && sameWord(r, w)) out.push(`more ${right}`);
  if(!out.length && IRREGULAR[r]) out.push(...IRREGULAR[r]);
  if(!out.length && (m = r.match(/^the ([a-z]+est)$/)) && /^the /.test(w) && sameWord(m[1], w)) out.push(`the most ${m[1]}`);
  if(!out.length && r === 'the best') out.push('the most best', 'the bestest');
  if(!out.length && (m = r.match(/^more ([a-z]+)$/)) && /er$/.test(w) && sameWord(m[1], w)) out.push(`more ${wrong}`);
  if(!out.length && (m = right.match(/^(\S+) ([a-z]+)$/)) && MODALS.has(norm(m[1])) && m[2] !== 'not'){
    const ing = m[2].endsWith('e') && !m[2].endsWith('ee') ? m[2].slice(0, -1) + 'ing' : m[2] + 'ing';
    out.push(`${m[1]} ${ing}`, `${m[1]} to ${m[2]}`);
  }
  if(!out.length && (m = right.match(/^(have|has|Have|Has) ([a-z]+)$/))){
    const other = /^h/.test(m[1]) ? (m[1] === 'have' ? 'has' : 'have') : (m[1] === 'Have' ? 'Has' : 'Have');
    out.push(`${other} ${m[2]}`);
  }
  const seen = new Set([r, w]);
  return out.filter(t => { const k = norm(t); if(seen.has(k)) return false; seen.add(k); return true; }).slice(0, 2);
}

// Returns { correct, options } with the options in a random order, or
// null if this question should stay open-ended.
export function buildChoices(q, bank){
  if(!q || !q.answer || /^e\.g\./i.test(q.answer.trim())) return null;
  // A question can carry its own options (right one first) where the
  // automatic ones would come out wrong.
  if(Array.isArray(q.choices) && q.choices.length >= 2) return { correct: q.choices[0], options: shuffle(q.choices) };
  const p = q.prompt;
  let set = null;
  if(/^which is correct\?/i.test(p)) set = slashChoices(p, q.answer);
  else if(/^is this correct\?/i.test(p)) set = yesNoChoices(q.answer);
  else if(/^put the words in order/i.test(p)) set = wordOrderChoices(p, q.answer);
  else set = orChoices(p, q.answer);
  if(!set && !/^(is this|which is) correct\?/i.test(p) && !/^put the words/i.test(p)) set = bankChoices(q, bank);
  if(!set || set.length < 2) return null;
  if(set.length === 2 && !/^is this correct\?/i.test(p)) set = set.concat(extraWrong(set[0], set[1]));
  // An "a / b" pair still short of four: "Neither" and "Both" are always
  // wrong there (each question has exactly one right option).
  if(/^which is correct\?/i.test(p)) for(const t of ['Neither is correct', 'Both are correct']) if(set.length < 4) set = set.concat(t);
  // "Neither" / "Both" go last, the way a quiz sets them out.
  const last = set.filter(t => /^(Neither|Both) /.test(t));
  return { correct: set[0], options: shuffle(set.filter(t => !last.includes(t))).concat(last) };
}

/* ---- The question, laid out (feedback 2026-12-02: "the question type
   is all squished together with the question") ----
   "Which is correct? 'Today is the hottest / the hotest day.'" becomes
   a small label (the KIND: "Which is correct?") over the part to read,
   with its quotes taken off, the two options marked, a gap drawn as a
   line, word-order chunks as separate tiles and a trailing hint in
   brackets ("(read)") on its own line. A prompt with no instruction in
   front ("What is the comparative of 'tall'?") is shown whole. */
const QUOTE_OPEN = /^['‘"“]/;

/* Word-order chunks, properly jumbled (2026-12-12: "some of the jumble
   questions are not jumbled"). The banks were written by hand, and some
   were already in the right order ("a bus / is / slower / than / a
   train") or only had the first two chunks swapped. Now the chunks are
   put in the answer's order and then mixed from a seed (the answer), so
   a question always shows the same jumble, and a good one: the first
   chunk is never first, and at least 40% of the pairs (two for three
   chunks) are out of order. A closing "?" stays at the end. */
export function jumbleChunks(chunks, answer){
  const tail = chunks.length > 2 && /^[?.!]$/.test(chunks[chunks.length - 1]) ? [chunks[chunks.length - 1]] : [];
  const items = tail.length ? chunks.slice(0, -1) : chunks.slice();
  if(items.length < 2) return chunks.slice();
  // Each chunk's place in the answer (the same chunk twice, like "do",
  // takes the earliest free place), so the start order never matters
  // and a repeated chunk can't make a jumble look better than it is.
  const aw = norm(stripNote(answer)).split(' ');
  const placesOf = (list) => {
    const used = new Set();
    return list.map(c => {
      const cw = norm(c).split(' ');
      for(let i = 0; i + cw.length <= aw.length; i++){
        if(!used.has(i) && cw.every((w, k) => aw[i + k] === w)){ used.add(i); return i; }
      }
      return 1e9;
    });
  };
  const at = placesOf(items);
  const canon = items.map((_, i) => i).sort((a, b) => at[a] - at[b]).map(i => items[i]);
  const n = canon.length, maxInv = n * (n - 1) / 2;
  const need = n === 2 ? 1 : Math.max(2, Math.ceil(maxInv * 0.4));
  const rand = seededRandom(`jumble:${norm(answer)}`);
  let best = canon.slice().reverse(), bestScore = -1;
  for(let t = 0; t < 120; t++){
    const cand = shuffle(canon, rand);
    const pos = placesOf(cand);
    let inv = 0;
    for(let i = 0; i < n; i++) for(let j = i + 1; j < n; j++) if(pos[i] > pos[j]) inv++;
    const firstMoved = pos[0] !== Math.min(...pos);
    if(inv >= need && firstMoved && inv < maxInv){ best = cand; break; }
    const score = inv + (firstMoved ? n : 0);
    if(score > bestScore){ best = cand; bestScore = score; }
  }
  return best.concat(tail);
}
export function promptParts(q){
  let p = String(q.prompt || '').trim();
  let kind = '', body = p, hint = '';
  let m = p.match(/^(.{2,70}?[?:])\s+(['‘"“].*)$/);
  if(m && !QUOTE_OPEN.test(m[1])){ kind = m[1]; body = m[2]; }
  else if((m = p.match(/^([^?'‘"“]{2,60}:)\s+(.+)$/))){ kind = m[1]; body = m[2]; }
  // A hint in brackets at the end: "(read)", "(it's irregular!)".
  const h = body.match(/^(.*\S)\s+(\([^()]*\))$/);
  if(h){ body = h[1]; hint = h[2]; }
  const unq = body.match(/^['‘"“](.*)['’"”]$/);
  if(kind && unq) body = unq[1];
  kind = kind.replace(/:$/, '');
  let html;
  if(/^put the words in order/i.test(kind)){
    html = jumbleChunks(body.split(' / ').map(c => c.trim()), q.answer).map(c => `<span class="q-chip">${escapeHtml(c)}</span>`).join(' ');
  } else {
    html = escapeHtml(body);
    // Mark the two options of "a / b".
    const pair = /^which is correct\?/i.test(kind) ? slashChoices(p, q.answer) : null;
    const at = body.indexOf(' / ');
    if(pair && at > 0 && body.indexOf(' / ', at + 1) === -1){
      const before = body.slice(0, at), after = body.slice(at + 3);
      const a = pair.find(o => before.endsWith(o)), b = pair.find(o => o !== a && after.startsWith(o));
      if(a && b){
        html = escapeHtml(before.slice(0, before.length - a.length)) +
          `<span class="q-opt">${escapeHtml(a)}</span><span class="q-slash">/</span><span class="q-opt">${escapeHtml(b)}</span>` +
          escapeHtml(after.slice(b.length));
      }
    }
    html = html.replace(/_{2,}/g, '<span class="q-gap"></span>');
  }
  return { kind, html, hint };
}

// The speaking task under the answer. It used to be "Now make a sentence
// using <answer>" every time, which read badly after "Yes - that's
// correct!" or a whole sentence (feedback 2026-12-02). Now it suits the
// question:
// - a word or short phrase: make a sentence using it (as before);
// - two forms ("prettier / the prettiest"): a sentence with each;
// - "Is this correct?" answered No: say the corrected sentence;
// - an answer that is a question: ask a partner for real;
// - anything else (Yes, whole sentences): a speaking question from the
//   lesson's own `followUps` (js/lessons.js), taken in turn so a game
//   doesn't repeat one until it has used them all.
// Since 2026-12-02 it is its own step, after the answer ("show the
// answer, THEN bring up 'make a sentence with ___', then continue to the
// game"): { title, html } where html is the big line (already escaped),
// or null for no follow-up.
const isShort = (t) => words(t).length <= 3 && !/[.?!,;:—–]/.test(t);
let followupTurn = Math.floor(Math.random() * 6);
const fuWord = (t) => `<span class="fu-word">${escapeHtml(t)}</span>`;
export function followupFor(q){
  const answer = stripNote(String(q.answer || '')).trim();
  if(!answer || /^e\.g\./i.test(answer)) return null;
  const p = String(q.prompt || '');
  if(/^is this correct\?/i.test(p) && /^no\b/i.test(answer)){
    const fixed = answer.match(/['‘"“](.+)['’"”]/);
    return { title: 'Now everyone say the correct sentence together', html: escapeHtml(fixed ? fixed[1] : answer.replace(/^no\W*/i, '')) };
  }
  if(/\?$/.test(answer)) return { title: 'Now ask your partner. Can they answer it?', html: escapeHtml(answer) };
  // "'ll / will" is one word written two ways: practise the full one.
  const parts = answer.split(' / ').filter(t => !/^['’]/.test(t));
  if(parts.length === 2 && parts.every(isShort)) {
    return { title: 'Now make two sentences, one with each', html: `${fuWord(parts[0])} <span class="fu-and">and</span> ${fuWord(parts[1])}` };
  }
  if(parts.length === 1 && isShort(parts[0]) && !/^(yes|no)\b/i.test(answer)) {
    return { title: 'Now make a sentence with', html: fuWord(parts[0]) };
  }
  const pool = getCurrentLesson().followUps || [];
  if(!pool.length) return null;
  return { title: 'Now talk about it', html: escapeHtml(pool[followupTurn++ % pool.length]) };
}

// Every team game asks its turn question through this. Every other turn
// (the 2nd, 4th, ...) is multiple choice when the question allows it, so
// a game always mixes the two, and a game's first question is always
// the open kind.
// `label` is an optional line above the question (Whack-a-Jelly uses it
// for "Lane 2 of 4": one question per student before the team plays).
// A question borrowed from another game's bank (js/questionDeck.js) takes
// its wrong options from that bank, where the answers look like its own.
// The teacher can swap the lesson's questions for their own, or for
// none (js/questionMode.js): then nothing is asked from the bank.
export function askTeamQuestion(q, bank, turnIndex, { label = '' } = {}){
  const m = questionMode();
  if(m === 'none') return Promise.resolve(true);
  if(m === 'own') return askOwnQuestion(label);
  markAsked(q);
  const choices = turnIndex % 2 === 1 ? buildChoices(q, homeBank(q) || bank) : null;
  const parts = promptParts(q);
  if(!choices) hideOptionsInLabel(parts);
  parts.pic = questionPicture(q, choices);
  return showQuestionModal(parts, q.answer, { followup: followupFor(q), choices, label });
}

// A picture of what the question names (js/questionPictures.js), when
// there is one. Nothing named in an option is drawn: the picture would
// point at that option.
export function questionPicture(q, choices = null){
  const p = String(q.prompt || '');
  const opts = (/^which is correct\?/i.test(p) && slashChoices(p, q.answer)) || [];
  // Each side of an "a / b" choice, out to the punctuation round it
  // ("drink hot tea / eat cold ice cream"), however the options split.
  const sides = /^put the words in order/i.test(p) ? [] : [...p.matchAll(/([^,.;:'‘’"“”?!]*) \/ ([^,.;:'‘’"“”?!]*)/g)].flatMap(m => [m[1], m[2]]);
  return pictureFor(q, opts.concat(sides, choices ? choices.options : []));
}

// An open question doesn't show its two options (feedback 2026-12-05:
// "Are there ___ mushrooms?" under a "Some or any?" label had the answer
// on the screen). A gap question labelled "X or Y?" is asked as "Fill the
// gap"; the multiple-choice turns still offer X and Y as answer buttons.
// Without a gap ("Countable or uncountable? 'rice'") the label IS the
// question, so it stays.
export function hideOptionsInLabel(parts){
  if(/^[\w'’-]+ or [\w'’-]+\?$/i.test(parts.kind) && parts.html.includes('q-gap')) parts.kind = 'Fill the gap';
  return parts;
}
