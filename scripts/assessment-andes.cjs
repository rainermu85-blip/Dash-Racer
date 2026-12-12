// Fixed physics steps make lap times and the approach to each landmark repeatable.
module.exports = async function assessAndes(browser, baseUrl) {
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
      await page.locator('#lvl16Btn').tap();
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
        const { gate, perch, bridge, forest, spray, clear, under, temple, exit } = course.crossings;
        const webgl = !!getWorldDepthRenderer();
        record('renderer', webgl !== fallback, webgl);
        record('enter-from-picker', state === 'countdown' && currentLevel === LEVEL_ANDES && raceLapCount() === 2, state);
        record('shared-pace', racePaceMultiplier(LEVEL_ANDES) === racePaceMultiplier(LEVEL_VENICE) &&
          racePaceMultiplier(LEVEL_ANDES) === racePaceMultiplier(LEVEL_EGYPT), racePaceMultiplier(LEVEL_ANDES));
        const [x, y, z] = course.frames[under].point;
        const upper = course.frames.slice(bridge, forest).map(f => f.point)
          .find(p => Math.hypot(p[0] - x, p[2] - z) < .85);
        record('same-span-above-and-below', upper && upper[1] > y + 34, { upper, lower: [x, y, z] });
        const deck = andesWidth(course, bridge + 35) - course.railInset;
        record('route', deck > WORLD_CAR_WIDTH * 1.5 && deck < course.halfWidth &&
          course.boosts.size === 11 && andesSurface(course.crossings, bridge + 2) === 'wood' &&
          andesSurface(course.crossings, spray) === 'wet' && andesSurface(course.crossings, temple + 3) === 'gold' &&
          course.frames[exit].point[1] > course.frames[0].point[1] + 10, course.crossings);
        render(0);
        state = 'playing';
        const views = [gate - 43, perch - 22, bridge + 40, forest + 78, spray + 31, clear, under, temple - 37, exit - 24, exit + 55];
        const condor = [], finale = [], sunrise = [];
        const bolts = segments.filter(segment => segment.lightning);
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
          if (views.some(crossing)) render(raceElapsed);
          if (crossing(bridge + 40)) condor.push(course.condorAt !== null && course.shadow !== null);
          if (crossing(exit + 55)) {
            finale.push(course.sunAt !== null);
            sunrise.push(andesDaylight(course));
          }
        }
        const laps = lapTimes.slice(0, 2), times = [player, ...opponents].map(car => car.finishTime);
        record('six-finishers', times.length === 6 && times.every(t => t > 0) && laps.every(t => t > 0), { times, laps });
        record('pace', player.finishTime > (fallback ? 130000 : 113000) && player.finishTime < 136000, player.finishTime / 1000);
        record('steering-and-turbo', !hits && boosted !== fallback, { hits, boosted });
        record('stable-driver-camera', maxFramingError < .04 && maxYawRate < 1.65, { maxFramingError, maxYawRate });
        record('second-lap-condor', condor.join() === 'false,true', condor);
        record('sunrise', finale.join() === 'false,true' && sunrise[1] - sunrise[0] > .45, { finale, sunrise });
        const saved = readCourseEntries(LEVEL_ANDES);
        record('separate-record', saved.length === 1 && saved[0].laps.join() === laps.join() &&
          !readCourseEntries(LEVEL_VENICE).length && scoreKeyPrefix(LEVEL_ANDES).includes('-empire-of-the-sun.'), saved[0]?.time);
        startRace();
        render(0);
        record('replay', course.condorAt === null && course.sunAt === null && course.shadow === null, state);
        // Keep a constant line into each opening, even at the turbo field of view.
        for (const [name, portal] of [['gate', gate], ['bridge', bridge], ['mist', spray], ['temple', temple], ['exit', exit]]) {
          for (const lane of [-.51, .51]) {
            startRace();
            state = 'playing';
            player.z = (portal - 104) * SEGMENT_LENGTH;
            player.x = lane;
            player.speed = player.maxSpeed;
            player.boosts = 1;
            let hits = 0, visible = 0, zoom = false, before = 0, after = 0;
            const entrance = coasterOffset(course.frames[portal], 0, 3.8);
            while (player.z < (portal + 21) * SEGMENT_LENGTH && raceElapsed < 8000) {
              keys.left = player.x > lane + .025;
              keys.right = player.x < lane - .025;
              keys.boost = player.z >= (portal - 60) * SEGMENT_LENGTH;
              const old = player.speed, at = player.z / SEGMENT_LENGTH;
              advanceRaceStep(dt);
              if (player.wallContactSide) hits++;
              const left = portal - player.z / SEGMENT_LENGTH;
              if (at < portal && left <= 0) { before = old; after = player.speed; }
              if (left < 12 || left > 100) continue;
              const camera = getWorldRaceCamera(course);
              const view = camera.view(entrance), [x, y] = camera.screen(view);
              if (view.z > WORLD_NEAR && x > 0 && x < W && y > 0 && y < H) visible += dt;
              zoom ||= player.isBoosting;
              if (left > 28 && left < 28.5) render(raceElapsed);
            }
            record(name + (lane < 0 ? '-left' : '-right'), zoom && !hits && visible > 1.4 && before > 0 &&
              after >= before * .99 && player.z > portal * SEGMENT_LENGTH, { hits, visible, zoom, before, after });
          }
        }
        return checks;
      }, fallback);
      checks.push({ name: 'course-details', pass: format === '2 LAPS' && art.join() === '768,576', actual: { format, art } });
      checks.push({ name: 'browser-errors', pass: errors.length === 0, actual: errors });
      for (const check of checks) results.push({ ...check, name: (fallback ? 'canvas-' : 'race-') + check.name });
    } finally {
      await page.close();
    }
  }
  return results;
};
