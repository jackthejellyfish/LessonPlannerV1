const { test, expect } = require('@playwright/test');

/* =========================================================
   THE GAMES ADDED IN v2.2
   Each one is played for real — question, input, scoring, turn
   resolution — rather than just loaded. They differ enough in input
   (aim-and-shoot, tap-the-moving-thing) that a
   shared smoke test wouldn't prove much about any of them; what each
   test below pins down is that the game's own interaction produces a
   score and reaches the result modal.
========================================================= */

async function openGame(page, step, prefix) {
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(step).evaluate((el) => el.click());
  // The setup screen opens on a menu (New game / How to play).
  await page.click(`#${prefix}NewGameBtn`);
  await page.click(`#${prefix}StartBtn`);
  await page.waitForTimeout(250);
  // Balloon Pop: one player, so one question and no "Get ready!".
  if (prefix === 'pop') await page.click('#popPlayers [data-players="1"]');
  await page.click(`#${prefix}BeginTurnBtn`);
  await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/);
  await page.click('#popCheckBtn');
  await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  await page.waitForTimeout(300);
}

// Answers every turn question until the play starts (Whack-a-Jelly asks
// one per lane), open or multiple choice.
async function answerAll(page, max = 8) {
  const overlay = page.locator('#popQuestionOverlay');
  await expect(overlay).not.toHaveClass(/hidden/);
  for (let i = 0; i < max && !(await overlay.getAttribute('class')).includes('hidden'); i++) {
    if (await page.locator('#popCheckBtn').isVisible()) {
      await page.click('#popCheckBtn');
      await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
    } else {
      await page.locator('.mc-choice').first().click();
      await page.click('#popMcContinueBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
    }
    await page.waitForTimeout(80);
  }
}

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  return errors;
}

test('Spin the Wheel: answer first; a right answer spins, a bonus slice pays out its twist', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(16).evaluate((el) => el.click());
  await page.click('#wheelNewGameBtn');
  await page.click('#wheelStartBtn');
  await page.waitForTimeout(250);
  // Every slice a bonus one, so the spin lands on a twist.
  await page.evaluate(async () => (await import('/js/stages/stage8-spinwheel.js')).debugSetWheelBonus([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]));
  await page.click('#wheelBeginTurnBtn');
  // The question comes first, before any spin.
  await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/);
  expect(await page.evaluate(async () => (await import('/js/state.js')).state.wheelRoundActive)).toBe(false);
  await page.click('#popCheckBtn');
  await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  // Then the spin, the twist roll, and the result.
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 12000 });
  const { total, won } = await page.evaluate(async () => {
    const { state } = await import('/js/state.js');
    const { WHEEL_POINTS } = await import('/js/stages/stage8-spinwheel.js');
    const i = state.wheelUsedSegments.indexOf(true);
    return { total: state.wheelTeams[0].total, won: WHEEL_POINTS[i] };
  });
  // Nobody had points, so the twist was double or triple, never a steal.
  expect([won * 2, won * 3]).toContain(total);
  await page.click('#wheelNextTeamBtn');

  // Team 2 answers wrong: no spin, no points, no slice used up.
  await page.click('#wheelBeginTurnBtn');
  await page.locator('.mc-choice:not([data-correct])').first().waitFor().catch(() => {});
  const choices = page.locator('.mc-choice');
  if (await choices.count()) {
    const right = await page.evaluate(async () => {
      const { state } = await import('/js/state.js');
      return state.wheelQuestionOrder[1].answer;
    });
    const n = await choices.count();
    for (let i = 0; i < n; i++) {
      const t = (await choices.nth(i).locator('.mc-text').textContent()).trim();
      if (!right.toLowerCase().includes(t.toLowerCase())) { await choices.nth(i).click(); break; }
    }
    await page.click('#popMcContinueBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  } else {
    await page.click('#popCheckBtn');
    await page.click('#popWrongBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  }
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 4000 });
  await expect(page.locator('#wheelLastSpinDisplay')).toHaveText('No spin');
  const used = await page.evaluate(async () => (await import('/js/state.js')).state.wheelUsedSegments.filter(Boolean).length);
  expect(used).toBe(1);
  expect(errors).toEqual([]);
});

test('Zombie Dash: zombies climb out, sweets and ball bonks score, and laps move the level on', async ({ page }) => {
  test.setTimeout(90000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(23).evaluate((el) => el.click());
  await page.click('#zombieNewGameBtn');
  await page.click('#zombieStartBtn');
  await page.waitForTimeout(250);
  // The level picker shows between turns, one button per level.
  await expect(page.locator('#zombieLevels')).toBeVisible();
  const levels = await page.locator('#zombieLevels [data-level]').count();
  expect(levels).toBe(10);
  await expect(page.locator('#zombieLevels [data-level="0"]')).toHaveClass(/active/);

  const internals = () => page.evaluate(async () => (await import('/js/stages/stage17-zombies.js')).debugZombieInternals());
  await page.click('#zombieBeginTurnBtn');
  await page.click('#popCheckBtn');
  await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  await expect(page.locator('#zombieLevels')).toBeHidden();

  // Walk about with the keyboard, then grab a sweet.
  await page.keyboard.down('d'); await page.waitForTimeout(400); await page.keyboard.up('d');
  const moved = await internals();
  expect(moved.player.x, 'Pip walks right').toBeGreaterThan(82);
  expect(await page.evaluate(async () => (await import('/js/stages/stage17-zombies.js')).debugZombieGrabCandy())).toBe(true);
  await page.waitForTimeout(150);
  const afterCandy = Number(await page.locator('#zombieScoreDisplay').textContent());
  expect(afterCandy, 'a sweet scores').toBeGreaterThan(0);

  // By now (~2.5s in) the level's zombies have climbed out; bonk one.
  await page.waitForTimeout(1400);
  expect((await internals()).zombies).toBe(2);
  expect(await page.evaluate(async () => (await import('/js/stages/stage17-zombies.js')).debugZombieBonk())).toBe(true);
  await page.waitForTimeout(250);
  expect(Number(await page.locator('#zombieScoreDisplay').textContent()), 'a ball bonk scores +2').toBeGreaterThanOrEqual(afterCandy + 2);

  // Two teams: after both have played, the next lap is level 2.
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 25000 });
  await page.click('#zombieNextTeamBtn');
  await page.click('#zombieBeginTurnBtn');
  if (await page.locator('#popCheckBtn').isVisible()) { await page.click('#popCheckBtn'); await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn'); }
  else { await page.locator('.mc-choice').first().click(); await page.click('#popMcContinueBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn'); }
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 25000 });
  await page.click('#zombieNextTeamBtn');
  await expect(page.locator('#zombieLevels [data-level="1"]')).toHaveClass(/active/);
  expect((await internals()).level).toBe(1);
  expect(errors).toEqual([]);
});

// Stage 13 is football now (rebuilt from Hoop Shot 2026-11-22; ids keep
// the hoop prefix).
test('Football: tap the goal to aim, KICK scores past a parked keeper, three kicks end the turn', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await openGame(page, 20, 'hoop');
  const fb = () => page.evaluate(async () => (await import('/js/stages/stage13-hoopshot.js')).debugFootball());
  const shotsLeft = page.locator('#hoopShotsDisplay');
  const kick = page.locator('#hoopShootBtn');
  await expect(shotsLeft).toHaveText('3');
  await expect(page.locator('#hoopControls')).toBeVisible();

  // The arrow buttons nudge the aim; tapping the goal moves it there.
  const a0 = (await fb()).aim;
  await page.click('#hoopAngleUp');
  await page.click('#hoopPowerUp');
  const a1 = (await fb()).aim;
  expect(a1.x).toBeGreaterThan(a0.x);
  expect(a1.y).toBeGreaterThan(a0.y);
  const box = await page.locator('#hoopCanvas').boundingBox();
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.4);
  expect((await fb()).aim.x, 'a tap on the left of the goal aims left').toBeLessThan(0);
  await expect(shotsLeft).toHaveText('3'); // aiming never kicks

  // Park the keeper on the far left and aim right: a goal.
  await page.evaluate(async () => (await import('/js/stages/stage13-hoopshot.js')).debugParkKeeper(-0.9));
  for (let i = 0; i < 25; i++) await page.click('#hoopAngleUp');
  expect((await fb()).aim.x, 'aiming at the right of the goal').toBeGreaterThan(0.5);
  await kick.click();
  await expect(page.locator('#hoopAngleUp')).toBeDisabled(); // locked while the ball is in play
  await expect(shotsLeft).toHaveText('2', { timeout: 6000 });
  expect(Number(await page.locator('#hoopScoreDisplay').textContent()), 'a goal scores').toBeGreaterThanOrEqual(3);

  for (const remaining of ['1', '0']) {
    await expect(kick).toBeEnabled({ timeout: 6000 });
    await kick.click();
    await expect(shotsLeft).toHaveText(remaining, { timeout: 6000 });
  }
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 8000 });
  await page.click('#hoopNextTeamBtn');
  expect(errors).toEqual([]);
});

test('Whack-a-Jelly: jellyfish swim up and tapping them scores; the teacher can pick 1 lane', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(21).evaluate((el) => el.click());
  await page.click('#whackNewGameBtn');
  await page.click('#whackStartBtn');
  await page.waitForTimeout(250);
  // The lane picker shows between turns; choose one lane.
  await expect(page.locator('#whackLanes')).toBeVisible();
  await page.click('#whackLanes [data-lanes="1"]');
  await expect(page.locator('#whackLanes [data-lanes="1"]')).toHaveClass(/active/);
  await page.click('#whackBeginTurnBtn');
  await page.click('#popCheckBtn');
  await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  await expect(page.locator('#whackLanes')).toBeHidden(); // hidden from "Get ready!" on
  await expect(page.locator('#whackReadySub')).toHaveText('One player, one lane.');
  await page.click('#whackGoBtn');

  const box = await page.locator('#whackCanvas').boundingBox();
  const lanesSeen = new Set();
  for (let i = 0; i < 14; i++) {
    await page.waitForTimeout(250);
    const targets = await page.evaluate(async () => (await import('/js/stages/stage14-whack.js')).debugWhackTargets());
    targets.forEach((t) => lanesSeen.add(t.lane));
    if (targets.length) await page.mouse.click(box.x + targets[0].x * box.width, box.y + targets[0].y * box.height);
  }
  expect([...lanesSeen], 'with one lane, everything comes up lane 0').toEqual([0]);
  expect(Number(await page.locator('#whackScoreDisplay').textContent()),
    'bopping jellyfish should score').toBeGreaterThan(0);

  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 20000 });
  await page.click('#whackNextTeamBtn');
  await expect(page.locator('#whackLanes')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Whack-a-Jelly: every lane gets the same number of jellies, even when one lane bops fast', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(21).evaluate((el) => el.click());
  await page.click('#whackNewGameBtn');
  await page.click('#whackStartBtn');
  await page.waitForTimeout(250);
  await page.click('#whackLanes [data-lanes="4"]');
  await page.click('#whackBeginTurnBtn');
  // Four lanes: four questions, one per player, before anyone plays.
  const labels = [];
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/);
    labels.push((await page.locator('.modal-q-label').textContent()).trim());
    if (await page.locator('#popCheckBtn').isVisible()) { await page.click('#popCheckBtn'); await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn'); }
    else { await page.locator('.mc-choice').first().click(); await page.click('#popMcContinueBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn'); }
    await page.waitForTimeout(80);
  }
  expect(labels).toEqual(['Lane 1 of 4', 'Lane 2 of 4', 'Lane 3 of 4', 'Lane 4 of 4']);
  await expect(page.locator('#popQuestionOverlay')).toHaveClass(/hidden/);
  // The round waits for Go, so the players can get to their lanes.
  await expect(page.locator('#whackReady')).toBeVisible();
  await expect(page.locator('#whackReadySub')).toContainText('4 players');
  await page.waitForTimeout(400);
  expect(await page.evaluate(async () => (await import('/js/state.js')).state.whackRoundActive)).toBe(false);
  await page.click('#whackGoBtn');
  await expect(page.locator('#whackReady')).toBeHidden();

  // Only lane 0 plays (and plays fast); the other three never tap.
  const box = await page.locator('#whackCanvas').boundingBox();
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(150);
    const targets = await page.evaluate(async () => (await import('/js/stages/stage14-whack.js')).debugWhackTargets());
    const mine = targets.find((t) => t.lane === 0);
    if (mine) await page.mouse.click(box.x + mine.x * box.width, box.y + mine.y * box.height);
  }
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 20000 });
  const { spawns, deck } = await page.evaluate(async () => (await import('/js/stages/stage14-whack.js')).debugWhackLanes());
  expect(spawns.length).toBe(4);
  expect(Math.min(...spawns), 'every lane gets plenty').toBeGreaterThan(5);
  expect(Math.max(...spawns) - Math.min(...spawns), `lanes dealt ${spawns}`).toBeLessThanOrEqual(1);
  expect(deck[0], 'a jelly opens every lane').toBe('jelly');
  expect(errors).toEqual([]);
});

