const {chromium}=require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const fs=require("node:fs"),assert=require("node:assert/strict");
const out=process.env.UPCLASS_NOVICE_OUT||"D:/upclass-beta/novice-qa";
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
 const context=await browser.newContext({viewport:{width:1280,height:800},locale:"th-TH"});
 const p=await context.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(20000);
 const state=()=>p.evaluate(()=>{const s=window.__upclassGame.scene.scenes[0];return{g:s.noviceGrowth,p:s.link.state.players.get(s.link.sessionId).toJSON()}});
 try{
  await p.goto("http://127.0.0.1:5374/?port=2620&slot=qa-novice-"+Date.now().toString(36));
  await p.locator(".nm-root input").fill("ฝึก"+Date.now().toString(36).slice(-5));await p.keyboard.press("Enter");
  await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.noviceGrowth?.combat?.profile==="novice");
  let s=await state();assert.equal(s.p.level,1);assert.equal(s.p.maxHp,80);assert.equal(s.g.maxMp,30);assert.equal(s.g.statPoints,0);
  assert.deepEqual(Object.values(s.g.stats),[5,5,5,5,5,5]);
  await p.screenshot({path:out+"/level1.png"});
  await p.locator('[data-novice="level"]').click();
  await p.waitForFunction(()=>{const s=window.__upclassGame.scene.scenes[0];return s.link.state.players.get(s.link.sessionId).level===2&&s.noviceGrowth.statPoints===3});
  await p.keyboard.press("c");
  await p.locator(".novice-panel").waitFor({state:"hidden"});
  await p.getByRole("button",{name:"เพิ่ม STR",exact:true}).click({clickCount:2});
  await p.getByRole("button",{name:"เพิ่ม VIT",exact:true}).click();
  await p.locator(".v88-stat-confirm").click();
  await p.waitForFunction(()=>{const g=window.__upclassGame.scene.scenes[0].noviceGrowth;return g.stats.str===7&&g.stats.vit===6&&g.statPoints===0});
  await p.screenshot({path:out+"/allocated.png"});await p.keyboard.press("Escape");
  await p.locator('[data-novice="to10"]').click();
  await p.waitForFunction(()=>{const s=window.__upclassGame.scene.scenes[0];return s.link.state.players.get(s.link.sessionId).level===10&&s.noviceGrowth.statPoints===24});
  s=await state();assert.equal(s.p.maxHp,138);assert.equal(s.g.maxMp,48);
  await p.screenshot({path:out+"/level10.png"});
  await p.reload();await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.noviceGrowth?.statPoints===24);
  s=await state();assert.equal(s.g.stats.str,7);assert.equal(s.g.stats.vit,6);assert.equal(s.p.level,10);
  const x=s.p.x;await p.keyboard.down("d");await p.waitForTimeout(300);await p.keyboard.up("d");
  await p.waitForFunction(x=>{const s=window.__upclassGame.scene.scenes[0];return s.link.state.players.get(s.link.sessionId).x>x+20},x);
  await p.setViewportSize({width:1024,height:640});await p.screenshot({path:out+"/compact.png"});
  const bounds=await p.locator(".novice-panel").boundingBox();assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.y+bounds.height<=640);
  const q=await context.newPage();
  await q.goto("http://127.0.0.1:5374/?port=2620&slot=qa-peer-"+Date.now().toString(36));
  await q.locator(".nm-root input").fill("เพื่อน"+Date.now().toString(36).slice(-4));await q.keyboard.press("Enter");
  await q.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.noviceGrowth?.combat?.profile==="novice");
  const peer=await q.evaluate(()=>{const s=window.__upclassGame.scene.scenes[0];return{g:s.noviceGrowth,id:s.link.sessionId}});
  assert.equal(peer.g.statPoints,0);assert.equal(peer.g.maxMp,30);
  await p.waitForFunction(id=>window.__upclassGame.scene.scenes[0].link.state.players.get(id)?.hp===80,peer.id);
  await p.screenshot({path:out+"/two-players.png"});
  await p.setViewportSize({width:1280,height:800});
  for(const row of [
   {job:"warrior",add:{STR:15,VIT:9,DEX:3},hp:212,mp:53},
   {job:"mage",add:{INT:15,DEX:9,VIT:3},hp:156,mp:108},
   {job:"archer",add:{DEX:15,AGI:9,VIT:3},hp:166,mp:58},
  ]){
   await p.goto("http://127.0.0.1:5374/?port=2620&slot=qa-"+row.job+"-"+Date.now().toString(36));
   await p.locator(".nm-root input").fill("ฝึก"+row.job.slice(0,3)+Date.now().toString(36).slice(-4));await p.keyboard.press("Enter");
   await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.noviceGrowth?.jobId==="novice");
   await p.locator('[data-novice-job="'+row.job+'"]').click();
   assert.equal(await p.locator('[data-novice="choose"]').isDisabled(),true);
   await p.locator('[data-novice="to10"]').click();
   await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].noviceGrowth.statPoints===27);
   await p.keyboard.press("c");
   for(const [stat,count]of Object.entries(row.add))for(let i=0;i<count;i++)await p.getByRole("button",{name:"เพิ่ม "+stat,exact:true}).click();
   await p.locator(".v88-stat-confirm").click();
   await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].noviceGrowth.statPoints===0);
   await p.keyboard.press("Escape");
   await p.locator('[data-novice-job="'+row.job+'"]').click();
   await p.screenshot({path:out+"/"+row.job+"-before.png"});
   await Promise.all([p.waitForNavigation({waitUntil:"load"}),p.locator('[data-novice="choose"]').click()]);
   await p.waitForFunction(job=>window.__upclassGame?.scene.scenes[0]?.noviceGrowth?.jobId===job,row.job);
   let chosen=await state();assert.equal(chosen.p.maxHp,row.hp);assert.equal(chosen.g.maxMp,row.mp);
   assert.equal(chosen.p.gear.body,'top.novice-b-shirt');assert.equal(chosen.p.gear.legs,'bottom.novice-b-pants');
   assert.equal(chosen.p.mageTrial,row.job==="mage");assert.equal(chosen.p.archerTrial,row.job==="archer");
   assert.equal(Object.values(chosen.g.stats).reduce((a,b)=>a+b),65);assert.equal(chosen.g.statPoints,0);
   await p.waitForTimeout(1500);
   await p.screenshot({path:out+"/"+row.job+"-chosen.png"});
   await p.reload();await p.waitForFunction(job=>window.__upclassGame?.scene.scenes[0]?.noviceGrowth?.jobId===job,row.job);
   assert.deepEqual((await state()).g.stats,chosen.g.stats);
   const me=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].link.sessionId);
   await q.waitForFunction(id=>window.__upclassGame.scene.scenes[0].link.state.players.has(id),me);
   const peerFlags=await q.evaluate(id=>window.__upclassGame.scene.scenes[0].link.state.players.get(id).toJSON(),me);
   assert.equal(peerFlags.mageTrial,row.job==="mage");assert.equal(peerFlags.archerTrial,row.job==="archer");
   assert.equal(peerFlags.gear.body,'top.novice-b-shirt');assert.equal(peerFlags.gear.legs,'bottom.novice-b-pants');
   await p.getByRole("button",{name:"เริ่ม AUTO",exact:true}).click();
   await p.waitForFunction(id=>{const s=window.__upclassGame.scene.scenes[0];return s.hitLog.some(h=>s.actionActors.get(h.actionId)===id&&h.damage>0)},me,{timeout:45000});
   await p.getByRole("button",{name:"หยุด AUTO",exact:true}).click();
   const hit=await p.evaluate(id=>{const s=window.__upclassGame.scene.scenes[0];return s.hitLog.find(h=>s.actionActors.get(h.actionId)===id&&h.damage>0)},me);
   await q.waitForFunction(hit=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.actionId===hit.actionId&&h.targetId===hit.targetId&&h.damage===hit.damage),hit);
   await p.waitForTimeout(500);
   await p.screenshot({path:out+"/"+row.job+"-combat.png"});
   console.log("CLASS PASS",row.job,JSON.stringify({stats:chosen.g.stats,hp:chosen.p.maxHp,mp:chosen.g.maxMp}));
  }
  assert.deepEqual(errors,[]);console.log("PASS",JSON.stringify(s));
 }catch(e){await p.screenshot({path:out+"/failure.png"});console.error(errors);throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
