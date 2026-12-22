// Controlled fixtures: real browser/canvas, manual 60 Hz frames, deliberate setup.
module.exports = async function runMechanics(browser, baseUrl) {
  const page = await browser.newPage({ viewport: { width: 480, height: 800 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    const checks = await page.evaluate(() => {
      const results = [];
      let ts = 1000;
      const record = (name, pass, actual) => results.push({ name, pass, actual });
      const tick = (count = 1) => {
        for (let i = 0; i < count; i++) { ts += 1000 / 60; loop(ts); }
      };
      const reset = (level = 1) => {
        selectLevel(level);
        startRace();
        state = 'playing'; lastTime = ts; smoothedDt = 1 / 60;
        keys.left = keys.right = keys.boost = false;
      };
      const contactDistance = () => {
        const scale = 1.64 * clamp(W / 1000, 0.85, 1);
        const horizon = ~~(H * 0.5) + player.pitch * 1.5;
        return (CAMERA_DEPTH + player.fovOffset) * CAMERA_HEIGHT * H / (2 * Math.max(100, H - 76 - 12 * scale - horizon));
      };
      const atItem = name => {
        const segment = segments.find(s => s[name]?.active);
        player.z = segment.index * SEGMENT_LENGTH + 30 - contactDistance();
        player.x = segment[name].x;
        player.speed = 0;
        return segment;
      };

      reset(); tick(60);
      record('auto-acceleration', player.speed > 0 && player.z > 0, { speed: player.speed, z: player.z });
      reset(); keys.boost = true; tick();
      record('no-charge-no-boost', !player.isBoosting && player.boosts === 0, { boosting: player.isBoosting, charges: player.boosts });
      reset(); let lightning = atItem('lightning'); tick();
      record('lightning-pickup', player.boosts === 1 && !lightning.lightning.active, { charges: player.boosts, active: lightning.lightning.active });
      player.z = 0; player.x = 0; keys.boost = true; tick();
      record('boost-consumes-charge', player.isBoosting && player.boosts === 0, { boosting: player.isBoosting, charges: player.boosts });
      tick(75);
      record('boost-expires', !player.isBoosting, { boosting: player.isBoosting });
      reset(); player.boosts = 3; lightning = atItem('lightning'); tick();
      record('boost-cap-three', player.boosts === 3, { charges: player.boosts });
      reset(); const barrier = atItem('barrier'); player.speed = player.maxSpeed; tick();
      record('barrier-hit', player.speed >= 0 && player.speed < player.maxSpeed * 0.5 && player.collisionCooldown > 0 && barrier.barrier.state === 'blinking', { speed: player.speed, cooldown: player.collisionCooldown, barrier: barrier.barrier.state });
      reset(); player.speed = 3600; player.x = 1.2; tick();
      record('offroad-slows-car', player.speed < 3600, { speed: player.speed });
      reset(6);
      for (let i = 0; i < 5; i++) { atItem('pylon'); tick(); }
      record('five-energy-give-charge', player.energyBallsCollected === 0 && player.boosts === 1, { energy: player.energyBallsCollected, charges: player.boosts });
      reset(6); player.z = 180 * SEGMENT_LENGTH + 30; player.x = -0.5; player.speed = 0; tick();
      record('chevron-turbo', player.isChevronBoosting && player.boosts === 0, { turbo: player.isChevronBoosting, charges: player.boosts });
      reset(); player.z = TRACK_LENGTH - getPlayerContactDistance() - 1; player.speed = 3600; tick();
      const lapAtCrossing = lapTimes[0], cameraBehind = player.lap === 1;
      tick(20);
      record('lap-wrap', cameraBehind && player.lap === 2 && player.z < TRACK_LENGTH && lapAtCrossing > 0 && lapTimes[0] === lapAtCrossing, { lap: player.lap, z: player.z, times: [...lapTimes] });
      record('first-lap-does-not-show-last-lap', lastLapElapsed === null, { elapsed:lastLapElapsed });
      reset(2); opponents.length=0;
      for(const segment of segments)segment.barrier=segment.pylon=segment.lightning=null;
      player.lap=2;player.z=TRACK_LENGTH-getPlayerContactDistance()-1;player.speed=3600;tick();
      record('second-lap-crossing-announces-last-lap', player.lap===2&&lastTimedLap===2&&lastLapElapsed!==null&&lastLapElapsed<.1,{lap:player.lap,elapsed:lastLapElapsed});
      // Observe the text actually painted on successive frames, including gaps.
      const writeText=ctx.fillText, bannerFrames=[];
      let bannerPainted=false;
      ctx.fillText=function(text,...args){if(text==='LAST LAP')bannerPainted=true;return writeText.call(this,text,...args);};
      try{
        for(let frame=0;frame<200;frame++){
          bannerPainted=false;tick();bannerFrames.push(bannerPainted);
        }
      }finally{ctx.fillText=writeText;}
      const pulses=bannerFrames.filter((painted,i)=>painted&&!bannerFrames[i-1]).length;
      const visibleSeconds=bannerFrames.filter(Boolean).length/60;
      record('last-lap-paints-once-for-one-and-a-half-seconds',pulses===1&&visibleSeconds>1.45&&visibleSeconds<=1.5&&lastLapElapsed===null&&!bannerFrames.at(-1),{pulses,visibleSeconds,elapsed:lastLapElapsed});
      reset(2);opponents.length=0;
      player.lap=2;player.z=TRACK_LENGTH-getPlayerContactDistance()-1;player.speed=3600;tick();
      const pausedAt=lastLapElapsed;paused=true;tick(30);paused=false;
      record('last-lap-pauses-with-race',pausedAt!==null&&lastLapElapsed===pausedAt,{pausedAt,elapsed:lastLapElapsed});
      startRace();record('last-lap-clears-on-restart',lastLapElapsed===null,{elapsed:lastLapElapsed});
      player.lap=2;state='playing';player.z=TRACK_LENGTH-getPlayerContactDistance()-1;player.speed=3600;tick();exitRace();
      record('last-lap-clears-on-exit',lastLapElapsed===null,{elapsed:lastLapElapsed});
      reset(5);
      const zones = [0, 450, 660, 1320, 1490, 2460, 2630].map(i => getDreamZone(i));
      record('dream-odyssey-zones', JSON.stringify(zones) === JSON.stringify(['steppe', 'tunnel', 'arctic', 'tunnel', 'dali', 'tunnel', 'underwater']), { zones, segments: segments.length });
      const finishIndices = [SEGMENT_COUNT - 1, SEGMENT_COUNT, segments.length - 1, SEGMENT_COUNT + 600];
      const finishWorlds = finishIndices.map(index => ({
        index, zone: getDreamZone(index), world: getDreamWorld(index),
        tunnel: getTunnelStyle(index), weather: getDreamWeatherFade(index),
      }));
      record('dream-odyssey-finish-world', finishWorlds.every(sample => sample.zone === 'underwater' && sample.world === 'underwater' && sample.tunnel === null && sample.weather === 1), finishWorlds);
      // Observe the painted sky gradient: moving foreground scenery makes a
      // single-pixel screenshot comparison unsuitable for this transition.
      const createGradient = ctx.createLinearGradient;
      const fillRect = ctx.fillRect;
      const palettes = new WeakMap();
      let paintedSky = [];
      ctx.createLinearGradient = function (...args) {
        const gradient = createGradient.apply(this, args);
        const stops = [];
        const addStop = gradient.addColorStop;
        gradient.addColorStop = function (offset, color) {
          stops.push([offset, color]);
          return addStop.call(this, offset, color);
        };
        palettes.set(gradient, stops);
        return gradient;
      };
      ctx.fillRect = function (x, y, width, height) {
        if (x === 0 && y === 0 && width === W && height === H && palettes.has(this.fillStyle)) {
          paintedSky = palettes.get(this.fillStyle);
        }
        return fillRect.call(this, x, y, width, height);
      };
      try {
        player.z = TRACK_LENGTH - 400; player.speed = player.maxSpeed;
        tick();
        const beforeFinish = { world: getDreamWorld(Math.floor(player.z / SEGMENT_LENGTH)), sky: paintedSky };
        tick(120);
        const afterFinish = { world: getDreamWorld(Math.floor(player.z / SEGMENT_LENGTH)), sky: paintedSky, finished: player.finished, z: player.z };
        record('dream-odyssey-rendered-finish', beforeFinish.world === 'underwater' && afterFinish.world === 'underwater' && afterFinish.finished && beforeFinish.sky.length > 0 && JSON.stringify(beforeFinish.sky) === JSON.stringify(afterFinish.sky), { beforeFinish, afterFinish });
      } finally {
        ctx.createLinearGradient = createGradient;
        ctx.fillRect = fillRect;
      }

      // The exit climbs over a crest. Glass ribs above the hidden road must
      // already be painted while the camera is still inside the opaque tunnel.
      reset(5); opponents.length = 0;
      player.z = 2610 * SEGMENT_LENGTH; player.pitch = 32;
      const drawRoad = drawRoadSegment;
      const curve = ctx.bezierCurveTo;
      const hiddenRoadArches = [];
      let drawingSegment = null;
      window.drawRoadSegment = (...args) => {
        drawingSegment = { index: args[12], roadVisible: args[13] };
        try { return drawRoad(...args); }
        finally { drawingSegment = null; }
      };
      ctx.bezierCurveTo = function (...args) {
        if (drawingSegment && drawingSegment.index >= 2630 && drawingSegment.index < 2680 && !drawingSegment.roadVisible) {
          hiddenRoadArches.push(drawingSegment.index);
        }
        return curve.apply(this, args);
      };
      try {
        render(ts);
        record('underwater-glass-visible-over-exit-crest', hiddenRoadArches.length > 0 && player.z < 2630 * SEGMENT_LENGTH, { cameraSegment: player.z / SEGMENT_LENGTH, hiddenRoadArches });
      } finally {
        window.drawRoadSegment = drawRoad;
        ctx.bezierCurveTo = curve;
      }

      // Observe the white checker cells and the finish label actually painted,
      // rather than merely checking a flag on the final segment.
      const paintedFinishes = [];
      for (const level of [1, 2, 3, 4, 5, 6]) {
        reset(level); opponents.length = 0;
        player.z = TRACK_LENGTH - 10 * SEGMENT_LENGTH;
        const drawRow = drawProjectedFinishRow, drawPoly = scenePoly, drawLabel = ctx.fillText;
        const rows = [];
        let finishLabels = 0;
        window.drawProjectedFinishRow = road => {
          let whiteCells = 0;
          window.scenePoly = (points, color) => {
            if (color === '#fff') whiteCells++;
            return drawPoly(points, color);
          };
          try { drawRow(road); }
          finally { window.scenePoly = drawPoly; }
          if (whiteCells) rows.push({ index: road.segIdx, whiteCells });
        };
        ctx.fillText = function (text, ...args) {
          if (text === 'FINISH') finishLabels++;
          return drawLabel.call(this, text, ...args);
        };
        try {
          render(ts);
          paintedFinishes.push({ level, rows, finishLabels, lastSegment: SEGMENT_COUNT - 1 });
        } finally {
          window.drawProjectedFinishRow = drawRow;
          ctx.fillText = drawLabel;
        }
      }
      record('all-levels-paint-checkered-finish', paintedFinishes.every(sample =>
        sample.rows.length === 2 && sample.rows.every(row => row.whiteCells === 5) &&
        sample.rows.some(row => row.index === sample.lastSegment) &&
        sample.rows.some(row => row.index === (sample.level === 5 ? sample.lastSegment + 1 : 0))), paintedFinishes);
      record('all-levels-have-no-finish-banner', paintedFinishes.every(sample=>sample.finishLabels===0)&&typeof drawUnderwaterFinish==='undefined', paintedFinishes);
      const lastLapMaps=[];
      for(const level of[1,2,3,4,5,6]){
        reset(level);opponents.length=0;
        if(level===5){state='countdown';cntVal=0;cntTimer=.999;}
        else{player.lap=2;player.z=TRACK_LENGTH-getPlayerContactDistance()-1;player.speed=3600;}
        let painted=0;const text=ctx.fillText;
        ctx.fillText=function(label,...args){if(label==='LAST LAP')painted++;return text.call(this,label,...args);};
        try{tick();}finally{ctx.fillText=text;}
        lastLapMaps.push({level,lap:player.lap,timed: lastTimedLap,elapsed:lastLapElapsed,painted});
      }
      record('last-lap-only-on-circuit-maps',lastLapMaps.every(sample=>sample.level===5?sample.elapsed===null&&sample.painted===0&&sample.lap===1:sample.elapsed!==null&&sample.painted===1&&sample.timed===2),lastLapMaps);

      const glassWall = 0.8;
      const wallContacts = [];
      for (const side of [-1, 1]) {
        for (const boosted of [false, true]) {
          reset(5); opponents.length = 0;
          player.z = 2970 * SEGMENT_LENGTH; player.x = side * 0.79;
          player.speed = player.maxSpeed; player.boosts = boosted ? 1 : 0;
          keys.left = side < 0; keys.right = side > 0; keys.boost = boosted;
          let furthest = 0, collisionFeedback = false;
          for (let frame = 0; frame < 60; frame++) {
            tick();
            furthest = Math.max(furthest, Math.abs(player.x));
            collisionFeedback ||= player.hitFlash > 0;
          }
          wallContacts.push({ side, boosted, furthest, collisionFeedback, speed: player.speed, speedLimit: player.maxSpeed * (boosted ? 1.65 : 1) });
        }
      }
      record('underwater-glass-walls-stop-steering-and-boost', wallContacts.every(sample => sample.furthest <= glassWall && sample.collisionFeedback && sample.speed < sample.speedLimit * 0.9), wallContacts);

      const entries = [];
      for (const side of [-1, 1]) {
        reset(5); opponents.length = 0;
        player.z = 2630 * SEGMENT_LENGTH - 1; player.x = side * 1.02;
        player.speed = player.maxSpeed; tick();
        entries.push({ side, zone: getDreamZone(Math.floor(player.z / SEGMENT_LENGTH)), x: player.x });
      }
      record('underwater-glass-walls-apply-on-entry', entries.every(sample => sample.zone === 'underwater' && Math.abs(sample.x) <= glassWall), entries);

      const pushes = [];
      for (const side of [-1, 1]) {
        reset(5);
        const opponent = opponents[0]; opponents.length = 1;
        player.z = 3140 * SEGMENT_LENGTH; player.x = side * 0.799;
        player.speed = player.maxSpeed;
        // Place the rival at the actual body edge and hold its line for this tick.
        opponent.x = getPlayerCollisionX() - side * (getCarCollisionRange(player,opponent) + .001);
        opponent.decisionTimer = 1;
        opponent.baseX = opponent.targetX = side * 0.8;
        opponent.z = player.z + getPlayerContactDistance();
        opponent.speed = opponent.maxSpeed = player.speed;
        opponent.isBoosting = opponent.isChevronBoosting = false;
        tick();
        pushes.push({ side, x: player.x, cooldown: player.collisionCooldown });
      }
      record('underwater-glass-walls-contain-opponent-push', pushes.every(sample => Math.abs(sample.x) <= glassWall && sample.cooldown > 0), pushes);

      const runout = [];
      for (const side of [-1, 1]) {
        reset(5); opponents.length = 0;
        player.finished = true; player.z = TRACK_LENGTH + 10 * SEGMENT_LENGTH;
        player.x = side * 1.2; player.speed = player.maxSpeed; tick();
        runout.push({ side, x: player.x, finished: player.finished });
      }
      record('underwater-glass-walls-continue-after-finish', runout.every(sample => sample.finished && Math.abs(sample.x) <= glassWall), runout);

      const otherZones = [];
      for (const segment of [100, 1100, 1750, 2570]) {
        reset(5); opponents.length = 0;
        player.z = segment * SEGMENT_LENGTH; player.x = 1.02;
        player.speed = 0; tick();
        otherZones.push({ segment, x: player.x, zone: getDreamZone(segment), world: getDreamWorld(segment) });
      }
      record('underwater-glass-walls-leave-other-zones-open', otherZones.every(sample => sample.x > 1), otherZones);

      reset(); player.lap = 2; player.z = 0;
      opponents.forEach((opponent, i) => { opponent.lap = 1; opponent.z = i * 100; });
      opponents[0].lap = 2; opponents[0].z = getPlayerContactDistance() + 200;
      const rank = updateHUD(ts);
      record('ranking-uses-total-distance', rank === 2, { rank });

      for(const level of [11,12]){
        reset(level);opponents.length=0;
        player.z=TRACK_LENGTH-1;player.speed=3600;
        const canvas=CanvasRenderingContext2D.prototype;
        const baseText=ctx.fillText,atlasText=canvas.fillText;
        let painted=0;
        const observe=draw=>function(label,...args){if(label==='LAST LAP')painted++;return draw.call(this,label,...args);};
        ctx.fillText=observe(baseText);
        canvas.fillText=observe(atlasText);
        try{tick();}finally{ctx.fillText=baseText;canvas.fillText=atlasText;}

        const firstLap=player.lap===2&&player.finishTime===null&&lastLapElapsed!==null&&painted===1&&lapTimes[0]>0;
        player.z=TRACK_LENGTH-1;tick();
        record(`two-lap-course-${level}`,raceLapCount()===2&&firstLap&&player.finished&&player.lap===3&&lapTimes[1]>0,
          {firstLap,painted,lap:player.lap,finished:player.finished,times:[...lapTimes]});
      }
      return results;
    });
    if (errors.length) checks.push({ name: 'mechanics-runtime-errors', pass: false, errors });
    return checks;
  } finally {
    await page.close();
  }
};
