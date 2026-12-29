// Disposable save only. Run test-server.mts --port 2967 --start-map town-01 and Vite on port 5367.
// NODE_PATH should contain Playwright. Run node tools/e2e/boosts.cjs [2967] [--mobile].
const mobile = process.argv.includes("--mobile");
const out = require("node:path").join(require("node:os").tmpdir(), "upclass-boost-134");
require("node:fs").mkdirSync(out, { recursive: true });
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
  const p = await b.newPage({
    viewport: mobile ? { width: 393, height: 676 } : { width: 1366, height: 768 },
    hasTouch: mobile,
    isMobile: mobile,
  });
  p.setDefaultTimeout(13000);
  p.on("response", (r) => {
    if (r.status() >= 400) console.log("badUrl", r.url().split("?")[0]);
  });
  p.on("pageerror", (e) => console.error("ERROR", e.message));
  p.on("console", (msg) => {
    if (msg.type() === "error" || msg.text().includes("boost")) console.log(msg.text().slice(0, 170));
  });
  const shot = (n) => p.screenshot({ path: out + "/" + (mobile ? "mobile-" : "") + n + ".png" });
  await p.addInitScript(() =>
    setInterval(() => {
      const n = window.__upclass?.naming?.();
      if (n?.flow.phase === "editing") n.submit();
    }, 180),
  );
  const ready = async () => {
    await p.waitForFunction(
      () =>
        window.__upclass?.view?.().status === "connected" &&
        __upclass.view().players.some((l) => l.self) &&
        !__upclass.naming?.()?.open,
      null,
      { timeout: 80000 },
    );
    await p.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60000 });
    await p.waitForTimeout(800);
    const news = p.locator(".un-window .un-go");
    if (await news.isVisible()) await news.click();
  };
  try {
    const stamp = String(Date.now()).slice(-6);
    await p.goto(
      (process.env.BOOST_TEST_CLIENT || "http://localhost:5367") + "/?port=" +
        (Number(process.argv[2]) || 2967) +
        "&slot=boost-" +
        stamp +
        "&name=QA" +
        stamp +
        "&mute=1",
      { timeout: 90000 },
    );
    await ready();
    console.log("ready");
    const gift = p.locator(".boost-gift");
    if (mobile) await gift.tap();
    else await gift.click();
    await p.waitForTimeout(700);
    await p.keyboard.press("i");
    const material = p.locator('[data-stack][aria-label*="เยลลี่"]').first();
    if (!mobile && await material.isVisible()) {
      await material.hover();
      await p.locator(".icb-price .icb-coin:visible").first().waitFor();
      await shot("coin");
    }
    let i = 0;
    for (const name of ["คัมภีร์ดาวรุ่ง", "ตำราฝึกวิชา", "โคลเวอร์นำโชค", "เป้ขนนก"]) {
      const slot = p.locator('[data-stack][aria-label^="' + name + '"]').first();
      if (mobile) await slot.tap();
      else await slot.click();
      const use = p.locator(".v88-pop-equip:visible").first();
      if (!mobile) await use.hover();
      assert.match(await p.locator(".icb-boost:visible").first().innerText(), /1 ชั่วโมง/);
      if (!i) await shot("bag");
      if (mobile) await use.tap();
      else await use.click();
      i++;
      await p.waitForFunction((n) => document.querySelectorAll(".boost-strip [data-boost]").length === n, i);
      console.log(name, "used");
      await p.waitForTimeout(300);
    }
    await p.keyboard.press("i");
    await p.waitForTimeout(2300);
    const drop = p.locator(".boost-strip [data-boost=drop]");
    if (mobile) await drop.tap();
    else await drop.hover();
    assert.deepEqual(await p.locator(".boost-strip b").allTextContents(),Array(4).fill("1H"));
    assert.match(await drop.locator("span").innerText(), /เหลือ 0:59:/);
    await shot("active");
    console.log("active", await p.locator(".boost-strip b").allTextContents());
    await p.reload({ timeout: 60000 });
    await ready();
    await p.waitForSelector(".boost-strip [data-boost=pack]");
    assert.equal(await p.locator(".boost-strip [data-boost]").count(), 4);
    assert.equal(await p.locator(".boost-gift").count(), 0);
    console.log("reloaded", await p.locator(".boost-strip b").allTextContents());
    await shot("rejoin");
    assert.equal(await p.locator(".boost-strip img").evaluateAll((imgs) => imgs.every((img) => img.naturalWidth > 0)), true);
    console.log(out);
  } catch (e) {
    await shot("err");
    console.error(e);
    process.exitCode = 1;
  } finally {
    await b.close();
  }
})();
