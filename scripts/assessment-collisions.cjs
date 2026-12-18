// Collision regressions in a real browser. Flat, empty fixtures isolate the
// contacts; the normal game loop handles acceleration and collision response.
// AI decisions are fixed here so a smarter driver cannot avoid the test impact.
module.exports = async function runCollisions(browser, baseUrl) {
  const page = await browser.newPage({ viewport: { width: 480, height: 800 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    const checks = await page.evaluate(() => {
      const results = [];
      const record = (name, pass, actual) => results.push({ name, pass, actual });
      let ts = 1000, fps = 60;
      const tick = (count = 1) => {
        for (let i = 0; i < count; i++) { ts += 1000 / fps; loop(ts); }
      };
      const random = Math.random, racecraft=updateOpponentRacecraft;
      updateOpponentRacecraft=car=>car.maxSpeed;
      // No random boosts/lane changes during controlled contact fixtures.
      Math.random = () => 0.5;
      const setup = (level = 1, frameRate = 60) => {
        selectLevel(level); startRace(); state = 'playing';
        opponents.length = 0;
        fps = frameRate; lastTime = ts; smoothedDt = 1 / fps;
        keys.left = keys.right = keys.boost = false;
        for (const segment of segments) {
          segment.curve = segment.hillDelta = segment.worldY = 0;
          segment.lightning = segment.pylon = segment.barrier = null;
        }
        player.accel = 0; player.z = 300 * SEGMENT_LENGTH;
        player.speed = player.maxSpeed;
      };
      const addOpponent = ({ x = 0, relZ = 100, speed = 0, baseX = x } = {}) => {
        const z = player.z + getPlayerContactDistance() + relZ;
        const opponent = {
          x, baseX, targetX: baseX, z, speed, maxSpeed: speed, lap: player.lap,
          color: '#44ddff', oppIdx: 0, timeInLane: 0,
          isBoosting: false, boostTimer: 0, isChevronBoosting: false,
          chevronBoostTimer: 0, energyBallsCollected: 0, chevronDecisions: {},
          collisionCooldown: 0, contactAxis: null, contactSide: 0,
        };
        if (currentLevel !== 5 && opponent.z >= TRACK_LENGTH) {
          opponent.z -= TRACK_LENGTH; opponent.lap++;
        }
        opponents.push(opponent);
        return opponent;
      };
      try {
        // Compare identical empty-track frames with and without the object.
        // This isolates pickup effects from acceleration and boost timers.
        for (const frameRate of [30, 60, 120]) {
          for (const mode of ['normal', 'earned', 'turbo']) {
            const sample = type => {
              setup(1, frameRate);
              player.cleanSpeedBonus = mode === 'earned' ? 0.2 : 0;
              player.speed = player.maxSpeed * (mode === 'earned' ? 1.2 : mode === 'turbo' ? 1.65 : 1);
              player.isBoosting = mode === 'turbo'; player.boostTimer = 1;
              player.z = 300 * SEGMENT_LENGTH + 30 - getPlayerContactDistance();
              const object = { active: true, x: 0, state: 'idle', blinkCount: 0 };
              if (type) segments[300][type] = object;
              tick();
              return { speed: player.speed, bonus: player.cleanSpeedBonus, boosts: player.boosts,
                boosting: player.isBoosting, active: object.active, state: object.state,
                flying: activeFlyingPylons.length, flash: player.hitFlash };
            };
            const control = sample(null);
            for (const type of ['pylon', 'lightning', 'barrier']) {
              const hit = sample(type);
              const pass = type === 'barrier'
                ? hit.speed < control.speed * 0.4 && hit.bonus === 0 && !hit.boosting && hit.state === 'blinking' && hit.flash > 0
                : !hit.active && Math.abs(hit.speed - (type === 'pylon' ? Math.max(0, control.speed - 5 * 3600 / 335) : control.speed)) < 1e-8 && (mode === 'earned' ? hit.bonus === control.bonus : hit.bonus <= control.bonus)
                  && hit.boosting === control.boosting && (type === 'pylon' ? hit.flying === 1 : hit.boosts === control.boosts + 1);
              record(`${type}-${mode}-${frameRate}fps`, pass, { control, hit });
            }
          }
          const opponentSample = withCone => {
            setup(1, frameRate); player.z -= 2000;
            const opp = addOpponent({ relZ: 1500, speed: 3400 });
            opp.z = 300 * SEGMENT_LENGTH + 30;
            let observedSpeed=opp.speed;const drops=[];
            Object.defineProperty(opp,'speed',{get:()=>observedSpeed,set:value=>{if(value<observedSpeed-.01)drops.push(observedSpeed-value);observedSpeed=value;}});
            const cone = { active: true, x: 0 };
            if (withCone) segments[300].pylon = cone;
            tick();
            return { speed: opp.speed, active: cone.active, flying: activeFlyingPylons.length, drops };
          };
          const control = opponentSample(false), hit = opponentSample(true);
          record(`opponent-cone-loses-five-kmh-${frameRate}fps`, !hit.active && hit.flying === 1 && hit.drops.length===1&&Math.abs(hit.drops[0]-5*3600/335)<1e-8&&control.drops.length===0, { control, hit });
        }

        setup(1,120);player.speed=3600;
        player.z=300*SEGMENT_LENGTH+30-getPlayerContactDistance();
        segments[300].pylon={active:true,x:0};
        tick();const firstConeSpeed=player.speed;tick(2);
        record('same-cone-penalizes-only-once',Math.abs(firstConeSpeed-(3600-5*3600/335))<1e-8&&player.speed===firstConeSpeed&&activeFlyingPylons.length===1,{first:firstConeSpeed,after:player.speed});
        setup(1,120);player.speed=3600;
        player.z=300*SEGMENT_LENGTH+30-getPlayerContactDistance();
        segments[300].pylon={active:true,x:0};segments[301].pylon={active:true,x:0};
        tick(40);
        record('two-cones-apply-two-small-penalties',!segments[300].pylon.active&&!segments[301].pylon.active&&Math.abs(player.speed-(3600-10*3600/335))<1e-8,{speed:player.speed});

        // Fixed km/h loss also holds at crawling speed and for AI profiles with
        // different speed limits; a hit can never produce a negative speed.
        for(const role of ['player','opponent'])for(const kmh of [2,40,335,402,552.75]){
          setup(1,120);
          let car=player;
          if(role==='opponent'){
            player.z-=2000;car=addOpponent({relZ:1500,speed:kmh*3600/335});
            car.z=300*SEGMENT_LENGTH+30;
          }else player.z=300*SEGMENT_LENGTH+30-getPlayerContactDistance();
          car.speed=kmh*3600/335;car.cleanSpeedBonus=Math.max(0,kmh/335-1);
          car.isBoosting=kmh>402;car.boostTimer=1;resetNormalPace(car);
          segments[300].pylon={active:true,x:0};
          tick();const afterKmh=car.speed*335/3600;
          record(`cone-fixed-loss-${role}-${kmh}kmh`,!segments[300].pylon.active&&Math.abs(afterKmh-Math.max(0,kmh-5))<1e-8&&car.normalSpeed>=0,
            {beforeKmh:kmh,afterKmh,normalKmh:car.normalSpeed*335/3600});
        }

        for (const frameRate of [30, 60, 120]) {
          for (const type of ['lightning', 'pylon', 'barrier']) {
            setup(6, frameRate);
            player.isChevronBoosting = true; player.chevronBoostTimer = 10;
            player.fovOffset = -0.56; player.speed = player.maxSpeed * 2.31;
            player.z = 300 * SEGMENT_LENGTH - 10 - getPlayerContactDistance();
            const start = player.z;
            const object = { x: 0, active: true, state: 'idle', timer: 0, blinkCount: 0 };
            segments[300][type] = object;
            tick();
            const pass = type === 'lightning' ? !object.active && player.boosts === 1
              : type === 'pylon' ? !object.active && player.energyBallsCollected === 1
              : object.state === 'blinking' && player.collisionCooldown > 0 && !player.isChevronBoosting && player.speed >= 0 && player.speed < player.maxSpeed;
            record(`${type}-at-chevron-speed-${frameRate}fps`, pass, {
              active: object.active, state: object.state, speed: player.speed,
              charges: player.boosts, energy: player.energyBallsCollected, travel: player.z - start,
            });
          }
        }

        const walls = [];
        for (const frameRate of [30, 60, 120]) {
          setup(5, frameRate); player.accel = 900;
          player.z = 2650 * SEGMENT_LENGTH; player.x = 0.8; keys.right = true;
          tick(frameRate);
          walls.push({ fps: frameRate, speed: player.speed, x: player.x });
        }
        const speeds = walls.map(sample => sample.speed);
        record('wall-friction-independent-of-frame-rate', walls.every(sample => sample.x === 0.8 && sample.speed > player.maxSpeed * 0.4 && sample.speed < player.maxSpeed * 0.7) && Math.max(...speeds) - Math.min(...speeds) < 1, walls);

        setup(5); player.z = 2650 * SEGMENT_LENGTH; player.x = 0.8; keys.right = true;
        tick(60); const rubbingSpeed = player.speed;
        keys.right = false; keys.left = true; tick(12);
        record('steering-away-releases-wall-drag', player.x < 0.75 && player.wallContactSide === 0 && Math.abs(player.speed - rubbingSpeed) < 1, { x: player.x, rubbingSpeed, releasedSpeed: player.speed });

        setup(); player.x = -0.31; keys.right = true;
        segments[300].lightning = { active: true, x: 0 };
        player.z += 30 - getPlayerContactDistance(); tick();
        record('lateral-pickup-entry', player.boosts === 1 && !segments[300].lightning.active, { x: player.x, charges: player.boosts });
        setup(); player.x = 0.31; keys.right = true;
        segments[300].lightning = { active: true, x: 0 };
        player.z += 30 - getPlayerContactDistance(); tick(4);
        record('near-miss-leaves-pickup', player.boosts === 0 && segments[300].lightning.active, { x: player.x, charges: player.boosts });

        // Only the trailing car absorbs the closing speed. The lead car
        // keeps its own velocity and must not receive an impact cooldown.
        const rears = [];
        for (const frameRate of [30, 60, 120]) {
          setup(1, frameRate); const opponent = addOpponent();
          tick(frameRate / 30);
          rears.push({ fps: frameRate, playerSpeed: player.speed, opponentSpeed: opponent.speed,
            gap: getRaceDistance(opponent) - getRaceDistance(player) - getPlayerContactDistance(),
            cooldown: player.collisionCooldown, frontCooldown: opponent.collisionCooldown });
        }
        record('rear-end-stops-at-stationary-car-without-overlap', rears.every(sample =>
          sample.playerSpeed === 0 && sample.opponentSpeed === 0 && Math.abs(sample.gap - COLLISION_Z_RANGE) < 1e-6 &&
          sample.cooldown > 0 && sample.frontCooldown === 0), rears);
        record('rear-end-similar-at-all-frame-rates', ['playerSpeed', 'opponentSpeed', 'gap'].every(field => Math.max(...rears.map(sample => sample[field])) - Math.min(...rears.map(sample => sample[field])) < 1), rears);

        setup(); const slowingFront = addOpponent({ speed: 1800 }); tick();
        const impactCooldown = player.collisionCooldown;
        tick(6);
        record('protected-rear-contact-keeps-speeds-consistent', player.speed === 1800 && slowingFront.speed === 1800 &&
          player.collisionCooldown < impactCooldown && player.collisionCooldown > 0 && slowingFront.collisionCooldown === 0,
          { speed: player.speed, opponentSpeed: slowingFront.speed, cooldown: player.collisionCooldown, impactCooldown });

        setup(); const gentle = addOpponent({ relZ: 91, speed: 3480 }); tick();
        const gentleLoss = player.maxSpeed - player.speed;
        record('gentle-rear-end-only-removes-closing-speed', gentleLoss === player.maxSpeed - 3480 && gentle.speed === 3480 &&
          player.collisionCooldown > 0 && gentle.collisionCooldown === 0, { loss: gentleLoss, opponentSpeed: gentle.speed });

        setup(); const side = addOpponent({ x: 0, relZ: 0, speed: player.speed });
        side.x=side.baseX=side.targetX=getCarCollisionRange(player,side)+.01;
        keys.right = true; tick();
        const sideLoss = player.maxSpeed - player.speed;
        const sideGap = side.x - getPlayerCollisionX();
        record('sideswipe-is-milder-than-hard-rear-end', sideLoss > 0 && sideLoss < player.maxSpeed * 0.15 &&
          sideGap >= getCarCollisionRange(player,side) - 1e-6 && side.contactAxis === 'x', { loss: sideLoss, gap: sideGap, axis: side.contactAxis });
        const firstImpactSpeed = player.speed; tick(4);
        record('sustained-contact-does-not-repeat-impact', player.speed === firstImpactSpeed && player.collisionCooldown > 0, { firstImpactSpeed, speed: player.speed, cooldown: player.collisionCooldown });
        keys.right = false; keys.left = true; tick(24);
        // Align a fresh, equally fast opponent after separation to isolate
        // re-contact from the longitudinal gap created by the first sideswipe.
        side.speed = side.maxSpeed = player.speed;
        side.z = player.z + getPlayerContactDistance();
        const released = side.contactAxis === null && player.collisionCooldown === 0;
        keys.left = false; keys.right = true;
        for (let frame = 0; frame < 60 && player.speed === firstImpactSpeed; frame++) tick();
        record('separation-allows-a-new-impact', released && player.speed < firstImpactSpeed && side.contactAxis === 'x', { released, firstImpactSpeed, speed: player.speed, axis: side.contactAxis });

        setup(); player.steerLean = 1;
        const stationarySide = addOpponent({ x: 0, relZ: 0, speed: player.speed });
        stationarySide.x=getCarCollisionRange(player,stationarySide)+.005;
        stationarySide.targetX = stationarySide.x;
        tick();
        record('visual-lean-does-not-cause-impact', player.speed === player.maxSpeed && player.collisionCooldown === 0, { speed: player.speed, cooldown: player.collisionCooldown });

        setup(); player.speed = 1800;
        const fasterBehind = addOpponent({ relZ: -100, speed: 3600 }); tick(2);
        record('opponent-rear-end-leaves-player-unpenalized', player.speed === 1800 && fasterBehind.speed === 1800 &&
          player.collisionCooldown === 0 && player.hitFlash === 0 && fasterBehind.collisionCooldown > 0,
          { speed: player.speed, opponentSpeed: fasterBehind.speed, cooldown: player.collisionCooldown, hitFlash: player.hitFlash });

        const pinned = [];
        for (const direction of [-1, 1]) {
          setup(5); player.z = 2820 * SEGMENT_LENGTH; player.x = direction * 0.799;
          const opponent = addOpponent({ x: direction * (0.799-getCarCollisionRange(player,{})+.001), baseX: direction * 0.8, relZ: 0, speed: player.speed });
          tick();
          pinned.push({ direction, x: player.x, gap: Math.abs(getPlayerCollisionX() - opponent.x), required:getCarCollisionRange(player,opponent), cooldown: player.collisionCooldown });
        }
        record('opponent-push-respects-glass-and-separates-cars', pinned.every(sample => Math.abs(sample.x) <= 0.8 && sample.gap >= sample.required - 1e-6 && sample.cooldown > 0), pinned);

        setup(); player.z = TRACK_LENGTH - 10 - getPlayerContactDistance();
        segments[0].lightning = { x: 0, active: true }; tick();
        record('pickup-across-lap-seam', player.boosts === 1 && !segments[0].lightning.active && player.lap === 1, { charges: player.boosts, lap: player.lap });

        setup(); player.z = TRACK_LENGTH - 40;
        const acrossSeam = addOpponent(); tick();
        record('opponent-contact-across-lap-seam', acrossSeam.lap === 2 && player.lap === 1 && player.collisionCooldown > 0 && player.z < TRACK_LENGTH, { playerLap: player.lap, opponentLap: acrossSeam.lap, speed: player.speed, z: player.z });

        setup(5); player.z = TRACK_LENGTH + 300 * SEGMENT_LENGTH - getPlayerContactDistance();
        segments[300].lightning = { x: 0, active: true }; player.finished = true;
        tick();
        record('point-to-point-runout-does-not-wrap-pickups', segments[300].lightning.active && player.boosts === 0, { active: segments[300].lightning.active, charges: player.boosts });

        setup(); player.lap = 3; player.z = TRACK_LENGTH - getPlayerContactDistance() - 40;
        addOpponent({ relZ: 91 }); tick();
        record('collision-at-line-does-not-award-premature-finish', !player.finished && player.lap === 3 && raceTimingPosition(player) < raceFinishDistance(), { finished: player.finished, lap: player.lap, z: raceTimingPosition(player) });

        setup(); player.isBoosting = true; player.boostTimer = 5;
        player.fovOffset = -0.4; player.speed = player.maxSpeed * 1.65;
        addOpponent({ relZ: 91 }); tick();
        record('hard-rear-end-cancels-boost', !player.isBoosting && player.speed < player.maxSpeed && player.collisionCooldown > 0, { boosting: player.isBoosting, speed: player.speed });

        startRace();
        record('restart-clears-contact-state', player.wallContactSide === 0 && player.wallHitCooldown === 0 && player.collisionCooldown === 0 && opponents.every(opponent => opponent.contactAxis === null && opponent.collisionCooldown === 0), { wallContact: player.wallContactSide, wallCooldown: player.wallHitCooldown, cooldown: player.collisionCooldown });
      } finally {
        Math.random = random;updateOpponentRacecraft=racecraft;
      }
      return results;
    });
    if (errors.length) checks.push({ name: 'collision-runtime-errors', pass: false, errors });
    return checks;
  } finally {
    await page.close();
  }
};
