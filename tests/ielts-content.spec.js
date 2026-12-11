const { test, expect } = require('@playwright/test');

/* =========================================================
   IELTS CONTENT CHECK (2026-12-08)
   Every written IELTS lesson, every topic and band, against the shape
   in IELTS_LESSON_TEMPLATE.md: the counts the pages and printouts are
   laid out for, model answers that answer their questions, game
   questions that don't give their answers away, pictures that use
   kinds that exist. Then each lesson's pages open with no errors.
   Run it after writing a lesson:
     npx playwright test tests/ielts-content.spec.js
========================================================= */

// Collect every problem in every written lesson, in the browser (the
// content files are ES modules served by the test server).
async function problems(page) {
  await page.goto('/index.html');
  return page.evaluate(async () => {
    const { IELTS_THEMES, IELTS_BANDS } = await import('/js/ielts.js');
    const { ART_KINDS } = await import('/js/galleryArt.js');
    const kinds = new Set([...ART_KINDS, 'person', 'label', 'caption']);
    const out = [];
    const lessons = [];
    const str = (x) => typeof x === 'string' && x.trim().length > 0;
    const words = (t) => String(t || '').split(/\s+/).filter(Boolean).length;
    // Model answer lengths by band (section 4 of the template), with a
    // little room either side.
    const LEN = {
      2: { p1: [8, 24], p3: [12, 30], p2: [40, 80] },
      3: { p1: [16, 34], p3: [20, 40], p2: [60, 100] },
      4: { p1: [25, 45], p3: [35, 55], p2: [80, 120] },
      5: { p1: [35, 60], p3: [45, 70], p2: [110, 160] },
      6: { p1: [45, 70], p3: [55, 85], p2: [140, 190] },
      7: { p1: [50, 80], p3: [65, 95], p2: [160, 210] }
    };
    const scene = (where, s) => {
      if (!s || !str(s.bg) || !Array.isArray(s.items) || !s.items.length) { out.push(`${where}: no picture`); return; }
      s.items.forEach((it) => { if (!kinds.has(it[0])) out.push(`${where}: unknown picture kind "${it[0]}"`); });
    };
    for (const theme of IELTS_THEMES) {
      if (!theme.content) continue;
      for (const band of IELTS_BANDS) {
        const c = theme.content[band.id];
        if (!c) continue;
        const at = `${theme.id} ${band.range}`;
        const need = (cond, msg) => { if (!cond) out.push(`${at}: ${msg}`); };
        lessons.push(`ielts-${theme.id}-${band.id}`);
        const len = LEN[band.id];

        need(str(c.title), 'title');
        need(str(c.aims && c.aims.objective) && /^By the end of this lesson/.test(c.aims.objective), 'aims.objective starts "By the end of this lesson"');
        need(c.aims && c.aims.canDo && c.aims.canDo.length === 4, 'aims.canDo: 4');
        need(c.aims && c.aims.focus && c.aims.focus.length === 3 && c.aims.focus.every((f) => str(f.head) && str(f.text)), 'aims.focus: 3 { head, text }');
        need(str(c.aims && c.aims.warmer), 'aims.warmer');
        scene(`${at} aims`, c.aims && c.aims.scene);

        need(c.vocab.length === 10, `vocab: 10 (has ${c.vocab.length})`);
        c.vocab.forEach((w, i) => {
          const v = `vocab ${i + 1} (${w.word})`;
          need(str(w.word) && w.word === w.word.toLowerCase(), `${v}: word, lowercase`);
          need(str(w.form), `${v}: form`);
          need(/^\/.+\/$/.test(w.ipa || '') && (w.syl.length < 2 || /ˈ/.test(w.ipa)), `${v}: ipa between slashes, with a stress mark if it has 2+ syllables`);
          need(Array.isArray(w.syl) && w.syl.length >= 1 && Number.isInteger(w.stress) && w.stress >= 0 && w.stress < w.syl.length, `${v}: syl and a stress index inside it`);
          need(w.syl.join('').replace(/\s/g, '') === w.word.replace(/\s/g, ''), `${v}: the syllables spell the word`);
          need(str(w.meaning), `${v}: meaning`);
          need(Array.isArray(w.examples) && w.examples.length === 3 && w.examples.every(str), `${v}: 3 examples`);
          need(Array.isArray(w.uses) && w.uses.length >= 4 && w.uses.length <= 5 && w.uses.every((u) => str(u[0]) && str(u[1])), `${v}: 4-5 uses [phrase, sentence]`);
          need(str(w.alt), `${v}: alt`);
          scene(`${at} ${v}`, w.scene);
        });

        need(c.tips.length === 6, 'tips: 6');
        c.tips.forEach((t, i) => need(str(t.title) && str(t.text) && t.phrases.length >= 3 && str(t.example.q) && str(t.example.weak) && str(t.example.better)
          && words(t.example.better) > words(t.example.weak), `tip ${i + 1}: title, text, 3+ phrases, a question, and a better answer longer than the weak one`));

        for (const [part, n, lim] of [['part1', 5, len.p1], ['part3', 4, len.p3]]) {
          need(c[part].length === 3, `${part}: 3 sets`);
          c[part].forEach((s) => {
            const p = `${part} "${s.title}"`;
            need(s.questions.length === n, `${p}: ${n} questions`);
            need(s.phrases.length === 3 && s.phrases.every((g) => str(g.head) && g.items.length >= 2), `${p}: 3 phrase groups (missing support for key "${s.key}"?)`);
            need(s.words.length === 8, `${p}: 8 words`);
            need(s.model && s.questions.includes(s.model.q), `${p}: model.q is one of its questions`);
            need(s.model && words(s.model.a) >= lim[0] && words(s.model.a) <= lim[1], `${p}: model answer ${lim[0]}-${lim[1]} words (has ${words(s.model && s.model.a)})`);
            need(s.levelUp.length === 4 && s.levelUp.every((x) => str(x[0]) && str(x[1])), `${p}: 4 levelUp pairs`);
            need(s.extend.length === 3 && s.extend.every(str), `${p}: 3 extend lines`);
          });
        }
        need(c.part2.length === 3, 'part2: 3 cue cards');
        c.part2.forEach((s) => {
          const p = `part2 "${s.title}"`;
          need(/^Describe /.test(s.topic), `${p}: topic starts "Describe"`);
          need(s.points.length === 3 && /^and explain/.test(s.explain), `${p}: 3 points and "and explain..."`);
          need(s.followUps.length === 2, `${p}: 2 followUps`);
          need(s.plan.length === 4 && s.plan.every((x) => /^[^:]+: /.test(x)), `${p}: 4 plan lines "Heading: frame" (missing support for key "${s.key}"?)`);
          need(s.phrases.length === 3, `${p}: 3 phrase groups`);
          need(s.words.length === 8, `${p}: 8 words`);
          need(words(s.model) >= len.p2[0] && words(s.model) <= len.p2[1], `${p}: model talk ${len.p2[0]}-${len.p2[1]} words (has ${words(s.model)})`);
        });

        // The class activities (2026-12-11, js/stages/ieltsExtra.js).
        const para = c.paraphrase || [];
        need(para.length === 8, 'paraphrase: 8 questions (Don’t Say It!)');
        para.forEach((x, i) => {
          const p = `paraphrase ${i + 1}`;
          need(/\?$/.test(x.q || ''), `${p}: a question`);
          need(Array.isArray(x.banned) && x.banned.length >= 1 && x.banned.length <= 3 && x.banned.every((w) => new RegExp(`\\b${w}\\b`, 'i').test(x.q)), `${p}: 1-3 banned words, each in the question`);
          need(Array.isArray(x.starts) && x.starts.length === 2 && x.starts.every((t) => !x.banned.some((w) => new RegExp(`\\b${w}`, 'i').test(t))), `${p}: 2 good starts that don't say a banned word`);
        });
        const ops = c.opinions || [];
        need(ops.length === 4 && ops.every((o) => /\.$/.test(o.statement) && o.for.length === 3 && o.against.length === 3), 'opinions: 4 statements with 3 ideas for and 3 against');
        need((c.opinionPhrases || []).map((g) => g.head).join() === 'Agree,Disagree,In the middle', 'opinionPhrases: Agree, Disagree, In the middle');
        const ex = c.examiner || [];
        need(ex.map((x) => x.band).join() === '4,5,6,7', 'examiner: four answers at bands 4, 5, 6, 7');
        ex.forEach((x, i) => {
          need(x.good.length >= 1 && x.fix.length >= 1, `examiner ${i + 1}: good and fix`);
          need(x.marks.every(([m, k]) => x.a.includes(m) && (k === 'good' || k === 'fix')), `examiner ${i + 1}: every mark is in the answer, good or fix`);
        });
        need(c.part1.length >= 2 && c.part2.length >= 2 && c.part3.length >= 2, 'two sets in each part (the mock test’s tests A and B)');

        need(c.followUps.length === 6, 'followUps: 6');
        const g = c.games;
        const vocabWords = c.vocab.map((w) => w.word);
        need(g.pop.length === 15, 'games.pop: 15');
        g.pop.slice(0, 10).forEach((q, i) => {
          need(/^Which word means /.test(q.prompt) && vocabWords.includes(q.answer), `pop ${i + 1}: "Which word means" with a vocab word as the answer`);
          need(!q.prompt.toLowerCase().includes(q.answer.toLowerCase()), `pop ${i + 1}: the prompt gives the answer away`);
        });
        g.pop.slice(10).forEach((q, i) => need(/^Answer /.test(q.prompt) && /^e\.g\. /.test(q.answer), `pop ${i + 11}: an open "Answer..." question with an "e.g." answer`));
        need(g.fruit.length === 14, 'games.fruit: 14');
        g.fruit.slice(0, 10).forEach((q, i) => {
          need(/^Complete the sentence: ".*___.*"$/.test(q.prompt) && (q.prompt.match(/___/g) || []).length === 1, `fruit ${i + 1}: "Complete the sentence" with one ___ gap`);
          need(str(q.answer) && !/^e\.g\./.test(q.answer), `fruit ${i + 1}: a one-word answer`);
        });
        g.fruit.slice(10).forEach((q, i) => need(/^Answer /.test(q.prompt) && /^e\.g\. /.test(q.answer), `fruit ${i + 11}: an open "Answer..." question`));
        need(g.whack.length === 10, 'games.whack: 10');
        g.whack.forEach((q, i) => {
          const m = q.prompt.match(/^Which is correct\? '.*?(\S+) \/ (\S+).*'$/);
          need(m && [m[1], m[2]].includes(q.answer), `whack ${i + 1}: "Which is correct? '... a / b ...'" with the answer one of them`);
        });
        need(g.dice.length === 6 && g.dice.every((d) => str(d.question) && d.phrases.length === 2 && d.words.length === 4), 'games.dice: 6 q(question, 2 starters, 4 words)');
        need(g.words.length === 10 && g.words.every((w) => /^[A-Z]{3,11}$/.test(w)) && new Set(g.words).size === 10, 'games.words: 10 different CAPITAL words, letters only, 3-11 long');
      }
    }
    return { out, lessons };
  });
}

