const { test, expect } = require('@playwright/test');

/* =========================================================
   EVERY LESSON, EVERY STAGE
   tests/full-regression.spec.js walks every stage but only ever on
   the FIRST lesson card, so a typo in a newly added lesson's content
   (a missing icon case, a malformed question entry, a stage whose
   content array came out empty) would not show up there at all.

   This walks every lesson in the picker through every stage and
   asserts zero console/page errors, plus that the hand-authored
   stages actually rendered something. Those four — aim, rules,
   worksheet, gallery — are the ones written by hand per lesson, so
   they are where content mistakes land; the game stages are uniform
   {prompt, answer} banks and are covered by the error check alone.
========================================================= */

const STAGE_COUNT = 36;

test('every lesson renders every stage with no console errors', async ({ page }) => {
  // About 2.5s a lesson: past the 30s default once there were 12 lessons.
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });

  await page.goto('/index.html');
  const lessonCount = await page.locator('.lesson-card').count();
  expect(lessonCount).toBe(15);

  for (let lesson = 0; lesson < lessonCount; lesson++) {
    await page.goto('/index.html');
    const title = await page.locator('.lesson-card h2').nth(lesson).textContent();
    await page.locator('.lesson-card').nth(lesson).click();

    const steps = page.locator('.step');
    await expect(steps).toHaveCount(STAGE_COUNT);

    for (let i = 0; i < STAGE_COUNT; i++) {
      // evaluate-click bypasses Playwright's visibility gate: fullscreen
      // game stages hide the stepper by design.
      await steps.nth(i).evaluate((el) => el.click());
      await page.waitForTimeout(60);
    }

    // Back to the hand-authored stages to check they actually have content.
    await steps.nth(0).evaluate((el) => el.click());
    expect(await page.locator('#aimExamples .aim-example').count(),
      `${title}: stage 1 aim examples`).toBe(3);
    // Each aim example must have resolved to a real icon case — a typo in
    // an `icon` name silently renders an empty string, not an error.
    expect(await page.locator('#aimExamples .aim-example svg').count(),
      `${title}: stage 1 icons`).toBe(3);

    // Stage 2 shows one slide at a time: every rule, then every worked
    // example. Checking the deck length catches a lesson whose RULES or
    // COMPARE_DEMOS array didn't load, which a single-slide check can't.
    await steps.nth(1).evaluate((el) => el.click());
    expect(await page.locator('.learn-card').count(),
      `${title}: stage 2 shows exactly one slide`).toBe(1);
    const deck = await page.locator('.learn-dots .demo-dot').count();
    expect(deck, `${title}: stage 2 deck length`).toBeGreaterThan(3);
    // Step to the end so every rule AND every example renders at least
    // once — a bad icon name or malformed rule only shows on its own
    // slide, so a first-slide-only check would miss it.
    // The picture examples come first (2026-12-02), then the rules.
    // Since 2026-12-06 each is a flashcard picture (js/content/learnPictures.js).
    expect(await page.locator('.learn-card-pic .learn-pic svg').count(),
      `${title}: stage 2 opens on a picture example`).toBe(1);
    // Each slide through its dot (a slide builds up over several Next
    // presses since 2026-12-11, so Next no longer counts slides).
    let pics = 1;
    for (let d = 1; d < deck; d++) {
      await page.locator('.learn-dots .demo-dot').nth(d).click();
      pics += await page.locator('.learn-card-pic .learn-pic svg').count();
    }
    expect(pics, `${title}: stage 2 has four flashcard pictures`).toBe(4);
    expect(await page.locator('.learn-card-rule').count(),
      `${title}: stage 2 ends on a rule`).toBe(1);

    await steps.nth(13).evaluate((el) => el.click());
    expect(await page.locator('.ws-col').count(), `${title}: stage 13 sections`).toBe(3);
    expect(await page.locator('.ws-item').count(), `${title}: stage 13 questions`).toBe(15);

    // Gallery walk: six stations, each drawn (an unknown picture part
    // logs a console error, caught by the check at the end).
    await steps.nth(12).evaluate((el) => el.click());
    expect(await page.locator('.gw-card').count(), `${title}: gallery stations`).toBe(6);
    expect(await page.locator('.gw-card .gw-svg').count(), `${title}: gallery pictures`).toBe(6);

    // Role-play, Word search and Bingo: this lesson's content.
    await steps.nth(8).evaluate((el) => el.click());
    expect(await page.locator('.rp-line').count(), `${title}: role-play dialogue`).toBe(6);
    expect(await page.locator('.rp-role').count(), `${title}: role-play roles`).toBe(2);
    await steps.nth(9).evaluate((el) => el.click());
    expect(await page.locator('.fd-cell').count(), `${title}: word search grid`).toBe(144);
    expect(await page.locator('.fd-word').count(), `${title}: word search words`).toBe(10);
    await steps.nth(10).evaluate((el) => el.click());
    await page.click('#bingoStartCallingBtn');
    await page.click('#bingoCallBtn');
    expect((await page.locator('.bn-clue').textContent()).trim().length, `${title}: bingo clue`).toBeGreaterThan(5);
  }

  expect(errors).toEqual([]);
});

