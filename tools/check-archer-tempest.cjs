// Start tools/archer-playtest.mts --tempest. Add --line to both commands to check the clustered pack.
// Gameplay via keyboard and mouse, debug surface only for observations.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const output = process.env.G534_OUTPUT;
const slot = "test" + Date.now().toString(36);
const line=process.argv.includes("--line");
const offset = Number(line);
const url = `http://127.0.0.1:${5342+offset}/?archer=1&port=${2588+offset}&slot=${slot}`;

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
    return {wing:s.knownSkillRanks?.["archer.wing"],mp:s.knownMp,until:me.wingUntil,readyAt:me.wingReadyAt,tempest:s.knownSkillRanks?.["archer.tempest"],pierce:s.knownSkillRanks?.["archer.pierce"],rank:s.knownSkillRanks?.["archer.volley"],x:me.x,y:me.y,learn:s.growthReq.log.slice(-1),near,swings:s.swingLog.slice(-16).map(a=>[a.actionId,a.moveId]),hits:s.hitLog.slice(-32).map(h=>[h.actionId,h.hitIndex,h.targetId,h.damage,h.hpAfter,h.shieldAfter])};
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
    const badge=p.locator(".ahud-buff");
    const wing=p.locator('.ahud-wind-key[data-key="T"]');
    const ult=p.locator('.ahud-wind-key[data-key="R"]');
    assert.equal(await badge.isVisible(),false);
    await open();
    assert.equal(await skill("stride").count(),0);
    const available=await points();
    await skill("volley").click(); await up.click();
    await skill("wing").click();
    assert.ok(await up.isDisabled());
    await skill("volley").click(); await up.click();
    await skill("wing").click(); await up.click(); await up.click(); await up.click();
    await skill("tempest").click();
    assert.ok(await up.isDisabled());
    await skill("pierce").click(); await up.click();
    await skill("tempest").click(); await up.click(); await up.click(); await up.click();
    assert.equal(await points(),available-9);
    await confirm.click();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].knownSkillRanks["archer.tempest"]===3);
    await board.locator(".skw-confirm:disabled").waitFor();
    assert.equal(await points(),available-9);
    await skill("tempest").click();
    await snap("learned");
    await p.keyboard.press("Escape");
    await board.waitFor({state:"hidden"});
    await wing.waitFor();
    await ult.waitFor();
    await p.mouse.move(40,365);
    await p.waitForTimeout(1200);
    await snap("ready");
    const before=await status();
    assert.equal(await badge.isVisible(),false);
    await p.keyboard.press("t",{delay:65});
    await badge.waitFor();
    assert.match(await badge.locator("b").innerText(),/^[1-6]$/);
    await badge.hover();
    const tip=badge.locator('[role="tooltip"]');
    await tip.waitFor();
    assert.match(await tip.innerText(),/ระยะยิงและความเร็วเดิน \+15%/);
    let active=await status();
    assert.equal(active.readyAt-active.until,4000);
    assert.equal(active.swings.length,0);
    await snap("buff");
    await badge.waitFor({state:"hidden"});
    assert.equal(await wing.getAttribute("data-cooling"),"true");
    await p.keyboard.press("t");
    assert.equal((await status()).readyAt,active.readyAt);
    await snap("cooldown");
    await p.setViewportSize({width:1024,height:640});
    await p.locator('.ahud-wind-key[data-key="T"][data-cooling=false]').waitFor();
    await wing.click();
    await badge.waitFor();
    const small=await ult.boundingBox(), meter=await badge.boundingBox();
    assert.ok(small.x+small.width<meter.x && meter.x+meter.width<=1024);
    assert.ok(Math.abs(meter.width-meter.height)<1);
    await badge.hover(); await tip.waitFor();
    const rect=await tip.boundingBox(),help=await p.locator(".ahud-help").boundingBox();
    if (help) assert.ok(rect.y+rect.height<=help.y,"tooltip clears the key guide");
    await snap("compact");
    assert.ok((await status()).readyAt>active.readyAt);
    active=await status();
    await p.setViewportSize({width:1440,height:810});
    await p.mouse.move(40,365);
    if (!line) {
      // Walk towards the nearest live monster, even after it has wandered from spawn.
      const [, ,dx,dy] = (await status()).near[0];
      const keys=[dx<0?"a":"d",dy<0?"w":"s"];
      if (Math.abs(dx)>Math.abs(dy)*2) keys.pop();
      else if (Math.abs(dy)>Math.abs(dx)*2) keys.shift();
      for(const k of keys) await p.keyboard.down(k);
      try {
        await p.waitForFunction(([x,y])=>{
          const s=window.__upclassGame.scene.scenes[0],pos=s.selfPos();
          return Math.hypot(pos.x-x,pos.y-y)>70 && [...s.monsters.values()].some(m=>Math.hypot(m.rx-pos.x,m.ry-pos.y)<400);
        },[before.x,before.y],{timeout:4500});
        await p.keyboard.press("r",{delay:85});
      } finally { for (const k of keys) await p.keyboard.up(k); }
    } else {
      await p.keyboard.press("r",{delay:75});
    }
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(a=>a.moveId==="archer.tempest"));
    await snap("draw");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.hitIndex===0));
    await snap("vortex");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.hitIndex===3));
    await snap("burst");
    const shot=await status();
    assert.equal(shot.until,active.until);
    const id=shot.swings.find(m=>m[1]==="archer.tempest")[0];
    const pack=shot.hits.filter(h=>h[0]===id);
    if(line) assert.equal(new Set(pack.map(h=>h[2])).size,6);
    assert.ok(pack.some(h=>h[1]===3));
    console.log("storm hits",pack.length,"targets",new Set(pack.map(h=>h[2])).size);
    await p.keyboard.press("Escape");
    assert.deepEqual(errors,[]);
    console.log("PASS: board, active timer, hover, recast, finisher",line?"pack":"field");
  }catch(err){
    console.error("status",await status().catch(()=>null),errors);
    await snap("failure");
    throw err;
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
