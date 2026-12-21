// G10.51 · use a local Vite client and a disposable test-server.mts --playtest with UPCLASS_TUTORIAL=1.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT || "playwright");
const [vite = "5381", port = "2962", dir] = process.argv.slice(2);
assert.ok([vite, port].every(n => /^\d+$/.test(n)));
if (dir) mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: process.env.UPCLASS_BROWSER || "chrome", args: ["--mute-audio"] });
try {
  for (const job of ["mage", "warrior", "archer"]) {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
      reducedMotion: job === "archer" ? "reduce" : "no-preference"
    });
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const shot = async name => {
      if (dir && job === "mage") await page.screenshot({ path: resolve(dir, name + ".jpg"), quality: 90 });
    };
    // Only the local playtest launcher is stubbed. Join, naming, map, quests and save use the real test server.
    await page.route("**/__playtest/" + job, r => r.fulfill({ status: 204, headers: { "X-Playtest-Port": port } }));
    let unblock;
    const hold = new Promise(resolve => { unblock = resolve; });
    let requested = false;
    await page.route("**/art/v69/**", async r => {
      requested = true;
      await hold;
      await r.continue();
    });
    await page.goto("http://127.0.0.1:" + vite + "/characters.html");
    await page.locator("[data-card=" + job + "]").click();
    await page.locator("#enter").click();
    const name = page.locator("#nm-input");
    await name.waitFor();
    await name.fill("!");
    await name.press("Enter");
    assert.ok(await name.isVisible());
    await name.fill(job + Date.now().toString().slice(-8));
    await page.waitForTimeout(450);
    assert.equal(requested, false);
    const meter = page.locator(".arrival-track");
    assert.equal(await meter.isVisible(), false);
    await shot("name");
    await name.press("Enter");
    await meter.waitFor();
    await page.waitForTimeout(1400);
    assert.ok(requested);
    const percent = Number(await meter.getAttribute("aria-valuenow"));
    assert.ok(percent > 0 && percent < 100);
    await shot("loading");
    unblock();
    await page.waitForFunction(() => document.querySelector(".arrival-track")?.getAttribute("aria-valuenow") === "100" || !document.querySelector("#arrival"));
    await page.locator("#arrival").waitFor({ state: "detached" });
    const step = target => page.waitForFunction(s => window.__upclass?.tutorial()?.flow.event?.step === s, target);
    await step("join-guild");
    assert.equal(await page.evaluate(() => window.__upclass.view().mapId), "town-01");
    const meet = page.getByRole("button", { name: "คุยกับมีนา", exact: true });
    await meet.waitFor();
    await page.waitForTimeout(350);
    await page.getByText(/อ่านรายละเอียดแล้วกด/).first().waitFor();
    await shot("guild");
    if (job === "warrior") await meet.click();
    else await page.keyboard.press("e");
    await page.getByText("เควส", { exact: true }).first().waitFor();
    await page.keyboard.press("e");
    await page.getByText("รับเควส", { exact: true }).first().waitFor();
    await step("join-guild");
    await shot("offer");
    await page.keyboard.press("e");
    await step("go-field");
    await page.waitForTimeout(450);
    await shot("accepted");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#arrival").waitFor({ state: "detached" });
    await step("go-field");
    assert.equal(await name.isVisible(), false);
    assert.deepEqual(errors, []);
    console.log(job, percent + "% while town held, guild, offer, go-field, resume OK");
    await page.close();
  }
} finally {
  await browser.close();
}
