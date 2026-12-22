// Shared traffic/road physics, real controls around the complete circuit, and
// front-car art projected at the same footprint as the contact model.
module.exports=async function(browser,baseUrl,output){
 const fs=require('node:fs'),path=require('node:path'),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;});await page.goto(baseUrl);await page.evaluate(()=>document.fonts.ready);
  const result=await page.evaluate(()=>{
   const checks=[],shots=[],record=(name,pass,actual)=>checks.push({name,pass,actual});
   const start=()=>{selectLevel(7);startRace();state='playing';for(const id of['introScreen','overlay','cntNum'])document.getElementById(id).style.display='none';};
   // Capture both canvases in the same animation tick, before WebGL swaps.
   const scene=document.createElement('canvas');scene.width=W;scene.height=H;
   const pixels=scene.getContext('2d',{willReadFrequently:true});
   const composite=()=>{
     pixels.drawImage(C,0,0);
     const surface=document.getElementById('worldScene');
     if(surface&&!surface.hidden)pixels.drawImage(surface,0,0);
     return scene;
   };
   start();
   const visible=new Map();
   for(const lane of[1/3,1]){
    start();opponents=[];visible.clear();let minimum=4320;
    const land=[0,0,0,0,0],bridges=[0,0,0,0,0],met=new Set(),saved=new Set();
    for(let f=0;f<20500&&!player.finished;f++){
      // Follow each legal line as the carriageway narrows. Test the outside
      // lane with the intended dive past the signed maintenance closures.
      const here=racePosition(player)/SEGMENT_LENGTH;
      const taper=PARADISE_GATES.some(i=>here>i-42&&here<i+35);
      const target=(taper?1/3:lane)*.75*paradiseRoadScale(here);
      const x=player.x;keys.left=x>target+.025;keys.right=x<target-.025;
      advanceRaceStep(1/120);if(raceElapsed>16000)minimum=Math.min(minimum,player.speed);
      for(const c of paradiseTraffic)if(!met.has(c.id)&&c.z<racePosition(player)){
        met.add(c.id);const island=Math.floor(player.z/150/PARADISE_STRIDE);
        (player.z/150%PARADISE_STRIDE<PARADISE_LAND?land:bridges)[island]++;
      }
      // At least 1.8 s ahead, the car must actually clear the crest and
      // occupy pixels in the final depth-tested image on both legal lines.
      if(f%6===0)for(const car of paradiseTraffic){
        const lead=(car.z-racePosition(player))/(player.speed+car.speed);
        if(visible.has(car.id)||lead>2.04||lead<1.80)continue;
        render(raceElapsed);composite();
        const withCar=pixels.getImageData(0,0,W,H).data;
        car.departed=true;render(raceElapsed);composite();car.departed=false;
        const without=pixels.getImageData(0,0,W,H).data;
        let area=0;
        for(let j=0;j<without.length;j+=4)if(Math.abs(withCar[j]-without[j])+Math.abs(withCar[j+1]-without[j+1])+Math.abs(withCar[j+2]-without[j+2])>54)area++;
        if(area>=10)visible.set(car.id,lead);
      }
      const island=Math.floor(player.z/150/PARADISE_STRIDE),local=player.z/150%PARADISE_STRIDE;
      if(lane===1/3&&local>175&&!saved.has(island)){render(raceElapsed);saved.add(island);shots.push({name:'traffic-island-'+island,image:composite().toDataURL()});}
    }
    clearTimeout(resultTimer);resultTimer=null;
    const hits=paradiseTraffic.reduce((n,c)=>n+c.hits.size,0);
    record('legal-lane-'+lane+'-retains-speed-for-complete-lap',minimum>4300&&hits===0&&player.finished,{minimum,hits,seconds:raceElapsed/1000});
    record('oncoming-sightlines-lane-'+lane,visible.size===paradiseTraffic.length&&Math.min(...visible.values())>1.8,{count:visible.size,missing:paradiseTraffic.filter(v=>!visible.has(v.id)).map(v=>v.id),leadSeconds:[...visible.values()]});
    if(lane===1/3)record('traffic-meets-driver-on-every-island-and-bridge',land.every(n=>n>0)&&bridges.every(n=>n>0),{land,bridges,met:met.size});
   }
   start();const geometry=[];
   for(let island=0;island<5;island++)for(const local of[175,302,435,642]){
    const index=island*PARADISE_STRIDE+local,width=paradiseRoadScale(index),limit=getRoadLimits(index*150),soft=roadSoftLimit(index*150);
    geometry.push({index,width,limit,soft});
   }
   record('four-lane-road-and-limits-for-all-islands-and-bridges',geometry.some(g=>g.width<1.17)&&geometry.every(g=>g.width>=1.12&&g.width<=4/3&&g.limit.right>.75*g.width&&g.limit.left===g.limit.right&&g.soft>g.limit.right&&g.soft<g.width),{geometry});
   record('start-grid-clear-on-own-carriageway',player.x>0&&opponents.every(c=>c.x>0&&Math.abs(racePosition(c)-racePosition(player))>COLLISION_Z_RANGE),{});
   // Deliberately cross the entire longitudinal contact box in one step.
   const impact=(rival,edge,options={})=>{
    start();paradiseTrafficActive=true;
    const car=rival?opponents[0]:player;opponents=rival?[car]:[];
    car.z=1700*150;car.x=-1/3;car.speed=options.speed??4320;car.normalSpeed=car.speed;car.normalBaseSpeed=3600;car.cleanSpeedBonus=.2;car.finished=false;
    car.isBoosting=options.boost??true;car.boostTimer=car.isBoosting?1:0;
    car.isChevronBoosting=!!options.chevron;car.chevronBoostTimer=options.chevron?1:0;car.turboRecovery=true;
    if(rival)player.z=1400*150;
    const x=rival?car.x:getPlayerCollisionX(),z=racePosition(car),traffic=paradiseTraffic[0];
    const width=getCarCollisionHalfWidth(car)+getCarCollisionHalfWidth(traffic);
    traffic.x=traffic.previousX=x+width*edge;traffic.previousZ=z+(options.escalate?115:145);traffic.z=z+(options.escalate?55:-145);paradiseTraffic=[traffic];
    const p0={x:player.x,collisionX:getPlayerCollisionX(),z:racePosition(player)},o0=rival?[{x:car.x,z:racePosition(car)}]:[];
    checkParadiseTrafficContacts(p0,o0);const firstSpeed=car.speed;
    if(options.escalate){traffic.previousZ=z+55;traffic.z=z-5;traffic.previousX=traffic.x;traffic.x=x+width*.6;checkParadiseTrafficContacts(p0,o0);}
    const speed=car.speed;checkParadiseTrafficContacts(p0,o0);updateHUD(0);
    return{speed,firstSpeed,kmh:speed*335/3600,afterRepeat:car.speed,normalSpeed:car.normalSpeed,hits:traffic.hits.size,
      boost:car.isBoosting,chevron:car.isChevronBoosting,turboRecovery:car.turboRecovery,cleanBonus:car.cleanSpeedBonus,
      boostTimer:car.boostTimer,chevronTimer:car.chevronBoostTimer,hud:rival?null:document.getElementById('spdVal').textContent};
   };
   const front=impact(false,0),graze=impact(false,.95),opponent=impact(true,0);
   record('frontal-hit-caps-speed-at-60-kmh',front.hits===1&&Math.abs(front.kmh-60)<1e-8&&front.hud==='60'&&front.afterRepeat===front.speed,front);
   record('frontal-hit-clears-turbo-and-normal-speed-recovery',!front.boost&&!front.chevron&&!front.turboRecovery&&front.boostTimer===0&&front.chevronTimer===0&&front.normalSpeed===front.speed&&front.cleanBonus===0,front);
   record('grazing-impact-is-much-milder',graze.speed>3900&&graze.speed>front.speed&&graze.boost,graze);
   record('same-impact-cost-for-rival-and-player',Math.abs(front.speed-opponent.speed)<.01&&opponent.hits===1,{front,opponent});
   const normal=impact(false,0,{speed:3600,boost:false}),turbo=impact(false,0,{speed:5940}),chevron=impact(false,0,{speed:8316,chevron:true});
   record('same-60-kmh-cap-from-normal-and-turbo-speeds',[normal,turbo,chevron].every(r=>Math.abs(r.kmh-60)<1e-8&&!r.boost&&!r.chevron&&r.normalSpeed===r.speed),{normal,turbo,chevron});
   const offset=impact(false,.6),escalated=impact(false,.95,{escalate:true}),slow=impact(false,0,{speed:40*3600/335,boost:false});
   record('offset-frontal-impact-also-caps-speed',Math.abs(offset.kmh-60)<1e-8,offset);
   record('initial-graze-cannot-shield-later-frontal-hit',escalated.firstSpeed>3900&&Math.abs(escalated.kmh-60)<1e-8&&escalated.hits===1,escalated);
   record('head-on-does-not-accelerate-already-slower-car',slow.kmh<40.000001&&slow.kmh>39.99999,slow);
   // A real encounter through the normal simulation and steering, not only
   // a direct contact fixture. Observe the HUD at impact and the next step.
   start();opponents=[];paradiseTraffic=paradiseTraffic.slice(0,1);
   player.z=20*150;player.speed=4320;player.cleanSpeedBonus=.2;resetNormalPace(player);
   let driven=null;
   for(let f=0;f<1400&&!driven;f++){
    const x=getPlayerCollisionX();keys.left=x>-1/3+.025;keys.right=x<-1/3-.025;advanceRaceStep(1/120);
    if(paradiseTraffic[0].frontalHits.has(player)){
      updateHUD(0);render(raceElapsed);shots.push({name:'head-on-60-kmh',image:composite().toDataURL()});
      const hud=document.getElementById('spdVal').textContent,speed=player.speed,normal=player.normalSpeed;
      advanceRaceStep(1/120);driven={hud,kmh:speed*335/3600,normal,nextKmh:player.speed*335/3600};
    }
   }
   record('driven-head-on-shows-60-and-recovers-from-that-speed',driven&&driven.hud==='60'&&Math.abs(driven.kmh-60)<1e-8&&driven.normal<650&&driven.nextKmh>60&&driven.nextKmh<65,driven);
   start();paradiseTrafficActive=true;const car=opponents[0];car.z=1700*150;car.x=-1/3;car.targetX=-1/3;car.speed=4300;car.laneHold=0;
   paradiseTraffic=paradiseTraffic.slice(0,1);const incoming=paradiseTraffic[0];incoming.z=racePosition(car)+8000;incoming.x=-1/3;incoming.lane=-1/3;
   const road=roadPreview(car,car.profile),snapshot=raceSnapshot();
   const dangerous=evaluateRaceLane(car,-1/3,snapshot,road),safe=evaluateRaceLane(car,1,snapshot,road);planOpponent(car,snapshot);
   record('rivals-plan-away-from-oncoming-lane',safe.score>dangerous.score+10&&car.targetX>.1,{dangerous:dangerous.score,safe:safe.score,target:car.targetX});
   // Two rivals abreast: actually steer left, pass with one turbo, return right.
   start();paradiseTraffic=[];paradiseTrafficActive=true;opponents=opponents.slice(0,2);
   player.z=1670*150;player.x=1/3;player.speed=4320;player.cleanSpeedBonus=.2;player.boosts=1;resetNormalPace(player);
   for(let i=0;i<2;i++){const o=opponents[i];o.z=player.z+2200+i*70;o.x=o.targetX=i===0?1/3:1;o.speed=3600;resetNormalPace(o);}
   let wentLeft=false,returned=false,used=false;
   for(let f=0;f<2200&&!returned;f++){
    const passed=opponents.every(o=>racePosition(player)>racePosition(o)+350),target=passed?1/3:-.85;
    keys.left=player.x>target+.025;keys.right=player.x<target-.025;
    if(player.x<-.5&&!used){keys.boost=true;used=true;}
    advanceRaceStep(1/120);wentLeft||=getPlayerCollisionX()<-.4;
    returned=passed&&player.x>.25;
   }
   render(raceElapsed);shots.push({name:'returned-from-overtake',image:composite().toDataURL()});
   record('player-can-pass-two-abreast-and-return',wentLeft&&returned&&used,{wentLeft,returned,used,index:player.z/150});
   start();record('restart-resets-traffic',!paradiseTrafficActive&&paradiseTraffic.length===24&&paradiseTraffic.every(c=>!c.hits.size&&!c.frontalHits.size&&!c.departed),{});
   for(const level of[1,2,3,4,5,6]){selectLevel(level);startRace();record('no-paradise-traffic-level-'+level,paradiseTraffic.length===0&&roadSoftLimit(1600*150)===.94,{});}
   return{checks,shots};
  });
  for(const shot of result.shots)fs.writeFileSync(path.join(output,shot.name+'.png'),Buffer.from(shot.image.split(',')[1],'base64'));
  return result.checks.map(c=>({...c,pass:c.pass&&!errors.length,errors}));
 }finally{await page.close();}
};