// Role-play, Word search and Bingo (added 2026-12-05): the content
// rules in js/content/roleplay.js, wordsearch.js and bingo.js.
test('every lesson has a well-formed role-play, word search and bingo', async ({ page }) => {
  await page.goto('/index.html');
  const problems = await page.evaluate(async () => {
    const { LESSONS } = await import('/js/lessons.js');
    const rp = await import('/js/content/roleplay.js');
    const ws = await import('/js/content/wordsearch.js');
    const bn = await import('/js/content/bingo.js');
    const { buildWordsearch } = await import('/js/wordsearchGrid.js');
    const out = [];
    const stars = (id, s) => { if ((s.match(/\*/g) || []).length % 2) out.push(`${id}: unpaired * in "${s}"`); };
    for (const { id } of LESSONS) {
      rp.applyLesson(id);
      const r = rp.ROLEPLAY;
      if (!r.title || !r.scene || !r.together) out.push(`${id}: role-play title, scene or together missing`);
      if (r.dialogue.length !== 6) out.push(`${id}: ${r.dialogue.length} dialogue lines (6)`);
      r.dialogue.forEach(([who, line], i) => {
        if (who !== (i % 2 ? 'B' : 'A')) out.push(`${id}: dialogue line ${i + 1} should be ${i % 2 ? 'B' : 'A'}`);
        stars(id, line);
      });
      if (r.dialogue.filter(([, l]) => l.includes('*')).length < 4) out.push(`${id}: the grammar is marked in fewer than 4 lines`);
      for (const k of ['a', 'b']) {
        if (!r[k].role) out.push(`${id}: card ${k} has no role`);
        if (r[k].know.length < 3) out.push(`${id}: card ${k} knows fewer than 3 things`);
        if (r[k].find.length < 3) out.push(`${id}: card ${k} asks fewer than 3 things`);
      }
      if (r.phrases.length < 4) out.push(`${id}: fewer than 4 useful phrases`);

      // Word search: ten different words, capitals only, 3 to 11 letters
      // (the grid is 12 across), and they all fit in a puzzle.
      ws.applyLesson(id);
      const words = [...ws.WORDSEARCH_WORDS];
      if (words.length !== 10 || new Set(words).size !== 10) out.push(`${id}: word search needs 10 different words`);
      for (const w of words) if (!/^[A-Z]{3,11}$/.test(w)) out.push(`${id}: word search word "${w}"`);
      for (const level of ['easy', 'medium', 'hard']) {
        try { buildWordsearch(words, `${id}:1:${level}`, level); } catch (e) { out.push(`${id} (${level}): ${e.message}`); }
      }
      // Super hard (2026-12-12): six more words, new to the list, 3 to 15
      // letters, none inside another word (it would be found twice).
      const extra = [...ws.WORDSEARCH_EXTRA];
      const all = words.concat(extra);
      if (extra.length !== 6 || new Set(all).size !== 16) out.push(`${id}: Super hard needs 6 more different words`);
      for (const w of extra) if (!/^[A-Z]{3,15}$/.test(w)) out.push(`${id}: Super hard word "${w}"`);
      for (const a of all) for (const b of all) if (a !== b && (b.includes(a) || b.includes([...a].reverse().join('')))) out.push(`${id}: "${a}" is inside "${b}"`);
      for (const n of [1, 2, 3]) {
        try { buildWordsearch(all, `${id}:${n}:super`, 'super'); } catch (e) { out.push(`${id} (super ${n}): ${e.message}`); }
      }

      // Bingo: twenty different answers (a card has 16 of them), each
      // with a clue that doesn't give it away.
      bn.applyLesson(id);
      const calls = bn.BINGO_CALLS;
      if (calls.length !== 20) out.push(`${id}: ${calls.length} bingo clues (20)`);
      if (new Set(calls.map(c => c.answer.toLowerCase())).size !== calls.length) out.push(`${id}: two bingo clues share an answer`);
      for (const { answer, clue } of calls) {
        if (!answer || !clue) out.push(`${id}: bingo clue or answer missing`);
        else if (clue.toLowerCase().includes(answer.toLowerCase())) out.push(`${id}: bingo clue "${clue}" gives away "${answer}"`);
      }
    }
    return out;
  });
  expect(problems).toEqual([]);
});

