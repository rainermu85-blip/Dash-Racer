// Measure the finished picture. A sprite can be in the camera frustum but
// completely hidden by the high rail of the banked cemetery turn.
module.exports=async function assessRedlineRush(browser,baseUrl){
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
    await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
    const checks=await page.evaluate(()=>{
      selectLevel(LEVEL_COASTER);startRace();state='playing';opponents=[];
      const bolts=segments.filter(s=>s.lightning).map(s=>s.index);
      const results=[{
        name:'redline-six-bolts-clear-of-drop-and-ghost-train',
        pass:bolts.length===6&&bolts.every(i=>(i<COASTER_DROP_START||i>COASTER_DROP_END)&&i<GHOST_TRAIN.entry-60),
        actual:bolts
      }];
      const image=document.createElement('canvas');
      image.width=W;image.height=H;
      const pixels=image.getContext('2d',{willReadFrequently:true});
      const draw=drawHauntedActor;
      let hidden=null;
      drawHauntedActor=(actor,time)=>{if(actor.kind!==hidden)draw(actor,time);};
      function capture(kind){
        hidden=kind;
        render(raceElapsed);
        pixels.drawImage(C,0,0);
        const world=document.getElementById('worldScene');
        if(world&&!world.hidden)pixels.drawImage(world,0,0);
        return pixels.getImageData(0,0,W,H).data;
      }
      try{
        player.speed=player.maxSpeed;
        for(const lane of [-.65,0,.65]){
          player.x=lane;
          for(const [kind,start] of [['hauntBat',1964],['ghost',2014],['ghostConductor',2104]]){
            const visible=[];
            for(let i=start;i<=start+24;i+=6){
              player.z=i*SEGMENT_LENGTH;
              raceElapsed=i*SEGMENT_LENGTH/player.speed*1000;
              const scene=capture(null),without=capture(kind);
              let area=0;
              for(let j=0;j<scene.length;j+=4){
                if(Math.abs(scene[j]-without[j])>24||Math.abs(scene[j+1]-without[j+1])>24||Math.abs(scene[j+2]-without[j+2])>24)area++;
              }
              visible.push(area);
            }
            // Require a recognisable area over several successive frames.
            const minArea=W*H*(kind==='hauntBat'?.001:.003);
            results.push({name:'redline-visible-'+kind+'-lane-'+lane,
              pass:visible.filter(area=>area>minArea).length>=3,actual:visible});
          }
        }
      }finally{drawHauntedActor=draw;}
      return results;
    });
    return checks.map(c=>({...c,errors,pass:c.pass&&!errors.length}));
  }finally{await page.close();}
};
