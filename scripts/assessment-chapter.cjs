// Observe the chapter in a real browser. Manual frames keep approach, pause
// and lane containment repeatable; full races remain in assess-game.cjs.
module.exports = async function runChapter(browser, baseUrl) {
  const page = await browser.newPage({ viewport: { width: 480, height: 800 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    const results = await page.evaluate(() => {
      const checks = [];
      const record = (name, pass, actual) => checks.push({ name, pass, actual });
      let ts = 1000;
      const reset = level => {
        selectLevel(level); startRace(); state = 'playing'; lastTime = ts; smoothedDt = 1 / 60;
        keys.left = keys.right = keys.boost = false;
        document.getElementById('cntNum').classList.remove('pop');
      };
      const tick = count => { for (let i = 0; i < count; i++) { ts += 1000 / 60; loop(ts); } };
      showMainMenu();
      const menu = document.getElementById('overlay');
      const worlds = [...menu.querySelectorAll('.track-world')].map(world => [
        world.querySelector('h2').textContent,
        world.querySelector('.world-track-count').textContent,
        [...world.querySelectorAll('.level-card')].map(card => card.id)
      ]);
      const expected = [
        ['NIGHT RUN', '3 / 4 TRACKS', ['lvl1Btn', 'lvl13Btn', 'lvl4Btn']],
        ['ROAD TRIP', '4 / 4 TRACKS', ['lvl2Btn', 'lvl3Btn', 'lvl7Btn', 'lvl9Btn']],
        ['DREAMLAND', '4 / 4 TRACKS', ['lvl12Btn', 'lvl11Btn', 'lvl5Btn', 'lvl10Btn']],
        ['DEEP SPACE', '2 / 4 TRACKS', ['lvl6Btn', 'lvl8Btn']],
        ['WORLD WONDERS', '4 / 4 TRACKS', ['lvl14Btn', 'lvl15Btn', 'lvl16Btn', 'lvl18Btn']]
      ];
      record('world-menu-order-and-capacity', JSON.stringify(worlds) === JSON.stringify(expected), worlds);
      const ids = LEVELS.map(level => level.id);
      const previews = [...document.getElementById('coursePictures').content.querySelectorAll('img[data-course]')]
        .map(img => Number(img.dataset.course));
      record('catalog-has-one-preview-per-course', ids.length === previews.length &&
        ids.every(id => previews.includes(id) && document.getElementById(`lvl${id}Btn`)), { ids, previews });
      for (const id of [14, 15, 16, 18, 3, 4, 5, 6, 1, 2]) {
        document.getElementById(`lvl${id}Btn`).click();
        const title = document.getElementById('courseTitle').textContent;
        document.getElementById('courseBackBtn').click();
        const selected = [...menu.querySelectorAll('[aria-pressed="true"]')].map(b => b.id);
        record(`chapter-select-${id}`, currentLevel === id && title === LEVELS.find(level=>level.id===id).name && selected.length === 1 && selected[0] === `lvl${id}Btn`, { level: currentLevel, selected });
      }
      for (const level of [3, 4]) {
        reset(level);
        const final = segments.at(-1);
        const closure = final.worldY + final.hillDelta - segments[0].worldY;
        record(`chapter-${level}-closed-route`, segments.length === 1200 && Math.abs(closure) < 1e-6 && Math.abs(segments[0].curve) < 1e-9 && Math.abs(segments[0].hillDelta) < 1e-9 && segments.every(s => Number.isFinite(s.worldY) && Number.isFinite(s.curve)), { segments: segments.length, closure });
        player.lap = 3; player.z = TRACK_LENGTH - getPlayerContactDistance() - 1; player.speed = player.maxSpeed; tick(1);
        const crossing = player.finished && player.lap === 3 && lapTimes[2] > 0 && player.finishTime === lapTimes[2];
        tick(20);
        record(`chapter-${level}-three-lap-finish`, crossing && player.lap === 4 && player.z < TRACK_LENGTH, { crossing, lap: player.lap, z: player.z });
      }
      const walls = [];
      for (const direction of [-1, 1]) {
        reset(4); opponents.length = 0; player.z = 650 * SEGMENT_LENGTH;
        player.x = direction * 0.87; player.speed = player.maxSpeed;
        player.boosts = 1; keys.boost = true;
        keys[direction < 0 ? 'left' : 'right'] = true; tick(100);
        walls.push({ direction, x: player.x, feedback: player.hitFlash > 0 || player.isSparking });
      }
      record('highway-divider-contains-boosted-car', walls.every(s => Math.abs(s.x) <= 0.88 && s.feedback), walls);
      reset(4); opponents.length = 0;
      const trafficBefore = highwayTraffic.map(car => ({ ...car })); tick(60);
      const travelled = highwayTraffic.map((car, i) => (trafficBefore[i].z - car.z + TRACK_LENGTH) % TRACK_LENGTH);
      record('highway-oncoming-moves-in-separated-lanes', highwayTraffic.length === 22 && new Set(highwayTraffic.map(car => car.x)).size === 3 && highwayTraffic.every((car, i) => HIGHWAY_ONCOMING_LANES.includes(car.x) && car.z >= 0 && car.z < TRACK_LENGTH && travelled[i] > 1700 && travelled[i] < 2600), { positions: highwayTraffic.slice(0, 4), travelled: travelled.slice(0, 4) });
      // Run the real countdown while observing the opening train on canvas.
      reset(4); state = 'countdown';
      const opening = HIGHWAY_CROSSINGS.find(c => c.countdown);
      const trainPixels = () => {
        const pixels = ctx.getImageData(0,0,W,H).data;
        let count = 0;
        for (let i=0;i<pixels.length;i+=4) if (pixels[i]===215 && pixels[i+1]===208 && pixels[i+2]===239) count++;
        return count;
      };
      tick(45);
      record('opening-train-waits-for-countdown-two', cntVal === 3 && crossingTrainPhase(opening.index) === null && player.z === 0, { count:cntVal, phase:crossingTrainPhase(opening.index), z:player.z });
      tick(47);
      const openingPhase = crossingTrainPhase(opening.index), openingPixels = trainPixels();
      record('opening-train-visible-during-countdown-two', cntVal === 2 && openingPhase > 0.2 && openingPhase < 0.5 && openingPixels > 30 && player.z === 0 && player.speed === 0, { count:cntVal, phase:openingPhase, pixels:openingPixels, z:player.z, speed:player.speed });
      const countdownBefore = { count:cntVal, timer:cntTimer, phase:openingPhase, z:player.z };
      paused = true; tick(60);
      const countdownAfter = { count:cntVal, timer:cntTimer, phase:crossingTrainPhase(opening.index), z:player.z };
      paused = false;
      record('opening-train-and-countdown-freeze-when-paused', JSON.stringify(countdownBefore) === JSON.stringify(countdownAfter), { before:countdownBefore, after:countdownAfter });
      tick(100);
      record('opening-train-leaves-before-race-start', state === 'countdown' && crossingTrainPhase(opening.index) > 1 && player.z === 0, { state, count:cntVal, phase:crossingTrainPhase(opening.index), z:player.z });
      reset(4); opponents.length = 0; player.speed = 4320;
      player.z = TRACK_LENGTH - 1500; updateChapterTraffic(0);
      const upcomingPhase = crossingTrainPhase(opening.index);
      player.lap = 2; player.z = 0; updateChapterTraffic(0.1);
      record('opening-train-repeats-continuously-across-lap-seam', upcomingPhase === 0 && crossingTrainPhase(opening.index) > 0 && crossingEvents.size === 1 && crossingEvents.has(`2:${opening.index}`), { upcomingPhase, phase:crossingTrainPhase(opening.index), events:[...crossingEvents.keys()] });
      const approaches = [];
      for (const boosted of [false, true]) {
        reset(4); opponents.length = 0;
        player.z = 995 * SEGMENT_LENGTH - (boosted ? 11000 : 8500); player.speed = player.maxSpeed;
        if (boosted) { player.boosts = 1; keys.boost = true; }
        let triggerFrames = 0;
        do { tick(1); triggerFrames++; } while (!crossingEvents.has('1:995') && triggerFrames < 120);
        const start = crossingTrainPhase(995);
        const distanceAtTrigger = 995 * SEGMENT_LENGTH - player.z;
        tick(30);
        const visiblePixels = trainPixels();
        tick(50);
        const during = crossingTrainPhase(995);
        const eventCount = crossingEvents.size;
        tick(240);
        approaches.push({ boosted, start, during, end: crossingTrainPhase(995), eventCount, triggerFrames, distanceAtTrigger, visiblePixels });
      }
      record('highway-train-fires-on-approach-and-leaves', approaches.every(s => s.start !== null && s.start < 0.02 && s.during > 0.7 && s.during < 1 && (s.end === null || s.end > 1) && s.eventCount === 1 && s.triggerFrames < 60 && s.distanceAtTrigger > 4000 && s.visiblePixels > 30), approaches);
      reset(4); player.z = 995 * SEGMENT_LENGTH - 5000; player.speed = player.maxSpeed;
      updateChapterTraffic(0); updateChapterTraffic(0.8);
      record('highway-train-traversal-twice-as-fast', Math.abs(crossingTrainPhase(995) - 0.5) < 1e-9, { phaseAfterPointEightSeconds: crossingTrainPhase(995) });
      reset(4); player.z = 995 * SEGMENT_LENGTH - 5000; player.speed = player.maxSpeed; tick(30);
      const beforePause = { traffic: highwayTraffic.map(car => car.z), phase: crossingTrainPhase(995), time: chapterTime };
      togglePause(); tick(120);
      const pausedState = { traffic: highwayTraffic.map(car => car.z), phase: crossingTrainPhase(995), time: chapterTime };
      togglePause(); tick(30);
      record('highway-traffic-and-train-pause', JSON.stringify(beforePause) === JSON.stringify(pausedState) && chapterTime > pausedState.time && crossingTrainPhase(995) > pausedState.phase, { before: beforePause.time, paused: pausedState.time, resumed: chapterTime });
      reset(4); player.lap = 2; player.z = 995 * SEGMENT_LENGTH - 5000; player.speed = player.maxSpeed; tick(1);
      record('highway-train-repeats-next-lap', crossingEvents.has('2:995') && crossingTrainPhase(995) !== null, { keys: [...crossingEvents.keys()] });
      reset(4); opponents.length = 0; player.speed = player.maxSpeed;
      const flybys = [];
      for (const lap of [1, 2, 3]) {
        player.lap = lap; player.z = HIGHWAY_POLICE_TRIGGER * SEGMENT_LENGTH;
        updateChapterTraffic(0);
        const initialZ = highwayPolice.z;
        updateChapterTraffic(1);
        const moved = initialZ - highwayPolice.z;
        const x = highwayPolice.x;
        updateChapterTraffic(2);
        const departed = highwayPolice === null;
        updateChapterTraffic(1);
        flybys.push({ lap, moved, x, departed, respawned: highwayPolice !== null });
      }
      record('highway-police-fast-separated-once-per-lap', flybys.every(s => s.moved === 7200 && s.x === HIGHWAY_ONCOMING_LANES[2] && s.departed && !s.respawned) && highwayPoliceLaps.size === 3, flybys);
      reset(4); opponents.length = 0; player.z = HIGHWAY_POLICE_TRIGGER * SEGMENT_LENGTH; player.speed = player.maxSpeed; tick(1);
      const policeBeforePause = { z: highwayPolice.z, time: chapterTime, laps: [...highwayPoliceLaps] };
      togglePause(); tick(120);
      const policeAfterPause = { z: highwayPolice.z, time: chapterTime, laps: [...highwayPoliceLaps] };
      togglePause(); tick(1);
      record('highway-police-pause-freezes-motion-and-lights', JSON.stringify(policeBeforePause) === JSON.stringify(policeAfterPause) && highwayPolice.z < policeAfterPause.z && chapterTime > policeAfterPause.time, { before: policeBeforePause, paused: policeAfterPause });
      const oncoming = drawOncomingCar;
      const renderedPolice = [];
      drawOncomingCar = (...args) => { if (args[4]) renderedPolice.push({ x: args[0], y: args[1], time: args[5] }); return oncoming(...args); };
      try {
        render(ts);
        const approaching = renderedPolice.length;
        highwayPolice.z = getRaceDistance(player) - 900;
        renderedPolice.length = 0; render(ts);
        record('highway-police-rendered-on-approach-without-wraparound', approaching === 1 && renderedPolice.length === 0, { approaching, departed: renderedPolice.length });
      } finally { drawOncomingCar = oncoming; }
      const policePixels = time => {
        ctx.fillStyle = '#171222'; ctx.fillRect(0, 0, W, H);
        drawOncomingCar(W / 2, H / 2, 1, '#e1e5f2', false, time);
        const plain = ctx.getImageData(0, 0, W, H).data;
        ctx.fillStyle = '#171222'; ctx.fillRect(0, 0, W, H);
        drawOncomingCar(W / 2, H / 2, 1, '#e1e5f2', true, time);
        const lit = ctx.getImageData(0, 0, W, H).data;
        let outside = 0, red = 0, blue = 0;
        for (let i = 0; i < lit.length; i += 4) {
          if (lit[i] === plain[i] && lit[i + 1] === plain[i + 1] && lit[i + 2] === plain[i + 2]) continue;
          const x = (i / 4) % W - W / 2, y = Math.floor(i / 4 / W) - H / 2;
          if (Math.abs(x) > 68 || y < -78 || y > 67) outside++;
          if (lit[i] > plain[i] + 10 && lit[i] > lit[i + 2] * 1.3) red++;
          if (lit[i + 2] > plain[i + 2] + 10 && lit[i + 2] > lit[i] * 1.3) blue++;
        }
        return { outside, red, blue };
      };
      const redPhase = policePixels(80), bluePhase = policePixels(255);
      record('highway-police-lights-local-red-and-blue', redPhase.outside === 0 && bluePhase.outside === 0 && redPhase.red > bluePhase.red && bluePhase.blue > redPhase.blue, { redPhase, bluePhase });
      startRace();
      record('highway-restart-clears-police-laps', highwayPolice === null && highwayPoliceLaps.size === 0, { active: highwayPolice !== null, laps: highwayPoliceLaps.size });
      reset(3);
      record('hills-traffic-reset', highwayTraffic.length === 0 && crossingEvents.size === 0 && highwayPolice === null && highwayPoliceLaps.size === 0 && chapterTime === 0 && getRoadLimits(0).left === 1.27, { traffic: highwayTraffic.length, events: crossingEvents.size, limits: getRoadLimits(0) });
      for (const level of [5, 6]) {
        reset(level);
        record(`preserved-world-${level}`, level === 5 ? segments.length === 3075 && getDreamZone(1750) === 'dali' && getDreamWorld(SEGMENT_COUNT + 40) === 'underwater' : segments.length === 1350 && segments.some(s => s.pylon?.active) && getComputedStyle(document.getElementById('energyBoard')).display !== 'none', { count: segments.length, energy: getComputedStyle(document.getElementById('energyBoard')).display });
      }
      reset(3);
      exitRace();
      const count = menu.querySelectorAll('.level-card').length;
      const selected = menu.querySelector('.level-card.selected')?.id;
      record('exit-rebuilds-world-menu', state === 'intro' && !document.getElementById('startBtn')
        && count === LEVELS.length && selected === 'lvl3Btn', { state, count, selected });
      return checks;
    });
    return results.map(result => ({ ...result, errors, pass: result.pass && errors.length === 0 }));
  } finally { await page.close(); }
};
