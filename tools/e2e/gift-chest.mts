// (G4.60 G7.204 แชมป์ 2 ม.ค. 2027) เข้าเกมครั้งแรกหลังอัปเดต: ข้อความคืนแต้มสกิล จดหมายขอบคุณ รับของแนบ เปิดหีบ ได้การ์ดติดตัว 4 ใบ
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5290 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/gift-chest.mts [--client http://127.0.0.1:5290] [--out <โฟลเดอร์>] [--size 393]
// เงียบเสมอ · ถือล็อก D:/upclass-tmp/browser.lock · เซฟชั่วคราวในเครื่องเท่านั้น
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { GIFT_CHEST_ITEMS } from "@upclass/shared/data/gift-chest.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { Accounts } from "../../packages/server/src/auth/accounts.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { deliverThanksGift } from "../../packages/server/src/mail/thanks-gift.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5290"), ONLY = opt("size", ""), LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-gift-chest-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };
const SIZES = ([[1366, 768, false], [393, 676, true]] as const).filter((s) => !ONLY || String(s[0]) === ONLY);

setNoviceMode(true);
const services = createDurableServices(file), server = createServer(services), port = await freePort();
await server.listen(port);
new Accounts(file); // ตารางบัญชี (เหมือนเซิร์ฟเวอร์จริง)
const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout=5000");
const smith = NPC_BY_ID.get("smith")!;
/** ตัวละครก่อนอัปเดต: Mage Job 20 ลงสกิลไว้ 29 แต้ม */
async function person(name: string) {
  const id = randomUUID(), key = `account.${id}.1`, { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=25, job_id='mage', job_level=20, name_chosen=1 WHERE player_id=?").run(playerId);
  for (const [skill, n] of [["mage541.fire.1", 10], ["mage541.fire.2", 10], ["mage541.mana", 9]] as const) db.prepare("INSERT INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES (?,?,?,0)").run(playerId, skill, n);
  await services.save.setLastMap(playerId, TOWN_MAP_ID, { x: smith.x, y: smith.y + 66 });
  return { key, name, playerId };
}
const people = new Map<number, Awaited<ReturnType<typeof person>>>();
for (const [width] of SIZES) people.set(width, await person(`Gift${width}`));
check("ส่งจดหมายครบทุกตัวละคร", deliverThanksGift(db) === people.size);
check("เปิดเซิร์ฟเวอร์อีกครั้งไม่ส่งซ้ำ", deliverThanksGift(db) === 0);

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `gift-chest ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });

async function play([width, height, touch]: (typeof SIZES)[number]) {
  const tag = `${width}x${height}`, me = people.get(width)!;
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  await ctx.addInitScript({ content: `globalThis.__name=(f)=>f;if(location.origin!=="null")localStorage.setItem(${JSON.stringify("upclass.playerKey." + me.name)},${JSON.stringify(me.key)})` });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  const js = (code: string) => page.evaluate(code);
  const shot = async (name: string) => { await page.waitForTimeout(600); await page.screenshot({ path: join(out, `${tag}-${name}.png`) }); };
  const qty = async (type: string) => (await services.save.getInventory(me.playerId)).filter((i) => i.itemTypeId === type).reduce((n, i) => n + i.qty, 0);
  const enter = async () => {
    await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: me.name, name: me.name, port: String(port), ...(touch ? { touch: "1" } : {}) })}`, { timeout: 120_000 });
    await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.scene.arrival", undefined, { timeout: 150_000 });
  };
  await enter();
  const told = await page.waitForFunction("/1 แต้มต่อ 1 Job|แต้มสกิล/.test(document.body.innerText)&&/คืน/.test(document.body.innerText)", undefined, { timeout: 15_000 }).then(() => true, () => false);
  check(`${tag} บอกว่าคืนแต้มสกิลแล้ว`, told);
  await shot("1-notice");
  const growth = await services.growth.loadGrowth(me.playerId);
  check(`${tag} แต้มคืนครบ`, Object.values(growth.record.skillsLearned).every((n) => !n), growth.record.skillsLearned);
  for (let i = 0; i < 5; i++) { const b = page.locator(".un-window .un-go").first(); if (!(await b.isVisible().catch(() => false))) break; await b.click(); await page.waitForTimeout(400); }
  await js("__upclass.scene.hud.mailbox.open()"); await page.waitForTimeout(900);
  await js("[...document.querySelectorAll('dialog[open] button')].find((b) => /ขอบคุณที่ช่วยกันพัฒนา/.test(b.textContent))?.click()"); await page.waitForTimeout(900);
  await shot("2-letter");
  await page.locator(".mb-claim").first().click(); await page.waitForTimeout(900); await shot("3-claimed");
  check(`${tag} ได้หีบ การ์ดรีสเตตัส การ์ดรีแต้มสกิล`, await qty(ITEM.giftChest) === 1 && await qty(ITEM.statResetCardBound) === 1 && await qty(ITEM.skillResetTicketBound) === 1);
  await js("document.querySelector('dialog[open]')?.close()"); await page.waitForTimeout(300);
  await js("__upclass.scene.hud.v88.open('bag')"); await page.waitForTimeout(600);
  await js(`document.querySelector('.v88-slot[data-item="${ITEM.giftChest}"]').click()`); await shot("4-chest");
  const press = page.locator(".v88-pop-equip");
  check(`${tag} ปุ่มเปิดหีบ`, (await press.textContent()) === "เปิดหีบ" && await press.isEnabled());
  await press.click(); await page.waitForTimeout(1200); await shot("5-opened");
  check(`${tag} ได้การ์ดติดตัว 4 ใบ หีบหมดไป`, (await Promise.all(GIFT_CHEST_ITEMS.map((i) => qty(i.itemTypeId)))).every((n) => n === 1) && await qty(ITEM.giftChest) === 0);
  await js("__upclass.scene.hud.v88.close()"); await page.waitForTimeout(300);
  await js("__upclass.scene.hud.v88.open('character')"); await shot("6-character");
  await ctx.close();
}
try {
  for (const size of SIZES) try { await play(size); } catch (err) { failed++; console.log("FAIL", size[0], (err as Error).message.split("\n").slice(0, 4).join(" | ")); }
} finally { await browser.close(); rmSync(LOCK, { recursive: true, force: true }); }
console.log(failed ? `ไม่ผ่าน ${failed} ข้อ` : "ผ่านทุกข้อ", out);
process.exit(failed ? 1 : 0);