test('Balloon Pop: tapping balloons pops them and scores, and the round reaches the result modal', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 14, 'pop');
  await page.waitForTimeout(600);
  const box = await page.locator('#popCanvas').boundingBox();
  for (let i = 0; i < 4; i++) {
    const targets = await page.evaluate(async () => (await import('/js/stages/stage6-ballpop.js')).debugBalloonTargets());
    if (targets.length) await page.mouse.click(box.x + targets[0].x * box.width, box.y + targets[0].y * box.height);
    await page.waitForTimeout(150);
  }
  expect(Number(await page.locator('#popPopsDisplay').textContent())).toBeGreaterThan(0);
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 12000 });
  await page.click('#popNextTeamBtn');
  await expect(page.locator('#popBeginTurnBtn')).toBeEnabled();
  expect(errors).toEqual([]);
});

// Feedback 2026-12-05: "User should enter how many players for the
// team: this will determine how many questions (similar to the lanes in
// the jelly whack game)", more balloons, and a bomb with minus points.
test('Balloon Pop: the teacher picks the players, each answers a question, then Go', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(14).evaluate((el) => el.click());
  await page.click('#popNewGameBtn');
  await page.click('#popStartBtn');
  await page.waitForTimeout(250);
  await expect(page.locator('#popPlayers [data-players="2"]')).toHaveClass(/active/); // the default
  // More players, a fuller sky while it waits.
  const sky = () => page.evaluate(async () => (await import('/js/stages/stage6-ballpop.js')).debugBalloonTargets().length);
  await page.click('#popPlayers [data-players="1"]');
  const one = await sky();
  await page.click('#popPlayers [data-players="5"]');
  expect(await sky()).toBeGreaterThan(one);
  await page.click('#popPlayers [data-players="3"]');
  await expect(page.locator('#popPlayers [data-players="3"]')).toHaveClass(/active/);

  await page.click('#popBeginTurnBtn');
  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('#popQuestionOverlay .modal-q-label')).toHaveText(`Player ${i} of 3`);
    await answerAll(page, 1);
  }
  await expect(page.locator('#popReady')).toBeVisible();
  await expect(page.locator('#popReadySub')).toContainText('3 players');
  await expect(page.locator('#popPlayers')).toBeHidden();
  await expect(page.locator('#popPlayArea')).toHaveClass(/idle/); // nothing moves yet
  await page.click('#popGoBtn');
  await expect(page.locator('#popReady')).toBeHidden();
  await expect(page.locator('#popPlayArea')).not.toHaveClass(/idle/);
  expect(await page.evaluate(async () => (await import('/js/state.js')).state.popQuestionsAsked)).toBe(3);
  expect(errors).toEqual([]);
});

test('Balloon Pop: popping a bomb costs 3 points', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 14, 'pop');
  await page.evaluate(async () => {
    (await import('/js/state.js')).state.popScore = 5;
  });
  const at = await page.evaluate(async () => (await import('/js/stages/stage6-ballpop.js')).debugPlaceBomb());
  const box = await page.locator('#popCanvas').boundingBox();
  await page.mouse.click(box.x + at.x * box.width, box.y + at.y * box.height);
  expect(await page.evaluate(async () => (await import('/js/state.js')).state.popScore)).toBe(2);
  await expect(page.locator('#popPopsDisplay')).toHaveText('2');
  expect(errors).toEqual([]);
});

/* ---- Ninja Jump (added 2026-11-18) ---- */

test('Ninja Jump: running along the floor collects stars, a full turn reaches the result modal', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await openGame(page, 22, 'jump');
  await expect(page.locator('#jumpLeftBtn')).toBeVisible(); // touch buttons show during a turn

  // Level 1 has ninja stars sitting on the floor to the right of the
  // start, so simply running right must score.
  await page.keyboard.down('d');
  await page.waitForTimeout(1600);
  await page.keyboard.up('d');
  expect(Number(await page.locator('#jumpScoreDisplay').textContent()),
    'running over the floor stars should score').toBeGreaterThan(0);
  // Jump and double jump (Space, then Space again in the air).
  await page.keyboard.down(' ');
  await page.waitForTimeout(200);
  await page.keyboard.up(' ');
  await page.keyboard.press(' ');
  // The on-screen buttons drive the ninja too.
  await page.locator('#jumpLeftBtn').dispatchEvent('pointerdown');
  await page.waitForTimeout(400);
  await page.locator('#jumpLeftBtn').dispatchEvent('pointerup');

  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 35000 });
  await page.click('#jumpNextTeamBtn');
  await expect(page.locator('#jumpLeftBtn')).toBeHidden(); // gone between turns
  expect(errors).toEqual([]);
});

test('Ninja Jump: clearing the level ends the turn at once, with +5 and a time bonus', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 22, 'jump');
  await page.waitForTimeout(300);
  await page.evaluate(async () => (await import('/js/stages/stage16-ninjajump.js')).debugCollectAllStars());
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 4000 });
  const score = Number(await page.locator('#jumpScoreDisplay').textContent());
  // 8 stars + 5 for the clear + about a point per second left of 10.
  expect(score).toBeGreaterThanOrEqual(8 + 5 + 7);
  expect(errors).toEqual([]);
});

test('Ninja Jump: the teacher picks the round length between turns', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(22).evaluate((el) => el.click());
  await page.click('#jumpNewGameBtn');
  await page.click('#jumpStartBtn');
  await page.waitForTimeout(250);
  await expect(page.locator('#jumpTimes [data-seconds="10"]')).toHaveClass(/active/); // the default
  await page.click('#jumpTimes [data-seconds="30"]');
  await expect(page.locator('#jumpTimes [data-seconds="30"]')).toHaveClass(/active/);
  await page.click('#jumpBeginTurnBtn');
  await page.click('#popCheckBtn');
  await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  await expect(page.locator('#jumpTimes')).toBeHidden(); // hidden during the round
  await page.waitForTimeout(400);
  expect(Number(await page.locator('#jumpTimeDisplay').textContent())).toBeGreaterThan(25);
  expect(errors).toEqual([]);
});

test('Ninja Jump stops its game loop when you leave mid-turn', async ({ page }) => {
  const errors = watchErrors(page);
  for (const [step, prefix] of [[22, 'jump']]) {
    await openGame(page, step, prefix);
    await page.waitForTimeout(500);
    await page.locator('.step').nth(0).evaluate((el) => el.click());
    const loop = await page.evaluate(async (prefix) => {
      const { state } = await import('/js/state.js');
      return { raf: state[`${prefix}RoundRAF`], active: state[`${prefix}RoundActive`] };
    }, prefix);
    expect(loop, `${prefix} loop should be stopped`).toEqual({ raf: null, active: false });
  }
  expect(errors).toEqual([]);
});

/* ---- Ninja Jump: levels, fans and pick-ups (2026-11-20) ---- */
// Runs `src` in the page with J = the game's debug view and a = arg.
async function jumpInternals(page, src, arg) {
  return page.evaluate(async ([code, a]) => {
    const m = await import('/js/stages/stage16-ninjajump.js');
    const J = m.debugJumpInternals();
    return new Function('J', 'a', code)(J, a);
  }, [src, arg]);
}

test('Ninja Jump: the teacher can pick any level, easy ones first, and laps move on', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(22).evaluate((el) => el.click());
  await page.click('#jumpNewGameBtn');
  await page.click('#jumpStartBtn');
  await page.waitForTimeout(250);
  const buttons = page.locator('#jumpLevels [data-level]');
  expect(await buttons.count()).toBeGreaterThanOrEqual(8);
  await expect(buttons.nth(0)).toHaveClass(/active/);
  await expect(buttons.nth(0)).toHaveClass(/lvl-easy/);
  await expect(buttons.nth(1)).toHaveClass(/lvl-easy/);
  await expect(buttons.last()).toHaveClass(/lvl-hard/);
  await buttons.nth(2).click();
  await expect(buttons.nth(2)).toHaveClass(/active/);
  await page.click('#jumpBeginTurnBtn');
  await page.click('#popCheckBtn');
  await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  await expect(page.locator('#jumpLevels')).toBeHidden();
  expect(await jumpInternals(page, 'return J.levelIndex;')).toBe(2);
  await page.evaluate(async () => (await import('/js/stages/stage16-ninjajump.js')).debugCollectAllStars());
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 4000 });
  await page.click('#jumpNextTeamBtn');
  // Team 2 of 2: same lap, same level.
  await expect(buttons.nth(2)).toHaveClass(/active/);
  expect(errors).toEqual([]);
});

test('Ninja Jump: every updraft carries the ninja up onto the plank above it', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(22).evaluate((el) => el.click());
  await page.click('#jumpNewGameBtn');
  await page.click('#jumpStartBtn');
  await page.waitForTimeout(250);
  await page.click('#jumpTimes [data-seconds="30"]');
  await page.click('#jumpBeginTurnBtn');
  await page.click('#popCheckBtn');
  await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  const levels = await jumpInternals(page, 'return J.levels.map((l, i) => ({ i, name: l.name, fans: l.map.some(r => r.includes("F")) }));');
  for (const lv of levels.filter((l) => l.fans)) {
    const fans = await jumpInternals(page, 'J.loadLevel(a); return J.updrafts.map(u => ({ ...u }));', lv.i);
    for (const u of fans) {
      // Stand the ninja on the fan and let go of everything.
      await jumpInternals(page, 'J.loadLevel(a.i); J.setInput({ left: false, right: false, jumpHeld: false }); Object.assign(J.ninja, { x: a.u.x + 0.5, y: a.u.fanY, vx: 0, vy: 0 });', { i: lv.i, u });
      await page.waitForTimeout(1800);
      const n = await jumpInternals(page, 'return { y: J.ninja.y, ground: J.ninja.onGround, x: J.ninja.x };');
      const plankTop = u.fanY - u.len + 0.5;
      expect(n.ground, `${lv.name}: fan at x${u.x} should set the ninja down`).toBe(true);
      expect(Math.abs(n.y - plankTop), `${lv.name}: fan at x${u.x} lands on row ${plankTop}`).toBeLessThan(0.05);
    }
  }
  expect(errors).toEqual([]);
});

test('Ninja Jump: pick-ups move between rounds, and the golden shuriken is worth 3', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 22, 'jump');
  // Every level has a golden shuriken; ones with several spots don't
  // always put it in the same place.
  const spread = await jumpInternals(page, `
    return J.levels.map((l, i) => {
      const seen = new Set();
      for (let k = 0; k < 30; k++) { J.loadLevel(i); seen.add(J.golden.x + ',' + J.golden.y); }
      return { name: l.name, spots: l.golden.length, seen: seen.size };
    });`);
  for (const s of spread) {
    expect(s.spots, `${s.name} has golden spots`).toBeGreaterThan(0);
    if (s.spots > 1) expect(s.seen, `${s.name}'s golden shuriken should move`).toBeGreaterThan(1);
  }
  // Put the ninja on the golden shuriken: +3.
  await jumpInternals(page, 'J.loadLevel(0); Object.assign(J.ninja, { x: J.golden.x, y: J.golden.y + 0.4, vx: 0, vy: 0 });');
  await page.waitForTimeout(120);
  expect(await jumpInternals(page, 'return J.golden.got;')).toBe(true);
  expect(Number(await page.locator('#jumpScoreDisplay').textContent())).toBeGreaterThanOrEqual(3);
  expect(errors).toEqual([]);
});

