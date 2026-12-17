// From the repo root, with Playwright and Chrome: node packages/client/test/warrior-career.cjs
// Isolated component check with no game server, credentials or persistent player state.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
async function check() {
  const { createServer } = await import("vite");
  const vite = await createServer({
    root: path.resolve(__dirname, ".."),
    server: { host: "127.0.0.1", port: 59074, strictPort: true, hmr: false },
    cacheDir: fs.mkdtempSync(path.join(require("node:os").tmpdir(), "warrior-career-")),
    logLevel: "error",
  });
  const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
  try {
    await vite.listen();
    const p = await browser.newPage({ viewport: { width: 1680, height: 990 } });
    p.setDefaultTimeout(9000);
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    p.on("response", r => { if (r.status() >= 400) errors.push(r.url()); });
    await p.route("**/career-check", r => r.fulfill({ contentType: "text/html", body: `<!doctype html>
      <meta charset="utf-8"><link rel="icon" href="data:,">
      <style>@font-face{font-family:Prompt;src:url(/art/v62/fonts/Prompt-Medium.ttf);font-weight:400 500}
      @font-face{font-family:Prompt;src:url(/art/v62/fonts/Prompt-SemiBold.ttf);font-weight:600 900}
      body{height:100vh;margin:0;background:#394a36}</style><body></body>` }));
    await p.goto("http://127.0.0.1:59074/career-check");
    await p.evaluate(async () => {
      const { SkillWindow } = await import("/src/ui/skill-window.ts");
      window.skills = new SkillWindow(document.body, { getCareerPlayer: () => ({name:"Aster",level:12}) });
      window.skills.setGrowth({ jobLevel:4, skillRanks: {"warrior.skill1":2, "warrior.thrust":1}, skillPoints: 9 });
      window.skills.open();
    });
    const capture = async suffix => {
      if (process.env.CAREER_CAPTURE) {
        fs.mkdirSync(process.env.CAREER_CAPTURE, { recursive:true });
        await p.screenshot({ path: path.join(process.env.CAREER_CAPTURE, suffix + ".png") });
      }
    };
    const click = s => p.locator(s).click();
    await click(".skw-up");
    const plan = await p.evaluate(() => window.skills.read().plan);
    assert.equal(plan["warrior.skill1"], 3);
    await p.getByText("เส้นทางอาชีพ", {exact:false}).first().click();
    assert.equal(await p.locator(".wc-card").count(), 5);
    await p.evaluate(() => document.fonts.ready);
    assert.match(await p.locator(".wc-sheet header span").innerText(), /Aster.*Lv. 12.*Lv. 4/);
    await capture("map");
    for (const [job, count] of Object.entries({blade:8, master:6, paladin:8, royal:6, warrior:16})) {
      await click('[data-career="'+job+'"] button');
      assert.equal(await p.locator(".wc-icon").count(), count);
      const src = await p.locator(".wc-icon").first().evaluate(el => getComputedStyle(el).backgroundImage);
      assert.match(src, /^url/);
      await p.evaluate(async url => { const i = new Image(); i.src = url.slice(5,-2); await i.decode(); }, src);
      if (job === "blade") await capture("book");
      await click(".wc-filters button:last-child");
      assert.ok(await p.locator('.wc-ability[data-kind=passive]:visible').count());
      assert.equal(await p.locator('.wc-ability[data-kind=active]:visible').count(), 0);
      if (job !== "warrior") await p.keyboard.press("Escape");
    }
    await p.locator("[data-study]:visible button").first().click();
    assert.deepEqual(await p.evaluate(() => window.skills.read().plan), plan);
    await p.getByText("เส้นทางอาชีพ", {exact:false}).first().click();
    for (const [width,height] of [[1280,720],[844,390],[390,844]]) {
      await p.setViewportSize({width,height});
      await p.waitForTimeout(100);
      await capture("map-"+width);
      await click('[data-career="royal"] button');
      await capture("royal-"+width);
      assert.ok(await p.evaluate(() => document.querySelector(".wc-dialog").scrollWidth <= document.querySelector(".wc-dialog").clientWidth + 1));
      await click(".wc-sheet footer button");
    }
    await p.keyboard.press("Escape");
    assert.equal(await p.locator("dialog[open]").count(), 0);
    assert.deepEqual(await p.evaluate(() => window.skills.read().plan), plan);
    assert.deepEqual(errors, []);
    console.log("Warrior career, 44 skills, filters, navigation, 4 screen sizes and pending plan passed");
  } finally {
    await browser.close();
    await vite.close();
  }
}
check().catch(err => { console.error(err); process.exitCode=1; });
