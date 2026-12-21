const {chromium}=require('C:/Users/Phanu/.codex/worktrees/visual-team-v71/MMORPG/previews/npc-motion-v71/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});try{
const ctx=await b.newContext({viewport:{width:1366,height:900}});await ctx.addInitScript(()=>localStorage.setItem('upclass.playerKey','ui-navigation'));const p=await ctx.newPage();
await p.goto('http://localhost:5179/?mute=1&port=2779');await p.waitForFunction(()=>window.__upclass?.mainQuest()?.view?.status==='active');
await p.getByRole('button',{name:'นำทาง',exact:true}).click();await p.waitForFunction(()=>!!window.__upclassGame.scene.getScenes(true)[0].pendingMainPoint);
await p.keyboard.down('w');await p.waitForTimeout(600);await p.keyboard.up('w');assert.equal(await p.evaluate(()=>window.__upclassGame.scene.getScenes(true)[0].pendingMainPoint),undefined);
await p.getByRole('button',{name:'นำทาง',exact:true}).click();await p.getByRole('button',{name:'หยุดนำทาง',exact:true}).click();assert.equal(await p.evaluate(()=>window.__upclassGame.scene.getScenes(true)[0].pendingMainPoint),undefined);
await p.getByRole('button',{name:'นำทาง',exact:true}).click();
await p.waitForFunction(()=>window.__upclassGame.scene.getScenes(true)[0].mapId==='meadow-01',undefined,{timeout:60000});
await p.waitForFunction(()=>window.__upclass.mainQuest().near,undefined,{timeout:60000});
assert.equal(await p.evaluate(()=>window.__upclass.mainQuest().view.objective.progress),0);
await p.screenshot({path:path.join(__dirname,'real-navigation-arrived.jpg'),quality:85});
// Exercise cancellation after a transfer has begun, then arrival: old target must not resume.
const transfer=await p.evaluate(()=>{const s=window.__upclassGame.scene.getScenes(true)[0],point={...window.__upclass.mainQuest().point};s.pendingMainPoint=point;s.transferTo='meadow-01';return true;});await p.keyboard.down('d');await p.waitForTimeout(150);await p.keyboard.up('d');const canceled=await p.evaluate(()=>{const s=window.__upclassGame.scene.getScenes(true)[0];s.transferTo=undefined;s.frameMainQuest();return {pending:s.pendingMainPoint,walking:s.mainWalkActive};});assert.equal(canceled.pending,undefined);assert.equal(canceled.walking,false);
fs.writeFileSync(path.join(__dirname,'navigation-checks.json'),JSON.stringify({kind:'real-room-normal-cross-map-navigation-plus-explicit-transfer-state-fixture',wasdCancel:true,hudStop:true,crossMapArrival:true,noAutomaticProgress:true,transferCancel:true},null,2));console.log('navigation cancel + real cross-map arrival PASS');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