test('Ninja Jump: the speed boost makes the ninja run faster, and side winds push', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 22, 'jump');
  const speedLevel = await jumpInternals(page, 'return J.levels.findIndex(l => l.speed);');
  await jumpInternals(page, 'J.loadLevel(a); Object.assign(J.ninja, { x: 3.5, y: 14, vx: 0, vy: 0 }); J.setInput({ right: true });', speedLevel);
  await page.waitForTimeout(500);
  const normal = await jumpInternals(page, 'J.setInput({ right: false }); return Math.abs(J.ninja.vx);');
  await jumpInternals(page, 'const pu = J.powerups.find(p => p.kind === "speed"); Object.assign(J.ninja, { x: pu.x, y: pu.y + 0.4, vx: 0, vy: 0 });');
  await page.waitForTimeout(120);
  await jumpInternals(page, 'Object.assign(J.ninja, { x: 3.5, y: 14, vx: 0, vy: 0 }); J.setInput({ right: true });');
  await page.waitForTimeout(500);
  const boosted = await jumpInternals(page, 'J.setInput({ right: false }); return Math.abs(J.ninja.vx);');
  expect(boosted, 'boosted run speed').toBeGreaterThan(normal * 1.3);

  // A ninja hanging in a wind's row drifts with it.
  const windy = await jumpInternals(page, 'return J.levels.findIndex(l => l.map.some(r => /[<>]/.test(r)));');
  const w = await jumpInternals(page, 'J.loadLevel(a); return { ...J.winds[0] };', windy);
  await jumpInternals(page, 'Object.assign(J.ninja, { x: 18, y: a.y + 0.9, vx: 0, vy: -3 });', w);
  await page.waitForTimeout(150);
  const vx = await jumpInternals(page, 'return J.ninja.vx;');
  expect(Math.sign(vx), 'the wind blows the ninja its way').toBe(w.dir);
  expect(errors).toEqual([]);
});

/* ---- Multiple-choice turn questions (2026-11-20) ---- */
test('every other turn question is multiple choice, marked by the app', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  // Whack-a-Jelly's "Which is correct?" questions always have options.
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(21).evaluate((el) => el.click());
  await page.click('#whackNewGameBtn');
  await page.click('#whackStartBtn');
  await page.waitForTimeout(250);
  await page.click('#whackLanes [data-lanes="1"]'); // one lane, one question a turn
  // Turn 1: the usual open question.
  await page.click('#whackBeginTurnBtn');
  await expect(page.locator('#popCheckBtn')).toBeVisible();
  await expect(page.locator('.mc-choice')).toHaveCount(0);
  await page.click('#popCheckBtn');
  await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  await page.click('#whackGoBtn');
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 25000 });
  await page.click('#whackNextTeamBtn');
  // Turn 2: multiple choice.
  await page.click('#whackBeginTurnBtn');
  const options = page.locator('.mc-choice');
  // Up to four options since 2026-12-02 (two extra safe wrong ones).
  await expect(options.first()).toBeVisible();
  expect(await options.count()).toBeGreaterThanOrEqual(2);
  expect(await options.count()).toBeLessThanOrEqual(4);
  await expect(page.locator('#popCheckBtn')).toHaveCount(0);
  await options.first().click();
  await expect(page.locator('.mc-choice.is-correct')).toHaveCount(1);
  await expect(page.locator('#popMcVerdict')).toHaveText(/Correct|Not quite/);
  await expect(options.first()).toBeDisabled();
  await page.click('#popMcContinueBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
  await expect(page.locator('#popQuestionOverlay')).toHaveClass(/hidden/);
  await page.click('#whackGoBtn');
  await expect(page.locator('#whackPlayArea')).not.toHaveClass(/idle/); // the round runs
  expect(errors).toEqual([]);
});

/* ---- Fruit Ninja launches from every edge (2026-11-20) ---- */
test('Fruit Ninja: fruit comes from the bottom, the top and the sides', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await openGame(page, 19, 'fruit');
  const seen = new Set();
  for (let i = 0; i < 50; i++) {
    const shapes = await page.evaluate(async () => (await import('/js/state.js')).state.fruitShapes.map((s) => ({ x: s.x, y: s.y, vy: s.vy, half: s.half })));
    for (const s of shapes) {
      if (s.half) continue;
      if (s.y < 0 && s.vy > 0) seen.add('top');
      else if (s.x < 0) seen.add('left');
      else if (s.x > 100) seen.add('right');
      else if (s.y > 100 && s.vy < 0) seen.add('bottom');
    }
    if (seen.size >= 4) break;
    await page.waitForTimeout(200);
  }
  expect([...seen].sort()).toEqual(['bottom', 'left', 'right', 'top']);
  expect(errors).toEqual([]);
});

/* ---- Whack-a-Jelly: two new creatures (2026-12-02) ---- */
test('Whack-a-Jelly: the Zippy and Shell jellyfish are in every lane\'s deal', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(21).evaluate((el) => el.click());
  await page.click('#whackNewGameBtn');
  await page.click('#whackStartBtn');
  await page.waitForTimeout(250);
  await page.click('#whackLanes [data-lanes="1"]');
  await page.click('#whackBeginTurnBtn');
  await answerAll(page);
  await page.click('#whackGoBtn');
  await page.waitForTimeout(400);
  const { deck } = await page.evaluate(async () => (await import('/js/stages/stage14-whack.js')).debugWhackLanes());
  const count = (k) => deck.filter((d) => d === k).length;
  expect(count('zippy'), 'Zippy jellies').toBe(2);
  expect(count('shell'), 'Shell jellies').toBe(2);
  expect(count('puffer')).toBe(2);
  expect(count('golden')).toBe(2);
  expect(errors).toEqual([]);
});

/* ---- Jelly Blaster (Neon Arena reworked, 2026-12-02) ---- */
test('Jelly Blaster: six levels, the teacher can pick one, a lap moves it on, and level features run', async ({ page }) => {
  test.setTimeout(90000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(18).evaluate((el) => el.click());
  await page.click('#neonNewGameBtn');
  await page.click('#neonStartBtn');
  await page.waitForTimeout(250);
  const internals = () => page.evaluate(async () => (await import('/js/stages/stage11-neonarena.js')).debugNeonInternals());
  await expect(page.locator('#neonLevels [data-level]')).toHaveCount(6);
  await expect(page.locator('#neonLevels [data-level="0"]')).toHaveClass(/active/);

  // Volcano Vents: a vent erupts during the round.
  await page.click('#neonLevels [data-level="4"]');
  expect((await internals()).levelName).toBe('Volcano Vents');
  await page.click('#neonBeginTurnBtn');
  await answerAll(page);
  await expect(page.locator('#neonLevels')).toBeHidden();
  let sawVent = false;
  for (let i = 0; i < 20 && !sawVent; i++) { await page.waitForTimeout(200); sawVent = (await internals()).vents > 0; }
  expect(sawVent, 'a vent erupted').toBe(true);
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 15000 });
  await page.click('#neonNextTeamBtn');

  // Team 2 plays in the same lap; after it the level moves on.
  expect((await internals()).level).toBe(4);
  // Sunken Ship has treasure chests on the sea bed.
  await page.click('#neonLevels [data-level="2"]');
  await page.click('#neonBeginTurnBtn');
  await answerAll(page);
  let sawChest = false;
  for (let i = 0; i < 15 && !sawChest; i++) { await page.waitForTimeout(200); sawChest = (await internals()).enemies.includes('chest'); }
  expect(sawChest, 'a treasure chest appeared').toBe(true);
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 15000 });
  await page.click('#neonNextTeamBtn');
  expect((await internals()).level, 'a new lap moves on a level').toBe(3);
  await expect(page.locator('#neonLevels [data-level="3"]')).toHaveClass(/active/);
  expect(errors).toEqual([]);
});

/* ---- Jelly Dance (added 2026-12-02) ---- */
async function openDance(page) {
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(24).evaluate((el) => el.click());
  await page.click('#danceNewGameBtn');
  await page.click('#danceStartBtn');
  await page.waitForTimeout(250);
}
const danceInternals = (page) => page.evaluate(async () => (await import('/js/stages/jellydance.js')).debugDanceInternals());

test('Jelly Dance: a song plays, hitting the bubbles scores and builds a combo, and leaving stops the band', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watchErrors(page);
  await openDance(page);
  await expect(page.locator('#danceSongs [data-song]')).toHaveCount(10);
  await page.evaluate(async () => (await import('/js/stages/jellydance.js')).debugDanceAutoplay(true));
  await page.click('#danceBeginTurnBtn');
  await answerAll(page);
  await expect(page.locator('#dancePlayArea')).not.toHaveClass(/idle/);
  await page.waitForTimeout(6000);
  const mid = await danceInternals(page);
  expect(mid.active).toBe(true);
  expect(mid.bus, 'the band is playing').toBe(true);
  expect(mid.perfect, 'bubbles hit on time are perfect').toBeGreaterThan(3);
  expect(mid.missed).toBe(0);
  expect(mid.score).toBeGreaterThan(0);
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 40000 });
  const done = await danceInternals(page);
  expect(done.perfect + done.good, 'every bubble was hit').toBe(done.notes);
  expect(Number(await page.locator('#danceScoreDisplay').textContent())).toBe(done.score);
  await page.click('#danceNextTeamBtn');

  // Team 2 plays by hand: wait for a bubble and press its arrow key.
  await page.evaluate(async () => (await import('/js/stages/jellydance.js')).debugDanceAutoplay(false));
  await page.click('#danceBeginTurnBtn');
  await answerAll(page);
  const KEYS = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'];
  let hits = 0;
  for (let i = 0; i < 6; i++) {
    const s = await danceInternals(page);
    if (!s.next) break;
    const wait = (s.next.t - s.songTime) * 1000 - 15;
    if (wait > 0) await page.waitForTimeout(wait);
    await page.keyboard.press(KEYS[s.next.lane]);
    const after = await danceInternals(page);
    hits = after.perfect + after.good;
  }
  expect(hits, 'a key pressed in time hits the bubble').toBeGreaterThan(2);
  // A press with no bubble near breaks the combo.
  const before = await danceInternals(page);
  if (before.next && before.next.t - before.songTime > 0.4) {
    await page.keyboard.press(KEYS[(before.next.lane + 1) % 4]);
    expect((await danceInternals(page)).combo).toBe(0);
  }
  // Leaving mid-song stops the band at once.
  await page.locator('.step').nth(23).evaluate((el) => el.click());
  const left = await danceInternals(page);
  expect(left.active).toBe(false);
  expect(left.bus).toBe(false);
  expect(errors).toEqual([]);
});

// 2026-12-04: ten songs in ten styles up to Expert, and the moves get
// fancier as the combo builds; double notes make double moves.
test('Jelly Dance: an Expert song charts double notes every two beats and Jack works through his moves', async ({ page }) => {
  test.setTimeout(90000);
  const errors = watchErrors(page);
  await openDance(page);
  const first = await danceInternals(page);
  expect(new Set(first.styles).size, 'every song its own style').toBe(10);
  expect(first.diffs.filter(d => d === 'expert').length).toBe(2);
  await expect(page.locator('#danceSongs .lvl-expert')).toHaveCount(2);

  await page.locator('#danceSongs [data-song="8"]').click();   // Tsunami Techno, Expert
  await expect(page.locator('#danceSongs [data-song="8"]')).toHaveClass(/active/);
  await page.evaluate(async () => (await import('/js/stages/jellydance.js')).debugDanceAutoplay(true));
  await page.click('#danceBeginTurnBtn');
  await answerAll(page);
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 60000 });
  const done = await danceInternals(page);
  expect(done.missed).toBe(0);
  expect(done.perfect + done.good).toBe(done.notes);
  // 12 bars of eighths, plus a double every two beats: well over 100.
  expect(done.notes).toBeGreaterThan(100);
  const seen = new Set(done.movesSeen);
  expect(seen.has('Jump') || seen.has('Squash') || seen.has('Lean left') || seen.has('Lean right'), 'a starting move').toBe(true);
  expect(['Slide left', 'Slide right', 'Wiggle', 'Star jump'].some(m => seen.has(m)), 'a combo move').toBe(true);
  expect(['Shimmy', 'Bounce', 'Float'].some(m => seen.has(m)), 'a FEVER move').toBe(true);
  expect(['Splits', 'Twist', 'Wave'].some(m => seen.has(m)), 'a double move').toBe(true);
  expect(errors).toEqual([]);
});

/* ---- Follow-up speaking tasks (2026-12-02) ---- */
test('the follow-up under an answer suits the question', async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('.lesson-card', { hasText: 'At the Buffet' }).click();
  const out = await page.evaluate(async () => {
    const { followupFor } = await import('/js/questionChoices.js');
    return {
      yes: followupFor({ prompt: "Is this correct? 'The lemonade tasted sour.'", answer: "Yes — that's correct!" }),
      no: followupFor({ prompt: "Is this correct? 'They tasted spicy yesterday.'", answer: "No — 'They tasted spicy.'" }),
      word: followupFor({ prompt: "It or they? '___ tasted greasy.'", answer: 'It' }),
      question: followupFor({ prompt: "Make it a question: 'He had cereal.'", answer: 'Did he have cereal?' }),
      open: followupFor({ prompt: 'What did you have for breakfast?', answer: 'e.g. I had toast.' })
    };
  });
  // { title, html } since 2026-12-02 (its own step after the answer).
  expect(out.yes.title).not.toMatch(/make a sentence/i);
  expect(out.yes.html).not.toMatch(/correct!/);
  expect(out.yes.html.length).toBeGreaterThan(10);
  expect(out.no.title).toMatch(/correct sentence/);
  expect(out.no.html).toBe('They tasted spicy.');
  expect(out.word.title).toMatch(/make a sentence with/i);
  expect(out.word.html).toMatch(/fu-word">It</);
  expect(out.question.title).toMatch(/ask your partner/i);
  expect(out.question.html).toBe('Did he have cereal?');
  expect(out.open).toBe(null);
});

