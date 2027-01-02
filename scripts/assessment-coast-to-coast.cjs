// Check the places drivers see, compare the rendered road with and without
// scenery, then drive the closures.
module.exports = async function runCoastToCoast(browser, baseUrl) {
  const results = [];
  for (const viewport of [{width:390,height:844}, {width:1280,height:800}]) {
    const page = await browser.newPage({viewport});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.addInitScript(() => {
        localStorage.setItem('turboDash.playerTag','ACE');
        requestAnimationFrame = () => 0;
      });
      await page.goto(baseUrl);
      const venues = await page.evaluate(() => {
        // Inspect what was actually painted, including duplicate names under
        // different cache keys. Road warnings and place names may repeat.
        const signs = new WeakMap();
        const pen = CanvasRenderingContext2D.prototype, drawText = pen.fillText;
        try {
          pen.fillText = function (text, ...args) {
            if (text.length > 1) signs.set(this.canvas, [...(signs.get(this.canvas) || []), text]);
            return drawText.call(this, text, ...args);
          };
          coastScenery.clear();
          selectLevel(9);
          startRace();
        } finally {
          pen.fillText = drawText;
        }
        const places = new Set(['cityBlock','warehouse','dock','store','garage','diner','farmStand',
          'lodge','lookout','casino','neonMarquee','stripMarquee','coastHouse','coastMarket','beachShack','lifeguard']);
        const images = new Map(), names = new Map(), roofs = new Map(), duplicates = [], missing = [];
        const record = (table,key,index,what) => {
          if (table.has(key)) duplicates.push({what,first:table.get(key),index});
          else table.set(key,index);
        };
        for (const [index,segment] of segments.entries()) {
          for (const {kind,variant} of segment.coastItems || []) {
            if (!places.has(kind)) continue;
            const {image} = getCoastScenery(kind,variant);
            record(images,image,index,kind);
            const label = (signs.get(image) || []).join(' ');
            if (label) record(names,label,index,label);
            if (kind !== 'casino') continue;
            if (!label) missing.push(index);
            // Sample the top of the opaque building, ignoring colour, text and
            // scale. A recoloured hotel with a fresh name is still a copy.
            const {width:w,height:h} = image;
            const data = image.getContext('2d').getImageData(0,0,w,h).data;
            const heights = [];
            for (let x=4; x<w; x+=9) {
              let y=0;
              while (y<h && data[(y*w+x)*4+3]<180) y++;
              heights.push(h-y);
            }
            const tallest = Math.max(...heights);
            if (!tallest) missing.push(index);
            const profile = heights.map(v=>Math.round(v*12/tallest)).join(',');
            record(roofs,profile,index,'casino silhouette');
          }
        }
        return {places:images.size,signs:names.size,casinoProfiles:roofs.size,duplicates,missing};
      });
      results.push({
        name:'coast-to-coast-distinct-venues-'+viewport.width,
        pass:!errors.length && venues.casinoProfiles>=10 && !venues.duplicates.length && !venues.missing.length,
        actual:venues,errors
      });
      const frames = await page.evaluate(() => {
        selectLevel(9);
        startRace();
        state = 'playing';
        opponents = [];
        const mask = document.createElement('canvas');
        mask.width = W;
        mask.height = H;
        const maskCtx = mask.getContext('2d',{willReadFrequently:true});
        const drawScenery = drawCoastScenery, deckOutline = coastOutsideDeck, projectDeck = coastDeckSlices;
        let outsideRoad, projected;
        coastDeckSlices = roads => (projected = projectDeck(roads));
        coastOutsideDeck = (roads, margin) => {
          const outline = deckOutline(roads, margin);
          if (margin === 1.02) outsideRoad = outline;
          return outline;
        };
        const checks = [];
        try {
          for (const [index, subject] of [[548,'towboat'],[579,'towboat'],[668,'towboat'],[695,'towboat'],
              [51,'land'],[197,'land'],[949,'land'],[1724,'land'],[1748,'land'],[2020,'land'],[2234,'land'],[2516,'land'],
              [2775,'land'],[2804,'land'],[2835,'land'],[2884,'land'],[2937,'land'],[2967,'land'],[3015,'land'],[3080,'land'],[3140,'land'],
              [3216,'land'],[3252,'land'],[3452,'land'],[3780,'land'],[3821,'land'],
              [3490,'sailboat'],[3497,'sailboat'],[3703,'sailboat'],[3717,'sailboat'],[3726,'sailboat']]) {
            player.z = (index + .35) * SEGMENT_LENGTH;
            player.x = 0;
            player.speed = 3900;
            player.pitch = segments[index].hillDelta;
            raceElapsed = index * 34;
            for (let i = 0; i < 30; i++) updateCurveCamera(1/60);
            drawCoastScenery = (sprite, ...options) => {
              const kind = sprite.item.kind;
              const tested = subject === 'land' ? kind !== 'cropPlane' && !coastIsBoat(kind) : subject === kind;
              if (!tested) drawScenery(sprite, ...options);
            };
            render(raceElapsed);
            const before = ctx.getImageData(0,0,W,H).data;
            drawCoastScenery = drawScenery;
            render(raceElapsed);
            const after = ctx.getImageData(0,0,W,H).data;
            maskCtx.clearRect(0,0,W,H);
            maskCtx.fill(outsideRoad,'evenodd');
            const outside = maskCtx.getImageData(0,0,W,H).data;
            let water, waterHorizon = Infinity;
            if (subject === 'sailboat') {
              const outline = new Path2D();
              for (const r of projected) {
                if (!r.isVisible || r.segIdx < COAST_PACIFIC_START) continue;
                const edge = r.segIdx >= COAST_PIER_START ? -COAST_PIER_DECK_EDGE : COAST_PACIFIC_SURF_EDGE;
                waterHorizon = Math.min(waterHorizon, r.y2);
                outline.moveTo(r.rx1 - 28*r.w1, r.y1);
                outline.lineTo(r.rx2 - 28*r.w2, r.y2);
                outline.lineTo(r.rx2 + edge*r.w2, r.y2);
                outline.lineTo(r.rx1 + edge*r.w1, r.y1);
                outline.closePath();
              }
              maskCtx.clearRect(0,0,W,H);
              maskCtx.fill(outline);
              water = maskCtx.getImageData(0,0,W,H).data;
            }
            let changed = 0, onRoad = 0, onBank = 0;
            for (let i = 0; i < before.length; i += 4) {
              const difference = Math.abs(before[i]-after[i]) + Math.abs(before[i+1]-after[i+1]) + Math.abs(before[i+2]-after[i+2]);
              if (difference < 20) continue;
              changed++;
              if (outside[i+3] === 0) onRoad++;
              if (water && Math.floor(i/(4*W)) >= Math.ceil(waterHorizon) && water[i+3] === 0) onBank++;
            }
            checks.push({index,subject,changed,onRoad,onBank});
          }
        } finally {
          drawCoastScenery = drawScenery;
          coastOutsideDeck = deckOutline;
          coastDeckSlices = projectDeck;
        }
        return checks;
      });
      const bridgeVisible = frames.some(f=>f.subject==='towboat'&&f.index<605&&f.changed>60)
        && frames.some(f=>f.subject==='towboat'&&f.index>605&&f.changed>60);
      const sailsVisible = frames.some(f=>f.subject==='sailboat'&&f.index<3600&&f.changed>60)
        && frames.some(f=>f.subject==='sailboat'&&f.index>=3722&&f.changed>60);
      results.push({
        name:'coast-to-coast-scenery-stays-off-the-road-'+viewport.width,
        pass: !errors.length && bridgeVisible && sailsVisible && frames.every(f=>f.onRoad===0&&f.onBank===0),
        actual: {frames,bridgeVisible,sailsVisible}, errors
      });
      const routes = await page.evaluate(() => {
        const checks = [];
        for (const index of COAST_GATES.keys()) {
          for (const route of ['bypass','collect','turbo']) {
            startRace();
            state = 'playing';
            opponents = [];
            player.z = (index-54)*SEGMENT_LENGTH;
            player.normalSpeed = player.speed = player.maxSpeed;
            const lane = segments[index].lightning.x;
            const contact = () => (player.z+getPlayerContactDistance())/SEGMENT_LENGTH;
            let boostedAtPickup = false, clean = true;
            if (route==='turbo') player.boosts = 1;
            for (let i=0; i<600 && contact()<index+39; i++) {
              const distance = index-contact();
              keys.boost = route==='turbo' && distance<15 && distance>13;
              // Keep steering down the lane until the last cone, then take
              // a short reaction delay before returning to the open side.
              const target = route!=='bypass' && distance>=-8 ? lane : -Math.sign(lane)*.32;
              keys.left = player.x>target+.025;
              keys.right = player.x<target-.025;
              advanceRaceStep(1/120);
              if (distance>0 && contact()>=index) boostedAtPickup = player.isBoosting;
              if (player.collisionCooldown>0 || player.isSparking) clean = false;
            }
            const approach = segments.slice(index-15,index+32);
            const cones = approach.filter(s=>s.pylon);
            const blocked = approach.some(s=>s.barrier && Math.abs(s.barrier.x-lane)<barrierContactWidth(s.barrier,player));
            const picked = raceScore.pickups===1;
            const pass = contact()>=index+39 && clean && blocked && cones.length>0 && cones.every(s=>s.pylon.active)
              && picked===(route!=='bypass') && (route!=='turbo'||boostedAtPickup);
            checks.push({index,route,clean,blocked,picked,pass});
          }
        }
        return {checks,bolts:segments.filter(s=>s.lightning).length};
      });
      results.push({
        name:'coast-to-coast-turbo-lines-'+viewport.width,
        pass: !errors.length && routes.bolts===9 && routes.checks.length===12 && routes.checks.every(r=>r.pass),
        actual:routes, errors
      });
    } finally {
      await page.close();
    }
  }
  return results;
};
