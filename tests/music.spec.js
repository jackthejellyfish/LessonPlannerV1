const { test, expect } = require('@playwright/test');

/* =========================================================
   GAME MUSIC (js/music.js, 2026-12-04)
   Each game's own loop plays while a team plays its turn, stops when
   the turn ends or the class leaves, and the music button turns it off
   (remembered). Each loop is rendered once into an audio buffer and
   played as one looping source, so it costs a game nothing while it
   plays.
========================================================= */

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  return errors;
}
const status = (page) => page.evaluate(async () => (await import('/js/music.js')).musicStatus());

async function answerQuestion(page) {
  const overlay = page.locator('#popQuestionOverlay');
  await expect(overlay).not.toHaveClass(/hidden/);
  const choice = page.locator('#popQuestionBody .mc-choice').first();
  if (await choice.count()) {
    await choice.click();
    await page.click('#popMcContinueBtn');
  } else {
    await page.click('#popCheckBtn');
    await page.click('#popCorrectBtn');
  }
  if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
}

async function startPop(page) {
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(14).evaluate((el) => el.click());
  await page.click('#popNewGameBtn');
  await page.click('#popStartBtn');
  // One player: one question, then the balloons (no "Get ready!").
  await page.click('#popPlayers [data-players="1"]');
}

test('a turn plays its game\'s music; it stops when the turn ends and when the class leaves', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await startPop(page);
  expect((await status(page)).playing).toBe(null);

  // Not while the class answers the question.
  await page.click('#popBeginTurnBtn');
  await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/);
  expect((await status(page)).playing).toBe(null);
  await answerQuestion(page);
  await expect.poll(async () => (await status(page)).playing).toBe('pop');
  // The loop was rendered when the game opened, and is playing.
  await expect.poll(async () => (await status(page)).sounding).toBe(true);
  expect((await status(page)).loops).toContain('pop');

  // The ten seconds run out: the result shows and the music stops.
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 15000 });
  expect((await status(page)).playing).toBe(null);
  await page.click('#popNextTeamBtn');

  // Leaving mid-turn stops it too.
  await page.click('#popBeginTurnBtn');
  await answerQuestion(page);
  await expect.poll(async () => (await status(page)).playing).toBe('pop');
  await page.locator('.step').nth(15).evaluate((el) => el.click());
  expect((await status(page)).playing).toBe(null);
  expect(errors).toEqual([]);
});

test('the music button turns it off mid-turn, back on, and is remembered', async ({ page }) => {
  const errors = watchErrors(page);
  await startPop(page);
  const btn = page.locator('#musicBtn');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');

  await page.click('#popBeginTurnBtn');
  await answerQuestion(page);
  await expect.poll(async () => (await status(page)).playing).toBe('pop');
  await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'false');
  expect((await status(page)).playing).toBe(null);
  await btn.click();
  expect((await status(page)).playing).toBe('pop');
  await btn.click();

  await page.reload();
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(14).evaluate((el) => el.click());
  await expect(page.locator('#musicBtn')).toHaveAttribute('aria-pressed', 'false');
  expect((await status(page)).enabled).toBe(false);
  expect(errors).toEqual([]);
});

test('every game has its own tune', async ({ page }) => {
  await page.goto('/index.html');
  const keys = await page.evaluate(async () => Object.keys((await import('/js/music.js')).TUNES));
  for (const k of ['pop', 'inv', 'wheel', 'billiards', 'neon', 'fruit', 'hoop', 'whack', 'jump', 'zombie', 'road', 'sled', 'frog', 'cake', 'seal', 'sea', 'bee', 'shake', 'sushi', 'deep', 'quiz']) {
    expect(keys, k).toContain(k);
  }
});

test("a loop is rendered once a game and kept for the visit; every game's loop has sound", async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await startPop(page);
  await expect.poll(async () => (await status(page)).loops).toContain('pop');
  // Every tune renders to a loop of a few seconds that isn't silent.
  const levels = await page.evaluate(async () => {
    const { TUNES, debugLoopLevel } = await import('/js/music.js');
    const out = {};
    for (const k of Object.keys(TUNES)) out[k] = await debugLoopLevel(k);
    return out;
  });
  for (const [k, l] of Object.entries(levels)) {
    expect(l, k).not.toBeNull();
    expect(l.rms, `${k} has sound`).toBeGreaterThan(0.01);
    expect(l.seconds, k).toBeGreaterThan(4);
  }
  await page.reload();
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(14).evaluate((el) => el.click());
  await page.click('#popNewGameBtn');
  await page.click('#popStartBtn');
  await expect.poll(async () => (await status(page)).loops).toEqual(['pop']);
  // A second game renders its own; the first is still there.
  await page.locator('.step').nth(19).evaluate((el) => el.click());
  await page.click('#fruitNewGameBtn');
  await page.click('#fruitStartBtn');
  await expect.poll(async () => (await status(page)).loops).toEqual(['pop', 'fruit']);
  await page.click('#fruitBeginTurnBtn');
  await answerQuestion(page);
  await expect.poll(async () => (await status(page)).sounding).toBe(true);
  expect((await status(page)).playing).toBe('fruit');
  expect(errors).toEqual([]);
});
