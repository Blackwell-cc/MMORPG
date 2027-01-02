// (G14.14 G7.202 แชมป์ ทีม C 2 ม.ค. 2027) กรอบไอเทมแบบเดียวกันทุกที่: ตัวละคร กระเป๋า ตลาดโลก จดหมาย ร้าน ตีบวก คลัง แลกของ ใน Chrome จริงบนเซฟทิ้ง
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/item-frames.mts [--client http://127.0.0.1:5312] [--out <โฟลเดอร์>] [--size 393] [--label after] [--look]
// --look = ถ่ายภาพอย่างเดียว ไม่ตัดสิน (ใช้ถ่ายภาพก่อนแก้) · เงียบเสมอ · ถือล็อก D:/upclass-tmp/browser.lock เฉพาะตอนหน้าเกมรัน
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Client } from "@colyseus/sdk";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { MARKET_DEFAULT_FILTER } from "@upclass/shared/market.ts";
import { MEADOW_GRADES, type Grade } from "@upclass/shared/data/meadow-quality.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { STORAGE_NPC_ID } from "@upclass/shared/data/storage.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { INTERACT } from "@upclass/shared/player-interaction.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { insertMail } from "../../packages/server/src/persistence/mailbox-ledger.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5312"), ONLY = opt("size", ""), LABEL = opt("label", "after"), LOOK = process.argv.includes("--look");
const LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-item-frames-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (LOOK) return; if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };
const SIZES = ([[1366, 768, false], [393, 676, true], [844, 390, true]] as const).filter((s) => !ONLY || String(s[0]) === ONLY);

setNoviceMode(true);
const services = createDurableServices(file), server = createServer(services), port = await freePort();
await server.listen(port);
const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout=5000");
type Person = { key: string; name: string; playerId: string };
const near = (npc: string) => { const n = NPC_BY_ID.get(npc)!; return { x: n.x, y: n.y + 66 }; };
async function person(name: string, level: number, spot = near("smith")): Promise<Person> {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=?, coins=90000 WHERE player_id=?").run(level, playerId);
  db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
  db.prepare("DELETE FROM equipped_items WHERE player_id=?").run(playerId);
  await services.save.setLastMap(playerId, TOWN_MAP_ID, spot);
  return { key, name, playerId };
}
let made = 0;
const OPTIONS = [{ id: "crit", value: 38 }, { id: "damage", value: 53 }, { id: "hp", value: 9 }];
const quality = (grade?: Grade) => grade ? JSON.stringify({ version: 1, instanceId: `q${++made}`, grade, options: OPTIONS.slice(0, MEADOW_GRADES[grade].count) }) : null;
function give(who: Person, type: string, grade?: Grade, qty = 1): string {
  const id = `frame-${++made}`;
  db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, quality_json) VALUES (?,?,?,?,?,?)").run(id, who.playerId, type, qty, made, quality(grade));
  return id;
}
const wear = (who: Person, slot: string, type: string, grade?: Grade) => db.prepare("INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, created_at, equipped_at, quality_json) VALUES (?,?,?,?,1,1,?)").run(who.playerId, slot, `worn-${++made}`, type, quality(grade));
/** ของในกระเป๋าทดสอบ: ของเริ่มต้นไม่มีระดับ · ห้าระดับ · ของที่ไม่ใช่ของสวมใส่ */
const BAG: [string, Grade?, number?][] = [
  [ITEM.starterSword], [ITEM.starterShield], [ITEM.noviceShirt], [ITEM.amberRing], ["ag-saber", "common"], ["acc-amber-root", "uncommon"], ["ag-coat", "rare"], ["acc-pine-bell", "epic"], ["acc-frost-salt", "legendary"],
  [ITEM.travelerOutfit, "uncommon"], ["fashion.traveler-cap"], [ITEM.hpPotionM, undefined, 12], [ITEM.slimeJelly, undefined, 7],
];
const shop = await person("FrameShop", 45);
for (const [i, [type, grade, qty]] of ([["ag-bow", "common"], ["acc-amber-root", "uncommon"], ["ag-legs", "rare"]] as typeof BAG).entries()) {
  services.market!.act(shop.playerId, { action: "sell", requestId: `a${i}`, stackId: give(shop, type, grade, qty ?? 1), qty: 1, unitPrice: 1000 + i, filter: MARKET_DEFAULT_FILTER });
}
const shop2 = await person("FrameShop2", 45);
for (const [i, [type, grade, qty]] of ([["acc-pine-bell", "epic"], ["acc-frost-salt", "legendary"], [ITEM.amberRing], [ITEM.slimeJelly, undefined, 9], [ITEM.travelerOutfit, "uncommon"]] as typeof BAG).entries()) {
  services.market!.act(shop2.playerId, { action: "sell", requestId: `b${i}`, stackId: give(shop2, type, grade, qty ?? 1), qty: qty ?? 1, unitPrice: 2000 + i, filter: MARKET_DEFAULT_FILTER });
}

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team C item-frames ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });

