// Run with tools/archer-playtest.mts --thorns --qa [--line]. Only standard game inputs.
// Inspect the game's received hits to distinguish the bonus from decorative effects.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const line = process.argv.includes("--line");
const offset = Number(line) + (process.argv.includes("--qa") ? 2 : 0);
const rank = line ? 5 : 1;
const output = process.env.G534_OUTPUT;
const slot = "thorns" + Date.now().toString(36);
const url = `http://127.0.0.1:${5360+offset}/?archer=1&port=${2606+offset}&slot=${slot}`;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:line ? ["--disable-webgl","--disable-accelerated-2d-canvas"] : ["--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
  const p=await browser.newPage({
    viewport:line ? {width:1069,height:905} : {width:1069,height:705}, locale:"th-TH",
    ...(process.env.THORNS_VIDEO ? {recordVideo:{dir:process.env.THORNS_VIDEO,size:{width:1069,height:line?905:705}}} : {}),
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
  const learned=()=>p.waitForFunction(rank=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.thorns"]===rank,rank);
  try {
    await p.goto(url);
    await p.locator(".nm-root input").fill("Briar"+slot.slice(-4));
    await p.keyboard.press("Enter");
    await p.locator(".nm-root input").waitFor({state:"hidden"});
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.brand"]===1);
    await p.locator('[data-menu="skills"]').click();
    await select("thorns");
    const up=board.locator(".skw-up");
    assert.equal(await up.isDisabled(),true);
    assert.match(await board.innerText(),/อัปศรฝังเมล็ดเป็น Lv. 2/);
    await select("seed");
    await up.click();
    await select("thorns");
    for(let i=0;i<rank;i++) await up.click();
    await board.locator(".skw-confirm").click();
    await learned();
    await board.getByText(/อัปเป็น Lv./).waitFor();
    await p.mouse.move(60,330);
    await snap("board");
    await p.keyboard.press("Escape");
    await p.reload();
    await learned();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].time.now>2400);
    const key=k=>p.locator('[data-slot="slot"][data-key="'+k+'"]').getAttribute("aria-label");
    assert.match(await key(7),new RegExp("หนามบานสะพรั่ง Lv. "+rank));
    assert.match(await key(8),/ศรฝังเมล็ด Lv. 2/);
    const walk=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0], pos=s.selfPos();
      const [x,y]=[...s.monsters.values()].map(m=>[m.rx-pos.x,m.ry-pos.y])
        .sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
      return {key:Math.abs(x)>Math.abs(y)?(x<0?"a":"d"):(y<0?"w":"s"),d:Math.round(Math.hypot(x,y))};
    });
    if(!line){
      await p.keyboard.down(walk.key);
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0], pos=s.selfPos();
        return [...s.monsters.values()].some(m=>Math.hypot(m.rx-pos.x,m.ry-pos.y)<380);
      });
    } else assert.equal(walk.d,340,"start a fresh --thorns --qa --line room");
    const pos=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].selfPos());
    const repeat=line && process.argv.includes("--repeat");
    if(repeat) await p.keyboard.down("8");
    else await p.keyboard.press("8");
    // Queue during the first draw on the staged pack, or react to a confirmed seed while moving.
    if(line) await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(e=>e.own && e.moveId==="archer.seed"));
    else await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.seedUntil>0));
    if(repeat) await p.keyboard.down("7");
    else await p.keyboard.press("7");
    if(line) await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.seedUntil>0));
    if(!line){
      await p.keyboard.up(walk.key);
      const after=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].selfPos());
      assert.ok(Math.hypot(pos.x-after.x,pos.y-after.y)>25);
    }
    await snap("pod");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.thornCombo===true),null,{timeout:4500});
    const elapsed=ms=>p.waitForFunction(ms=>{
      const s=window.__upclassGame.scene.scenes[0];
      return Date.now()-s.hitLog.find(h=>h.thornCombo).receivedAt>=ms;
    },ms);
    if(repeat){
      await p.waitForFunction(()=>new Set(window.__upclassGame.scene.scenes[0].hitLog
        .filter(h=>h.thornCombo).map(h=>h.actionId)).size>=2,null,{timeout:5000});
      await p.keyboard.up("7");
      await p.keyboard.up("8");
      await p.keyboard.press("Escape");
      await snap("repeat");
      const moves=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].swingLog.filter(e=>e.own).map(e=>e.moveId));
      assert.deepEqual(moves.slice(0,4),["archer.seed","archer.thorns","archer.seed","archer.thorns"]);
      assert.deepEqual(errors,[]);
      console.log("PASS Repeat",moves);
      return;
    }
    await p.keyboard.press("Escape");
    await elapsed(120);
    await snap("bloom");
    await elapsed(800);
    const hits=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].hitLog.filter(h=>h.thornCombo));
    assert.equal(hits.length,new Set(hits.map(h=>h.targetId)).size);
    if(line){
      assert.equal(hits.length,4);
      await elapsed(1650);
      await p.keyboard.press("7");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.thornCombo===false),null,{timeout:4000});
      await p.waitForFunction(()=>Date.now()-window.__upclassGame.scene.scenes[0].hitLog.find(h=>h.thornCombo===false).receivedAt>=140);
      await snap("plain");
      await elapsed(3150);
      await p.keyboard.press("Escape");
    }
    assert.deepEqual(errors,[]);
    console.log("PASS Thorns", {rank, combo:hits.map(h=>[h.targetId,h.damage]),plain:line});
  } catch(e){
    await snap("failure");
    console.error(errors,await p.evaluate(()=>{const s=window.__upclassGame?.scene.scenes[0];return {hits:s?.hitLog.slice(-12),swings:s?.swingLog.slice(-8)};}));
    throw e;
  } finally {await p.context().close();await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
