// Run with tools/archer-playtest.mts --mark --qa [--line]. Only standard game inputs.
// Verify actual room hit events, including reduced motion in the unmodified field.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const line = process.argv.includes("--line");
const offset = Number(line) + (process.argv.includes("--qa") ? 2 : 0);
const rank = 2;
const output = process.env.G534_OUTPUT;
const slot = "mark" + Date.now().toString(36);
const url = `http://127.0.0.1:${5400+offset}/?archer=1&port=${2646+offset}&slot=${slot}`;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
  const p=await browser.newPage({
    viewport:line ? {width:1069,height:905} : {width:1069,height:705}, locale:"th-TH",
    ...(process.env.MARK_VIDEO ? {recordVideo:{dir:process.env.MARK_VIDEO,size:{width:1069,height:line?905:705}}} : {}),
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
  const learned=()=>p.waitForFunction(rank=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.mark"]===rank,rank);
  try {
    await p.goto(url);
    await p.locator(".nm-root input").fill("Mark"+slot.slice(-4));
    await p.keyboard.press("Enter");
    await p.locator(".nm-root input").waitFor({state:"hidden"});
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.brand"]===1);
    await p.locator('[data-menu="skills"]').click();
    await select("mark");
    const up=board.locator(".skw-up");
    assert.equal(await up.isDisabled(),true);
    for(const [id,n] of [["volley",2],["brand",2],["sight",3],["mark",rank]]) {
      await select(id);
      for(let i=0;i<n;i++) await up.click();
    }
    await board.locator(".skw-confirm").click();
    await learned();
    await board.getByText(/อัปเป็น Lv./).waitFor();
    await p.mouse.move(60,330);
    await snap("board");
    await p.keyboard.press("Escape");
    await p.reload();
    await learned();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].time.now>3000);
    assert.equal(await p.locator('[data-slot="slot"][aria-label*="หมายหัว"]').count(),0);
    assert.match(await p.locator('[data-slot="slot"][data-key="1"]').getAttribute("aria-label"),/สามศรไล่เงา Lv. 3/);
    const get=()=>p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],me=s.rangedPlayer();
      return {target:me.markTargetId,lock:s.rangedLock,count:me.markCount,x:me.x,y:me.y,
        sets:s.hitLog.filter(h=>h.huntMark?.casterId===s.link.sessionId).map(h=>({
          id:h.actionId,mob:h.targetId,n:h.huntMark.count,bonus:h.huntMark.bonusPct,damage:h.damage
        }))};
    });
    const waitForSet=n=>p.waitForFunction(n=>{
      const s=window.__upclassGame.scene.scenes[0];
      return s.hitLog.some(h=>h.huntMark?.casterId===s.link.sessionId && h.huntMark.count===n);
    },n,{timeout:8500});
    const start=await get();
    assert.equal(start.count,0);
    await p.keyboard.down("1");
    await waitForSet(1);
    if(!line) await p.keyboard.press("s",{delay:235});
    await waitForSet(2);
    await p.waitForTimeout(70);
    await snap("two");
    await waitForSet(3);
    await p.waitForTimeout(80);
    await snap("ready");
    await waitForSet(4);
    await p.keyboard.up("1");
    await p.waitForTimeout(95);
    await snap("impact");
    const end=await get();
    const series=end.sets.slice(0,4);
    assert.deepEqual(series.map(m=>m.n),[1,2,3,4]);
    assert.deepEqual(series.map(m=>m.bonus),[0,0,0,30]);
    assert.equal(new Set(series.map(m=>m.id)).size,4);
    assert.equal(new Set(series.map(m=>m.mob)).size,1);
    if (!line) assert.ok(Math.hypot(end.x-start.x,end.y-start.y)>10);
    if (line) {
      await p.waitForTimeout(850);
      await snap("reset");
      await p.keyboard.down("8");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].rangedPlayer()?.markCount===3);
      await snap("close");
      await p.keyboard.up("8");
    }
    await p.keyboard.press("Escape");
    await p.waitForFunction(()=>!window.__upclassGame.scene.scenes[0].rangedPlayer()?.markTargetId);
    await snap("clear");
    assert.deepEqual(errors,[]);
    console.log("PASS Mark",{line,series,dx:end.x-start.x,dy:end.y-start.y});
  } catch(e){
    await snap("failure");
    console.error(errors,await p.evaluate(()=>{const s=window.__upclassGame?.scene.scenes[0];return {hits:s?.hitLog.slice(-12),swings:s?.swingLog.slice(-8)};}));
    throw e;
  } finally {await p.context().close();await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
