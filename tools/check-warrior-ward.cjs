// G16.43 • Learn Guard in the real board, then verify the replicated buff and its drawings.
const {chromium}=require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const fs=require("node:fs"),assert=require("node:assert/strict");
const out=process.env.UPCLASS_WARD_OUT || require("node:os").tmpdir()+"/warrior-ward-check";
const root="http://127.0.0.1:5364/?port=2610&slot=";
const suffix=Date.now().toString(36);
const calm=process.argv.includes("--calm");
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
 const context=await browser.newContext({
  viewport:{width:1280,height:800},locale:"th-TH",reducedMotion:calm?"reduce":"no-preference",
  ...(process.env.UPCLASS_WARD_VIDEO ? {recordVideo:{dir:out+"/video",size:{width:1280,height:800}}} : {})
 });
 const errors=[];
 async function enter(name,slot){
  const p=await context.newPage();
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(20000);
  await p.goto(root+slot);
  await p.locator(".nm-root input").fill(name);
  await p.keyboard.press("Enter");
  await p.locator(".nm-root input").waitFor({state:"hidden"});
  await p.waitForFunction(()=>{
   const s=window.__upclassGame?.scene.scenes[0],l=s?.link;
   return l?.status==="connected" && l.state?.players.get(l.sessionId) && s.self;
  });
  return p;
 }
 const snap=(p,name)=>p.screenshot({path:out+"/"+name+".png"});
 const me=p=>p.evaluate(()=>{const s=window.__upclassGame.scene.scenes[0];return s.link.state.players.get(s.link.sessionId).toJSON()});
 try{
  const q=await enter("เพื่อน"+suffix.slice(-5),"ward-viewer-"+suffix);
  const p=await enter("โล่"+suffix.slice(-5),"ward-qa-"+suffix);
  const before=await me(p);
  await p.locator('[data-menu="skills"]').click();
  const board=p.locator(".skw-frame");
  await p.locator('.skw-node[data-skill="warrior.guard"]').click();
  for(let i=0;i<5;i++)await p.locator(".skw-up").click();
  await p.locator(".skw-confirm").click();
  await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].knownSkillRanks?.["warrior.guard"]===5);
  await snap(p,"board");
  await p.keyboard.press("Escape");
  await p.reload();
  await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["warrior.guard"]===5);
  await p.keyboard.press("b");
  await p.waitForFunction(()=>{
    const s=window.__upclassGame.scene.scenes[0],me=s.link.state.players.get(s.link.sessionId);
    return me.guardUntil>s.serverNow;
  });
  const id=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].link.sessionId);
  const active=await me(p);
  assert.equal(active.guardDefPct,30);
  const remaining=async max=>p.waitForFunction(max=>{
    const s=window.__upclassGame.scene.scenes[0],me=s.link.state.players.get(s.link.sessionId);
    return me.guardUntil-s.serverNow<=max && me.guardUntil>s.serverNow;
  },max);
  await remaining(8400);
  await snap(p,"orbit");
  const started=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].selfPos());
  await p.keyboard.down("a");
  await p.waitForFunction(x=>window.__upclassGame.scene.scenes[0].selfPos().x<x-55,started.x);
  await p.keyboard.up("a");
  await snap(p,"walk");
  await p.mouse.click(745,405);
  await p.waitForFunction(()=>{
    const s=window.__upclassGame.scene.scenes[0],v=s.world.players.get(s.link.sessionId);
    return v?.action?.kind==="basic" && performance.now()/1000-v.action.startAt>.08;
  });
  await snap(p,"attack");
  await p.keyboard.press("Shift");
  // Follow server state on the second real player. No local buff or HP injection.
  await q.bringToFront();
  await q.waitForFunction(id=>{
    const s=window.__upclassGame.scene.scenes[0],r=s.link.state.players.get(id);
    return r?.guardUntil>s.serverNow && r.guardDefPct===30;
  },id);
  await snap(q,"observer");
  assert.equal((await me(p)).guardUntil,active.guardUntil,"walking and a roll do not restart Guard");
  await p.bringToFront();
  await p.keyboard.press("Escape");
  await p.waitForFunction(()=>{
    const s=window.__upclassGame.scene.scenes[0],me=s.link.state.players.get(s.link.sessionId);
    return me.guardUntil<=s.serverNow;
  });
  await snap(p,"expired");
  await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].selfAttackUntil<performance.now());
  assert.equal((await me(p)).maxHp,before.maxHp);
  assert.deepEqual(errors,[]);
  console.log("PASS",{calm,guardDefPct:active.guardDefPct,players:2,rank:5,expiry:true});
 }catch(e){console.error(errors);for(const p of context.pages())await snap(p,"failure-"+context.pages().indexOf(p));throw e}
 finally{await context.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
