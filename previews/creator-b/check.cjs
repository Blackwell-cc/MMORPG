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
    assert.equal(await page.locator("[data-sex=M]").getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator(".nm-grid button").first().getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("label[for=nm-input]").innerText(), "ชื่อตัวละคร");
    for (const sex of ["F", "M"]) {
      await page.locator("[data-sex=" + sex + "]").click();
      await grid.first().waitFor();
      assert.equal(await grid.count(), 9);
      const pathFace = root + "/coord/g1-13-hair/round-05/parts/" + sex + "-face.png";
      const src = "data:image/png;base64," + fs.readFileSync(pathFace).toString("base64");
      const results = await page.evaluate(
        async ({ src, sex }) => {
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
            // From the cheek outwards, a transparent run followed by ink inside
            // the temple/ear contour means scenery is leaking between two slots.
            // Stop above the freely hanging curls, which may separate at the jaw.
            const tile = styles[i].querySelector("canvas");
            const pixels = tile.getContext("2d").getImageData(0, 0, 464, 440).data;
            for (const dir of [-1, 1]) {
              const edge = dir < 0 ? 135 : sex === "F" ? 83 : 91;
              for (let y = -165; y <= -53; y++) {
                let gap = 0;
                for (let x = 20; x <= edge; x++) {
                  const alpha = pixels[((316 + y) * 464 + 282 + dir * x) * 4 + 3];
                  if (alpha < 160) gap++;
                  else if (alpha > 200 && gap) {
                    errors.push(["temple", sex, i + 1, dir, y, gap]);
                    break;
                  }
                }
              }
            }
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
        },
        { src, sex },
      );
      assert.deepEqual(results, []);
      assert.equal(await page.evaluate(() => window.checkPoses()), 432);
      console.log(sex, "9 styles x 10 colors: constant face and hair alpha. Swaps and reset passed");
    }
    const silhouettes = new Set();
    for (const job of ["mage", "archer", "warrior"]) {
      await page.evaluate(job => window.previewJob(job), job);
      await grid.first().waitFor();
      for (const sex of ["F", "M"]) {
        await page.locator("[data-sex=" + sex + "]").click();
        await grid.first().waitFor();
        const bounds = await page.evaluate(() => {
          const c = document.querySelector(".nm-preview canvas");
          const { width, height } = c;
          return [...document.querySelectorAll(".nm-grid button")].map(button => {
            button.click();
            const pixels = c.getContext("2d").getImageData(0, 0, width, height).data;
            let left = width, right = 0, top = height, bottom = 0;
            for (let i = 0; i < width * height; i++) {
              if (pixels[4 * i + 3] <= 64) continue;
              left = Math.min(left, i % width);
              right = Math.max(right, i % width);
              top = Math.min(top, Math.floor(i / width));
              bottom = Math.max(bottom, Math.floor(i / width));
            }
            return { left, right, top, bottom, width };
          });
        });
        assert.equal(bounds.length, 9);
        assert.ok(bounds.every(b => b.left > 0 && b.right < b.width - 1 && b.top > 0 && b.top < 130
          && Math.abs(b.bottom - 497) <= 2), job + " " + sex + " full body and foot contact");
        if (sex === "M") silhouettes.add(bounds[0].left + "," + bounds[0].right);
      }
    }
    assert.equal(silhouettes.size, 3, "Three distinct class silhouettes");
    await page.locator(".nm-test select").selectOption({ index: 7 });
    await page.locator(".nm-test button").click();
    assert.match(await page.locator(".sheet").innerText(), /M07/);
    await page.locator(".sheet button").click();
    await page.locator('[data-slot="front"]').click();
    await page.locator('[data-slot="band"]').click();
    await page.locator(".dye button").nth(5).click();
    await page.locator(".nm-grid button").nth(2).click();
    assert.equal(await page.locator(".nm-test select").evaluate((el) => el.selectedIndex), 0);
    for (const selector of ['[data-slot="front"]', '[data-slot="band"]', ".dye button:nth-child(6)"]) {
      assert.equal(await page.locator(selector).getAttribute("aria-pressed"), "true");
    }
    await page.locator("[data-lang=en]").click();
    assert.equal(await page.locator("#nm-zoom, [data-turn], button.nm-preview").count(), 0);
    assert.equal(await page.locator("label[for=nm-input]").innerText(), "Character name");
    assert.equal(await page.locator(".skin button").count(), 0);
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
