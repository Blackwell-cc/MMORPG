// Run with Node 24 and Playwright + Chrome from a full checkout.
const fs = require('node:fs'), {chromium}=require('playwright');
process.chdir(__dirname);
const data=(f)=>'data:image/'+f.split('.').pop()+';base64,'+fs.readFileSync(f).toString('base64');
const save=(f,url)=>fs.writeFileSync(f,Buffer.from(url.split(',')[1],'base64'));
(async()=>{
 const {createRig}=await import('../../../packages/client/src/art/world/cleric-ii/rig.mjs');
 const {layers}=await import('../../../packages/client/src/art/world/cleric-ii/layers.mjs');
 const rig=createRig([]), poses=[rig.pose(0),rig.pose(1)];
 const browser=await chromium.launch({channel:'chrome'});
 try {
 const page=await browser.newPage();
 page.on('console',m=>console.log(m.text()));
 await page.addScriptTag({path:'parts.js'});
 const sources=['../redesign/equipment.png','silk.png',...['dawn-bishop','apostate'].map(s=>'../../../packages/client/public/art/cleric-career/'+s+'.webp')];
 const result=await page.evaluate(async args=>window.build(...args),[sources.map(data),JSON.parse(JSON.stringify(poses)),layers]);
 const files={};
 for(const [id,key] of ['dawn','apostate'].entries()){
  fs.mkdirSync(key,{recursive:true});
  for(const p of result.parts[id]){
   p.file=key+'/'+p.name+'.png';save(p.file,p.img);files[p.file]=p.img;delete p.img;
  }
 }
 for(const [key,url] of Object.entries(result.shots))save(key+'.png',url);
 fs.writeFileSync('manifest.json',JSON.stringify({frame:[1040,1360],origin:[640,1300],parts:result.parts,checks:result.checks},null,2)+'\n');
 if(fs.existsSync('template.html')){
   const html=fs.readFileSync('template.html','utf8').replace('/*PARTS*/',JSON.stringify(result.parts)).replace('/*IMAGES*/',JSON.stringify(files)).replace('/*NAMES*/',JSON.stringify(require('../redesign/items.json').items)).replace('/*ICONS*/',JSON.stringify(require('../redesign/items.json').items.map(i=>data('../redesign/'+i.file)))).replace('/*SPLIT*/',result.shots.pieces);
   fs.writeFileSync('review.html',html);
   const url=require('node:url').pathToFileURL(process.cwd()+'/review.html').href;
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   for(const [width,height] of [[1440,900],[390,844]]){
     await page.setViewportSize({width,height});await page.goto(url);
     await page.waitForSelector('body[data-ready=yes]',{timeout:15000});
     const ok=await page.evaluate(()=>document.body.scrollWidth<=innerWidth);
     if(!ok)throw Error('horizontal overflow');
     if(width>600)await page.screenshot({path:'viewer.png'});
     for(const id of [0,1]){
       const card=page.locator('article').nth(id);
       for(let j=0;j<5;j++){
         const btn=card.locator('.gear button').nth(j);
         await btn.click();if(await btn.getAttribute('aria-pressed')!=='false')throw Error('swap failed');
       }
       if(await card.locator('canvas').getAttribute('data-mask')!=='0')throw Error('default failed');
     }
     await page.click('#all');await page.click('#mirror');
     await page.locator('canvas').first().click();await page.waitForSelector('dialog[open]');
     await page.keyboard.press('Escape');await page.click('#pieces');await page.waitForSelector('dialog[open]');
     await page.keyboard.press('Escape');await page.click('#reset');
     console.log('Viewer OK',width);
   }
   if(errors.length)throw Error(errors.join(', '));
 }
 console.log(result.checks);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
