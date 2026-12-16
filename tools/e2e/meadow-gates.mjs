// Smoke test on an isolated local server and a disposable save. Never joins the owner's player session.
// Run with node --import tsx tools/e2e/meadow-gates.mjs (PLAYWRIGHT_DIR and CHROME_PATH optional).
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
// --forest opts only the disposable server and its Vite client into G9.32.
const layers=process.argv.includes("--layers");
const crystal=layers || process.argv.includes("--crystal");
process.env.UPCLASS_CRYSTAL_CAVERN=crystal?"1":"0";
const grove=crystal || process.argv.includes("--grove");
const mill=grove || process.argv.includes("--mill");
assert(!(grove && process.argv.includes("--bridge-closed")), "Use --mill --bridge-closed for the disabled route");
const amber=mill && !process.argv.includes("--bridge-closed");
process.env.UPCLASS_WINDMILL=mill?"1":"0";
process.env.UPCLASS_AMBER_BRIDGE=amber?"1":"0";
const camp=mill || process.argv.includes("--camp");
process.env.UPCLASS_CARAVAN_CAMP=camp?"1":"0";
const western=camp || process.argv.includes("--west");
const forest=western || process.argv.includes("--forest");
process.env.UPCLASS_WEST_FIELDS=western?"1":"0";
process.env.UPCLASS_HOLLOWWOOD=forest?"1":"0";
const {HOLLOWWOOD_01,MEADOW_01,TOWN_01,FOREST_STAIRS,WATCHTOWER,CARAVAN_CAMP,WINDMILL_BLUFF,AMBER_ROOT,CRYSTAL_CAVERN}=await import("@upclass/shared/data/maps.ts");
const repo=fileURLToPath(new URL('../../',import.meta.url));
const require=createRequire(resolve(process.env.PLAYWRIGHT_DIR??join(repo,'previews/npc-motion-v71'),'package.json'));
const {chromium}=require('playwright');
const out=mkdtempSync(join(process.env.MEADOW_TEST_DIR??tmpdir(),'meadow-test-'));
const port=Number(process.env.MEADOW_TEST_PORT??29427);
assert(Number.isInteger(port)&&port>=1024&&port<=65535&&port!==2567);
console.log('Local save and evidence',out);
const server=spawn(process.execPath,['--import','tsx','tools/e2e/test-server.mts','--port',String(port),'--save',join(out,'test.sqlite'),...(forest?['--start-map',crystal?CRYSTAL_CAVERN.id:grove?AMBER_ROOT.id:mill?WINDMILL_BLUFF.id:camp?CARAVAN_CAMP.id:western?FOREST_STAIRS.id:HOLLOWWOOD_01.id]:[])],{cwd:repo,windowsHide:true,stdio:['ignore','pipe','inherit']});
let vite,browser,page;
try {
  await new Promise((ok,reject)=>{
    const timer=setTimeout(()=>reject(Error('Server start timeout')),120000);
    server.once('exit',()=>{clearTimeout(timer);reject(Error('Test server stopped'))});
    server.stdout.on('data',b=>{if(b.toString().includes('ws://localhost:'+port)){clearTimeout(timer);ok()}});
  });
  vite=await createServer({root:join(repo,'packages/client'),server:{host:'127.0.0.1',port:29428,strictPort:true},logLevel:'error'});
  await vite.listen();
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--mute-audio','--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  let badgeLoaded=false;
  page.on('response',r=>{if(r.url().endsWith('/art/hollowwood/rings.webp') && r.ok()) badgeLoaded=true});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400 && r.url().includes('/art/')) errors.push(r.url())});
  const waitMap=id=>page.waitForFunction(id=>{
    const state=window.__upclass?.scene?.link?.state;
    // The room can be connected before the first snapshot arrives.
    if (!state?.players || !state.monsters || !state.drops) return false;
    const v=window.__upclass.view();
    return v?.status==='connected' && v.mapId===id && v.players.some(p=>p.self);
  },id,{timeout:120000});
  const position=()=>page.evaluate(()=>window.__upclass?.predicted());
  const shot=async name=>{await page.waitForTimeout(1300);await page.screenshot({path:join(out,name+'.jpg'),quality:93})};
  const walk=async ({x,y})=>{
    console.log('walk to',x,y);
    const started=await page.evaluate(({x,y})=>{
      const api=window.__upclass;
      return api.scene.clickMove.start(api.predicted(),{x,y,kind:'ground'},performance.now());
    },{x,y});
    assert(started,'no route');
  };
  const checkArrival=async (id,target)=>{
    await waitMap(id);
    const p=await position();
    console.log(id,Math.round(p.x),Math.round(p.y));
    assert(Math.hypot(p.x-target.x,p.y-target.y)<24,'Unexpected arrival');
  };
  await page.addInitScript(()=>setInterval(()=>{
    const naming=window.__upclass?.naming?.();
    if(naming?.flow.phase==="editing")naming.submit();
  },200));
  await page.goto('http://127.0.0.1:29428/?mute=1&name=MeadowCheck&slot=meadowtest&port='+port,{timeout:120000});
  await waitMap(crystal?CRYSTAL_CAVERN.id:grove?AMBER_ROOT.id:mill?WINDMILL_BLUFF.id:camp?CARAVAN_CAMP.id:western?FOREST_STAIRS.id:forest?HOLLOWWOOD_01.id:MEADOW_01.id);
  if (western) {
    const [north,east,south]=FOREST_STAIRS.links;
    const [bridge,caravan]=WATCHTOWER.links;
    const pass=HOLLOWWOOD_01.links.find(g=>g.id==="moss-pass");
    const village=TOWN_01.links.find(g=>g.id==="steps-gate");
    const reach=async (t,name)=>{
      await walk(t);
      await page.waitForFunction(g=>{
        const p=window.__upclass.predicted();
        return p && Math.hypot(p.x-g.x,p.y-g.y)<30;
      },t,{timeout:90000});
      await shot(name);
    };
    const transfer=async (gate,dest,name)=>{
      await walk(gate);
      await checkArrival(gate.to,dest.arrive);
      await shot(name);
    };
    const inspect=async (area,expectedClosed)=>{
      assert.equal(await page.evaluate(()=>window.__upclass.view().monsters.length),0);
      await page.keyboard.press("m");await shot(area.id+"-map");
      const map=await page.evaluate(()=>window.__upclass.worldMap.read());
      assert(map.open && map.exits.length===area.links.length && map.closedExits.length===expectedClosed,JSON.stringify(map));
      if (area.id===AMBER_ROOT.id || area.id===CRYSTAL_CAVERN.id) {
        assert(await page.evaluate(()=>{
          const marker=document.querySelector(".wmap-self").getBoundingClientRect();
          const tag=document.querySelector(".wmap-label.bridge-landing .wmap-tag").getBoundingClientRect();
          return marker.width>0 && tag.width>0 &&
            (marker.right < tag.left || marker.left > tag.right ||
             marker.bottom < tag.top || marker.top > tag.bottom);
        }),"player marker overlaps southern exit label");
      }
      await page.keyboard.press("m");
    };
    if (layers) {
      // Walk the chain of six rebuilt fields in both directions on one save.
      const maps=[CRYSTAL_CAVERN,AMBER_ROOT,WINDMILL_BLUFF,CARAVAN_CAMP,WATCHTOWER,FOREST_STAIRS];
      const focus=[[2825,1682],[4253,2646],[3060,1675],[3404,2180],[1180,1690],[2907,1700]];
      const visit=async i=>{
        const area=maps[i], [x,y]=focus[i];
        assert(!area.paintedInGround);
        await reach({x,y},area.id+"-play");
        await page.waitForFunction(()=>{
          const s=window.__upclassMapArt?.();
          return s?.ready && s.tilesLoaded>=s.tilesShown && s.tilesShown>=2 && !s.tilesFallback && s.propsDrawn>0;
        },null,{timeout:45000});
        const stats=await page.evaluate(()=>window.__upclassMapArt());
        console.log(area.id,stats.tilesShown,"visible tiles",stats.propsDrawn,"props",stats.failures,"failures");
        assert.equal(stats.failures,0);
        await inspect(area,0);
      };
      const cross=async(i,j)=>{
        const a=maps[i],b=maps[j];
        await transfer(a.links.find(g=>g.to===b.id),b.links.find(g=>g.to===a.id),b.id+"-from-"+a.id);
      };
      await visit(0);
      for(let i=1;i<maps.length;i++){await cross(i-1,i);await visit(i)}
      for(let i=maps.length-1;i>0;i--)await cross(i,i-1);
      await page.reload();await checkArrival(maps[0].id,maps[0].links[1].arrive);
      console.log("G9.49 six playable maps, six panels, ten transfers and reconnect OK");
    } else if (crystal) {
      const [west,south]=CRYSTAL_CAVERN.links;
      const east=MEADOW_01.links.find(g=>g.id==="crystal-gate");
      const northGate=AMBER_ROOT.links.find(g=>g.id==="crystal-cave");
      const site=async id=>reach(CRYSTAL_CAVERN.landmarks.find(l=>l.id===id),id);
      await site("geode");
      await site("spring");
      await transfer(west,east,"meadow-east");
      await transfer(east,west,"crystal-west");
      await page.reload();await checkArrival(CRYSTAL_CAVERN.id,west.arrive);
      await site("ruins");
      await site("camp");
      await site("roots");
      await transfer(south,northGate,"grove-north");
      await inspect(AMBER_ROOT,0);
      await transfer(northGate,south,"crystal-south");
      await inspect(CRYSTAL_CAVERN,0);
      await page.reload();await checkArrival(CRYSTAL_CAVERN.id,south.arrive);
      await reach({x:west.x+126,y:west.y},"pass");
      await reach({x:south.x,y:south.y-126},"arch");
      console.log("G9.47 four transfers, two reconnects, both panels and all five sites OK");
    } else if (grove) {
      const [south,west,cave]=AMBER_ROOT.links;
      const arch=TOWN_01.links.find(g=>g.id==="amber-gate");
      const bridge=WINDMILL_BLUFF.links.find(g=>g.id==="amber-bridge");
      await reach({x:4690,y:2325},"heart");
      await reach(AMBER_ROOT.landmarks.find(l=>l.id==="heart"),"roots");
      await transfer(west,arch,"town-east");
      await transfer(arch,west,"grove-west");
      await page.reload();await checkArrival(AMBER_ROOT.id,west.arrive);
      await reach(AMBER_ROOT.landmarks.find(l=>l.id==="deer"),"deer");
      const before=await page.evaluate(()=>window.__upclass.town.transferLog().length);
      await reach(cave,"crystal-closed");
      assert.equal(await page.evaluate(()=>window.__upclass.town.transferLog().length),before);
      assert.equal(await page.evaluate(()=>window.__upclass.view().mapId),AMBER_ROOT.id);
      await reach(AMBER_ROOT.landmarks.find(l=>l.id==="hut"),"woodcutters");
      await transfer(south,bridge,"mill-north");
      await transfer(bridge,south,"grove-south");
      await inspect(AMBER_ROOT,1);
      await page.reload();await checkArrival(AMBER_ROOT.id,south.arrive);
      await reach({x:south.x,y:south.y-135},"bridge");
      console.log("G9.45 four transfers, two reconnects, forest panel and locked cave OK");
    } else if (mill) {
      const [west,north]=WINDMILL_BLUFF.links;
      const cliff=CARAVAN_CAMP.links.find(g=>g.id==="cliff-pass");
      await shot("crossroads");await inspect(WINDMILL_BLUFF,amber?0:1);
      await reach(WINDMILL_BLUFF.landmarks.find(l=>l.id==="mill"),"mill");
      await transfer(west,cliff,"camp-east");
      await transfer(cliff,west,"mill-west");
      await page.reload();await checkArrival(WINDMILL_BLUFF.id,west.arrive);
      if (amber) {
        const [south]=AMBER_ROOT.links;
        await transfer(north,south,"forest-south");
        await inspect(AMBER_ROOT,1);
        await page.reload();await checkArrival(AMBER_ROOT.id,south.arrive);
        await reach({x:south.x,y:south.y-135},"landing");
        await transfer(south,north,"mill-north");
        console.log("G9.42 both pairs, four transfers, both panels and reconnects OK");
      } else {
        const before=await page.evaluate(()=>window.__upclass.town.transferLog().length);
        await reach(north,"bridge-closed");
        assert.equal(await page.evaluate(()=>window.__upclass.town.transferLog().length),before);
        assert.equal(await page.evaluate(()=>window.__upclass.view().mapId),WINDMILL_BLUFF.id);
        console.log("G9.42 west connected and north locked OK");
      }
    } else if (camp) {
      const [checkpoint,road,cliff]=CARAVAN_CAMP.links;
      const townGate=TOWN_01.links.find(g=>g.id==="camp-gate");
      await shot("camp");await inspect(CARAVAN_CAMP,1);
      await reach(CARAVAN_CAMP.landmarks.find(l=>l.id==="tents"),"tents");
      await transfer(checkpoint,townGate,"town-south");
      await transfer(townGate,checkpoint,"camp-north");
      await page.reload();await checkArrival(CARAVAN_CAMP.id,checkpoint.arrive);
      await transfer(road,caravan,"tower-east");
      await transfer(caravan,road,"camp-west");
      const before=await page.evaluate(()=>window.__upclass.town.transferLog().length);
      await reach(cliff,"cliff-locked");
      assert.equal(await page.evaluate(()=>window.__upclass.town.transferLog().length),before);
      assert.equal(await page.evaluate(()=>window.__upclass.view().mapId),CARAVAN_CAMP.id);
      console.log("G9.39 four transfers, map panel, reconnect and locked cliff OK");
    } else {
      await shot("steps");await inspect(FOREST_STAIRS,0);
      await transfer(north,pass,"forest-return");
      await transfer(pass,north,"north");
      await transfer(east,village,"town");
      await transfer(village,east,"east");
      await reach(FOREST_STAIRS.landmarks.find(l=>l.id==="sun"),"sun");
      await transfer(south,bridge,"bridge");
      await inspect(WATCHTOWER,1);
      await page.reload();await checkArrival(WATCHTOWER.id,bridge.arrive);
      await reach(WATCHTOWER.spawn,"tower");
      const before=await page.evaluate(()=>window.__upclass.town.transferLog().length);
      await reach(caravan,"camp-closed");
      assert.equal(await page.evaluate(()=>window.__upclass.town.transferLog().length),before);
      await transfer(bridge,south,"south");
      console.log("G9.35 six transfers, both map panels, reconnect and locked caravan OK");
    }
  } else if (forest) {
    const [east,pass]=HOLLOWWOOD_01.links;
    const west=MEADOW_01.links.find(l=>l.id==="hollow-gate");
    assert.equal(west.to,HOLLOWWOOD_01.id);
    const reach=async goal=>{
      await walk(goal);
      await page.waitForFunction(t=>{
        const p=window.__upclass.predicted();
        return p && Math.hypot(p.x-t.x,p.y-t.y)<26;
      },goal,{timeout:150000});
    };
    await checkArrival(HOLLOWWOOD_01.id,HOLLOWWOOD_01.spawn);
    await shot("fork");
    await page.keyboard.press("m");await shot("forest-map");
    const map=await page.evaluate(()=>window.__upclass.worldMap.read());
    assert(map.open && map.exits.length===2 && map.closedExits.length===1,JSON.stringify(map));
    await page.keyboard.press("m");
    await reach(pass);await shot("moss-pass");
    assert.equal(await page.evaluate(()=>window.__upclass.view().mapId),HOLLOWWOOD_01.id);
    assert.equal(await page.evaluate(()=>window.__upclass.town.transferLog().length),0);
    await reach(east.arrive);await shot("east");
    await walk(east);await checkArrival(MEADOW_01.id,west.arrive);await shot("meadow");
    await walk(west);await checkArrival(HOLLOWWOOD_01.id,east.arrive);await shot("return");
    assert(badgeLoaded,"Forest badge failed to load");
    assert.equal(await page.evaluate(()=>window.__upclass.view().monsters.length),0);
    assert.equal(await page.evaluate(()=>window.__upclass.town.transferLog().length),2);
    await page.reload();await waitMap(HOLLOWWOOD_01.id);await shot("resume");
    // A reload within the reconnect window resumes the existing seat.
    await checkArrival(HOLLOWWOOD_01.id,east.arrive);
    if(process.argv.includes("--tour")){
      for(const id of ["rings","pool","caps","white"]){
        await reach(HOLLOWWOOD_01.landmarks.find(l=>l.id===id));await shot(id);
      }
    }
    console.log("Forest → meadow → forest, locked steps, map and rejoin OK");
  } else {
    const south=MEADOW_01.links.find(g=>g.id==='town-gate'), north=TOWN_01.links.find(g=>g.id==='meadow-gate');
    await shot('spawn');
    await page.keyboard.press('m');await shot('map');await page.keyboard.press('m');
    await walk(south.arrive);
    await page.waitForFunction(t=>{const p=window.__upclass.predicted();return p&&Math.hypot(p.x-t.x,p.y-t.y)<26},south.arrive,{timeout:120000});
    await shot('south');
    await walk(south);await checkArrival('town-01',north.arrive);await shot('town');
    await walk(north);await checkArrival('meadow-01',south.arrive);await shot('return');
    if (process.argv.includes('--all')) {
      for (const id of ['crystal-gate','reserve-gate','hollow-gate']) {
        const gate=MEADOW_01.links.find(l=>l.id===id);
        assert.equal(gate.to,null);
        const before=await page.evaluate(()=>window.__upclass.town.transferLog().length);
        await walk(gate);
        await page.waitForFunction(g=>{
          const p=window.__upclass.predicted();
          return p && Math.hypot(p.x-g.x,p.y-g.y)<g.radius;
        },gate,{timeout:75000});
        await shot(id);
        const rail=page.locator('.ahud-rail');
        const opacity=()=>rail.evaluate(el=>Number(getComputedStyle(el).opacity));
        if (id==='crystal-gate') {
          assert(await opacity()<0.2,'East approach must remain visible');
          const button=rail.locator('.ahud-mini-ctl button:enabled').first();
          await button.hover({timeout:4000});
          await page.waitForTimeout(300);
          assert.equal(await opacity(),1);
          await page.mouse.move(500,450);
        } else assert.equal(await opacity(),1);
        assert.equal(await page.evaluate(()=>window.__upclass.view().mapId),'meadow-01');
        assert.equal(await page.evaluate(()=>window.__upclass.town.transferLog().length),before);
        console.log(id,'locked OK');
      }
    }
    console.log('Meadow → village → meadow OK');
  }
  assert.deepEqual(errors,[]);
} catch(e) {
  if(page) {
    console.error(await page.evaluate(()=>[window.__upclass?.view()?.status,window.__upclass?.predicted(),window.__upclass?.scene.clickMove?.log.slice(-1)]).catch(()=>null));
    await page.screenshot({path:join(out,'error.jpg')}).catch(()=>{});
  }
  throw e;
} finally {
  if(server.exitCode===null){const done=once(server,'exit');server.kill();await done}
  await browser?.close();await vite?.close();
}
