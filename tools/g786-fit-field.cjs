// Visual fit on the local field only. No inventory aliases, no requests to equip an unissued item.
const { chromium } = require("playwright"),
  fs = require("node:fs");
async function start(b, job) {
  const p = await b.newPage({ viewport: { width: 1440, height: 840 } });
  await p.addInitScript((job) => {
    if (location.hostname === "127.0.0.1")
      localStorage.setItem(
        "upclass.playerKey" + (job === "warrior" ? "" : "." + job + ".main.default"),
        "fixture-g786-" + job,
      );
  }, job);
  await p.goto("http://127.0.0.1:5186/?port=2786&" + (job === "warrior" ? "play=warrior" : job + "=1"));
  await p.waitForFunction(() => window.__upclass?.view().players.some((a) => a.self && a.appearance), null, {
    timeout: 20000,
  });
  return p;
}
(async () => {
  const dir = process.argv[2];
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--enable-unsafe-swiftshader",
      "--disable-renderer-backgrounding",
      "--disable-background-timer-throttling",
    ],
  });
  try {
    const pages = [];
    for (const job of ["warrior", "mage", "archer"]) pages.push(await start(browser, job));
    const all = (fn) => Promise.all(pages.map(fn));
    await pages[2].waitForTimeout(3000);
    for (const [i, p] of pages.entries()) {
      await p.bringToFront();
      await p.waitForFunction(() => __upclass.view().players.length === 3);
      if (i === 2) break;
      const key = ["d", "a"][i];
      await p.keyboard.down(key);
      await p.waitForTimeout(1180);
      await p.keyboard.up(key);
    }
    await pages[0].waitForTimeout(3000);
    await all((p) =>
      p.evaluate(async () => {
        const { fitting } = await import("/playtest/headwear/layers.ts");
        const w = window.__upclassGame.scene.scenes.find((s) => s.world?.selfView).world;
        const entries = await Promise.all(
          [...w.players.values()].map(async (a) => {
            const key = a.look.head.key;
            if (!["M01:3:0", "M08:9:0", "F05:3:0"].includes(key)) throw Error(key);
            const fit = await fitting(key);
            return { a, fit, key, index: w.mage.has(a.id) ? 0 : w.archer.has(a.id) ? 2 : 1 };
          }),
        );
        window.tryOn = (hats) =>
          entries
            .map(({ a, fit, key, index }) => {
              a.look.head = fit(hats[index]);
              return a.look.head.key;
            })
            .sort()
            .join(",");
      }),
    );
    for (const [file, hats] of Object.entries({
      start: ["bare", "bare", "bare"],
      field: ["wizard", "steel", "hood"],
      swap: ["steel", "hood", "wizard"],
      swap2: ["hood", "wizard", "steel"],
      end: ["bare", "bare", "bare"],
    })) {
      const state = await all((p) => p.evaluate((h) => window.tryOn(h), hats));
      if (new Set(state).size !== 1) throw Error("Mismatch");
      console.log(file, state[0]);
      await pages[0].waitForTimeout(640);
      await pages[2].screenshot({ path: dir + "/" + file + ".png" });
    }
  } finally {
    await browser.close();
  }
})();
