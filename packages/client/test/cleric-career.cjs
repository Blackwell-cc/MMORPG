// Use the isolated saved Cleric fixture on 2709, Vite on 5489.
// Then run node packages/client/test/cleric-career.cjs with Chrome and Playwright.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.UPCLASS_PLAYWRIGHT || "playwright");

async function check() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 820 } });
    const errors = [];
    p.on("pageerror", e => {console.log(e.message);errors.push(e.message)});
    p.on("response", r => {
      if(r.status() >=400 && r.url().includes("cleric-career")) errors.push(r.url());
    });
    await p.addInitScript(()=>localStorage.setItem("upclass.playerKey","cleric-check-1230"));
    await p.goto("http://127.0.0.1:5489/?port=2709&play=warrior", { waitUntil: "domcontentloaded" });
    await p.waitForFunction(()=>document.querySelector(".nm-root input") || document.querySelector(".cleric-recipient"),null,{timeout:60000});
    if(await p.locator(".nm-root input").isVisible()){await p.locator(".nm-root input").fill("Sunbeam"); await p.keyboard.press("Enter");}
    await p.locator("#arrival").waitFor({ state: "detached", timeout: 65000 });
    await p.waitForFunction(() => document.querySelector(".cleric-recipient")); // (G5.128) the skills now live on the ordinary bar
    if(process.env.QA_SHOT) await p.screenshot({path:"../cleric-in-game.jpg"});
    const board = p.locator(".cleric-board");
    const nav = board.getByRole("button", { name: /เส้นทางอาชีพ/ });
    const summary = board.locator(".skw-nav[aria-live]");
    const dialog = p.locator(".wc-dialog[open]");
    const map = dialog.locator(".ac-map");
    const detail = dialog.locator(".ac-page");

    await p.keyboard.press("k");
    const before = await summary.innerText();
    await board.locator(".skw-up").click();
    const pending = await summary.innerText();
    assert.notEqual(pending, before);
    await nav.click();
    await map.waitFor();
    assert.equal(await map.locator(".ac-card").count(), 5);
    assert.equal(await map.locator(".ac-cover .wc-lock").count(), 4);
    await map.locator("img").evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
    if(process.env.QA_SHOT) await p.screenshot({path:"../cleric-live-path.jpg"});
    const links = {
      cleric: ["dawn-bishop", "apostate"],
      "dawn-bishop": ["cleric", "seraph-saint"],
      "seraph-saint": ["dawn-bishop"],
      apostate: ["cleric", "dread-pontiff"],
      "dread-pontiff": ["apostate"],
    };
    for (const [job, nextJobs] of Object.entries(links)) {
      await map.locator('[data-career="' + job + '"] button').click();
      assert.equal(await detail.getAttribute("data-career"), job);
      assert.deepEqual(await detail.locator(".ac-links button").evaluateAll(
        buttons => buttons.map(btn => btn.dataset.career)), nextJobs);
      for (const next of nextJobs) {
        await detail.locator('button[data-career="' + next + '"]').click();
        assert.equal(await detail.getAttribute("data-career"), next);
        await detail.locator('button[data-career="' + job + '"]').click();
      }
      await p.keyboard.press("Escape");
      await map.waitFor();
    }
    await p.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await summary.innerText(), pending);
    assert.ok(await nav.evaluate(el => document.activeElement === el));
    await nav.click();
    await p.setViewportSize({ width: 390, height: 844 });
    await map.locator('[data-career="dread-pontiff"] button').click();
    await detail.waitFor();
    await dialog.locator("header button").click();
    assert.equal(await summary.innerText(), pending);
    await p.setViewportSize({ width: 1366, height: 820 });
    await p.keyboard.press("k");
    await board.waitFor({ state: "hidden" });
    await p.locator('[data-menu="skills"]').first().click();
    await nav.click();
    await map.waitFor();
    await dialog.locator("footer button").click();
    await nav.waitFor();
    assert.deepEqual(errors, []);
    console.log("Cleric career OK: 5 cards, 8 links, pending plan, focus, mobile, HUD");
  } finally {
    await browser.close();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
