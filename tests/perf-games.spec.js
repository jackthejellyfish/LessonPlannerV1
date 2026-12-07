const { test, expect } = require('@playwright/test');

/* =========================================================
   PER-GAME FRAME RATE SURVEY
   tests/perf.spec.js guards the two games that were historically the
   heaviest. This one measures ALL of them the same way: live round,
   6x CPU throttle, achieved frame rate over a window (see that file's
   header for why frame rate, and why the worst 2% are trimmed).

   It also measures the moments nobody thinks of as "the game" but a
   class spends most of its time in: a team's turn waiting for input
   (Billiards, Hoop Shot), and a game sitting between turns. Those were
   where a lot of frames were going for nothing.

   Measured at 2560x1440 (a classroom panel), 6x CPU throttle:

                    live round fps        main thread between turns
                    before   after        before   after
     Stage 1 idle     54      60            38%      0%   (no game)
     Ball Pop         21      48-59          7%      0%
     Star Defender    24      59-60         23%      0%
     Billiards        29      60             2%      0%
     Neon Arena       28      55-60          8%      0%
     Fruit Ninja      28      53-60          9%      0%
     Hoop Shot        29      60             2%      0%
     Whack            24      60             3%      0%

   The guards sit well below those numbers so they fail on a real
   regression, not on noise. (They would have caught the one attempt in
   that pass that made things WORSE: moving Ball Pop's bokeh onto an
   oversized GPU layer, which measured 22fps.) Compare builds by running
   `npx playwright test perf` on its own.
========================================================= */

const THROTTLE_RATE = 6;
const SAMPLE_MS = 4000;

