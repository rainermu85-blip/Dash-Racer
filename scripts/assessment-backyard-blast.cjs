// Drive the same two laps twice. Remove opponents so contact cannot push a
// centred driver onto an arrow or knock a driver off the intended line.
module.exports=async function assessBackyardBlast(browser,baseUrl){
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
    await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
    const results=await page.evaluate(()=>{
      selectLevel(LEVEL_BACKYARD);
      const checks=[];
      function drive(aim){
        startRace();state='playing';opponents=[];
        const targets=[
          ...segments.filter(s=>s.lightning).map(s=>[s.index,s.lightning.x]),
          ...BACKYARD_PADS.map(p=>[p.start,p.lane])
        ];
        const pads=new Set();
        for(let tick=0;tick<180/MAX_PHYSICS_STEP&&!player.finished;tick++){
          // Steer only with the game controls and spend each bolt as it arrives.
          if(tick%4===0){
            const index=player.z/SEGMENT_LENGTH;
            const target=aim&&targets.find(([i])=>i-index<=52&&i-index>=-6);
            const lane=target?target[1]:0;
            keys.left=player.x>lane+.04;
            keys.right=player.x<lane-.04;
            keys.boost=player.boosts>0;
          }
          advanceRaceStep(MAX_PHYSICS_STEP);
          if(player.isChevronBoosting)pads.add(player.lastChevronPanelLap+':'+player.lastChevronPanelIdx);
        }
        return {finished:player.finished,time:player.finishTime,bolts:raceScore.pickups,pads:[...pads]};
      }
      const centre=drive(false),aimed=drive(true);
      checks.push({name:'backyard-centre-line',pass:centre.finished&&centre.bolts===2&&!centre.pads.length,actual:centre});
      checks.push({name:'backyard-alternating-lines',
        pass:aimed.finished&&aimed.bolts===10&&aimed.pads.length===10&&aimed.time<centre.time,actual:aimed});
      const items=segments.filter(s=>s.lightning).map(s=>s.index).concat(BACKYARD_PADS.map(p=>p.start)).sort((a,b)=>a-b);
      checks.push({name:'backyard-clear-approaches',pass:raceLapCount()===2&&items.length===10&&BACKYARD_PADS.length===5&&
        items.every((i,j)=>Math.abs(i-BACKYARD_CAT_CROSSING)>54&&(!j||i-items[j-1]>=70))&&
        !segments.some(s=>s.barrier||s.pylon),actual:items});

      // Sweep across an entire pad in one step and check the same rules for AI.
      const contacts=[];
      for(const {start,lane} of BACKYARD_PADS){
        const car={lap:1,raceAge:0};
        const cross=x=>triggerBackyardChevron(car,{z:(start-1)*SEGMENT_LENGTH,x},
          {z:(start+BACKYARD_PAD_LENGTH+1)*SEGMENT_LENGTH,x});
        cross(0);
        const missed=!car.isChevronBoosting;
        cross(lane);
        const hit=car.isChevronBoosting&&car.chevronBoostTimer===BACKYARD_CHEVRON_TIME;
        car.chevronBoostTimer=.1;
        cross(lane);
        contacts.push(missed&&hit&&car.chevronBoostTimer===.1);
      }
      checks.push({name:'backyard-ai-swept-contacts',pass:contacts.every(Boolean),actual:contacts});
      return checks;
    });
    return results.map(r=>({...r,errors,pass:r.pass&&!errors.length}));
  }finally{await page.close();}
};