// Guided practice (feedback 2026-12-02): one word per chip, and a
// sentence that is just as right in another order ("soup and juice" /
// "juice and soup") lists that order in `alts`, or a class that builds
// it the other way round is told it's wrong.
test('guided practice uses one word per chip and accepts other right orders', async ({ page }) => {
  await page.goto('/index.html');
  const problems = await page.evaluate(async () => {
    const { LESSONS } = await import('/js/lessons.js');
    const mod = await import('/js/content/stage4-guided.js');
    const out = [];
    for (const lesson of LESSONS) {
      mod.applyLesson(lesson.id);
      for (const item of mod.SEMI_ITEMS) {
        const s = item.chips.join(' ');
        if (item.chips.some(c => /\s/.test(c))) out.push(`${lesson.id}: grouped chip in "${s}"`);
        if (/\b(and|or)\b/.test(s) && !(item.alts && item.alts.length)) out.push(`${lesson.id}: "${s}" needs alts`);
        for (const alt of item.alts || []) {
          const sorted = (t) => t.split(' ').sort().join(' ');
          if (sorted(alt) !== sorted(s)) out.push(`${lesson.id}: alt "${alt}" uses different words from "${s}"`);
        }
      }
    }
    return out;
  });
  expect(problems).toEqual([]);

  // The other order really is marked right: build "She wants juice and
  // soup" in At School's Guided practice.
  await page.goto('/index.html');
  await page.locator('.lesson-card', { hasText: 'At School' }).click();
  await page.locator('.step').nth(3).evaluate((el) => el.click());
  const idx = await page.evaluate(async () => {
    const { SEMI_ITEMS } = await import('/js/content/stage4-guided.js');
    return SEMI_ITEMS.findIndex(it => it.alts && it.alts.includes('She wants juice and soup'));
  });
  expect(idx).toBeGreaterThanOrEqual(0);
  await page.evaluate(async (idx) => {
    const { state } = await import('/js/state.js');
    const { loadSemiItem } = await import('/js/stages/stage4-guided.js');
    state.semiIndex = idx;
    loadSemiItem();
  }, idx);
  for (const w of ['She', 'wants', 'juice', 'and', 'soup']) {
    await page.locator('#chipBank .chip', { hasText: new RegExp(`^${w}$`) }).first().click();
  }
  await page.click('#semiCheck');
  await expect(page.locator('#semiFeedback')).toHaveClass(/correct/);
  await expect(page.locator('#semiFeedback')).not.toHaveClass(/incorrect/);
  // Done: only Next sentence shows (2026-12-10).
  await expect(page.locator('#semiNext')).toBeVisible();
  await expect(page.locator('#semiCheck')).toBeHidden();
  await expect(page.locator('#semiReset')).toBeHidden();
  await page.click('#semiNext');
  await expect(page.locator('#semiCheck')).toBeVisible();
  await expect(page.locator('#semiReset')).toBeVisible();
  await expect(page.locator('#semiNext')).toBeHidden();
});
