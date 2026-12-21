// Exercise real clicks and key presses on an isolated local test-server. Never use a beta account.
// node --import tsx tools/e2e/quest-trip.mjs --client 5282 --port 2785
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TUTORIAL_COMPLETION_REWARD as reward } from "@upclass/shared/data/tutorial.ts";

const { chromium } = createRequire("D:/CodexData/.codex/worktrees/visual-team-v71/MMORPG/previews/npc-motion-v71/package.json")("playwright");
const { values } = parseArgs({options: {client: {type:"string"}, port: {type:"string"}}});
for (const port of [values.client, values.port]) {
  assert.ok(/^\d{1,5}$/.test(port) && +port > 0 && +port <= 65535 && +port !== 2567, "Specify isolated test ports");
}
const out = new URL("./actual/",import.meta.url).pathname.replace(/^\/([A-Z]:)/,"$1");
mkdirSync(out,{recursive:true});
const hunt=[];
console.log("Evidence", out);
const browser = await chromium.launch({channel:"chrome", args:["--enable-unsafe-swiftshader","--mute-audio"]});
const page = await browser.newPage({ viewport: {width:1366,height:768} });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.setDefaultTimeout(12000);
const photo = name => page.screenshot({path:join(out, name + ".jpg"),quality:90});
const step = () => page.evaluate(() => __upclass.tutorial()?.flow.event?.step);
const expectStep = expected => page.waitForFunction(s => window.__upclass?.tutorial()?.flow.event?.step === s, expected);
const guide = async () => {
  const target = await step();
  if(await page.getByRole("button",{name:"คุยกับมีนา",exact:true}).isVisible()){await page.getByRole("button",{name:"คุยกับมีนา",exact:true}).click();return;}
  await page.getByText("นำทาง", {exact:true}).first().click();
  await page.waitForFunction(() => !__upclass.autoWalk.autoWalking, null, {timeout:45000});
  const result = await page.evaluate(() => __upclass.autoWalk.log.at(-1)?.end);
  console.log(target, result);
  assert.equal(result, "arrived", target);
};
const key = async k => {
  await page.keyboard.press(k);
  await page.waitForTimeout(250);
};
const wallet = () => page.evaluate(() => {
  const v = __upclass.view();
  const count = {};
  for (const item of v.bag) count[item.itemTypeId] = (count[item.itemTypeId] ?? 0) + item.qty;
  return count;
});

try {
  await page.goto("http://127.0.0.1:" + values.client + "/?port=" + values.port + "&mute=1&slot=qt" + Date.now(), {timeout:35000});
  await page.waitForFunction(() => window.__upclass?.naming?.()?.flow.phase === "editing", null, {timeout:30000});
  await page.waitForTimeout(400);
  await page.keyboard.type("Trip" + String(Date.now()).slice(-6));
  await key("Enter");
  await expectStep("join-guild");
  await guide();
  await page.locator(".tdlg-act").waitFor();
  await key("e");
  await page.locator(".quest-offer[open]").waitFor();
  await key("e");
  await expectStep("go-field");
  await guide();
  await expectStep("hunt-slime");

  for (let i = 0; i < 6 && await step() === "hunt-slime"; i++) {
    await guide();
    const mob = await page.evaluate(() => {
      const v = __upclass.view();
      const me = v.players.find(p => p.self);
      const distance = m => Math.hypot(me.x - m.x, me.y - m.y);
      return v.monsters.filter(m => m.typeId === "slime.leaf" && m.hp > 0)
        .sort((a,b) => distance(a) - distance(b))[0];
    });
    assert.ok(mob?.screen, "Expected visible leaf slime");
    await page.mouse.move(mob.screen.x, mob.screen.y - 18);
    await page.mouse.down();
    try {
      await page.waitForFunction(id => !__upclass.view().monsters.some(m => m.key === id && m.hp > 0), mob.key);
    } finally {
      await page.mouse.up();
    }
    await page.waitForTimeout(700);
    hunt.push(await page.evaluate(()=>({tutorial:__upclass.tutorial().flow.event,bag:__upclass.view().bag,drops:__upclass.view().drops})));
    writeFileSync(join(out,"hunt.json"),JSON.stringify(hunt,null,2));
  }
  if (await step() === "collect-loot") await guide();
  await expectStep("return-town");
  assert.ok((await wallet())[ITEM.slimeJelly] >= 1);
  await photo("picked");
  await guide();
  await expectStep("sell-loot");
  await guide();
  await page.waitForFunction(() => __upclass.town.shopOpen() === "town-buyer");
  await page.locator('.d2-card[data-item="' + ITEM.slimeJelly + '"]').click();
  await photo("sell");
  await page.getByRole("button",{name:/ยืนยันขาย/}).click();
  await expectStep("report-guild");
  await key("Escape");
  await guide();
  const before = await wallet();
  await page.locator(".tdlg").waitFor();
  await key("e");
  await page.locator(".tdlg-act").waitFor();
  await photo("turn-in");
  await key("e");
  await page.locator(".quest-offer[open]").waitFor();
  await key("e");
  await expectStep("done");
  await page.waitForTimeout(650);
  await photo("reward");
  const after = await wallet();
  for (const {itemTypeId,qty} of [...reward.items, {itemTypeId:ITEM.coin,qty:reward.coins}]) {
    assert.equal((after[itemTypeId] ?? 0) - (before[itemTypeId] ?? 0),qty,itemTypeId);
  }
  await page.reload();
  await page.waitForFunction(() => window.__upclass?.mainQuest?.()?.view?.episode === 2 && __upclass.mainQuest().view.canAccept, null, {timeout:25000});
  await expectStep("done");
  assert.deepEqual(await wallet(),after);
  await page.evaluate(()=>__upclass.scene.openQuestList());
  const rows = page.locator(".journal-row");
  await rows.nth(1).waitFor();
  assert.match(await rows.nth(1).innerText(),/สำเร็จแล้ว/);
  await rows.first().click();
  await page.locator(".qo-back").waitFor();
  assert.match(await page.locator(".qo-current").innerText(),/รับได้/);
  await photo("next");
  assert.deepEqual(errors,[]);
  writeFileSync(join(out,"result.json"),JSON.stringify({kind:"normal-new-Novice-real-server-no-hp-or-xp-seed",hunt,after,errors},null,2));
  console.log("PASS", after);
} catch (error) {
  await photo("failure");
  console.error(await step(), errors);
  throw error;
} finally {
  await browser.close();
}
