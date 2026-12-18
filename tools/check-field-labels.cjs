// G6.34 G6.42 G7.27 • node --import tsx tools/check-field-labels.cjs with Playwright + Chrome.
// Same isolated ports as check-auto-live.cjs. Never uses the player's save.
const { chromium } = require("playwright");
const { fork } = require("node:child_process");
const { join, resolve } = require("node:path");
const { mkdtempSync, mkdirSync } = require("node:fs");
const { tmpdir } = require("node:os");
const assert = require("node:assert/strict");

async function checkCombatHud(page, out) {
  const auto = page.locator('[data-hunt="toggle"]');
  const gear = page.locator('[data-hunt="settings"]');
  for (const [width,height] of [[1280,720],[1366,768],[1920,913]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(220);
    const sizes = await page.evaluate(() => {
      const hud = window.__upclassGame.scene.scenes[0].hud;
      const slots = [...document.querySelectorAll(".ahud-hotbar [data-key]")].filter(b => /^[1-8]$/.test(b.dataset.key));
      return [hud.layoutNow.bottom, slots.map(b=>b.getBoundingClientRect().width)];
    });
    assert.equal(sizes[1].length,8);
    for(const size of sizes[1]) assert.ok(Math.abs(size - sizes[0]*68*0.7)<0.1);
    console.log("PASS combat HUD",width,"slot px",sizes[1][0]);
  }
  await page.mouse.move(10,300);
  await page.screenshot({path:join(out,"off.png")});
  assert.equal(await auto.getAttribute("aria-pressed"),"false");
  await auto.click();
  await page.waitForFunction(()=>window.__upclassGame.scene.scenes[0].auto.active,null,{timeout:4000});
  await page.mouse.move(10,300);
  await page.waitForTimeout(350);
  assert.equal(await auto.getAttribute("aria-pressed"),"true");
  await page.screenshot({path:join(out,"on.png")});
  await auto.click();
  await page.waitForFunction(()=>!window.__upclassGame.scene.scenes[0].auto.active);
  assert.equal(await auto.getAttribute("aria-pressed"),"false");
  await gear.click();
  await page.locator(".au-more").waitFor({timeout:3000});
  await page.keyboard.press("Escape");
  await page.setViewportSize({width:1366,height:768});
  await page.waitForTimeout(250);
  console.log("PASS toggle AUTO and settings");
}

async function checkMenus(browser, out) {
  const w = await browser.newPage({viewport:{width:1366,height:768},locale:"th-TH"});
  const errors = [];
  w.on("pageerror", e => errors.push(e.message));
  const opened = () => w.evaluate(()=>{
    const scene = window.__upclassGame.scene.scenes[0];
    return [scene.hud.v88.isOpen, scene.hud.skillWindow.isOpen, scene.board.isOpen,
      scene.worldMap.isOpen, scene.party.windowOpen].map((v,i)=>v ? "ikjmp"[i] : "").join("");
  });
  const expect = async (key, value) => {
    await w.keyboard.press(key);
    await w.waitForTimeout(105);
    assert.equal(await opened(), value, key + " expected " + value);
  };
  try {
    await w.goto("http://127.0.0.1:58934/?play=warrior&mute=1&port=28934");
    const input = w.locator(".nm-root input");
    await input.fill("Aster");
    await w.keyboard.press("Enter");
    await input.waitFor({state:"hidden"});
    await w.waitForTimeout(1200);
    await checkCombatHud(w, out);
    for(const key of "ikjmp"){
      await expect(key,key);
      await expect(key,"");
    }
    for(const key of "ikjmpi") await expect(key,key);
    await expect("Escape","");
    await w.keyboard.down("k");
    await w.keyboard.down("k");
    await w.keyboard.up("k");
    assert.equal(await opened(),"k");
    await expect("k","");
    await expect("Shift+i","");
    const chat = w.locator(".chat-a-input");
    await chat.click();
    await w.keyboard.type("ikjmp");
    assert.equal(await chat.inputValue(),"ikjmp");
    assert.equal(await opened(),"");
    await w.keyboard.press("Escape");
    await w.locator('[data-menu="settings"]').click();
    await w.locator('button[data-tab="controls"]').click();
    await w.screenshot({path:join(out,"controls.png")});
    assert.deepEqual(errors,[]);
    console.log("PASS menu keys, switching, held key, modifier, typing");
  } catch(e) {
    await w.screenshot({path:join(out,"failed-menu.png")}).catch(()=>{});
    throw e;
  } finally { await w.close(); }
}

async function check() {
  const out = process.env.LIVE_SHOTS || mkdtempSync(join(tmpdir(), "upclass-field-"));
  mkdirSync(out, { recursive: true });
  const { createServer } = await import("vite");
  const client = await createServer({ root: resolve("packages/client"), logLevel: "error",
    server: { host: "127.0.0.1", port: 58934, strictPort: true } });
  const server = fork(join(__dirname,"e2e/auto-sample.mts"), [], { execArgv: ["--import","tsx"], windowsHide:true });
  let browser, page;
  try {
    await new Promise((ok, fail) => {
      const timer = setTimeout(() => fail(Error("server timeout")), 25000);
      server.on("message", data => { if (data === "ready") { clearTimeout(timer); ok(); } });
      server.once("exit",()=>{clearTimeout(timer);fail(Error("test server exited"));});
    });
    await client.listen();
    browser = await chromium.launch({channel:"chrome",args:["--mute-audio","--enable-unsafe-swiftshader"]});
    await checkMenus(browser, out);
    page = await browser.newPage({viewport:{width:1280,height:720},locale:"th-TH"});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => {
      const proto = CanvasRenderingContext2D.prototype;
      const original = proto.fillText;
      window.captions = new Map();
      proto.fillText = function (s,...args) {
        if (this.font.includes("Prompt") && typeof s === "string") window.captions.set(s,this.font);
        return original.call(this,s,...args);
      };
    });
    await page.goto("http://127.0.0.1:58934/?mage=1&mute=1&port=28934");
    const input = page.locator(".nm-root input");
    await input.fill("Mira");
    await page.keyboard.press("Enter");
    await input.waitFor({state:"hidden"});
    await page.waitForFunction(()=>[...window.captions.keys()].some(t=>t.startsWith("Lv. 3") && t.endsWith("กระต่ายใบอ่อน")));
    const shielded = await page.evaluate(() => [...window.__upclassGame.scene.scenes[0].link.state.monsters.values()].map(m => m.shieldMax));
    assert.ok(shielded.length && shielded.every(max => max > 0), "shields on every monster");
    console.log("PASS shields",shielded.length);
    await page.keyboard.down("s");
    await page.keyboard.down("a");
    await page.waitForTimeout(830);
    await page.keyboard.up("s");
    await page.keyboard.up("a");
    await page.waitForTimeout(1180);
    await page.screenshot({path:join(out,"meadow.png")});
    // Inspect the actual cached source in a separate view. Do not alter the live game clock.
    const frames = await page.evaluate(async () => {
      const { YoungleafView } = await import("/src/art/world/youngleaf-view.ts");
      const { YOUNGLEAF_LOOKS } = await import("/src/art/world/youngleaf-look.ts");
      const bun = new YoungleafView("probe","bun.sprout",YOUNGLEAF_LOOKS["sprout-bun"]);
      const ctx = document.createElement("canvas").getContext("2d");
      let checked = 0, clearance = Infinity;
      ctx.drawImage = (src,_ox,oy,_drawWidth,drawHeight) => {
        const { width:w,height:h } = src;
        const pixels = src.getContext("2d").getImageData(0,0,w,h).data;
        let top=h, bottom=0;
        for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(pixels[(y*w+x)*4+3]>80) {
          top=Math.min(top,y); bottom=Math.max(bottom,y);
        }
        if (top <= 0 || top > h*0.29 || bottom >= h-1) throw Error("Clipped or missing ears "+[top,bottom,h]);
        const height = (bun.look.anchor[1] - (oy + top * drawHeight / h)) * bun.k;
        clearance = Math.min(clearance, bun.barOffset() - 19 - height);
        checked++;
      };
      for(const state of ["idle","move"]) for(let i=0;i<24;i++) {
        bun.clock.pose=()=>[state,(i+0.1)/24];
        bun.draw(ctx,{},25);
      }
      return { checked, clearance };
    });
    console.log(frames);
    assert.equal(frames.checked,48);
    assert.ok(frames.clearance >= 2, "Health bar clears both ears");
    console.log("PASS intact rabbit",frames.checked, "frames");
    await page.keyboard.press("q");
    await page.waitForTimeout(430);
    await page.screenshot({path:join(out,"target.png")});
    const drops = () => page.evaluate(()=>window.__upclassGame.scene.scenes[0].link.state.drops.size);
    for(let n=0;n<48 && !(await drops());n++){
      await page.keyboard.press("q");
      await page.waitForTimeout(510);
    }
    assert.ok(await drops(), "Mage defeated a monster with a drop");
    await page.waitForTimeout(900);
    await page.screenshot({path:join(out,"loot.png")});
    const texts = await page.evaluate(async () => {
      const { UNIT } = await import("/src/art/world/units.ts");
      const { DROP_ART_SCALE } = await import("/src/art/world/world.ts");
      const loot = [...window.captions].filter(([,font])=>{
        const size = parseFloat(font.match(/([0-9.]+)px/)?.[1] ?? "0");
        return Math.abs(size * UNIT - 10.4) < 0.01;
      }).map(([t])=>t);
      return { loot, scale:DROP_ART_SCALE };
    });
    console.log(texts);
    assert.equal(texts.scale, 2 * 0.4);
    assert.ok(texts.loot.some(t=>!t.startsWith("Lv.")), "10.4px Prompt loot text");
    // Two stacked items on an isolated canvas. The first icon intersects the second name.
    const layers = await page.evaluate(() => {
      const world = window.__upclassGame.scene.scenes[0].world;
      const sample = [...world.drops.values()][0];
      const probe = Object.create(world);
      const events = [];
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.roundRect = () => events.push("pill");
      ctx.fillText = text => events.push(text.startsWith("F · ") ? "manual" : "name");
      probe.drawItemIcon = () => events.push("icon");
      probe.labelZoom = 1;
      probe.drops = new Map([100,60].map((wy,i) =>
        [i,{...sample, wx:100, wy, claim:"free", inRange:i===1, bornAt:0}]));
      probe.drawDropForeground(ctx,2);
      return events;
    });
    assert.deepEqual(layers,["pill","name","pill","name","icon","icon"]);
    console.log("PASS overlapping icon priority");
    assert.ok(!texts.loot.some(t=>t.startsWith("F · ")));
    const target = await page.evaluate(() => {
      const s = window.__upclassGame.scene.scenes[0], c = s.cameras.main;
      const d = [...s.link.state.drops.values()][0];
      return d && [(d.x-c.worldView.x)*c.zoom, (d.y-c.worldView.y)*c.zoom];
    });
    if (target) await page.mouse.click(...target, {button:"right"});
    await page.waitForFunction(()=>window.__upclassGame.scene.scenes[0].pickupLog.some(r=>r.ok),null,{timeout:8500});
    const log = await page.evaluate(()=>window.__upclassGame.scene.scenes[0].pickupLog);
    assert.equal(new Set(log.map(r=>r.dropId)).size, log.length);
    console.log("PASS walk pickup", log.length);
    await page.screenshot({path:join(out,"picked.png")});
    await page.reload();
    await page.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.link?.status === "connected"
      && [...window.captions.keys()].some(t=>t.startsWith("Lv. 3") && t.endsWith("กระต่ายใบอ่อน")));
    console.log("PASS reconnect");
    assert.deepEqual(errors,[]);
    console.log("PASS",out);
  } catch(e) {
    await page?.screenshot({path:join(out,"failed.png")}).catch(()=>{});
    throw e;
  } finally {
    await browser?.close();
    await client.close();
    if(server.connected) server.send("close");
    setTimeout(()=>server.kill(),5000).unref();
  }
}
check().catch(e=>{console.error(e);process.exitCode=1});
