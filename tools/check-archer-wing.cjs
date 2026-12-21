// Start tools/archer-playtest.mts --wing. Add --line to both commands to check pierce.
// Gameplay via keyboard and mouse, debug surface only for observations.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const output = process.env.G534_OUTPUT;
const slot = "test" + Date.now().toString(36);
const line=process.argv.includes("--line");
const offset = Number(line);
const url = `http://127.0.0.1:${5340+offset}/?archer=1&port=${2586+offset}&slot=${slot}`;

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
    return {wing:s.knownSkillRanks?.["archer.wing"],mp:s.knownMp,until:me.wingUntil,readyAt:me.wingReadyAt,stride:s.knownSkillRanks?.["archer.stride"],pierce:s.knownSkillRanks?.["archer.pierce"],rank:s.knownSkillRanks?.["archer.volley"],x:me.x,y:me.y,learn:s.growthReq.log.slice(-1),near,swings:s.swingLog.slice(-3).map(a=>[a.actionId,a.moveId]),hits:s.hitLog.slice(-5).map(h=>[h.actionId,h.hitIndex,h.targetId,h.damage,h.hpAfter,h.shieldAfter])};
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
    await skill("wing").click();
    assert.ok(await up.isDisabled(),"requires both siblings");
    await skill("stride").click(); await up.click();
    await skill("wing").click(); await up.click(); await up.click(); await up.click();
    for (const id of ["stride","pierce"]) {
      await skill(id).click();
      assert.ok(await board.locator(".skw-minus").isDisabled());
    }
    await skill("wing").click();
    assert.equal(await points(),available-7);
    await confirm.click();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].knownSkillRanks["archer.wing"]===3);
    await board.locator(".skw-confirm:disabled").waitFor();
    assert.equal(await points(),available-7);
    await snap("learned");
    await p.keyboard.press("Escape");
    await board.waitFor({state:"hidden"});
    const button = p.locator(".ahud-wing");
    const phase = state => p.locator('.ahud-wing[data-state="'+state+'"]').waitFor();
    await phase("ready");
    await p.mouse.move(40,365);
    await p.waitForTimeout(2400);
    await snap("ready");
    const before=await status();
    if (line) {
      assert.equal(before.near[0][1],520);
      await p.keyboard.press("2",{delay:120});
      await p.getByText(/ยังไม่มีมอนสเตอร์ในระยะยิง/).first().waitFor();
      assert.equal((await status()).swings.length,0);
      await p.waitForTimeout(1500); // let the queued pierce expire before activating Wing
    }
    await p.keyboard.press("r",{delay:85});
    await phase("active");
    assert.match(await button.innerText(),/15%/);
    const active=await status();
    assert.equal(active.readyAt-active.until,4000);
    assert.equal(active.swings.length,0);
    await snap("lift");
    if (!line) {
      await p.keyboard.down("a");
      await p.waitForFunction(x=>Math.abs(window.__upclassGame.scene.scenes[0].selfPos().x-x)>108,before.x);
      await p.keyboard.up("a");
    }
    await snap("active");
    await p.keyboard.down(line?"2":"q");
    await p.waitForFunction(id=>window.__upclassGame.scene.scenes[0].swingLog.some(a=>a.moveId===id),line?"archer.pierce":"archer.volley");
    await p.keyboard.up(line?"2":"q");
    await p.waitForFunction(line=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.hitIndex===(line?3:0)),line);
    const shot=await status();
    assert.equal(shot.until,active.until);
    if(line) {
      assert.equal(shot.x,before.x);
      assert.deepEqual(shot.hits.map(h=>h[2]),["slime-1","slime-2","slime-3","slime-4"]);
    }
    console.log("wing",shot);
    await p.keyboard.press("Escape");
    await phase("cooldown");
    await p.keyboard.press("r");
    assert.equal((await status()).readyAt,active.readyAt);
    await snap("cooldown");
    await p.setViewportSize({width:1024,height:640});
    await phase("ready");
    await button.click();
    await phase("active");
    const small=await button.boundingBox(),meter=await badge.boundingBox();
    assert.ok(small.x>=meter.x+meter.width && small.x+small.width<=1024);
    assert.ok(await button.evaluate(b=>b.scrollWidth<=b.clientWidth+1));
    await p.mouse.move(40,320);
    await snap("compact");
    assert.ok((await status()).readyAt>active.readyAt);
    assert.deepEqual(errors,[]);
    console.log("PASS: wing unlock, activation, shooting, cooldown and reactivation",line?"line":"field");
  }catch(err){
    console.error("status",await status().catch(()=>null),errors);
    await snap("failure");
    throw err;
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
