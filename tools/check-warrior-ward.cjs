// G16.44 • Learn Guard in the real board, then verify the replicated buff and its drawings.
const {chromium}=require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const fs=require("node:fs"),assert=require("node:assert/strict");
const out=process.env.UPCLASS_WARD_OUT || require("node:os").tmpdir()+"/warrior-ward-check";
const line=process.argv.includes("--bash");
const bash=line || process.argv.includes("--field-bash");
const root=line ? "http://127.0.0.1:5365/?port=2611&slot=" : "http://127.0.0.1:5364/?port=2610&slot=";
const suffix=Date.now().toString(36);
const calm=process.argv.includes("--calm");
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
 const context=await browser.newContext({
  viewport:process.argv.includes("--compact") ? {width:1024,height:640} : {width:1280,height:800},locale:"th-TH",reducedMotion:calm?"reduce":"no-preference",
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
  await p.waitForFunction(()=>[...window.__upclassGame.scene.scenes[0].targetCandidates()].some(m=>m.alive));
  if(bash && !line) {
    let arrived=false;
    for(let i=0;i<100;i++) {
      const next=await p.evaluate(()=>{
        const s=window.__upclassGame.scene.scenes[0],p=s.selfPos();
        const ns=[...s.targetCandidates()].filter(m=>m.alive).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
        if(!ns.length) return {arrived:false,keys:[]};
        const m=ns[0],dx=m.x-p.x,dy=m.y-p.y;
        return {arrived:Math.hypot(dx,dy)<245,keys:[...(Math.abs(dx)>35?[dx<0?"a":"d"]:[]),...(Math.abs(dy)>35?[dy<0?"w":"s"]:[])]};
      });
      if(next.arrived) {arrived=true;break;}
      for(const key of next.keys) await p.keyboard.down(key);
      await p.waitForTimeout(150);
      for(const key of next.keys) await p.keyboard.up(key);
    }
    assert.ok(arrived,"walk to a live monster within Bash range");
  }
  await p.keyboard.press("b");
  await p.waitForFunction(()=>{
    const s=window.__upclassGame.scene.scenes[0],me=s.link.state.players.get(s.link.sessionId);
    return me.guardUntil>s.serverNow;
  });
  const id=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].link.sessionId);
  const active=await me(p);
  const icon=p.locator(".ahud-guard-buff");
  await icon.waitFor({state:"visible"});
  assert.match(await icon.getAttribute("aria-label"),/DEF .30%.*เหลือ/s);
  assert.equal(active.guardDefPct,30);
  const remaining=async max=>p.waitForFunction(max=>{
    const s=window.__upclassGame.scene.scenes[0],me=s.link.state.players.get(s.link.sessionId);
    return me.guardUntil-s.serverNow<=max && me.guardUntil>s.serverNow;
  },max);
  await remaining(8400);
  await snap(p,"orbit");
  const bounds=await icon.boundingBox(),viewport=p.viewportSize();
  assert.ok(bounds.x>=0 && bounds.y>=0 && bounds.x+bounds.width<=viewport.width && bounds.y+bounds.height<=viewport.height);
  await icon.hover();
  const tipBounds=await p.locator(".ahud-guard-tip").boundingBox();
  assert.ok(tipBounds.x>=0 && tipBounds.y>=0 && tipBounds.x+tipBounds.width<=viewport.width);
  await snap(p,"tooltip");
  await p.mouse.move(300,100);
  if(bash){
    const from=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].selfPos());
    await p.keyboard.press("t");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(e=>e.moveId==="warrior.bash"));
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.damage>0 && h.stunUntil));
    const result=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],id=s.swingLog.find(a=>a.moveId==="warrior.bash")?.actionId;
      return {pos:s.selfPos(),hits:s.hitLog.filter(h=>h.stunUntil && h.damage>0),server:s.link.state.players.get(s.link.sessionId).toJSON()};
    });
    if(line)assert.ok(Math.hypot(result.pos.x-from.x,result.pos.y-from.y)>50);
    assert.ok(Math.hypot(result.pos.x-from.x,result.pos.y-from.y)<=119);
    if(line)assert.equal(result.hits.length,1);else assert.ok(result.hits.length>0);
    await snap(p,"bash");
    console.log("BASH",result.hits.map(h=>({damage:h.damage,stunUntil:h.stunUntil})));
  }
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
  await icon.waitFor({state:"hidden"});
  await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].selfAttackUntil<performance.now());
  assert.equal((await me(p)).maxHp,before.maxHp);
  assert.deepEqual(errors,[]);
  console.log("PASS",{calm,guardDefPct:active.guardDefPct,players:2,rank:5,expiry:true});
 }catch(e){console.error(errors);for(const p of context.pages())await snap(p,"failure-"+context.pages().indexOf(p));throw e}
 finally{await context.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
