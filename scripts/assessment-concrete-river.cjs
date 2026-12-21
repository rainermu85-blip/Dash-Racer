// Check the shared racing surfaces at speed and drive the one-way course to its boards.
const assert = require('node:assert/strict');

module.exports = async function assessConcreteRiver(browser,baseUrl) {
  const results=[];
  for(const fallback of [false,true]){
    const page=await browser.newPage({viewport:{width:fallback?320:390,height:800},isMobile:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    try{
      await page.addInitScript(fallback=>{
        requestAnimationFrame=()=>0;
        let seed=17023;
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        if(fallback){
          const original=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:original.call(this,type,...args);};
        }
      },fallback);
      await page.goto(baseUrl);await page.locator('#introBox.show').click();
      await page.locator('#lvl13Btn').click();
      await page.locator('.course-hero').evaluate(image=>image.decode());
      assert.equal(await page.locator('#courseFormat').innerText(),'POINT TO POINT');
      await page.locator('#startBtn').click();
      const data=await page.evaluate(async()=>{
        const checks=[];
        const record=(name,pass,actual)=>checks.push({name,pass,actual});
        const dt=1/120, seg=SEGMENT_LENGTH;
        const reset=()=>{startRace();state='playing';keys.left=keys.right=keys.boost=false;};
        const steeringTrace=(level,index)=>{
          selectLevel(level);reset();opponents.length=0;
          player.z=index*seg;player.speed=player.normalSpeed=3900;
          const positions=[];
          for(let i=0;i<54;i++){
            keys.right=i<17;keys.left=i>=28&&i<46;
            advanceRaceStep(dt);
            const pose=getPlayerRenderPose();
            positions.push([player.x,pose.x,pose.y,pose.scale]);
          }
          return positions;
        };
        const standard=steeringTrace(1,10);
        const coastal=steeringTrace(2,10);
        const river=steeringTrace(LEVEL_RIVER,211);
        const sameSteering=(a,b)=>a.every((p,i)=>p.every((v,j)=>Math.abs(v-b[i][j])<.0001));
        record('same-steering-and-car-placement-as-neon-city-and-ocean-drive',
          sameSteering(standard,river)&&sameSteering(coastal,river),{straightFrames:river.length});
        // Follow the centre line through the real bends without steering input.
        // Measure the drift on the car and where the road ahead lands on screen.
        for(const [pace,speed,fov] of [['race',3900,0],['turbo',player.maxSpeed*1.65,-.4]]){
          player.speed=speed;player.fovOffset=fov;player.x=player.steerLean=0;
          curveCamera.look=0;
          let carDrift=0,roadDrift=0,panSpeed=0;
          const frameTime=1/60,lookDistance=speed*CAMERA_LOOK_SECONDS;
          for(player.z=0;player.z<RIVER_LENGTH*seg;player.z+=speed*frameTime){
            const previous=curveCamera.look;
            updateCurveCamera(frameTime);
            const camera=getRiverRaceCamera(riverCourse);
            const ahead=riverFrame(riverCourse,(player.z+lookDistance)/seg);
            const [roadX]=camera.screen(camera.view(ahead.point));
            carDrift=Math.max(carDrift,Math.abs(getPlayerRenderPose().x/W-.5));
            roadDrift=Math.max(roadDrift,Math.abs(roadX/W-.5));
            panSpeed=Math.max(panSpeed,Math.abs(curveCamera.look-previous)/frameTime);
          }
          record('keeps-car-and-road-in-view-through-'+pace+'-bends',
            carDrift<.05&&roadDrift<.16&&panSpeed<.4,{carDrift,roadDrift,panSpeed});
        }
        for(const offset of [0,-.40]){
          player.fovOffset=offset;player.z=464.5*seg;player.x=.72;player.pitch=.2;curveCamera.look=.1;
          const lane=player.x*RIVER_WIDTH,lift=riverCarHeight(464.5,lane,RIVER_CAR_WIDTH);
          riverCourse.cameraBankLift=lift-.11;
          const camera=getRiverRaceCamera(riverCourse),pose=getPlayerRenderPose();
          const car=coasterOffset(camera.car,lane,lift);
          const view=camera.view(car),[x,y]=camera.screen(view);
          const size=RIVER_CAR_WIDTH*camera.focalX/view.z,expected=getCarGeometry(pose.x,pose.y,pose.scale,true).bw;
          record('camera-keeps-car-position-scale-and-contact-'+offset,
            Math.abs(x-pose.x)<.01&&Math.abs(y-pose.y)<.01&&Math.abs(size-expected)<.01&&view.z>WORLD_NEAR,
            {x,y,size,expected});
        }
        for(const side of [-1,1]){
          const z=615*seg, x=side*.84;
          const uphill=riverSteeringGrip(z,x,side),downhill=riverSteeringGrip(z,x,-side);
          record('bank-lip-allows-small-uphill-adjustments-'+side,
            uphill<.65&&downhill>.76&&riverSteeringGrip(z,side*.18,side)===1,{uphill,downhill});
          for(const turbo of [false,true]){
            reset();opponents.length=0;player.z=z;player.x=side*.29;
            player.cleanSpeedBonus=.13;player.speed=player.maxSpeed*(turbo?1.65:1.13);
            if(turbo){player.isBoosting=true;player.boostTimer=6;player.fovOffset=-.4;}
            const targets=[.78,.74,.38,.53,.27];
            let target=0,wallFrames=0,wrongDirection=0,cameraSpeed=0,cameraAcceleration=0,carGap=0,bankHeight=0;
            let eye=getRiverRaceCamera(riverCourse).eye[1],velocity=0;
            for(let step=0;step<290;step++){
              const from=player.x,goal=side*targets[target];
              keys.left=from>goal+.012;keys.right=from<goal-.012;
              const input=Number(keys.right)-Number(keys.left);
              advanceRaceStep(dt);
              if(input&&Math.sign(player.x-from)!==input)wrongDirection++;
              wallFrames+=Boolean(player.wallContactSide);
              const camera=getRiverRaceCamera(riverCourse),nextVelocity=(camera.eye[1]-eye)/dt;
              cameraSpeed=Math.max(cameraSpeed,Math.abs(nextVelocity));
              cameraAcceleration=Math.max(cameraAcceleration,Math.abs(nextVelocity-velocity)/dt);
              eye=camera.eye[1];velocity=nextVelocity;
              const lift=riverCarHeight(player.z/seg,player.x*RIVER_WIDTH,RIVER_CAR_WIDTH);
              bankHeight=Math.max(bankHeight,lift);
              const [,y]=camera.screen(camera.view(coasterOffset(camera.car,player.x*RIVER_WIDTH,lift)));
              carGap=Math.max(carGap,Math.abs(y-getPlayerRenderPose().y)/H);
              if(Math.abs(player.x*side-targets[target])<.038&&target<targets.length-1)target++;
            }
            record('steer-up-and-down-bank-'+side+'-turbo-'+turbo,
              target===4&&bankHeight>2&&wallFrames===0&&wrongDirection===0&&Math.abs(player.x*side-.27)<.04&&
              cameraSpeed<31&&cameraAcceleration<3000&&carGap<.07,
              {target,bankHeight,wallFrames,wrongDirection,cameraSpeed,cameraAcceleration,carGap});
          }
        }
        let maxHeadingJump=0;
        for(let i=200;i<=RIVER_LENGTH;i++){
          const a=riverFrame(riverCourse,i-.0001).forward,b=riverFrame(riverCourse,i+.0001).forward;
          maxHeadingJump=Math.max(maxHeadingJump,Math.hypot(a[0]-b[0],a[2]-b[2]));
        }
        record('camera-heading-crosses-segments-continuously',maxHeadingJump<.00001,maxHeadingJump);
        const drawImage=ctx.drawImage,skylineFrames=[];
        ctx.drawImage=function(image,x,y,width,height){
          if(image===riverCourse.skyline.art)skylineFrames.push({y,height});
          return drawImage.apply(this,arguments);
        };
        try{
          for(const index of [RIVER_HIGHWAY,RIVER_LENGTH-20]){
            player.z=index*seg;player.fovOffset=0;
            for(const pitch of [-10,10]){
              player.pitch=pitch;
              drawRiverSky(riverCourse,getRiverRaceCamera(riverCourse),0);
            }
          }
        }finally{ctx.drawImage=drawImage;}
        record('skyline-keeps-level-horizon-and-grows-on-the-highway',skylineFrames.length===4&&
          Math.abs(skylineFrames[0].y-skylineFrames[1].y)<.01&&
          Math.abs(skylineFrames[2].y-skylineFrames[3].y)<.01&&
          skylineFrames[2].height>skylineFrames[0].height,skylineFrames);
        const lights=[RIVER_GATE,1400,1907,RIVER_FORK,2257,RIVER_EXIT_GATE,RIVER_LENGTH].map(riverSkyLight);
        record('roof-halos-before-city-glow-on-the-climb',
          lights[0].city===0&&lights[1].roof===0&&lights[2].roof>0&&lights[2].roof<1&&
          lights[3].roof===1&&lights[3].city===0&&Math.abs(lights[4].city-.5)<.001&&
          lights[5].city===1&&lights[6].city===1,lights);
        const entryDistance=(RIVER_GATE-RIVER_ENTRY_CROSS)*RIVER_STEP;
        const exitDistance=(RIVER_EXIT_CROSS-RIVER_EXIT_GATE)*RIVER_STEP;
        record('mirrored-straight-street-crossings',
          entryDistance>15&&entryDistance<17&&entryDistance===exitDistance&&
          riverBearing(RIVER_ENTRY_CROSS)===riverBearing(RIVER_GATE)&&
          riverBearing(RIVER_EXIT_CROSS)===riverBearing(RIVER_EXIT_GATE)&&
          riverWidth(RIVER_GATE)===riverWidth(RIVER_EXIT_GATE)&&
          riverElevation(RIVER_GATE)===riverElevation(RIVER_EXIT_CROSS),
          {entryDistance,exitDistance});
        // A joint spanning both banks becomes an elevated chord across the car.
        const joints=riverCourse.riverPaint.filter(batch=>{
          const index=riverCourse.frames.findIndex(frame=>frame.point===batch.point);
          return index>=RIVER_FORK&&index<RIVER_EXIT_GATE;
        });
        const jointRise=Math.max(...joints.flatMap(batch=>batch.faces.map(([points])=>
          Math.max(...points.map(p=>p[1]))-Math.min(...points.map(p=>p[1])))));
        record('ramp-joints-lie-flat-across-the-floor',joints.length>0&&jointRise<.25,jointRise);
        for(const i of [RIVER_ENTRY_CROSS-7,RIVER_FORK,RIVER_EXIT_GATE-8,RIVER_EXIT_CROSS+33]){
          player.z=i*seg;player.x=player.pitch=0;render(raceElapsed);
        }
        const gl=document.getElementById('worldScene')?.getContext('webgl');
        const error=gl?.getError();
        record('access-and-sign-textures-render',!gl||error===gl.NO_ERROR,{webgl:!!gl,error});
        const murals=[451,741,833,1008,1406,1665,2022].map(index=>{
          const mark=riverCourse.decals.find(m=>m.point===riverCourse.frames[index].point);
          player.z=(index-16)*seg;render(raceElapsed);
          if(!mark||!mark.vertices.length)return false;
          const {width,height}=mark.image;
          const rgba=mark.image.getContext('2d').getImageData(0,0,width,height).data;
          // A painted silhouette leaves concrete visible around the piece.
          let painted=0;
          for(let k=3;k<rgba.length;k+=4)if(rgba[k]>128)painted++;
          return painted>width*height*.1&&painted<width*height*.9&&
            mark.vertices.every(v=>v.every(Number.isFinite))&&(!gl||gl.getError()===gl.NO_ERROR);
        });
        record('all-seven-bank-pieces-render-on-concrete',murals.every(Boolean),murals);
        const sidewaysFrom=(index,anchor)=>{
          const {point,right}=riverCourse.frames[anchor],p=riverCourse.frames[index].point;
          return (p[0]-point[0])*right[0]+(p[2]-point[2])*right[2];
        };
        record('side-entrance-and-right-exit',
          sidewaysFrom(RIVER_GATE,RIVER_JOIN)>RIVER_WIDTH*2&&sidewaysFrom(RIVER_EXIT_CROSS,RIVER_FORK)>RIVER_WIDTH*3&&
          riverElevation(RIVER_GATE)-riverElevation(RIVER_JOIN)>6&&riverElevation(RIVER_EXIT_CROSS)-riverElevation(RIVER_FORK)>6&&
          riverWidth(RIVER_HIGHWAY)>riverWidth(RIVER_EXIT_CROSS)+2,
          {entryOffset:sidewaysFrom(RIVER_GATE,RIVER_JOIN),exitOffset:sidewaysFrom(RIVER_EXIT_CROSS,RIVER_FORK)});
        const testGate=(index,who)=>{
          reset();
          const gate=riverCourse.gates.find(gate=>gate.index===index);
          const car=who==='player'?player:opponents[0];
          const line=(index-1.35/RIVER_STEP)*seg;
          car.x=.04;car.speed=car.normalSpeed=4200;car.z=line-60;
          advanceRaceStep(dt);
          const closed=gate.openedAt===null;
          advanceRaceStep(dt);
          const split=gate.openedAt;
          for(let i=0;i<45;i++)advanceRaceStep(dt);
          record(who+'-breaks-gate-on-contact-'+index,closed&&split>dt*1000&&split<dt*2000&&
            gate.openedAt===split&&riverCourse.gates.filter(g=>g.openedAt!==null).length===1,split);
        };
        for(const index of [RIVER_GATE,RIVER_EXIT_GATE]){
          testGate(index,'player');testGate(index,'opponent');
          const entry=index===RIVER_GATE;
          const outer=entry ? .53 : .68;
          for(const lane of [-outer,0,outer])for(const turbo of [false,true]){
            reset();opponents.length=0;
            player.z=(entry?RIVER_ENTRY_TAPER_START-1:RIVER_FORK-1)*seg;
            player.x=lane;player.cleanSpeedBonus=.2;
            const pace=player.maxSpeed*(turbo?1.65:1.2);
            player.speed=pace;player.normalSpeed=player.maxSpeed*1.2;
            if(turbo){player.isBoosting=true;player.boostTimer=5;}
            const gate=riverCourse.gates.find(gate=>gate.index===index);
            let minimum=pace,wallFrames=0;
            for(let step=0;step<650&&player.z<(index+7)*seg;step++){
              advanceRaceStep(dt);
              minimum=Math.min(minimum,player.speed);
              wallFrames+=Boolean(player.wallContactSide);
            }
            record('gate-approach-keeps-pace-'+index+'-lane-'+lane+'-turbo-'+turbo,
              minimum>=pace-1e-8&&wallFrames===0&&gate.openedAt!==null&&player.z>=(index+7)*seg&&
              player.isBoosting===turbo&&Math.abs(player.x)<=riverRoadLimit(player.z/seg),
              {pace,minimum,wallFrames,gate:gate.openedAt,boosting:player.isBoosting,z:player.z/seg});
          }
        }
        for(const [lane,turbo] of [[-.32,false],[.32,true]]){
          reset();opponents.length=0;
          player.z=(RIVER_FORK-8)*seg;player.x=lane;
          player.speed=player.normalSpeed=3900;player.boosts=1;
          let lowestSpeed=player.speed;
          for(let frame=0;frame<1200&&player.z<(RIVER_EXIT_CROSS+7)*seg;frame++){
            keys.left=player.x>lane+.018;keys.right=player.x<lane-.018;
            keys.boost=turbo&&player.z>(RIVER_EXIT_GATE-9)*seg;
            advanceRaceStep(dt);
            lowestSpeed=Math.min(lowestSpeed,player.speed);
          }
          record('exit-ramp-is-driveable-'+lane+'-turbo-'+turbo,
            player.z>=(RIVER_EXIT_CROSS+7)*seg&&riverCourse.gates[1].openedAt!==null&&lowestSpeed>3200,
            {index:player.z/seg,lowestSpeed,boosts:player.boosts});
        }
        reset();opponents.length=0;
        player.z=RIVER_FORK*seg;player.x=-.83;
        player.speed=player.maxSpeed*1.65;player.normalSpeed=player.maxSpeed;
        player.isBoosting=true;player.boostTimer=5;keys.left=true;
        let slides=0,wallFrames=0,biggestMove=0;
        // Check the rendered kerb against the tyre limit as the bank narrows.
        const kerb=riverCourse.meshes.filter(m=>m.point===riverCourse.frames[RIVER_FORK].point)
          .flatMap(m=>m.faces.flatMap(([points])=>points));
        const kerbGaps=[0,1,2,3,4].map(step=>{
          const index=RIVER_FORK+step;
          const edge=riverPoint(riverCourse,index,-riverWidth(index,-1),0);
          return Math.min(...kerb.map(p=>Math.hypot(...p.map((x,k)=>x-edge[k]))));
        });
        record('concrete-kerb-begins-with-the-taper',kerbGaps.every(gap=>gap<.1),kerbGaps);
        const mouth=getRoadLimits((RIVER_FORK+15)*seg);
        for(let i=0;i<240&&player.z<(RIVER_FORK+31)*seg;i++){
          const old=player.x;
          advanceRaceStep(dt);
          const edge=riverWidth(player.z/seg,-1);
          if(Math.abs(edge+player.x*RIVER_WIDTH-RIVER_CAR_WIDTH*.5)<1e-6)slides++;
          biggestMove=Math.max(biggestMove,Math.abs(old-player.x));
          wallFrames+=Boolean(player.wallContactSide);
        }
        record('left-divider-follows-the-visible-taper-without-a-turbo-hit',
          mouth.left<mouth.right&&slides>30&&wallFrames===0&&biggestMove<.025&&
          player.isBoosting&&player.speed>=player.maxSpeed*1.65-1e-8,{mouth,slides,wallFrames,biggestMove,speed:player.speed});
        reset();
        const pools=riverCourse.hazards.filter(h=>h.kind==='water');
        const area=outline=>Math.abs(outline.reduce((sum,[x,z],i)=>{
          const [nextX,nextZ]=outline[(i+1)%outline.length];
          return sum+x*nextZ-z*nextX;
        },0))*.5;
        const ratios=pools.map(h=>area(h.contactOutline)/area(h.outline));
        record('water-contact-covers-95-percent-of-each-pool',ratios.every(ratio=>Math.abs(ratio-.95)<1e-8),ratios);
        const carHalf=getCarCollisionHalfWidth(player)*RIVER_WIDTH;
        const touchesAt=(h,scale)=>{
          const [[ax,az],[bx,bz]]=h.outline;
          const cornerX=Math.sign(bz-az)*carHalf,cornerZ=Math.sign(ax-bx)*1.35;
          const position={x:(h.x+(ax+bx)*.5*scale+cornerX)/RIVER_WIDTH,
            z:(h.index+((az+bz)*.5*scale+cornerZ)/RIVER_STEP)*seg};
          return riverWaterEntry(h,position,position,carHalf)!==null;
        };
        record('water-margin-lets-tyres-graze-the-visible-rim',
          pools.every(h=>!touchesAt(h,.99)&&touchesAt(h,.97)));
        const [water]=pools;
        for(const car of [player,opponents[0]]){
          car.x=water.x/RIVER_WIDTH;car.z=(water.index-2)*seg;car.speed=4000;car.normalSpeed=3500;
          const drive=()=>{car.z+=riverRaceTravel(car,{x:car.x,z:car.z},dt);};
          drive();const wet=car.speed;
          for(let j=0;j<9;j++)drive();
          record((car===player?'player':'opponent')+'-water-once',wet===3000&&car.speed===wet&&car.normalSpeed===2625&&car.riverSplashAt===raceElapsed,car.speed);
        }
        const far={x:(water.x+water.halfWidth+.99)/RIVER_WIDTH,z:water.index*seg};
        record('dry-line-clears-water',riverWaterEntry(water,far,{x:far.x,z:far.z+30},.95)===null,far);
        const w=riverCourse.halfWidth;
        for(const side of [-1,1]){
          reset();opponents.length=0;
          player.x=side*.80;player.z=570*seg;player.speed=player.normalSpeed=3300;
          advanceRaceStep(dt);render(0);
          record('bank-is-driveable-'+side,player.speed>3300&&riverHeight(570,player.x*w)>2&&player.wallContactSide===0,player.x);
        }
        for(const h of riverCourse.hazards.filter(h=>h.kind==='pillar')){
          reset();opponents.length=0;
          const front=(h.index-(h.halfLength+1.35)/RIVER_STEP)*seg;
          player.z=front-1;player.x=h.x/w;player.speed=player.normalSpeed=5420;
          player.isBoosting=true;player.boostTimer=1;
          advanceRaceStep(dt);
          const stopped=player.speed===0&&player.normalSpeed===0&&!player.isBoosting;
          for(let j=0;j<15;j++)advanceRaceStep(dt);
          const held=player.speed===0&&player.z<=front+.001;
          for(let j=0;j<300;j++){
            keys.left=player.x>.025;keys.right=player.x<-.025;
            advanceRaceStep(dt);
          }
          record('pillar-stops-and-releases-'+h.index+'-'+Math.sign(h.x),stopped&&held&&player.z>(h.index+3)*seg&&player.speed>0,
            {stopped,held,z:Math.round(player.z/seg),speed:Math.round(player.speed)});
        }
        reset();
        const pier=riverCourse.hazards.find(h=>h.kind==='pillar'),racer=opponents[0];
        racer.z=(pier.index-(pier.halfLength+1.35)/RIVER_STEP)*seg-1;racer.x=racer.targetX=pier.x/w;
        racer.speed=racer.normalSpeed=5250;racer.decisionTimer=.1;racer.isBoosting=true;racer.boostTimer=1;
        advanceRaceStep(dt);
        const rivalStopped=racer.speed===0&&racer.normalSpeed===0&&!racer.isBoosting;
        for(let j=0;j<420;j++)advanceRaceStep(dt);
        record('opponent-stops-and-steers-clear',rivalStopped&&racer.z>(pier.index+4)*seg,{rivalStopped,index:racer.z/seg});
        for(const h of riverCourse.hazards.filter(h=>h.kind==='pillar'&&h.x<0)){
          for(const lane of [-.67,0,.67]){
            reset();opponents.length=0;player.x=lane;player.z=(h.index-7)*seg;player.speed=player.normalSpeed=4050;
            player.boosts=0;
            let clear=true;
            while(player.z<(h.index+6)*seg&&clear){advanceRaceStep(dt);clear=player.speed>3000;}
            record('open-passage-'+h.index+'-'+lane,clear&&player.boosts===(lane===0?1:0),
              {speed:Math.round(player.speed),boosts:player.boosts});
          }
        }
        reset();
        const cart=riverCourse.hazards.find(h=>h.kind==='cart');
        const rival=opponents[0];rival.z=cart.index*seg;rival.x=cart.x/w;rival.speed=rival.normalSpeed=3000;
        const graze={x:rival.x+(carHalf+RIVER_CART_HALF_WIDTH*.975)/w,z:rival.z};
        rival.x=graze.x;
        riverRaceTravel(rival,graze,dt);
        record('the-outer-edge-of-the-cart-can-be-grazed',cart.struckAt===null&&rival.speed===3000);
        rival.x=cart.x/w;
        riverRaceTravel(rival,{x:rival.x,z:rival.z},dt);
        record('cart-knocked-out-of-line',cart.struckAt===raceElapsed&&rival.speed===2070,rival.speed);
        reset();
        const thrown=riverCourse.thrownCart;
        const cartIsSet=riverHazardActive(riverCourse,thrown);
        player.z=(thrown.index-44)*seg-3;player.speed=player.normalSpeed=4300;
        advanceRaceStep(dt);
        const throwAt=riverCourse.cartThrowAt,airborne=throwAt!==null&&!riverHazardActive(riverCourse,thrown);
        for(let i=0;i<Math.ceil(RIVER_CART_THROW_SECONDS/dt)+1;i++)advanceRaceStep(dt);
        record('thrown-cart-becomes-a-hazard-only-after-landing',!cartIsSet&&airborne&&
          riverHazardActive(riverCourse,thrown)&&riverCourse.cartThrowAt===throwAt);
        for(const pace of ['normal','turbo','late-turbo']){
          reset();opponents.length=0;
          player.z=(RIVER_SKATERS-124)*seg;player.x=-.36;
          player.speed=player.normalSpeed=player.maxSpeed;
          if(pace==='turbo'){player.speed*=1.65;player.isBoosting=true;player.boostTimer=7;player.fovOffset=-.4;}
          player.boosts=1;
          const pose=i=>riverSkaterPose(riverCourse,i);
          const start=[pose(0),pose(1)],crossings=[[],[]];
          let previous=start,minLead=Infinity,forward=true,grounded=true,landed=0;
          for(let frame=0;frame<1100&&player.z<(RIVER_SKATE_EXIT+38)*seg;frame++){
            keys.left=player.x>-.34;keys.right=player.x<-.38;
            keys.boost=pace==='late-turbo'&&riverCourse.skateTime>.40;
            advanceRaceStep(dt);
            const now=[pose(0),pose(1)];
            for(const [i,p] of now.entries()){
              forward&&=p.x<=previous[i].x&&p.index>=previous[i].index;
              if(Math.abs(p.x)<RIVER_WIDTH)minLead=Math.min(minLead,(p.index-player.z/seg)*RIVER_STEP);
              if(previous[i].x>0&&p.x<=0){
                crossings[i].push(raceElapsed);
                grounded&&=Math.abs(p.lift)<.01&&Math.abs(p.pitch)<.01;
                render(raceElapsed);
              }
              if(previous[i].x>=-RIVER_WIDTH&&p.x<-RIVER_WIDTH&&p.air>0)landed++;
            }
            previous=now;
          }
          record('skaters-cross-in-order-ahead-of-the-player-'+pace,
            start.every(p=>p.x>RIVER_WIDTH)&&crossings.every(c=>c.length===1)&&crossings[1][0]>crossings[0][0]&&
            grounded&&forward&&minLead>5&&landed===2&&previous.every(p=>p.x<-RIVER_WIDTH&&p.roll===1),
            {crossings,grounded,forward,minLead,landed});
        }
        reset();
        // A rival already on the approach can boost after the boards have dropped.
        const fast=opponents[0];opponents.length=1;
        fast.x=-.62;fast.z=1582*seg;fast.speed=fast.normalSpeed=4182;
        player.z=1556*seg;player.speed=4320;
        let closest=Infinity;
        for(let i=0;i<320;i++){
          if(i===46){fast.speed=5940;fast.isBoosting=true;fast.boostTimer=1.2;}
          fast.z+=fast.speed*dt;player.z+=player.speed*dt;
          updateRiverSkaters(riverCourse,dt);
          for(const rider of [0,1]){
            const p=riverSkaterPose(riverCourse,rider);
            if(Math.abs(p.x-fast.x*RIVER_WIDTH)<2)closest=Math.min(closest,(p.index-fast.z/seg)*RIVER_STEP);
          }
        }
        record('nearby-rival-boost-does-not-catch-the-skaters',Number.isFinite(closest)&&closest>3,closest);
        for(const turbo of [false,true]){
          reset();opponents.length=0;
          const tag=turbo?'turbo':'race';
          const rail=RIVER_RAIL.index,frame=riverCourse.frames[rail];
          const trainVertices=()=>{
            const vertices=[];
            drawRiverTrain({face:points=>vertices.push(...points)},riverCourse);
            return vertices.map(p=>(p[0]-frame.point[0])*frame.right[0]+(p[2]-frame.point[2])*frame.right[2]);
          };
          player.z=(rail-RIVER_TRAIN.approach-6)*seg;player.x=0;
          player.normalSpeed=player.maxSpeed;player.speed=player.maxSpeed*(turbo?1.65:1);
          if(turbo){player.isBoosting=true;player.boostTimer=6;player.fovOffset=-.4;}
          const waiting=riverTrainNose(riverCourse)===null&&!trainVertices().length;
          let previous=null,hidden=false,firstTip=null,lead=null,drift=0;
          for(let step=0;step<700&&player.z<(rail-4)*seg;step++){
            keys.left=player.x>.015;keys.right=player.x<-.015;
            advanceRaceStep(dt);
            const nose=riverTrainNose(riverCourse);
            if(nose===null)continue;
            if(previous===null)hidden=!trainVertices().length;
            else drift=Math.max(drift,Math.abs(nose-previous-RIVER_TRAIN.speed*dt));
            previous=nose;
            if(firstTip===null){
              const points=trainVertices();
              if(points.length)firstTip=Math.max(...points);
            }
            if(lead===null&&nose>=0){
              lead=(rail-player.z/seg)*RIVER_STEP;
              render(raceElapsed);
            }
          }
          record('train-emerges-from-behind-the-bridge-house-'+tag,waiting&&hidden&&firstTip!==null&&
            Math.abs(firstTip+RIVER_TRAIN.span)<.25,{waiting,hidden,firstTip});
          record('train-crosses-in-view-at-constant-speed-'+tag,lead>30&&lead<82&&drift<1e-5,{lead,drift});
          // A stopped car can see the entire train depart without triggering it again.
          raceElapsed+=5000;
          record('train-clears-the-span-'+tag,trainVertices().length===0);
        }
        reset();record('fresh-start',cart.struckAt===null&&riverCourse.gates.every(gate=>gate.openedAt===null)&&
          riverCourse.cartThrowAt===null&&riverCourse.trainAt===null&&riverCourse.skateTime===null&&
          player.surfaceVisits.size===0,player.surfaceVisits.size);
        const world=riverCourse,pillars=world.hazards.filter(h=>h.kind==='pillar');
        const [entryGate,exitGate]=world.gates;
        let frames=0,gateOpenedBy=null,splash=false,lastLap=false;
        while(frames++<230/dt&&(!player.finished||opponents.some(car=>car.finishTime===null))){
          const index=player.z/seg;
          const near=pillars.some(h=>Math.abs(index-h.index)<32);
          const target=near?0:index>300&&index<365?water.x/w:(index>700&&index<990?-.68:.22);
          keys.left=player.x>target+.025;keys.right=player.x<target-.025;keys.boost=player.boosts>0&&index>280;
          const old=entryGate.openedAt;advanceRaceStep(dt);
          if(old===null&&entryGate.openedAt!==null)gateOpenedBy=getRaceStandings()[0].driverTag;
          if(Number.isFinite(player.riverSplashAt))splash=true;
          lastLap||=lastLapElapsed!==null;
          if(frames%96===0)render(raceElapsed);
        }
        updateHUD(raceElapsed);showResult();
        const deadline=performance.now()+5000;
        while(!document.getElementById('continueBtn')&&performance.now()<deadline)await new Promise(resolve=>setTimeout(resolve,12));
        const times=[player,...opponents].map(car=>car.finishTime);
        record('first-car-at-about-ten-seconds',entryGate.openedAt>8500&&entryGate.openedAt<11500,
          {seconds:entryGate.openedAt/1000,driver:gateOpenedBy});
        record('exit-gate-breaks-during-full-race',exitGate.openedAt>entryGate.openedAt&&exitGate.openedAt<Math.min(...times));
        record('six-finish-times',times.every(t=>t>60000&&t<200000)&&splash&&!lastLap&&player.lap===2&&
          document.querySelectorAll('.results-table tbody tr').length===6&&readCourseEntries(LEVEL_RIVER).length>0,times);
        document.getElementById('continueBtn').click();
        record('back-to-night-run',!!document.getElementById('lvl13Btn')&&state==='intro',state);
        return checks;
      });
      results.push(...data.map(row=>({...row,name:(fallback?'canvas-':'webgl-')+row.name,pass:row.pass&&!errors.length,errors})));
    }finally{await page.close();}
  }
  return results;
};
