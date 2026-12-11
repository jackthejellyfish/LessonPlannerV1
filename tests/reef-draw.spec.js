const { test, expect } = require('@playwright/test');

/* =========================================================
   REEF RESCUE (stage 42) and DRAW IT! (stage 43), added 2026-12-08.
   Both play after Word Snake, before Quiz Show: steps 34 and 35 of a
   normal lesson (indexes 33 and 34).
   Reef Rescue: answer, build sea friends on the glowing spots, start
   the wave; each baddie stopped scores, a leak costs one.
   Draw It!: 20 seconds to copy a picture, every team answers a
   question (+1), the teacher picks the best picture (+3) from the teams
   that answered right.
========================================================= */

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

// Answers the open question. A typed question is marked as `want` says;
// a multiple-choice one takes the first option. Returns whether it was
// right.
async function answerQuestion(page, want = true) {
  await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/);
  const choice = page.locator('#popQuestionBody .mc-choice').first();
  let right = want;
  if (await choice.count()) {
    await choice.click();
    right = await choice.evaluate((b) => b.classList.contains('is-correct'));
    await page.click('#popMcContinueBtn');
  } else {
    await page.click('#popCheckBtn');
    await page.click(want ? '#popCorrectBtn' : '#popWrongBtn');
  }
  if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  return right;
}

async function openGame(page, step, prefix) {
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(step).evaluate((el) => el.click());
  await page.click(`#${prefix}NewGameBtn`);
  await page.click(`#${prefix}StartBtn`);
  await expect(page.locator(`#${prefix}Game`)).toBeVisible();
}

const reef = (page) => page.evaluate(async () => (await import('/js/stages/reef.js')).debugReef());
const reefBuild = (page, pad, kind) => page.evaluate(async ([p, k]) => (await import('/js/stages/reef.js')).debugReefBuild(p, k), [pad, kind]);
const reefSkip = (page, s) => page.evaluate(async (n) => (await import('/js/stages/reef.js')).debugReefSkip(n), s);
const totals = (page, key) => page.evaluate(async (k) => (await import('/js/state.js')).state[k].map((t) => t.total), key);

