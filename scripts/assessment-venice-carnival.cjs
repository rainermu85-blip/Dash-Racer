// Drive the complete circuit through the regular course picker. A fixed physics
// clock makes the fireworks, replay and sightline checks independent of frame rate.
module.exports = async function assessVeniceCarnival(browser, baseUrl) {
  const results = [];
  for (const fallback of [false, true]) {
    const page = await browser.newPage({ viewport: { width: fallback ? 320 : 390, height: 780 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.addInitScript(fallback => {
        requestAnimationFrame = () => 0;
        let seed = 1271;
        Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
        if (fallback) {
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(type, ...args) {
            return type === 'webgl' ? null : original.call(this, type, ...args);
          };
        }
      }, fallback);
      await page.goto(baseUrl);
      await page.locator('#introBox.show').tap();
      await page.locator('#lvl14Btn').tap();
      const art = await page.locator('.course-hero').evaluate(async image => {
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      });
      await page.locator('#startBtn').tap();
      const checks = await page.evaluate(fallback => {
        const checks = [];
        const record = (name, pass, actual) => checks.push({ name, pass, actual });
        const course = activeWorldCourse(), dt = MAX_PHYSICS_STEP;
        const webgl = !!getWorldDepthRenderer();
        record('enter-from-picker', state === 'countdown' && currentLevel === LEVEL_VENICE && raceLapCount() === 2, state);
        if (fallback) record('canvas-fallback', !webgl, { webgl });
        render(0);
        state = 'playing';
        const bolts = segments.filter(segment => segment.lightning);
        const cues = [], visibleSeconds = VENICE_SHOW.map(() => 0);
        let maxRoll = 0, carOffsetError = 0, boosted = false, boatStreak = 0, bestStreak = 0, steps = 0;
        while ((!player.finished || opponents.some(car => car.finishTime == null)) && raceElapsed < 220000) {
          const index = player.z / SEGMENT_LENGTH;
          const pickup = bolts.find(segment => segment.lightning.active && segment.index >= index - 2 && segment.index < index + 16);
          const target = fallback ? -.42 : pickup?.lightning.x ?? .18;
          keys.left = player.x > target + .025;
          keys.right = player.x < target - .025;
          keys.boost = !fallback && player.boosts > 0 && !player.isBoosting;
          const lap = player.lap, progress = player.z / TRACK_LENGTH;
          advanceRaceStep(dt);
          boosted ||= player.isBoosting;
          for (let i = cues.length; i < course.salvos.length && course.salvos[i] !== null; i++) {
            cues.push({ lap, progress, time: course.salvos[i] });
          }
          if (++steps % 8) continue;
          const camera = getWorldRaceCamera(course);
          maxRoll = Math.max(maxRoll, Math.abs(camera.horizon(0) - camera.horizon(W)));
          const car = coasterOffset(camera.car, player.x * course.halfWidth, .11);
          const carX = camera.screen(camera.view(car))[0];
          carOffsetError = Math.max(carOffsetError, Math.abs(carX / W - (.5 + player.x * .18)));
          if (lap === 1 && index < 325) {
            const pose = veniceBoatPose(VENICE_GONDOLAS[0], 4 + raceElapsed / 1000);
            const view = camera.view([pose.x, 1.8, pose.z]), [x, y] = camera.screen(view);
            const visible = view.z > 0 && x > W * .08 && x < W * .92 && y > H * .14 && y < H * .78 && 2.2 * camera.focalY / view.z > 14;
            boatStreak = visible ? boatStreak + 8 * dt : 0;
            bestStreak = Math.max(boatStreak, bestStreak);
          }
          if (!player.finished) course.salvos.forEach((start, i) => {
            const age = raceElapsed / 1000 - start;
            if (start === null || age < .76 || age > 3.1) return;
            const [x, , z] = course.launchSites[i];
            const view = camera.view([x, VENICE_SHOW[i].height, z]), [sx, sy] = camera.screen(view);
            if (view.z > 0 && sx > 0 && sx < W && sy > 0 && sy < camera.horizon(sx)) visibleSeconds[i] += 8 * dt;
          });
          if (steps % 384 === 0) render(raceElapsed);
        }
        const laps = lapTimes.slice(0, 2), times = [player, ...opponents].map(car => car.finishTime);
        record('two-laps-and-full-field', laps.length === 2 && laps.every(t => t > 0) && times.length === 6 && times.every(t => t > 0), { laps, times });
        if (!fallback) record('turbo-drive', boosted, boosted);
        record('camera-tracks-the-lane', maxRoll < .01 && carOffsetError < .025, { maxRoll, carOffsetError });
        record('gondola-readable-on-approach', bestStreak > 1.6, { seconds: bestStreak });
        record('six-cues-only-in-last-third-of-lap-two', cues.length === 6 && cues.every((cue, i) =>
          cue.lap === 2 && cue.progress >= Math.max(2 / 3, VENICE_SHOW[i].at) && cue.progress < VENICE_SHOW[i].at + .002 &&
          (i === 0 || cue.time > cues[i - 1].time)), cues);
        record('bursts-in-front-of-driver', visibleSeconds.every(seconds => seconds > .6) &&
          visibleSeconds.at(-1) > 1, visibleSeconds);
        startRace();
        record('restart-clears-finale', player.lap === 1 && activeWorldCourse().salvos.every(t => t === null), player.lap);
        return checks;
      }, fallback);
      checks.push({ name: 'four-by-three-course-art', pass: art[0] === 768 && art[1] === 576, actual: art });
      for (const check of checks) results.push({ ...check, name: (fallback ? 'canvas-' : 'race-') + check.name });
      results.push({ name: 'venice-browser-errors-' + fallback, pass: errors.length === 0, actual: errors });
    } finally {
      await page.close();
    }
  }
  return results;
};
