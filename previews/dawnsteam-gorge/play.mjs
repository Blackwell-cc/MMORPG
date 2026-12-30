import {spawn} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';import {tmpdir} from 'node:os';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const output='previews/dawnsteam-gorge',id='dawnsteam-gorge-01',pines='wildwood-01',glacier='cloudwing-ridge-01';
const {chromium}=createRequire(path.resolve(process.env.PLAYWRIGHT_DIR??'previews/npc-motion-v71','package.json'))('playwright');const env={...process.env};for(const k of ['HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS','WILDWOOD','POLLEN_BELLS','WIND_RISE','MOON_MIRROR','THUNDER_PLATEAU','IRONWHORL_QUARRY','SPIRIT_WRECK','FROSTGLASS_BASIN','EMBERCLIFF_FLATS','SHADOWVEIL_PAVILION','WINTERSTORM_PASS','WHITECROWN_GLACIER','JADECRAG_VALLEY','CLOUDWING_RIDGE','DAWNSTEAM_GORGE'])env['UPCLASS_'+k]='1';
const temp=fs.mkdtempSync(path.join(tmpdir(),'upclass-dawnsteam-')),save=path.join(temp,'only-test.sqlite');const port=29996,vitePort=29995,base='http://127.0.0.1:';
for(const p of [port,vitePort])assert(!(await fetch(base+p).catch(()=>null)),'occupied '+p);
const child=(args)=>{const p=spawn(process.execPath,args,{env,stdio:['ignore','pipe','pipe']});p.stdout.on('data',d=>{if(/localhost|ready|ทดสอบ ws/.test(String(d)))console.log(String(d).trim())});p.stderr.on('data',d=>console.log(String(d).slice(0,250)));return p};
async function ready(url){for(let i=0;i<180;i++){const r=await fetch(url).catch(()=>null);if(r&&(r.ok||url.endsWith('/health')))return;await new Promise(r=>setTimeout(r,250))}throw Error('not ready '+url)}
const code=`import {configureFieldRoom} from './packages/server/src/rooms/config.ts'; configureFieldRoom({farmCrowd:false}); process.argv=[process.execPath,'tools/e2e/test-server.mts','--port',${JSON.stringify(String(port))},'--save',${JSON.stringify(save)},'--start-map',${JSON.stringify(id)}]; await import('./tools/e2e/test-server.mts');`;
const server=child(['--import','tsx','--input-type=module','-e',code]);const vite=child(['node_modules/vite/bin/vite.js','--config','packages/client/vite.config.ts','--host','127.0.0.1','--port',String(vitePort),'packages/client']);let browser;const errors=[],requests=new Set();
try{
 await ready(base+port+'/health');await ready(base+vitePort);browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--use-angle=d3d11']});
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{const u=new URL(r.url()).pathname;if(u.includes('/art/dawnsteam-gorge-01/')){if(r.ok())requests.add(u);else errors.push(u+' '+r.status())}});
 await page.addInitScript(()=>{window.__windStroke=0;window.__fogStops=0;const old=CanvasRenderingContext2D.prototype.stroke;CanvasRenderingContext2D.prototype.stroke=function(...a){if(this.strokeStyle==='#d4fdf1')window.__windStroke++;return old.apply(this,a)};const add=CanvasGradient.prototype.addColorStop;CanvasGradient.prototype.addColorStop=function(offset,color){if(color==='rgba(238,246,240,.20)')window.__fogStops++;return add.call(this,offset,color)}});
 const shot=async(name)=>{await page.waitForTimeout(600);await page.screenshot({path:output+'/'+name+'.jpg',quality:94})};
 async function entered(map){await page.waitForFunction(m=>window.__upclass?.scene?.link?.state?.mapId===m&&window.__upclass?.predicted(),map,{timeout:120000});await page.locator('#arrival').waitFor({state:'hidden',timeout:85000});await page.locator('.map-cover').waitFor({state:'hidden',timeout:85000});}
 const pos=()=>page.evaluate(()=>{const p=window.__upclass.predicted();return [p.x,p.y]});
 const start=async(x,y)=>{const at=await page.evaluate(({x,y})=>{const sc=window.__upclass.scene,p=window.__upclass.predicted(),t=performance.now();return sc.clickMove.start(p,{x,y,kind:'ground'},t)?t:null},{x,y});assert(at!==null,`path ${x},${y}`);return at};
 const walk=async(x,y,name)=>{const at=await start(x,y);const log=await page.waitForFunction(t=>{const r=window.__upclass.scene.clickMove.log.find(r=>r.at===t);return r?.stop?r.stop:false},at,{timeout:100000});assert.equal(await log.jsonValue(),'arrived',name);const p=await pos();assert(Math.hypot(p[0]-x,p[1]-y)<45,JSON.stringify(p));await shot(name);console.log(name,p)};
 await page.goto(base+vitePort+'/?mute=1&port='+port+'&map='+id+'&name=DawnsteamTest&slot=dawnsteam',{waitUntil:'domcontentloaded'});await page.locator('.nm-submit').waitFor({state:'visible',timeout:55000});await page.locator('.nm-submit').click();await entered(id);await shot('south');
 await page.keyboard.press('m',{delay:60});await page.locator('.wmap-continent').waitFor({state:'visible'});await page.locator('.wmap-continent').click();await page.locator('svg .ua-zone[data-key="n-01"]').waitFor({state:'visible'});await page.locator('svg .ua-zone[data-key="n-01"]').click();assert.match(await page.locator('.u-atlas aside').innerText(),/หุบผาธารอรุณ/);await shot('atlas');await page.keyboard.press('Escape',{delay:60});await page.keyboard.press('Escape',{delay:60});
 // Start with a continuous real east-to-south journey, including the two returns.
 // If the click path stops without a room transition, include the actual position and path trace.
 const transfer=async(x,y,map,name)=>{
  const at=await start(x,y);
  await page.waitForFunction(({at,map})=>{const sc=window.__upclass.scene;return sc?.link?.state?.mapId===map||sc?.clickMove?.log?.find(r=>r.at===at)?.stop},{at,map},{timeout:120000});
  try{await page.waitForFunction(m=>window.__upclass?.scene?.link?.state?.mapId===m,map,{timeout:12000})}catch{
   const state=await page.evaluate(({at})=>{const sc=window.__upclass?.scene,p=window.__upclass?.predicted();return {map:sc?.link?.state?.mapId,x:p?.x,y:p?.y,entry:sc?.clickMove?.log?.find(r=>r.at===at)}},{at});
   throw Error('gate transfer failed '+JSON.stringify(state));
  }
  await entered(map);await shot(name);return pos();
 };
 let p=await transfer(11028,2747,glacier,'glacier-return');assert(Math.hypot(p[0]-868,p[1]-2950)<80,JSON.stringify(p));
 let q=await transfer(253,2950,id,'east-roundtrip');assert(Math.hypot(q[0]-10462,q[1]-2747)<80,JSON.stringify(q));
 p=await transfer(4312,6141,pines,'pines-return');assert(Math.hypot(p[0]-3858,p[1]-771)<80,JSON.stringify(p));
 q=await transfer(3858,494,id,'south-roundtrip');assert(Math.hypot(q[0]-4312,q[1]-5703)<80,JSON.stringify(q));
 await walk(2324,2444,'falls');await walk(1650,4646,'hidden-pool');await walk(5740,3600,'ravine');await walk(7535,3110,'secret-approach');await walk(7869,2963,'secret-entry');await walk(7869,2559,'secret-cleft');await walk(8071,1966,'secret-exit');await walk(9095,1407,'boss-reserve');await walk(7869,2559,'secret-return');await walk(7869,2963,'secret-return-entry');
 const counts=await page.evaluate(()=>({wind:window.__windStroke,fog:window.__fogStops}));assert(counts.wind>0&&counts.fog>0,'ripple and steam draw calls missing');console.log('Weather draw counts',counts);
 assert(requests.size>10);assert.deepEqual(errors,[]);
 fs.writeFileSync(output+'/runtime-verification.json',JSON.stringify({revision:'V3',requests:requests.size,boss:true,cleft:true,roundtripCleft:true,ripples:counts.wind,steam:counts.fog,cloudwingRoundtrip:true,wildwoodRoundtrip:true,gateArrival:q},null,2)+'\n');
 console.log('Real browser: four gate transfers, hidden path in both directions, actual tiles, boss walk, ripples and steam verified.');
}catch(e){if(browser)console.log('browser evidence failed',e.message);throw e}finally{await browser?.close();server.kill();vite.kill()}
