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
      // This fixture replaces index.html, so import the same Vite flags used by the game.
      await import("/@vite/env");
      const { SkillWindow } = await import("/src/ui/skill-window.ts");
      window.skills = new SkillWindow(document.body, { getCareerPlayer: () => ({name:"Aster",level:12}) });
      window.skills.setGrowth({ jobLevel:4, skillRanks: {"warrior.skill1":2, "warrior.thrust":5}, skillPoints: 9 });
      window.skills.open();
    });
    const capture = async suffix => {
      if (process.env.CAREER_CAPTURE) {
        fs.mkdirSync(process.env.CAREER_CAPTURE, { recursive:true });
        await p.screenshot({ path: path.join(process.env.CAREER_CAPTURE, suffix + ".png") });
      }
    };
    const fits = d => {
      const body = d.querySelector(".wc-body");
      return body.scrollWidth <= body.clientWidth + 1 && [...body.querySelectorAll(".ac-card")].every(card => {
        const rect = card.getBoundingClientRect();
        return [...card.querySelectorAll(".ac-label, .ac-cover, button")].every(node => {
          const box = node.getBoundingClientRect();
          return box.left >= rect.left - 1 && box.right <= rect.right + 1 && box.bottom <= rect.bottom + 1;
        });
      });
    };
    const click = s => p.locator(s).click();
    await click(".skw-up");
    const plan = await p.evaluate(() => window.skills.read().plan);
    assert.equal(plan["warrior.skill1"], 3);
    await p.getByText("เส้นทางอาชีพ", {exact:false}).first().click();
    assert.equal(await p.locator(".wc-card").count(), 5);
    await p.evaluate(() => document.fonts.ready);
    assert.match(await p.locator(".wc-sheet header span").innerText(), /Aster.*Lv. 12.*Lv. 4/);
    await p.locator(".wc-map").evaluate(async d => {
      await Promise.all([...d.querySelectorAll(".ac-cover")].map(c => {
        const bg = new Image();
        bg.src = getComputedStyle(c).backgroundImage.slice(5,-2);
        return bg.decode();
      }));
    });
    assert.deepEqual(await p.locator(".wc-card strong").allTextContents(), ["Warrior", "Berserker", "Fenrir King", "Lion Knight", "Lionheart Marshal"]);
    assert.equal(await p.locator(".wc-card .wc-hero").count(), 4);
    await p.locator(".wc-card .wc-hero").evaluateAll(images => Promise.all(images.map(img => img.decode())));
    await capture("map");
    for (const [job, count] of Object.entries({berserker:8, fenrir:6, lionKnight:8, marshal:6, warrior:16})) {
      const cover = await p.locator('.wc-card[data-career="'+job+'"] .ac-cover').boundingBox();
      await p.mouse.click(cover.x + cover.width / 2, cover.y + cover.height / 2);
      assert.equal(await p.locator(".wc-profile").getAttribute("data-career"), job);
      assert.equal(await p.locator(".wc-icon").count(), count);
      const src = await p.locator(".wc-icon").first().evaluate(el => getComputedStyle(el).backgroundImage);
      assert.match(src, /^url/);
      await p.evaluate(async url => { const i = new Image(); i.src = url.slice(5,-2); await i.decode(); }, src);
      if (job === "berserker") await capture("book");
      await click(".wc-filters button:last-child");
      assert.ok(await p.locator('.wc-ability[data-kind=passive]:visible').count());
      assert.equal(await p.locator('.wc-ability[data-kind=active]:visible').count(), 0);
      if (job !== "warrior") await p.keyboard.press("Escape");
    }
    await p.locator("[data-study]:visible button").first().click();
    assert.deepEqual(await p.evaluate(() => window.skills.read().plan), plan);
    await p.getByText("เส้นทางอาชีพ", {exact:false}).first().click();
    for (const [width,height] of [[1366,820],[1280,720],[844,390],[390,844],[320,680]]) {
      await p.setViewportSize({width,height});
      await p.waitForTimeout(100);
      assert.ok(await p.locator("dialog[open]").evaluate(fits), "Warrior layout at " + width);
      await capture("map-"+width);
      await click('[data-career="marshal"] button');
      await capture("marshal-"+width);
      assert.ok(await p.evaluate(() => document.querySelector(".wc-dialog").scrollWidth <= document.querySelector(".wc-dialog").clientWidth + 1));
      await click(".wc-sheet footer button");
    }
    await p.keyboard.press("Escape");
    assert.equal(await p.locator("dialog[open]").count(), 0);
    assert.deepEqual(await p.evaluate(() => window.skills.read().plan), plan);
    assert.deepEqual(errors, []);
    console.log("Warrior career, 44 skills, filters, navigation, 6 screen sizes and pending plan passed");
    // Archer shares the dialog controls but only links outfits and class paths.
    await p.setViewportSize({width:1500,height:910});
    await p.evaluate(() => {
      window.skills.close();
      window.skills.setGrowth({jobLevel:4, skillRanks:{"archer.volley":1}, skillPoints:3});
      window.skills.open(true);
    });
    await click(".as-frame .skw-up");
    const before = await p.evaluate(() => window.skills.read());
    assert.equal(before.plan.volley, 2);
    const career = p.locator('.as-frame [aria-haspopup="dialog"]:not(.skr-btn)');
    const modal = p.locator(".wc-dialog[open]");
    const show = id => click('.ac-card[data-career="'+id+'"] button');
    const follow = id => click('.ac-links [data-career="'+id+'"]');
    const checkArt = async () => {
      const covers = modal.locator(".ac-fit");
      assert.ok(await covers.count() > 0);
      assert.ok(await covers.evaluateAll(async nodes => {
        await Promise.all(nodes.map(node => node.querySelector("img").decode()));
        return nodes.every(node => {
          const img = node.querySelector("img"), box = node.getBoundingClientRect();
          const art = img.getBoundingClientRect(), lock = node.querySelector(".wc-lock")?.getBoundingClientRect();
          return getComputedStyle(img).objectFit === "contain" && art.width > 0 && art.height > 0 &&
            art.top >= Math.max(box.top, lock?.bottom ?? box.top) - 1 && art.bottom <= box.bottom + 1 &&
            art.left >= box.left - 1 && art.right <= box.right + 1;
        });
      }), "Archer weapons fit below the lock and within the frame");
    };
    // Measure the actual painted body, excluding the bow, crossbows and transparent margins.
    const bodyHeights = async selector => modal.locator(selector).evaluateAll(photos => {
      const pixels = {drake:441, dragonbane:405, nightstalker:478, eclipse:475};
      return photos.map(img => {
        const box = img.getBoundingClientRect();
        const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
        return scale * pixels[img.closest("[data-career]").dataset.career];
      });
    });
    const sameScale = heights => {
      assert.ok(Math.max(...heights) - Math.min(...heights) < 2, "Archer crown to sole: " + heights);
    };
    const view = async (id, adjacent) => {
      await checkArt();
      assert.equal(await modal.locator('.ac-page').getAttribute('data-career'), id);
      assert.deepEqual(await modal.locator(".ac-links button").evaluateAll(nodes=>nodes.map(n=>n.dataset.career)), adjacent);
      assert.equal(await modal.locator(".wc-ability,.wc-entries,.skw-up").count(), 0);
      assert.ok(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.querySelector(".wc-body").scrollWidth<=el.querySelector(".wc-body").clientWidth+1));
    };
    await career.click();
    assert.equal(await modal.locator(".ac-card").count(),5);
    assert.equal(await modal.getAttribute("aria-label"),"เส้นทางอาชีพนักธนู");
    await modal.evaluate(async d=>{
      await Promise.all([...d.querySelectorAll(".ac-cover")].flatMap(c=>{
        const bg=new Image();bg.src=getComputedStyle(c).backgroundImage.slice(5,-2);
        return [bg.decode(),c.querySelector("img").decode()];
      }));
    });
    await capture("archer-classes");
    // Exercise the card hit area outside the button (including the hover state).
    const art = await modal.locator('.ac-card[data-career="drake"] .ac-cover').boundingBox();
    await p.mouse.click(art.x + art.width / 2, art.y + art.height / 2);
    await view("drake",["archer","dragonbane"]);
    await p.keyboard.press("Escape");
    for(const [two,three] of [["drake","dragonbane"],["nightstalker","eclipse"]]){
      await show("archer");
      await view("archer",["drake","nightstalker"]);
      await follow(two);await view(two,["archer",three]);
      await follow(three);await view(three,[two]);
      await follow(two);
      await p.keyboard.press("Escape");
      assert.equal(await p.locator(".ac-card:focus-within").getAttribute("data-career"),two);
    }
    for(const [width,height] of [[1280,720],[2560,1080],[1024,768],[844,390],[390,844],[320,680]]){
      await p.setViewportSize({width,height});
      await p.waitForFunction(()=>document.querySelector("dialog[open] .wc-sheet").classList.contains("wc-compact")===(Math.min((innerWidth-32)/1500,(innerHeight-32)/876)<.67));
      await checkArt();
      const heights = await bodyHeights(".ac-card .ac-fit img");
      assert.equal(heights.length, 4);
      sameScale(heights);
      console.log("Archer body heights at", width, heights.map(v => v.toFixed(1)));
      await capture("archer-map-"+width);
      // The branching line extends beyond the starting card. Check the actual art, labels and scrollport.
      assert.ok(await modal.evaluate(fits), "Archer layout at " + width);
      await show("eclipse");await view("eclipse",["nightstalker"]);
      const [third] = await bodyHeights(".ac-page > .ac-fit img");
      await capture("archer-eclipse-"+width);
      await follow("nightstalker");await view("nightstalker",["archer","eclipse"]);
      const [second] = await bodyHeights(".ac-page > .ac-fit img");
      sameScale([second, third]);
      await modal.locator("footer button").click();
      await show("drake");await view("drake",["archer","dragonbane"]);
      const [ranger] = await bodyHeights(".ac-page > .ac-fit img");
      await follow("dragonbane");await view("dragonbane",["drake"]);
      const [bane] = await bodyHeights(".ac-page > .ac-fit img");
      sameScale([ranger, bane]);
      await modal.locator("footer button").click();
    }
    await p.keyboard.press("Escape");
    assert.equal(await modal.count(),0);
    assert.ok(await career.evaluate(btn=>btn===document.activeElement));
    await p.setViewportSize({width:1366,height:820});
    await career.click();
    sameScale(await bodyHeights(".ac-card .ac-fit img"));
    await capture("archer-map-1366");
    await show("dragonbane");
    await modal.locator("header button").click();
    const after = await p.evaluate(()=>window.skills.read());
    assert.equal(after.open,true);
    assert.deepEqual(after.plan,before.plan);
    assert.equal(after.selected,before.selected);
    assert.equal(after.points,before.points);
    await p.locator(".as-frame button.skw-line").nth(1).click();
    assert.equal(await p.evaluate(()=>window.skills.read().selected),"brand");
    await p.evaluate(()=>{window.skills.close();window.skills.open(false)});
    await p.locator(".skw-frame:visible .skw-nav").filter({hasText:"เส้นทางอาชีพ"}).click();
    assert.equal(await modal.locator(".wc-card").count(),5);
    await p.keyboard.press("Escape");
    assert.deepEqual(errors, []);
    console.log("Archer career, both paths, 5 covers, plan, keyboard focus and 6 screen sizes passed");
    // Use the actual Novice path picker. Do not send a class change.
    await p.evaluate(async () => {
      window.skills.close();
      const { ClassPathPage } = await import("/src/ui/class-path-page.ts");
      const { classPaths } = await import("/src/logic/class-path.ts");
      const { WARRIOR_PATH } = await import("/src/ui/warrior-career.ts");
      window.picker = new ClassPathPage(document.body, {
        player: () => ({name:"Aster",level:10}),
        growth: () => ({jobId:"novice",jobLevel:10,skillRanks:{}}),
        paths: () => classPaths({warrior:WARRIOR_PATH}),
        state: () => "ready",
        choose: () => { throw Error("Class change requested while previewing"); },
      });
      window.picker.show();
    });
    await modal.locator('.cp-class[data-career="warrior"] button').click();
    assert.match(await modal.locator('[data-career="warrior"] small').innerText(), /เปลี่ยนได้ที่ Lv/);
    await modal.locator('[data-career="berserker"] button').click();
    assert.equal(await modal.locator(".wc-icon").count(), 8);
    await p.keyboard.press("Escape");
    for (const width of [1366, 390, 320]) {
      await p.setViewportSize({width,height:820});
      await modal.getByRole("button", {name:"เลือกอาชีพนี้"}).click();
      const note = modal.locator("footer [role=status]");
      assert.match(await note.innerText(), /ยืนยันเลือก นักรบ/);
      assert.ok(await note.isVisible());
      if (width < 700) {
        const message = await note.boundingBox();
        const action = await modal.locator(".wc-choose").boundingBox();
        assert.ok(message.width > width * .8 && message.y + message.height <= action.y);
        assert.ok(await modal.evaluate(d => d.scrollWidth <= d.clientWidth + 1));
      }
      await capture("choose-"+width);
      await modal.getByRole("button", {name:"ยกเลิก"}).click();
    }
    await modal.getByRole("button", {name:"กลับไปเลือกอาชีพ"}).click();
    const order = await p.evaluate(async () => (await import("/src/logic/class-path.ts")).PATH_ORDER);
    const shown = () => modal.locator(".cp-class").evaluateAll(cards => cards.map(card => card.dataset.career));
    assert.deepEqual(await shown(), order);
    await modal.locator('.cp-class[data-career="archer"] button').click();
    await checkArt();
    await show("nightstalker");
    await view("nightstalker", ["archer","eclipse"]);
    await follow("eclipse");
    await view("eclipse", ["nightstalker"]);
    await p.keyboard.press("Escape");
    await modal.getByRole("button", {name:"กลับไปเลือกอาชีพ"}).click();
    assert.deepEqual(await shown(), order);
    await p.keyboard.press("Escape");
    assert.equal(await modal.count(), 0);
    assert.deepEqual(errors, []);
    console.log("Novice path, Warrior book, confirmation, cancel and return passed");
  } finally {
    await browser.close();
    await vite.close();
  }
}
check().catch(err => { console.error(err); process.exitCode=1; });
