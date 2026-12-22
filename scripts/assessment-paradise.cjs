// First-lap race integration, visible landmarks, approach-triggered landing and
// immutable scenery textures. Does not modify the production game state file.
module.exports=async function assessParadise(browser,baseUrl,output){
 const fs=require('node:fs'),path=require('node:path'),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.addInitScript(()=>{window.__nativeRAF=requestAnimationFrame.bind(window);requestAnimationFrame=()=>0;});
  await page.goto(baseUrl);await page.evaluate(()=>document.fonts.ready);
  const result=await page.evaluate(()=>{
   selectLevel(7);startRace();state='playing';opponents=[];
   for(const id of['introScreen','overlay','cntNum'])document.getElementById(id).style.display='none';
   const checks=[],shots=[],record=(name,pass,actual)=>checks.push({name,pass,actual});
   const land=segments.filter(s=>!s.isBridge),bridge=segments.filter(s=>s.isBridge);
   record('five-islands-and-five-bridges',land.length===2950&&bridge.length===850&&new Set(land.map(s=>Math.floor(s.index/PARADISE_STRIDE))).size===5,{land:land.length,bridges:bridge.length});
   record('four-open-bolts-three-closures-two-passes',segments.filter(s=>s.lightning).length===9&&segments.filter(s=>s.lightning?.x<0).length===2&&segments.filter(s=>s.barrier).length===3&&segments.filter(s=>s.pylon).length===18,{bolts:[...PARADISE_BOLTS]});
   const end=segments.at(-1);record('loop-closes-at-same-height-and-slope',Math.abs(end.worldY+end.hillDelta)<1e-8&&Math.abs(end.curve)<1e-5&&Math.abs(end.hillDelta)<1e-5,{});
   // Drive with actual acceleration and steering. No position/speed overrides.
   // Capture both canvases in the same animation tick, before WebGL swaps.
   const scene=document.createElement('canvas');scene.width=W;scene.height=H;
   const pixels=scene.getContext('2d',{willReadFrequently:true});
   const composite=()=>{
     pixels.drawImage(C,0,0);
     const surface=document.getElementById('worldScene');
     if(surface&&!surface.hidden)pixels.drawImage(surface,0,0);
     return scene;
   };
   const course=activeWorldCourse(),frames=course.frames;
   const step=frames.slice(1).map((f,i)=>Math.hypot(f.point[0]-frames[i].point[0],f.point[2]-frames[i].point[2]));
   const delta=frames.slice(1).map((f,i)=>Math.hypot(...f.right.map((v,k)=>v-frames[i].right[k])));
   record('continuous-closed-3d-road',isWorldCourse()&&course===paradiseCourse&&frames[0]===frames.at(-1)&&
     step.every(d=>Math.abs(d-course.metresPerSegment)<.00001)&&Math.max(...delta)<.02,
     {lastStep:step.at(-1),maxTangentChange:Math.max(...delta)});
   let planeContact=null;
   const times=[0,0],islands=[0,0,0,0,0],planeSamples=[],diveVisibility=[];let lastLap=false,hideDive=false;
   const paintLife=drawParadiseLife;drawParadiseLife=s=>{if(!hideDive||s.item.kind!=='diving_rock')paintLife(s);};
   for(let f=0;f<12000&&!player.finished;f++){
    const home=paradiseRoadScale(player.z/150)*.25;keys.left=player.x>home+.025;keys.right=player.x<home-.025;
    const i=Math.floor(player.z/150),onBridge=i%PARADISE_STRIDE>=PARADISE_LAND;times[onBridge?1:0]+=1/60;
    if(!onBridge)islands[Math.floor(i/PARADISE_STRIDE)]+=1/60;
    advanceRaceStep(1/60);lastLap||=lastLapElapsed!==null;
    const diveAge=paradiseDiveStart===null?-1:(raceElapsed-paradiseDiveStart)/1000;
    if(diveAge>=.55&&diveAge<2.4&&f%6===0){
      hideDive=false;render(raceElapsed);composite();const image=pixels.getImageData(0,0,W,H).data,shot=composite().toDataURL();
      hideDive=true;render(raceElapsed);composite();const baseline=pixels.getImageData(0,0,W,H).data;hideDive=false;
      let changed=0;for(let i=0;i<image.length;i+=4)if(Math.max(Math.abs(image[i]-baseline[i]),Math.abs(image[i+1]-baseline[i+1]),Math.abs(image[i+2]-baseline[i+2]))>10)changed++;
      diveVisibility.push({age:diveAge,changed});
      if(changed>20&&diveAge>1.1&&diveAge<1.3)shots.push({name:'visible-cliff-dive',image:shot});
      if(changed>20&&diveAge>2.1&&diveAge<2.35)shots.push({name:'visible-dive-splash',image:shot});
    }
    if(paradisePlane?.landed&&!planeContact){
      const o=paradisePlane,q=islandAt(course,PARADISE_PLANE_SEGMENT),cam=getWorldRaceCamera(course);
      const project=dx=>cam.screen(cam.view(q(o.x+dx,.26,o.z)));
      const [x,y]=project(0);
      planeContact={x,y,width:Math.min(W,project(19)[0])-Math.max(0,project(-19)[0]),height:o.height};
      render(raceElapsed);shots.push({name:'constellation-touchdown',image:composite().toDataURL()});}
    if(f%15===0&&paradisePlane)planeSamples.push({segment:player.z/150,...paradisePlane});
   }
   drawParadiseLife=paintLife;
   const flight=diveVisibility.filter(s=>s.age<1.75),splash=diveVisibility.filter(s=>s.age>=1.8);
   record('cliff-dive-survives-foreground-occlusion',flight.filter(s=>s.changed>15).length>=6,{flight});
   record('dive-splash-is-visible-after-road-and-rails',splash.filter(s=>s.changed>10).length>=3,{splash});
   record('constellation-touchdown-visible-on-runway',planeContact&&planeContact.width>80&&planeContact.height===0&&planeContact.y>H*.4&&planeContact.y<H*.75,planeContact);
   record('island-trip-takes-about-135-seconds',player.finished&&raceElapsed>=130000&&raceElapsed<=140000,{seconds:raceElapsed/1000,times,islands});
   record('one-lap-finish-without-last-lap-banner',raceTimingPosition(player)>=raceFinishDistance()&&
     raceLapCount()===1&&lastTimedLap===1&&player.finishTime>0&&!lastLap,{lap:lastTimedLap,finish:player.finishTime,lastLap});
   const crossing=planeSamples.find(p=>p.x>=0),landing=planeSamples.find(p=>p.landed);
   record('constellation-crosses-then-lands-beside-driver',crossing&&landing&&crossing.segment<landing.segment&&landing.segment<PARADISE_PLANE_SEGMENT+77&&crossing.height>0&&landing.height===0&&landing.x>2.8,{crossing,landing});
   selectLevel(7);startRace();state='playing';
   record('restart-resets-approach-event',paradisePlane===null&&paradiseDiveStart===null,{});
   player.z=(PARADISE_PLANE_SEGMENT-80)*150;updateParadisePlane(1/60);const pose=paradisePlane;
   render(3000);render(9000);record('rendering-does-not-advance-plane-while-paused',JSON.stringify(pose)===JSON.stringify(paradisePlane),{});
   selectLevel(7);startRace();state='playing';opponents=[];
   player.z=(PARADISE_PLANE_SEGMENT-92)*150;player.speed=4320;player.cleanSpeedBonus=.2;player.boosts=3;resetNormalPace(player);
   let fastCrossing=null,fastLanding=null;
   for(let f=0;f<1000&&player.z<(PARADISE_PLANE_SEGMENT+81)*150;f++){
    keys.boost=!player.isBoosting;keys.left=keys.right=false;advanceRaceStep(1/120);
    const p=paradisePlane;if(p&&p.x>=0&&!fastCrossing)fastCrossing=player.z/150;
    if(p?.landed&&!fastLanding)fastLanding=player.z/150;
   }
   record('late-turbo-still-sees-crossing-and-touchdown',fastCrossing>PARADISE_PLANE_SEGMENT-92&&fastLanding>fastCrossing&&fastLanding<PARADISE_PLANE_SEGMENT+77,{fastCrossing,fastLanding});
   player.isBoosting=false;player.boostTimer=0;keys.boost=false;
   // The bow seen from the mountain is the same world point passed later.
   // Check its actual screen projection alongside the road leading to it.
   const poseAt=index=>{
     player.z=index*150;player.x=.33;player.pitch=0;player.fovOffset=0;player.lap=1;player.finished=false;
     curveCamera.look=0;for(let j=0;j<70;j++)updateCurveCamera(1/60);
     updateParadisePlane();render(4000);composite();return getWorldRaceCamera(course);
   };
   const views=[['havana',2],['flags',171],['monkey-vine',886],['waterfall',1019],['arch',1047],
     ['summit',1156],['lookout',1320],['cruiser',1690],['airport',2360],['flyover',2534],
     ['hotel',3197],['finish',3748]];
   for(const [name,index] of views){
     const cam=poseAt(index);
     const v=cam.view(course.bow),[x,y]=cam.screen(v);
     if(name==='lookout'||name==='cruiser')record('world-bow-visible-'+name,v.z>0&&x>0&&x<W&&y>H*.22&&y<H*.66,{x,y,depth:v.z});
     if(name==='summit')record('lookout-high-above-causeway',cam.eye[1]>88&&frames[1660].point[1]<3,{height:cam.eye[1]});
     const car=cam.screen(cam.view(coasterOffset(cam.car,player.x*course.halfWidth,.11)));
     const pose=getPlayerRenderPose();
     record('tyres-stay-anchored-'+name,Math.abs(car[0]-pose.x)<.01&&Math.abs(car[1]-pose.y)<.01,{car,pose:[pose.x,pose.y]});
     shots.push({name,image:scene.toDataURL()});
   }
   // The nearby volleyball animation advances with race time, not render time.
   player.z=2412.3*150;player.x=0;player.pitch=0;curveCamera.look=0;
   for(let j=0;j<60;j++)updateCurveCamera(1/60);
   const sample=()=>{composite();const data=pixels.getImageData(0,Math.floor(H*.4),W,Math.floor(H*.3)).data;let hash=2166136261;for(let i=0;i<data.length;i++)hash=Math.imul(hash^data[i],16777619);return hash;};
   raceElapsed=1000;render(4000);const first=sample();render(4000);const paused=sample();
   raceElapsed=2000;render(4000);const animated=sample();
   record('beach-animation-uses-simulation-time',first===paused&&first!==animated,{first,paused,animated});
   // Verify the visible wheel and impact pool, not only the scene clock.
   for(const kind of['ferry','waterfall','diving_rock','quay_crane','boat_shed','fish_market']){
    const sc=kind==='ferry'?.45:kind==='boat_shed'?.5:.7,x=W/2,y=H*.8;
    const sprite={item:{kind},variant:0,x,y,sc,depth:30,clipY:H};
    if(kind==='diving_rock')paradiseDiveStart=0;
    const region=kind==='ferry'?[-5,-105,124,126]:kind==='diving_rock'?[-180,-200,220,220]:kind==='quay_crane'?[-180,-230,150,230]:kind==='boat_shed'?[-100,-80,200,80]:kind==='fish_market'?[-130,-60,260,60]:[-100,-55,200,55];
    const imageAt=time=>{
      raceElapsed=time;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle='#278caa';ctx.fillRect(0,0,W,H);
      const art=getParadiseArt(kind);drawIslandActor({...sprite,opacity:1,art,size:art.w,scaleX:sc,approach:30});
      const data=ctx.getImageData(Math.floor(x+region[0]*sc),Math.floor(y+region[1]*sc),Math.ceil(region[2]*sc),Math.ceil(region[3]*sc)).data;
      let hash=2166136261;for(let i=0;i<data.length;i++)hash=Math.imul(hash^data[i],16777619);
      ctx.restore();return hash;
    };
    const first=imageAt(1000),paused=imageAt(1000),moving=imageAt(1500);
    record(kind+'-detail-moves-and-freezes-with-simulation',first===paused&&first!==moving,{first,paused,moving});
    shots.push({name:kind+'-detail',image:C.toDataURL()});
   }
   // All three gates have a clean bypass and allow a late lane change
   // even with a running boost. Exercise actual pickups and sweep contacts.
   for(const gate of PARADISE_GATES)for(const route of ['safe','collect','turbo']){
     startRace();state='playing';opponents=[];paradiseTraffic=[];
     player.z=(gate-52)*150;player.x=.26;player.speed=4320;player.cleanSpeedBonus=.2;resetNormalPace(player);
     if(route==='turbo')player.boosts=1;
     let ok=true,boosted=false;
     for(let step=0;step<600&&racePosition(player)/150<gate+35;step++){
       const d=gate-racePosition(player)/150;
       const x=route!=='safe'&&d>=-7?.92:.26;
       keys.left=player.x>x+.018;keys.right=player.x<x-.018;keys.boost=route==='turbo'&&d<14&&d>12;
       advanceRaceStep(1/120);
       ok&&=!player.isSparking&&player.collisionCooldown<=0;
       if(d>=0&&racePosition(player)>=gate*150)boosted=player.isBoosting;
     }
     const picked=raceScore.pickups===1;
     const cones=segments.slice(gate-15,gate+9).filter(s=>s.pylon&&s.pylon.active).length;
     record('closure-'+gate+'-'+route,ok&&picked===(route!=='safe')&&cones===6&&racePosition(player)/150>=gate+35&&(route!=='turbo'||boosted),{cones,ok,picked,boosted});
   }
   // Follow the full pickup line against independently moving traffic.
   // Starting at each bolt in isolation would miss a poorly timed meeting.
   for(const strategy of ['when-full','immediate']){
     startRace();state='playing';opponents=[];
     const targets=[...PARADISE_BOLTS].sort(([a],[b])=>a-b);
     let next=0,clean=true,returned=0;
     for(let step=0;step<20500&&!player.finished;step++){
       const here=racePosition(player)/SEGMENT_LENGTH;
       if(next<targets.length&&here>targets[next][0]+1)next++;
       const bolt=targets[next],approach=bolt&&bolt[0]-here<42;
       const leaving=next&&here-targets[next-1][0]<33;
       const x=approach?bolt[1]:.30;
       keys.left=player.x>x+.023;keys.right=player.x<x-.023;
       // The three-slot rack cannot accept a fourth pickup until one is spent.
       keys.boost=!approach&&!leaving&&player.boosts>=(strategy==='immediate'?1:3);
       advanceRaceStep(1/120);
       clean&&=!player.isSparking&&player.collisionCooldown<=0;
       if(returned<PARADISE_PASSES.length&&here>PARADISE_PASSES[returned]+30&&here<PARADISE_PASSES[returned]+33&&player.x>.18)returned++;
     }
     const hits=paradiseTraffic.filter(c=>c.hits.has(player)).length;
     record('all-nine-pickups-in-traffic-'+strategy,player.finished&&clean&&hits===0&&raceScore.pickups===9&&returned===2,
       {clean,hits,returned,picked:raceScore.pickups,elapsed:player.finishTime});
     keys.left=keys.right=keys.boost=false;
   }
   // Both carriageways pass through the new arch. The pillars stop offroad cars.
   for(const [name,index]of[['rock-aperture',PARADISE_ARCH_SEGMENT],['airport-gate',PARADISE_GATE_SEGMENT]]){
    const passes=[];
    for(const lane of[-.75,-.25,.25,.75].map(x=>x*paradiseRoadScale(index))){
     selectLevel(7);startRace();state='playing';opponents=[];paradiseTraffic=[];
     player.z=(index-30)*150;player.x=lane;player.speed=4320;player.cleanSpeedBonus=.2;resetNormalPace(player);
     let minimum=4320,steps=0;
     while(player.z<(index+10)*150&&steps++<500){
       keys.left=player.x>lane+.025;keys.right=player.x<lane-.025;
       advanceRaceStep(1/120);minimum=Math.min(minimum,player.speed);
     }
     passes.push({lane,minimum,passed:player.z>(index+10)*150});
    }
    record('all-four-lanes-drive-through-'+name,passes.every(p=>p.passed&&p.minimum>4300),{passes});
   }
   selectLevel(7);startRace();state='playing';
   const archContacts=[];
   for(const car of[player,...opponents])for(const side of[-1,1]){
    car.z=PARADISE_ARCH_SEGMENT*150;car.x=side*1.7;car.speed=3600;car.wallHitCooldown=0;car.wallContactSide=0;
    applyRoadContact(1/60,side*2,car);archContacts.push({x:car.x,speed:car.speed});
   }
   record('arch-supports-bound-offroad-travel',archContacts.every(c=>Math.abs(c.x)<1.3&&c.speed<3600),{archContacts});
   // Sample unmarked central asphalt, away from car and lane markings.
   player.z=1680.3*150;player.x=0;player.pitch=0;curveCamera.look=0;opponents=[];render(4000);
   composite();const colors=[];for(let y=505;y<600;y++)colors.push([...pixels.getImageData(W/2,y,1,1).data].slice(0,3));
   const jumps=colors.slice(1).map((c,i)=>Math.max(...c.map((v,k)=>Math.abs(v-colors[i][k]))));
   record('no-horizontal-asphalt-seams',Math.max(...jumps)<5,{largestRowJump:Math.max(...jumps)});
   const sheets=new Set([...paradiseArt.values()].map(a=>a.canvas).concat(course.decals.map(d=>d.image)));
   let writes=0;const original={},proto=CanvasRenderingContext2D.prototype;
   for(const name of['fill','stroke','fillRect','clearRect','drawImage']){original[name]=proto[name];proto[name]=function(...args){if(sheets.has(this.canvas))writes++;return original[name].apply(this,args);};}
   try{for(let f=0;f<50;f++){player.z=(f*75+.3)*150;player.pitch=segments[Math.floor(player.z/150)].hillDelta;render(5000+f*16);}}finally{for(const name of Object.keys(original))proto[name]=original[name];}
   const bytes=[...sheets].reduce((n,a)=>n+a.width*a.height*4,0);
   record('scenery-cache-stays-immutable-and-under-fourteen-mib',writes===0&&bytes<14*1048576,{writes,MiB:bytes/1048576,tiles:paradiseArt.size});
   const limits=getRoadLimits(608*150);record('bridge-parapets-stop-player-and-opponents',Math.abs(limits.left-(paradiseRoadScale(608)-(WORLD_CAR_WIDTH*.5+.09)/PARADISE_HALF))<1e-8&&limits.right===limits.left,{limits});
   const contacts=[];
   for(const car of[player,...opponents]){car.z=608*150;car.x=1.5;car.speed=3600;car.wallHitCooldown=0;car.wallContactSide=0;applyRoadContact(1/60,2,car);contacts.push({x:car.x,speed:car.speed});}
   record('physical-contact-cannot-cross-parapet',contacts.every(c=>Math.abs(c.x-limits.right)<1e-8&&c.speed<3600),{contacts});
   // Full field: same AI, contact model, finish timestamps and menu return.
   let seed=1989;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   selectLevel(7);startRace();state='playing';let steps=0;
   for(;steps<24000&&(!player.finished||opponents.some(c=>c.finishTime==null));steps++){
    const ahead=opponents.filter(c=>!racerFinished(c)&&c.z>player.z&&c.z-player.z<2400).sort((a,b)=>a.z-b.z)[0];
    const twoWay=paradiseLaneBlend(player.z),normal=ahead?(ahead.x>.05?-.6:.6):0;
    const target=normal*(1-twoWay)+(ahead?(ahead.x>.65?1/3:1):1/3)*twoWay;
    const visibleX=getPlayerCollisionX();keys.left=visibleX>target+.045;keys.right=visibleX<target-.045;advanceRaceStep(1/120);
   }
   // The front axle crosses the stripe a few steps before the camera wraps.
   for(let i=0;i<100&&player.finished&&player.lap===1;i++)advanceRaceStep(1/120);
   clearTimeout(resultTimer);resultTimer=null;updateHUD(0);
   record('six-racers-finish-single-lap-with-real-times',[player,...opponents].every(c=>c.finishTime>0&&c.lap>=2),{seconds:raceElapsed/1000,times:getRaceStandings().map(c=>({name:c.driverTag,time:c.finishTime}))});
   state='result';renderScoreboard();record('scoreboard-has-six-times-and-correct-level',document.querySelectorAll('.results-table tbody tr').length===6&&document.querySelector('.result-course').textContent==='PARADISE CIRCUIT',{});
   document.getElementById('continueBtn').click();record('continue-returns-to-level-selection',state==='intro'&&!!document.getElementById('lvl7Btn')&&!document.getElementById('startBtn'),{});
   for(const level of LEVELS){
    selectLevel(level.id);
    const expectedLaps=[5,7,8,9,10,13,19].includes(level.id)?1:[11,12,16].includes(level.id)?2:3;
    record('lap-count-level-'+level.id,raceLapCount()===expectedLaps,{laps:raceLapCount()});
   }
   return{checks,shots};
  });
  for(const shot of result.shots)fs.writeFileSync(path.join(output,`paradise-${shot.name}.png`),Buffer.from(shot.image.split(',')[1],'base64'));
  return result.checks.map(c=>({...c,errors,pass:c.pass&&!errors.length}));
 }finally{await page.close();}
};