async function play([width, height, touch]: (typeof SIZES)[number]) {
  const tag = `${width}x${height}`, me = await person(`Frame${width}`, 45);
  for (const [type, grade, qty] of BAG) give(me, type, grade, qty);
  // คลังใช้อีกตัว ยืนอยู่หน้าเจ้าหน้าที่ตั้งแต่เข้าเกม
  const keeper = await person(`Bank${width}`, 45, near(STORAGE_NPC_ID));
  for (const [type, grade, qty] of BAG) give(keeper, type, grade, qty);
  for (const p of [me, keeper]) db.prepare("INSERT INTO forge_levels (stack_id, level) SELECT stack_id, 3 FROM item_stacks WHERE player_id=? AND item_type_id IN ('ag-coat','ag-saber')").run(p.playerId);
  wear(me, "accessory-1", ITEM.amberRing); wear(me, "left-hand", ITEM.starterShield); wear(me, "head", ITEM.leatherCap); wear(me, "body", "ag-coat", "rare"); wear(me, "right-hand", ITEM.starterSword);
  db.exec("BEGIN");
  insertMail(db, { playerId: me.playerId, kind: "admin", deliveryId: `gift-${width}`, title: "ของทดสอบ", body: "ของแนบสำหรับทดสอบ", items: [{ itemTypeId: ITEM.travelerSword, qty: 1 }, { itemTypeId: ITEM.hpPotionM, qty: 5 }], coins: 0 } as any);
  db.exec("COMMIT");
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  await ctx.addInitScript({ content: `globalThis.__name=(f)=>f;if(location.origin!=="null")for(const [k,v] of ${JSON.stringify([me, keeper].map((p) => ["upclass.playerKey." + p.name, p.key]))})localStorage.setItem(k,v);setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},180)` });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  const js = (code: string) => page.evaluate(code);
  const shot = async (name: string) => { await page.waitForTimeout(700); await page.screenshot({ path: join(out, `${LABEL}-${tag}-${name}.png`) }); };
  const enter = async (who = me) => {
    await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: who.name, name: who.name, port: String(port), ...(touch ? { touch: "1" } : {}) })}`, { timeout: 120_000 });
    await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.naming?.()?.open&&!__upclass.scene.arrival", undefined, { timeout: 150_000 });
    await page.waitForTimeout(1200);
    for (let i = 0; i < 5; i++) { const b = page.locator(".un-window .un-go").first(); if (!(await b.isVisible().catch(() => false))) break; await b.click(); await page.waitForTimeout(400); }
  };
  /** ทุกช่องที่วาดของสวมใส่ในหน้าต่างนี้: มีกรอบ ขีด และเลเวลที่เป็นตัวเลข ป้ายไม่ล้นช่อง · ของอื่นไม่มีกรอบ */
  const frames = async (what: string, sel: string, want: number) => {
    const seen = (await page.evaluate(([sel]: string[]) => [...document.querySelectorAll<HTMLElement>(sel!)].filter((e) => e.getClientRects().length && e.querySelector(".ui-item")).map((e) => {
      const f = e.querySelector<HTMLElement>(":scope>.gear-frame"), px = (p: string) => parseFloat(getComputedStyle(f!, p).fontSize), w = (p: string) => parseFloat(getComputedStyle(f!, p).width);
      return { grade: e.dataset.grade, rank: f?.dataset.rank, level: f?.dataset.level, box: f ? Math.round(f.clientWidth) : 0, ...(f ? { font: px("::after"), tag: Math.round(w("::after")) } : {}) };
    }), [sel])) as { grade?: string; rank?: string; level?: string; box: number; font?: number; tag?: number }[];
    const framed = seen.filter((s) => s.grade), bad = framed.filter((s) => !/^I{1,3}$|^IV$|^V$/.test(s.rank ?? "") || !/^Lv\.[1-9]\d*$/.test(s.level ?? "") || s.tag! > s.box || s.font! < 9);
    check(`${tag} ${what}: ${framed.length} ชิ้นมีกรอบ`, framed.length === want && bad.length === 0, { want, got: framed.length, bad, seen });
  };
  const gear = (rows: readonly (readonly [string, ...unknown[]])[]) => rows.filter(([id]) => equipmentOf(id) && !id.startsWith("fashion.")).length;

  await enter();
  await js(`(() => { const f = __upclass.scene.hud.lootFeed, t = performance.now(); f.add({ itemTypeId: "ag-coat", name: "เสื้อ", qty: 1, grade: "rare" }, t); f.add({ itemTypeId: ${JSON.stringify(ITEM.amberRing)}, name: "แหวน", qty: 1 }, t); f.add({ itemTypeId: ${JSON.stringify(ITEM.slimeJelly)}, name: "เจลลี่", qty: 3 }, t); })()`);
  await shot("loot");
  if (!LOOK) check(`${tag} แถวเก็บของ: สีกรอบตามระดับ`, (await js("[...document.querySelectorAll('.loot-feed .loot-ico')].map((e) => e.dataset.grade ?? '-').join()")) === "rare,common,-");
  await js("__upclass.scene.hud.v88.open('bag')"); await shot("bag");
  await frames("กระเป๋า", ".v88-slot[data-item]", gear(BAG));
  await js("__upclass.scene.hud.v88.close()"); await page.waitForTimeout(300);
  await js("__upclass.scene.hud.v88.open('character')"); await shot("character");
  await frames("ช่องที่สวม", ".v88-equip,[data-slot][data-item]", 5);
  await js("__upclass.scene.hud.v88.close()"); await page.waitForTimeout(400);

  await js("__upclass.scene.hud.market.open()");
  await page.locator("dialog.world-market[open] .wm-list article").first().waitFor();
  await shot("market-buy");
  const all = await page.locator(".wm-list article").count(), loose = await page.locator(".wm-list article", { hasText: ITEM_TYPES[ITEM.slimeJelly]!.name }).count();
  await frames("ตลาด ซื้อ", ".wm-list .wm-slot", all - loose);
  if (!LOOK) {
    const listed = await page.evaluate(() => [...new Set([...document.querySelectorAll<HTMLElement>(".wm-list .wm-slot[data-grade]")].map((e) => e.dataset.grade))].sort());
    check(`${tag} ตลาดมีครบห้าระดับ`, listed.join() === "common,epic,legendary,rare,uncommon", listed);
  }
  const first = page.locator(".wm-list .wm-item").first();
  // จอสัมผัส: กดค้างเพื่อดูรายละเอียด
  if (touch) await first.evaluate((e: HTMLElement) => { const r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true, clientX: r.x + 9, clientY: r.y + 9 })); });
  else await first.hover();
  await shot("market-detail");
  if (!LOOK) check(`${tag} กล่องรายละเอียดขึ้น`, await page.locator(".itip:not([hidden])").isVisible());
  if (!LOOK) await frames("กล่องรายละเอียด", ".itip:not([hidden]) .itip-ico", await page.locator(".itip:not([hidden]) .itip-ico:visible").count());
  if (touch) await first.evaluate((e: HTMLElement) => e.dispatchEvent(new PointerEvent("pointerup", { pointerType: "touch", bubbles: true })));
  await page.mouse.move(2, 2); await page.waitForTimeout(200); await js("document.querySelector('.wm-list .wm-gold:not(:disabled)').click()"); await page.locator(".wm-purchase").scrollIntoViewIfNeeded(); await shot("market-confirm");
  await frames("ยืนยันการซื้อ", ".wm-purchase .wm-slot", 1);
  await js("document.querySelector('.wm-purchase .wm-gold').click()"); await page.waitForTimeout(900);
  const tab = async (i: number) => { await js(`document.querySelectorAll('.wm-tabs button')[${i}].click()`); await page.waitForTimeout(500); };
  await tab(1); await shot("market-sell");
  const sold = await page.locator(".wm-bag-grid .wm-bag-slot[data-item-id]").count();
  await frames("ตลาด กระเป๋า", ".wm-bag-grid .wm-bag-slot[data-item-id]", sold - 3);
  await js(`document.querySelector('.wm-bag-slot[data-item-id="${ITEM.starterSword}"]:not(.locked)')?.click() ?? document.querySelector('.wm-bag-slot[data-item-id="ag-saber"]').click()`);
  await page.locator(".wm-sell-form .wm-slot").scrollIntoViewIfNeeded(); await shot("market-sell-form");
  await frames("ตลาด ชิ้นที่จะขาย", ".wm-sell-form .wm-slot", 1);
  await page.locator('.world-market input[aria-label="ราคาต่อชิ้น"]').fill("500"); await js("document.querySelector('.wm-submit').click()"); await page.waitForTimeout(900);
  await tab(2); await shot("market-own"); await frames("รายการของฉัน", ".wm-own-row .wm-slot", 1);
  await tab(3); await shot("market-history"); await frames("ประวัติ", ".wm-history-row .wm-slot", 1);
  await js("document.querySelector('dialog.world-market').close()");

  await js("__upclass.scene.hud.mailbox.open()"); await page.waitForTimeout(900);
  await js("document.querySelector('.mb-message-row,.mb-row,.mb-list button')?.click()"); await shot("mail");
  await frames("จดหมาย", ".mb-item", 1);
  await js("document.querySelector('dialog[open]')?.close()");

  const talk = (npc: string) => js(`__upclass.scene.requestInteract(${JSON.stringify(npc)}, performance.now(), true)`);
  await talk("smith"); await page.locator(".d2-card").first().waitFor(); await shot("smith-buy");
  await frames("ร้านบรอน ซื้อ", ".d2-card", await page.locator(".d2-card:visible").count());
  const over = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".d2-card[data-grade]")].filter((e) => e.getClientRects().length && e.querySelector(".gear-frame")!.getBoundingClientRect().bottom > e.querySelector(".d2-card-name")!.getBoundingClientRect().top + 3).length);
  if (!LOOK) check(`${tag} กรอบในร้านไม่ทับชื่อของ (ซื้อ)`, (await over()) === 0);
  await js(`document.querySelector('.d2-tab[data-tab="sell"]')?.click()`); await shot("smith-sell");
  if (!LOOK) await frames("ร้านบรอน ขาย", ".d2-card", await page.locator(".d2-card:visible").evaluateAll((l: HTMLElement[]) => l.filter((e) => !/^(potion|mat|fashion)\./.test(e.dataset.item!)).length));
  if (!LOOK) check(`${tag} กรอบในร้านไม่ทับชื่อของ (ขาย)`, (await over()) === 0);
  if (!LOOK) { await js("document.querySelector('.d2-card[data-grade]').click()"); await shot("smith-pick"); }
  const forge = page.locator(".bron-nav [data-tab=upgrade]").first();
  if (await forge.count()) { await forge.evaluate((e: HTMLElement) => e.click()); await page.waitForTimeout(900); await shot("forge"); if (!LOOK) await frames("ตีบวก", ".bf-slot", await page.locator(".bf-slot:visible").count()); }
  await js("__upclass.scene.closeShop()"); await page.waitForTimeout(400);

  // แลกของกับอีกคนในห้องเดียวกัน
  const mate = await person(`Mate${width}`, 45, near("smith"));
  give(mate, "ag-legs", "rare"); give(mate, ITEM.starterSword);
  const room = (await js("__upclass.scene.link.room?.roomId ?? __upclass.scene.link.roomId")) as string;
  const other = await new Client(`ws://127.0.0.1:${port}`).joinById(room, { playerKey: mate.key, name: mate.name }).catch((e: Error) => { console.log("แลกของเข้าห้องไม่ได้", e.message); return undefined; });
  if (other) {
    other.onMessage("*", () => {});
    await page.waitForTimeout(6000);
    other.send(INTERACT, { action: "invite", targetId: me.playerId, kind: "trade" });
    await page.locator('[data-action="accept"]').first().click(); await page.locator(".tr-slot").first().waitFor(); await shot("trade");
    if (!LOOK) await frames("แลกของ", ".tr-slot[data-item]", await page.locator(".tr-slot[data-item]:visible").evaluateAll((l: HTMLElement[]) => l.filter((e) => !/^(potion|mat|fashion)\./.test(e.dataset.item!)).length));
    await other.leave(true); await page.waitForTimeout(600);
  }

  await page.goto("about:blank"); await page.waitForTimeout(3000);
  await enter(keeper); await js("__upclass.openStorage()"); await page.waitForFunction("document.querySelector('.sta-slot[data-stack]')").then(() => js("[...document.querySelectorAll('.sta-mobile-nav button')].find((b) => b.textContent === 'กระเป๋า' && b.getClientRects().length)?.click()")).catch(async (e: Error) => { await shot("x-storage"); throw e; }); await shot("storage");
  if (!LOOK) await frames("คลัง", ".sta-slot[data-stack]", await page.locator(".sta-slot[data-stack]:visible").evaluateAll((l: HTMLElement[]) => l.filter((e) => !/\|(potion|mat|fashion)\./.test(e.dataset.key!)).length));
  await ctx.close();
}
try {
  for (const size of SIZES) try { await play(size); } catch (err) { failed++; console.log("FAIL", size[0], (err as Error).message.split("\n").slice(0, 4).join(" | ")); }
} finally { await browser.close(); rmSync(LOCK, { recursive: true, force: true }); }
console.log(failed ? `ไม่ผ่าน ${failed} ข้อ` : LOOK ? "ถ่ายภาพครบ" : "ผ่านทุกข้อ", out);
process.exit(failed ? 1 : 0);