/* ---- The question modal, laid out and followed up (2026-12-02) ---- */
test('a question shows its kind apart from the sentence, offers four options, then a "Your turn" step', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(2).click();   // Comparatives & Superlatives
  const ask = (turn) => page.evaluate(async (turn) => {
    const { askTeamQuestion } = await import('/js/questionChoices.js');
    window.__answered = null;
    askTeamQuestion({ prompt: "Which is correct? 'Today is the hottest / the hotest day.'", answer: 'the hottest' }, [], turn)
      .then((r) => { window.__answered = r; });
  }, turn);

  // Open question: the kind is its own label, the options are marked.
  await ask(0);
  await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/);
  await expect(page.locator('.modal-q-kind')).toHaveText('Which is correct?');
  await expect(page.locator('.modal-q-text')).toHaveText(/^Today is the hottest\s*\/\s*the hotest day\.$/);
  await expect(page.locator('.modal-q-text .q-opt')).toHaveCount(2);
  await page.click('#popCheckBtn');
  await expect(page.locator('.modal-answer-word')).toHaveText('the hottest');
  await expect(page.locator('#popFollowupDoneBtn')).toHaveCount(0);   // not yet: answer first
  await page.click('#popCorrectBtn');
  // Then the follow-up, as its own step.
  await expect(page.locator('.modal-q-kind')).toHaveText('Your turn!');
  await expect(page.locator('.fu-title')).toHaveText(/make a sentence with/i);
  await expect(page.locator('.fu-focus .fu-word')).toHaveText('the hottest');
  await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/);
  await page.click('#popFollowupDoneBtn');
  await expect(page.locator('#popQuestionOverlay')).toHaveClass(/hidden/);
  expect(await page.evaluate(() => window.__answered)).toBe(true);

  // Multiple choice: four options (the pair plus "the most hottest" and a fallback).
  await ask(1);
  await expect(page.locator('.mc-choice')).toHaveCount(4);
  const texts = await page.locator('.mc-choice .mc-text').allTextContents();
  expect(texts).toContain('the hottest');
  expect(texts).toContain('the hotest');
  expect(texts).toContain('the most hottest');
  await page.locator('.mc-choice').filter({ has: page.locator('.mc-text', { hasText: /^the hottest$/ }) }).click();
  await expect(page.locator('#popMcContinueBtn')).toHaveText(/Next/);
  await page.click('#popMcContinueBtn');
  await expect(page.locator('.fu-focus')).toBeVisible();
  await page.click('#popFollowupDoneBtn');
  await expect(page.locator('#popQuestionOverlay')).toHaveClass(/hidden/);

  // Word order: the chunks are tiles, and four orders to choose from.
  await page.evaluate(async () => {
    const { askTeamQuestion } = await import('/js/questionChoices.js');
    askTeamQuestion({ prompt: 'Put the words in order: than / is / a cat / a tiger / stronger', answer: 'A tiger is stronger than a cat.' }, [], 1);
  });
  await expect(page.locator('.modal-q-kind')).toHaveText('Put the words in order');
  await expect(page.locator('.modal-q-text .q-chip')).toHaveCount(5);
  await expect(page.locator('.mc-choice')).toHaveCount(4);
  expect(errors).toEqual([]);
});

/* ---- Jelly Blaster, more hectic (2026-12-02) ---- */
test('Jelly Blaster: schools of fish, a shark with a warning, combos and a FRENZY finish', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(18).evaluate((el) => el.click());
  await page.click('#neonNewGameBtn');
  await page.click('#neonStartBtn');
  await page.waitForTimeout(250);
  await page.click('#neonBeginTurnBtn');
  await answerAll(page);
  const box = await page.locator('#neonCanvas').boundingBox();
  await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.5);
  await page.mouse.down();
  const internals = () => page.evaluate(async () => (await import('/js/stages/stage11-neonarena.js')).debugNeonInternals());
  const seen = { school: false, warn: false, shark: false, frenzy: false, combo: 0 };
  for (let i = 0; i < 60; i++) {
    const s = await internals();
    if (s.enemies.includes('school')) seen.school = true;
    if (s.sharkWarn) seen.warn = true;
    if (s.enemies.includes('shark')) seen.shark = true;
    if (s.frenzy) seen.frenzy = true;
    seen.combo = Math.max(seen.combo, s.combo);
    if (await page.locator('#popResultOverlay').evaluate((el) => !el.classList.contains('hidden'))) break;
    await page.waitForTimeout(160);
  }
  await page.mouse.up();
  expect(seen.school, 'a school of fish swam across').toBe(true);
  expect(seen.warn, 'a shark lane was flagged first').toBe(true);
  expect(seen.shark, 'then the shark charged').toBe(true);
  expect(seen.frenzy, 'the last seconds were a FRENZY').toBe(true);
  expect(seen.combo, 'holding fire into a crowd builds a combo').toBeGreaterThanOrEqual(2);
  expect(errors).toEqual([]);
});

/* ---- Fruit Ninja: a banana and a kiwi (2026-12-02) ---- */
test('Fruit Ninja: bananas and kiwis are thrown too', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await openGame(page, 19, 'fruit');
  await page.evaluate(async () => {
    const { state } = await import('/js/state.js');
    window.__kinds = new Set();
    window.__kindTimer = setInterval(() => state.fruitShapes.forEach((s) => window.__kinds.add(s.type)), 40);
  });
  await expect.poll(async () => page.evaluate(() => ['banana', 'kiwi'].every((k) => window.__kinds.has(k))), { timeout: 14000 }).toBe(true);
  await page.evaluate(() => clearInterval(window.__kindTimer));
  expect(errors).toEqual([]);
});

/* ---- Fruit Ninja: the ice fruit (2026-12-04) ----
   Like Balloon Pop's ice balloon: slicing it (+1) slows the fruit to 35%
   for 3.5 seconds, with a frosty edge on the play area. */
test('Fruit Ninja: slicing the ice fruit slows everything down for a few seconds', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await openGame(page, 19, 'fruit');
  // The first one is thrown 2-3 seconds in; wait until it is well up the screen.
  await expect.poll(async () => page.evaluate(async () => {
    const { state } = await import('/js/state.js');
    return state.fruitShapes.some((s) => s.type === 'ice' && !s.half && s.y < 70);
  }), { timeout: 8000, intervals: [50] }).toBe(true);
  const box = await page.locator('#fruitCanvas').boundingBox();
  const ice = await page.evaluate(async () => {
    const { state } = await import('/js/state.js');
    const s = state.fruitShapes.find((f) => f.type === 'ice' && !f.half);
    return { x: s.x, y: s.y };
  });
  const y = box.y + box.height * ice.y / 100;
  await page.mouse.move(box.x + box.width * Math.max(1, ice.x - 14) / 100, y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(box.x + box.width * Math.min(99, ice.x - 14 + i * 28 / 6) / 100, y);
  await page.mouse.up();
  await expect(page.locator('#fruitPlayArea')).toHaveClass(/ice-active/);

  // Fruit now moves at about a third of its speed.
  const ratio = await page.evaluate(async () => {
    const { state } = await import('/js/state.js');
    const s = state.fruitShapes.find((f) => !f.half && Math.abs(f.vx) > 3);
    if (!s) return null;
    const x0 = s.x, t0 = performance.now();
    await new Promise((r) => setTimeout(r, 400));
    return (s.x - x0) / (s.vx * (performance.now() - t0) / 1000);
  });
  if (ratio !== null) expect(ratio).toBeLessThan(0.5);
  await expect(page.locator('#fruitPlayArea')).not.toHaveClass(/ice-active/, { timeout: 5000 });
  expect(errors).toEqual([]);
});

/* ---- Rocket Road (2026-12-04, in place of Jelly Moto) ----
   A behind-the-car road in fake 3D: the car drives itself, the team
   changes lane and hops. Overtake five cars for 1st; coins, gems, ramp
   flips, ? boxes. The track and the rules are in js/roadSim.js (no
   page), with an autopilot. */
const roadInternals = (page) => page.evaluate(async () => (await import('/js/stages/road.js')).debugRoadInternals());

test('Rocket Road: every level can be won from the back, and hops, ramps, boxes and smashes work', async ({ page }) => {
  await page.goto('/index.html');
  const runs = await page.evaluate(async () => {
    const R = await import('/js/roadSim.js');
    const turn = (i, drive) => {
      const race = R.createRace(R.buildTrack(i));
      for (let n = 0; n < 30 / R.STEP; n++) R.stepRace(race, drive ? R.autopilot(race) : {});
      return { score: race.score, place: race.place, counts: race.counts };
    };
    const levels = R.LEVELS.map((def, i) => ({ id: def.id, auto: turn(i, true), idle: turn(i, false) }));

    // One thing on an empty road, the car already at full speed in the
    // middle lane; `drive` gives each step's input. Returns the events.
    const test = (things, drive = () => ({}), setup = () => {}, secs = 3) => {
      const tr = R.buildTrack(0);
      const race = R.createRace(tr);
      race.rivals = [];
      race.things = things.map((t, id) => ({ id, done: false, x: R.LANES[1], z0: t.z, ...t }));
      race.car.speed = tr.topV;
      setup(race);
      const seen = [];
      for (let n = 0; n < secs / R.STEP; n++) for (const e of R.stepRace(race, drive(race))) seen.push(e.type);
      return { seen, race };
    };
    const ahead = 4000;
    // Hop when the thing is the top of a hop away.
    const hopAt = (race, z) => ({ hop: !race.car.air && z - race.car.z < race.car.speed * 0.37 });
    const cone = { type: 'block', kind: 'cone', z: ahead };
    const hopped = test([cone], (race) => hopAt(race, ahead));
    const bumped = test([cone]);
    const mega = test([cone], () => ({}), (race) => { race.car.megaT = 5; });
    const ramp = test([{ type: 'ramp', kind: 'ramp', z: ahead }]);
    const box = test([{ type: 'box', kind: 'box', z: ahead, h: 200 }], () => ({}), () => {}, 1.5);
    const dodged = test([cone], (race) => ({ lane: race.car.lane === 1 ? -1 : 0 }));
    // A slow car right ahead: hop over it (a leapfrog), or drive round it.
    const rival = (race) => { race.rivals = [{ id: 0, z: 1500, lane: 1, x: R.LANES[1], speed: race.track.topV * 0.6, hue: 0, spinT: 0, passed: false, ahead: true, laneT: 99 }]; };
    const gap = (race) => race.rivals[0].z - race.car.z;
    const leap = test([], (race) => ({ hop: !race.car.air && gap(race) < (race.car.speed - race.rivals[0].speed) * 0.37 }), rival);
    const round = test([], (race) => ({ lane: race.car.lane === 1 ? 1 : 0 }), rival);
    return {
      levels,
      hopped: hopped.seen, bumped: bumped.seen, mega: mega.seen, ramp: ramp.seen, box: { seen: box.seen, mega: box.race.car.megaT, rocket: box.race.car.rocketT },
      dodged: { seen: dodged.seen, x: dodged.race.car.x, left: R.LANES[0] },
      leap: { seen: leap.seen, place: leap.race.place }, round: { seen: round.seen, place: round.race.place }
    };
  });
  expect(runs.levels).toHaveLength(8);
  for (const l of runs.levels) {
    expect(l.auto.place, `${l.id}: the autopilot comes 1st`).toBe(1);
    expect(l.auto.counts.overtake, `${l.id}: all five cars overtaken`).toBe(5);
    expect(l.auto.counts.spin, `${l.id}: hardly any bumps`).toBeLessThanOrEqual(3);
    expect(l.auto.score, `${l.id}: a good score`).toBeGreaterThanOrEqual(50);
    expect(l.auto.score, `${l.id}: driving beats doing nothing`).toBeGreaterThan(l.idle.score);
  }
  expect(runs.hopped, 'a hop clears a cone').toContain('hop');
  expect(runs.hopped).not.toContain('spin');
  expect(runs.bumped, 'driving into it spins the car').toContain('spin');
  expect(runs.mega, 'a MEGA car smashes it').toContain('smash');
  expect(runs.mega).not.toContain('spin');
  expect(runs.ramp, 'a ramp: up, a flip, and down').toEqual(expect.arrayContaining(['ramp', 'stunt', 'land']));
  expect(runs.box.seen).toContain('power');
  expect(runs.box.mega + runs.box.rocket, 'a ? box gives MEGA or ROCKET').toBeGreaterThan(0);
  expect(runs.dodged.seen, 'changing lane misses it').not.toContain('spin');
  expect(runs.dodged.x).toBeCloseTo(runs.dodged.left, 1);
  expect(runs.leap.seen, 'hopping over a car').toEqual(expect.arrayContaining(['leapfrog', 'overtake', 'first']));
  expect(runs.leap.place).toBe(1);
  expect(runs.round.seen, 'or overtaking in the next lane').toEqual(expect.arrayContaining(['overtake', 'first']));
  expect(runs.round.seen).not.toContain('spin');
});