test('Reef Rescue: pearls for the answer, build and upgrade, the wave scores, the next team builds its own reef', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await openGame(page, 24, 'reef');
  await expect(page.locator('#stage42')).toBeVisible();
  await expect(page.locator('#reefShop')).toHaveClass(/closed/);
  await expect(page.locator('#reefCards .reef-card')).toHaveCount(4);
  await expect(page.locator('#reefWaveBtn')).toBeHidden();
  // The shop bar sits above the footer.
  const clear = await page.evaluate(() => {
    const shop = document.getElementById('reefShop').getBoundingClientRect();
    const foot = document.querySelector('#stage42 .stage-footer').getBoundingClientRect();
    return foot.top - shop.bottom;
  });
  expect(clear).toBeGreaterThanOrEqual(-1);

  // The question: 8 pearls to start, +5 a turn, +3 for a right answer.
  await page.click('#reefBeginTurnBtn');
  const right = await answerQuestion(page, true);
  let s = await reef(page);
  expect(s.phase).toBe('build');
  expect(s.pearls).toBe(8 + 5 + (right ? 3 : 0));
  await expect(page.locator('#reefShop')).not.toHaveClass(/closed/);
  await expect(page.locator('#reefWaveBtn')).toBeVisible();
  await expect(page.locator('#reefPearls')).toHaveText(String(s.pearls));

  // Pick a card; build on a spot; tap it again to upgrade.
  await page.locator('#reefCards [data-kind="clam"]').click();
  await expect(page.locator('#reefCards [data-kind="clam"]')).toHaveClass(/active/);
  const before = s.pearls;
  expect(await reefBuild(page, 4, 'octo')).toBe(true);
  expect(await reefBuild(page, 4)).toBe(true);
  s = await reef(page);
  expect(s.towers).toEqual([{ pad: 4, kind: 'octo', level: 2 }]);
  expect(s.pearls).toBe(before - 6);
  // Spend the rest on a puffer, then there's not enough for a shark-proof eel.
  while ((await reef(page)).pearls >= 4) await reefBuild(page, (await reef(page)).towers.length + 4, 'puff');
  const left = (await reef(page)).pearls;
  expect(await reefBuild(page, 0, 'eel')).toBe(false);
  expect((await reef(page)).pearls).toBe(left);
  await expect(page.locator('#reefMsg')).toHaveClass(/bad/);

  // The wave: every baddie is stopped or leaks; the turn's points go to
  // the team's total.
  await page.click('#reefWaveBtn');
  s = await reef(page);
  expect(s.phase).toBe('wave');
  expect(s.total).toBe(8); // wave 1: 5 + 3
  await expect(page.locator('#reefWaveBtn')).toBeHidden();
  await reefSkip(page, 130);
  s = await reef(page);
  expect(s.phase).toBe('cheer');
  expect(s.spawned).toBe(8);
  expect(s.stopped + s.leaks).toBe(8);
  const score = s.score;
  if (s.leaks === 0) expect(score).toBeGreaterThanOrEqual(8 + 3);
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 5000 });
  expect(await totals(page, 'reefTeams')).toEqual([score, 0]);
  await page.click('#reefNextTeamBtn');

  // Team 2 starts its own reef with its own pearls.
  s = await reef(page);
  expect(s.phase).toBe('idle');
  expect(s.towers).toEqual([]);
  expect(s.pearls).toBe(8);

  // Leaving mid-turn hands back what was spent.
  await page.click('#reefBeginTurnBtn');
  await answerQuestion(page, false);
  await reefBuild(page, 2, 'octo');
  await page.locator('.step').nth(18).evaluate((el) => el.click());
  await page.locator('.step').nth(24).evaluate((el) => el.click());
  s = await reef(page);
  expect(s.phase).toBe('idle');
  expect(s.towers).toEqual([]);
  expect(s.pearls).toBe(8);
  await expect(page.locator('#reefBeginTurnBtn')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('Reef Rescue: waves grow, sharks come from wave 2', async ({ page }) => {
  await page.goto('/index.html');
  const waves = await page.evaluate(async () => {
    const { waveList } = await import('/js/stages/reef.js');
    return [1, 2, 3, 4].map((k) => waveList(k));
  });
  // 5 + 3k, plus a shark from wave 2 and another from wave 4.
  expect(waves.map((w) => w.length)).toEqual([8, 12, 15, 19]);
  const sharks = waves.map((w) => w.filter((f) => f === 'shark').length);
  expect(sharks[0]).toBe(0);
  expect(sharks[1]).toBeGreaterThanOrEqual(1);
  expect(sharks[3]).toBeGreaterThan(sharks[1]);
});

const draw = (page) => page.evaluate(async () => (await import('/js/stages/drawit.js')).debugDraw());

test('Draw It!: 3-2-1, the picture and the 20 second clock, the best picture wins, then questions', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await openGame(page, 34, 'draw');
  await expect(page.locator('#stage43')).toBeVisible();
  await expect(page.locator('#drawBoard .draw-cover')).toBeVisible();
  await expect(page.locator('#drawTimeDisplay')).toHaveText('20');

  await page.click('#drawBeginTurnBtn');
  await expect(page.locator('#drawBeginTurnBtn')).toBeDisabled();
  await expect(page.locator('#drawBoard .draw-count')).toHaveText('3');
  expect((await draw(page)).phase).toBe('ready');

  // The picture, with its name, and the clock counting down.
  await expect(page.locator('#drawBoard .draw-svg')).toBeVisible({ timeout: 4000 });
  let d = await draw(page);
  expect(d.phase).toBe('drawing');
  await expect(page.locator('#drawBoard .draw-name')).toHaveText(d.picture);
  expect(await page.locator('#drawBoard .draw-part').count()).toBeGreaterThan(1);
  await expect(page.locator('#drawClockNum')).not.toHaveText('20', { timeout: 2500 });

  // Pens down now ends it early; the boards are judged first (2026-12-11),
  // every team can win, and no question has been asked yet.
  await page.click('#drawStopBtn');
  await expect(page.locator('#drawBoard .draw-stamp')).toBeVisible();
  const picks = page.locator('#drawSide .draw-pick-btn');
  await expect(picks).toHaveCount(2, { timeout: 4000 });
  await expect(page.locator('#drawSide .draw-pick-btn:disabled')).toHaveCount(0);
  await expect(page.locator('#popQuestionOverlay')).toHaveClass(/hidden/);
  expect((await draw(page)).phase).toBe('judge');
  await expect(page.locator('#drawAwardBtn')).toBeDisabled();
  await picks.nth(1).click();
  await expect(page.locator('#drawAwardBtn')).toHaveText('Give +3 points');
  await page.click('#drawAwardBtn');
  await expect(page.locator('#drawBoard .draw-winner')).toBeVisible();

  // Then each team's question in turn.
  await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/, { timeout: 4000 });
  await expect(page.locator('#popQuestionBody')).toContainText("'s question");
  expect((await draw(page)).totals).toEqual([0, 3]);
  const r1 = await answerQuestion(page, true);
  const r2 = await answerQuestion(page, false);
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 5000 });
  d = await draw(page);
  expect(d.right).toEqual([r1, r2]);
  const want = [r1 ? 1 : 0, (r2 ? 1 : 0) + 3];
  expect(d.totals).toEqual(want);
  await page.click('#drawNextTeamBtn');

  // Round 2, a different picture; leaving mid-round gives the points back.
  d = await draw(page);
  expect(d.phase).toBe('idle');
  expect(d.round).toBe(1);
  const first = d.picture;
  await page.click('#drawBeginTurnBtn');
  await expect(page.locator('#drawBoard .draw-svg')).toBeVisible({ timeout: 4000 });
  expect((await draw(page)).picture).not.toBe(first);
  await page.evaluate(async () => (await import('/js/stages/drawit.js')).debugDrawSkip());
  await expect(page.locator('#drawSide .draw-pick-btn')).toHaveCount(2, { timeout: 4000 });
  await page.locator('#drawSide .draw-pick-btn').nth(0).click();
  await page.click('#drawAwardBtn');
  await answerQuestion(page, true);
  expect((await draw(page)).phase).toBe('questions');
  await page.locator('.step').nth(24).evaluate((el) => el.click());
  await page.locator('.step').nth(34).evaluate((el) => el.click());
  d = await draw(page);
  expect(d.phase).toBe('idle');
  expect(d.totals).toEqual(want);
  await expect(page.locator('#drawBeginTurnBtn')).toBeEnabled();
  await expect(page.locator('#popQuestionOverlay')).toHaveClass(/hidden/);
  expect(errors).toEqual([]);
});

