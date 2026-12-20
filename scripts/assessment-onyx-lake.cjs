// Fixed-step drives, using the menu and the same contact tests as a live race.
module.exports = async function assessOnyxLake(browser, baseUrl) {
  const results = [];
  for (const width of [320, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width * 2 + 20 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
      await page.addInitScript(() => {
        localStorage.setItem('turboDash.playerTag', 'ACE');
        let seed = 217;
        Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
        requestAnimationFrame = () => 0;
      });
      await page.goto(baseUrl);
      await page.locator('#introBox.show').tap();
      await page.locator('#lvl19Btn').tap();
      await page.locator('.course-hero').evaluate(img => img.decode());
      const info = await page.evaluate(() => {
        const img = document.querySelector('.course-hero');
        return [document.querySelector('#courseTitle').textContent, document.querySelector('#courseFormat').textContent,
          img.naturalWidth, img.naturalHeight];
      });
      await page.locator('#startBtn').tap();
      const checks = await page.evaluate(takeRisks => {
        const checks = [];
        const record = (name, pass, actual) => checks.push({name, pass, actual});
        const slots = LEVEL_WORLDS.find(w => w.id === 'night-run').levels;
        record('night-run-grid', slots.length === 4 && slots[3] === LEVEL_ONYX && currentLevel === LEVEL_ONYX &&
          opponents.length === 5 && raceLapCount() === 1 && state === 'countdown' &&
          racePaceMultiplier(1) === racePaceMultiplier(currentLevel), slots);
        const bolts = segments.filter(s => s.lightning);
        const gated = bolts.filter(s => segments[s.index + 27].barrier);
        record('turbo-mix', bolts.length === 10 && gated.length === 6 && getPlayerChevronContact() === null,
          {free: bolts.length - gated.length, gated: gated.length});
        const sweep = (a, b, x, toX = x) => getTrackContacts(
          {x, z: a * SEGMENT_LENGTH}, {x: toX, z: b * SEGMENT_LENGTH}, ['lightning', 'pylon', 'barrier'], player);
        for (const {index: i, lightning: {x}} of gated) {
          const approach = sweep(i - 22, i + 1, x);
          const stay = sweep(i + 2, i + 29, x);
          const exit = sweep(i + 1, i + 26, x, 0);
          const bypass = sweep(i - 22, i + 29, 0);
          record('turbo-exit-' + i, approach.map(c => c.type).join() === 'lightning' &&
            stay.some(c => c.type === 'barrier') && !exit.length && !bypass.length &&
            25 * SEGMENT_LENGTH / (player.maxSpeed * 1.65) > .6, {x, hits: approach.map(c => c.type)});
        }
        // With the old stage and finish both in view, only one booth should
        // render and its foot must be on the timed finish line.
        const booths = [], drawBooth = drawOnyxBooth;
        drawOnyxBooth = t => {
          const {e, f} = ctx.getTransform();
          booths.push([e, f]);
          drawBooth(t);
        };
        const before = player.z;
        try {
          player.z = (ONYX_LENGTH - 173) * SEGMENT_LENGTH;
          render(raceElapsed);
          const line = segments[SEGMENT_COUNT - 1];
          record('single-dj-finish', booths.length === 1 && Math.abs(booths[0][0] - line.proj_rx2) < .1 &&
            Math.abs(booths[0][1] - line.proj_y2) < .1, {booths, line:[line.proj_rx2, line.proj_y2]});
        } finally {
          player.z = before;
          drawOnyxBooth = drawBooth;
        }
        // Run from rest without editing race positions, including all five opponents.
        state = 'playing';
        const targets = takeRisks ? bolts : bolts.filter(s => !gated.includes(s));
        let rendered = 0, withRivals = 0, next = 0;
        while (!player.finished && raceElapsed < 165000) {
          const index = player.z / SEGMENT_LENGTH;
          const target = targets
            .find(s => s.lightning.active && s.index >= index - 1 && s.index < index + 44)?.lightning.x ?? 0;
          keys.left = player.x > target + .04;
          keys.right = player.x < target - .04;
          keys.boost = player.boosts > 0 && !player.isBoosting;
          advanceRaceStep(MAX_PHYSICS_STEP);
          if (index >= next) {
            render(raceElapsed);
            if (opponents.some(o => Math.abs(o.z - player.z) < 38 * SEGMENT_LENGTH)) withRivals++;
            next += 30;
            rendered++;
          }
        }
        record('full-race', player.finished && player.finishTime > 116000 && player.finishTime < 148000 &&
          rendered > 115 && withRivals > rendered * .33 && raceScore.pickups >= (takeRisks ? 7 : 3),
          {seconds: player.finishTime / 1000, rendered, withRivals, pickups: raceScore.pickups});
        const saved = readCourseEntries(LEVEL_ONYX);
        record('separate-record', saved.length === 1 && saved[0].time === player.finishTime &&
          !readCourseEntries(1).length && !readCourseEntries(LEVEL_HIGHWAY).length, saved[0]?.time);
        return checks;
      }, width === 320);
      checks.push({name: 'details', pass: info.join() === 'ONYX LAKE,POINT TO POINT,768,576', actual: info});
      await page.locator('#continueBtn').waitFor({timeout: 10000});
      const classified = await page.locator('tr[data-finish-ms]').count();
      await page.locator('#continueBtn').tap();
      await page.locator('#lvl19Btn').tap();
      await page.locator('#startBtn').tap();
      const edges = await page.evaluate(() => {
        const reset = segments.filter(s => s.lightning?.active).length === 10 && !player.finished && !raceElapsed;
        let error = 0;
        state = 'playing';
        for (const idx of [125, 1370, 1898, 2010, 2275, 2450, 2731, 2999, 3250, 3400, 3484, 3625]) {
          player.z = idx * SEGMENT_LENGTH;
          for (const lane of [-.74, .74]) {
            player.x = lane;
            player.speed = player.maxSpeed * 1.65;
            player.fovOffset = -.4;
            for (let i = 0; i < 80; i++) updateCurveCamera(1/60);
            render(raceElapsed);
            error = Math.max(error, Math.abs(getPlayerCollisionX() - lane));
          }
        }
        return {reset, error};
      });
      checks.push({name:'results-restart-and-turbo-camera', pass:classified === 6 && edges.reset &&
        edges.error < .05 && !errors.length, actual:{classified, ...edges, errors}});
      for (const check of checks) results.push({...check, name: check.name + '-' + width});
    } finally { await page.close(); }
  }
  return results;
};