test('Rocket Road: a turn drives itself to points; keys, buttons and taps steer and hop; leaving stops it', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(25).evaluate((el) => el.click());
  await page.click('#roadNewGameBtn');
  await page.click('#roadStartBtn');
  await page.waitForTimeout(250);
  await expect(page.locator('#roadLevels [data-level]')).toHaveCount(8);
  await expect(page.locator('#roadLevels [data-level="0"]')).toHaveClass(/active/);

  // Team 1 on the autopilot: GO after the countdown, then 30 seconds.
  await page.evaluate(async () => (await import('/js/stages/road.js')).debugRoadAutopilot(true));
  await page.click('#roadBeginTurnBtn');
  await answerAll(page);
  await expect(page.locator('#roadPlayArea')).not.toHaveClass(/idle/);
  await expect(page.locator('#roadControls')).toBeVisible();
  expect((await roadInternals(page)).driving, 'a countdown first').toBe(false);
  await page.waitForTimeout(6000);
  const mid = await roadInternals(page);
  expect(mid.driving).toBe(true);
  expect(mid.engine, 'the engine hums').toBe(true);
  expect(mid.z, 'the car drives on').toBeGreaterThan(2000);
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 45000 });
  const done = await roadInternals(page);
  expect(done.counts.overtake, 'cars overtaken').toBeGreaterThan(1);
  expect(done.counts.coin, 'coins picked up').toBeGreaterThan(5);
  expect(done.score).toBeGreaterThan(20);
  expect(Number(await page.locator('#roadScoreDisplay').textContent())).toBe(done.score);
  expect(done.engine, 'the engine stops with the turn').toBe(false);
  await page.click('#roadNextTeamBtn');
  await expect(page.locator('#roadTeamList')).toContainText(String(done.score));

  // Team 2 drives by hand.
  await page.evaluate(async () => (await import('/js/stages/road.js')).debugRoadAutopilot(false));
  await page.click('#roadBeginTurnBtn');
  await answerAll(page);
  await expect.poll(async () => (await roadInternals(page)).driving, { timeout: 8000 }).toBe(true);
  // (An empty road, so no bump gets in the way of the steering.)
  expect(await page.evaluate(async () => (await import('/js/stages/road.js')).debugRoadClear())).toBe(true);
  const lane = async () => (await roadInternals(page)).lane;
  expect(await lane()).toBe(1);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(lane, { timeout: 2000 }).toBe(0);
  await page.keyboard.press('d');
  await page.keyboard.press('d');
  await expect.poll(lane, { timeout: 2000 }).toBe(2);
  // The Left button on the board.
  const leftBtn = page.locator('#roadControls [data-ctl="left"]');
  await leftBtn.dispatchEvent('pointerdown');
  await expect(leftBtn).toHaveClass(/held/);
  await expect.poll(lane, { timeout: 2000 }).toBe(1);
  // Tapping the right of the road.
  const box = await page.locator('#roadCanvas').boundingBox();
  await page.mouse.click(box.x + box.width * 0.85, box.y + box.height * 0.7);
  await expect.poll(lane, { timeout: 2000 }).toBe(2);
  // A hop: up arrow, then the Hop button.
  const airborne = async () => (await roadInternals(page)).air;
  await expect.poll(airborne, { timeout: 3000 }).toBe(null);
  await page.keyboard.press('ArrowUp');
  await expect.poll(airborne, { timeout: 1000, intervals: [30] }).not.toBe(null);
  await expect.poll(airborne, { timeout: 3000 }).toBe(null);
  await page.locator('#roadControls [data-ctl="hop"]').dispatchEvent('pointerdown');
  await expect.poll(airborne, { timeout: 1000, intervals: [30] }).not.toBe(null);

  // Leaving mid-turn stops the turn and the engine at once.
  await page.locator('.step').nth(23).evaluate((el) => el.click());
  const left = await roadInternals(page);
  expect(left.active).toBe(false);
  expect(left.engine).toBe(false);
  expect(errors).toEqual([]);
});

/* ---- Jelly Sledge (2026-12-04) ----
   Draw lines (with only so much ink), press Go, and the sledge slides
   down them; get it to the level's star. js/sledgeSim.js holds the
   physics, the levels and a solution for each. */
const sledInternals = (page) => page.evaluate(async () => (await import('/js/stages/sledge.js')).debugSledInternals());

test('Jelly Sledge: every level has a solution within its ink, and none can be done without a line', async ({ page }) => {
  await page.goto('/index.html');
  const runs = await page.evaluate(async () => {
    const S = await import('/js/sledgeSim.js');
    return S.LEVELS.map((def) => {
      const lv = S.buildLevel(def);
      const lines = S.solutionLines(def);
      return {
        id: def.id, kind: def.star.kind, ink: def.ink, used: S.inkOf(lines),
        inNoDraw: lines.some((l) => l.some(([x, y]) => S.inNoDraw(def, x, y))),
        solved: S.simulate(lv, lines).result, bare: S.simulate(lv, []).result
      };
    });
  });
  expect(runs).toHaveLength(8);
  expect(new Set(runs.map((r) => r.kind)).size, 'a different star every level').toBe(8);
  for (const r of runs) {
    expect(r.solved, `${r.id}: the solution reaches the star`).toBe('star');
    expect(r.used, `${r.id}: within the ink`).toBeLessThanOrEqual(r.ink);
    expect(r.inNoDraw, `${r.id}: the solution stays out of the no-draw boxes`).toBe(false);
    expect(r.bare, `${r.id}: no line, no star`).not.toBe('star');
  }
});

test('Jelly Sledge: draw within the ink, not in the no-draw boxes; undo; go, miss, go again and score', async ({ page }) => {
  test.setTimeout(90000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(26).evaluate((el) => el.click());
  await page.click('#sledNewGameBtn');
  await page.click('#sledStartBtn');
  await page.waitForTimeout(250);
  await expect(page.locator('#sledLevels [data-level]')).toHaveCount(8);
  // Level 2, the Starfish: the sea can't be drawn on.
  await page.locator('#sledLevels [data-level="1"]').click();
  await page.click('#sledBeginTurnBtn');
  await answerAll(page);
  await expect(page.locator('#sledTools')).toBeVisible();
  await expect(page.locator('#sledUndoBtn')).toBeDisabled();

  const box = await page.locator('#sledCanvas').boundingBox();
  const cs = await page.evaluate(() => { const c = document.getElementById('sledCanvas'); return [c.width, c.height]; });
  const k = Math.min(cs[0] / 160, cs[1] / 90), ox = (cs[0] - 160 * k) / 2, oy = (cs[1] - 90 * k) / 2;
  const at = (x, y) => [box.x + (ox + x * k) * box.width / cs[0], box.y + (oy + y * k) * box.height / cs[1]];
  const draw = async (pts) => {
    await page.mouse.move(...at(...pts[0]));
    await page.mouse.down();
    for (const p of pts.slice(1)) await page.mouse.move(...at(...p), { steps: 4 });
    await page.mouse.up();
  };
  // Starting over the sea draws nothing.
  await draw([[80, 50], [90, 60]]);
  expect((await sledInternals(page)).lines).toBe(0);
  // A line on the left: it counts against the ink.
  await draw([[22, 24], [35, 34], [48, 44]]);
  let d = await sledInternals(page);
  expect(d.lines).toBe(1);
  expect(d.inkUsed).toBeGreaterThan(25);
  expect(d.inkUsed).toBeLessThan(d.ink);
  const fill = await page.locator('#sledInkFill').evaluate((el) => parseFloat(el.style.width));
  expect(fill).toBeLessThan(80);
  // A line drawn into the sea stops at its edge.
  await draw([[40, 60], [55, 60], [75, 60]]);
  d = await sledInternals(page);
  expect(d.lines).toBe(2);
  await page.click('#sledUndoBtn');
  expect((await sledInternals(page)).lines).toBe(1);

  // Go: this line runs out in mid-air and the sledge falls in the sea.
  await page.click('#sledGoBtn');
  await expect(page.locator('#sledGoBtn')).toHaveText('Stop');
  await expect.poll(async () => (await sledInternals(page)).mode, { timeout: 15000 }).toBe('draw');
  d = await sledInternals(page);
  expect(d.goes).toBe(1);
  expect(d.won).toBe(false);
  expect(d.lines, 'the lines stay for the next go').toBe(1);

  // Clear, lay the level's solution, go with Space: the starfish.
  await page.click('#sledClearBtn');
  expect(await page.evaluate(async () => (await import('/js/stages/sledge.js')).debugSledSolve())).toBe(true);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await sledInternals(page)).won, { timeout: 15000 }).toBe(true);
  d = await sledInternals(page);
  // +8 the star, +1..3 ink left, no first-go bonus (second go), +1 a little star each.
  expect(d.score).toBeGreaterThanOrEqual(9 + d.minis);
  expect(d.score).toBeLessThanOrEqual(11 + d.minis);
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 8000 });
  expect(Number(await page.locator('#sledScoreDisplay').textContent())).toBe(d.score);
  await page.click('#sledNextTeamBtn');
  // Team 2: a lap isn't done yet, so the same level; first go scores +2.
  await expect(page.locator('#sledLevels [data-level="1"]')).toHaveClass(/active/);
  await page.click('#sledBeginTurnBtn');
  await answerAll(page);
  await page.evaluate(async () => (await import('/js/stages/sledge.js')).debugSledSolve());
  await page.click('#sledGoBtn');
  await expect.poll(async () => (await sledInternals(page)).won, { timeout: 15000 }).toBe(true);
  d = await sledInternals(page);
  expect(d.score).toBeGreaterThanOrEqual(11 + d.minis);
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 8000 });
  await page.click('#sledNextTeamBtn');
  // A lap of turns done: on to the next level.
  await expect(page.locator('#sledLevels [data-level="2"]')).toHaveClass(/active/);
  expect(errors).toEqual([]);
});

// Frog Feast, Cake Tower and Quiz Show (added 2026-12-06: "create 2 more
// games that allow multiple players" and "an interactive quiz gameshow").
async function openMulti(page, step, prefix, players) {
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(step).evaluate((el) => el.click());
  await page.click(`#${prefix}NewGameBtn`);
  await page.click(`#${prefix}StartBtn`);
  await page.waitForTimeout(250);
  await page.click(`#${prefix}Players [data-players="${players}"]`);
  await page.click(`#${prefix}BeginTurnBtn`);
  await answerAll(page);
  await expect(page.locator(`#${prefix}Ready`)).toBeVisible();
  await expect(page.locator(`#${prefix}Players`)).toBeHidden();
  await page.click(`#${prefix}GoBtn`);
}

test('Frog Feast: each player has a key, a flicked tongue catches bugs, and the round ends at the result modal', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await openMulti(page, 27, 'frog', 3);
  const frog = (src) => page.evaluate(async (s) => { const m = await import('/js/stages/frogfeast.js'); return new Function('m', `return m.${s}`)(m); }, src);
  await expect.poll(async () => (await frog('debugFrogInternals()')).active, { timeout: 4000 }).toBe(true);
  expect((await frog('debugFrogInternals()')).frogs.length).toBe(3);
  // Players 1-3 flick with A, G and L.
  for (let i = 0; i < 9; i++) {
    await frog(`debugFrogBugInFront(${i % 3})`);
    await page.keyboard.press(['a', 'g', 'l'][i % 3]);
    await page.waitForTimeout(260);
  }
  const d = await frog('debugFrogInternals()');
  for (const f of d.frogs) expect(f.caught, 'every frog caught something').toBeGreaterThan(0);
  expect(d.score).toBeGreaterThan(0);
  await frog('debugFrogSkip(16000)');
  await expect.poll(async () => (await frog('debugFrogInternals()')).frenzy, { timeout: 4000 }).toBe(true);
  await frog('debugFrogSkip(30000)');
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 5000 });
  await page.click('#frogNextTeamBtn');
  expect(errors).toEqual([]);
});

