// Start tools/archer-playtest.mts --burst. Add --line to both commands for a fresh slime pack.
// Keyboard + skill board for gameplay. Read the game's logs only to verify server hits.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const line = process.argv.includes("--line");
const offset = Number(line) + (process.argv.includes("--qa") ? 2 : 0);
const seed = process.argv.includes("--seed");
const rank = line ? 5 : 1;
const duration = line ? 10_000 : 5000;
const output = process.env.G534_OUTPUT;
const slot = "burst" + Date.now().toString(36);
const url = `http://127.0.0.1:${5356+offset}/?archer=1&port=${2602+offset}&slot=${slot}`;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:line ? ["--disable-webgl","--disable-accelerated-2d-canvas"] : ["--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
  const p=await browser.newPage({
    viewport:line ? {width:1069,height:905} : {width:1069,height:705}, locale:"th-TH",
    ...(process.env.BURST_VIDEO ? {recordVideo:{dir:process.env.BURST_VIDEO,size:{width:1069,height:line?905:705}}} : {}),
    reducedMotion:process.argv.includes("--calm") ? "reduce" : "no-preference",
  });
  p.setDefaultTimeout(18000);
  const errors=[];
  p.on("pageerror",err=>errors.push(err.message));
  const snap=async name=>{
    if(!output) return;
    fs.mkdirSync(output,{recursive:true});
    await p.screenshot({path:output+"/"+name+".png"});
  };
  const board=p.locator(".as-frame");
  const select=id=>board.locator('.skw-node[data-skill="'+id+'"]').click();
  const learned=()=>p.waitForFunction(rank=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.burst"]===rank,rank);
  try {
    await p.goto(url);
    await p.locator(".nm-root input").fill("Burst"+slot.slice(-4));
    await p.keyboard.press("Enter");
    await p.locator(".nm-root input").waitFor({state:"hidden"});
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.brand"]===1);
    await p.locator('[data-menu="skills"]').click();
    await select("burst");
    assert.match(await board.innerText(),/ต้องมีฝนศรสีชาดและเชื้อใต้เถ้า/);
    const up=board.locator(".skw-up");
    assert.equal(await up.isDisabled(),true);
    const plan=line ? [["brand",2],["rain",1],["ember",1],["burst",5]]
      : [["volley",2],["pierce",1],["wing",1],["brand",2],["rain",1],["ember",1],["burst",1]];
    for(const [id,n] of plan){
      await select(id);
      for(let i=0;i<n;i++) await up.click();
    }
    assert.match(await board.innerText(),/ยืนยันอัปสกิล · 9 แต้ม/);
    await board.locator(".skw-confirm").click();
    await learned();
    await board.getByText(/อัปเป็น Lv./).waitFor();
    await p.mouse.move(60,330);
    await snap("board");
    if(seed){
      await select("seed");
      assert.match(await board.innerText(),/ยิงซ้ำต่อเวลา/);
      await snap("seed-board");
    }
    await p.keyboard.press("Escape");
    await p.reload();
    await learned();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].time.now>2400);
    assert.match(await p.locator('[data-slot="slot"][data-key="5"]').getAttribute("aria-label"),/ศรตีตรา/);
    assert.match(await p.locator('[data-slot="slot"][data-key="6"]').getAttribute("aria-label"),/ฝนศรสีชาด/);
    assert.equal(await p.locator('[data-slot="slot"][aria-label*="เชื้อใต้เถ้า"]').count(),0);
    assert.match(await p.locator('[data-slot="slot"][data-key="7"]').getAttribute("aria-label"),/เพลิงส่งท้าย/);
    assert.match(await p.locator('[data-slot="slot"][data-key="8"]').getAttribute("aria-label"),/ศรฝังเมล็ด Lv. 1/);
    const walk=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0], pos=s.selfPos();
      const nearest=[...s.monsters.values()].map(m=>[m.rx-pos.x,m.ry-pos.y])
        .sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
      const [x,y]=nearest;
      return {key:Math.abs(x)>Math.abs(y)?(x<0?"a":"d"):(y<0?"w":"s"),d:Math.round(Math.hypot(x,y))};
    });
    if(line) assert.equal(walk.d,285,"start a fresh --burst --line host");
    const icon=p.locator('.ahud-buff[data-buff="burst"]');
    const remaining=async ms=>p.waitForFunction(max=>{
      const s=window.__upclassGame.scene.scenes[0], me=s.rangedPlayer();
      return me.burstUntil-s.serverNow<=max;
    },ms);
    await p.keyboard.press("7");
    await icon.waitFor({state:"visible"});
    assert.match(await icon.getAttribute("aria-label"),new RegExp("เพลิงส่งท้าย Lv. "+rank));
    assert.match(await icon.getAttribute("aria-label"),/ยิงปกติ .10%/);
    const ends=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].rangedPlayer().burstUntil);
    await remaining(duration-400);
    await snap("lift");
    await remaining(duration-1100);
    await snap("buff");
    await icon.hover();
    await snap("tip");
    await p.mouse.move(60,330);
    await p.keyboard.press("7");
    await remaining(duration-2000);
    assert.equal(await icon.isVisible(),true);
    assert.equal(await p.evaluate(()=>window.__upclassGame.scene.scenes[0].rangedPlayer().burstUntil),ends);
    await snap("orbit");
    // Wait before drawing aggro. Otherwise a death clears both timers early.
    if (process.argv.includes("--expiry") || (!line && !seed)) {
      await icon.waitFor({state:"hidden",timeout:duration+2000});
      const elapsed=await p.evaluate(end=>{
        const s=window.__upclassGame.scene.scenes[0];
        return s.serverNow-end;
      },ends);
      assert.ok(elapsed>=0 && elapsed<2000);
      await snap("expired");
      await p.keyboard.press("7");
      assert.equal(await icon.isVisible(),false);
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0];
        return s.rangedPlayer().burstReadyAt<=s.serverNow;
      });
      if (line || seed) {
        await p.keyboard.press("7");
        await icon.waitFor({state:"visible",timeout:2500});
        assert.ok(await p.evaluate(end=>window.__upclassGame.scene.scenes[0].rangedPlayer().burstUntil>end,ends));
      }
    }
    if (!line) {
      await p.keyboard.press("3");
      await p.locator('.ahud-buff[data-buff="wing"]').waitFor({state:"visible"});
      await p.keyboard.down(walk.key);
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0], pos=s.selfPos();
        return [...s.monsters.values()].some(m=>Math.hypot(m.rx-pos.x,m.ry-pos.y)<390);
      });
      await p.keyboard.up(walk.key);
      await snap("both");
    }
    if(seed){
      const start=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].selfPos());
      if(!line) await p.keyboard.down(walk.key);
      await p.keyboard.down("8");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(e=>e.own && e.moveId==="archer.seed"));
      if(!line){
        await p.waitForFunction(start=>{
          const pos=window.__upclassGame.scene.scenes[0].selfPos();
          return Math.hypot(start.x-pos.x,start.y-pos.y)>35;
        },start);
        await p.keyboard.up(walk.key);
      }
      await snap("cast");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.seedUntil>0));
      await snap("sprout");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.filter(e=>e.own && e.moveId==="archer.seed").length>=2);
      await p.keyboard.up("8");
      await p.waitForFunction(()=>new Set(window.__upclassGame.scene.scenes[0].hitLog.filter(h=>h.seedUntil!==undefined).map(h=>h.actionId)).size>=2);
      await p.keyboard.press("Escape");
      await snap("second");
      const hits=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].hitLog);
      const pods=hits.filter(h=>h.seedUntil!==undefined);
      const first=pods.filter(h=>h.actionId===pods[0].actionId);
      if(line){
        assert.equal(first.length,3);
        assert.ok(hits.some(h=>h.burst));
      } else {
        assert.ok(pods.some(h=>h.targetId===pods[0].targetId && h.seedUntil>pods[0].seedUntil));
        await p.waitForFunction(()=>{
          const s=window.__upclassGame.scene.scenes[0];
          return s.serverNow>Math.max(...s.hitLog.map(h=>h.seedUntil||0))+300;
        });
        await snap("clear");
      }
      assert.deepEqual(errors,[]);
      console.log("PASS Seed",{rank,first:first.map(h=>[h.targetId,h.damage]),hits:pods.length,blast:hits.filter(h=>h.burstHit).length});
      return;
    }
    if (process.argv.includes("--brand")) await p.keyboard.press("5");
    else {
      const xy=await p.evaluate(()=>{
        const s=window.__upclassGame.scene.scenes[0],c=s.cameras.main,pos=s.selfPos();
        const d=m=>Math.hypot(m.rx-pos.x,m.ry-pos.y);
        const m=[...s.monsters.values()].sort((a,b)=>d(a)-d(b))[0];
        return [(m.rx-c.worldView.x)*c.zoom,(m.ry-32-c.worldView.y)*c.zoom];
      });
      await p.mouse.click(...xy);
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(e=>e.own && e.moveId==="archer.basic"));
    }
    // A short buff is best used just before the kill in the normal field.
    if(!line){
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.hpAfter>0 && h.hpAfter<=60));
      await p.keyboard.press("7");
      await icon.waitFor({state:"visible",timeout:2500});
    }
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.burst),null,{timeout:17500});
    await p.mouse.move(60,330);
    await snap("ignition");
    await p.keyboard.press("Escape");
    assert.doesNotMatch(await p.locator("body").innerText(),/ขยับให้พ้นสิ่งกีดขวาง/);
    const hits=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].hitLog);
    const boom=hits.filter(h=>h.burst), contacts=hits.filter(h=>h.burstHit);
    assert.equal(boom.length,1);
    assert.equal(boom[0].killed,true);
    assert.ok(contacts.length<=3);
    assert.ok(contacts.every(h=>h.actionId===boom[0].actionId && h.targetId!==boom[0].targetId && !h.burst));
    if(line){
      assert.equal(contacts.length,3);
      assert.equal(new Set(contacts.map(h=>h.targetId)).size,3);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS Burst",{rank,kill:boom[0].targetId,targets:contacts.map(h=>[h.targetId,h.damage])});
  } catch(e){
    await snap("failure");
    console.error(errors,await p.evaluate(()=>{const s=window.__upclassGame?.scene.scenes[0];return {hits:s?.hitLog.slice(-12),swings:s?.swingLog.slice(-8)};}));
    throw e;
  } finally {await p.context().close();await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
