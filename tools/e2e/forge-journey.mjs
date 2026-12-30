// Run with the disposable fixture server already listening; never points at beta.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const root=process.cwd(),arg=process.argv.indexOf('--meta');
const meta=JSON.parse(fs.readFileSync(arg>=0?process.argv[arg+1]:'coord/forge-journey-qa/active.json','utf8'));
if(!/^http:\/\/127\.0\.0\.1:5199\//.test(meta.url)||!meta.saveFile.startsWith(path.join(root,'coord','forge-journey-qa')))throw Error('Disposable local fixture only');
const require=createRequire('D:/CodexData/.codex/worktrees/visual-team-v71/MMORPG/previews/npc-motion-v71/package.json');
const {chromium}=require('playwright');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const context=await browser.newContext({viewport:{width:1366,height:768}});
await context.addInitScript(key=>{localStorage.setItem('upclass.playerKey',key);performance.setResourceTimingBufferSize(10000)},meta.key);
const page=await context.newPage();page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const save=async name=>page.screenshot({path:path.join(meta.out,name+'.png')});
try{
 await page.goto(meta.url,{timeout:60000});
 await page.waitForFunction(()=>globalThis.__upclass?.naming?.(),null,{timeout:60000});
 await page.evaluate(()=>{globalThis.__qaNameTimer=setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==='editing')n.submit()},150)});
 await page.waitForFunction(()=>__upclass.scene.mapId==='town-01'&&!document.querySelector('#arrival'),null,{timeout:60000});
 await page.evaluate(()=>{clearInterval(globalThis.__qaNameTimer);__upclass.growth().requestAllocate({str:10,vit:5,dex:5});__upclass.growth().requestLearn({'warrior.thrust':5,'warrior.skill1':3,'warrior.bash':1});__upclass.hotbar.place('1','warrior.thrust');__upclass.hotbar.place('2','warrior.skill1');__upclass.hotbar.place('3','warrior.bash');__upclass.mainQuest().track('smith-first-forge')});
 await page.waitForFunction(()=>__upclass.mainQuest().view.questId==='smith-first-forge'&&__upclass.scene.lastGrowth.skillRanks['warrior.skill1']===3);
 await page.evaluate(()=>__upclass.mainQuest().press());for(let i=0;i<8&&!(await page.locator('.tdlg-act').isVisible());i++)await page.locator('.tdlg-next').click();await page.locator('.tdlg-act').click();await save('01-offer');
 await page.addScriptTag({path:path.join(root,'tools/e2e/forge-journey-driver.js')});
 let prior='';
 for(;;){await page.waitForTimeout(1000);const q=await page.evaluate(()=>__forgeQA);fs.writeFileSync(path.join(meta.out,'journey.json'),JSON.stringify(q,null,2));
  const state=q.phase+':'+q.target;if(state!==prior){prior=state;console.log(Math.round((Date.now()-q.startedAt)/1000)+'s '+state);await save('phase-'+q.phase+'-'+(q.target??'town'));}
  if(['complete','failed-death','failed-timeout','error'].includes(q.phase)){assert.equal(q.phase,'complete','Journey did not complete');break;}
 }
 const before=await page.evaluate(()=>({bag:__upclass.town.bagStacks(),growth:__upclass.scene.lastGrowth,hero:__upclass.view().players.find(x=>x.self)}));
 const claim=await page.evaluate(()=>__forgeQA.results.at(-1));
 for(const id of [claim.requestId,'qa-repeat-new-request']){
  const n=await page.evaluate(()=>__forgeQA.results.length);await page.evaluate(id=>__upclass.link.sendMainQuestAction({requestId:id,questId:'smith-first-forge',action:'submit'}),id);await page.waitForFunction(n=>__forgeQA.results.length>n,n);
 }
 const after=await page.evaluate(()=>({bag:__upclass.town.bagStacks(),growth:__upclass.scene.lastGrowth,hero:__upclass.view().players.find(x=>x.self)}));
 assert.deepEqual(after.bag,before.bag);assert.equal(after.hero.exp,before.hero.exp);assert.equal(after.growth.jobExp,before.growth.jobExp);
 const q=await page.evaluate(()=>__forgeQA);assert.ok(q.results.slice(-2).every(r=>r.ok&&r.repeated));
 const result={source:'actual Phaser browser, real clock, normal kills/drop tables/AUTO/forge',combatStats:meta.combatStats,elapsedSeconds:(q.finishedAt-q.startedAt)/1000,withinFiveToTenMinutes:q.finishedAt-q.startedAt>=300000&&q.finishedAt-q.startedAt<=600000,duplicateRewardUnchanged:true,errors,q};
 fs.writeFileSync(path.join(meta.out,'report.json'),JSON.stringify(result,null,2));await save('06-complete');console.log(JSON.stringify({elapsedSeconds:result.elapsedSeconds,withinFiveToTenMinutes:result.withinFiveToTenMinutes,duplicateRewardUnchanged:true,errors}));
}finally{await browser.close()}