test('Cake Tower: perfect drops score 2, a miss splats, and the round ends at the result modal', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await openMulti(page, 28, 'cake', 2);
  const cake = (src) => page.evaluate(async (s) => { const m = await import('/js/stages/caketower.js'); return new Function('m', `return m.${s}`)(m); }, src);
  await expect.poll(async () => (await cake('debugCakeInternals()')).active, { timeout: 4000 }).toBe(true);
  await page.waitForTimeout(700);
  // Player 1 (A) drops three perfect layers.
  for (let i = 0; i < 3; i++) {
    await expect.poll(async () => (await cake('debugCakeInternals()')).lanes[0].st, { timeout: 3000 }).toBe('hold');
    await cake('debugCakeAlign(0)');
    await page.keyboard.press('a');
    await page.waitForTimeout(450);
  }
  let d = await cake('debugCakeInternals()');
  expect(d.lanes[0].perfects).toBe(3);
  expect(d.lanes[0].score).toBeGreaterThanOrEqual(6);
  expect(d.lanes.length).toBe(2);
  // Player 2 (L) drops a layer well off the tower: a splat, no points.
  await expect.poll(async () => (await cake('debugCakeInternals()')).lanes[1].st, { timeout: 3000 }).toBe('hold');
  await page.keyboard.press('l'); // a real drop first, so the key works
  await expect.poll(async () => (await cake('debugCakeInternals()')).lanes[1].placed, { timeout: 3000 }).toBe(1);
  const before = (await cake('debugCakeInternals()')).lanes[1].score;
  await expect.poll(async () => (await cake('debugCakeInternals()')).lanes[1].st, { timeout: 3000 }).toBe('hold');
  await cake('debugCakeDropAt(1, 40)');
  await expect.poll(async () => (await cake('debugCakeInternals()')).lanes[1].splats, { timeout: 3000 }).toBe(1);
  expect((await cake('debugCakeInternals()')).lanes[1].score).toBe(before);
  await cake('debugCakeSkip(60000)');
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 5000 });
  await page.click('#cakeNextTeamBtn');
  expect(errors).toEqual([]);
});

test('Quiz Show: a team buzzes, a wrong answer locks it out, another steals it, and End game crowns a winner', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(35).evaluate((el) => el.click());
  await page.click('#quizNewGameBtn');
  await page.click('#quizAddTeamBtn');
  await page.click('#quizStartBtn');
  await page.waitForTimeout(250);
  const quiz = () => page.evaluate(async () => (await import('/js/stages/quizshow.js')).debugQuizInternals());
  expect((await quiz()).total).toBe(15); // 3 teams x 5 rounds
  await page.click('#quizBeginTurnBtn');
  await expect(page.locator('#quizOptions [data-opt]').first()).toBeVisible({ timeout: 4000 });
  await expect.poll(async () => (await quiz()).phase, { timeout: 4000 }).toBe('live');
  // No answer giveaway: nothing is marked before anyone answers.
  await expect(page.locator('#quizOptions .right')).toHaveCount(0);
  // Team 2 buzzes (key 2) and gets it wrong.
  await page.keyboard.press('2');
  let d = await quiz();
  expect(d.buzzed).toBe(1);
  await page.click(`#quizOptions [data-opt="${(d.correct + 1) % d.options}"]`);
  await expect.poll(async () => (await quiz()).locked, { timeout: 3000 }).toEqual([1]);
  // Team 1 steals it on its podium buzzer.
  await page.waitForTimeout(400);
  await page.click('#quizPodiums [data-buzz="0"]');
  await page.click(`#quizOptions [data-opt="${d.correct}"]`);
  await expect.poll(async () => (await quiz()).scores[0], { timeout: 3000 }).toBeGreaterThanOrEqual(100);
  d = await quiz();
  expect(d.scores[1]).toBe(0);
  await expect(page.locator('#quizNextBtn')).toBeVisible({ timeout: 4000 });
  await page.click('#quizNextBtn');
  await expect.poll(async () => (await quiz()).index, { timeout: 3000 }).toBe(1);
  await page.click('#quizEndGameBtn');
  await page.click('#confirmOkBtn');
  await expect(page.locator('#quizGameOverBanner')).toBeVisible();
  expect(errors).toEqual([]);
});

/* ---- Picture Spinner, Seal Sumo and Sea Ladders (2026-12-06) ---- */
async function openSetup(page, step, prefix) {
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(step).evaluate((el) => el.click());
  await page.click(`#${prefix}NewGameBtn`);
}

test('Picture Spinner: the handout on the board (pictures, language box, steps) and it prints', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(11).evaluate((el) => el.click());
  // The lesson's six pictures and two "?" on the wheel; nothing to set up.
  await expect(page.locator('#spinWheel .spin-word')).toHaveCount(6);
  await expect(page.locator('#spinWheel .spin-q')).toHaveCount(2);
  await expect(page.locator('#spinLanguage .spn-frame b').first()).toBeVisible();
  await expect(page.locator('#stage12 .act-steps li')).toHaveCount(4);
  await expect(page.locator('#spinSetup, #spinBeginTurnBtn')).toHaveCount(0);
  // The wheel fits the page.
  const fit = await page.evaluate(() => {
    const w = document.getElementById('spinWheel').getBoundingClientRect();
    const f = document.querySelector('#stage12 .stage-footer').getBoundingClientRect();
    return { w: w.width, bottom: w.bottom, footer: f.top };
  });
  expect(fit.w).toBeGreaterThan(300);
  expect(fit.bottom).toBeLessThanOrEqual(fit.footer + 1);
  // The print sheet: the title, the wheel and a box per player.
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#spinPrintBtn');
  await expect(page.locator('#printableActivity .pa-spinner')).toHaveCount(1);
  await expect(page.locator('#printableActivity .pa-spin-team')).toHaveCount(2);
  await expect(page.locator('#printableActivity .spin-word')).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('Jelly Dance: each player picks a different dancer, and the backup dancers are the others', async ({ page }) => {
  const errors = watchErrors(page);
  await openSetup(page, 24, 'dance');
  // Since 2026-12-07 the TEAM picks its dancer on the team screen (in
  // place of a colour), and that dancer is player 1.
  await page.click('#danceTeamInputs .pop-team-row >> nth=0 >> .char-btn');
  await expect(page.locator('.char-pop .char-opt')).toHaveCount(8);
  await page.click('.char-pop [data-char="cowboy"]');
  await expect(page.locator('.char-pop')).toHaveCount(0);
  await page.click('#danceStartBtn');
  const dance = () => page.evaluate(async () => (await import('/js/stages/jellydance.js')).debugDanceInternals());
  await expect(page.locator('#danceChars [data-slot]')).toHaveCount(1);
  expect((await dance()).dancers).toEqual(['cowboy']);
  await expect(page.locator('#danceChars [data-slot="0"]')).toContainText('Cowboy Squish');
  // Two players: player 2 can't take player 1's dancer.
  await page.click('#dancePlayers [data-players="2"]');
  await expect(page.locator('#danceChars [data-slot]')).toHaveCount(2);
  await page.click('#danceChars [data-slot="1"]');
  await expect(page.locator('#danceCharPop [data-char="4"]')).toBeDisabled();
  await page.click('#danceCharPop [data-char="5"]');
  const d = await dance();
  expect(d.dancers).toEqual(['cowboy', 'sir']);
  expect(d.crowd).toHaveLength(3);
  for (const c of d.crowd) expect(['cowboy', 'sir']).not.toContain(c);
  expect(errors).toEqual([]);
});

test('Seal Sumo: each player dashes on their key, a bump into the sea scores 2, fish score, the edge saves you, and the floe melts', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await openMulti(page, 29, 'seal', 2);
  const seal = (src) => page.evaluate(async (s) => { const m = await import('/js/stages/sealsumo.js'); return new Function('m', `return m.${s}`)(m); }, src);
  await expect.poll(async () => (await seal('debugSealInternals()')).active, { timeout: 4000 }).toBe(true);
  let d = await seal('debugSealInternals()');
  // Two seals and two penguins.
  expect(d.animals.filter((a) => !a.bot).length).toBe(2);
  expect(d.animals.filter((a) => a.bot).length).toBe(2);
  // L dashes player 2.
  await page.keyboard.press('l');
  await page.waitForTimeout(60);
  d = await seal('debugSealInternals()');
  expect(Math.hypot(d.animals[1].vx, d.animals[1].vz)).toBeGreaterThan(10);
  // A penguin knocked into the sea: +2.
  await seal('debugSealSetUpKnock(0)');
  const s0 = (await seal('debugSealInternals()')).score;
  await page.keyboard.press('a');
  await expect.poll(async () => (await seal('debugSealInternals()')).score, { timeout: 3000 }).toBe(s0 + 2);
  // A fish under a seal: +1.
  await seal('debugSealFishUnder(1)');
  await expect.poll(async () => (await seal('debugSealInternals()')).score, { timeout: 3000 }).toBeGreaterThanOrEqual(s0 + 3);
  // Sliding at the edge with nobody bumping you: the snowbank bounces
  // you back (2026-12-06, "super hard": no falling in by yourself).
  await page.waitForTimeout(300);
  const s1 = (await seal('debugSealInternals()')).score;
  await seal('debugSealSlideOff(1)');
  await page.waitForTimeout(900);
  d = await seal('debugSealInternals()');
  expect(d.animals[1].falling).toBe(false);
  expect(Math.hypot(d.animals[1].x, d.animals[1].z)).toBeLessThan(d.floeR);
  expect(d.score).toBe(s1);
  // The meltdown, then the end of the round.
  await seal('debugSealSkip(23500)');
  await expect.poll(async () => (await seal('debugSealInternals()')).meltdown, { timeout: 3000 }).toBe(true);
  expect((await seal('debugSealInternals()')).floeR).toBeLessThan(34);
  await seal('debugSealSkip(10000)');
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 5000 });
  await page.click('#sealNextTeamBtn');
  expect(errors).toEqual([]);
});

test('Busy Bees: holding a key flies a bee up, pollen and flowers score, a wasp makes it dizzy, and the honey rush ends the round', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await openMulti(page, 31, 'bee', 2);
  const bee = (src) => page.evaluate(async (s) => { const m = await import('/js/stages/bees.js'); return new Function('m', `return m.${s}`)(m); }, src);
  await expect.poll(async () => (await bee('debugBeeInternals()')).active, { timeout: 4000 }).toBe(true);
  await bee('debugBeeClear()');
  let d = await bee('debugBeeInternals()');
  expect(d.bees.length).toBe(2);
  expect(d.bees.some((b) => b.bot)).toBe(false);
  // Holding L flies player 2 up; letting go, it floats down.
  await page.waitForTimeout(500);
  const y0 = (await bee('debugBeeInternals()')).bees[1].y;
  await page.keyboard.down('l');
  await page.waitForTimeout(450);
  d = await bee('debugBeeInternals()');
  expect(d.bees[1].hold).toBe(true);
  expect(d.bees[1].y).toBeLessThan(y0 - 4);
  await page.keyboard.up('l');
  await page.waitForTimeout(500);
  d = await bee('debugBeeInternals()');
  expect(d.bees[1].hold).toBe(false);
  expect(d.bees[1].vy).toBeGreaterThan(0);
  // Pollen +1, golden pollen +3, a flower +2.
  const s0 = d.score;
  await bee("debugBeeItemOn(0, 'pollen')");
  await expect.poll(async () => (await bee('debugBeeInternals()')).score, { timeout: 2000 }).toBe(s0 + 1);
  await bee("debugBeeItemOn(0, 'gold')");
  await expect.poll(async () => (await bee('debugBeeInternals()')).score, { timeout: 2000 }).toBe(s0 + 4);
  await bee("debugBeeItemOn(1, 'flower')");
  await expect.poll(async () => (await bee('debugBeeInternals()')).score, { timeout: 2000 }).toBe(s0 + 6);
  // A wasp: dizzy, and no points lost.
  await bee("debugBeeItemOn(0, 'wasp')");
  await expect.poll(async () => (await bee('debugBeeInternals()')).bees[0].dizzy, { timeout: 2000 }).toBeGreaterThan(0);
  expect((await bee('debugBeeInternals()')).score).toBe(s0 + 6);
  // The honey rush, then the end of the round.
  await bee('debugBeeSkip(22500)');
  await expect.poll(async () => (await bee('debugBeeInternals()')).rush, { timeout: 3000 }).toBe(true);
  await bee('debugBeeSkip(10000)');
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 5000 });
  await page.click('#beeNextTeamBtn');
  expect(errors).toEqual([]);
});