async function sampleFps(page, ms) {
  const deltas = await page.evaluate(async (ms) => {
    const frames = [];
    let last = performance.now();
    let on = true;
    const tick = (now) => {
      if (!on) return;
      frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    await new Promise((r) => setTimeout(r, ms));
    on = false;
    return frames;
  }, ms);
  const d = deltas.slice(2).sort((a, b) => a - b);
  const keep = d.slice(0, Math.max(5, Math.floor(d.length * 0.98)));
  return +((keep.length / keep.reduce((a, b) => a + b, 0)) * 1000).toFixed(1);
}

// Main-thread load from Chrome's own counters: what share of wall time the
// renderer's main thread was busy (script + style + layout + paint
// recording), and how many layouts / style recalcs it ran per second.
// Frame rate alone can't see these on a fast dev machine — it pins at 60
// — but they are exactly the headroom a weak classroom PC doesn't have.
async function mainThreadLoad(cdp, ms) {
  const read = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const a = await read();
  await new Promise((r) => setTimeout(r, ms));
  const b = await read();
  const secs = b.Timestamp - a.Timestamp;
  return {
    busy: Math.round(((b.TaskDuration - a.TaskDuration) / secs) * 100),
    layouts: Math.round((b.LayoutCount - a.LayoutCount) / secs),
    styles: Math.round((b.RecalcStyleCount - a.RecalcStyleCount) / secs),
  };
}
const fmt = (m) => `busy=${String(m.busy).padStart(3)}% layouts/s=${String(m.layouts).padStart(3)} styles/s=${String(m.styles).padStart(3)}`;

async function openGame(page, stepIndex, prefix) {
  await page.goto('/index.html?lite=0'); // full quality: never measure auto-lite mode
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(stepIndex).evaluate((el) => el.click());
  await page.click(`#${prefix}NewGameBtn`);
  await page.click(`#${prefix}StartBtn`);
  await page.waitForTimeout(300);
}

async function beginTurn(page, prefix) {
  await page.click(`#${prefix}BeginTurnBtn`);
  // Word Shake is a spelling round with no question (2026-12-07).
  if (prefix === 'shake') { await page.waitForTimeout(1500); return; }
  await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/);
  // Whack-a-Jelly asks one question per lane, Balloon Pop one per
  // player: answer until play starts.
  for (let i = 0; i < 8 && await page.locator('#popCheckBtn, .mc-choice').first().isVisible().catch(() => false); i++) {
    if (await page.locator('#popCheckBtn').isVisible()) { await page.click('#popCheckBtn'); await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn'); }
    else { await page.locator('.mc-choice').first().click(); await page.click('#popMcContinueBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn'); }
    await page.waitForTimeout(80);
  }
  // Whack-a-Jelly (and Balloon Pop with two or more players) waits on
  // "Get ready!" for the teacher's Go.
  if (prefix === 'whack' || prefix === 'frog' || prefix === 'cake' || prefix === 'seal' || prefix === 'bee') await page.click(`#${prefix}GoBtn`);
  if (prefix === 'pop' && await page.locator('#popGoBtn').isVisible()) await page.click('#popGoBtn');
  // Star Defender asks "play now or bank the time?" before its round.
  if (prefix === 'inv') await page.click('#confirmOkBtn');
  // Rocket Road: drive on the autopilot (the road and its pictures are the cost).
  // Jelly Sledge: lay down the level's solution and go (a run, not the
  // drawing screen).
  if (prefix === 'road') {
    await page.evaluate(async () => (await import('/js/stages/road.js')).debugRoadAutopilot(true));
    // Past the 3-2-1 (a still car) to the driving.
    await expect.poll(async () => (await page.evaluate(async () => (await import('/js/stages/road.js')).debugRoadInternals())).driving, { timeout: 8000 }).toBe(true);
    await page.waitForTimeout(1500);
  }
  if (prefix === 'sled') {
    await page.evaluate(async () => (await import('/js/stages/sledge.js')).debugSledSolve());
    await page.click('#sledGoBtn');
  }
  await page.waitForTimeout(250);
}

const GAMES = [
  { name: 'Balloon Pop',   step: 14,  prefix: 'pop' },
  // Five players: the fullest sky (28 balloons at once).
  { name: 'Balloon Pop x5', step: 14, prefix: 'pop', setup: (page) => page.click('#popPlayers [data-players="5"]') },
  { name: 'Star Defender', step: 15,  prefix: 'inv' },
  { name: 'Billiards',     step: 17,  prefix: 'billiards' },
  { name: 'Jelly Blaster', step: 18, prefix: 'neon' },
  { name: 'Fruit Ninja',   step: 19, prefix: 'fruit' },
  { name: 'Hoop Shot',     step: 20, prefix: 'hoop' },
  { name: 'Whack-a-Jelly', step: 21, prefix: 'whack' },
  { name: 'Ninja Jump',    step: 22, prefix: 'jump' },
  { name: 'Zombie Dash',   step: 23, prefix: 'zombie' },
  { name: 'Jelly Dance',   step: 24, prefix: 'dance' },
  { name: 'Rocket Road',   step: 25, prefix: 'road' },
  { name: 'Jelly Sledge',  step: 26, prefix: 'sled' },
  { name: 'Frog Feast x4', step: 27, prefix: 'frog', setup: (page) => page.click('#frogPlayers [data-players="4"]') },
  { name: 'Cake Tower x4', step: 28, prefix: 'cake', setup: (page) => page.click('#cakePlayers [data-players="4"]') },
  { name: 'Seal Sumo x4',  step: 29, prefix: 'seal', setup: (page) => page.click('#sealPlayers [data-players="4"]') },
  { name: 'Busy Bees x4',  step: 31, prefix: 'bee', setup: (page) => page.click('#beePlayers [data-players="4"]') },
  { name: 'Word Shake',    step: 32, prefix: 'shake' },
  { name: 'Sushi Spell',   step: 33, prefix: 'sushi' },
  { name: 'Deep Sea Spell', step: 34, prefix: 'deep' },
];

test.describe('at a 4K classroom-panel resolution', () => {
  test.use({ viewport: { width: 2560, height: 1440 } });

  test('perf survey: lesson page (Stage 1, idle)', async ({ page }) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await page.goto('/index.html?lite=0'); // full quality: never measure auto-lite mode
    await page.click('.lesson-card >> nth=0');
    await page.waitForTimeout(500);
    const idle = await mainThreadLoad(cdp, 3000);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE_RATE });
    const fps = await sampleFps(page, 3000);
    console.log(`[perf-survey] ${'Stage 1 idle'.padEnd(14)} @6x=${String(fps).padStart(4)}fps | ${fmt(idle)}`);
    expect(fps).toBeGreaterThan(30);
  });

  for (const g of GAMES) {
    test(`perf survey: ${g.name}`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Performance.enable');
      await openGame(page, g.step, g.prefix);
      const between = await mainThreadLoad(cdp, 2500);
      if (g.setup) await g.setup(page);
      await beginTurn(page, g.prefix);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE_RATE });
      const live = await sampleFps(page, SAMPLE_MS);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const liveLoad = await mainThreadLoad(cdp, 2500);
      console.log(`[perf-survey] ${g.name.padEnd(14)} live@6x=${String(live).padStart(4)}fps | between turns: ${fmt(between)} | live round: ${fmt(liveLoad)}`);
      expect(live).toBeGreaterThan(30);
    });
  }
});
