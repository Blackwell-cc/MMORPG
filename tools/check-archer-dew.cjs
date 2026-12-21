// Run with tools/archer-playtest.mts --dew --qa [--line]. Only standard game inputs.
// Inspect the game's received hits to distinguish confirmed restores from decorative effects.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const line = process.argv.includes("--line");
const offset = Number(line) + (process.argv.includes("--qa") ? 2 : 0);
const rank = line ? 3 : 1;
const output = process.env.G534_OUTPUT;
const slot = "dew" + Date.now().toString(36);
const url = `http://127.0.0.1:${5370+offset}/?archer=1&port=${2616+offset}&slot=${slot}`;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
  const p=await browser.newPage({
    viewport:line ? {width:1069,height:905} : {width:1069,height:705}, locale:"th-TH",
    ...(process.env.DEW_VIDEO ? {recordVideo:{dir:process.env.DEW_VIDEO,size:{width:1069,height:line?905:705}}} : {}),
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
  const learned=()=>p.waitForFunction(rank=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.dew"]===rank,rank);
  try {
    await p.goto(url);
    await p.locator(".nm-root input").fill("Dew"+slot.slice(-4));
    await p.keyboard.press("Enter");
    await p.locator(".nm-root input").waitFor({state:"hidden"});
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.brand"]===1);
    await p.locator('[data-menu="skills"]').click();
    await select("dew");
    const up=board.locator(".skw-up");
    assert.equal(await up.isDisabled(),true);
    assert.match(await board.innerText(),/อัปศรฝังเมล็ดเป็น Lv. 3/);
    await select("seed");
    await up.click(); await up.click();
    await select("thorns");
    await up.click();
    await select("dew");
    for(let i=0;i<rank;i++) await up.click();
    await board.locator(".skw-confirm").click();
    await learned();
    await board.getByText(/อัปเป็น Lv./).waitFor();
    await p.mouse.move(60,330);
    await snap("board");
    await p.keyboard.press("Escape");
    await p.reload();
    await learned();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].time.now>3000);
    const key=k=>p.locator('[data-slot="slot"][data-key="'+k+'"]').getAttribute("aria-label");
    assert.equal(await p.locator('[data-slot="slot"][aria-label*="น้ำค้างเลี้ยงชีพ"]').count(),0);
    assert.match(await key(7),/หนามบานสะพรั่ง Lv. 1/);
    assert.match(await key(8),/ศรฝังเมล็ด Lv. 3/);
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
    } else assert.equal(walk.d,125,"start a fresh --dew --qa --line room");
    const pos=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].selfPos());
    await p.keyboard.down("8");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(e=>e.own && e.moveId==="archer.seed"));
    await p.keyboard.down("7");
    if(!line){
      await p.waitForFunction(pos=>{
        const after=window.__upclassGame.scene.scenes[0].selfPos();
        return Math.hypot(pos.x-after.x,pos.y-after.y)>35;
      },pos);
      await p.keyboard.up(walk.key);
    }
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.dew));
    await p.keyboard.up("7"); await p.keyboard.up("8");
    await p.keyboard.press("Escape");
    const elapsed=ms=>p.waitForFunction(ms=>{
      const s=window.__upclassGame.scene.scenes[0];
      return Date.now()-s.hitLog.find(h=>h.dew).receivedAt>=ms;
    },ms);
    await elapsed(430);
    await snap("heal");
    await elapsed(1650);
    await snap("after");
    const {hits,id}=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0];
      return {hits:s.hitLog,id:s.link.sessionId};
    });
    const procs=hits.filter(h=>h.dew);
    assert.equal(procs.length,1);
    const first=hits.findIndex(h=>h.dew);
    const plants=hits.slice(0,first+1).filter(h=>h.thornCombo!==undefined||h.seedUntil!==undefined);
    const casts=new Set(plants.map(h=>h.actionId)).size;
    assert.equal(casts,line?5:9);
    const gain=procs[0].dew;
    assert.equal(gain.casterId,id);
    assert.equal(gain.mp,1);
    if(line) {
      assert.equal(gain.hp,1);
      assert.ok(plants.some(h=>h.thornCombo));
      assert.ok(plants.length>casts);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS Dew", {rank,casts,contacts:plants.length,gain});
  } catch(e){
    await snap("failure");
    console.error(errors,await p.evaluate(()=>{const s=window.__upclassGame?.scene.scenes[0];return {hits:s?.hitLog.slice(-12),swings:s?.swingLog.slice(-8)};}));
    throw e;
  } finally {await p.context().close();await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
