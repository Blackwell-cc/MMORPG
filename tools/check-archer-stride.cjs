// Start tools/archer-playtest.mts --stride. Add --line to both commands to check pierce.
// Gameplay via keyboard and mouse, debug surface only for observations.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const output = process.env.G534_OUTPUT;
const slot = "test" + Date.now().toString(36);
const line=process.argv.includes("--line");
const offset = Number(line);
const url = `http://127.0.0.1:${5338+offset}/?archer=1&port=${2584+offset}&slot=${slot}`;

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
    return {stride:s.knownSkillRanks?.["archer.stride"],pierce:s.knownSkillRanks?.["archer.pierce"],rank:s.knownSkillRanks?.["archer.volley"],x:me.x,y:me.y,learn:s.growthReq.log.slice(-1),near,swings:s.swingLog.slice(-3).map(a=>[a.actionId,a.moveId]),hits:s.hitLog.slice(-5).map(h=>[h.actionId,h.hitIndex,h.targetId,h.damage,h.hpAfter,h.shieldAfter])};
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
    const badge=p.locator(".ahud-stride");
    assert.equal(await badge.isVisible(),false);
    await open();
    const available=await points();
    await skill("volley").click(); await up.click();
    await skill("stride").click();
    assert.ok(await up.isDisabled(),"requires volley 3");
    await skill("volley").click(); await up.click();
    await skill("pierce").click(); await up.click();
    await skill("stride").click(); await up.click();
    await skill("volley").click();
    assert.ok(await board.locator(".skw-minus").isDisabled());
    await skill("stride").click();
    assert.equal(await points(),available-4);
    await confirm.click();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].knownSkillRanks["archer.stride"]===1);
    await board.locator(".skw-confirm:disabled").waitFor();
    assert.equal(await points(),available-4);
    assert.match(await board.innerText(),/เดินครบ 100 หน่วย/);
    await snap("learned");
    await p.keyboard.press("Escape");
    await board.waitFor({state:"hidden"});
    await p.mouse.move(10,350);
    await badge.waitFor();
    assert.match(await badge.innerText(),/0\/100/);
    const full=p.locator('.ahud-stride[data-ready="true"]');
    const empty=p.locator('.ahud-stride[data-ready="false"]');
    const walk=line?"d":"a";
    await p.keyboard.down(walk);
    await full.waitFor();
    await p.keyboard.up(walk);
    assert.match(await badge.innerText(),/พร้อมยิง\s*\+5%/);
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].world.ownStrideReady===true);
    await p.waitForTimeout(output?2300:500);
    await snap("ready");
    for (const [width,height] of [[1024,640],[1440,810]]) {
      await p.setViewportSize({width,height});
      await p.waitForTimeout(300);
      const b=await badge.boundingBox();
      assert.ok(b.x>0 && b.y>0 && b.x+b.width<width && b.y+b.height<height);
      assert.ok(await badge.evaluate(el=>[el,...el.children].every(t=>t.scrollWidth<=t.clientWidth+1)));
      if (width===1024) await snap("compact");
    }
    await p.reload();
    await ready();
    // Fast reconnect restores the same live seat, including its unspent charge.
    await full.waitFor();
    assert.equal((await status()).stride,1);
    assert.match(await badge.innerText(),/พร้อมยิง\s*\+5%/);
    const moveId=line?"archer.pierce":"archer.volley";
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].monsters.size>0);
    const key=line?"2":"q";
    await p.keyboard.down(key);
    await p.waitForFunction(move=>window.__upclassGame.scene.scenes[0].swingLog.some(e=>e.moveId===move),moveId);
    await p.keyboard.up(key);
    await empty.waitFor();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].world.ownStrideReady===false);
    await p.waitForFunction(({moveId,line})=>{
      const s=window.__upclassGame.scene.scenes[0];
      const id=s.swingLog.find(e=>e.moveId===moveId)?.actionId;
      return id && s.hitLog.filter(h=>h.actionId===id).length>=(line?4:1);
    },{moveId,line});
    console.log("release",await status());
    await p.keyboard.press("Escape");
    await snap("spent");
    await p.keyboard.down("s");
    await full.waitFor();
    await p.keyboard.up("s");
    await open();
    await skill("stride").click(); await up.click(); await up.click();
    await confirm.click();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].knownSkillRanks["archer.stride"]===3);
    assert.match(await full.innerText(),/\+15%/);
    assert.equal(await points(),available-6);
    await p.keyboard.press("Escape");
    await snap("max");
    assert.deepEqual(errors,[]);
    console.log("PASS: learned, saved, charged, spent, charged again, max rank",line?"line":"meadow");
  }catch(err){
    console.error("status",await status().catch(()=>null),errors);
    await snap("failure");
    throw err;
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