test('Draw It!: every picture is a valid, simple drawing', async ({ page }) => {
  await page.goto('/index.html');
  const pics = await page.evaluate(async () => {
    const all = (await import('/js/stages/drawit.js')).debugDrawAll(4);
    return all.map((p) => {
      const box = document.createElement('div');
      box.innerHTML = p.svg;
      document.body.appendChild(box);
      const svg = box.querySelector('svg');
      const b = svg.getBBox();
      const shapes = svg.querySelectorAll('path, circle, ellipse, rect, line, polyline, polygon').length;
      box.remove();
      return { name: p.name, parts: p.parts, shapes, b: [b.x, b.y, b.width, b.height] };
    });
  });
  expect(new Set(pics.map((p) => p.name.replace(/\d+/g, '#'))).size).toBeGreaterThanOrEqual(25);
  for (const p of pics) {
    expect(p.name.length, p.name).toBeGreaterThan(1);
    expect(p.parts, p.name).toBeGreaterThan(1);
    expect(p.parts, p.name).toBeLessThanOrEqual(16);
    expect(p.shapes, p.name).toBeGreaterThan(0);
    // Inside the board's viewBox (-6 -6 212 162).
    const [x, y, w, h] = p.b;
    expect(x, p.name).toBeGreaterThanOrEqual(-6);
    expect(y, p.name).toBeGreaterThanOrEqual(-6);
    expect(x + w, p.name).toBeLessThanOrEqual(206);
    expect(y + h, p.name).toBeLessThanOrEqual(156);
    expect(w * h, p.name).toBeGreaterThan(1500);
  }
});
