import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const out=fileURLToPath(new URL('../../coord/screens-v99d/',import.meta.url));
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const browser=await require('playwright').chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1366,height:768}});
const errors=[],results={};
const loopback='http://127.0.0.1:'+(process.env.V99D_PORT||5199)+'/';
page.on('websocket',()=>errors.push('unexpected WebSocket'));
page.on('request',r=>{if(!/^(http:\/\/127\.0\.0\.1:|blob:|data:)/.test(r.url()))errors.push('external asset')});
page.on('pageerror',e=>{console.log('Page error',e.message.slice(0,200));errors.push(e.message)});
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,150))});
const waitForMap=async()=>{
  await page.waitForFunction(()=>{
    const stats=window.__upclassGame?.scene.scenes[0].world.mapArtStats();
    return stats?.ready&&stats.tilesShown>0&&stats.tilesFallback===0&&stats.tilesPending===0;
  },null,{timeout:45000});
  await page.waitForTimeout(550);
};
const read=()=>page.evaluate(()=>({...window.__walkReview}));
try{
  await page.goto(loopback,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__walkReview?.ready,null,{timeout:32000});
  await waitForMap();
  const observe=async(label)=>{
    const state=await read();
    console.log(label,state.mode,state.action,Math.round(state.x),Math.round(state.y),state.face);
    return state;
  };
  const snap=async n=>page.screenshot({path:out+n+'.png'});
  const wait=async action=>page.waitForFunction(a=>window.__walkReview.action===a,action,{timeout:8500});
  async function go(key,action,name,save){
    await page.keyboard.down(key);await wait(action);
    await page.waitForTimeout(220);
    const a=await observe(name+' start');
    await page.waitForTimeout(620);
    const b=await observe(name+' end');
    if(save)await snap(save);
    await page.keyboard.up(key);await wait('idle');await page.waitForTimeout(220);
    const distance=Math.hypot(b.x-a.x,b.y-a.y),speed=distance/(b.now-a.now);
    results[name]={distance,speed,face:b.face,original:b.original};
    console.log(name,Math.round(speed));
    assert(distance>10);
    if(key==='d')assert(b.x>a.x&&b.face===1);
    if(key==='a')assert(b.x<a.x&&b.face===-1);
    if(key==='w')assert(b.y<a.y);
    if(key==='s')assert(b.y>a.y);
    assert.equal(b.original,action==='run');
  }
  const start=await observe('ready');
  assert.equal(start.mode,'jog');assert.equal(start.action,'idle');
  await snap('V99d-start');
  await go('d','jog','jog','V99d-jog');
  await page.click('[data-mode=walk]');
  await go('a','walk','walk','V99d-walk');
  assert(results.jog.speed>results.walk.speed*1.6);
  await page.click('[data-kit]');
  for(const i of [1,2,4,8]){
    await page.click('[data-bit="'+i+'"]');
    await page.waitForFunction(bit=>!(window.__walkReview.bits&bit),i);
  }
  await page.click('[data-bits="15"]');
  await page.waitForFunction(()=>window.__walkReview.bits===15);
  await snap('V99d-gear');
  await page.click('[data-kit]');
  await page.click('[data-mode=classic]');
  await go('a','run','classic');
  await page.click('[data-mode=walk]');
  await go('w','walk','up');
  await go('s','walk','down');
  await page.click('[data-mode=jog]');
  await page.click('[data-fold]');
  assert(await page.locator('.switches').isHidden());
  await page.setViewportSize({width:1920,height:1080});await waitForMap();
  const a=await observe('before click');
  await page.mouse.click(1240,540,{button:'right'});
  await wait('jog');await page.waitForTimeout(370);await snap('V99d-field');
  const b=await observe('after click');assert(b.x>a.x+10);
  results.rightClickMoved=b.x-a.x;
  await page.keyboard.down('a');await page.waitForTimeout(300);await page.keyboard.up('a');
  await wait('idle');await page.click('[data-fold]');
  const zoom=()=>page.evaluate(()=>window.__upclassGame.scene.scenes[0].cameraZoom.percent);
  const z=await zoom();await page.mouse.move(905,562);await page.mouse.wheel(0,-380);
  await page.waitForTimeout(500);const inZ=await zoom();
  await page.keyboard.press('0');await page.waitForTimeout(350);
  results.zoom=[z,inZ,await zoom()];
  console.log('zoom',results.zoom);
  assert(inZ>z&&results.zoom[2]===z);
  await snap('V99d-screen');
  const actors=()=>page.evaluate(()=>{
    const link=window.__upclassGame.scene.scenes[0].link;
    return [link.state.players.size,link.state.monsters.size];
  });
  results.solo=await actors();assert.deepEqual(results.solo,[1,0]);
  await page.goto(loopback+'?hunt=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__walkReview?.ready);
  await waitForMap();
  results.hunt=await actors();console.log('actors',results.solo,results.hunt);
  assert(results.hunt[0]===2&&results.hunt[1]>0);
  await snap('V99d-hunt');
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify(results,null,2)+'\n');
} finally {
  console.log(errors.slice(0,5));await browser.close();
}
