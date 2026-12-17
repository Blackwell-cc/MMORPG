// Run with node --import tsx tools/check-auto-live.cjs using Playwright + Chrome.
// Isolated loopback server and fresh SQLite save. Drive only browser inputs.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function test() {
  const {fork} = require("node:child_process");
  const {createServer: vite } = await import("vite");
  const host = "127.0.0.1", port = 28934;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),"upclass-live-"));
  const out = process.env.LIVE_SHOTS || tmp;
  fs.mkdirSync(out,{recursive:true});
  const client = await vite({root:path.resolve("packages/client"),server:{host,port:58934,strictPort:true},logLevel:"error"});
  const server = fork(path.join(__dirname,"e2e/auto-sample.mts"),[],{
    execArgv:["--import","tsx"],windowsHide:true
  });
  // tsx may send dependency metadata over the same IPC channel.
  const receive = (matches,ms) => new Promise((ok,fail)=>{
    const finish = (err,data)=>{
      clearTimeout(timer);
      server.off("message",onMessage);
      server.off("exit",onExit);
      if(err) fail(err); else ok(data);
    };
    const onMessage = msg=>{if(matches(msg)) finish(null,msg);};
    const onExit = ()=>finish(Error("test server exited"));
    const timer=setTimeout(()=>finish(Error("test server timeout")),ms);
    server.on("message",onMessage);
    server.on("exit",onExit);
  });
  const sample = ()=>{
    const pending = receive(msg=>Number.isFinite(msg?.at),5000);
    server.send("sample");
    return pending;
  };
  const measure = async (job,mode,action)=>{
    const start = await sample();
    await action();
    const end = await sample();
    const ms = end.at-start.at;
    const cpu = (end.user-start.user+end.system-start.system)/1000;
    console.log("CPU",job,mode,Math.round(ms),"ms wall",Math.round(cpu),"ms CPU",(cpu/ms*100).toFixed(2),"% of one core");
  };
  let browser;
  try {
    await receive(msg=>msg==="ready",25000);
    await client.listen();
    browser = await chromium.launch({channel:"chrome",args:["--mute-audio","--enable-unsafe-swiftshader"]});
    const errors = [];
    for (const mage of [false,true]) {
      const page = await browser.newPage({viewport:{width:1366,height:768},locale:"th-TH"});
      page.setDefaultTimeout(17500);
      page.on("pageerror", e=>{ console.log(e.message); errors.push(e.message); });
      const job = mage ? "mage" : "warrior";
      let sent = 0;
      page.on("websocket",socket=>{
        if (new URL(socket.url()).port === String(port)) socket.on("framesent",()=>sent++);
      });
      const snap = name => page.screenshot({path:path.join(out,job+"-"+name+".png")});
      const state = () => page.evaluate(()=>{
        const s = window.__upclassGame.scene.scenes[0], l=s.link, p=l.state.players.get(l.sessionId);
        return {running:s.auto.active,x:p.x,y:p.y,hp:p.hp,exp:p.exp,
          moves:s.swingLog.filter(a=>a.own).map(a=>a.moveId).slice(-8),loot:s.pickupLog.filter(x=>x.ok).length};
      });
      try {
        await page.goto("http://"+host+":58934/?mute=1&port="+port+(mage?"&mage=1":""));
        const input = page.locator(".nm-root input");
        await input.fill(mage?"Mira":"Aster");
        await page.keyboard.press("Enter");
        await input.waitFor({state:"hidden"});
        await page.waitForTimeout(950);
        const gear = page.locator('[data-hunt="settings"]'), auto = page.locator('[data-hunt="toggle"]');
        await gear.click();
        await page.locator(".au-more").waitFor();
        if (!mage) await page.locator('.au-slot input, input[aria-label^="ช่อง 1"]').first().check();
        await page.mouse.move(3,3);
        await snap("auto");
        await page.locator(".au-more").click();
        await snap("options");
        await page.keyboard.press("Escape");
        if(await page.locator("dialog[open]").count()) await page.keyboard.press("Escape");
        await gear.click();
        if (!mage) await page.locator('input[aria-label^="ช่อง 1"]').first().check();
        if (!mage) {
          const mp = page.locator('.auto-window input[name="mp"]');
          await mp.press("End");
        }
        console.log(job, "start",await state());
        sent = 0;
        await measure(job,"idle",()=>page.waitForTimeout(5000));
        console.log(job, "idle frames",sent);
        sent = 0;
        await measure(job,"hunt",async()=>{
          await page.locator(".au-go").click();
          await page.waitForFunction(()=>window.__upclassGame.scene.scenes[0].auto.active);
          await page.waitForFunction(()=>window.__upclassGame.scene.scenes[0].swingLog.some(a=>a.own));
          await snap("hunt");
          await page.waitForFunction(()=>window.__upclassGame.scene.scenes[0].pickupLog.some(r=>r.ok),null,{timeout:32000});
          if (!mage) await page.waitForFunction(()=>window.__upclassGame.scene.scenes[0].potions.useLog.some(r=>r.ok && r.mpRestored>0));
        });
        console.log(job,"hunt frames",sent);
        const s = await state();
        console.log(job,"hunted",s);
        assert.ok(s.running && s.exp>0 && s.loot>0);
        assert.ok(s.moves.includes(mage ? "mage.basic" : "warrior.skill1"));
        await page.keyboard.down("s");
        await page.waitForTimeout(250);
        await page.keyboard.up("s");
        assert.equal((await state()).running,false);
        await auto.click();
        await page.waitForFunction(()=>window.__upclassGame.scene.scenes[0].auto.active);
        await auto.click();
        assert.equal((await state()).running,false);
        await page.reload();
        await page.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.self);
        assert.equal((await state()).running,false);
        await gear.click();
        if (!mage) assert.ok(await page.locator('input[aria-label^="ช่อง 1"]').isChecked());
        await page.evaluate(()=>window.__upclassGame.scene.scenes[0].link.room.leave(true));
      } catch (err) {
        await snap("failed");
        console.error(await state().catch(()=>null));
        throw err;
      } finally { await page.close(); }
    }
    assert.deepEqual(errors,[]);
    console.log("PASS",out);
  } finally {
    await browser?.close();
    await client.close();
    if (server.connected) server.send("close");
    const timeout=setTimeout(()=>server.kill(),5000);
    timeout.unref();
  }
}
test().catch(e=>{console.error(e);process.exitCode=1});
