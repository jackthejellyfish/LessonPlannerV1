/* =========================================================
   IELTS CLASS ACTIVITIES (stages 44-47, added 2026-12-11)
   "IELTS needs role play cards. Come up with three new sections for
   the IELTS section: try some different ideas that are well suited
   for IELTS but are still fun and interesting." They come after Part 3
   in the IELTS track (js/track.js), before the games:
   44 Don't Say It!   a Part 1 question and the words you may not say:
                      answer it another way (examiners reward
                      paraphrase). Team points, a 30-second timer.
   45 Opinion Line    a Part 3 statement; the class votes on a line
                      from Strongly disagree to Strongly agree, says
                      why, then argues the other side.
   46 Be the Examiner four answers at bands 4-7: the class guesses the
                      band, then sees it, what was good and what to fix.
   47 Mock test       role-play cards: an examiner and a candidate act
                      out the whole test (Parts 1-3, then feedback).
                      Test A asks the first set of each part, test B
                      the second, so pairs swap roles and questions.
   Content: the band's paraphrase, opinions, opinionPhrases and
   examiner lists (js/content/ielts<Theme>.js), and the exam's parts.
   Every page has a printout; js/stages/ielts.js lists them with its
   own (IELTS_PRINTABLES) and sends its pages here (renderIeltsExtra).
========================================================= */
import { state } from '../state.js';
import { goStep } from '../navigation.js';
import { escapeHtml } from '../utils.js';
import { ieltsContent, ieltsParts } from '../ielts.js';
import { IELTS_SAY, IELTS_OPINION, IELTS_EXAMINER, IELTS_MOCK, IELTS_EXTRA } from '../track.js';
import { printActivity } from './activityPrint.js';
import { startClassTimer } from '../classTimer.js';
import { charById, charSvg } from '../seaCharacters.js';

const el = (id) => document.getElementById(id);
const esc = escapeHtml;
const lesson = () => ieltsContent(state.currentLesson);
const LETTERS = ['A', 'B', 'C', 'D'];
// The Speaking dice's colours, as on the other IELTS pages.
const FACES = [['#E8453C', '#B32D25'], ['#F28C28', '#C0651A'], ['#E5A50A', '#A97803'], ['#2FA866', '#1E7A48'], ['#3A86FF', '#2560C4'], ['#8E5CF5', '#6537C4']];
const face = (i) => `--face:${FACES[i % 6][0]};--face-dark:${FACES[i % 6][1]};`;
const clamp = (v, n) => Math.max(0, Math.min(n - 1, v));

function eyebrow(){
  const p = ieltsParts(state.currentLesson);
  return p ? `IELTS Speaking &middot; ${esc(p.theme.name)} &middot; Band ${esc(p.band.range)}` : 'IELTS Speaking';
}
// A sea character with a speech bubble (the games' cast).
function host(id, say, cls = ''){
  return `<div class="iex-host ${cls}">${charSvg(charById(id), 'iex-char')}<p class="iex-bubble">${say}</p></div>`;
}
function strip(items, active, attr, label){
  return `<ol class="ie-tiles" style="--n:${items.length}" aria-label="${label}">${items.map((t, k) => `
    <li><button class="ie-tile${k === active ? ' active' : ''}" type="button" ${attr}="${k}" style="${face(k)}" aria-current="${k === active}">
      <span class="ie-tile-num">${k + 1}</span><span class="ie-tile-text">${esc(t)}</span></button></li>`).join('')}</ol>`;
}
function setCount(prefix, k, n){
  const c = el(`${prefix}Count`);
  if(c) c.textContent = `${k + 1} / ${n}`;
  const prev = el(`${prefix}PrevSlide`), next = el(`${prefix}NextSlide`);
  if(prev) prev.disabled = k === 0;
  if(next) next.disabled = k === n - 1;
}

