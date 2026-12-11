// Drive the complete circuit through the regular course picker. A fixed physics
// clock makes the fireworks, replay and sightline checks independent of frame rate.
module.exports = async function assessVeniceCarnival(browser, baseUrl) {
  const results = [];
  for (const fallback of [false, true]) {
    const page = await browser.newPage({ viewport: { width: fallback ? 320 : 390, height: 780 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (!fallback && message.text().includes('simple San Marco reflections')) errors.push(message.text());
    });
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
      const format = (await page.locator('#courseFormat').innerText()).trim();
      const art = await page.locator('.course-hero').evaluate(async image => {
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      });
      await page.locator('#startBtn').tap();
      await page.waitForFunction(() => [...activeWorldCourse().pictureMounts.keys()].every(mark => mark.image.width > 32), undefined, { polling: 50 });
      const checks = await page.evaluate(fallback => {
        const checks = [];
        const record = (name, pass, actual) => checks.push({ name, pass, actual });
        const course = activeWorldCourse(), dt = MAX_PHYSICS_STEP;
        const {divide, join, window: windowSill, palaceExit, quay, bow, stern, pier} = course.crossings;
        const {gate, palaceUp, balcony, palaceDown}=course.crossings;
        const {arcade,flood,flock,campanile,columns,dry}=course.crossings;
        const routes=new Set(), gateTimes=new Set(),takeoffs=new Set();
        const roseLane=.48;
        const webgl = !!getWorldDepthRenderer();
        const views = [gate-4,gate+4,divide-16,balcony,windowSill+6,palaceExit-7,quay-5,bow+8,stern-8,arcade+21,flood+7,flock-18,campanile,columns-31,dry+6];
        record('enter-from-picker', state === 'countdown' && currentLevel === LEVEL_VENICE && raceLapCount() === 3, state);
        record('selected-renderer', fallback !== webgl, { webgl, fallback });
        render(0);
        state = 'playing';
        const bolts = segments.filter(segment => segment.lightning);
        const cues = [], visibleSeconds = VENICE_SHOW.map(() => 0);
        let cameraError = 0, wallFrames = 0, boosted = false, boatStreak = 0, bestStreak = 0, steps = 0;
        while ((!player.finished || opponents.some(car => car.finishTime == null)) && raceElapsed < 220000) {
          const index = player.z / SEGMENT_LENGTH;
          const pickup = bolts.find(segment => segment.lightning.active && segment.index >= index - 2 && segment.index < index + 16);
          let target = fallback ? -.42 : pickup?.lightning.x ?? .18;
          if (index >= divide - 26 && index <= join + 2) target = fallback ? roseLane : 0;
          if (index >= quay - 24 && index <= pier + 5) target = fallback ? -.33 : .31;
          keys.left = player.x > target + .025;
          keys.right = player.x < target - .025;
          keys.boost = !fallback && player.boosts > 0 && !player.isBoosting;
          const lap = player.lap, progress = player.z / TRACK_LENGTH;
          advanceRaceStep(dt);
          boosted ||= player.isBoosting;
          if(course.gateBurst!==null)gateTimes.add(course.gateBurst);
          if(player.ducalRoute)routes.add(player.ducalRoute);
          if(course.takeoff!==null)takeoffs.add(course.takeoff);
          if (steps%8===0 && lap===1 && views.some(s=>Math.abs(s-index)<1.9)) render(raceElapsed);
          if (!player.finished && player.wallContactSide) wallFrames++;
          for (let i = cues.length; i < course.salvos.length && course.salvos[i] !== null; i++) {
            cues.push({ lap, progress, time: course.salvos[i] });
          }
          if (++steps % 8) continue;
          const camera = getWorldRaceCamera(course);
          const pose = getPlayerRenderPose();
          const car = coasterOffset(camera.car, player.x * course.halfWidth, .11);
          const view = camera.view(car), [x, y] = camera.screen(view);
          const width = WORLD_CAR_WIDTH * camera.focalX / view.z;
          cameraError = Math.max(cameraError, Math.abs(x - pose.x), Math.abs(y - pose.y),
            Math.abs(width - getCarGeometry(pose.x, pose.y, pose.scale, true).bw),
            Math.abs(camera.horizon(0) - (Math.trunc(H * .5) + player.pitch * 1.5)),
            Math.abs(camera.horizon(W) - camera.horizon(0)));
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
        const laps = lapTimes.slice(0, 3), times = [player, ...opponents].map(car => car.finishTime);
        record('three-laps-and-full-field', laps.length === 3 && laps.every(t => t > 0) && times.length === 6 && times.every(t => t > 0), { laps, times });
        if (!fallback) record('turbo-drive', boosted, boosted);
        record('camera-matches-common-race-framing', cameraError < .04, { maxPixelError: cameraError });
        record('three-lap-pace-and-wall-clearance', player.finishTime > 123000 && player.finishTime < 138000 && wallFrames === 0, { seconds: player.finishTime / 1000, wallFrames });
        record('flock-takes-off-on-each-lap',takeoffs.size===3,[...takeoffs]);
        record('flooded-piazza-after-arcade',pier<arcade&&arcade<flood&&flood<flock&&flock<campanile&&campanile<columns&&
          columns<dry&&veniceSurface(course,flood-1)==='stone'&&veniceSurface(course,flood)==='acqua'&&
          veniceSurface(course,dry-1)==='acqua'&&veniceSurface(course,dry)==='stone'&&
          venicePassageWidth(course,campanile)>course.halfWidth+.5,{flood,flock,campanile,columns,dry});
        record('gondola-readable-on-approach', bestStreak > 1.6, { seconds: bestStreak });
        record('six-cues-only-in-last-third-of-lap-three', cues.length === 6 && cues.every((cue, i) =>
          cue.lap === 3 && cue.progress >= Math.max(2 / 3, VENICE_SHOW[i].at) && cue.progress < VENICE_SHOW[i].at + .002 &&
          (i === 0 || cue.time > cues[i - 1].time)), cues);
        record('bursts-in-front-of-driver', visibleSeconds.every(seconds => seconds > .6) &&
          visibleSeconds.at(-1) > 1, visibleSeconds);
        record('one-gate-burst-in-three-laps',gateTimes.size===1&&course.gateBurst>0,[...gateTimes]);
        record('driver-chooses-route-in-traffic',routes.has(fallback?'roses':'gallery'),[...routes]);
        const materials = [gate-1,gate,divide,palaceUp,balcony,windowSill,palaceExit,palaceDown,quay-1,quay,bow,stern,pier].map(i=>veniceSurface(course,i));
        record('palace-and-ship-landings', materials.join(',') === 'court,gravel,gravel,windowRamp,balcony,gallery,exitRamp,gravel,stone,boarding,deck,landing,stone' &&
          venicePassageWidth(course, bow) < course.halfWidth && venicePassageWidth(course,(bow+stern)/2) === course.halfWidth, materials);
        const widths=course.gangways.map(([a,b,w])=>[a,b,2*w]);
        record('four-straight-wooden-spans',widths.length===4 && widths.every(([a,b,width],n)=>{
          const first=course.frames[a],last=course.frames[b];
          return (n>=2 || width===2*WORLD_CAR_WIDTH)&&course.frames.slice(a,b+1).every((f,j)=>
            2*venicePassageWidth(course,a+j)===width&&f.point.every((v,k)=>
              Math.abs(v-first.point[k]-(last.point[k]-first.point[k])*j/(b-a))<1e-5));
        }), widths);
        record('mipmapped-textures-have-power-of-two-dimensions',course.decals.every(({image})=>
          !(image.width&(image.width-1)) && !(image.height&(image.height-1))),course.decals.length);
        record('separate-three-lap-records', scoreKeyPrefix(LEVEL_VENICE,2) !== scoreKeyPrefix(LEVEL_VENICE,3) &&
          scoreKeyPrefix(LEVEL_VENICE,3)!=='turboDash.scores.v1.14-3laps.',scoreKeyPrefix(LEVEL_VENICE));
        record('finish-saved-with-three-lap-times', readCourseEntries(LEVEL_VENICE).some(e =>
          e.time === player.finishTime && e.laps?.length === 3), player.finishTime);
        const drives = ['gallery','roses'].map(route => {
          startRace(); state='playing'; opponents.length=0;
          player.z=(divide-12)*SEGMENT_LENGTH; player.x=route==='gallery'?0:roseLane;
          player.cleanSpeedBonus=.2; player.normalSpeed=player.speed=player.maxSpeed*1.2;
          let enter, exit, walls=0, selected;
          while(player.z < (join+1)*SEGMENT_LENGTH && raceElapsed < 12000){
            const from=player.z, start=raceElapsed;
            const target = route==='gallery'?0:roseLane;
            keys.left=player.x>target+.018; keys.right=player.x<target-.018;
            keys.boost=false;
            advanceRaceStep(dt);
            const crossing=i=>start+(raceElapsed-start)*(i*SEGMENT_LENGTH-from)/(player.z-from);
            if(from<divide*SEGMENT_LENGTH && player.z>=divide*SEGMENT_LENGTH)enter=crossing(divide);
            if(from<join*SEGMENT_LENGTH && player.z>=join*SEGMENT_LENGTH)exit=crossing(join);
            if(player.ducalRoute)selected=player.ducalRoute;
            walls+=Boolean(player.wallContactSide);
          }
          return {selected, walls, seconds:(exit-enter)/1000};
        });
        const gain=drives[1].seconds-drives[0].seconds;
        record('gallery-saves-about-a-second',drives[0].selected==='gallery' && drives[1].selected==='roses' &&
          drives.every(d=>d.walls===0) && gain>.90 && gain<1.10, {drives,gain});
        startRace();
        record('restart-clears-gate-and-finale', player.lap === 1 && course.gateBurst===null && course.takeoff===null &&
          player.ducalRoute===null && course.salvos.every(t => t === null), player.lap);
        state='playing';opponents.length=0;
        player.z=(gate-18)*SEGMENT_LENGTH;player.x=0;player.normalSpeed=player.speed=player.maxSpeed;
        keys.left=keys.right=keys.boost=false;
        while(player.z<(gate+6)*SEGMENT_LENGTH && raceElapsed<1800)advanceRaceStep(dt);
        record('gate-does-not-brake-car',course.gateBurst>0 && player.speed>=player.maxSpeed && !player.wallContactSide,player.speed);
        // Drive in from opposite edges, then press turbo as the direction
        // signs appear. Use the actual camera yaw to catch single-frame
        // jumps that a test of the player's screen position would miss.
        for(const target of [0,roseLane]){
          startRace();state='playing';opponents.length=0;
          player.z=(divide-42)*SEGMENT_LENGTH;
          player.x=target===0?.61:-.61;
          player.normalSpeed=player.speed=player.maxSpeed;
          let lastYaw=getWorldRaceCamera(course).yaw, peakTurn=0, selected, contacts=0, boostedAtFork=false;
          while(player.z<(pier+12)*SEGMENT_LENGTH && raceElapsed<21000){
            const i=player.z/SEGMENT_LENGTH;
            const aim=i<join?target:target===0?-.32:.32;
            keys.left=player.x>aim+.024;keys.right=player.x<aim-.024;
            if((i<divide-37 || (i>quay-6 && i<quay))&&!player.isBoosting){
              player.boosts=1;keys.boost=true;
            }
            advanceRaceStep(dt);
            if(player.ducalRoute)selected=player.ducalRoute;
            if(i>=divide && i<palaceUp)boostedAtFork ||= player.isBoosting;
            const yaw=getWorldRaceCamera(course).yaw,delta=yaw-lastYaw;
            peakTurn=Math.max(peakTurn,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/dt);
            lastYaw=yaw;
            if(player.wallContactSide)contacts++;
          }
          record('turbo-approach-'+(target?'roses':'gallery'),selected===(target?'roses':'gallery') &&
            boostedAtFork && contacts===0 && player.z>pier*SEGMENT_LENGTH && peakTurn<1.6,
            {selected,boostedAtFork,contacts,peakDegreesPerSecond:peakTurn*180/Math.PI});
        }
        // Both directions stay open until the *visible* nose. Start steering
        // inside the former lockout zone and cross it at full clean speed.
        const split = VENICE_SPLIT / course.halfWidth;
        const tip=veniceDivider(course,divide);
        const point=coasterOffset(tip.road,tip.galleryEdge),other=coasterOffset(tip.garden,tip.roseEdge);
        const before=getRoadLimits((divide-.001)*SEGMENT_LENGTH,player);
        record('unbroken-gravel-until-the-hedge',point.every((x,j)=>Math.abs(x-other[j])<.001) &&
          Math.abs(tip.galleryEdge-VENICE_SPLIT)<.001 && before.left>.74 && before.right>.74,{point,other,before});
        for (const target of [0,roseLane]) {
          startRace(); state='playing'; opponents.length=0;
          player.z=(divide-5.5)*SEGMENT_LENGTH;
          player.x=split+(target?-.17:.17);
          player.cleanSpeedBonus=.2;
          const speed=player.speed=player.normalSpeed=player.maxSpeed*1.2;
          let selected, early=false, minSpeed=speed, hits=0;
          while(player.z<(palaceUp+5)*SEGMENT_LENGTH && raceElapsed<1800){
            keys.left=player.x>target+.025; keys.right=player.x<target-.025; keys.boost=false;
            advanceRaceStep(dt);
            if(player.ducalRoute){
              selected=player.ducalRoute;
              if(player.z<divide*SEGMENT_LENGTH)early=true;
            }
            minSpeed=Math.min(minSpeed,player.speed);
            if(player.wallContactSide)hits++;
          }
          record('late-choice-'+(target?'roses':'gallery'),selected===(target?'roses':'gallery')&&
            !early&&!hits&&minSpeed>=speed-.01,{selected,early,hits,minSpeed,speed});
          player.z=(divide+6)*SEGMENT_LENGTH;
          player.x=split;
          const bonus=player.cleanSpeedBonus,prior=player.speed;
          applyRoadContact(dt,target?-3:3);
          record('soft-hedge-'+selected,!player.wallContactSide&&player.speed===prior&&player.cleanSpeedBonus===bonus&&
            (target?player.x>split:player.x<split),{x:player.x,bonus,speed:player.speed});
        }
        // Check the whole canvas of the landscape, including space for the gilt frame.
        const pictures=[...course.pictureMounts].filter(([,key])=>key==='mocenigo')
          .flatMap(([mark])=>mark.panels).filter(panel=>Math.abs(panel.point[0]-DUCAL_WEST)<1);
        const ends=pictures.flatMap(panel=>panel.far.map(vertex=>vertex[2]));
        record('right-hand-exit-painting-clears-portal',ends.length>0&&Math.min(...ends)>98+DUCAL_PORTAL_HALF+.4&&
          Math.max(...ends)<DUCAL_NORTH-.4,[Math.min(...ends),Math.max(...ends)]);
        for(const turbo of [false,true]){
          startRace(); state='playing'; opponents.length=0;
          player.z=(flood-18)*SEGMENT_LENGTH;
          player.x=0; player.cleanSpeedBonus=.2; player.boosts=1;
          const speed=player.normalSpeed=player.speed=player.maxSpeed*1.2;
          let yaw=getWorldRaceCamera(course).yaw, peak=0, minSpeed=speed, wet=false, boosted=false, hits=0;
          while(player.z<(dry+8)*SEGMENT_LENGTH && raceElapsed<15000){
            keys.left=player.x>.025; keys.right=player.x<-.025; keys.boost=turbo;
            advanceRaceStep(dt);
            const next=getWorldRaceCamera(course).yaw, delta=next-yaw;
            peak=Math.max(peak,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/dt);
            yaw=next;
            if(acquaSpray(player)>0){wet=true;boosted ||= player.isBoosting;}
            minSpeed=Math.min(minSpeed,player.speed);
            hits+=!!player.wallContactSide;
          }
          record('piazza-speed-and-camera-'+(turbo?'turbo':'normal'),player.z>dry*SEGMENT_LENGTH&&wet&&
            boosted===turbo&&minSpeed>=speed-.01&&!hits&&peak<1.6&&!acquaSpray(player),
            {wet,boosted,hits,minSpeed,speed,peakDegreesPerSecond:peak*180/Math.PI});
        }
        // Identical local x and race progress must not cause contact through a wall.
        startRace();state='playing';opponents.length=1;
        const rival=opponents[0];
        player.ducalRoute='gallery';rival.ducalRoute='roses';
        player.x=rival.x=0;player.z=(windowSill+38)*SEGMENT_LENGTH;
        rival.z=player.z+20;rival.lap=player.lap;
        const prior=player.z;
        checkOpponentCollision({x:0,z:prior},[{x:0,z:rival.z}],dt);
        record('no-contact-between-garden-and-gallery',player.z===prior && !rival.contactAxis,rival.contactAxis);
        return checks;
      }, fallback);
      checks.push({ name: 'three-laps-in-course-details', pass: format === '3 LAPS', actual: format });
      checks.push({ name: 'four-by-three-course-art', pass: art[0] === 768 && art[1] === 576, actual: art });
      for (const check of checks) results.push({ ...check, name: (fallback ? 'canvas-' : 'race-') + check.name });
      results.push({ name: 'venice-browser-errors-' + fallback, pass: errors.length === 0, actual: errors });
    } finally {
      await page.close();
    }
  }
  return results;
};
