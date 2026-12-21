// Run with tools/archer-playtest.mts --roots --qa [--line]. Only standard game inputs.
// Inspect the game's received hits to distinguish root and shield state from decorative effects.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const line = process.argv.includes("--line");
const offset = Number(line) + (process.argv.includes("--qa") ? 2 : 0);
const rank = line ? 3 : 1;
const output = process.env.G534_OUTPUT;
const slot = "roots" + Date.now().toString(36);
const url = `http://127.0.0.1:${5380+offset}/?archer=1&port=${2626+offset}&slot=${slot}`;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
  const p=await browser.newPage({
    viewport:line ? {width:1069,height:905} : {width:1069,height:705}, locale:"th-TH",
    ...(process.env.ROOTS_VIDEO ? {recordVideo:{dir:process.env.ROOTS_VIDEO,size:{width:1069,height:line?905:705}}} : {}),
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
  const learned=()=>p.waitForFunction(rank=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.roots"]===rank,rank);
  try {
    await p.goto(url);
    await p.locator(".nm-root input").fill("Roots"+slot.slice(-4));
    await p.keyboard.press("Enter");
    await p.locator(".nm-root input").waitFor({state:"hidden"});
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.brand"]===1);
    await p.locator('[data-menu="skills"]').click();
    await select("roots");
    const up=board.locator(".skw-up");
    assert.equal(await up.isDisabled(),true);
    assert.match(await board.innerText(),/ต้องมีหนามบานสะพรั่งและน้ำค้างเลี้ยงชีพ/);
    await select("seed");
    await up.click(); await up.click();
    await select("thorns"); await up.click();
    await select("dew"); await up.click();
    await select("roots");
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
    assert.match(await key(6),new RegExp("รากโอบกาย Lv. "+rank));
    const status=()=>p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0], player=s.rangedPlayer();
      const bound=[];
      s.link.state.monsters.forEach(m=>{if(m.rootUntil>s.serverNow) bound.push(m.id);});
      return {shield:player.rootShield,ends:player.rootShieldUntil,ready:player.rootsReadyAt,bound,x:player.x,y:player.y};
    });
    if(!line){
      // Approach the nearest monster with normal movement, correcting for wandering.
      for(let i=0;i<7;i++){
        const {dx,dy}=await p.evaluate(()=>{
          const s=window.__upclassGame.scene.scenes[0], pos=s.selfPos();
          const [dx,dy]=[...s.monsters.values()].map(m=>[m.rx-pos.x,m.ry-pos.y])
            .sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
          return {dx,dy};
        });
        if(Math.hypot(dx,dy)<170) break;
        const dir=Math.abs(dx)>Math.abs(dy)?(dx<0?"a":"d"):(dy<0?"w":"s");
        await p.keyboard.press(dir,{delay:Math.min(950,(Math.max(Math.abs(dx),Math.abs(dy))-65)*4)});
      }
    }
    const buff=p.locator('[data-buff="roots"]');
    assert.equal(await buff.isVisible(),false);
    await p.keyboard.press("6");
    await buff.waitFor({state:"visible",timeout:4000});
    const first=await status();
    assert.equal(first.shield,line?8:4);
    assert.equal(first.ready-first.ends,6000);
    assert.ok(first.bound.length>0 && first.bound.length<=4);
    if(line) assert.equal(first.bound.length,4);
    const elapsed=ms=>p.waitForFunction(ms=>{
      const s=window.__upclassGame.scene.scenes[0];
      return s.serverNow-s.rangedPlayer().rootShieldUntil+4000>=ms;
    },ms);
    await elapsed(485);
    await snap("roots");
    await p.keyboard.press("6");
    assert.equal((await status()).ready,first.ready);
    await p.keyboard.down("8");
    await p.keyboard.press(line?"d":"s",{delay:250});
    await p.keyboard.up("8");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(e=>e.own && e.moveId==="archer.seed"));
    await elapsed(1650);
    const second=await status();
    assert.equal(second.bound.length,0);
    assert.ok(Math.hypot(second.x-first.x,second.y-first.y)>10);
    if(line) assert.equal(second.shield,8);
    await snap("ward");
    await elapsed(4230);
    assert.equal((await status()).shield,0);
    assert.equal(await buff.isVisible(),false);
    const hits=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0];
      return s.hitLog.filter(h=>h.targetId===s.link.sessionId);
    });
    const absorbed=hits.reduce((sum,h)=>sum+(h.absorbed||0),0);
    if(line) assert.ok(absorbed>0 && absorbed<=8);
    await p.keyboard.press("Escape");
    await snap("after");
    assert.deepEqual(errors,[]);
    console.log("PASS Roots", {rank,roots:first.bound.length,shield:first.shield,absorbed});
  } catch(e){
    await snap("failure");
    console.error(errors,await p.evaluate(()=>{const s=window.__upclassGame?.scene.scenes[0];return {hits:s?.hitLog.slice(-12),swings:s?.swingLog.slice(-8)};}));
    throw e;
  } finally {await p.context().close();await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
