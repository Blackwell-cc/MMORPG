// Run with Playwright and Chrome after build.cjs. Compares native-size canvas pixels.
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "../..");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const page = await b.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(pathToFileURL(process.argv[2] || __dirname + "/try.html").href + "#rigTest");
    const grid = page.locator(".nm-grid canvas");
    await grid.first().waitFor();
    for (const sex of ["F", "M"]) {
      await page.locator("[data-sex=" + sex + "]").click();
      await grid.first().waitFor();
      assert.equal(await grid.count(), 9);
      const pathFace = root + "/coord/g1-13-hair/round-05/parts/" + sex + "-face.png";
      const src = "data:image/png;base64," + fs.readFileSync(pathFace).toString("base64");
      const results = await page.evaluate(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const ref = document.createElement("canvas");
        ref.width = img.width;
        ref.height = img.height;
        ref.getContext("2d").drawImage(img, 0, 0);
        const expected = ref.toDataURL();
        const dye = document.querySelectorAll(".dye button"),
          styles = document.querySelectorAll(".nm-grid button");
        const selected = document.querySelector(".nm-preview canvas");
        const errors = [];
        for (let i = 0; i < 9; i++) {
          const shapes = [];
          styles[i].click();
          const orig = selected.toDataURL();
          for (let d = 0; d < 10; d++) {
            dye[d].click();
            document.querySelector(".nm-test button").click();
            const slots = document.querySelectorAll(".sheet canvas");
            if (slots[1].toDataURL() !== expected) errors.push(["face", i, d]);
            slots.forEach((el, k) => {
              if (k === 1) return;
              const a = el.getContext("2d").getImageData(0, 0, el.width, el.height).data;
              if (d === 0) {
                shapes[k] = a;
                if (!a.some((v, j) => j % 4 === 3 && v === 255) || a[3] !== 0) errors.push(["empty", i, k]);
              } else {
                const shape = shapes[k];
                let changed = false;
                for (let j = 3; j < a.length; j += 4) {
                  if (shape[j] !== a[j]) {
                    errors.push(["alpha", i, k, d]);
                    break;
                  }
                  if (shape[j - 1] !== a[j - 1]) changed = true;
                }
                if (!changed) errors.push(["dye", i, k, d]);
              }
            });
            document.querySelector(".sheet button").click();
          }
          document.querySelector(".nm-undo").click();
          if (orig !== selected.toDataURL()) errors.push(["reset", i]);
          for (const slot of document.querySelectorAll("[data-slot]:not(:disabled)")) {
            slot.click();
            if ((slot.dataset.slot === "band" || slot.dataset.slot === "face") && orig === selected.toDataURL())
              errors.push(["swap", i]);
            slot.click();
            if (orig !== selected.toDataURL()) errors.push(["unequip", i]);
          }
        }
        return errors;
      }, src);
      assert.deepEqual(results, []);
      assert.equal(await page.evaluate(() => window.checkPoses()), 432);
      console.log(sex, "9 styles x 10 colors: constant face and hair alpha. Swaps and reset passed");
    }
    await page.locator(".nm-test select").selectOption({ index: 7 });
    await page.locator(".nm-test button").click();
    assert.match(await page.locator(".sheet").innerText(), /M07/);
    await page.locator(".sheet button").click();
    await page.locator("[data-lang=en]").click();
    await page.locator("#nm-zoom").click();
    await page.locator("[data-turn=left]").click();
    await page.locator(".skin button").last().click();
    await page.locator(".nm-submit").click();
    await page.locator("dialog[open]").waitFor({ timeout: 2500 });
    await page.locator("dialog[open] button").click();
    for (const [width, height] of [
      [1366, 768],
      [390, 844],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      for (const q of [".nm-grid button:last-child", ".dye button:last-child", ".nm-submit", "#nm-input"]) {
        const box = await page.locator(q).boundingBox();
        assert.ok(
          box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1,
          q + " at " + width,
        );
      }
    }
    assert.deepEqual(errors, []);
    console.log("Controls, dialog and viewport checks passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
