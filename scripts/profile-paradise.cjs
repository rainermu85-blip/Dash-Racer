// Native RAF sampling with CPU throttling. Run by itself, not beside other browser tests.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}),p=await b.newPage({viewport:{width:390,height:844}});
await p.addInitScript(()=>{window.__raf=requestAnimationFrame.bind(window);requestAnimationFrame=()=>0;localStorage.setItem('turboDash.playerTag','ACE');});
await p.goto(process.env.BASE_URL||'http://127.0.0.1:3007/Dash-Racer/');await p.evaluate(()=>document.fonts.ready);
const cdp=await p.context().newCDPSession(p);const cpuRate=Number(process.env.CPU_RATE||2);await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpuRate});
const sections=(process.env.PROFILE_SECTIONS||'').split(',').filter(Boolean);
const results=await p.evaluate(async sections=>{
 selectLevel(7);startRace();state='playing';player.speed=4320;const samples=[];
 for(let [name,index]of[['havana',10],['harbour',360],['jungle',866],['waterfall',1017],['summit',1118],['dive',1360],['lagoon',1665],['airport',2514],['royale',3214],['bridge',3700]].filter(([name])=>!sections.length||sections.includes(name))){
  initParadiseTraffic();paradiseTrafficActive=true;
  const elapsed=index/28.8+2.2;
  for(const car of paradiseTraffic){car.z-=car.speed*elapsed;car.departed=car.z<index*150-2000;}
  paradiseDiveStart=name==='dive'?(index/28.8-1)*1000:null;
  player.z=index*150;player.x=1/3;player.pitch=segments[index].hillDelta;curveCamera.look=0;
  for(let i=0;i<60;i++)updateCurveCamera(1/60);
  const durations=[],frames=[];let previous;
  await new Promise(done=>{let f=0;const tick=ts=>{if(previous!==undefined&&f>10)frames.push(ts-previous);previous=ts;player.z=(index+f*.48)*150;if(paradiseTrafficActive)for(const car of paradiseTraffic)if(!car.departed)car.z-=car.speed/60;raceElapsed=(index/28.8+f/60)*1000;updateCurveCamera(1/60);updateParadisePlane();const start=performance.now();render(ts);durations.push(performance.now()-start);if(++f<120)__raf(tick);else done();};__raf(tick);});
  frames.sort((a,b)=>a-b);durations.sort((a,b)=>a-b);samples.push({name,medianFrame:frames[Math.floor(frames.length*.5)],p95Frame:frames[Math.floor(frames.length*.95)],p95Render:durations[114],framesOver50ms:frames.filter(t=>t>50).length});
 }
 const sheets=new Set([...paradiseArt.values()].map(a=>a.canvas).concat(activeWorldCourse().decals.map(d=>d.image))); return{samples,webgl:!!getWorldDepthRenderer(),sceneryMiB:[...sheets].reduce((n,a)=>n+a.width*a.height*4,0)/1048576};
},sections);console.log(JSON.stringify({cpuRate,...results},null,2));await b.close();})();