test('every written IELTS lesson has the shape in IELTS_LESSON_TEMPLATE.md', async ({ page }) => {
  const { out, lessons } = await problems(page);
  expect(lessons.length).toBeGreaterThanOrEqual(1);
  expect(out).toEqual([]);
});

test('the exam is shared: every band of a topic asks the same questions', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(async () => {
    const { IELTS_THEMES } = await import('/js/ielts.js');
    const bad = [];
    for (const t of IELTS_THEMES) {
      if (!t.content) continue;
      const bands = Object.values(t.content);
      const sig = (c) => JSON.stringify([c.part1.map((s) => s.questions), c.part2.map((s) => [s.topic, s.points]), c.part3.map((s) => s.questions)]);
      bands.forEach((c) => { if (sig(c) !== sig(bands[0])) bad.push(t.id); });
    }
    return bad;
  });
  expect(r).toEqual([]);
});

test('every written IELTS lesson opens: its eleven pages, no errors', async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const { lessons } = await problems(page);
  for (const id of lessons) {
    const [, theme] = id.split('-');
    await page.goto('/index.html');
    await page.click('#ieltsEntryBtn');
    await page.click(`[data-theme="${theme}"]`);
    await page.click(`[data-lesson="${id}"]`);
    await expect(page.locator('#stage33')).toBeVisible();
    const pages = [33, 34, 41, 35, 36, 37, 38, 44, 45, 46, 47];
    for (let i = 0; i < pages.length; i++) {
      await page.locator('.step').nth(i).evaluate((el) => el.click());
      await expect(page.locator(`#stage${pages[i]}`)).toBeVisible();
      await expect(page.locator(`#stage${pages[i]} .stage-body`)).not.toBeEmpty();
    }
  }
  expect(errors).toEqual([]);
});
