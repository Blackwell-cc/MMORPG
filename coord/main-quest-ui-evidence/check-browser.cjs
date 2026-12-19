const {chromium}=require("C:/Users/Phanu/.codex/worktrees/visual-team-v71/MMORPG/previews/npc-motion-v71/node_modules/playwright");
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});const errors=[],results=[];
try{const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://localhost:5179/?fake=1&mute=1');await page.waitForFunction(()=>window.__upclass?.stats().status==='connected');
for(const width of [1366,1920,390]){await page.setViewportSize({width,height:width===390?844:900});
for(let ep=2;ep<=6;ep++){
 const label=['','','เห็ดปุ๊กปิ๊ก Lv2–3','กระต่ายใบอ่อน Lv4–5','ปูหินลำธาร Lv6–7','ด้วงลูกโอ๊ก Lv8','กอบลินฝึกหัด Lv9'][ep];
 await page.evaluate(({ep,label})=>{
 const u=window.__upclass,c=u.mainQuest(),scene=window.__upclassGame.scene.getScenes(true)[0],point=scene.selfPos();
 u.tutorial().onTutorial({step:'done',stepIndex:9,totalSteps:9,progress:0,goal:0,target:null});
 u.link.sendMainQuestAction=m=>{window.__sent??=[];window.__sent.push(m);return true};
 u.link.emitter.emit('mainQuest',{questId:'main-return-0'+ep,episode:ep,title:'ภารกิจตอน '+ep,status:'active',canAccept:false,canSubmit:false,
 npc:{id:'mina',mapId:u.link.state.mapId,...point,label:'มีนา'},
 objective:{key:'hunt',label,progress:2,goal:ep===4?6:ep===6?3:5,target:{id:'hunt',mapId:u.link.state.mapId,...point,label}},
 dialogue:[{speaker:'มีนา',text:'ทำงานครบแล้วกลับมาหาฉันนะคะ'}]});
 },{ep,label});
 await page.waitForFunction(label=>document.body.innerText.includes(label),label);
 assert.equal(await page.locator('.tdlg:visible').count(),0);
 if(!(await page.locator('body').innerText()).includes(label)){console.log(await page.evaluate(()=>({body:document.body.innerText,own:window.__upclass.tutorial().ownsTracker,main:window.__upclass.mainQuest().read(),stats:window.__upclass.stats()})));await page.screenshot({path:require('node:path').join(__dirname,'failure.jpg')});throw Error('missing label '+label)}
 assert.equal(await page.evaluate(()=>window.__upclass.mainQuest().line.progress),2);
 if(width===1366||ep===2)await page.screenshot({path:path.join(__dirname,'episode-'+ep+'-active'+(width===1366?'':'-'+width)+'.jpg'),quality:85});
 await page.evaluate(()=>{const u=window.__upclass,v={...u.mainQuest().view,status:'ready',objective:undefined,canSubmit:true};u.link.emitter.emit('mainQuest',v)});
 await page.getByRole('button',{name:'คุย / ตรวจ',exact:true}).click();
 await page.waitForSelector('.tdlg:not([hidden])');
 const before=await page.evaluate(()=>window.__sent?.length??0);
 assert.ok(await page.getByRole('button',{name:'ส่งเควส',exact:true}).isVisible());
 await page.getByRole('button',{name:'ส่งเควส',exact:true}).click();
 assert.equal(await page.evaluate(()=>window.__sent.length),before+1);
 assert.equal(await page.evaluate(()=>window.__upclass.mainQuest().view.status),'ready');
 await page.evaluate(()=>{const u=window.__upclass;u.link.emitter.emit('mainQuest',{...u.mainQuest().view,status:'complete',canSubmit:false})});
 results.push({width,episode:ep,render:true,manualSubmit:true,doesNotCompleteLocally:true});
}
}
assert.deepEqual(errors,[]);fs.writeFileSync(path.join(__dirname,'browser-checks.json'),JSON.stringify({kind:'client-presentation-fixtures-not-combat-e2e',errors,results},null,2));console.log(results.length+' presentation cases PASS; no page errors');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
