import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const root=process.cwd(),output='previews/world-ground-detail';
const {chromium}=createRequire(path.resolve(process.env.PLAYWRIGHT_DIR??'previews/npc-motion-v71','package.json'))('playwright');
const env={...process.env};
for(const k of ['HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS','WILDWOOD','POLLEN_BELLS','WIND_RISE','MOON_MIRROR','THUNDER_PLATEAU','IRONWHORL_QUARRY','SPIRIT_WRECK','FROSTGLASS_BASIN','EMBERCLIFF_FLATS','SHADOWVEIL_PAVILION'])env['UPCLASS_'+k]='1';
const temp=fs.mkdtempSync(path.join(tmpdir(),'upclass-ground-all-'));
const port=29976,vitePort=29975, base='http://127.0.0.1:';
for(const p of [port,vitePort])assert(!(await fetch(base+p).catch(()=>null)),'occupied '+p);
const child=(args)=>{const p=spawn(process.execPath,args,{env,stdio:['ignore','pipe','pipe']});p.stdout.on('data',d=>{if(/localhost|ready|ทดสอบ ws/.test(String(d)))console.log(String(d).trim())});p.stderr.on('data',d=>console.log(String(d).slice(0,200)));return p};
async function ready(url){for(let i=0;i<160;i++){const r=await fetch(url).catch(()=>null);if(r&&(r.ok||url.endsWith("/health")))return;await new Promise(r=>setTimeout(r,250))}throw Error('not ready '+url)}
const vite=child(['node_modules/vite/bin/vite.js','--config','packages/client/vite.config.ts','--host','127.0.0.1','--port',String(vitePort),'packages/client']);
let browser; const rows=[];
try{
 await ready(base+vitePort);browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--use-angle=d3d11']});
 for(const [id,folder] of [['meadow-01','v64'],['frostglass-basin-01','frostglass-basin-01'],['embercliff-flats-01','embercliff-flats-01'],['moon-mirror-01','moon-mirror-01'],['town-01','v69']]){
  const save=path.join(temp,id+'.sqlite');const code=`import {configureFieldRoom} from './packages/server/src/rooms/config.ts'; configureFieldRoom({farmCrowd:false}); process.argv=[process.execPath,'tools/e2e/test-server.mts','--port',${JSON.stringify(String(port))},'--save',${JSON.stringify(save)},'--start-map',${JSON.stringify(id)}]; await import('./tools/e2e/test-server.mts');`;
  const server=child(['--import','tsx','--input-type=module','-e',code]); const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(); const failures=[],requests=new Set();
  page.on('pageerror',e=>failures.push(e.message));page.on('response',r=>{const u=new URL(r.url()).pathname;if(u.includes('/art/'+folder+'/')&&/\/(ground[/-]|floor\.webp)/.test(u)){if(r.ok())requests.add(u);else failures.push(u+' '+r.status())}});
  try{
   await ready(base+port+'/health');await page.goto(base+vitePort+'/?mute=1&port='+port+'&map='+id+'&name=TextureTest&slot=texture',{waitUntil:'domcontentloaded'});
   await page.locator('.nm-submit').waitFor({state:'visible',timeout:55000});await page.locator('.nm-submit').click({timeout:30000});
   await page.waitForFunction(map=>window.__upclass?.scene?.link?.state?.mapId===map&&window.__upclass?.predicted(),id,{timeout:50000});
   await page.locator('#arrival').waitFor({state:'hidden',timeout:85000});await page.locator('.map-cover').waitFor({state:'hidden',timeout:85000});await page.waitForTimeout(1000);await page.screenshot({path:output+'/game-'+id+'.jpg',quality:92});
   assert(requests.size>0,'no ground requests '+id);assert.deepEqual(failures,[]);const row={id,groundResponses:requests.size};rows.push(row);console.log(JSON.stringify(row));
  }finally{await context.close();server.kill();for(let i=0;i<30;i++){if(!await fetch(base+port+'/health').catch(()=>null))break;await new Promise(r=>setTimeout(r,200))}}
 }
 fs.writeFileSync(output+'/runtime-verification.json',JSON.stringify(rows,null,2)+'\n');
}finally{await browser?.close();vite.kill()}
