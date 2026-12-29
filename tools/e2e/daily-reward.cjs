// Disposable game server only: test-server.mts --port 2983 --start-map town-01.
// Run with Vite on 5383, NODE_PATH pointing to Playwright and optional --mobile.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

const mobile = process.argv.includes("--mobile");
const port = Number(process.argv[2]) || 2983;
const url = process.env.DAILY_TEST_CLIENT || "http://127.0.0.1:5383";
const out = path.join(os.tmpdir(), "upclass-daily-62");
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
  try {
    const page = await browser.newPage({
      viewport: mobile ? { width: 393, height: 676 } : { width: 1142, height: 893 },
      hasTouch: mobile, isMobile: mobile,
    });
    page.setDefaultTimeout(20000);
    page.on("pageerror", error => console.error("PAGE", error.message));
    const screenshot = name => page.screenshot({ path: path.join(out, (mobile ? "mobile-" : "") + name + ".png") });
    await page.addInitScript(() => setInterval(() => {
      const naming = window.__upclass?.naming?.();
      if (naming?.flow.phase === "editing") naming.submit();
    }, 180));
    async function ready() {
      await page.waitForFunction(() =>
        window.__upclass?.view?.().status === "connected" &&
        __upclass.view().players.some(p => p.self) && !__upclass.naming?.()?.open,
      null, { timeout: 80000 });
      await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60000 });
      const news = page.locator(".un-window .un-go");
      if (await news.isVisible()) await news.click();
    }
    const stamp = String(Date.now()).slice(-8);
    await page.goto(url + "/?port=" + port + "&slot=daily-" + stamp + "&name=QA" + stamp + "&mute=1", { timeout: 90000 });
    await ready();
    const rewardShortcut = page.locator(mobile ? ".boost-daily" : ".ahud-shortcuts .ahud-hit[data-daily-ready]");
    async function openReward() {
      await rewardShortcut.waitFor();
      if (mobile) await rewardShortcut.tap();
      else await rewardShortcut.click();
      await page.locator(".daily-reward[open]").waitFor();
    }
    await openReward();
    await page.waitForFunction(() => document.querySelector(".dr-progress")?.textContent.includes("0 / 7"));
    const item = page.locator(".dr-day .dr-item").nth(2);
    if (mobile) await item.tap();
    else await item.hover();
    await page.locator(".itip:visible").waitFor();
    assert.match(await page.locator(".itip:visible").innerText(), /Base EXP/);
    assert.ok(await item.locator("img").evaluate(img => img.complete && img.naturalWidth === 128 && img.getAttribute("src").endsWith("v=137")));
    await screenshot("hover");
    const button = page.locator(".dr-claim");
    if (mobile) await button.tap();
    else await button.click();
    await page.waitForFunction(() => document.querySelector(".dr-progress")?.textContent.includes("1 / 7"));
    assert.ok(await button.isDisabled());
    await screenshot("claimed");
    await page.locator(".dr-close").click();

    // The real inventory receives the ten small health potions exactly once.
    await page.keyboard.press("i");
    const potion = page.locator('.v88-slot[data-stack][aria-label^="ยาฟื้นพลังขวดเล็ก"]').first();
    await potion.waitFor();
    assert.equal(await potion.locator(".v88-qty").innerText(), "10");
    await page.keyboard.press("i");
    await screenshot("inventory");

    // The one-time beta boost gift still exists and is independent.
    assert.ok(await page.locator(".boost-gift").isVisible());

    await page.reload({ timeout: 60000 });
    await ready();
    await openReward();
    await page.waitForFunction(() => document.querySelector(".dr-progress")?.textContent.includes("1 / 7"));
    assert.ok(await page.locator(".dr-claim").isDisabled());
    await screenshot("rejoin");
    await page.locator(".dr-close").click();
    await page.locator(".daily-reward[open]").waitFor({ state: "hidden" });

    // A claim accepted by the transport may receive no response while the room is changing.
    const fixture = await page.evaluate(async () => {
      const { DailyRewardWindow } = await import("/src/ui/daily-reward-window.ts");
      const host = document.createElement("div");
      host.id = "daily-timeout-test";
      document.body.append(host);
      const calls = { claims: 0, refreshes: 0 };
      const windowUI = new DailyRewardWindow(host, () => { calls.claims++; return true; }, () => { calls.refreshes++; });
      windowUI.update({ claimed: 0, claimDay: 1, nextResetAt: Date.now() + 86400000 });
      windowUI.open();
      window.__dailyTimeoutTest = { windowUI, calls };
      return calls;
    });
    assert.equal(fixture.refreshes, 1);
    const retry = page.locator("#daily-timeout-test .dr-claim");
    await retry.click();
    assert.ok(await retry.isDisabled());
    await page.locator("#daily-timeout-test .dr-claim-notice").waitFor();
    assert.ok(await retry.isEnabled());
    assert.equal(await page.evaluate(() => window.__dailyTimeoutTest.calls.refreshes), 2);
    await retry.click();
    await page.evaluate(() => window.__dailyTimeoutTest.windowUI.update({ claimed: 1, claimDay: null, nextResetAt: Date.now() + 86400000 }));
    assert.ok(await retry.isDisabled());
    assert.equal(await page.evaluate(() => window.__dailyTimeoutTest.calls.claims), 2);
    console.log("Daily reward GUI, special-frame icon, claim, real inventory, rejoin and timeout retry passed", mobile ? "mobile" : "desktop");
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
