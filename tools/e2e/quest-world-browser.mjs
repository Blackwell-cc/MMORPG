import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const out=path.resolve('coord/quest-world-qa/local'),meta=JSON.parse(fs.readFileSync(path.join(out,'active.json'),'utf8'));
if(!meta.url.startsWith('http://127.0.0.1:5206/'))throw Error('local only');
const {chromium}=createRequire(process.env.UPCLASS_QA_PLAYWRIGHT??'D:/CodexData/.codex/worktrees/visual-team-v71/MMORPG/previews/npc-motion-v71/package.json')('playwright');
const browser=await chromium.launch({executablePath:process.env.UPCLASS_QA_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const report={stages:[],errors:[]};
try{
 for(const fixture of meta.keys){
  const context=await browser.newContext({viewport:{width:1366,height:768}});
  await context.addInitScript(k=>{localStorage.setItem('upclass.playerKey',k);setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==='editing')n.submit()},150)},fixture.key);
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(String(e)));page.setDefaultTimeout(15000);
  const shot=n=>page.screenshot({path:path.join(out,n+'.png')});
  try{
   await page.goto(meta.url,{timeout:60000});
   await page.waitForFunction(()=>globalThis.__upclass?.scene?.mapId==='crystal-cavern-01'&&!document.querySelector('#arrival')&&__upclass.mainQuest().view.questId==='regional-crystal-cavern-01-01',null,{timeout:120000});
   await page.waitForTimeout(1200);await shot(fixture.stage+'-world');
   await page.evaluate(()=>__upclass.worldMap.open());await page.waitForFunction(()=>document.querySelector('.wmap-quest-pin'));
   assert.ok(await page.locator('.wmap-quest-pin.'+(fixture.stage==='offer'?'accept':'survey')).count());
   await shot(fixture.stage+'-map');await page.evaluate(()=>__upclass.worldMap.close());
   if(fixture.stage==='offer'){
    const icon=await page.evaluate(()=>{const scene=__upclass.scene,h=scene.world.questMarkHits.find(m=>m.npcId==='quest-guide-crystal-cavern-01'),cam=scene.cameras.main;return h&&{x:(h.x-cam.worldView.x)*cam.zoom,y:(h.y-cam.worldView.y)*cam.zoom}});assert.ok(icon);await page.mouse.click(icon.x,icon.y);await page.waitForFunction(()=>__upclass.town.dialog().open);
    for(let i=0;i<8&&!(await page.locator('.tdlg-act').isVisible());i++)await page.locator('.tdlg-next').click();
    await page.locator('.tdlg-act').click();await page.waitForFunction(()=>document.querySelector('.qo-accept'));await shot('offer-card');
    await page.locator('.qo-accept').click();await page.waitForFunction(()=>__upclass.mainQuest().view.objective?.key==='hunt');
   }else{
    const spot=await page.evaluate(()=>{const scene=__upclass.scene,p=scene.world.surveySpot(),cam=scene.cameras.main;return p&&{x:(p.x-cam.worldView.x)*cam.zoom,y:(p.y-p.height-20-cam.worldView.y)*cam.zoom}});assert.ok(spot);const started=Date.now();await page.mouse.click(spot.x,spot.y);
    await page.waitForFunction(()=>__upclass.mainQuest().view.status==='ready',null,{timeout:20000});
    report.surveyMs=Date.now()-started;assert.ok(report.surveyMs>=3500);
    await page.evaluate(()=>__upclass.worldMap.open());await page.waitForFunction(()=>document.querySelector('.wmap-quest-pin.report'));await shot('survey-ready-map');
    await page.evaluate(()=>__upclass.worldMap.close());await page.evaluate(()=>__upclass.mainQuest().press());
    await page.waitForFunction(()=>__upclass.mainQuest().near,null,{timeout:90000});await page.waitForTimeout(1500);
    await page.waitForFunction(()=>__upclass.scene.world.questMarkHits.some(m=>m.npcId==='quest-guide-crystal-cavern-01'));
    await shot('ready-world');for(let attempt=0;attempt<3;attempt++){const icon=await page.evaluate(()=>{const s=__upclass.scene,h=s.world.questMarkHits.find(m=>m.npcId==='quest-guide-crystal-cavern-01'),c=s.cameras.main;return {x:(h.x-c.worldView.x)*c.zoom,y:(h.y-c.worldView.y)*c.zoom}});await page.mouse.click(icon.x,icon.y);try{await page.waitForFunction(()=>__upclass.town.dialog().open,null,{timeout:2500});break}catch(e){if(attempt===2)throw e}}
    for(let i=0;i<8&&!(await page.locator('.tdlg-act').isVisible());i++)await page.locator('.tdlg-next').click();await page.locator('.tdlg-act').click();await page.waitForFunction(()=>__upclass.mainQuest().view.completedQuestIds?.includes('regional-crystal-cavern-01-01'));await shot('completed-world');report.submitted=true;
   }
   report.stages.push({stage:fixture.stage,ok:true});console.log(fixture.stage,'ok');
  }catch(e){await shot(fixture.stage+'-failed').catch(()=>{});throw e}finally{await context.close()}
 }
 assert.equal(report.errors.length,0);report.ok=true;
}catch(e){report.ok=false;report.error=String(e);console.error(e);process.exitCode=1}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser.close()}
