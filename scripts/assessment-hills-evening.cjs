// Validate the visible progression, bounded animations and static cache reuse.
module.exports=async function assessHillsEvening(browser,baseUrl,output){
 const fs=require('node:fs'),path=require('node:path'),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.addInitScript(()=>window.requestAnimationFrame=()=>0);
  await page.goto(baseUrl,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
  const result=await page.evaluate(()=>{
   selectLevel(3);startRace();state='playing';opponents=[];
   for(const id of['introScreen','overlay','cntNum'])document.getElementById(id).style.display='none';
   const checks=[],shots=[],record=(name,pass,actual)=>checks.push({name,pass,actual});
   const position=(index,lap)=>{player.z=(index+.3)*SEGMENT_LENGTH;player.lap=lap;player.x=hillsDetourCenter(index);player.pitch=0;for(let j=0;j<20;j++)player.pitch+=segments[(index+j)%1200].hillDelta/20;curveCamera.look=0;for(let j=0;j<60;j++)updateCurveCamera(1/60);};
   const scenes=segments.flatMap(s=>(s.polishScenes||[]).map(p=>({index:s.index,...p})));
   record('landmarks-replace-existing-properties',scenes.some(s=>s.index===435&&s.kind==='hills_villa')&&scenes.some(s=>s.index===930&&s.kind==='hills_sundial')&&scenes.some(s=>s.index===1060&&s.kind==='film_set'),{landmarks:scenes.filter(s=>['hills_villa','hills_sundial','film_set'].includes(s.kind)).map(s=>[s.index,s.kind])});
   record('valley-view-keeps-an-open-foreground',!scenes.some(s=>s.index>=790&&s.index<=905&&s.x<0&&s.kind==='hills_estate'),{});
   let sunY;const paint=drawHillsStaticImage;
   drawHillsStaticImage=(img,...args)=>{if(img===sunCanvas)sunY=args[1]+sunCanvas.height/2;paint(img,...args);};
   const dusk=[];
   try{
    for(const lap of[1,2,3]){
     position(835,lap);render(2400);const sky=Array.from(ctx.getImageData(20,120,1,1).data);
     dusk.push({lap,...hillsEvening,sunY,sky});shots.push({name:`valley-lap-${lap}`,image:C.toDataURL()});
    }
   }finally{drawHillsStaticImage=paint;}
   record('actual-render-sun-descends-and-sky-darkens',dusk[0].sunY<dusk[1].sunY&&dusk[1].sunY<dusk[2].sunY&&dusk[2].sky[0]+dusk[2].sky[1]<dusk[0].sky[0]+dusk[0].sky[1],dusk);
   record('blue-hour-and-lights-arrive-in-last-lap',dusk[0].night===0&&dusk[2].night>.9&&dusk[2].sunY>H*.5,dusk.map(d=>({lap:d.lap,night:d.night})));
   const seam=[];
   for(const lap of[1,2]){
    player.lap=lap;player.z=TRACK_LENGTH-.001;player.pitch=0;render(2400);const before={...hillsEvening};
    player.lap=lap+1;player.z=.001;render(2400);const after={...hillsEvening};
    seam.push(Math.max(...['progress','pink','night','phase'].map(k=>Math.abs(before[k]-after[k]))));
   }
   record('sunset-has-no-lighting-reset-at-lap-boundaries',seam.every(v=>v<1e-6),{seam});
   record('panorama-remains-seamless-and-sign-ridge-stays-put',Math.abs(sunsetRidgeHeight(0,1)-sunsetRidgeHeight(BG_W,1))<1e-5&&[154,200,300].every(x=>Math.abs(sunsetRidgeHeight(x,1)-(51+Math.sin(x/BG_W*Math.PI*4+1)*24+Math.cos(x/BG_W*Math.PI*6)*12))<.01),{});
   const ridge=Array.from({length:1401},(_,x)=>sunsetRidgeHeight(x,1));
   const maxSlope=Math.max(...ridge.slice(1).map((h,i)=>Math.abs(h-ridge[i])));
   record('hills-keep-the-original-gentle-contour',maxSlope<.4&&ridge.every((h,x)=>Math.abs(h-(51+Math.sin(x/BG_W*Math.PI*4+1)*24+Math.cos(x/BG_W*Math.PI*6)*12))<1e-6),{maxSlope});
   // Compare the same view at the crest with and without downtown. The
   // foreground hills used to hide almost all the buildings even here.
   const city=getHillsCityTile(),drawImage=ctx.drawImage,offset=bgOffset;
   position(840,3);bgOffset=548;render(2400);
   const normal=ctx.getImageData(0,0,W,H).data;
   try{
    ctx.drawImage=function(tile,...args){if(tile!==city)drawImage.call(this,tile,...args);};
    render(2400);
   }finally{ctx.drawImage=drawImage;bgOffset=offset;}
   const hidden=ctx.getImageData(0,0,W,H).data;
   let pixels=0;
   for(let i=0;i<normal.length;i+=4){
    if(Math.abs(normal[i]-hidden[i])+Math.abs(normal[i+1]-hidden[i+1])+Math.abs(normal[i+2]-hidden[i+2])>36)pixels++;
   }
   record('downtown-visible-over-the-ridge',pixels>1200,{pixels});
   const edge=city.getContext('2d').getImageData(0,HILLS_CITY_HEIGHT-1,city.width,2).data;
   record('city-textures-have-a-transparent-gap',!edge.some((v,i)=>i%4===3&&v>0),{});
   for(const lap of[1,3])for(const [name,index]of[['wedding',95],['villa-wing',398],['courtyard',410],['tower',417],['villa-gate',429],['sundial',896],['film-set',1024]]){
    position(index,lap);chapterTime=3400;render(3400);shots.push({name:`${name}-lap-${lap}`,image:C.toDataURL()});
   }
   // Exercise the real villa pass in isolation. Inspect visible pixels, not
   // nominal image bounds, and check both lanes with a moving pool and guests.
   const villa=drawHillsVilla;
   for(const [index,lane]of[[400,-.78],[410,0],[417,.78]]){
    position(index,3);player.x=lane;
    let args;
    drawHillsVilla=(...a)=>{args=a;villa(...a);};
    try{render(3400);}finally{drawHillsVilla=villa;}
    const sample=t=>{
     chapterTime=t;ctx.clearRect(0,0,W,H);villa(...args);
     return ctx.getImageData(0,0,W,H).data;
    };
    const a=sample(0),b=sample(2300);
    let area=0,changed=0,onRoad=0;
    for(let i=3;i<a.length;i+=4){
     if(a[i-3]+a[i-2]+a[i-1]>60)area++;
     if(Math.abs(a[i-3]-b[i-3])+Math.abs(a[i-2]-b[i-2])+Math.abs(a[i-1]-b[i-1])>35)changed++;
    }
    for(let i=index+2;i<454;i++){
     const s=segments[i],y=Math.round(s.proj_y1);
     if(y<0||y>=H)continue;
     for(let x=Math.max(0,Math.ceil(s.proj_rx1-s.proj_w1*.94));x<Math.min(W,s.proj_rx1+s.proj_w1*.94);x++){
      const k=(y*W+x)*4;
      if(a[k]+a[k+1]+a[k+2]>60)onRoad++;
     }
    }
    record('villa-visible-and-clear-of-road-'+index,area>12000&&onRoad===0&&(index!==410||changed>60),{lane,area,changed,onRoad});
   }
   // The film set light remains within the building.
   for(const [kind,bounds]of[['film_set',[-178,-204,177,-58]]]){
    const sample=t=>{ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(W/2,H*.65);ctx.scale(.65,.65);drawHillsLifeScene(kind,t);ctx.restore();return ctx.getImageData(0,0,W,H).data;};
    hillsEvening=getHillsEvening(.85);const a=sample(0),b=sample(2900);let changed=0,outside=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
     const k=(y*W+x)*4;if(a[k]===b[k]&&a[k+1]===b[k+1]&&a[k+2]===b[k+2]&&a[k+3]===b[k+3])continue;
     changed++;const lx=(x-W/2)/.65,ly=(y-H*.65)/.65;if(lx<bounds[0]||lx>bounds[2]||ly<bounds[1]||ly>bounds[3])outside++;
    }
    record(`${kind}-animation-is-local`,changed>10&&outside===0,{changed,outside});
   }
   // No canvas creation OR mutation while driving: a reused canvas can still
   // force expensive GPU texture uploads when rewritten every lighting step.
   for(const lap of[1,2,3]){position(415,lap);render(2400);}
   const create=document.createElement.bind(document),proto=CanvasRenderingContext2D.prototype,original={};
   let canvases=0,offscreenWrites=0;
   document.createElement=(tag,...args)=>{if(tag==='canvas')canvases++;return create(tag,...args);};
   for(const name of['drawImage','fillRect','clearRect','fill','stroke']){
    original[name]=proto[name];proto[name]=function(...args){if(this.canvas!==C)offscreenWrites++;return original[name].apply(this,args);};
   }
   try{for(let frame=0;frame<36;frame++){position(95+frame*25,1+frame%3);render(2400+frame*17);}}
   finally{document.createElement=create;for(const name of Object.keys(original))proto[name]=original[name];}
   record('evening-keeps-textures-immutable-during-driving',canvases===0&&offscreenWrites===0,{newCanvases:canvases,offscreenWrites});
   return{checks,shots};
  });
  for(const shot of result.shots)fs.writeFileSync(path.join(output,shot.name+'.png'),Buffer.from(shot.image.split(',')[1],'base64'));
  return result.checks.map(c=>({...c,errors,pass:c.pass&&!errors.length}));
 }finally{await page.close();}
};
