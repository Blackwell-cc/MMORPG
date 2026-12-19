// Start tools/archer-playtest.mts --burst. Add --line to both commands for a fresh slime pack.
// Keyboard + skill board for gameplay. Read the game's logs only to verify server hits.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const line = process.argv.includes("--line");
const rank = line ? 3 : 1;
const output = process.env.G534_OUTPUT;
const slot = "burst" + Date.now().toString(36);
const url = `http://127.0.0.1:${5356+Number(line)}/?archer=1&port=${2602+Number(line)}&slot=${slot}`;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:["--disable-webgl","--disable-accelerated-2d-canvas","--disable-background-timer-throttling"]});
  const p=await browser.newPage({
    viewport:line ? {width:1069,height:905} : {width:1120,height:720}, locale:"th-TH",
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
    const plan=line ? [["volley",1],["pierce",1],["brand",2],["rain",1],["ember",1],["burst",3]]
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
    await p.keyboard.press("Escape");
    await p.reload();
    await learned();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].time.now>2400);
    assert.match(await p.locator('[data-slot="slot"][data-key="5"]').getAttribute("aria-label"),/ศรตีตรา/);
    assert.match(await p.locator('[data-slot="slot"][data-key="6"]').getAttribute("aria-label"),/ฝนศรสีชาด/);
    assert.equal(await p.locator('[data-slot="slot"][aria-label*="เชื้อใต้เถ้า"]').count(),0);
    assert.match(await p.locator('[data-slot="slot"][data-key="7"]').getAttribute("aria-label"),/เพลิงส่งท้าย/);
    const walk=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0], pos=s.selfPos();
      const nearest=[...s.monsters.values()].map(m=>[m.rx-pos.x,m.ry-pos.y])
        .sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
      const [x,y]=nearest;
      return {key:Math.abs(x)>Math.abs(y)?(x<0?"a":"d"):(y<0?"w":"s"),d:Math.round(Math.hypot(x,y))};
    });
    if(line) assert.equal(walk.d,285,"start a fresh --burst --line host");
    else {
      await p.keyboard.down(walk.key);
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0], pos=s.selfPos();
        return [...s.monsters.values()].some(m=>Math.hypot(m.rx-pos.x,m.ry-pos.y)<400);
      });
      await p.keyboard.press("5");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(a=>a.moveId==="archer.brand"));
      await p.keyboard.up(walk.key);
      await p.keyboard.press("2");
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0];
        const target=s.swingLog.find(a=>a.own && a.moveId==="archer.brand")?.targetId;
        return s.hitLog.some(h=>h.hpAfter<=47 && h.hpAfter>0 && h.targetId===target);
      });
      await p.keyboard.press("Escape");
      await p.keyboard.press("3");
    }
    const icon=p.locator('.ahud-buff[data-buff="burst"]');
    await p.keyboard.press("7");
    if (line) {
      await icon.waitFor({state:"visible"});
      assert.match(await icon.getAttribute("aria-label"),new RegExp("เพลิงส่งท้าย Lv. "+rank));
      await snap("buff");
    }
    await p.keyboard.press("5");
    if(!line){
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.filter(a=>a.moveId==="archer.brand").length>=2);
      await p.keyboard.press("6");
      assert.ok(await p.evaluate(()=>{const me=window.__upclassGame.scene.scenes[0].rangedPlayer();return me.burstRank===1 && me.wingRank===1;}));
      // Disengage once Rain is airborne so the follow-up basic cannot take the kill.
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0];
        return s.hitLog.some(h=>h.burst) || s.swingLog.some(a=>a.moveId==="archer.rain" && performance.now()-a.at>=400);
      });
      await p.keyboard.press("Escape");
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0];
        return s.hitLog.some(h=>h.burst) || s.swingLog.some(a=>a.moveId==="archer.rain" && performance.now()-a.at>=1650);
      });
      if(!await p.evaluate(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.burst))) await p.keyboard.press("5");
    }
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.burst),null,{timeout:7800});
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
    await icon.waitFor({state:"hidden",timeout:8500});
    await p.keyboard.press("7");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].rangedPlayer().burstReadyAt>window.__upclassGame.scene.scenes[0].serverNow,null,{timeout:2000});
    assert.equal(await icon.isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log("PASS Burst",{rank,kill:boom[0].targetId,targets:contacts.map(h=>[h.targetId,h.damage])});
  } catch(e){
    await snap("failure");
    console.error(errors,await p.evaluate(()=>{const s=window.__upclassGame?.scene.scenes[0];return {hits:s?.hitLog.slice(-12),swings:s?.swingLog.slice(-8)};}));
    throw e;
  } finally {await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
