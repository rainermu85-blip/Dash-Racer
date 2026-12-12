// Fixed physics steps make lap times and the approach to each landmark repeatable.
module.exports = async function assessEgypt(browser, baseUrl) {
  const results = [];
  for (const fallback of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: fallback ? 320 : 390, height: 780 }, isMobile: true, hasTouch: true
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.addInitScript(fallback => {
        localStorage.setItem('turboDash.playerTag', 'ACE');
        requestAnimationFrame = () => 0;
        let seed = 1271;
        Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
        if (fallback) {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(type, ...args) {
            return type === 'webgl' ? null : get.call(this, type, ...args);
          };
        }
      }, fallback);
      await page.goto(baseUrl);
      await page.locator('#introBox.show').tap();
      await page.locator('#lvl18Btn').tap();
      const format = (await page.locator('#courseFormat').innerText()).trim();
      const art = await page.locator('.course-hero').evaluate(async image => {
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      });
      await page.locator('#startBtn').tap();
      const checks = await page.evaluate(fallback => {
        const checks = [];
        const record = (name, pass, actual) => checks.push({ name, pass, actual });
        const course = activeWorldCourse(), dt = MAX_PHYSICS_STEP;
        const { palace, hall, paws, plateau, ramp, ascent, portal, chamber, turn, passage, nile, sandbar, finish } = course.crossings;
        const webgl = !!getWorldDepthRenderer();
        record('renderer', webgl !== fallback, webgl);
        record('enter-from-picker', state === 'countdown' && currentLevel === LEVEL_EGYPT && raceLapCount() === 3, state);
        record('overtaking-and-climb', egyptWidth(course, plateau) > course.halfWidth + .7 &&
          course.frames[portal].point[1] > course.frames[ramp].point[1] + 20 &&
          racePaceMultiplier(LEVEL_EGYPT) === racePaceMultiplier(LEVEL_VENICE), course.frames[portal].point);
        render(0);
        state = 'playing';
        const views = [palace - 25, hall, paws - 44, plateau + 40, ascent, portal - 30, portal + 12, chamber + 24, turn, passage,
          nile + 15, sandbar - 46, sandbar - 31, finish];
        const lights = [], starts = new Set(), bolts = segments.filter(segment => segment.lightning);
        let maxFramingError = 0, maxYawRate = 0, lastYaw = getWorldRaceCamera(course).yaw;
        let boosted = false, hits = 0;
        while ((!player.finished || opponents.some(car => car.finishTime == null)) && raceElapsed < 185000) {
          const index = player.z / SEGMENT_LENGTH;
          const pickup = bolts.find(segment => segment.lightning.active && segment.index >= index - 2 && segment.index < index + 16);
          const target = fallback ? 0 : pickup?.lightning.x ?? .12;
          keys.left = player.x > target + .025;
          keys.right = player.x < target - .025;
          keys.boost = !fallback && player.boosts > 0 && !player.isBoosting;
          advanceRaceStep(dt);
          if (player.finished) continue;
          if (player.wallContactSide) hits++;
          boosted ||= player.isBoosting;
          if (course.crocodileStart !== null) starts.add(course.crocodileStart);
          const camera = getWorldRaceCamera(course);
          const delta = camera.yaw - lastYaw;
          maxYawRate = Math.max(maxYawRate, Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) / dt);
          lastYaw = camera.yaw;
          const pose = getPlayerRenderPose();
          const [x,y] = camera.screen(camera.view(coasterOffset(camera.car, player.x * course.halfWidth, .11)));
          maxFramingError = Math.max(maxFramingError, Math.abs(x - pose.x), Math.abs(y - pose.y),
            Math.abs(camera.horizon(0) - camera.horizon(W)));
          const current = player.z / SEGMENT_LENGTH;
          const crossing = i => index < i && current >= i;
          if (player.lap === 1 && views.some(crossing)) render(raceElapsed);
          if (crossing(chamber + 35)) {
            render(raceElapsed);
            const eye = course.inscriptions.at(-1);
            lights.push(eye.mark.image === eye.lit);
          }
        }
        const laps = lapTimes.slice(0, 3), times = [player, ...opponents].map(car => car.finishTime);
        record('six-finishers', times.length === 6 && times.every(t => t > 0) && laps.every(t => t > 0), { times, laps });
        record('pace', player.finishTime > (fallback ? 126000 : 115000) && player.finishTime < 136000, player.finishTime / 1000);
        record('steering-and-turbo', !hits && boosted !== fallback, { hits, boosted });
        record('stable-driver-camera', maxFramingError < .04 && maxYawRate < 1.65, { maxFramingError, maxYawRate });
        record('eye-on-final-lap', lights.join() === 'false,false,true', lights);
        record('one-slide-per-lap', starts.size === 3, [...starts]);
        const saved = readCourseEntries(LEVEL_EGYPT);
        record('separate-record', saved.length === 1 && saved[0].laps.join() === laps.join() &&
          !readCourseEntries(LEVEL_VENICE).length, saved[0]?.time);
        startRace();
        render(0);
        record('replay', course.crocodileStart === null && course.inscriptions.every(item => item.mark.image === item.quiet), state);
        // Drive both outer lines into the opening. The centre of the passage
        // must stay in the viewport on approach, including the turbo zoom.
        for (const lane of [-.61, .61]) {
          startRace();
          state = 'playing';
          player.z = (portal - 105) * SEGMENT_LENGTH;
          player.x = lane;
          player.speed = player.maxSpeed;
          player.boosts = 1;
          let hits = 0, visible = 0, zoom = false;
          const entrance = coasterOffset(course.frames[portal], 0, 4);
          while (player.z < (portal + 21) * SEGMENT_LENGTH && raceElapsed < 8000) {
            keys.left = player.x > lane + .025;
            keys.right = player.x < lane - .025;
            keys.boost = player.z >= (portal - 60) * SEGMENT_LENGTH;
            advanceRaceStep(dt);
            if (player.wallContactSide) hits++;
            const left = portal - player.z / SEGMENT_LENGTH;
            if (left < 12 || left > 100) continue;
            const camera = getWorldRaceCamera(course);
            const view = camera.view(entrance), [x, y] = camera.screen(view);
            if (view.z > WORLD_NEAR && x > 0 && x < W && y > 0 && y < H) visible += dt;
            zoom ||= player.isBoosting;
            if (left > 28 && left < 28.5) render(raceElapsed);
          }
          record('portal-' + (lane < 0 ? 'left' : 'right'),
            zoom && !hits && visible > 1.4 && player.z > portal * SEGMENT_LENGTH, { hits, visible, zoom });
        }
        return checks;
      }, fallback);
      checks.push({ name: 'course-details', pass: format === '3 LAPS' && art.join() === '768,576', actual: { format, art } });
      checks.push({ name: 'browser-errors', pass: errors.length === 0, actual: errors });
      for (const check of checks) results.push({ ...check, name: (fallback ? 'canvas-' : 'race-') + check.name });
    } finally {
      await page.close();
    }
  }
  return results;
};
