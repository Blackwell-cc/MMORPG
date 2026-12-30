// Run from the repository root with Playwright and Chrome. Uses the real Mage skill panel.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

async function test() {
  const { createServer } = await import("vite");
  const vite = await createServer({
    root: path.resolve(__dirname, ".."),
    server: { host: "127.0.0.1", port: 59078, strictPort: true, hmr: false },
    logLevel: "error",
  });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await vite.listen();
    const p = await browser.newPage();
    const errors = [];
    p.on("pageerror", e => { errors.push(e.message); console.error(e); });
    p.on("response", r => { if (r.status() >= 400) errors.push(r.url()); });
    p.setDefaultTimeout(7000);
    await p.route("**/mage-check", r => r.fulfill({contentType:"text/html",body:`<!doctype html>
      <meta charset="utf-8"><link rel="icon" href="data:,">
      <style>@font-face{font-family:Prompt;src:url(/art/v62/fonts/Prompt-Medium.ttf);font-weight:400 500}
      @font-face{font-family:Prompt;src:url(/art/v62/fonts/Prompt-SemiBold.ttf);font-weight:600 900}
      body{height:100vh;margin:0;background:#223b34}</style><body></body>`}));
    await p.goto("http://127.0.0.1:59078/mage-check");
    await p.evaluate(async () => {
      await import("/@vite/env");
      const { mage541Picker } = await import("/src/scenes/mage-541-picker.ts");
      mage541Picker({
        ranks:{}, points:4, selected:"", needsTicket:false, close(){}, resetInfo:()=>({}),
        career:{player:()=>({name:"Aster",level:12}),growth:()=>({jobId:"mage",jobLevel:4})}
      });
    });
    const dialog = p.locator(".wc-dialog[open]");
    const photo = async name => {
      if (!process.env.CAREER_CAPTURE) return;
      fs.mkdirSync(process.env.CAREER_CAPTURE,{recursive:true});
      await p.screenshot({path:path.join(process.env.CAREER_CAPTURE,name+".png")});
    };
    const check = async selector => {
      const heights = await dialog.locator(selector).evaluateAll(async covers => {
        await document.fonts.ready;
        const bodies = { frostfire:405, "frostfire-archmage":391, thunderstone:448, skyshatter:411 };
        return Promise.all(covers.map(async cover => {
          const img = cover.querySelector("img"), bg = new Image();
          bg.src = getComputedStyle(cover).backgroundImage.slice(5,-2);
          await Promise.all([img.decode(),bg.decode()]);
          const id = cover.parentElement.dataset.career;
          if (!bodies[id]) return 0;
          const slot = cover.getBoundingClientRect(), rect = img.getBoundingClientRect();
          const bar = cover.querySelector(".wc-lock")?.getBoundingClientRect();
          const scale = Math.min(rect.width/img.naturalWidth,rect.height/img.naturalHeight);
          if (rect.left < slot.left-1 || rect.right > slot.right+1 || rect.bottom > slot.bottom+1 ||
              rect.bottom-img.naturalHeight*scale < Math.max(slot.top,bar?.bottom||0)-1)
            throw new Error("Out of bounds: "+id+" at "+innerWidth);
          return bodies[id]*scale;
        }));
      });
      assert.ok(await dialog.locator(".wc-body").evaluate(el =>
        [el,...el.querySelectorAll(".ac-label,.ac-info,.ac-page")].every(box=>box.scrollWidth<=box.clientWidth+1)
      ),"horizontal overflow: "+selector);
      return heights.filter(Boolean);
    };
    const equal = h => assert.ok(Math.max(...h)-Math.min(...h)<2,"Body heights "+h);
    for(const [width,height] of [[1366,820],[1280,720],[390,844],[844,390],[320,650],[1024,768],[1920,1080]]) {
      await p.setViewportSize({width,height});
      await p.getByText("เส้นทางอาชีพ",{exact:false}).first().click();
      await dialog.locator(".ac-map").waitFor();
      assert.equal(await dialog.locator(".ac-card").count(),5);
      assert.equal(await dialog.locator(".ac-cover>.wc-lock").count(),4);
      const heights = await check(".ac-card>.ac-cover");
      await photo("mage-"+width);
      assert.equal(heights.length,4);
      equal(heights);
      const full = [];
      for (const id of ["mage","frostfire","frostfire-archmage","thunderstone","skyshatter"]) {
        await dialog.locator('.ac-card[data-career="'+id+'"] button').click();
        await dialog.locator('.ac-page[data-career="'+id+'"]').waitFor();
        full.push(...await check(".ac-page>.ac-cover"));
        await photo(id+"-detail-"+width);
        await dialog.locator("footer button").last().click();
      }
      equal(full);
      console.log(width,heights.map(h=>h.toFixed(1)),full.map(h=>h.toFixed(1)));
      await dialog.locator("footer button").last().click();
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
    await vite.close();
  }
}
test().catch(e => { console.error(e); process.exitCode=1; });
