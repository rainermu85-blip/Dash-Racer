// Fixed-step drives from the normal menu. Exercise both tunnels with the field
// racing, both turbo lines and the lagoon stop on WebGL and Canvas.
module.exports = async function assessAlienParadise(browser, baseUrl) {
  const results = [];
  const solo = {};
  for (const width of [320, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width * 2 + 20 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
      await page.addInitScript(fallback => {
        localStorage.setItem('turboDash.playerTag', 'ACE');
        let seed = 217;
        Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
        requestAnimationFrame = () => 0;
        if (fallback) {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(type, ...args) {
            return type === 'webgl' ? null : get.call(this, type, ...args);
          };
        }
      }, width === 320);
      await page.goto(baseUrl);
      await page.locator('#introBox.show').tap();
      await page.locator('#lvl21Btn').tap();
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
        record('grid', slots[3] === LEVEL_ALIEN && currentLevel === LEVEL_ALIEN && state === 'countdown' &&
          opponents.length === 5 && raceLapCount() === 3 && racePaceMultiplier(LEVEL_VENICE) === racePaceMultiplier(currentLevel),
          {slots, state, opponents: opponents.length, laps: raceLapCount(), pace: racePaceMultiplier(currentLevel)});
        const c = activeWorldCourse(), k = c.crossings;
        const probe = c.probe, label = probe.label;
        const labelBounds = () => {
          const scene = getWorldRaceCamera(c);
          const points = label.vertices.map(v => scene.screen(scene.view(v)));
          const x = points.map(p=>p[0]/W), y = points.map(p=>p[1]/H);
          return {left:Math.min(...x),right:Math.max(...x),top:Math.min(...y),bottom:Math.max(...y)};
        };
        const start = labelBounds();
        const atStart = JSON.stringify(label.vertices);
        const flashes = [];
        for (const t of [0,.82,1.71]) drawProbeLamp(c, {sprite:s=>flashes.push(s.light)}, t);
        record('lagoon-probe-at-start', c.decals.includes(label) && !label.hidden &&
          label.vertices.every(v=>v[0]>c.halfWidth) && start.left>.5 && start.right<1 &&
          start.right-start.left>.04 && start.right-start.left<.1 && start.top>0 && start.bottom<1 &&
          flashes.join()==='true,false,true', {start,flashes});
        const metres = route => c.adits[route].lengths.reduce((x,y) => x + y, 0) * c.metresPerSegment;
        const advantage = (metres('haul') - metres('service')) / (player.maxSpeed * c.metresPerSegment / SEGMENT_LENGTH);
        const middle = (k.divide + k.join) / 2;
        const narrow = tunnelEdges(c,middle,'service')[1], wide = tunnelEdges(c,middle,'haul')[1];
        record('needle', advantage > .85 && advantage < 1.25 && narrow < wide * .55 &&
          narrow * 2 > WORLD_CAR_WIDTH, {advantage, wide, narrow});
        const sweep = (a,b,x,endX = x) => getTrackContacts(
          {x, z: a * SEGMENT_LENGTH}, {x: endX, z: b * SEGMENT_LENGTH}, ['lightning','pylon','barrier'], player
        ).map(c => c.type).join();
        const {gap:g, fence:f} = k;
        record('turbo-gaps', segments.filter(s=>s.lightning).length === 3 &&
          sweep(g-8,g+8,-.39) === 'lightning' && sweep(g-8,g+8,.45) === '' && sweep(g-8,g+8,0).includes('pylon') &&
          sweep(f-1,f+39,.56) === 'lightning,barrier' && sweep(f+1,f+39,.56,0) === '' && sweep(f-1,f+39,0) === '',
          {gap: sweep(g-8,g+8,-.39), fence: sweep(f-1,f+39,.56)});
        state = 'playing';
        let next = 0, near = 0, rendered = 0, lastRoute, early = false;
        const routes = [], sky = [];
        while (!player.finished && raceElapsed < 165000) {
          const i = player.z / SEGMENT_LENGTH;
          let goal = !service && Math.abs(i-g) < 34 ? .42 : 0;
          if (i >= k.divide - 56 && i < k.join + 1) {
            goal = (service ? .48 : -.32) * (1 - veniceEase(tunnelMouthDistance(c,i) / 64));
          }
          for (const [j,lane] of c.boosts) {
            if (i > j - 38 && i < j + 2 && (service || j === k.free)) goal = lane;
          }
          keys.left = player.x > goal + .045;
          keys.right = player.x < goal - .045;
          keys.boost = player.boosts > 0 && !player.isBoosting;
          advanceRaceStep(MAX_PHYSICS_STEP);
          if (player.mineRoute && player.mineRoute !== lastRoute) routes.push(player.mineRoute);
          lastRoute = player.mineRoute;
          if (c.ending && !player.finished) early = true;
          if (raceElapsed >= next) {
            render(raceElapsed);
            if (opponents.some(o => Math.abs(racePosition(o) - racePosition(player)) < 46 * SEGMENT_LENGTH)) near++;
            next += 1720;
            rendered++;
          }
          if (i >= k.join + 21 && i < k.join + 32 && sky.length < player.lap) {
            render(raceElapsed);
            sky.push(c.dark);
          }
        }
        record('three-laps', player.finished && player.finishTime > 119000 && player.finishTime < 145000 &&
          lapTimes.every(t => t > 0) && rendered > 65 && near > rendered * .33 && raceScore.pickups >= (service ? 7 : 2),
          {seconds: player.finishTime / 1000, rendered, near, pickups: raceScore.pickups});
        record('routes', routes.length === 3 && routes.every(r => r === (service ? 'service' : 'haul')), routes);
        record('eclipse', sky.length === 3 && sky[0] < .05 && sky[1] > .1 && sky[1] < .8 && sky[2] > .97, sky);
        record('fair-rivals', opponents.every(o => o.randomTurboStarts.length <= 6 && o.maxSpeed <= player.maxSpeed),
          opponents.map(o => o.randomTurboStarts.length));
        record('quiet-finish', !early && c.ending?.hold===0 && !confettiParticles.length, {early});
        const saved = readCourseEntries(LEVEL_ALIEN);
        record('separate-record', saved.length === 1 && saved[0].time === player.finishTime &&
          !readCourseEntries(LEVEL_MARS).length && !readCourseEntries(LEVEL_PARADISE).length, saved[0]?.time);
        // The three seconds begin on the first frame at rest, after coasting.
        const endAt = raceElapsed;
        const tick = () => {
          for (let j=0;j<12;j++) advanceRaceStep(MAX_PHYSICS_STEP);
          render(raceElapsed);
        };
        while (player.speed>0 && raceElapsed - endAt < 3100) tick();
        const parked = labelBounds();
        record('parked-by-same-probe', player.speed===0 && c.ending.hold===0 && c.ending.last!=null &&
          c.probe===probe && !label.hidden && JSON.stringify(label.vertices)===atStart &&
          parked.left>.60 && parked.right<.99 && parked.right-parked.left>.2 &&
          parked.top>0 && parked.bottom<.65 &&
          getComputedStyle(document.querySelector('#hud')).visibility==='hidden', {parked});
        togglePause();
        render(raceElapsed+5000);
        togglePause();
        render(raceElapsed);
        for (let j=0;j<29;j++) tick();
        const stayed = state === 'playing' && !menuMusicActive;
        for(let j=0;j<3 && state==='playing';j++) tick();
        record('visible-hold', stayed && state==='result' && c.ending.hold>=3000 && c.ending.hold<3200 &&
          player.finishTime===saved[0]?.time, {stayed, state, held:c.ending.hold});
        return checks;
      }, width===320);
      checks.push({name:'details',pass:info.join()==='ALIEN PARADISE,3 LAPS,768,576',actual:info});
      // The software renderer may still be flushing a whole race of draws
      // when the browser gets to the asynchronous classification tasks.
      await page.locator('#continueBtn').waitFor({state:'attached',timeout:60000});
      const classified = await page.locator('tr[data-finish-ms]').count();
      await page.locator('#continueBtn').tap();
      await page.locator('#lvl21Btn').tap();
      await page.locator('#startBtn').tap();
      const reset = await page.evaluate(() => {
        const c = activeWorldCourse();
        render(performance.now());
        return !c.probe.label.hidden && !c.ending && !raceElapsed &&
          !wrap.classList.contains('reef-end') && segments.filter(s=>s.lightning?.active).length===3 &&
          [player,...opponents].every(o=>!o.mineRoute && !o.berth);
      });
      checks.push({name:'results-restart',pass:reset && classified===6 && !errors.length,actual:{classified,reset,errors}});
      for(const check of checks) results.push({...check,name:check.name+'-'+width});
      // Compare clean laps with identical pickups. Traffic can erase the time
      // gained in the Needle, as can cutting across its tapered exit too early.
      const branch = width === 320 ? 'service' : 'haul';
      solo[branch] = await page.evaluate(route => {
        const c = activeWorldCourse(), k = c.crossings;
        opponents.length = 0;
        state = 'playing';
        let contact = false, taken = null;
        while (!lapTimes[0] && raceElapsed < 60000) {
          const i = player.z / SEGMENT_LENGTH;
          let goal = 0;
          if (i >= k.divide - 56 && i < k.join + 1) {
            goal = (route === 'service' ? .48 : -.32) * (1 - veniceEase(tunnelMouthDistance(c,i) / 64));
          }
          for (const [j,lane] of c.boosts) if (i > j - 38 && i < j + 2) goal = lane;
          keys.left = player.x > goal + .045;
          keys.right = player.x < goal - .045;
          keys.boost = player.boosts > 0 && !player.isBoosting;
          advanceRaceStep(MAX_PHYSICS_STEP);
          if (player.mineRoute) taken = player.mineRoute;
          if (player.wallContactSide) contact = true;
        }
        return {ms:lapTimes[0], clean:taken===route && !contact && raceScore.pickups===3};
      }, branch);
    } finally { await page.close(); }
  }
  const savedMs = solo.haul.ms - solo.service.ms;
  results.push({name:'clean-lap-advantage',pass:solo.haul.clean && solo.service.clean &&
    savedMs > 800 && savedMs < 1200,actual:{...solo,savedMs}});
  return results;
};
