// Paired real-loop runs: turbo cannot change the underlying normal acceleration
// trajectory. Initial fixtures isolate equal engines from road/driver variation.
module.exports=async function assessNormalPace(browser,baseUrl){
 const page=await browser.newPage({viewport:{width:480,height:850}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.addInitScript(()=>window.requestAnimationFrame=()=>0);await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
  const results=await page.evaluate(()=>{
   const out=[],record=(name,pass,actual)=>out.push({name,pass,actual}),draw=render,random=Math.random;
   let ts=1000;render=()=>{};Math.random=()=>.5;
   const setup=(role,start,fps,level=1)=>{
    selectLevel(level);startRace();state='playing';lastTime=ts;smoothedDt=1/fps;panelStarts=[];
    keys.left=keys.right=keys.boost=false;player.accel=900;player.z=0;
    for(const s of segments){s.curve=s.hillDelta=s.worldY=0;s.lightning=s.pylon=s.barrier=s.parkedCar=null;}
    let car=player;
    if(role==='ai'){
     car=opponents[0];opponents=[car];car.maxSpeed=3600;car.profile={...car.profile,pace:1,form:0,cornerLoss:0,lane:.55};car.raceForm=1;
    }else opponents=[];
    car.z=300*150;car.x=car.targetX=role==='ai'?.55:0;car.speed=start*3600/335;
    car.cleanSpeedBonus=Math.max(0,start/335-1);resetNormalPace(car);
    return car;
   };
   const run=(role,start,fps,kind,boosted,damage=null)=>{
    const car=setup(role,start,fps,kind==='chevron'?6:1),frames=[],activations=kind==='chain'?[.5,2.5]:[.5];
    let hit=false;
    for(let f=0;f<8*fps;f++){
     if(boosted&&activations.some(t=>f===Math.round(t*fps))){
      if(kind==='chevron'){car.isChevronBoosting=true;car.chevronBoostTimer=2;}
      else if(role==='player'){player.boosts++;keys.boost=true;}
      else{car.isBoosting=true;car.boostTimer=1.2;}
     }
     if(damage&&f===fps){
      if(damage==='offroad')car.x=car.targetX=1;
      else{const index=getSeg(car.z+(role==='player'?getPlayerContactDistance():0)).index;segments[index][damage]={active:true,x:car.x,state:'idle',timer:0,blinkCount:0};}
     }
     ts+=1000/fps;loop(ts);
     if(damage&&f>=fps)hit||=damage==='offroad'||car.cleanSpeedBonus===0||activeFlyingPylons.length>0;
     frames.push({speed:car.speed,normal:car.normalSpeed,bonus:car.cleanSpeedBonus,recovering:car.turboRecovery,boost:car.isBoosting||car.isChevronBoosting});
    }
    return{frames,hit};
   };
   try{
    for(const fps of[30,60,120])for(const role of['player','ai'])for(const start of[0,330,370,402])for(const kind of['normal','chevron']){
     const control=run(role,start,fps,kind,false).frames,boosted=run(role,start,fps,kind,true).frames;
     const error=Math.max(...boosted.map((p,i)=>Math.abs(p.normal-control[i].speed)));
     const bonusError=Math.max(...boosted.map((p,i)=>Math.abs(p.bonus-control[i].bonus)));
     const settled=boosted.slice(fps*5).every((p,i)=>!p.boost&&!p.recovering&&Math.abs(p.speed-control[fps*5+i].speed)<.01);
     record(`counterfactual-${role}-${kind}-${start}-${fps}fps`,error<.01&&bonusError<1e-7&&settled,{maxNormalError:error,maxBonusError:bonusError,settled,endKmh:boosted.at(-1).speed*335/3600});
    }
    for(const role of['player','ai']){
     const control=run(role,330,60,'chain',false).frames,boosted=run(role,330,60,'chain',true).frames;
     record(`chained-turbos-preserve-normal-progress-${role}`,boosted.every((p,i)=>Math.abs(p.normal-control[i].speed)<.01)&&Math.abs(boosted.at(-1).speed-control.at(-1).speed)<.01);
    }
    for(const role of['player','ai'])for(const fps of[30,60,120]){
     const p=run(role,330,fps,'normal',false).frames;
     const a=run(role==='ai'?'player':'ai',330,fps,'normal',false).frames;
     record(`same-engine-same-normal-pace-${role}-${fps}fps`,p.every((v,i)=>Math.abs(v.speed-a[i].speed)<.01&&Math.abs(v.bonus-a[i].bonus)<1e-7));
    }
    const coastThroughDrop=(role,useTurbo=false)=>{
     const car=setup(role,402*COASTER_PACE,60,LEVEL_COASTER);
     car.cleanSpeedBonus=CLEAN_SPEED_LIMIT;car.maxSpeed=player.maxSpeed;
     player.accel=RACE_BASE_ACCEL*COASTER_PACE;
     const before=car.speed,dt=1/120;
     car.z=(COASTER_DROP_START-18)*SEGMENT_LENGTH;
     let crest,peak=before,largestStep=0,turboUsed=false;
     for(let i=0;i<1800&&car.z<(COASTER_DROP_END+40)*SEGMENT_LENGTH;i++){
      const previous=car.speed;
      if(car.z<COASTER_DROP_START*SEGMENT_LENGTH)crest=previous;
      if(useTurbo&&!turboUsed&&car.z>(COASTER_DROP_START+65)*SEGMENT_LENGTH){
       player.boosts=1;keys.boost=true;turboUsed=true;
      }
      advanceRaceStep(dt);
      peak=Math.max(peak,car.speed);
      largestStep=Math.max(largestStep,Math.abs(car.speed-previous));
     }
     return {before,crest,peak,end:car.speed,largestStep};
    };
    const playerDrop=coastThroughDrop('player'),opponentDrop=coastThroughDrop('ai');
    record('redline-drop-builds-and-releases-speed-for-both-drivers',
     Math.abs(playerDrop.crest-playerDrop.before)<.01&&Math.abs(playerDrop.end-playerDrop.before)<.01&&
     playerDrop.peak>playerDrop.before*1.23&&playerDrop.largestStep<playerDrop.before*.01&&
     Object.keys(playerDrop).every(key=>Math.abs(playerDrop[key]-opponentDrop[key])<.01),
     {player:playerDrop,opponent:opponentDrop});
    const turboDrop=coastThroughDrop('player',true);
    record('redline-turbo-adds-speed-on-top-of-the-descent',
     turboDrop.peak>playerDrop.peak*1.10&&Math.abs(turboDrop.end-playerDrop.end)<.01,turboDrop);
    const speedReadout=speed=>{
     player.speed=speed;
     updateHUD(0);
     return Number(document.getElementById('spdVal').textContent);
    };
    selectLevel(LEVEL_COASTER);startRace();
    record('redline-has-faster-base-pace-for-the-entire-field',
     Math.abs(player.maxSpeed/(RACE_BASE_SPEED*1.27)-1.12)<1e-9&&
     Math.abs(player.accel/(RACE_BASE_ACCEL*1.27)-1.12)<1e-9&&
     opponents.every(car=>car.maxSpeed===player.maxSpeed*car.profile.pace));
    const dialRatios=[1,1+CLEAN_SPEED_LIMIT,1.65];
    const redlineDial=dialRatios.map(ratio=>speedReadout(player.maxSpeed*ratio));
    const downhillDial=speedReadout(playerDrop.peak),downhillTurboDial=speedReadout(turboDrop.peak);
    selectLevel(1);startRace();
    record('leaving-redline-restores-standard-race-pace',
     player.maxSpeed===RACE_BASE_SPEED&&player.accel===RACE_BASE_ACCEL&&
     opponents.every(car=>car.maxSpeed===RACE_BASE_SPEED*car.profile.pace));
    const standardDial=dialRatios.map(ratio=>speedReadout(player.maxSpeed*ratio));
    record('redline-dial-matches-the-standard-pace-and-shows-downhill-speed',
     redlineDial.join()==='335,402,552'&&redlineDial.every((speed,i)=>speed===standardDial[i])&&
     downhillDial>redlineDial[1]&&downhillTurboDial>redlineDial[2],
     {redlineDial,standardDial,downhillDial,downhillTurboDial});
    for(const damage of['pylon','barrier','offroad']){
     const control=run('player',370,60,'normal',false,damage),boosted=run('player',370,60,'normal',true,damage);
     const last=boosted.frames.at(-1),other=control.frames.at(-1);
     record(`turbo-does-not-heal-${damage}`,boosted.hit&&control.hit&&Math.abs(last.normal-other.speed)<.1&&Math.abs(last.speed-other.speed)<.1&&Math.abs(last.bonus-other.bonus)<1e-6,{normal:last.normal,control:other.speed,bonus:last.bonus,controlBonus:other.bonus});
    }
    // Responsibilities apply identically when the player is either car.
    for(const playerFront of[true,false])for(const hard of[false,true]){
     setup('player',400,60);initOpponents();const opp=opponents[0];opponents=[opp];
     const front=playerFront?player:opp,rear=playerFront?opp:player;
     front.x=rear.x=0;front.speed=400*3600/335;rear.speed=(hard?773.85:402)*3600/335;
     front.cleanSpeedBonus=400/335-1;rear.cleanSpeedBonus=.2;resetNormalPace(front);resetNormalPace(rear);
     front.isBoosting=hard;front.boostTimer=hard?1:0;rear.isChevronBoosting=hard;rear.chevronBoostTimer=hard?1:0;
     const center=getRaceDistance(player)+getPlayerContactDistance();opp.z=center+(playerFront?-89.95:89.95);
     const dt=1/120,before=front.speed,bonus=front.cleanSpeedBonus;
     checkOpponentCollision({x:0,z:center-player.speed*dt},[{x:0,z:opp.z-opp.speed*dt}],dt);
     record(`rear-victim-keeps-pace-${playerFront?'player':'ai'}-${hard?'hard':'mild'}`,
      front.speed===before&&front.normalSpeed===before&&front.cleanSpeedBonus===bonus&&front.cleanSpeedCooldown===0&&
      front.collisionCooldown===0&&front.isBoosting===hard&&rear.collisionCooldown>0&&rear.cleanSpeedBonus<.2&&(!hard||!rear.isChevronBoosting),
      {frontKmh:front.speed*335/3600,frontBonus:front.cleanSpeedBonus,rearBonus:rear.cleanSpeedBonus});
    }
    for(const frontIndex of[0,1])for(const hard of[false,true]){
     setup('player',400,60);initOpponents();opponents=opponents.slice(0,2);player.z=0;
     const front=opponents[frontIndex],rear=opponents[1-frontIndex];front.x=rear.x=0;front.z=500*150;rear.z=front.z-89.95;
     front.speed=400*3600/335;rear.speed=(hard?773.85:402)*3600/335;front.cleanSpeedBonus=400/335-1;rear.cleanSpeedBonus=.2;resetNormalPace(front);resetNormalPace(rear);
     front.isBoosting=hard;rear.isChevronBoosting=hard;
     const bonus=front.cleanSpeedBonus,dt=1/120;checkOpponentPairContacts(opponents.map(o=>({x:0,z:o.z-o.speed*dt})),dt);
     record(`ai-pair-protects-rear-victim-${frontIndex}-${hard?'hard':'mild'}`,front.cleanSpeedBonus===bonus&&front.speed===400*3600/335&&
      rear.cleanSpeedBonus<.2&&front.cleanSpeedCooldown===0&&front.collisionCooldown===0&&rear.collisionCooldown>0&&front.isBoosting===hard&&(!hard||!rear.isChevronBoosting));
     rear.x=getCarCollisionRange(front,rear)*.99;rear.z=front.z-82;rear.speed=front.speed+500;
     checkOpponentPairContacts(opponents.map(o=>({x:o.x,z:o.z})),dt);
     record(`ai-pair-keeps-rear-protection-through-the-overlap-${frontIndex}-${hard?'hard':'mild'}`,
      front.x===0&&front.speed===400*3600/335&&front.z===500*150&&rear.speed<=front.speed&&front.z-rear.z===COLLISION_Z_RANGE);
    }
    for(const {id} of LEVELS){
     setup('player',400,60,id);initOpponents();
     const rear=opponents[0];opponents=[rear];paradiseTraffic=[];
     const dt=1/120,center=racePosition(player),x=getPlayerCollisionX(),width=getCarCollisionRange(player,rear);
     const frontState=()=>[player.z,player.x,player.speed,player.normalSpeed,player.cleanSpeedBonus,
      player.cleanSpeedCooldown,player.collisionCooldown,player.hitFlash,player.steerLean].join();
     const before=frontState();
     rear.x=rear.targetX=x+width*.96;rear.z=center-80;
     rear.speed=rear.normalSpeed=player.speed+1300;
     const playerBefore={x:player.x,collisionX:x,z:center};
     checkOpponentCollision(playerBefore,[{x:x+width*1.15,z:center-98}],dt);
     const cornerHit=rear.collisionCooldown>0&&rear.z<=center-COLLISION_Z_RANGE&&rear.speed<=player.speed;
     rear.z=center-84;rear.speed=player.speed+500;
     checkOpponentCollision(playerBefore,[{x:rear.x,z:center-COLLISION_Z_RANGE}],dt);
     const protected=frontState()===before&&rear.speed<=player.speed;
     player.boosts=1;keys.boost=true;advanceRaceStep(dt);
     record(`rear-corner-and-repeated-contact-leave-turbo-available-level-${id}`,
      cornerHit&&protected&&player.isBoosting&&player.boosts===0,{cornerHit,protected,turbo:player.isBoosting});
    }
    const car=setup('player',330,60);player.boosts=1;keys.boost=true;for(let f=0;f<60;f++){ts+=1000/60;loop(ts);}
    const stateBefore=JSON.stringify({speed:car.speed,normal:car.normalSpeed,bonus:car.cleanSpeedBonus,timer:car.boostTimer});
    togglePause();for(let f=0;f<120;f++){ts+=1000/60;loop(ts);}
    record('pause-freezes-turbo-and-normal-reference',stateBefore===JSON.stringify({speed:car.speed,normal:car.normalSpeed,bonus:car.cleanSpeedBonus,timer:car.boostTimer}));togglePause();
    startRace();record('restart-clears-normal-reference',player.normalSpeed===0&&!player.turboRecovery&&player.cleanSpeedCooldown===0&&opponents.every(o=>o.normalSpeed===o.speed&&!o.turboRecovery&&o.cleanSpeedCooldown===0));
   }finally{render=draw;Math.random=random;}
   return out;
  });
  return results.map(r=>({...r,errors,pass:r.pass&&errors.length===0}));
 }finally{await page.close();}
};
