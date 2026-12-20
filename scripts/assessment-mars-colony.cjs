// Fixed-step drives from the normal menu. Exercise both tunnels with the field
// racing, a full-speed line through the bollards and a clean bypass.
module.exports = async function assessMarsColony(browser, baseUrl) {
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
      await page.locator('#lvl20Btn').tap();
      const info = await page.locator('.course-hero').evaluate(async img => {
        await img.decode();
        return [document.querySelector('#courseTitle').textContent, document.querySelector('#courseFormat').textContent,
          img.naturalWidth, img.naturalHeight];
      });
      await page.locator('#startBtn').tap();
      const checks = await page.evaluate(service => {
        const checks = [];
        const record = (name, pass, actual) => checks.push({name, pass: !!pass, actual});
        const slots = LEVEL_WORLDS.find(w => w.id === 'deep-space').levels;
        record('grid', slots[2] === LEVEL_MARS && currentLevel === LEVEL_MARS && state === 'countdown' &&
          opponents.length === 5 && raceLapCount() === 3 && racePaceMultiplier(LEVEL_VENICE) === racePaceMultiplier(currentLevel),
          {slots, state, opponents: opponents.length, laps: raceLapCount(), pace: racePaceMultiplier(currentLevel)});
        const c = activeWorldCourse(), k = c.crossings;
        const distances = Object.values(c.adits).map(a => a.lengths.reduce((x,y) => x + y, 0) * c.metresPerSegment);
        const [wide, narrow] = ['haul','service'].map(r => tunnelEdges(c,(k.divide + k.join) / 2,r)[1]);
        record('shorter-and-narrower', distances[0] - distances[1] > 30 && distances[0] - distances[1] < 38 &&
          narrow < wide * .55 && narrow * 2 > WORLD_CAR_WIDTH, {distances, wide, narrow});
        const bolts = segments.filter(s => s.lightning);
        const sweep = (a,b,x,endX = x) => getTrackContacts(
          {x, z: a * SEGMENT_LENGTH}, {x: endX, z: b * SEGMENT_LENGTH}, ['lightning','pylon','barrier'], player
        ).map(c => c.type).join();
        const [,gap,fence] = bolts;
        const g = gap.index, f = fence.index;
        record('pickup-choices', bolts.length === 3 && sweep(g - 9,g + 11,gap.lightning.x) === 'lightning' &&
          sweep(g - 9,g + 11,.45) === '' && sweep(g - 9,g + 11,0) === 'pylon' &&
          sweep(f - 1,f + 40,fence.lightning.x) === 'lightning,barrier' &&
          sweep(f + 1,f + 40,fence.lightning.x,0) === '' && sweep(f - 1,f + 40,0) === '', bolts.map(s => s.index));
        state = 'playing';
        let rendered = 0, near = 0, next = 0, ignitionLap, ignitionIndex, lastRoute;
        const routes = [];
        while (!player.finished && raceElapsed < 170000) {
          const i = player.z / SEGMENT_LENGTH;
          let goal = 0;
          if (i >= k.divide - 56 && i < k.join + 1) {
            goal = (service ? .48 : -.32) * (1 - veniceEase(tunnelMouthDistance(c,i) / 44));
          }
          for (const [j,lane] of c.boosts) {
            if (i > j - 38 && i < j + 2) goal = service || j === bolts[0].index ? lane : j === g ? .45 : 0;
          }
          keys.left = player.x > goal + .045;
          keys.right = player.x < goal - .045;
          keys.boost = player.boosts > 0 && !player.isBoosting;
          advanceRaceStep(MAX_PHYSICS_STEP);
          if (player.mineRoute && player.mineRoute !== lastRoute) routes.push(player.mineRoute);
          lastRoute = player.mineRoute;
          if (c.ignition !== null && !ignitionLap) {
            ignitionLap = player.lap;
            ignitionIndex = i;
          }
          if (raceElapsed >= next) {
            render(raceElapsed);
            if (opponents.some(o => Math.abs(racePosition(o) - racePosition(player)) < 45 * SEGMENT_LENGTH)) near++;
            next += 1800;
            rendered++;
          }
        }
        record('three-laps', player.finished && player.finishTime > 119000 && player.finishTime < 145000 &&
          lapTimes.length === 3 && rendered > 65 && near > rendered * .25 && raceScore.pickups >= (service ? 7 : 2),
          {seconds: player.finishTime / 1000, rendered, near, pickups: raceScore.pickups});
        record('fork', routes.length === 3 && routes.every(r => r === (service ? 'service' : 'haul')), routes);
        record('cargo-liftoff', ignitionLap === 3 && ignitionIndex > k.divide && ignitionIndex < k.join,
          {ignitionLap, ignitionIndex});
        const saved = readCourseEntries(LEVEL_MARS);
        record('depot-finish', saved.length === 1 && saved[0].time === player.finishTime &&
          !readCourseEntries(LEVEL_ORBITAL).length && !confettiParticles.length, saved[0]?.time);
        return checks;
      }, width === 320);
      checks.push({name: 'details', pass: info.join() === 'MARS COLONY,3 LAPS,768,576', actual: info});
      await page.locator('#continueBtn').waitFor({timeout: 10000});
      const classified = await page.locator('tr[data-finish-ms]').count();
      await page.locator('#continueBtn').tap();
      await page.locator('#lvl20Btn').tap();
      await page.locator('#startBtn').tap();
      const reset = await page.evaluate(() => activeWorldCourse().ignition === null && !raceElapsed &&
        segments.filter(s => s.lightning?.active).length === 3 && [player,...opponents].every(car => !car.mineRoute));
      checks.push({name:'results-restart', pass:reset && classified === 6 && !errors.length, actual:{classified,reset,errors}});
      for (const check of checks) results.push({...check, name: check.name + '-' + width});
    } finally { await page.close(); }
  }
  return results;
};
