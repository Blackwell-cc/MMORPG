// npm install playwright outside the project, use NODE_PATH. Run against a disposable local server only.
// node --import tsx tools/e2e/test-server.mts --port 2952 --start-map town-01 --level-for QA=30 --job-level-for QA=10 --give mat.slime-jelly:5,herb.hibiscus:4
// For --trade-gear add --trade-gear to test-server and append ,currency.coin:8400,potion.hp-m:10,potion.mp-m:5,ring.amber:1 to --give.
// For --field, start the same disposable server on 2953 with --start-map meadow-01.
// npm run dev -w @upclass/client -- --port 5352 --strictPort
const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const path = require("node:path");
const out = process.argv[2] || path.join(require("node:os").tmpdir(), "peer-qa");
fs.mkdirSync(out, { recursive: true });
const stamp = Date.now().toString().slice(-6);
const names = ["QAAster" + stamp, "QAMira" + stamp];
const errors = [],
  checks = [];
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--mute-audio",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
    ],
  });
  const pages = [];
  const shot = (p, n) => p.screenshot({ path: path.join(out, n + ".png") });
  try {
    for (let i = 0; i < 2; i++) {
      const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
      pages.push(p);
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.stack || e.message));
      await p.addInitScript(() =>
        setInterval(() => {
          const n = window.__upclass?.naming?.();
          if (n?.flow.phase === "editing") n.submit();
        }, 180),
      );
      await p.goto(
        "http://localhost:5352/?port=" +
          (process.argv.includes("--field") ? 2953 : 2952) +
          "&slot=peer-" +
          stamp +
          "-" +
          i +
          "&name=" +
          names[i] +
          "&mute=1",
        {
          timeout: 80000,
        },
      );
      await p.waitForFunction(
        () =>
          window.__upclass?.view?.().status === "connected" &&
          __upclass.view().players.some((p) => p.self) &&
          !__upclass.naming?.()?.open,
        null,
        { timeout: 150000 },
      );
      await p.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 90000 });
      const news = p.locator(".un-window .un-go");
      if (await news.isVisible()) await news.click();
      console.log("Ready", names[i], await p.evaluate(() => __upclass.view().mapId));
    }
    const [a, b] = pages;
    await a.waitForFunction((n) => __upclass.view().players.some((p) => p.name === n), names[1]);
    await a.keyboard.down("a");
    await a.waitForTimeout(480);
    await a.keyboard.up("a");
    await a.waitForTimeout(450);
    const click = (p, s) => p.locator(s).click();
    const act = (p, s) => click(p, ".peer-card [data-action=" + s + "]");
    async function menu(id) {
      const target = await a.evaluate((n) => __upclass.view().players.find((p) => p.name === n).screen, names[1]);
      await a.mouse.click(target.x, target.y - 36, { button: "right" });
      await a.locator(".frd-pop-title").waitFor();
      assert.equal(await a.locator(".frd-pop-title").innerText(), names[1]);
      if (id === "invite") await shot(a, "menu");
      await click(a, ".frd-pop [data-id=" + id + "]");
    }
    if (process.argv.includes("--field")) {
      await menu("duel");
      await act(b, "accept");
      await a.locator(".spar-ring").waitFor();
      const position = () => a.evaluate(() => __upclass.view().players.map(({ x, y, self }) => ({ x, y, self })));
      const initial = await position();
      const x = (initial[0].x + initial[1].x) / 2,
        y = (initial[0].y + initial[1].y) / 2;
      await shot(a, "field-ready");
      await a.keyboard.down("a");
      await a.waitForTimeout(4800);
      await a.keyboard.press("Shift");
      await a.waitForTimeout(1100);
      await a.keyboard.up("a");
      const p = (await position()).find((s) => s.self),
        radius = Math.hypot(p.x - x, p.y - y);
      console.log("radius", radius);
      assert.ok(radius > 870 && radius <= 961);
      await shot(a, "field-edge");
      await click(b, "[data-spar=leave]");
      await a.locator(".spar-ring").waitFor({ state: "detached" });
      assert.deepEqual(errors, []);
      checks.push("field duel with movement, dash, edge and surrender");
      return;
    }
    if (process.argv.includes("--trade-gear")) {
      await menu("trade");
      await act(b,"accept");
      const bag=(p,id)=>p.locator('.peer-bag [data-item="'+id+'"]');
      const got=(p,id)=>p.locator('.tr-other [data-item="'+id+'"]');
      const sword="pb-petal-longsword",coat="pb-meadow-coat";
      await bag(a,coat).dragTo(a.locator(".tr-mine"));
      await got(b,coat).waitFor();
      await bag(b,sword).click();
      await got(a,sword).waitFor();
      await bag(a,"potion.hp-m").click();
      await got(b,"potion.hp-m").waitFor();
      await a.locator('.tr-mine [data-item="potion.hp-m"]').click();
      await a.locator(".tr-qty input").fill("3");
      await act(a,"save");
      await b.locator('.tr-other [data-item="potion.hp-m"] .tr-count:text-is("3")').waitFor();
      await bag(b,"potion.mp-m").click();
      await got(a,"potion.mp-m").waitFor();
      await act(b,"confirm");
      await a.locator(".peer-ready").waitFor();
      await a.locator(".tr-field input").fill("1200");
      assert.ok(await a.locator("[data-action=confirm]").isDisabled());
      await act(a,"money");
      await b.locator(".peer-ready").waitFor({state:"hidden"});
      await b.locator(".tr-other .tr-field").getByText("1,200").waitFor();
      checks.push("drag armor, offer sword, group potions, coin change clears approval");
      await a.mouse.move(3,3);
      await a.waitForTimeout(800);
      assert.equal(await a.locator(".tr-face canvas").count(),2);
      await shot(a,"gear");
      await got(a,sword).hover();
      const tip=a.locator(".itip");
      await tip.waitFor();
      assert.match(await tip.innerText(),/\+7/);
      await shot(a,"gear-hover");
      await a.mouse.move(4,4);
      await bag(a,sword).hover();
      await tip.waitFor();
      assert.match(await tip.innerText(),/\+7/);
      await a.mouse.move(3,3);
      checks.push("normal tooltip on bag and incoming +7");
      for(const [width,height] of [[844,390],[390,844]]){
        await a.setViewportSize({width,height});
        await a.waitForTimeout(400);
        await shot(a,"gear-"+width);
        const box=await a.locator("[data-action=confirm]").boundingBox();
        assert.ok(box && box.y+box.height<=height && box.x+box.width<=width);
      }
      await a.setViewportSize({width:1366,height:768});
      await act(a,"confirm");
      await b.locator(".peer-ready").waitFor();
      await act(b,"confirm");
      await a.locator(".peer-card").waitFor({state:"hidden"});
      assert.equal(await a.locator(".peer-card").evaluate(n=>getComputedStyle(n).display),"none");
      for(const [p,gear,coins] of [[a,sword,7200],[b,coat,9600]]){
        await p.waitForFunction(([gear,coins])=>{
          const lines=__upclass.view().bag;
          return lines.filter(i=>i.itemTypeId===gear).length===2 && lines.some(i=>i.itemTypeId==="currency.coin"&&i.qty===coins);
        },[gear,coins]);
      }
      checks.push("both players receive correct items and coins");
      assert.deepEqual(errors,[]);
      console.log("PASS",checks);
      return;
    }
    if (process.argv.includes("--edge-cases")) {
      await a.setViewportSize({ width: 1280, height: 720 });
      await b.setViewportSize({ width: 1024, height: 600 });
      await a.waitForTimeout(600);
      const gone = async () => Promise.all(pages.map((p) => p.locator(".peer-card").waitFor({ state: "hidden" })));
      await menu("trade");
      await act(b, "cancel");
      await gone();
      checks.push("recipient can decline trade");
      await a.waitForTimeout(5100);
      await menu("duel");
      await act(b, "accept");
      await a.locator(".spar-ring").waitFor();
      await click(b, "[data-spar=leave]");
      await Promise.all(pages.map((p) => p.locator(".spar-ring").waitFor({ state: "detached" })));
      checks.push("surrender closes both arenas");
      await a.waitForTimeout(5100);
      await menu("trade");
      await act(b, "accept");
      await a.locator(".peer-bag [data-action=more]").first().click();
      await b.locator(".peer-offer .peer-row").waitFor();
      await act(a, "confirm");
      assert.equal(await a.locator(".peer-card [data-action=confirm]").innerText(), "ยืนยันให้ฟรี");
      await act(a, "confirm");
      await b.locator(".peer-ready").waitFor();
      await shot(b, "gift");
      checks.push("one-sided gift needs an extra confirmation");
      await b.close();
      await a.locator(".peer-card").waitFor({ state: "hidden" });
      const getJelly = () =>
        a.evaluate(() => __upclass.view().bag.find((i) => i.itemTypeId === "mat.slime-jelly")?.qty);
      assert.equal(await getJelly(), 5);
      checks.push("disconnect cancels before transfer");
      await a.reload({ timeout: 90000 });
      await a.waitForFunction(
        () =>
          window.__upclass?.view?.().status === "connected" &&
          __upclass.view().bag.some((i) => i.itemTypeId === "mat.slime-jelly"),
        null,
        { timeout: 120000 },
      );
      assert.equal(await getJelly(), 5);
      checks.push("after reconnect no item lost");
      assert.deepEqual(errors, []);
      console.log("PASS", checks);
      return;
    }
    await menu("invite");
    await shot(a, "party-send");
    await click(a, ".frd-dialog[data-kind=invite] .frd-gold");
    await b.locator(".pty-invite-card .pty-gold").waitFor();
    await shot(b, "party");
    await click(b, ".pty-invite-card .pty-gold");
    await Promise.all(pages.map((p) => p.waitForFunction(() => __upclass.party.debug().view?.members.length === 2)));
    checks.push("party accepted via world menu");
    console.log(checks);
    const qty = (p, id, n) =>
      p.waitForFunction(
        ([id, n]) =>
          __upclass
            .view()
            .bag.filter((i) => i.itemTypeId === id)
            .reduce((a, i) => a + i.qty, 0) === n,
        [id, n],
      );
    await menu("trade");
    await act(b, "accept");
    // (G7.162) คลิก = ทั้งกอง · Shift+คลิก = ครึ่งของที่ยังไม่ได้เสนอ: เยลลี่ 5 → 3 · ชบา 4 → 2 แล้ว 3
    const more = (p, i) => p.locator(".peer-bag [data-action=more]").nth(i).click({ modifiers: ["Shift"] });
    await more(a, 0);
    await b.locator(".peer-offer .peer-row").waitFor();
    await more(b, 1);
    await a.locator(".peer-offer .peer-row").nth(1).waitFor();
    await act(a, "confirm");
    await b.locator(".peer-ready").waitFor();
    await more(b, 1);
    await a.locator(".peer-ready").waitFor({ state: "hidden" });
    await shot(a, "trade");
    checks.push("offer change resets both approvals");
    await act(a, "confirm");
    await b.locator(".peer-ready").waitFor();
    await act(b, "confirm");
    await Promise.all([
      qty(a, "mat.slime-jelly", 2),
      qty(a, "herb.hibiscus", 7),
      qty(b, "mat.slime-jelly", 8),
      qty(b, "herb.hibiscus", 1),
    ]);
    checks.push("both inventories updated");
    console.log(checks);
    await a.waitForTimeout(5100);
    await menu("duel");
    await b.locator(".peer-card [data-action=accept]").waitFor();
    await shot(b, "challenge");
    await act(b, "accept");
    await a.locator(".spar-ring").waitFor();
    const hp = () => b.locator(".spar-side:not(.spar-rival) .spar-name span").innerText();
    const vitals = () => a.evaluate(() => __upclass.view().players.map(({ name, hp, exp }) => ({ name, hp, exp })));
    const before = await vitals();
    const beforeBag = await a.evaluate(() => __upclass.view().bag);
    await a.evaluate(() => __upclass.growth().requestLearn({ "warrior.thrust": 1, "warrior.skill1": 1 }));
    await a.waitForFunction(() => __upclass.hotbar.ranks()?.["warrior.skill1"] > 0);
    await a.evaluate(() => __upclass.hotbar.place("1", "warrior.skill1"));
    const target = await a.evaluate((n) => __upclass.view().players.find((p) => p.name === n).screen, names[1]);
    const initial = await hp();
    await a.mouse.click(target.x, target.y - 32);
    await a.waitForTimeout(800);
    await shot(a, "countdown");
    assert.equal(await hp(), initial);
    await a.locator('.spar-ring[data-ready="true"]').waitFor();
    checks.push("no damage during countdown");
    await a.mouse.move(target.x, target.y - 26);
    await a.keyboard.press("1");
    await a.waitForTimeout(1050);
    console.log("Skill", initial, await hp());
    assert.notEqual(await hp(), initial);
    checks.push("learned Warrior sweep lands from hotbar");
    await a.mouse.down();
    await a.waitForTimeout(520);
    await a.mouse.up();
    await a.keyboard.press("Escape");
    await a.waitForTimeout(450);
    await shot(a, "duel");
    assert.equal(await hp(), await a.locator(".spar-rival .spar-name span").innerText());
    checks.push("private damage synchronized");
    await a.mouse.down();
    await Promise.all(pages.map((p) => p.locator(".spar-ring").waitFor({ state: "detached", timeout: 55000 })));
    await a.mouse.up();
    await shot(a, "result");
    assert.deepEqual(await vitals(), before);
    assert.deepEqual(await a.evaluate(() => __upclass.view().bag), beforeBag);
    checks.push("duel resolved for both without world HP or EXP changes");
    await qty(a, "herb.hibiscus", 7);
    assert.deepEqual(errors, []);
    console.log("PASS", checks);
  } catch (e) {
    console.log(errors);
    for (const [i, p] of pages.entries()) {
      await shot(p, "error-" + i).catch(() => {});
      console.log(await p.evaluate(() => __upclass?.view?.()?.bag).catch(() => {}));
    }
    throw e;
  } finally {
    fs.writeFileSync(path.join(out, "checks.json"), JSON.stringify({ checks, errors }, null, 2));
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
