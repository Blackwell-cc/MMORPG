const {chromium}=require('C:/Users/Phanu/.codex/worktrees/visual-team-v71/MMORPG/previews/npc-motion-v71/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});const results=[],errors=[];
try{for(let ep=2;ep<=6;ep++){
 const context=await browser.newContext({viewport:{width:1366,height:900}});
 await context.addInitScript(ep=>localStorage.setItem('upclass.playerKey','ui-episode-'+ep),ep);
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:5179/?mute=1&port=2779');
 await page.waitForFunction(ep=>window.__upclass?.mainQuest()?.view?.episode===ep,ep,{timeout:30000});
 assert.equal(await page.evaluate(()=>window.__upclass.mainQuest().view.status),'available');
 async function action(label){
  if(await page.getByRole('button',{name:'นำทาง',exact:true}).isVisible()){await page.getByRole('button',{name:'นำทาง',exact:true}).click();await page.waitForFunction(()=>window.__upclass.mainQuest().near,{timeout:30000});}
  await page.getByRole('button',{name:'คุย / ตรวจ',exact:true}).click();
  const act=page.getByRole('button',{name:label,exact:true});
  for(let i=0;i<30&&!await act.isVisible();i++)await page.locator('.tdlg-next').click();
  await act.click();
 }
 await action('รับภารกิจ');
 await page.waitForFunction(()=>window.__upclass.mainQuest().view.status==='ready');
 await page.reload();await page.waitForFunction(ep=>window.__upclass?.mainQuest()?.view?.episode===ep&&window.__upclass.mainQuest().view.status==='ready',ep);
 await page.screenshot({path:path.join(__dirname,'real-episode-'+ep+'-ready.jpg'),quality:85});
 await action('ส่งเควส');
 await page.waitForFunction(ep=>{const v=window.__upclass.mainQuest().view;return ep===6?v.status==='complete':v.episode===ep+1&&v.status==='available'},ep);
 assert.equal(await page.evaluate(()=>window.__upclassGame.scene.getScenes(true)[0].talk.npcId),'main-quest-completed');
 await page.screenshot({path:path.join(__dirname,'real-episode-'+ep+'-completed-dialogue.jpg'),quality:85});
 const final=await page.evaluate(()=>window.__upclass.mainQuest().read());
 results.push({episode:ep,accepted:true,submitted:true,serverFinal:final.view.status,nextEpisode:final.view.episode});
 await context.close();
}assert.deepEqual(errors,[]);fs.writeFileSync(path.join(__dirname,'real-room-checks.json'),JSON.stringify({kind:'real-colyseus-isolated-sqlite-seeded-objectives-not-combat-playthrough',errors,results},null,2));console.log('5 real-room accept/submit cases PASS');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
