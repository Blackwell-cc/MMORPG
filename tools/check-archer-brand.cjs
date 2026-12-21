// Start tools/archer-playtest.mts --downpour (or --rain/--blast/--brand). Use --shower to focus on slot 6. Add --line to both commands to check the clustered pack.
// Gameplay via keyboard and mouse, debug surface only for observations.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const output = process.env.G534_OUTPUT;
const slot = "test" + Date.now().toString(36);
const line=process.argv.includes("--line");
const blast=process.argv.includes("--blast");
const downpour=process.argv.includes("--downpour");
const rain=downpour || process.argv.includes("--rain");
const shower=rain && process.argv.includes("--shower");
const offset = Number(line)+(downpour?6:rain?4:blast?2:0);
const url = `http://127.0.0.1:${5344+offset}/?archer=1&port=${2590+offset}&slot=${slot}`;

async function main(){
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  const viewport=process.argv.includes("--compact") ? {width:1069,height:905} : {width:1440,height:810};
  const p=await browser.newPage({viewport,locale:"th-TH",reducedMotion:process.argv.includes("--calm")?"reduce":"no-preference"});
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
    return {wing:s.knownSkillRanks?.["archer.wing"],mp:s.knownMp,until:me.wingUntil,readyAt:me.wingReadyAt,brand:s.knownSkillRanks?.["archer.brand"],tempest:s.knownSkillRanks?.["archer.tempest"],pierce:s.knownSkillRanks?.["archer.pierce"],rank:s.knownSkillRanks?.["archer.volley"],x:me.x,y:me.y,learn:s.growthReq.log.slice(-1),near,swings:s.swingLog.slice(-16).map(a=>[a.actionId,a.moveId]),hits:s.hitLog.slice(-50).map(h=>[h.actionId,h.hitIndex,h.targetId,h.damage,h.hpAfter,h.shieldAfter])};
  });
  try{
    await p.goto(url);
    await p.locator(".nm-root input").fill("Zephyr"+slot.slice(-3));
    await p.keyboard.press("Enter");
    await p.locator(".nm-root input").waitFor({state:"hidden"});
    await ready();
    const start=await status();
    if(line && rain) assert.equal(start.near[0]?.[1],305,"reset the isolated --rain --line host between runs to restore the staged pack");
    console.log("spawn",start);
    assert.equal(start.rank,1);
    const skill=key=>board.locator('.skw-node[data-skill="'+key+'"]');
    const up=board.locator(".skw-up"), confirm=board.locator(".skw-confirm");
    const badge=p.locator(".ahud-buff");
    const key=n=>p.locator('.ahud-hit[data-slot="slot"][data-key="'+n+'"]');
    const label=n=>key(n).getAttribute("aria-label");
    const move=async(from,to)=>{
      const a=await from.boundingBox(),b=await to.boundingBox();
      await p.mouse.move(a.x+a.width/2,a.y+a.height/2);
      await p.mouse.down();
      await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:9});
      await p.mouse.up();
    };
    assert.equal(start.brand,1);
    await open();
    const available=await points();
    for (const [id,n] of [["volley",2],["pierce",1],["wing",1],["tempest",1],...(rain?[["brand",2],["rain",2]]:[["brand",4]])]) {
      await skill(id).click();
      for(let i=0;i<n;i++) await up.click();
    }
    assert.equal(await points(),available-9);
    await confirm.click();
    await p.waitForFunction(n=>window.__upclassGame.scene.scenes[0].knownSkillRanks["archer.brand"]===n,rain?3:5);
    await skill("brand").click();
    assert.match(await board.innerText(),/14 MP/);
    assert.match(await board.innerText(),/2 วินาที/);
    assert.match(await board.innerText(),rain?/140%/:/150%/);
    assert.match(await board.innerText(),/90 หน่วย/);
    await snap("board");
    if (rain) {
      await skill("rain").click();
      assert.match(await board.innerText(),/180 หน่วย/);
      assert.match(await board.innerText(),/10 MP/);
      assert.match(await board.innerText(),/1.2 วินาที/);
      assert.match(await label(6),/ฝนศรสีชาด/);
      assert.match(await board.innerText(),/3 ระลอก/);
      assert.match(await board.innerText(),/3 × 30%.*90%/);
      await snap("rain");
    }
    assert.match(await label(5),/ศรตีตรา/);
    assert.match(await label(3),/ปีกหนุนศร/);
    assert.match(await label(4),/ศรพายุเวหา/);
    assert.equal(await p.locator(".ahud-wind-key").count(),0);
    assert.equal(await badge.isVisible(),false);
    // Drag from K into the bar and verify the layout survives a reconnect.
    await move(skill("brand"),key(8));
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hotbar.skillAt("8")==="archer.brand");
    await p.keyboard.press("Escape");
    await board.waitFor({state:"hidden"});
    await p.reload();
    await ready();
    await p.locator('[data-key="8"][aria-label*="ศรตีตรา"]').waitFor();
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].time.now>2400);
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hud.stats?.rangedPortrait?.canvas);
    const painted=await p.evaluate(()=>{
      const face=window.__upclassGame.scene.scenes[0].hud.stats.rangedPortrait.canvas;
      return face.getContext("2d").getImageData(100,60,150,150).data.some((v,i)=>i%4===3 && v>0);
    });
    assert.ok(painted,"Archer portrait has loaded after reconnect");
    await move(key(8),key(5));
    await move(key(3),key(4));
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hotbar.skillAt("4")==="archer.wing");
    assert.match(await label(5),/ศรตีตรา/);
    assert.match(await label(3),/ศรพายุเวหา/);
    await p.keyboard.press("t"); await p.keyboard.press("r");
    await p.mouse.move(80,300);
    await snap("slots");
    assert.equal((await status()).swings.length,0);
    assert.equal(await badge.isVisible(),false);
    await p.keyboard.press("4");
    await badge.waitFor();
    await move(key(4),key(3));
    assert.match(await label(3),/ปีกหนุนศร/);
    await badge.hover();
    await badge.locator('[role="tooltip"]').waitFor();
    await snap("buff");
    assert.match(await badge.innerText(),/5%/);
    await p.mouse.move(80,300);
    if(shower){
      assert.match(await label(6),/ฝนศรสีชาด/);
      if(!line){
        const [, ,dx,dy]=(await status()).near[0];
        const k=Math.abs(dx)>Math.abs(dy)?(dx<0?"a":"d"):(dy<0?"w":"s");
        await p.keyboard.down(k);
        await p.waitForFunction(()=>{
          const s=window.__upclassGame.scene.scenes[0],pos=s.selfPos();
          return [...s.monsters.values()].some(m=>Math.hypot(m.rx-pos.x,m.ry-pos.y)<435);
        });
        await p.keyboard.down("6");
        await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(a=>a.moveId==="archer.rain"));
        await p.keyboard.up(k);
      } else await key(6).click();
      await p.mouse.move(80,300);
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(a=>a.moveId==="archer.rain"));
      await snap("seal");
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0];
        return s.rainReady-s.serverNow<620;
      });
      await snap("arrows");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.hitIndex===1));
      await snap("second");
      await p.waitForFunction(()=>{
        const s=window.__upclassGame.scene.scenes[0];
        const first=s.swingLog.find(a=>a.moveId==="archer.rain");
        return s.hitLog.some(h=>h.actionId===first.actionId && h.hitIndex===2);
      });
      await snap("third");
      if(!line){
        await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.filter(a=>a.moveId==="archer.rain").length>=2);
        await p.keyboard.up("6");
      }
      const shot=await status();
      const cast=shot.swings.find(a=>a[1]==="archer.rain")[0];
      const pack=shot.hits.filter(h=>h[0]===cast);
      for(const i of [0,1,2]){
        const ids=pack.filter(h=>h[1]===i).map(h=>h[2]);
        assert.equal(ids.length,new Set(ids).size);
        assert.ok(ids.length>0 && ids.length<=4);
        if(line)assert.equal(ids.length,4);
      }
      await p.keyboard.press("Escape");
      assert.deepEqual(errors,[]);
      console.log("PASS: rain",line?"pack":"field",pack);
      return;
    }
    if (!line) {
      const [, ,dx,dy]=(await status()).near[0];
      const k=Math.abs(dx)>Math.abs(dy)?(dx<0?"a":"d"):(dy<0?"w":"s");
      const pos=await status();
      await p.keyboard.down(k);
      await p.waitForFunction(([x,y])=>{
        const s=window.__upclassGame.scene.scenes[0],pos=s.selfPos();
        return Math.hypot(pos.x-x,pos.y-y)>60 && [...s.monsters.values()].some(m=>Math.hypot(m.rx-pos.x,m.ry-pos.y)<450);
      },[pos.x,pos.y],{timeout:5000});
      await p.keyboard.down("5");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(a=>a.moveId==="archer.brand"));
      await p.keyboard.up(k);
    } else {
      await key(5).click();
      await p.mouse.move(80,300);
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(a=>a.moveId==="archer.brand"));
    }
    // Capture the clock before encoding screenshots on slow machines.
    // The acknowledgement may arrive before the next render updates serverNow.
    await p.waitForFunction(()=>{
      const s=window.__upclassGame.scene.scenes[0], remaining=s.brandReady-s.serverNow;
      return remaining>0 && remaining<=2000;
    },null,{timeout:2000});
    if (line) {
      await key(5).click();
      assert.equal((await status()).swings.filter(a=>a[1]==="archer.brand").length,1);
    }
    await snap("seal");
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.hitIndex===0));
    await snap("impact");
    if (!line) {
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.filter(a=>a.moveId==="archer.brand").length>1);
      await p.keyboard.up("5");
    }
    const shot=await status();
    const cast=shot.swings.find(a=>a[1]==="archer.brand")[0];
    const pack=shot.hits.filter(h=>h[0]===cast);
    assert.equal(pack.length,new Set(pack.map(h=>h[2])).size);
    assert.ok(pack.length>0&&pack.length<=4);
    if (line) assert.equal(pack.length,rain?3:1);
    console.log("first cast",pack);
    if(line){
      await p.keyboard.press("4");
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(a=>a.moveId==="archer.tempest"));
    }
    await p.keyboard.press("Escape");
    assert.deepEqual(errors,[]);
    console.log("PASS: hotbar, K drag, swap, reload, buff, brand",line?"pack":"field");
  }catch(err){
    console.error("status",await status().catch(()=>null),errors);
    await snap("failure");
    throw err;
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
