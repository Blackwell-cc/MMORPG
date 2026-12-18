// node --import tsx tools/check-auto-tabs.cjs • isolated profile + temporary SQLite.
// Playwright's normal launch forces focus, so use an unmodified Chrome tab instead.
const assert = require("node:assert/strict");
const { fork } = require("node:child_process");
const fs=require('node:fs'), path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const {chromium}=require('playwright');
async function realChrome(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'upclass-tabs-'));
 const exe=process.env.CHROME_PATH || (process.platform === 'win32' ? path.join(process.env.PROGRAMFILES,'Google/Chrome/Application/chrome.exe') : chromium.executablePath());
 const proc=spawn(exe,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--no-default-browser-check','--mute-audio','--enable-unsafe-swiftshader','--window-size=1920,1000','about:blank'],{windowsHide:true,stdio:'ignore'});
 try{
 const file=path.join(dir,'DevToolsActivePort');
 for(let i=0;i<100&&!fs.existsSync(file);i++)await new Promise(ok=>setTimeout(ok,100));
 const port=Number(fs.readFileSync(file,'utf8').split('\n')[0]);
 const browser=await chromium.connectOverCDP('http://127.0.0.1:'+port,{noDefaults:true});
 return {proc,browser,dir};
 }catch(e){proc.kill();throw e}
}

async function test() {
  const out = process.env.LIVE_SHOTS || fs.mkdtempSync(path.join(os.tmpdir(),"upclass-focus-"));
  fs.mkdirSync(out,{recursive:true});
  const {createServer} = await import("vite");
  const client = await createServer({root:path.resolve("packages/client"),logLevel:"error",
    server:{host:"127.0.0.1",port:58934,strictPort:true}});
  const server = fork(path.join(__dirname,"e2e/auto-sample.mts"),[],{execArgv:["--import","tsx"],windowsHide:true});
  try {
    await new Promise((ok,fail)=>{
      const t=setTimeout(()=>fail(Error("server timeout")),20000);
      server.on("message",m=>{if(m==="ready"){clearTimeout(t);ok()}});
    });
    await client.listen();
    for (const job of ["warrior","mage"]) {
      const {proc,browser,dir}=await realChrome();
      const context=browser.contexts()[0];
      const game=context.pages()[0];
      const errors=[];
      game.on("pageerror",e=>errors.push(e.message));
      const snap=name=>game.screenshot({path:path.join(out,job+"-"+name+".png")});
      const read=()=>game.evaluate(()=>{
        const s=window.__upclassGame.scene.scenes[0],l=s.link,p=l.state.players.get(l.sessionId);
        return {hidden:document.hidden,active:s.auto.active,hp:p.hp,exp:p.exp,attacks:s.swingLog.filter(a=>a.own).length,loot:s.pickupLog.filter(a=>a.ok).length,patch:s.lastBackgroundAt};
      });
      try {
        await game.setViewportSize({width:1920,height:913});
        await game.goto("http://127.0.0.1:58934/?mute=1&port=28934&"+(job==="mage"?"mage=1":"play=warrior"));
        const input=game.locator(".nm-root input");
        await input.fill(job==="mage"?"Mira":"Aster");
        await game.keyboard.press("Enter");
        await input.waitFor({state:"hidden"});
        await game.waitForTimeout(1300);
        await game.locator('[data-hunt="toggle"]').click();
        await game.waitForFunction(()=>window.__upclassGame.scene.scenes[0].auto.active,null,{timeout:4000});
        await game.keyboard.press("i");
        await game.waitForFunction(()=>window.__upclassGame.scene.scenes[0].hud.v88.isOpen,null,{timeout:3000});
        await game.waitForTimeout(320);
        assert.ok((await read()).active);
        await game.keyboard.press("Escape");
        const other=await context.newPage();
        await other.bringToFront();
        await other.waitForTimeout(350);
        const start=await read();
        console.log(job,"before",start);
        assert.ok(start.hidden && start.active);
        let current=start;
        for(let i=0;i<50;i++){
          await other.waitForTimeout(500);
          current=await read();
          if (!current.active || current.exp>start.exp && current.loot>start.loot) break;
        }
        console.log(job,"after",current);
        assert.ok(current.hidden && current.active && current.patch>start.patch);
        assert.ok(current.attacks>start.attacks && current.exp>start.exp,"kill while hidden");
        await game.bringToFront();
        await game.waitForTimeout(600);
        assert.deepEqual([(await read()).hidden,(await read()).active],[false,true]);
        await snap("back");
        // Let the next enemy retaliate instead of killing it before its wind-up finishes.
        if (job === "warrior") {
          await game.waitForFunction(()=>{
            const s=window.__upclassGame.scene.scenes[0], l=s.link;
            return [...l.state.monsters.values()].some(m=>m.hp>0 && m.shield>0 && m.shield<m.shieldMax &&
              Math.hypot(m.x-s.selfPos().x,m.y-s.selfPos().y)<180);
          },null,{timeout:20000});
        }
        await game.keyboard.down("s");
        await game.waitForTimeout(130);
        await game.keyboard.up("s");
        assert.equal((await read()).active,false);
        if (job === "warrior") {
          await game.waitForFunction(()=>{
            const scene=window.__upclassGame.scene.scenes[0];
            const hp=scene.hud.health.sample(performance.now());
            return hp.moving && hp.trail-hp.fill > 0.015;
          },null,{timeout:11000});
          await snap("damage");
          console.log("PASS damage trail",await read());
        }
        assert.deepEqual(errors,[]);
        console.log("PASS",job,"manual stop after return");
      } catch(e) {
        console.log(errors,await read().catch(()=>null));
        await game.bringToFront().catch(()=>{});
        await snap("failed").catch(()=>{});
        throw e;
      } finally {
        await game.evaluate(()=>window.__upclassGame?.scene.scenes[0].link.room.leave(true)).catch(()=>{});
        const session=await browser.newBrowserCDPSession();
        await session.send("Browser.close").catch(()=>{});
        await browser.close();
        if (proc.exitCode===null) await new Promise(ok=>{proc.once("exit",ok);setTimeout(ok,1500).unref()});
        if (proc.exitCode===null) proc.kill();
        if (path.dirname(dir) === path.resolve(os.tmpdir()) && path.basename(dir).startsWith("upclass-tabs-"))
          fs.rmSync(dir,{recursive:true,force:true,maxRetries:4});
      }
    }
  } finally {
    await client.close();
    if (server.connected) server.send("close");
  }
}
test().catch(e=>{console.error(e);process.exitCode=1});