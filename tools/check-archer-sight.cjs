// Run with tools/archer-playtest.mts --sight --qa [--line]. Only standard game inputs.
// In the fixed room the same rank-1 Seed is out of reach before learning and lands after learning.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const line = process.argv.includes("--line");
const offset = Number(line) + (process.argv.includes("--qa") ? 4 : 0);
const rank = 5;
const output = process.env.G534_OUTPUT;
const slot = "sight" + Date.now().toString(36);
const url = `http://127.0.0.1:${5390+offset}/?archer=1&port=${2636+offset}&sight=1&slot=${slot}`;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
  const p=await browser.newPage({
    viewport:line ? {width:1069,height:905} : {width:1069,height:705}, locale:"th-TH",
    ...(process.env.SIGHT_VIDEO ? {recordVideo:{dir:process.env.SIGHT_VIDEO,size:{width:1069,height:line?905:705}}} : {}),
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
  const learned=()=>p.waitForFunction(rank=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.sight"]===rank,rank);
  try {
    await p.goto(url);
    await p.locator(".nm-root input").fill("Sight"+slot.slice(-4));
    await p.keyboard.press("Enter");
    await p.locator(".nm-root input").waitFor({state:"hidden"});
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0].knownSkillRanks?.["archer.brand"]===1);
    await p.locator('[data-menu="skills"]').click();
    await select("sight");
    const up=board.locator(".skw-up");
    assert.equal(await up.isDisabled(),true);
    assert.match(await board.innerText(),/อัปท่าหลักสายใดก็ได้/);
    await select("volley");
    await up.click();
    await board.locator(".skw-confirm").click();
    await board.getByText(/อัปเป็น Lv./).waitFor();
    await p.keyboard.press("Escape");
    const meter=p.locator(".archer-sight-meter");
    await meter.waitFor();
    const read=()=>p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],me=s.rangedPlayer();
      return {rank:me.sightRank,x:me.x,y:me.y,mp:s.knownMp,shots:s.swingLog.filter(h=>h.own).length,hits:s.hitLog.filter(h=>h.seedUntil).length};
    });
    const ready=async (re)=>{
      await p.waitForFunction(re=>new RegExp(re).test(document.querySelector(".archer-sight-meter")?.textContent),re);
      await p.mouse.move(60,330);
      await p.waitForTimeout(280);
    };
    await ready("DEX 9.*ระยะยิง 500");
    if (line) await p.locator(".ahud-notice").first().waitFor({state:"hidden"});
    const before=await read();
    assert.equal(before.rank,0);
    if(line){
      assert.match(await meter.innerText(),/เป้าใกล้สุด 520/);
      assert.match(await meter.innerText(),/ขยับอีก 20/);
      await p.keyboard.press("8");
      await p.waitForTimeout(800);
      assert.deepEqual(await read(),before);
    }
    assert.ok(await meter.evaluate(el => [...document.querySelectorAll(".ahud-notice")].every(n=>
      n.getBoundingClientRect().top>=el.getBoundingClientRect().bottom)));
    await snap("before");
    if (line) await p.waitForTimeout(700);
    await p.keyboard.press("k");
    await select("sight");
    for(let i=0;i<rank;i++) await up.click();
    assert.match(await board.innerText(),/DEX 14 · ระยะยิง 525/);
    assert.match(await board.innerText(),/DEX 9 · ระยะยิง 500/);
    await snap("plan");
    if (line) await p.waitForTimeout(850);
    await board.locator(".skw-confirm").click();
    await learned();
    await board.getByText(/อัปเป็น Lv./).waitFor();
    await p.mouse.move(60,330);
    await snap("board");
    await p.keyboard.press("Escape");
    await ready("DEX 14.*ระยะยิง 525");
    assert.equal((await read()).rank,5);
    await p.reload();
    await learned();
    await ready("DEX 14.*ระยะยิง 525");
    await meter.waitFor();
    assert.equal(await p.locator('[data-slot="slot"][aria-label*="เนตรเวหา"]').count(),0);
    assert.match(await p.locator('[data-slot="slot"][data-key="8"]').getAttribute("aria-label"),/ศรฝังเมล็ด Lv. 1/);
    if(line){
      assert.match(await meter.innerText(),/เป้าใกล้สุด 520/);
      assert.match(await meter.innerText(),/อยู่ในระยะ/);
    }
    await p.waitForTimeout(550);
    await snap("after");
    await p.keyboard.press("c");
    const dex=p.locator('.v88-stat-value[title*="จากเนตรเวหา"]');
    await dex.waitFor();
    assert.match(await dex.innerText(),/^14/);
    assert.equal(await dex.getAttribute("title"),"DEX 9 + 5 จากเนตรเวหา");
    await snap("stats");
    if (line) await p.waitForTimeout(550);
    await p.keyboard.press("Escape");
    await meter.waitFor();
    const after=await read();
    assert.deepEqual(after,{...before,rank:5});
    if(!line){
      // Approach the nearest monster with normal movement, correcting for wandering.
      for(let i=0;i<7;i++){
        const {dx,dy}=await p.evaluate(()=>{
          const s=window.__upclassGame.scene.scenes[0], pos=s.selfPos();
          const [dx,dy]=[...s.monsters.values()].map(m=>[m.rx-pos.x,m.ry-pos.y])
            .sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
          return {dx,dy};
        });
        if(Math.hypot(dx,dy)<365) break;
        const dir=Math.abs(dx)>Math.abs(dy)?(dx<0?"a":"d"):(dy<0?"w":"s");
        await p.keyboard.press(dir,{delay:Math.min(950,(Math.max(Math.abs(dx),Math.abs(dy))-315)*4)});
      }
    }
    if (!line) await p.keyboard.down("s");
    await p.keyboard.press("8");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(e=>e.own && e.moveId==="archer.seed"));
    await p.waitForTimeout(line ? 375 : 310);
    if (!line) await p.keyboard.up("s");
    await snap("shot");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.seedUntil));
    const hit=await read();
    assert.ok(hit.hits>=1);
    if (line) {
      assert.equal(hit.x,before.x);
      assert.equal(hit.y,before.y);
    } else {
      assert.ok(Math.hypot(hit.x-before.x,hit.y-before.y)>10);
    }
    await p.waitForTimeout(140);
    await snap("hit");
    await p.keyboard.press("Escape");
    assert.deepEqual(errors,[]);
    console.log("PASS Sight", {line,before,after,hit});
  } catch(e){
    await snap("failure");
    console.error(errors,await p.evaluate(()=>{const s=window.__upclassGame?.scene.scenes[0];return {hits:s?.hitLog.slice(-12),swings:s?.swingLog.slice(-8)};}));
    throw e;
  } finally {await p.context().close();await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
