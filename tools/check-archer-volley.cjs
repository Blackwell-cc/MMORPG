// G5.34 local integration check. Start tools/archer-playtest.mts --volley.
// Real mouse/keyboard input; the debug surface is only used for observations.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const output = process.env.G534_OUTPUT;
const slot = "test" + Date.now().toString(36);
const url = "http://127.0.0.1:5332/?archer=1&port=2578&slot=" + slot;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  const p=await browser.newPage({viewport:{width:1440,height:810},locale:"th-TH"});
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
    return {rank:s.knownSkillRanks?.["archer.volley"],x:me.x,y:me.y,learn:s.growthReq.log.slice(-1),near,swings:s.swingLog.slice(-3).map(a=>[a.actionId,a.moveId]),hits:s.hitLog.slice(-5).map(h=>[h.actionId,h.hitIndex,h.targetId,h.damage,h.hpAfter,h.shieldAfter])};
  });
  try{
    await p.goto(url);
    await p.locator(".nm-root input").fill(slot);
    await p.keyboard.press("Enter");
    await p.locator(".nm-root input").waitFor({state:"hidden"});
    await ready();
    const start=await status();
    console.log("spawn",start);
    assert.equal(start.rank,1);
    if (process.argv.includes("--pack")) {
      // The three roaming species west of the meadow crossroads. Walk and lock manually.
      await p.keyboard.down("a");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].selfPos().x<3640);
      await p.keyboard.up("a");
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0],g=s.monsters.get("goblin-1");
        return g && Math.hypot(g.rx-s.selfPos().x,g.ry-s.selfPos().y)<450 &&
          ["bun-1","puffcap-1"].every(id=>{
            const m=s.monsters.get(id);
            return m && Math.hypot(m.rx-g.rx,m.ry-g.ry)<318 && Math.hypot(m.rx-s.selfPos().x,m.ry-s.selfPos().y)<480;
          });
      });
      const xy=await p.evaluate(()=>{
        const s=window.__upclassGame.scene.scenes[0],c=s.cameras.main,g=s.monsters.get("goblin-1");
        return [(g.rx-c.worldView.x)*c.zoom,(g.ry-33-c.worldView.y)*c.zoom];
      });
      await p.mouse.click(...xy);
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].rangedLock==="goblin-1");
      await p.keyboard.down("1");
      await p.keyboard.down("d");
      const snapHit=await p.waitForFunction(capture=>{
        const s=window.__upclassGame.scene.scenes[0];
        const all=s.hitLog.some(hit=>hit.hitIndex===4&&
          new Set(s.hitLog.filter(h=>h.actionId===hit.actionId).map(h=>h.targetId)).size===3);
        if(!all)return false;
        return capture?s.world.canvas.toDataURL("image/png"):true;
      },!!output);
      await p.keyboard.up("d");
      await p.keyboard.press("Escape");
      if(output){
        fs.mkdirSync(output,{recursive:true});
        fs.writeFileSync(output+"/pack.png",Buffer.from((await snapHit.jsonValue()).split(",")[1],"base64"));
      }
      await p.waitForFunction(()=>!window.__upclassGame.scene.scenes[0].rangedLock);
      await p.keyboard.up("1");
      console.log("meadow pack",await status());
      assert.deepEqual(errors,[]);
      return;
    }
    await open();
    const initial=await points();
    assert.ok(initial>=2);
    await board.locator(".skw-up").click();
    await board.locator(".skw-up").click();
    assert.equal(await points(),initial-2);
    await snap("learn");
    await board.locator(".skw-confirm").click();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].growthReq.log.some(e=>e.kind==="skills"));
    assert.equal((await status()).rank,3);
    await board.locator(".skw-confirm:disabled").waitFor();
    assert.equal(await points(),initial-2);
    assert.ok(await board.locator(".skw-minus").isDisabled());
    await snap("saved");
    await board.locator(".skw-node[data-skill=rain]").click();
    assert.ok(await board.locator(".skw-up").isDisabled());
    await board.getByRole("button",{name:"ลองผัง",exact:true}).click();
    await board.locator(".skw-node[data-skill=volley]").click();
    await board.locator(".skw-up").click();
    await board.locator(".skw-confirm").click();
    await board.getByRole("button",{name:"กลับเกม",exact:true}).click();
    assert.equal(await points(),initial-2);
    await p.keyboard.press("Escape");
    await p.reload();
    await ready();
    assert.equal((await status()).rank,3);
    await open();
    assert.equal(await points(),initial-2);
    await p.keyboard.press("Escape");
    await board.waitFor({state:"hidden"});
    console.log("saved rank 3 after reload, real points",initial-2);
    const before=await status();
    await p.keyboard.down("q");
    await p.keyboard.down("s");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].world.archer.shots.size>=1);
    await p.keyboard.up("s");
    await snap("flight");
    await p.waitForFunction(()=>{
      const s=window.__upclassGame.scene.scenes[0];
      return s.swingLog.filter(e=>e.moveId==="archer.volley").length>=2&&s.hitLog.some(h=>h.hitIndex===2);
    });
    await p.keyboard.up("q");
    const after=await status();
    console.log("walking volley",after);
    assert.ok(after.y>before.y+8);
    await snap("hit");
    await p.keyboard.press("Escape");
    await p.waitForFunction(()=>!window.__upclassGame.scene.scenes[0].rangedLock);
    const point=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],c=s.cameras.main;
      const m=[...s.targetCandidates()].find(t=>t.alive && Math.hypot(t.x-s.selfPos().x,t.y-s.selfPos().y)<490);
      return m?[(m.x-c.worldView.x)*c.zoom,(m.y-33-c.worldView.y)*c.zoom]:null;
    });
    assert.ok(point);
    await p.mouse.click(...point);
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.filter(e=>e.moveId==="archer.basic").length>=2);
    await p.keyboard.press("Escape");
    console.log("basic",await status());
    await p.waitForFunction(()=>!window.__upclassGame.scene.scenes[0].rangedLock);
    const count=await p.evaluate(()=>window.__upclassGame.scene.scenes[0].swingLog.filter(e=>e.moveId==="archer.volley").length);
    await p.getByRole("button",{name:/สามศรไล่เงา Lv\. 3 · Q/}).click();
    await p.waitForFunction(n=>window.__upclassGame.scene.scenes[0].swingLog.filter(e=>e.moveId==="archer.volley").length>n,count);
    await p.keyboard.down("q");
    await p.waitForFunction(()=>{
      const s=window.__upclassGame.scene.scenes[0],l=s.link;
      return s.hitLog.some(h=>h.killed && s.swingLog.some(e=>e.moveId==="archer.volley" && e.actionId===h.actionId)) &&
        l.state.players.get(l.sessionId).exp>0;
    },undefined,{timeout:30000});
    await p.keyboard.press("Escape");
    await p.keyboard.up("q");
    await snap("reward");
    console.log("volley kill and XP",await p.evaluate(()=>{
      const l=window.__upclassGame.scene.scenes[0].link;
      return l.state.players.get(l.sessionId).exp;
    }));
    assert.deepEqual(errors,[]);
  }catch(err){
    console.error("status",await status().catch(()=>null),errors);
    await snap("failure");
    throw err;
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
