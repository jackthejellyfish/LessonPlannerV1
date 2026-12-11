const { test, expect } = require('@playwright/test');

/* =========================================================
   GAMES FIT ON SMALLER SCREENS
   Classroom feedback (2026-11-18): on a work laptop the Star Defender
   ship and the Hoop Shot ball (both games since removed) were hidden. Both sit at the very bottom
   of their play area, and the fullscreen footer bar (team pills, timer,
   Back/Next) had wrapped onto two lines and grown taller than the fixed
   space reserved for it, so it covered the bottom of the game.

   This opens every team game with the maximum 6 teams at common laptop
   viewports (125% Windows scaling turns a 1920x1080 screen into about
   1536x730 of page) and checks that the play area sits wholly between
   the top step bar and the bottom footer bar.
========================================================= */

const GAMES = [
  { step: 25, prefix: 'pop' },
  { step: 26, prefix: 'wheel' },
  { step: 19, prefix: 'fruit' },
  { step: 27, prefix: 'whack' },
  { step: 20, prefix: 'jump' },
  { step: 21, prefix: 'zombie' },
  { step: 28, prefix: 'dance' },
  { step: 22, prefix: 'road' },
  { step: 23, prefix: 'sled' },
  { step: 29, prefix: 'frog' },
  { step: 30, prefix: 'cake' },
  { step: 31, prefix: 'seal' },
  { step: 32, prefix: 'sea' },
  { step: 33, prefix: 'bee' },
  { step: 14, prefix: 'shake' },
  { step: 15, prefix: 'sushi' },
  { step: 16, prefix: 'deep' },
  { step: 18, prefix: 'snake' },
  { step: 24, prefix: 'reef' },
  { step: 34, prefix: 'draw' },
  { step: 35, prefix: 'quiz' },
];

const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1536, height: 730 },
];

for (const vp of VIEWPORTS) {
  test(`every game's play area clears the step bar and footer at ${vp.width}x${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto('/index.html');
    await page.locator('.lesson-card').nth(0).click();
    const problems = [];
    for (const g of GAMES) {
      await page.locator('.step').nth(g.step).evaluate((el) => el.click());
      await page.click(`#${g.prefix}NewGameBtn`);
      // Up to 6 teams: the widest footer the game can produce.
      for (let i = 0; i < 4; i++) {
        const add = page.locator(`#${g.prefix}AddTeamBtn`);
        if (await add.isVisible() && await add.isEnabled()) await add.click();
      }
      await page.click(`#${g.prefix}StartBtn`);
      await page.waitForTimeout(400);
      const box = await page.evaluate((prefix) => {
        const area = document.getElementById(`${prefix}PlayArea`).getBoundingClientRect();
        const stage = document.getElementById(`${prefix}PlayArea`).closest('.stage');
        const footer = stage.querySelector('.stage-footer').getBoundingClientRect();
        const stepper = document.getElementById('stepper').getBoundingClientRect();
        return { top: area.top, bottom: area.bottom, footerTop: footer.top, stepperBottom: stepper.bottom, h: area.height };
      }, g.prefix);
      if (box.bottom > box.footerTop + 1) problems.push(`${g.prefix}: play area runs ${Math.round(box.bottom - box.footerTop)}px under the footer`);
      if (box.top < box.stepperBottom - 1) problems.push(`${g.prefix}: play area runs ${Math.round(box.stepperBottom - box.top)}px under the step bar`);
      if (box.h < 200) problems.push(`${g.prefix}: play area only ${Math.round(box.h)}px tall`);
    }
    expect(problems).toEqual([]);
  });
}