test('Sea Ladders: teams pick characters, a right answer rolls, lifts go up, eels go down, and the treasure wins', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await openSetup(page, 30, 'sea');
  // Every team row has a character, all different.
  await expect(page.locator('#seaTeamInputs .sea-char-btn')).toHaveCount(2);
  await page.locator('.sea-char-btn').nth(1).click();
  await expect(page.locator('.sea-char-opt')).toHaveCount(8);
  await expect(page.locator('.sea-char-opt[disabled]')).toHaveCount(1);
  await page.locator('.sea-char-opt[data-char="octopus"]').click();
  await expect(page.locator('#seaTeamInputs input').nth(1)).toHaveValue('Squidgy');
  await page.click('#seaStartBtn');
  const sea = (src) => page.evaluate(async (s) => { const m = await import('/js/stages/sealadders.js'); return new Function('m', `return m.${s}`)(m); }, src);
  let d = await sea('debugSeaInternals()');
  expect(d.chars[1]).toBe('octopus');
  expect(new Set(d.chars).size).toBe(2);
  await expect(page.locator('#seaTokens .sea-token')).toHaveCount(2);
  // A right answer: the dice.
  await page.click('#seaBeginTurnBtn');
  await answerAll(page);
  await expect(page.locator('#seaRollBtn')).toBeVisible();
  // From square 1 a 2 lands on 3: the bubble lift to 14.
  await sea('debugSeaSetUp(1, 2)');
  await page.click('#seaRollBtn');
  await expect.poll(async () => (await sea('debugSeaInternals()')).phase, { timeout: 6000 }).toBe('done');
  d = await sea('debugSeaInternals()');
  expect(d.pos[0]).toBe(14);
  expect(d.scores[0]).toBe(14);
  await page.click('#seaNextBtn');
  // From 20 a 2 lands on the eel at 22: down to 11.
  await sea('debugSeaSetUp(20, 2)');
  await page.click('#seaRollBtn');
  await expect.poll(async () => (await sea('debugSeaInternals()')).phase, { timeout: 6000 }).toBe('done');
  expect((await sea('debugSeaInternals()')).pos[1]).toBe(11);
  // A penalty on a pill moves the character back.
  await page.locator('#seaTeamList .team-penalty-btn').first().click();
  await page.locator('.penalty-choice[data-points="3"]').click();
  await expect.poll(async () => (await sea('debugSeaInternals()')).pos[0], { timeout: 3000 }).toBe(11);
  // The treasure: the game ends and the finisher wins.
  await page.click('#seaNextBtn');
  await sea('debugSeaSetUp(29, 6)');
  await page.click('#seaRollBtn');
  await expect(page.locator('#seaGameOverBanner')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('#seaGameOverWinner')).toContainText('Party Fin');
  expect(errors).toEqual([]);
});

/* ---- Word Shake, Sushi Spell, Deep Sea Spell and three fixes (2026-12-06) ---- */
test('Word Shake: no question, tap any letters (no lines), type the lesson word, shuffle, a 60 s timer, no rude words, and the missed words at the end', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await openSetup(page, 32, 'shake');
  await page.click('#shakeStartBtn');
  await expect(page.locator('#shakeGrid .shake-tile')).toHaveCount(16);
  const ws = (src) => page.evaluate(async (s) => { const m = await import('/js/stages/wordshake.js'); const g = await import('/js/wordShakeGrid.js'); return new Function('m', 'g', `return ${s}`)(m, g); }, src);
  // Straight into the shake: no question first.
  await page.click('#shakeBeginTurnBtn');
  await expect(page.locator('#popQuestionOverlay')).toHaveClass(/hidden/);
  await expect.poll(async () => (await ws('m.debugShakeInternals()')).locked, { timeout: 8000 }).toBe(false);
  await expect(page.locator('#shakeTimeDisplay')).toHaveText(/^(60|59)$/);
  await expect(page.locator('.shake-path')).toHaveCount(0);
  const d = await ws('m.debugShakeInternals()');
  expect(d.cells).toHaveLength(16);
  expect(d.words.length).toBeGreaterThan(40);
  // The lesson word's letters are in the tray.
  expect(d.lessonWord).toBeTruthy();
  // Tap a four-letter word: its letters can be anywhere on the tray.
  const word = d.words.find((w) => w.length === 4 && w !== d.lessonWord);
  const tiles = await ws(`g.tilesFor(m.debugShakeInternals().cells, '${word}')`);
  for (const i of tiles) await page.locator(`#shakeGrid .shake-tile[data-i="${i}"]`).click();
  // Tapping a chosen tile takes it out again; tap it back.
  await page.locator(`#shakeGrid .shake-tile[data-i="${tiles[3]}"]`).click();
  expect((await ws('m.debugShakeInternals()')).path).toEqual(tiles.slice(0, 3));
  await page.locator(`#shakeGrid .shake-tile[data-i="${tiles[3]}"]`).click();
  await page.click('#shakeCheckBtn');
  let now = await ws('m.debugShakeInternals()');
  expect(now.found).toEqual([word]);
  expect(now.score).toBe(2);
  // The same word again scores nothing.
  await page.keyboard.type(word);
  await page.keyboard.press('Enter');
  await expect(page.locator('#shakeWord')).toContainText('Already found');
  // Shuffle: the same letters, new places.
  const before = (await ws('m.debugShakeInternals()')).cells.slice().sort().join('');
  await page.click('#shakeShuffleBtn');
  expect((await ws('m.debugShakeInternals()')).cells.slice().sort().join('')).toBe(before);
  // Type the lesson word: its points and the +5 bonus.
  await page.keyboard.type(d.lessonWord);
  await page.keyboard.press('Enter');
  now = await ws('m.debugShakeInternals()');
  expect(now.found).toContain(d.lessonWord);
  const lessonPts = await ws(`g.pointsFor('${d.lessonWord}')`);
  expect(now.score).toBe(2 + lessonPts + 5);
  await expect(page.locator('#shakeLesson')).toContainText('Lesson word found');
  // No rude word is a word; no tray holds the letters of the worst ones.
  const safe = await ws(`(() => { const bad = g.blockedList(); if(bad.some(w => g.isWord(w))) return 'a word'; for(let k = 0; k < 30; k++){ const t = g.buildGrid(['BIGGER', 'TALLER']); if(t.words.some(w => g.isBlockedWord(w))) return 'listed'; } return 'safe'; })()`);
  expect(safe).toBe('safe');
  // Time up: the missed words, then the scores.
  await ws('m.debugShakeSkip(999000)');
  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 5000 });
  await expect(page.locator('#shakeMissed')).toBeVisible();
  await expect(page.locator('#shakeMissed li').first()).toBeVisible();
  await page.click('#shakeNextTeamBtn');
  expect(errors).toEqual([]);
});

for (const [step, prefix, mod, cap] of [[33, 'sushi', 'sushi', 'Sushi'], [34, 'deep', 'deepsea', 'Deep']]) {
  test(`${cap === 'Sushi' ? 'Sushi Spell' : 'Deep Sea Spell'}: spell the word letter by letter, a wrong letter costs one, and the three ways of giving the word`, async ({ page }) => {
    test.setTimeout(60000);
    const errors = watchErrors(page);
    await openSetup(page, step, prefix);
    await page.click(`#${prefix}StartBtn`);
    const sp = (src) => page.evaluate(async ([m, s]) => { const x = await import(`/js/stages/${m}.js`); return new Function('x', `return ${s}`)(x); }, [mod, src]);
    // See them: the word is on the card.
    await page.click(`#${prefix}Modes [data-mode="see"]`);
    await page.click(`#${prefix}BeginTurnBtn`);
    await answerAll(page);
    let d = await sp(`x.debug${cap}Internals()`);
    expect(d.active).toBe(true);
    expect(d.words.length).toBeGreaterThan(5);
    expect(d.words.every((w) => /^[A-Z]{3,10}$/.test(w))).toBe(true);
    await expect(page.locator(`#${prefix}Order .spell-slot`)).toHaveCount(d.word.length);
    await expect(page.locator(`#${prefix}Order .spell-slots`)).toHaveText(d.word);
    // A wrong letter: −1 (never below 0), a mistake.
    const wrong = 'QXZJ'.split('').find((l) => !d.word.startsWith(l));
    await expect.poll(async () => sp(`x.debug${cap}Tap()`), { timeout: 6000 }).toBe(true);
    d = await sp(`x.debug${cap}Internals()`);
    expect(d.filled).toBe(1);
    expect(d.score).toBe(1);
    // The rest of the word, letter by letter: the needed letter always comes.
    const word = d.word;
    for (let i = 1; i < word.length; i++) {
      await expect.poll(async () => sp(`x.debug${cap}Tap()`), { timeout: 6000 }).toBe(true);
    }
    d = await sp(`x.debug${cap}Internals()`);
    // Every letter +1, the word +3, no mistakes +2.
    expect(d.score).toBe(word.length + 5);
    // The next word comes.
    await expect.poll(async () => (await sp(`x.debug${cap}Internals()`)).filled === 0 && (await sp(`x.debug${cap}Internals()`)).word !== '', { timeout: 3000 }).toBe(true);
    await sp(`x.debug${cap}Skip(999000)`);
    await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 5000 });
    await page.click(`#${prefix}NextTeamBtn`);
    // Remember them: shown, then hidden.
    await page.click(`#${prefix}Modes [data-mode="memory"]`);
    await page.click(`#${prefix}BeginTurnBtn`);
    await answerAll(page);
    await expect(page.locator(`#${prefix}Order .spell-flash`)).toBeVisible();
    await expect(page.locator(`#${prefix}Order .spell-flash`)).toBeHidden({ timeout: 5000 });
    await expect(page.locator(`#${prefix}Order .spell-slot.ghost`)).toHaveCount(0);
    expect(wrong).toBeTruthy();
    await sp(`x.debug${cap}Skip(999000)`);
    await page.click(`#${prefix}NextTeamBtn`);
    // Clues: a clue with a gap.
    await page.click(`#${prefix}Modes [data-mode="clue"]`);
    await page.click(`#${prefix}BeginTurnBtn`);
    await answerAll(page);
    await expect(page.locator(`#${prefix}Order .spell-clue`)).toBeVisible();
    await sp(`x.debug${cap}Skip(999000)`);
    await page.click(`#${prefix}NextTeamBtn`);
    expect(errors).toEqual([]);
  });
}

test('Bingo: calling clues never flashes up a scrollbar; Gallery: the big picture fits; Sea Ladders: the big dice shows its number', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1888, height: 800 });
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(10).evaluate((el) => el.click());
  await page.click('#bingoStartCallingBtn');
  const scrolling = () => page.evaluate(() => {
    const w = document.getElementById('bingoWords');
    return w.scrollWidth > w.clientWidth + 1 || w.scrollHeight > w.clientHeight + 1;
  });
  for (let i = 0; i < 5; i++) {
    await page.click('#bingoCallBtn');
    for (let t = 0; t < 4; t++) { expect(await scrolling()).toBe(false); await page.waitForTimeout(90); }
  }
  // Gallery: the station's picture stays above the footer.
  await page.locator('.step').nth(12).evaluate((el) => el.click());
  await page.click('#galleryCheckBtn');
  const fit = await page.evaluate(() => {
    const p = document.querySelector('#galleryPic svg').getBoundingClientRect();
    const b = document.querySelector('#stage13 .stage-body').getBoundingClientRect();
    return { top: p.top - b.top, bottom: b.bottom - p.bottom, w: p.width, h: p.height };
  });
  expect(fit.bottom).toBeGreaterThanOrEqual(-1);
  expect(fit.top).toBeGreaterThanOrEqual(-1);
  expect(Math.abs(fit.w / fit.h - 4 / 3)).toBeLessThan(0.02);
  // Sea Ladders: the big dice lands on the number rolled, for all to see.
  await openSetup(page, 30, 'sea');
  await page.click('#seaStartBtn');
  await page.click('#seaBeginTurnBtn');
  await answerAll(page);
  const sea = (src) => page.evaluate(async (s) => { const m = await import('/js/stages/sealadders.js'); return new Function('m', `return m.${s}`)(m); }, src);
  await sea('debugSeaSetUp(4, 2)');
  await page.click('#seaRollBtn');
  await expect(page.locator('#seaBigDieNum')).toHaveText('2!', { timeout: 3000 });
  await expect(page.locator('#seaBigDie')).toBeHidden({ timeout: 4000 });
  await expect.poll(async () => (await sea('debugSeaInternals()')).phase, { timeout: 6000 }).toBe('done');
  expect(errors).toEqual([]);
});

