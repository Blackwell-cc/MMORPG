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
import {MEADOW_01,TOWN_01} from '@upclass/shared/data/maps.ts';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const require=createRequire(resolve(process.env.PLAYWRIGHT_DIR??join(repo,'previews/npc-motion-v71'),'package.json'));
const {chromium}=require('playwright');
const out=mkdtempSync(join(process.env.MEADOW_TEST_DIR??tmpdir(),'meadow-test-'));
const port=Number(process.env.MEADOW_TEST_PORT??29427);
assert(Number.isInteger(port)&&port>=1024&&port<=65535&&port!==2567);
console.log('Local save and evidence',out);
const server=spawn(process.execPath,['--import','tsx','tools/e2e/test-server.mts','--port',String(port),'--save',join(out,'test.sqlite')],{cwd:repo,windowsHide:true,stdio:['ignore','pipe','inherit']});
let vite,browser,page;
try {
  await new Promise((ok,reject)=>{
    const timer=setTimeout(()=>reject(Error('Server start timeout')),25000);
    server.once('exit',()=>{clearTimeout(timer);reject(Error('Test server stopped'))});
    server.stdout.on('data',b=>{if(b.toString().includes('ws://localhost:'+port)){clearTimeout(timer);ok()}});
  });
  vite=await createServer({root:join(repo,'packages/client'),server:{host:'127.0.0.1',port:29428,strictPort:true},logLevel:'error'});
  await vite.listen();
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--mute-audio','--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400 && r.url().includes('/art/')) errors.push(r.url())});
  const waitMap=id=>page.waitForFunction(id=>{
    const state=window.__upclass?.scene?.link?.state;
    // The room can be connected before the first snapshot arrives.
    if (!state?.players || !state.monsters || !state.drops) return false;
    const v=window.__upclass.view();
    return v?.status==='connected' && v.mapId===id && v.players.some(p=>p.self);
  },id,{timeout:60000});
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
  await page.goto('http://127.0.0.1:29428/?mute=1&name=MeadowCheck&slot=meadowtest&port='+port);
  await waitMap('meadow-01');
  const south=MEADOW_01.links.find(g=>g.id==='town-gate'), north=TOWN_01.links.find(g=>g.id==='meadow-gate');
  await shot('spawn');
  await page.keyboard.press('m');await shot('map');await page.keyboard.press('m');
  await walk(south.arrive);
  await page.waitForFunction(t=>{const p=window.__upclass.predicted();return p&&Math.hypot(p.x-t.x,p.y-t.y)<26},south.arrive,{timeout:60000});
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
  assert.deepEqual(errors,[]);
  console.log('Meadow → village → meadow OK');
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
