// (G14.17 G11.128 G4.62 แชมป์ 2 ม.ค. 2027) ในเบราว์เซอร์จริง: เลือกจำนวนในตลาด คนดูเห็นเลือดคู่ประลอง พักฟื้นในเมือง ออกทุ่งเลือดเท่าเดิม
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5290 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/town-rest.mts [--client http://127.0.0.1:5290] [--out <โฟลเดอร์>] [--size 393] [--lang en]
// เงียบเสมอ · เซฟชั่วคราวในเครื่อง · ถือล็อกเบราว์เซอร์กลาง
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Client } from "@colyseus/sdk";
import { matchMaker } from "colyseus";
import { FIRST_MAP } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { WORLD_MARKET_COUNTER } from "@upclass/shared/data/world-market-site.ts";
import { MARKET_DEFAULT_FILTER } from "@upclass/shared/market.ts";
import { INTERACT, INTERACTION_STATE, type InteractionEvent } from "@upclass/shared/player-interaction.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5290"), ONLY = opt("size", ""), LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-town-rest-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };
const SIZES = ([[1366, 768, false], [393, 676, true], [844, 390, true]] as const).filter((s) => !ONLY || String(s[0]) === ONLY);

setNoviceMode(true);
const services = createDurableServices(file), server = createServer(services), port = await freePort();
await server.listen(port);
const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout=5000");
const AT = { x: WORLD_MARKET_COUNTER.x, y: WORLD_MARKET_COUNTER.y + 70 };
async function person(name: string, map = TOWN_MAP_ID, spot: Record<string, number> = { ...AT, hp: 90, mp: 12 }) {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=35, coins=90000 WHERE player_id=?").run(playerId);
  db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
  await services.save.setLastMap(playerId, map, spot as never);
  return { key, name, playerId };
}
let made = 0;
const give = (id: string, type: string, qty: number) => { const s = `amount-${++made}`; db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?,?,?,?,?)").run(s, id, type, qty, made); return s; };
const shop = await person("AmountShop");
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `lead town-rest ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });

async function play([width, height, touch]: (typeof SIZES)[number]) {
  const tag = `${width}x${height}`, me = await person(`Amount${width}`);
  give(me.playerId, ITEM.slimeJelly, 40);
  const listed = services.market!.act(shop.playerId, { action: "sell", requestId: `s${width}`, stackId: give(shop.playerId, ITEM.slimeJelly, 9), qty: 9, unitPrice: 19, filter: MARKET_DEFAULT_FILTER }).own[0]!.id;
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  await ctx.addInitScript({ content: `globalThis.__name=(f)=>f;if(location.origin!=="null"){localStorage.setItem(${JSON.stringify("upclass.playerKey." + me.name)},${JSON.stringify(me.key)});setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},180)}` });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  const js = (code: string) => page.evaluate(code) as Promise<any>;
  const shot = async (name: string) => { await page.waitForTimeout(500); await page.screenshot({ path: join(out, `${tag}-${name}.png`) }); };
  const enter = async () => {
    await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: me.name, name: me.name, port: String(port), ...(touch ? { touch: "1" } : {}) })}`, { timeout: 120_000 });
    await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.naming?.()?.open&&!__upclass.scene.arrival", undefined, { timeout: 150_000 });
  };
  const closeNews = async () => { for (let i = 0; i < 5; i++) { const b = page.locator(".un-window .un-go").first(); if (!(await b.isVisible().catch(() => false))) break; await b.click(); await page.waitForTimeout(400); } };
  const serverMe = (id: string) => [...(matchMaker.getLocalRoomById(id) as any).runtimes.values()].find((r: any) => r.playerId === me.playerId) as any;
  const roomId = () => js("__upclass.scene.link.room?.roomId ?? __upclass.scene.link.roomId") as Promise<string>;

  // 1) พักในเมือง
  await enter();
  const room = await roomId(), rt = serverMe(room);
  check(`${tag} เข้าเมืองไม่เต็มทันที`, rt.state.hp < rt.state.maxHp, rt.state.hp);
  const icon = page.locator('.boost-strip [data-boost="rest"]');
  check(`${tag} มีไอคอนพักในเมือง`, await icon.isVisible(), await js("document.querySelector('.boost-strip')?.outerHTML.slice(0,300)"));
  await page.waitForTimeout(1200); await closeNews();
  rt.state.hp = Math.round(rt.state.maxHp * 0.3); rt.growth.mp = 1;
  if (touch) await icon.tap(); else await icon.hover();
  await shot("rest"); console.log("     ", JSON.stringify(await icon.getAttribute("aria-label")));
  const before = rt.state.hp; await page.waitForTimeout(2100);
  const gained = (rt.state.hp - before) / rt.state.maxHp;
  check(`${tag} ฟื้นราว 5% ต่อวินาที`, gained > 0.07 && gained < 0.16, gained);
  await page.mouse.click(5, height - 5).catch(() => {}); await js("document.activeElement?.blur()");

  // 2) ตลาด: ลงขาย
  await js("__upclass.scene.hud.market.open()");
  await page.locator("dialog.world-market[open] .wm-list article").first().waitFor();
  const tab = async (i: number) => { await js(`document.querySelectorAll('.wm-tabs button')[${i}].click()`); await page.waitForTimeout(500); };
  await tab(1); await js(`document.querySelector('.wm-bag-slot[data-item-id="${ITEM.slimeJelly}"]').click()`); await page.waitForTimeout(300);
  const qty = page.locator('.world-market input[aria-label="จำนวนขาย"],.world-market input[aria-label="Sell quantity"]').first(), price = page.locator(".wm-sell-form input").nth(1);
  const press = async (name: string) => { const b = page.locator(".wm-sell-form .wm-amount button", { hasText: name }).first(); if (touch) await b.tap(); else await b.click(); return qty.inputValue(); };
  const submit = page.locator(".wm-submit");
  await qty.scrollIntoViewIfNeeded(); if (touch) await qty.tap(); else await qty.click();
  await page.keyboard.press("Backspace");
  check(`${tag} ลบเลขจนว่างได้`, (await qty.inputValue()) === "" && await submit.isDisabled(), await qty.inputValue());
  await page.keyboard.type("25");
  check(`${tag} พิมพ์ 25 ได้ 25`, (await qty.inputValue()) === "25", await qty.inputValue());
  // ข้อมูลใหม่จากเซิร์ฟเวอร์ระหว่างพิมพ์
  await js("(() => { const m = __upclass.scene.hud.market; m.render(); })()");
  await page.keyboard.type("9");
  check(`${tag} หน้าวาดใหม่แล้วพิมพ์ต่อได้ และไม่เกินที่มี`, (await qty.inputValue()) === "40", await qty.inputValue());
  check(`${tag} ปุ่มลบ บวก ครึ่ง ทั้งหมด`, [await press("−"), await press("+"), await press("ครึ่ง"), await press("ทั้งหมด")].join() === "39,40,20,40");
  await price.scrollIntoViewIfNeeded(); if (touch) await price.tap(); else await price.click(); await page.keyboard.type("19");
  await qty.fill("25"); await shot("sell");
  const sums = await js("[...document.querySelectorAll('.wm-sell-form .wm-summary > div')].map((e) => e.textContent).join(' | ')"); console.log("     ", sums);
  check(`${tag} ยอดตรง 475 หัก 23 ได้ 452`, /475/.test(sums) && /\b23\b/.test(sums) && /452/.test(sums), sums);
  const wide = await js("(() => { const f = document.querySelector('.wm-sell-form'), d = document.querySelector('dialog.world-market'); return [f.scrollWidth - f.clientWidth, d.scrollWidth - d.clientWidth]; })()");
  check(`${tag} ช่องไม่ล้นหน้าต่าง`, Math.max(...wide) <= 1, wide);
  await submit.scrollIntoViewIfNeeded(); if (touch) await submit.tap(); else await submit.click(); await page.waitForTimeout(900);
  const mine = db.prepare("SELECT unit_price p, remaining q FROM market_listings WHERE seller_id=? AND status='active'").get(me.playerId) as any;
  check(`${tag} ลงขาย 25 ชิ้น ชิ้นละ 19 จริง`, mine?.p === 19 && mine?.q === 25, mine);
  await tab(2); await shot("own");

  // 3) ตลาด: ซื้อ 4 จาก 9
  await tab(0); await page.locator(".wm-list article").first().waitFor();
  await js(`[...document.querySelectorAll('.wm-list article')].find((a) => a.textContent.includes('AmountShop') && a.textContent.replaceAll('19', '').includes('9'))?.querySelector('.wm-gold').click()`); await page.waitForTimeout(300);
  const buy = page.locator(".wm-purchase input").first(); await buy.scrollIntoViewIfNeeded(); if (touch) await buy.tap(); else await buy.click(); await page.keyboard.type("4"); await shot("buy");
  check(`${tag} ช่องซื้อพิมพ์ทับได้ 4`, (await buy.inputValue()) === "4", await buy.inputValue());
  await page.locator(".wm-purchase .wm-gold").click(); await page.waitForTimeout(900);
  const left = (db.prepare("SELECT remaining q FROM market_listings WHERE id=?").get(listed) as any)?.q;
  check(`${tag} ซื้อได้ 4 เหลือ 5`, left === 5, left);
  await js("document.querySelector('dialog.world-market').close()");

  // 4) ดูคนอื่นประลอง
  const url = `ws://127.0.0.1:${port}`, fighters = [] as { sdk: any; id: string; last?: InteractionEvent }[];
  for (const [i, n] of ["DuelRed", "DuelBlue"].entries()) {
    const p = await person(`${n}${width}`, TOWN_MAP_ID, { x: AT.x - 110 + i * 190, y: AT.y + 40 });
    const sdk: any = await new Client(url).joinById(room, { playerKey: p.key, name: p.name }), f = { sdk, id: p.playerId } as (typeof fighters)[number];
    sdk.onMessage("*", () => {}); sdk.onMessage(INTERACTION_STATE, (m: InteractionEvent) => (f.last = m)); fighters.push(f);
  }
  await page.waitForTimeout(5500);
  const [a, b] = fighters as [(typeof fighters)[0], (typeof fighters)[0]];
  a.sdk.send(INTERACT, { action: "invite", targetId: b.id, kind: "duel" });
  for (let i = 0; i < 40 && b.last?.phase !== "invite"; i++) await page.waitForTimeout(100);
  if (b.last && "id" in b.last) b.sdk.send(INTERACT, { action: "accept", id: b.last.id });
  await page.waitForTimeout(5600);
  const host = matchMaker.getLocalRoomById(room) as any, seat = (f: { sdk: any }) => host.party.duelOf(f.sdk.sessionId);
  check(`${tag} เริ่มประลองแล้ว`, !!seat(a) && !!seat(b), [a.last, b.last]);
  if (seat(a) && seat(b)) {
    seat(a).self.hp = Math.round(seat(a).self.maxHp * 0.62); seat(b).self.hp = Math.round(seat(b).self.maxHp * 0.21);
    await page.waitForTimeout(700);
    const seen = await js(`[...__upclass.scene.world.players.values()].filter((v) => v.duel).map((v) => [Math.round(v.hp), Math.round(v.maxHp)])`);
    const want = [seat(a), seat(b)].map((s) => [Math.round(s.self.hp), Math.round(s.self.maxHp)]);
    check(`${tag} คนดูเห็นเลือดทั้งสองคนตรงกับเซิร์ฟเวอร์`, JSON.stringify([...seen].sort()) === JSON.stringify([...want].sort()), { seen, want });
    await shot("duel");
  }
  for (const f of fighters) await f.sdk.leave(true);
  await page.waitForTimeout(800);
  check(`${tag} จบประลองแล้วหลอดกลับเป็นปกติ`, (await js(`[...__upclass.scene.world.players.values()].filter((v) => v.duel).length`)) === 0);

  // 5) ออกทุ่ง: เลือดเท่าเดิม ไม่มีไอคอนพัก
  await page.goto("about:blank"); await page.waitForTimeout(1500);
  for (let i = 0; i < 400 && serverMe(room); i++) await page.waitForTimeout(100);
  await services.save.setLastMap(me.playerId, FIRST_MAP.id, { ...MEADOW_01.spawn, hp: 77, mp: 5 } as never);
  await enter(); await page.waitForTimeout(500);
  const field = serverMe(await roomId());
  check(`${tag} ในทุ่งเลือดเท่าที่ออกมา`, field.state.hp >= 77 && field.state.hp < 100 && field.state.maxHp > 200, [field.state.hp, field.state.maxHp]);
  check(`${tag} ในทุ่งไม่มีไอคอนพัก`, !(await icon.isVisible().catch(() => false)));
  await closeNews(); await shot("field");
  await ctx.close();
}
try {
  for (const size of SIZES) try { await play(size); } catch (err) { failed++; console.log("FAIL", size[0], (err as Error).message.split("\n").slice(0, 4).join(" | ")); }
} finally { await browser.close(); rmSync(LOCK, { recursive: true, force: true }); }
console.log(failed ? `ไม่ผ่าน ${failed} ข้อ` : "ผ่านทุกข้อ", out);
process.exit(failed ? 1 : 0);
