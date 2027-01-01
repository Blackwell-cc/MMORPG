// คู่กับ mini-bosses.mts · เปิด Chrome เงียบ ดูบอสรองแต่ละตัวโผล่ โจมตี และโดนดาเมจจริง
const fs = require("fs"), os = require("os"), path = require("path");
const { chromium } = require(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "D:/upclass-tmp/g11v2-tools/node_modules/playwright");
const shots = process.argv[2];
(async () => {
  const meta = JSON.parse(fs.readFileSync(path.join(os.tmpdir(), "upclass-mini-bosses/active.json"), "utf8"));
  const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--mute-audio", "--disable-background-timer-throttling"] });
  const errors = [];
  for (const k of meta.keys) {
    const c = await b.newContext({ viewport: { width: 1366, height: 768 } });
    await c.addInitScript((key) => { localStorage.setItem("upclass.playerKey", key); setInterval(() => { const n = globalThis.__upclass?.naming?.(); if (n?.flow.phase === "editing") n.submit(); }, 150); }, k.key);
    const p = await c.newPage(); p.on("pageerror", (e) => errors.push(k.stage + " " + e)); p.setDefaultTimeout(15000);
    const boss = () => p.evaluate((id) => {
      const s = globalThis.__upclass.scene, st = s.link.state, m = [...st.monsters.values()].find((m) => m.typeId === id || m.type === id) ?? st.monsters.get(id), me = st.players.get(s.link.sessionId), cam = s.cameras.main;
      return { boss: m && { hp: m.hp, maxHp: m.maxHp, sx: (m.x - cam.worldView.x) * cam.zoom, sy: (m.y - 70 - cam.worldView.y) * cam.zoom }, me: me && { hp: me.hp, maxHp: me.maxHp } };
    }, k.boss);
    try {
      await p.goto(meta.url, { timeout: 60000 });
      await p.waitForFunction((m) => globalThis.__upclass?.scene?.mapId === m && !document.querySelector("#arrival"), k.mapId, { timeout: 120000 });
      await p.waitForTimeout(2500);
      const first = await boss(); await p.screenshot({ path: `${shots}/mini-${k.stage}-1.png` });
      let low = first.me?.hp ?? 0, last = low; const hits = []; let bossHp = 0;
      for (let i = 0; i < 56; i++) { await p.waitForTimeout(200); const s = await boss(); if (i % 3 === 0 && s.boss) await p.mouse.click(s.boss.sx, s.boss.sy); bossHp = s.boss?.hp ?? 0; const hp = s.me?.hp ?? last; if (hp < last) hits.push(last - hp); last = hp; low = Math.min(low, hp); if (i === 14 || i === 30) await p.screenshot({ path: `${shots}/mini-${k.stage}-${i === 14 ? 2 : 3}.png` }); }
      console.log(k.stage, "site", k.site + 1, JSON.stringify(first), "hits", hits.join(","), "lowest", low, "boss hp after", bossHp);
    } catch (e) { console.log(k.stage, "FAIL", String(e).slice(0, 300)); await p.screenshot({ path: `${shots}/mini-${k.stage}-fail.png` }).catch(() => {}); }
    await c.close();
  }
  console.log("page errors", errors.length, errors.slice(0, 3).join(" | ").slice(0, 400));
  await b.close();
  process.exit(0);
})();
