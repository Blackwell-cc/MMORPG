// Capture just the V99g meadow layer on a private, non-networked solo page.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const p=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:2});
  await p.goto('http://127.0.0.1:'+(process.env.V99G_PORT||5202)+'/?solo=1&mute=1');
  await p.waitForFunction(()=>{
    if(!window.__walkReview?.ready)return false;
    const s=window.__upclassGame.scene.scenes[0].world.mapArtStats();
    return s.ready && s.tilesShown && !s.tilesPending && !s.tilesFallback;
  });
  const base=await p.evaluate(async()=>{
    const w=window.__upclassGame.scene.scenes[0].world;
    w.players.values=()=>[][Symbol.iterator]();
    w.drawNameplates=()=>{};
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    return w.canvas.toDataURL('image/webp',.96);
  });
  await writeFile(new URL('ground.webp',import.meta.url),Buffer.from(base.split(',')[1],'base64'));
}finally{await browser.close()}
