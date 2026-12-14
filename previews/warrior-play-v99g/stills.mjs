// Two deterministic stills on an isolated page. The timing and input tests
// in verify.mjs use a separate Chrome session running at normal speed.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const out=fileURLToPath(new URL('../../coord/screens-v99g/',import.meta.url));
const browser=await require('playwright').chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  await page.clock.install();
  await page.goto('http://127.0.0.1:'+(process.env.V99G_PORT||5202)+'/');
  await page.waitForFunction(()=>{
    if(!window.__walkReview?.ready)return false;
    const map=window.__upclassGame.scene.scenes[0].world.mapArtStats();
    return map.ready&&map.tilesShown>0&&map.tilesPending===0&&map.tilesFallback===0;
  },null,{timeout:45000});
  assert((await page.title()).endsWith('V99g'));
  await page.mouse.move(1380,550);
  const clock=await page.evaluate(()=>Date.now());
  await page.clock.pauseAt(new Date(clock+2500));
  await page.clock.runFor(192);
  await page.keyboard.down('q');
  await page.clock.runFor(176);
  await page.keyboard.up('q');
  const read=()=>page.evaluate(()=>{
    const {action,hand,seal,fan}=window.__walkReview;
    return {action,y:hand.y,cast:seal?.age,age:fan?.age};
  });
  const high=await read();console.log(high);
  assert(high.action==='skill'&&high.y<-290&&high.cast<.2);
  await page.screenshot({path:out+'V99g-cast.png'});
  await page.clock.runFor(192);
  let low=await read();
  for(let frame=0;frame<10&&!(low.age>=.123);frame++){
    await page.clock.runFor(16);
    low=await read();
  }
  console.log(low);
  assert(low.action==='skill'&&low.y>-170&&low.age>=.123&&low.age<.16);
  await page.screenshot({path:out+'V99g-sweep.png'});
}finally{await browser.close()}