// The footer during a game is one slim bar (2026-12-05: "Footer needs
// to be smaller during games"; the compact-mode button it replaces is
// gone): with two teams it stays under 66px in every game.
test('the game footer is slim in every game', async ({ page }) => {
  const problems = [];
  for (const vp of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }]) {
    await page.setViewportSize(vp);
    await page.goto('/index.html');
    await page.locator('.lesson-card').nth(0).click();
    for (const g of GAMES) {
      await page.locator('.step').nth(g.step).evaluate((el) => el.click());
      await page.click(`#${g.prefix}NewGameBtn`);
      await page.click(`#${g.prefix}StartBtn`);
      await page.waitForTimeout(250);
      const h = await page.evaluate((prefix) => document.getElementById(`${prefix}PlayArea`).closest('.stage').querySelector('.stage-footer').getBoundingClientRect().height, g.prefix);
      if (h > 66) problems.push(`${g.prefix} at ${vp.width}x${vp.height}: footer ${Math.round(h)}px`);
    }
  }
  expect(problems).toEqual([]);
  await expect(page.locator('#compactModeBtn')).toHaveCount(0);
});

// 33 steps (Frog Feast, Cake Tower, Quiz Show, Picture Spinner, Seal Sumo, Sea Ladders and Busy Bees added 2026-12-06): on a normal (non-game) page the last step
// must clear the corner buttons at laptop widths too.
for (const vp of VIEWPORTS) {
  test(`every step is visible beside the corner buttons at ${vp.width}x${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto('/index.html');
    await page.locator('.lesson-card').nth(0).click();
    for (const stage of [0, 8, 9, 10, 11, 20, 23, 30, 31, 32, 33, 14, 15, 16, 17, 18, 25, 34, 35]) {
      await page.locator('.step').nth(stage).evaluate((el) => el.click());
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const last = document.querySelector('.step:last-child .circle').getBoundingClientRect();
        const btns = ['#muteBtn', '#changeLessonBtn', '#liteModeBtn', '#hideNavBtn']
          .map((s) => document.querySelector(s)).filter((b) => b && b.offsetParent)
          .map((b) => b.getBoundingClientRect()).filter((b) => b.top < last.bottom && b.bottom > last.top);
        const stepper = document.getElementById('stepper');
        return { right: last.right, minLeft: Math.min(...btns.map((b) => b.left), 1e9), scroll: stepper.scrollWidth - stepper.clientWidth };
      });
      expect(r.right, `stage ${stage + 1}: the last step runs under a corner button`).toBeLessThanOrEqual(r.minLeft);
      expect(r.scroll, `stage ${stage + 1}: the step bar scrolls`).toBeLessThanOrEqual(1);
    }
  });
}

// The lesson pages fit too (2026-12-06: "Running dictation has overlap on
// the sentences, same with word search"): on a 1080p board the sixth
// sentence ran under the footer. Nothing on pages 1-14 may stick out of
// the page's body at classroom and laptop sizes (js/pageFit.js zooms a
// page down when its content would; Word search sizes from its box).
for (const vp of [{ width: 1920, height: 1080 }, { width: 1600, height: 900 }, { width: 1366, height: 768 }, { width: 1280, height: 720 }]) {
  test(`lesson pages 1-14 fit without clipping at ${vp.width}x${vp.height}`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize(vp);
    await page.goto('/index.html');
    await page.locator('.lesson-card').nth(0).click();
    const problems = [];
    for (let s = 0; s < 14; s++) {
      await page.locator('.step').nth(s).evaluate((el) => el.click());
      await page.waitForTimeout(450);
      const r = await page.evaluate(() => {
        const st = [...document.querySelectorAll('.stage')].find((x) => !x.classList.contains('hidden'));
        const body = st.querySelector('.stage-body');
        const b = body.getBoundingClientRect();
        let worst = 0, what = '';
        for (const el of body.querySelectorAll('*')) {
          if (el.closest('.hidden,[hidden]')) continue;
          if (el.classList.contains('learn-blob')) continue; // decoration, clipped by its card
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          const e = el.getBoundingClientRect();
          if (!e.height) continue;
          const over = Math.max(e.bottom - b.bottom, b.top - e.top);
          if (over > worst) { worst = over; what = String(el.className || el.tagName).slice(0, 40); }
        }
        return { id: st.id, worst: Math.round(worst), what };
      });
      // 4px of slack for a focus ring. (Learn, 2, used to scroll on purpose;
      // since 2026-12-11 its deck fits like every other page.)
      if (r.worst > 4) problems.push(`${r.id}: ${r.worst}px (${r.what})`);
    }
    expect(problems).toEqual([]);
  });
}