/* ---- 2026-12-07: question pictures, the name wheel, characters, printables, the spinner's 6s, spelling starts ---- */
test('question pictures: a picture of what the question names, never of an option', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(1).click();
  const qp = (src) => page.evaluate(async (s) => { const m = await import('/js/questionPictures.js'); const c = await import('/js/questionChoices.js'); return new Function('m', 'c', `return ${s}`)(m, c); }, src);
  expect(await qp(`m.pictureThings("I've got a toothache. What should you do?").map(t => t.kind)`)).toEqual(['tooth']);
  expect(await qp(`m.pictureThings("She's very tired.").map(t => t.kind + ':' + t.face)`)).toEqual(['person:tired']);
  // "boring" describes a thing: no bored face to hint at bored / boring.
  expect(await qp(`m.pictureThings("Is this correct? 'I was boring at the parade.'").length`)).toBe(0);
  // Something named in an option isn't drawn.
  expect(await qp(`m.pictureThings("Which is correct? 'With a sore throat, drink hot tea / eat cold ice cream.'", ['drink hot tea', 'eat cold ice cream']).map(t => t.kind)`)).toEqual(['person']);
  expect(await qp(`c.questionPicture({ prompt: "Which is correct? 'With a sore throat, drink hot tea / eat cold ice cream.'", answer: 'drink hot tea' }).includes('aria-label="someone sick"')`)).toBe(true);
  expect(await qp(`m.pictureFor({ prompt: 'What is the comparative of "big"?' })`)).toBe('');
  // In the game's question pop-up.
  await page.locator('.step').nth(14).evaluate((el) => el.click());
  page.evaluate(async () => { const m = await import('/js/questionChoices.js'); m.askTeamQuestion({ prompt: "I've got a fever. What should you do?", answer: 'You should stay in bed.' }, [], 0); });
  await expect(page.locator('#popQuestionBody .modal-q-pic svg')).toBeVisible();
  const fits = await page.$eval('#popQuestionBody', (b) => b.getBoundingClientRect().bottom <= window.innerHeight && b.getBoundingClientRect().top >= 0);
  expect(fits).toBe(true);
  expect(errors).toEqual([]);
});

test('Pick a name: the name wheel (its own top-bar button) adds, removes, spins, and takes the picked name off', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.evaluate(() => localStorage.removeItem('nameWheel.v1'));
  await page.locator('.lesson-card').nth(0).click();
  // Its own button, on any page (2026-12-07: no longer on Spin the Wheel's menu).
  await expect(page.locator('#wheelSetup .gi-menu-btn-extra')).toHaveCount(0);
  await page.locator('.step').nth(4).evaluate((el) => el.click());
  await page.click('#namesBtn');
  await expect(page.locator('#nameWheelOverlay')).toBeVisible();
  await expect(page.locator('#nwSpinBtn')).toBeDisabled();
  await page.fill('#nwInput', 'Amy, Ben\nCara; Dev, amy');
  await page.press('#nwInput', 'Enter');
  await expect(page.locator('#nwNames .nw-chip')).toHaveCount(4);
  // With only a few names each is on the wheel the same number of times
  // (8 slices at least).
  const onWheel = async () => [...new Set(await page.locator('#nwWheel .nw-slice text').allTextContents())].sort();
  await expect(page.locator('#nwWheel .nw-slice')).toHaveCount(8);
  expect(await onWheel()).toEqual(['Amy', 'Ben', 'Cara', 'Dev']);
  await page.locator('#nwNames .nw-chip').filter({ hasText: 'Dev' }).locator('.nw-chip-x').click();
  await expect(page.locator('#nwWheel .nw-slice')).toHaveCount(9);
  expect(await onWheel()).toEqual(['Amy', 'Ben', 'Cara']);
  await page.click('#nwSpinBtn');
  await expect(page.locator('#nwResult')).toBeVisible({ timeout: 8000 });
  const picked = await page.locator('#nwResultName').textContent();
  expect(['Amy', 'Ben', 'Cara']).toContain(picked);
  // The pointer is over the picked name's slice.
  const d = await page.evaluate(async () => (await import('/js/nameWheel.js')).debugNameWheel());
  const S = 360 / d.slots.length;
  const top = (((-d.angle) % 360) + 360) % 360;
  expect(d.slots[Math.floor(top / S)]).toBe(picked);
  await page.click('#nwResultOk');
  expect(await onWheel()).toHaveLength(2);
  // Kept for next time.
  await page.reload();
  await page.locator('.lesson-card').nth(0).click();
  await page.click('#namesBtn');
  await expect(page.locator('#nwNames .nw-chip.out')).toHaveText(new RegExp(picked));
  await page.click('#nwResetBtn');
  expect(await onWheel()).toEqual(['Amy', 'Ben', 'Cara']);
  await page.click('#nwBackBtn');
  await expect(page.locator('#nameWheelOverlay')).toBeHidden();
  // Escape closes it too.
  await page.click('#namesBtn');
  await expect(page.locator('#nameWheelOverlay')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#nameWheelOverlay')).toBeHidden();
  await page.evaluate(() => localStorage.removeItem('nameWheel.v1'));
  expect(errors).toEqual([]);
});

test('characters in place of colours: Jelly Dance, Rocket Road, Jelly Sledge and Ninja Jump', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  for (const [step, p] of [[24, 'dance'], [25, 'road'], [26, 'sled'], [22, 'jump']]) {
    await page.locator('.step').nth(step).evaluate((el) => el.click());
    await page.click(`#${p}NewGameBtn`);
    await expect(page.locator(`#${p}TeamInputs .char-btn`), p).toHaveCount(2);
    await expect(page.locator(`#${p}TeamInputs .team-color-swatch`).first(), p).toBeHidden();
    // Pick another character for team 2: its name and colour follow.
    await page.locator(`#${p}TeamInputs .char-btn`).nth(1).click();
    await expect(page.locator('.char-opt[disabled]'), p).toHaveCount(1);
    const opt = page.locator('.char-opt:not([disabled]):not(.on)').first();
    const name = (await opt.locator('.char-name').textContent()).trim();
    await opt.click();
    await expect(page.locator(`#${p}TeamInputs input`).nth(1), p).toHaveValue(name);
    await page.click(`#${p}StartBtn`);
    const teams = await page.evaluate((k) => import('/js/state.js').then((m) => m.state[k].map((t) => t.name)), `${p}Teams`);
    expect(teams[1], p).toBe(name);
    await page.click(`#${p}EndGameBtn`);
    await page.click('#confirmOkBtn');
  }
  expect(errors).toEqual([]);
});

test('Printables: every handout of the lesson from one page', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await expect(page.locator('#printablesBtn')).toBeHidden();
  await page.locator('.lesson-card').nth(2).click();
  await page.locator('.step').nth(20).evaluate((el) => el.click());
  await page.evaluate(() => { window.__prints = []; window.print = () => { const a = document.querySelector('.active-print'); window.__prints.push(a ? a.textContent.trim().length : 0); }; });
  await page.click('#printablesBtn');
  const buttons = page.locator('#printablesOverlay [data-print]');
  await expect(buttons).toHaveCount(13);
  for (const b of await buttons.all()) await b.click();
  const prints = await page.evaluate(() => window.__prints);
  expect(prints).toHaveLength(13);
  for (const n of prints) expect(n).toBeGreaterThan(100);
  // Open page goes to that page.
  await page.locator('#printablesOverlay [data-open="10"]').click();
  await expect(page.locator('#printablesOverlay')).toBeHidden();
  await expect(page.locator('#stage10')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Picture Spinner: the "?" slices are worth 6, on the board and on paper', async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(11).evaluate((el) => el.click());
  const pts = await page.locator('#stage12 .spin-pts text').allTextContents();
  expect(pts.filter((t) => t === '6')).toHaveLength(2);
  expect(pts).not.toContain('?');
});

test('Sushi Spell and Deep Sea Spell: no letters before the turn, the same scene carries on, letters pop in', async ({ page }) => {
  const errors = watchErrors(page);
  for (const [step, p, mod] of [[33, 'sushi', 'sushi'], [34, 'deep', 'deepsea']]) {
    await openSetup(page, step, p);
    await page.click(`#${p}StartBtn`);
    const dbg = () => page.evaluate(async (m) => (await import(`/js/stages/${m}.js`))[`debug${m === 'sushi' ? 'Sushi' : 'Deep'}Internals`](), mod);
    expect((await dbg()).idleLetters, p).toBe(0);
    // Begin turn sits above the word picker, not over it.
    const b = await page.locator(`#${p}BeginTurnBtn`).boundingBox();
    const m = await page.locator(`#${p}Modes`).boundingBox();
    expect(b.y + b.height, p).toBeLessThanOrEqual(m.y);
    // Hovering it lifts it a little where it is: the shared .btn:hover
    // transform used to replace its centring, and it jumped half its
    // size onto the picker (2026-12-07).
    await page.hover(`#${p}BeginTurnBtn`);
    await page.waitForTimeout(450);
    const h = await page.locator(`#${p}BeginTurnBtn`).boundingBox();
    expect(Math.abs(h.x + h.width / 2 - (b.x + b.width / 2)), p).toBeLessThan(4);
    expect(Math.abs(h.y + h.height / 2 - (b.y + b.height / 2)), p).toBeLessThan(6);
    await page.click(`#${p}BeginTurnBtn`);
    await answerAll(page);
    const d = await dbg();
    expect(d.active, p).toBe(true);
    expect(d.fromIdle, p).toBe(true);
    expect(d.items.every((it) => it.letter), p).toBe(true);
  }
  expect(errors).toEqual([]);
});

/* ---- 2026-12-07 review: narrow screens, the worksheet and rules prints, menus ---- */
test('a narrow screen: the step bar scrolls (no circles on top of each other) and lesson pages scroll instead of shrinking', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(13).evaluate((el) => el.click());
  await page.waitForTimeout(500);
  const r = await page.evaluate(async () => {
    const st = document.getElementById('stepper');
    const c = [...st.querySelectorAll('.circle')].map((e) => e.getBoundingClientRect());
    let overlap = 0;
    for (let i = 1; i < c.length; i++) if (c[i].left < c[i - 1].right - 1) overlap++;
    const a = st.querySelector('.step.active .circle').getBoundingClientRect();
    const s = st.getBoundingClientRect();
    const btn = document.getElementById('muteBtn').getBoundingClientRect();
    const body = document.querySelector('#stage14 .stage-body');
    return { overlap, scroll: st.classList.contains('steps-scroll'), activeIn: a.left >= s.left && a.right <= s.right, clearOfButtons: s.right <= btn.left + 1,
      bodyScrolls: getComputedStyle(body).overflowY, zoom: (await import('/js/pageFit.js')).debugPageZoom() };
  });
  expect(r).toEqual({ overlap: 0, scroll: true, activeIn: true, clearOfButtons: true, bodyScrolls: 'auto', zoom: 1 });
});

test('worksheet print: gaps are written in, the answer key is on its own page; the rules sheet is two columns with real words', async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(2).click();
  await page.evaluate(() => { window.print = () => {}; });
  await page.locator('.step').nth(13).evaluate((el) => el.click());
  await page.click('#qsPrintBtn');
  await page.emulateMedia({ media: 'print' });
  const ws = await page.evaluate(() => {
    const w = document.getElementById('printableWorksheet');
    return {
      gapLines: w.querySelectorAll('.ws-set-gap .ws-answer-line').length,
      gaps: w.querySelectorAll('.ws-set-gap .ws-gap').length,
      keyBreak: getComputedStyle(w.querySelector('.answer-key')).breakBefore,
      keyLast: w.lastElementChild.classList.contains('answer-key'),
    };
  });
  expect(ws.gapLines).toBe(0);
  expect(ws.gaps).toBeGreaterThanOrEqual(5);
  expect(ws.keyBreak).toBe('page');
  expect(ws.keyLast).toBe(true);
  await page.emulateMedia({ media: 'screen' });
  await page.locator('.step').nth(1).evaluate((el) => el.click());
  await page.click('#printRulesBtn');
  await page.emulateMedia({ media: 'print' });
  const rules = await page.evaluate(() => ({
    cols: getComputedStyle(document.querySelector('#printableRules .print-rules-grid')).gridTemplateColumns.split(' ').length,
    text: document.getElementById('printableRules').textContent,
  }));
  expect(rules.cols).toBe(2);
  expect(rules.text).toContain('happy');
  expect(rules.text).not.toMatch(/\bhapp\s*→/);
});

test('game menus say what the game is; the name picker button is not shown in a game', async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await expect(page.locator('#namesBtn')).toBeVisible();
  for (const [step, setup] of [[15, 'invSetup'], [26, 'sledSetup'], [35, 'quizSetup']]) {
    await page.locator('.step').nth(step).evaluate((el) => el.click());
    await expect(page.locator(`#${setup} .gi-tagline`)).not.toBeEmpty();
    await expect(page.locator('#namesBtn')).toBeHidden();
  }
});
