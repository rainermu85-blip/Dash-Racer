// Both renderers, a full six-car race, and turbo on either edge of each portal.
module.exports = async function assessDriveIn(browser, baseUrl) {
  const results = [];
  for (const canvas of [false, true]) {
    const page = await browser.newPage({
      viewport: canvas ? {width: 320, height: 660} : {width: 390, height: 790},
      isMobile: true, hasTouch: true
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
      await page.addInitScript(canvas => {
        localStorage.setItem('turboDash.playerTag', 'ACE');
        localStorage.setItem('turboDash.scores.v1.10.old', JSON.stringify({tag:'OLD', points:9999, time:83000}));
        let seed = 1271;
        Math.random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
        requestAnimationFrame = () => 0;
        if (canvas) {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
            return type === 'webgl' ? null : get.call(this, type, ...rest);
          };
        }
      }, canvas);
      await page.goto(baseUrl);
      await page.locator('#introBox.show').tap();
      await page.locator('#lvl10Btn').tap();
      const art = await page.locator('.course-hero').evaluate(async img => {
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      });
      const format = (await page.locator('#courseFormat').innerText()).trim();
      await page.locator('#startBtn').tap();
      const checks = await page.evaluate(canvas => {
        const checks = [];
        const record = (name, pass, actual) => checks.push({name, pass, actual});
        const c = activeWorldCourse(), dt = MAX_PHYSICS_STEP, k = c.crossings;
        const slot = LEVEL_WORLDS.find(w => w.id === 'dreamland').levels.at(-1);
        record('slot-and-format', slot === LEVEL_DRIVE_IN && currentLevel === slot &&
          isPointToPoint() && raceLapCount() === 1 && c.open && c.track.length === SEGMENT_COUNT, slot);
        record('old-record-isolated', !readCourseEntries(slot).length && !!localStorage.getItem('turboDash.scores.v1.10.old'),
          scoreKeyPrefix(slot));
        record('renderer', !!getWorldDepthRenderer() !== canvas, !!getWorldDepthRenderer());
        record('grid', state === 'countdown' && opponents.length === 5 &&
          racePaceMultiplier(slot) === racePaceMultiplier(LEVEL_KYOTO), state);
        const steer = x => {
          keys.left = player.x > x + .036;
          keys.right = player.x < x - .036;
        };
        render(0);
        state = 'playing';
        const bolts = segments.filter(s => s.lightning);
        const views = [k.screen-40,k.screen-4,600,960,k.trestle-64,k.bridge+55,k.cut,
          k.street+68,k.monster-130,k.monster-34,k.beam-99,3032,k.ring+30,3675,
          k.ship-88,4088,k.iris-50,k.return-53,k.return-6,4614,c.length-28];
        const stamps = [];
        let maxRate = 0, framing = 0, boost = false, hits = 0, yaw = getWorldRaceCamera(c).yaw;
        while ((!player.finished || opponents.some(o => o.finishTime == null)) && raceElapsed < 165000) {
          const at = player.z / SEGMENT_LENGTH;
          const pickup = bolts.find(s => s.lightning.active && s.index >= at-1 && s.index < at+40);
          steer(canvas ? 0 : pickup?.lightning.x ?? 0);
          keys.boost = !canvas && player.boosts > 0 && !player.isBoosting;
          advanceRaceStep(dt);
          if (player.finished) continue;
          if (player.wallContactSide) hits++;
          boost ||= player.isBoosting;
          const camera = getWorldRaceCamera(c), pose = getPlayerRenderPose();
          const [x,y] = camera.screen(camera.view(coasterOffset(camera.car, player.x*c.halfWidth, .11)));
          framing = Math.max(framing, Math.abs(x-pose.x), Math.abs(y-pose.y), Math.abs(camera.horizon(0)-camera.horizon(W)));
          maxRate = Math.max(maxRate, Math.abs(camera.yaw-yaw)/dt);
          yaw = camera.yaw;
          if (player.z >= views[stamps.length]*SEGMENT_LENGTH) {
            render(raceElapsed);
            stamps.push([Math.round(raceElapsed)/1000, ...c.screens.map(s => !!s.mark.hidden)]);
          }
        }
        const times = [player, ...opponents].map(car => car.finishTime/1000);
        record('finish', times.length === 6 && times.every(t => t>0) &&
          times[0] > (canvas ? 125 : 116) && times[0] < 137, times);
        record('framing', maxRate < 1.15 && framing < .04, {maxRate,framing});
        record('handling', hits === 0 && boost !== canvas, {hits,boost});
        record('screens-open', stamps.length === views.length && !stamps[0][1] && stamps[1][1] &&
          !stamps[17][2] && stamps[18][2], stamps);
        const saved = readCourseEntries(slot);
        record('own-score', saved.length === 1 && saved[0].tag === 'ACE' &&
          saved[0].time === player.finishTime && !!localStorage.getItem('turboDash.scores.v1.10.old'), saved[0]?.time);
        startRace();
        render(0);
        record('restart', c.screens.every(s => !s.mark.hidden) && player.z === 0, player.z);
        for (const entry of ['screen','trestle','tunnel','monster','beam','ring','ship','iris','return']) {
          const gate = k[entry];
          for (const lane of [-.61, .61]) {
            startRace();
            state = 'playing';
            player.z = (gate-109)*SEGMENT_LENGTH;
            player.x = lane;
            player.speed = player.maxSpeed;
            player.boosts = 1;
            let lost = 0, visibility = 0, maxOffset = 0, zoom = false;
            const target = coasterOffset(c.frames[gate],0,3.8);
            while (player.z < (gate+18)*SEGMENT_LENGTH && raceElapsed < 8000) {
              const old = player.speed, at = player.z / SEGMENT_LENGTH;
              steer(lane);
              keys.boost = at > gate-42;
              advanceRaceStep(dt);
              const camera = getWorldRaceCamera(c), view = camera.view(target);
              const [x,y] = camera.screen(view);
              if (view.z>WORLD_NEAR && x>0 && x<W && y>0 && y<H) visibility += dt;
              maxOffset = Math.max(maxOffset, Math.abs(player.x-lane));
              if (at < gate && player.z >= gate*SEGMENT_LENGTH) {
                lost = old - player.speed;
                zoom = player.isBoosting;
                render(raceElapsed);
              }
            }
            record(entry+(lane<0?'-left':'-right'), zoom && lost <= 1 && visibility > 1.5 &&
              maxOffset < .15 && player.z >= (gate+18)*SEGMENT_LENGTH, {zoom,lost,visibility,maxOffset});
          }
        }
        startRace();
        state = 'playing';
        player.z = TRACK_LENGTH-1;
        player.speed = player.maxSpeed;
        advanceRaceStep(dt);
        render(raceElapsed);
        record('victory-confetti', player.finished && confettiParticles.length > 0, confettiParticles.length);
        return checks;
      }, canvas);
      checks.push({name:'course-info', pass:format === 'POINT TO POINT' && art.join() === '768,576', actual:{format,art}});
      checks.push({name:'browser-errors', pass:!errors.length, actual:errors});
      for (const check of checks) results.push({...check, name:(canvas?'canvas-':'webgl-')+check.name});
    } finally {
      await page.close();
    }
  }
  return results;
};
