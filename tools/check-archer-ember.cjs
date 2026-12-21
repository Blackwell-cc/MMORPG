// Start tools/archer-playtest.mts --ember. Add --line to both commands for a fresh slime pack.
// Keyboard + skill board for gameplay. Read the game's logs only to verify server hits.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const line = process.argv.includes("--line");
const afterHit = process.argv.includes("--after-hit");
const rank = line ? 3 : 1;
const output = process.env.G534_OUTPUT;
const slot = "ember" + Date.now().toString(36);
const url = `http://127.0.0.1:${5352+Number(line)}/?archer=1&port=${2598+Number(line)}&slot=${slot}`;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:afterHit ? ["--enable-unsafe-swiftshader"] : ["--disable-webgl","--disable-accelerated-2d-canvas","--disable-background-timer-throttling"]});
  const p=await browser.newPage({
    viewport:line ? {width:1069,height:905} : {width:1440,height:810}, locale:"th-TH",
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
  const learned=()=>p.waitForFunction(rank=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.ember"]===rank,rank);
  try {
    await p.goto(url);
    await p.locator(".nm-root input").fill("Ember"+slot.slice(-4));
    await p.keyboard.press("Enter");
    await p.locator(".nm-root input").waitFor({state:"hidden"});
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.brand"]===1);
    await p.locator('[data-menu="skills"]').click();
    await select("ember");
    assert.match(await board.innerText(),/อัปศรตีตราเป็น Lv. 3/);
    const up=board.locator(".skw-up");
    assert.equal(await up.isDisabled(),true);
    const plan=line ? [["volley",1],["pierce",1],["brand",2],["rain",2],["ember",3]]
      : [["volley",2],["pierce",1],["wing",1],["tempest",1],["brand",2],["rain",1],["ember",1]];
    for(const [id,n] of plan){
      await select(id);
      for(let i=0;i<n;i++) await up.click();
    }
    assert.match(await board.innerText(),/ยืนยันอัปสกิล · 9 แต้ม/);
    await board.locator(".skw-confirm").click();
    await learned();
    await board.getByText(/ติดตัวอัตโนมัติ/).waitFor();
    await p.mouse.move(60,330);
    await snap("board");
    await p.keyboard.press("Escape");
    await p.reload();
    await learned();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].time.now>2400);
    assert.match(await p.locator('[data-slot="slot"][data-key="5"]').getAttribute("aria-label"),/ศรตีตรา/);
    assert.match(await p.locator('[data-slot="slot"][data-key="6"]').getAttribute("aria-label"),/ฝนศรสีชาด/);
    assert.equal(await p.locator('[data-slot="slot"][aria-label*="เชื้อใต้เถ้า"]').count(),0);
    const walk=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0], pos=s.selfPos();
      const nearest=[...s.monsters.values()].map(m=>[m.rx-pos.x,m.ry-pos.y])
        .sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
      const [x,y]=nearest;
      return {key:Math.abs(x)>Math.abs(y)?(x<0?"a":"d"):(y<0?"w":"s"),d:Math.round(Math.hypot(x,y))};
    });
    if(line) assert.equal(walk.d,305,"start a fresh --ember --line host");
    else {
      await p.keyboard.down(walk.key);
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0], pos=s.selfPos();
        return [...s.monsters.values()].some(m=>Math.hypot(m.rx-pos.x,m.ry-pos.y)<405);
      });
    }
    await p.keyboard.press("5");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(a=>a.moveId==="archer.brand"));
    if(!line) await p.keyboard.up(walk.key);
    // Also try a late tap with a basic attack already queued (G5.56).
    if(afterHit) await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.length>0);
    await p.keyboard.press("6");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.emberPct));
    await snap("ignition");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.hitIndex===2&&h.actionId===window.__upclassGame.scene.scenes[0].swingLog.find(a=>a.moveId==="archer.rain")?.actionId));
    await p.keyboard.press("Escape");
    const {hits,swings}=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0];
      return {hits:s.hitLog,swings:s.swingLog};
    });
    const cast=id=>hits.filter(h=>h.actionId===swings.find(a=>a.moveId===id).actionId);
    const marks=cast("archer.brand"), rain=cast("archer.rain"), procs=hits.filter(h=>h.emberPct);
    assert.ok(marks.length && marks.every(h=>!h.emberPct));
    assert.ok(procs.length && procs.every(h=>h.emberPct===rank*5 && rain.includes(h) && marks.some(m=>m.targetId===h.targetId)));
    assert.equal(new Set(procs.map(h=>h.targetId)).size,procs.length);
    if(line){
      assert.equal(procs.length,3);
      // With a later tap the pack may move away from the fourth, unmarked slime.
      if(afterHit) assert.ok(rain.length>=9 && rain.length<=12);
      else assert.equal(rain.length,12);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS Ember",{rank,marked:marks.length,hits:rain.length,activated:procs.map(h=>[h.targetId,h.hitIndex,h.emberPct,h.damage])});
  } catch(e){
    await snap("failure");
    console.error(errors,await p.evaluate(()=>{const s=window.__upclassGame?.scene.scenes[0];return {hits:s?.hitLog.slice(0,16),swings:s?.swingLog.slice(0,6)};}));
    throw e;
  } finally {await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
