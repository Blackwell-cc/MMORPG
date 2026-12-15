// Still plate from the project's own V99g solo review, without monsters or HUD.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:2});
  await page.goto('http://127.0.0.1:'+(process.env.V99G_PORT||5202)+'/?solo=1&mute=1');
  await page.mouse.move(1040,512);
  await page.waitForFunction(()=>{
    if(!window.__walkReview?.ready)return false;
    const w=window.__upclassGame.scene.scenes[0].world, s=w.mapArtStats();
    return w.monsters.size===0 && s.ready && s.tilesShown>0 && !s.tilesPending && !s.tilesFallback;
  });
  await page.evaluate(()=>document.fonts.ready);
  const img=await page.evaluate(()=>{
    const s=window.__upclassGame.scene.scenes[0];
    if(Math.abs(s.cameras.main.zoom-.805)>.001)throw Error('unexpected zoom');
    return s.world.canvas.toDataURL('image/webp',.94);
  });
  await writeFile(new URL('meadow.webp',import.meta.url),Buffer.from(img.split(',')[1],'base64'));
}finally{await browser.close()}
