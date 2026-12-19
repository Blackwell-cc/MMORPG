// G5.34 local integration check. Start tools/archer-playtest.mts --pierce. Add --line to both for the optional row.
// --wind uses the revised independent port pair. Its --line room staggers the two middle slimes.
// Real mouse/keyboard input; the debug surface is only used for observations.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const output = process.env.G534_OUTPUT;
const slot = "test" + Date.now().toString(36);
const line=process.argv.includes("--line");
const offset = Number(line) + (process.argv.includes("--wind") ? 2 : 0);
const url = `http://127.0.0.1:${5334+offset}/?archer=1&port=${2580+offset}&slot=${slot}`;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  const p=await browser.newPage({viewport:{width:1440,height:810},locale:"th-TH",reducedMotion:process.argv.includes("--calm")?"reduce":"no-preference"});
  const errors=[];
  p.on("pageerror",err=>errors.push(err.message));
  p.setDefaultTimeout(15000);
  const snap=async name=>{
    if(output){
      fs.mkdirSync(output,{recursive:true});
      await p.screenshot({path:output+"/"+name+".png"});
    }
  };
  const ready=()=>p.waitForFunction(()=>{
    const s=window.__upclassGame?.scene.scenes[0],l=s?.link;
    return l?.status==="connected"&&l.state?.mapId==="meadow-01"&&s.self&&l.state.players.get(l.sessionId)?.archerTrial&&s.knownSkillRanks?.["archer.volley"];
  });
  const board=p.locator(".as-frame");
  const open=async()=>{
    await p.locator('[data-menu="skills"]').click();
    await board.waitFor();
    await p.evaluate(()=>document.fonts.ready);
  };
  const points=async()=>Number((await board.locator(".skw-points").innerText()).match(/[0-9]+/)[0]);
  const status=()=>p.evaluate(()=>{
    const s=window.__upclassGame?.scene.scenes[0],l=s?.link,me=l?.state?.players?.get(l.sessionId);
    if(!me)return {};
    const near=Array.from(s.monsters.entries()).map(([id,m])=>[id,Math.round(Math.hypot(m.rx-me.x,m.ry-me.y)),Math.round(m.rx-me.x),Math.round(m.ry-me.y)]).sort((a,b)=>a[1]-b[1]).slice(0,5);
    return {pierce:s.knownSkillRanks?.["archer.pierce"],rank:s.knownSkillRanks?.["archer.volley"],x:me.x,y:me.y,learn:s.growthReq.log.slice(-1),near,swings:s.swingLog.slice(-3).map(a=>[a.actionId,a.moveId]),hits:s.hitLog.slice(-5).map(h=>[h.actionId,h.hitIndex,h.targetId,h.damage,h.hpAfter,h.shieldAfter])};
  });
  try{
    await p.goto(url);
    await p.locator(".nm-root input").fill("Zephyr"+slot.slice(-3));
    await p.keyboard.press("Enter");
    await p.locator(".nm-root input").waitFor({state:"hidden"});
    await ready();
    const start=await status();
    console.log("spawn",start);
    assert.equal(start.rank,1);
    const skill=key=>board.locator('.skw-node[data-skill="'+key+'"]');
    const up=board.locator(".skw-up"), confirm=board.locator(".skw-confirm");
    await p.keyboard.press("2");
    await open();
    const available=await points();
    await skill("pierce").click();
    assert.ok(await up.isDisabled(),"need volley 2 first");
    await skill("volley").click(); await up.click();
    await skill("pierce").click(); await up.click();
    await skill("volley").click();
    assert.ok(await board.locator(".skw-minus").isDisabled(),"cannot break a planned prerequisite");
    await skill("pierce").click();
    assert.equal(await points(),available-2);
    await confirm.click();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].knownSkillRanks["archer.pierce"]===1);
    await board.locator(".skw-confirm:disabled").waitFor();
    assert.equal(await points(),available-2);
    const description=await board.innerText();
    assert.match(description,/180%/);
    assert.match(description,/144 หน่วย/);
    assert.match(description,/8\s*MP/);
    await snap("learned");
    await p.keyboard.press("Escape");
    await p.reload();
    await ready();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].knownSkillRanks["archer.pierce"]===1);
    await open();
    await skill("pierce").click();
    assert.equal(await points(),available-2);
    await up.click();await confirm.click();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].knownSkillRanks["archer.pierce"]===2);
    assert.equal(await points(),available-3);
    await p.keyboard.press("Escape");
    await board.waitFor({state:"hidden"});
    console.log("saved, reloaded, upgraded",available-3);
    const clickMob=async id=>{
      const xy=await p.evaluate(id=>{
        const s=window.__upclassGame.scene.scenes[0],c=s.cameras.main,g=s.monsters.get(id);
        return [(g.rx-c.worldView.x)*c.zoom,(g.ry-33-c.worldView.y)*c.zoom];
      },id);
      await p.mouse.click(...xy);
      await p.waitForFunction(target=>window.__upclassGame.scene.scenes[0].rangedLock===target,id);
    };
    if(process.argv.includes("--pack")){
      await p.keyboard.down("a");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].selfPos().x<3600);
      await p.keyboard.up("a");
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0],g=s.monsters.get("goblin-1");
        return g && ["bun-1","puffcap-1"].every(id=>{
          const m=s.monsters.get(id);
          return m && Math.hypot(m.rx-g.rx,m.ry-g.ry)<318 && Math.hypot(m.rx-s.selfPos().x,m.ry-s.selfPos().y)<470;
        });
      });
      await clickMob("goblin-1");
      await p.keyboard.down("q");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.hitIndex>=3));
      await p.keyboard.up("q");
      await p.keyboard.down("d");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].selfPos().x>=3820);
      await p.keyboard.up("d");
      console.log("pack",await status());
    }
    const before=await status();
    await p.getByRole("button",{name:/ศรผ่าแนว Lv\. 2 · 2/}).click();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(e=>e.moveId==="archer.pierce"));
    await p.keyboard.down("2");
    const walk=process.argv.includes("--pack")||line?"d":"s";
    await p.keyboard.down(walk);
    const primary=await p.waitForFunction(({capture,line})=>{
      const s=window.__upclassGame.scene.scenes[0];
      if(!s.hitLog.some(h=>(!line || h.hitIndex===2) && s.swingLog.some(e=>e.moveId==="archer.pierce"&&e.actionId===h.actionId)))return false;
      if(line && !Array.from(s.world.archer.wind.keys()).some(id=>s.hitLog.some(h=>h.actionId===id && h.hitIndex===2)))return false;
      return capture?s.world.canvas.toDataURL("image/png"):true;
    },{capture:!!output,line});
    if(output)fs.writeFileSync(output+"/first.png",Buffer.from((await primary.jsonValue()).split(",")[1],"base64"));
    await p.keyboard.up(walk);
    const result=await p.waitForFunction(({capture,multiple})=>{
      const s=window.__upclassGame.scene.scenes[0],attacks=s.swingLog.filter(e=>e.moveId==="archer.pierce");
      if(attacks.length<2)return false;
      const hits=attacks.map(a=>s.hitLog.filter(h=>h.actionId===a.actionId).map(h=>h.targetId));
      if(hits.filter(group=>group.length).length<2 || !hits.some(group=>group.length>=(multiple?2:1)))return false;
      return {hits,image:capture ? s.world.canvas.toDataURL("image/png") : ""};
    },{capture:!!output,multiple:process.argv.includes("--pack")});
    await p.keyboard.press("Escape"); await p.keyboard.up("2");
    const {hits,image}=await result.jsonValue();
    for(const group of hits)assert.ok(group.length<=4 && group.length===new Set(group).size);
    if(output)fs.writeFileSync(output+"/flight.png",Buffer.from(image.split(",")[1],"base64"));
    const after=await status();
    assert.ok(Math.hypot(after.y-before.y,after.x-before.x)>5);
    if(line)assert.deepEqual(hits[0],["slime-1","slime-2","slime-3","slime-4"]);
    console.log("pierce hits",hits);
    await p.waitForFunction(()=>!window.__upclassGame.scene.scenes[0].rangedLock);
    const prior=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].swingLog.filter(e=>e.moveId==="archer.volley").map(e=>e.actionId));
    await p.keyboard.press("q");
    await p.waitForFunction(ids=>window.__upclassGame.scene.scenes[0].swingLog.some(e=>e.moveId==="archer.volley"&&!ids.includes(e.actionId)),prior);
    await p.keyboard.press("Escape");
    assert.deepEqual(errors,[]);
    console.log("Q still fires volley");
  }catch(err){
    console.error("status",await status().catch(()=>null),errors);
    await snap("failure");
    throw err;
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
