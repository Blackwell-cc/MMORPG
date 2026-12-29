import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import config from '../../packages/client/vite.config.ts';
const root=fileURLToPath(new URL('../../',import.meta.url));
// Reuse the team's installed browser tooling. No dependency installation or game save access.
const require=createRequire(process.env.QUEST_PLAYWRIGHT_PACKAGE??'D:/CodexData/.codex/worktrees/visual-team-v71/MMORPG/previews/npc-motion-v71/package.json');
const {chromium}=require('playwright');
const publicDir=process.env.QUEST_PUBLIC_DIR??'C:/Users/Phanu/AppData/Local/Temp/codex-potion-shop-intro/public-assets-readonly';
const server=await createServer({root,configFile:false,publicDir,define:config.define,cacheDir:root+'/node_modules/.quest-qa-vite-cache',logLevel:'error',server:{host:'127.0.0.1',port:5187,strictPort:true,fs:{allow:[root,publicDir,'D:/MMORPG','D:/CodexData/.codex/worktrees/visual-team-v71/MMORPG']}}});
let browser;const report={kind:'Actual QuestBoard/openQuestOffer components with fixture snapshots; not a browser gameplay or online test',pageErrors:[],httpErrors:[],checks:[]};
try{
 await server.listen();browser=await chromium.launch({channel:process.env.QUEST_BROWSER_CHANNEL??'chrome',headless:true,args:['--mute-audio']});
 const page=await browser.newPage();page.on('pageerror',e=>report.pageErrors.push(e.message));page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
 await page.setViewportSize({width:1366,height:768});await page.goto('http://127.0.0.1:5187/coord/quest-continuation-qa/index.html');await page.waitForFunction(()=>window.qa,{},{timeout:20000});await page.evaluate(()=>document.fonts.ready);
 await page.waitForFunction(()=>{const img=document.querySelector('.tboard-ledger');return img?.complete&&img.naturalWidth>0;});
 assert.equal(await page.locator('.journal-row').first().getAttribute('data-quest'),await page.evaluate(()=>window.qa.main));
 await page.screenshot({path:fileURLToPath(new URL('journal-desktop.png',import.meta.url))});
 const regional=await page.evaluate(()=>window.qa.regional);const survey=await page.evaluate(()=>window.qa.survey);
 for(const [width,height,name,id]of [[1366,768,'regional-desktop',regional],[390,844,'regional-mobile',regional],[320,740,'regional-narrow',regional],[390,844,'survey-mobile',survey],[1920,1080,'survey-desktop',survey]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>window.qa.open());await page.locator(`[data-quest="${id}"]`).click();await page.locator('dialog[open]').waitFor();
  await page.screenshot({path:fileURLToPath(new URL(name+'.png',import.meta.url))});
  const layout=await page.locator('dialog[open]').evaluate(d=>{const r=d.getBoundingClientRect();return{left:r.left,right:r.right,viewport:innerWidth,client:d.clientWidth,scroll:d.scrollWidth,buttons:[...d.querySelectorAll('button')].map(b=>({text:b.textContent,right:b.getBoundingClientRect().right,left:b.getBoundingClientRect().left}))};});
  assert.ok(layout.left>=0&&layout.right<=width&&layout.scroll<=layout.client+1,JSON.stringify(layout));
  assert.ok(layout.buttons.every(b=>b.right<=layout.right&&b.left>=layout.left),JSON.stringify(layout));
  report.checks.push({name,layout});
  if(name==='regional-mobile'){await page.getByRole('button',{name:'ติดตามเส้นทางนี้'}).click();assert.equal(await page.evaluate(()=>window.qa.current),await page.evaluate(()=>window.qa.main));await page.evaluate(()=>window.qa.ack());}
  else if(name==='survey-mobile')await page.keyboard.press('KeyE');
  else await page.keyboard.press('Escape');
 }
 const state=await page.evaluate(()=>({sent:window.qa.sent,stopped:window.qa.stopped,current:window.qa.current,main:window.qa.main}));
 assert.deepEqual(state.sent.map(s=>s.action),['track','track']);assert.equal(state.stopped,2);assert.equal(state.current,state.main,'tracking needs authoritative snapshot before selection changes');
 report.checks.push({name:'click and E track only; no local acceptance, progress or rewards',state});
 assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.httpErrors,[]);report.ok=true;
}catch(e){report.ok=false;report.failure=String(e);process.exitCode=1;}
finally{await browser?.close();await server.close();writeFileSync(new URL('report.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({ok:report.ok,checks:report.checks.length,failure:report.failure,pageErrors:report.pageErrors,httpErrors:report.httpErrors}));}