/* =========================================================
   44  DON'T SAY IT!
========================================================= */
const TEAM_NAMES = ['Team 1', 'Team 2', 'Team 3', 'Team 4'];
function renderSay(){
  const list = lesson().paraphrase;
  const i = state.ieltsSay = clamp(state.ieltsSay, list.length);
  const p = list[i];
  const shown = state.ieltsSayShown;
  const scores = state.ieltsSayScores;
  el('ieSay').innerHTML = `
    <div class="iex-say-grid">
      <div class="ie-card iex-say-card" style="${face(i)}">
        <div class="ie-q-head">
          <span class="ie-badge">${i + 1}</span>
          <p class="ie-question">${esc(p.q)}</p>
        </div>
        <p class="ie-label iex-gap">Don’t say</p>
        <ul class="iex-banned">${p.banned.map(w => `<li><span>${esc(w)}</span></li>`).join('')}</ul>
        <div class="ie-divider"></div>
        ${shown
          ? `<div class="iex-starts"><p class="ie-label">Good starts</p><ul>${p.starts.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>`
          : `<button class="ie-reveal iex-reveal" type="button" data-starts><span class="ie-reveal-label">Stuck? Show two good starts</span><span class="ie-reveal-tap">tap to show</span></button>`}
      </div>
      <div class="iex-side">
        ${host('puffer', 'Say it <b>another way</b>!')}
        <ol class="iex-rules">
          <li>One student answers for <b>30 seconds</b>.</li>
          <li>Say a red word? <b>Buzz!</b> The next team tries.</li>
          <li>30 seconds with no red words: <b>1 point</b>.</li>
        </ol>
        <button class="btn btn-primary iex-timer" type="button" data-timer="30" data-label="Don’t say it!">Start 30 seconds</button>
        <div class="iex-teams" style="--n:${scores.length}">${scores.map((s, t) => `
          <div class="iex-team" style="${face(t * 2 + 1)}">
            <span class="iex-team-name">${TEAM_NAMES[t]}</span>
            <span class="iex-team-score" data-score="${t}">${s}</span>
            <span class="iex-team-btns">
              <button type="button" class="iex-pt minus" data-pt="${t}" data-d="-1" aria-label="${TEAM_NAMES[t]}: take away a point">&minus;</button>
              <button type="button" class="iex-pt" data-pt="${t}" data-d="1" aria-label="${TEAM_NAMES[t]}: add a point">+1</button>
            </span>
          </div>`).join('')}
        </div>
        <div class="iex-team-count">
          <button type="button" class="btn btn-ghost" data-teams="-1"${scores.length <= 2 ? ' disabled' : ''}>&minus; Team</button>
          <button type="button" class="btn btn-ghost" data-teams="1"${scores.length >= 4 ? ' disabled' : ''}>+ Team</button>
        </div>
      </div>
    </div>
    ${strip(list.map(x => x.q), i, 'data-say', 'The questions')}`;
  setCount('ieSay', i, list.length);
}
function showSay(i){
  state.ieltsSay = clamp(i, lesson().paraphrase.length);
  state.ieltsSayShown = false;
  renderSay();
}
el('ieSay').addEventListener('click', (e) => {
  const q = e.target.closest('[data-say]');
  if(q){ showSay(Number(q.dataset.say)); return; }
  if(e.target.closest('[data-starts]')){ state.ieltsSayShown = true; renderSay(); return; }
  const pt = e.target.closest('[data-pt]');
  if(pt){
    const t = Number(pt.dataset.pt);
    state.ieltsSayScores[t] = Math.max(0, state.ieltsSayScores[t] + Number(pt.dataset.d));
    const s = el('ieSay').querySelector(`[data-score="${t}"]`);
    if(s) s.textContent = state.ieltsSayScores[t];
    return;
  }
  const tc = e.target.closest('[data-teams]');
  if(tc){
    const sc = state.ieltsSayScores;
    if(Number(tc.dataset.teams) > 0 && sc.length < 4) sc.push(0);
    else if(Number(tc.dataset.teams) < 0 && sc.length > 2) sc.pop();
    renderSay();
    return;
  }
  const t = e.target.closest('[data-timer]');
  if(t) startClassTimer(Number(t.dataset.timer), t.dataset.label);
});

/* =========================================================
   45  OPINION LINE
========================================================= */
const SCALE = [['Strongly disagree', '#D93A30'], ['Disagree', '#F28C28'], ['Not sure', '#8A94A6'], ['Agree', '#3FAE5A'], ['Strongly agree', '#1E8A47']];
const OP_VIEWS = [['say', 'Phrases'], ['for', 'Ideas for'], ['against', 'Ideas against'], ['switch', 'Switch sides!']];
const votesFor = (i) => (state.ieltsVotes[i] ||= [0, 0, 0, 0, 0]);
function renderOpinion(){
  const c = lesson();
  const list = c.opinions;
  const i = state.ieltsOpinion = clamp(state.ieltsOpinion, list.length);
  const o = list[i];
  const view = OP_VIEWS.some(([k]) => k === state.ieltsOpinionView) ? state.ieltsOpinionView : 'say';
  const votes = votesFor(i);
  const total = votes.reduce((a, b) => a + b, 0);
  const top = Math.max(...votes);
  let body;
  if(view === 'say') body = `<div class="ie-pcols">${c.opinionPhrases.map(g => `
    <div class="ie-pcol"><p class="ie-pcol-head">${esc(g.head)}</p><ul>${g.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>`;
  else if(view === 'switch') body = `
    <div class="iex-switch">
      <p class="iex-switch-big">Now argue the <b>other side</b>!</p>
      <p class="iex-switch-how">Stand at the other end of the line. Give one reason you don’t believe, and make it sound good.</p>
      <button class="btn btn-primary iex-timer" type="button" data-timer="60" data-label="Switch sides!">Start 1 minute</button>
    </div>`;
  else body = `<ul class="iex-ideas ${view}">${o[view].map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  el('ieOpinion').innerHTML = `
    <div class="ie-card iex-statement" style="${face(i + 4)}">
      ${host('seahorse', 'Where do you <b>stand</b>?')}
      <div class="iex-statement-main">
        <p class="ie-label">Statement ${i + 1}</p>
        <p class="iex-statement-text">${esc(o.statement)}</p>
      </div>
    </div>
    <div class="iex-op-grid">
      <div class="ie-card iex-line-card" style="${face(i + 4)}">
        <p class="ie-label">Stand on the line, then tap your place</p>
        <ol class="iex-scale">${SCALE.map(([t, col], k) => `
          <li><button type="button" class="iex-point${total && votes[k] === top ? ' top' : ''}" data-vote="${k}" style="--pc:${col}">
            <span class="iex-point-n">${votes[k]}</span><span class="iex-point-dot"></span><span class="iex-point-t">${t}</span></button></li>`).join('')}
        </ol>
        <div class="iex-line-foot">
          <span class="iex-votes">${total ? `${total} vote${total === 1 ? '' : 's'}` : 'No votes yet'}</span>
          <button type="button" class="btn btn-ghost" data-votes-reset${total ? '' : ' disabled'}>Clear votes</button>
        </div>
      </div>
      <div class="ie-card iex-op-help" style="${face(i + 4)}">
        <div class="ie-views" role="tablist" aria-label="Help with your opinion">
          ${OP_VIEWS.map(([k, t]) => `<button class="ie-view${k === view ? ' active' : ''}" type="button" role="tab" aria-selected="${k === view}" data-opview="${k}">${t}</button>`).join('')}
        </div>
        <div class="ie-view-body">${body}</div>
      </div>
    </div>
    ${strip(list.map(x => x.statement), i, 'data-op', 'The statements')}`;
  setCount('ieOp', i, list.length);
}
function showOpinion(i){
  state.ieltsOpinion = clamp(i, lesson().opinions.length);
  state.ieltsOpinionView = 'say';
  renderOpinion();
}
el('ieOpinion').addEventListener('click', (e) => {
  const s = e.target.closest('[data-op]');
  if(s){ showOpinion(Number(s.dataset.op)); return; }
  const v = e.target.closest('[data-vote]');
  if(v){ votesFor(state.ieltsOpinion)[Number(v.dataset.vote)]++; renderOpinion(); return; }
  if(e.target.closest('[data-votes-reset]')){ state.ieltsVotes[state.ieltsOpinion] = [0, 0, 0, 0, 0]; renderOpinion(); return; }
  const ov = e.target.closest('[data-opview]');
  if(ov){ state.ieltsOpinionView = ov.dataset.opview; renderOpinion(); return; }
  const t = e.target.closest('[data-timer]');
  if(t) startClassTimer(Number(t.dataset.timer), t.dataset.label);
});

/* =========================================================
   46  BE THE EXAMINER
========================================================= */
const BANDS = [4, 5, 6, 7];
function markAnswer(x){
  let html = esc(x.a);
  x.marks.forEach(([phrase, kind]) => {
    const p = esc(phrase);
    const at = html.indexOf(p);
    if(at >= 0) html = `${html.slice(0, at)}<mark class="${kind}">${p}</mark>${html.slice(at + p.length)}`;
  });
  return html;
}
function examScore(list){
  let right = 0, judged = 0;
  list.forEach((x, k) => {
    if(!state.ieltsExamShown.has(k) || state.ieltsExamGuess[k] == null) return;
    judged++;
    if(state.ieltsExamGuess[k] === x.band) right++;
  });
  return { right, judged };
}
function renderExam(){
  const list = lesson().examiner;
  const i = state.ieltsExam = clamp(state.ieltsExam, list.length);
  const x = list[i];
  const shown = state.ieltsExamShown.has(i);
  const guess = state.ieltsExamGuess[i];
  const { right, judged } = examScore(list);
  let verdict = '';
  if(shown){
    const off = guess == null ? null : Math.abs(guess - x.band);
    const line = off == null ? 'No guess this time.' : off === 0 ? 'Spot on! Well judged.' : off === 1 ? `You said ${guess}: very close!` : `You said ${guess}: not this time.`;
    verdict = `
      <div class="iex-verdict${off === 0 ? ' right' : ''}">
        <span class="iex-verdict-band"><small>Band</small>${x.band}</span>
        <p>${line}</p>
      </div>
      <div class="iex-why">
        <div class="iex-why-col good"><p class="ie-label">What’s good</p><ul>${x.good.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
        <div class="iex-why-col fix"><p class="ie-label">Make it better</p><ul>${x.fix.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
      </div>`;
  }
  el('ieExam').innerHTML = `
    <div class="iex-exam-grid">
      <div class="ie-card iex-answer-card" style="${face(i * 2)}">
        <div class="iex-asked">
          ${charSvg(charById('narwhal'), 'iex-char iex-char-sm')}
          <div><p class="ie-label">The examiner asks</p><p class="iex-asked-q">${esc(x.q)}</p></div>
        </div>
        <div class="iex-said">
          ${charSvg(charById('octopus'), 'iex-char')}
          <blockquote class="iex-said-a${shown ? ' marked' : ''}">${shown ? markAnswer(x) : esc(x.a)}</blockquote>
        </div>
      </div>
      <div class="ie-card iex-judge" style="${face(i * 2)}">
        <p class="ie-label">You are the examiner: what band is it?</p>
        <div class="iex-bands">${BANDS.map(b => `
          <button type="button" class="iex-band${guess === b ? ' picked' : ''}${shown && b === x.band ? ' answer' : ''}" data-guess="${b}"${shown ? ' disabled' : ''} aria-pressed="${guess === b}">${b}</button>`).join('')}
        </div>
        ${shown ? verdict : `
          <ul class="iex-listen">
            <li><b>Fluency</b> Does it keep going?</li>
            <li><b>Vocabulary</b> Simple or less common words?</li>
            <li><b>Grammar</b> Mistakes? Different tenses?</li>
            <li><b>Ideas</b> A reason? An example?</li>
          </ul>
          <button type="button" class="btn btn-primary iex-show-band" data-show-band>Show the band</button>`}
        <p class="iex-class-score">Class score: <b>${right} / ${judged}</b></p>
      </div>
    </div>
    ${strip(list.map((y, k) => `Answer ${k + 1}: ${y.q}`), i, 'data-exam', 'The answers')}`;
  setCount('ieExam', i, list.length);
}
el('ieExam').addEventListener('click', (e) => {
  const a = e.target.closest('[data-exam]');
  if(a){ state.ieltsExam = Number(a.dataset.exam); renderExam(); return; }
  const g = e.target.closest('[data-guess]');
  if(g){ state.ieltsExamGuess[state.ieltsExam] = Number(g.dataset.guess); renderExam(); return; }
  if(e.target.closest('[data-show-band]')){ state.ieltsExamShown.add(state.ieltsExam); renderExam(); }
});

/* =========================================================
   47  MOCK TEST (role-play cards)
   Two cards side by side, like two players' cards: the examiner's
   script and the candidate's help, for one part at a time.
========================================================= */
const MOCK_PARTS = [['Part 1', '4–5 min'], ['Part 2', '3–4 min'], ['Part 3', '4–5 min'], ['Feedback', '3 min']];
const FEEDBACK = [
  ['Fluency', 'Did they keep talking, with no long silences?'],
  ['Vocabulary', 'Did they use words from this lesson?'],
  ['Grammar', 'Did they use past, present and future?'],
  ['Pronunciation', 'Was it clear and easy to understand?'],
  ['Answer · Reason · Example', 'Did they give reasons and examples?']
];
function mockSets(t){
  const c = lesson();
  const pick = (arr) => arr[Math.min(t, arr.length - 1)];
  return { p1: pick(c.part1), p2: pick(c.part2), p3: pick(c.part3) };
}
const flatPhrases = (groups, n = 6) => groups.flatMap(g => g.items).slice(0, n);
const role = (who, id, name, inner, cls) => `
  <div class="ie-card iex-role ${cls}">
    <div class="iex-role-head">${charSvg(charById(id), 'iex-char')}<div><p class="iex-role-who">${who}</p><p class="iex-role-name">${esc(name)}</p></div></div>
    <div class="iex-role-body">${inner}</div>
  </div>`;
function mockPart(part, s){
  const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  if(part === 0) return [
    `<p class="iex-script">“Now let’s talk about <b>${esc(lower(s.p1.title))}</b>.”</p>
     <ol class="iex-qs">${s.p1.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ol>
     <p class="iex-tip">Short answer? Ask: <b>Why?</b> or <b>Can you give an example?</b></p>`,
    `<p class="iex-are"><b>A</b>nswer &rarr; <b>R</b>eason &rarr; <b>E</b>xample</p>
     <ul class="iex-phr">${flatPhrases(s.p1.phrases).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
     <div class="ie-words">${s.p1.words.slice(0, 6).map(w => `<span>${esc(w)}</span>`).join('')}</div>`
  ];
  if(part === 1) return [
    `<p class="iex-script">“I’m going to give you a topic. You have <b>one minute</b> to prepare, then talk for <b>one to two minutes</b>.”</p>
     <div class="iex-timers">
       <button class="btn btn-ghost" type="button" data-timer="60" data-label="Prepare">1 minute to prepare</button>
       <button class="btn btn-primary" type="button" data-timer="120" data-label="Speak">2 minutes to speak</button>
     </div>
     <p class="iex-tip">When they finish, ask one question:</p>
     <ul class="iex-qs">${s.p2.followUps.slice(0, 2).map(q => `<li>${esc(q)}</li>`).join('')}</ul>`,
    `<div class="ie-cuecard iex-cue">
       <h3 class="ie-cuecard-topic">${esc(s.p2.topic)}</h3>
       <p class="ie-cuecard-say">You should say:</p>
       <ul class="ie-cuecard-points">${s.p2.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
       <p class="ie-cuecard-explain">${esc(s.p2.explain)}</p>
     </div>
     <ul class="iex-phr">${flatPhrases(s.p2.phrases, 4).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
  ];
  if(part === 2) return [
    `<p class="iex-script">“We’ve been talking about <b>${esc(lower(s.p2.title || s.p2.topic))}</b>. Now some more general questions.”</p>
     <ol class="iex-qs">${s.p3.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ol>
     <p class="iex-tip">Ask: <b>Why do you think that?</b> <b>Is it the same in your country?</b></p>`,
    `<p class="iex-are">Opinion &rarr; Reason &rarr; Example</p>
     <ul class="iex-phr">${flatPhrases(s.p3.phrases).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
     <div class="ie-words">${s.p3.words.slice(0, 6).map(w => `<span>${esc(w)}</span>`).join('')}</div>`
  ];
  return null;
}
function renderMock(){
  const t = state.ieltsMockTest = clamp(state.ieltsMockTest, 2);
  const part = state.ieltsMockPart = clamp(state.ieltsMockPart, MOCK_PARTS.length);
  const s = mockSets(t);
  const cards = mockPart(part, s);
  const main = cards
    ? `<div class="iex-roles">
        ${role('Examiner', 'seahorse', 'Professor Neigh', cards[0], 'examiner')}
        ${role('Candidate', 'octopus', 'You!', cards[1], 'candidate')}
      </div>`
    : `<div class="ie-card iex-feedback" style="${face(3)}">
        <div class="iex-feedback-head">
          ${host('seahorse', 'Fascinating! Now, <b>how did they do?</b>')}
          <p class="iex-feedback-how">The examiner gives a tick or a cross for each one, then <b>two stars and a wish</b>: two things that were good and one thing to do better.</p>
        </div>
        <ol class="iex-check">${FEEDBACK.map(([h, q], k) => `<li style="${face(k)}"><b>${esc(h)}</b><span>${esc(q)}</span></li>`).join('')}</ol>
        <button type="button" class="btn btn-primary iex-swap" data-swap>Swap roles: Test ${LETTERS[1 - t]} &rarr;</button>
      </div>`;
  el('ieMock').innerHTML = `
    <div class="iex-mock-bar">
      <div class="ie-sets" role="tablist" aria-label="Tests">${[0, 1].map(k => `
        <button class="ie-set-btn${k === t ? ' active' : ''}" type="button" role="tab" aria-selected="${k === t}" data-test="${k}"><span class="ie-set-letter">${LETTERS[k]}</span>Test ${LETTERS[k]}</button>`).join('')}
      </div>
      <ol class="iex-parts">${MOCK_PARTS.map(([p, time], k) => `
        <li><button type="button" class="iex-part${k === part ? ' active' : ''}${k < part ? ' done' : ''}" data-part="${k}" aria-current="${k === part}"><b>${p}</b><span>${time}</span></button></li>`).join('')}
      </ol>
    </div>
    ${main}`;
  setCount('ieMock', part, MOCK_PARTS.length);
}
el('ieMock').addEventListener('click', (e) => {
  const tb = e.target.closest('[data-test]');
  if(tb){ state.ieltsMockTest = Number(tb.dataset.test); state.ieltsMockPart = 0; renderMock(); return; }
  const pb = e.target.closest('[data-part]');
  if(pb){ state.ieltsMockPart = Number(pb.dataset.part); renderMock(); return; }
  if(e.target.closest('[data-swap]')){ state.ieltsMockTest = 1 - state.ieltsMockTest; state.ieltsMockPart = 0; renderMock(); return; }
  const t = e.target.closest('[data-timer]');
  if(t) startClassTimer(Number(t.dataset.timer), t.dataset.label);
});

/* ---- Slides: ← → and the footer arrows ---- */
const STEP = {
  [IELTS_SAY]: (d) => showSay(state.ieltsSay + d),
  [IELTS_OPINION]: (d) => showOpinion(state.ieltsOpinion + d),
  [IELTS_EXAMINER]: (d) => { state.ieltsExam = clamp(state.ieltsExam + d, lesson().examiner.length); renderExam(); },
  [IELTS_MOCK]: (d) => { state.ieltsMockPart = clamp(state.ieltsMockPart + d, MOCK_PARTS.length); renderMock(); }
};
[['ieSay', IELTS_SAY], ['ieOp', IELTS_OPINION], ['ieExam', IELTS_EXAMINER], ['ieMock', IELTS_MOCK]].forEach(([p, n]) => {
  el(`${p}PrevSlide`).addEventListener('click', () => STEP[n](-1));
  el(`${p}NextSlide`).addEventListener('click', () => STEP[n](1));
  el(`${p}BackBtn`).addEventListener('click', () => goStep(-1));
  el(`${p}NextBtn`).addEventListener('click', () => goStep(1));
});
window.addEventListener('keydown', (e) => {
  if(e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const n = state.currentStage;
  if(!STEP[n] || el(`stage${n}`).classList.contains('hidden')) return;
  if(document.querySelector('.overlay:not(.hidden)')) return;
  STEP[n](e.key === 'ArrowRight' ? 1 : -1);
});

export function renderIeltsExtra(num){
  if(num === IELTS_SAY) renderSay();
  else if(num === IELTS_OPINION) renderOpinion();
  else if(num === IELTS_EXAMINER) renderExam();
  else if(num === IELTS_MOCK) renderMock();
}
export const isIeltsExtra = (num) => IELTS_EXTRA.includes(num);

/* =========================================================
   PRINTOUTS
========================================================= */
const head = (title, sub) => `
  <header class="ip-head">
    <p class="ip-eyebrow">${eyebrow()}</p>
    <h1>${esc(title)}</h1>
    ${sub ? `<p class="ip-sub">${esc(sub)}</p>` : ''}
  </header>`;

// Don't Say It!: eight cut-out cards, a question and its red words.
function printSay(){
  const list = lesson().paraphrase;
  printActivity(`
    <div class="ip-page">
      ${head('Don’t Say It! cards', 'Cut out the cards. Answer the question for 30 seconds without saying the words in the box.')}
      <div class="ipx-cards">${list.map((p, i) => `
        <div class="ipx-card">
          <p class="ipx-card-n">${i + 1}</p>
          <p class="ipx-card-q">${esc(p.q)}</p>
          <p class="ipx-card-ban"><b>Don’t say:</b> ${p.banned.map(w => `<s>${esc(w)}</s>`).join(' ')}</p>
        </div>`).join('')}
      </div>
    </div>`);
}

// Opinion Line: a card for each statement, with ideas both ways.
function printOpinions(){
  const c = lesson();
  printActivity(`
    <div class="ip-page">
      ${head('Opinion Line', 'Agree or disagree? Give your opinion, a reason and an example. Then argue the other side!')}
      <div class="ip-groups ipx-op-phrases">${c.opinionPhrases.map(g => `<div class="ip-group"><p class="ip-group-head">${esc(g.head)}</p><ul>${g.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
      ${c.opinions.map((o, i) => `
        <section class="ipx-op">
          <p class="ipx-op-s">${i + 1}. ${esc(o.statement)}</p>
          <p class="ipx-scale">Strongly disagree &nbsp;&#9711;&nbsp; Disagree &nbsp;&#9711;&nbsp; Not sure &nbsp;&#9711;&nbsp; Agree &nbsp;&#9711;&nbsp; Strongly agree &nbsp;&#9711;</p>
          <div class="ipx-op-cols">
            <div><b>For</b><ul>${o.for.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
            <div><b>Against</b><ul>${o.against.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
          </div>
        </section>`).join('')}
    </div>`);
}

// Be the Examiner: the answers to judge, then a key for the teacher.
function printExam(){
  const list = lesson().examiner;
  printActivity(`
    <div class="ip-page">
      ${head('Be the Examiner', 'Read each answer. Circle the band you think it is, and write one good thing and one thing to make better.')}
      ${list.map((x, i) => `
        <section class="ipx-ex">
          <p class="ipx-ex-q">${i + 1}. Examiner: <b>${esc(x.q)}</b></p>
          <p class="ipx-ex-a">“${esc(x.a)}”</p>
          <p class="ipx-ex-band">Band: &nbsp; 4 &nbsp;&nbsp; 5 &nbsp;&nbsp; 6 &nbsp;&nbsp; 7</p>
          <p class="ipx-ex-line">Good: <i></i></p>
          <p class="ipx-ex-line">Make it better: <i></i></p>
        </section>`).join('')}
    </div>
    <div class="ip-page ip-break">
      ${head('Be the Examiner: answers', 'For the teacher.')}
      ${list.map((x, i) => `
        <div class="ip-box"><p class="ip-box-title">${i + 1}. Band ${x.band}</p>
          <p><b>Good:</b> ${x.good.map(esc).join(' ')}</p>
          <p><b>Make it better:</b> ${x.fix.map(esc).join(' ')}</p></div>`).join('')}
    </div>`);
}

// Mock test: for each test, the examiner's card and the candidate's.
function printMock(){
  const pages = [0, 1].flatMap(t => {
    const s = mockSets(t);
    const L = LETTERS[t];
    return [`
      <div class="ip-page${t ? ' ip-break' : ''}">
        ${head(`Mock test ${L} · Examiner card`, 'You are the examiner. Read the words in quotes, ask the questions in order, and keep time.')}
        <section class="ip-set"><p class="ip-set-title">Part 1 (4–5 minutes)</p>
          <p>“Now let’s talk about ${esc(s.p1.title.toLowerCase())}.”</p>
          <ol class="ip-qs">${s.p1.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ol></section>
        <section class="ip-set"><p class="ip-set-title">Part 2 (3–4 minutes)</p>
          <p>“I’m going to give you a topic. You have one minute to prepare, then talk for one to two minutes.” Give the candidate card. After 2 minutes, ask:</p>
          <ul class="ip-qs">${s.p2.followUps.slice(0, 2).map(q => `<li>${esc(q)}</li>`).join('')}</ul></section>
        <section class="ip-set"><p class="ip-set-title">Part 3 (4–5 minutes)</p>
          <p>“Now let’s discuss some more general questions.”</p>
          <ol class="ip-qs">${s.p3.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ol></section>
        <section class="ip-set"><p class="ip-set-title">Feedback: tick or cross</p>
          <table class="ip-table">${FEEDBACK.map(([h, q]) => `<tr><td><b>${esc(h)}</b> ${esc(q)}</td><td class="ipx-tick"></td></tr>`).join('')}</table>
          <p>Two stars (two good things) and a wish (one thing to do better):</p>
          <div class="ip-line"></div><div class="ip-line"></div></section>
      </div>`, `
      <div class="ip-page ip-break">
        ${head(`Mock test ${L} · Candidate card`, 'You are the candidate. Answer, give a reason and an example.')}
        <section class="ip-set"><p class="ip-set-title">Part 1 help</p>
          ${s.p1.phrases.length ? `<div class="ip-groups">${s.p1.phrases.map(g => `<div class="ip-group"><p class="ip-group-head">${esc(g.head)}</p><ul>${g.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>` : ''}
          <p class="ip-words"><b>Word bank:</b> ${s.p1.words.map(esc).join(' &middot; ')}</p></section>
        <div class="ip-cue">
          <p class="ip-cue-tag">Part 2 &middot; Test ${L}</p>
          <p class="ip-cue-topic">${esc(s.p2.topic)}</p>
          <p class="ip-cue-say">You should say:</p>
          <ul>${s.p2.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
          <p class="ip-cue-explain">${esc(s.p2.explain)}</p>
        </div>
        <p class="ip-notes-title">My notes (1 minute)</p>${'<div class="ip-line"></div>'.repeat(4)}
        <section class="ip-set"><p class="ip-set-title">Part 3 help</p>
          ${s.p3.phrases.length ? `<div class="ip-groups">${s.p3.phrases.map(g => `<div class="ip-group"><p class="ip-group-head">${esc(g.head)}</p><ul>${g.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>` : ''}</section>
      </div>`];
  });
  printActivity(pages.join(''));
}

el('ieltsSayPrintBtn').addEventListener('click', printSay);
el('ieltsOpinionPrintBtn').addEventListener('click', printOpinions);
el('ieltsExamPrintBtn').addEventListener('click', printExam);
el('ieltsMockPrintBtn').addEventListener('click', printMock);

export const IELTS_EXTRA_PRINTABLES = [
  { stage: IELTS_SAY, name: 'Don’t Say It!', items: [
    { btn: 'ieltsSayPrintBtn', title: 'Don’t Say It! cards', what: 'Eight cut-out cards: a Part 1 question and the words you may not say.', pages: '1 page' }
  ] },
  { stage: IELTS_OPINION, name: 'Opinion Line', items: [
    { btn: 'ieltsOpinionPrintBtn', title: 'Opinion Line sheet', what: 'The statements, each with a line to mark and ideas for and against, and the opinion phrases.', pages: '1 page' }
  ] },
  { stage: IELTS_EXAMINER, name: 'Be the Examiner', items: [
    { btn: 'ieltsExamPrintBtn', title: 'Be the Examiner worksheet', what: 'Four answers to judge (band 4 to 7), then the answers for you.', pages: '2 pages' }
  ] },
  { stage: IELTS_MOCK, name: 'Mock test', items: [
    { btn: 'ieltsMockPrintBtn', title: 'Mock test role-play cards', what: 'Tests A and B: an examiner card (the script, the questions and a feedback checklist) and a candidate card (help, the cue card and space for notes).', pages: '4 pages' }
  ] }
];
