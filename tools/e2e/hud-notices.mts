// (G15.73 G17.69 แชมป์ ทีม C 1 ม.ค. 2027) ตัวเลขแจ้งเตือนบนปุ่ม และแจ้งอัปเดตครั้งเดียวต่อรุ่น ใน Chrome จริง คอมและมือถือ
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/hud-notices.mts [--client http://127.0.0.1:5312] [--out <folder>]
// Throwaway save, one page at a time, always muted. Waits for D:/upclass-tmp/browser.lock and gives it back.
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { matchMaker } from "@colyseus/core";
import { S2C } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { EXP_TO_NEXT } from "@upclass/shared/data/progression.ts";
import { MARKET_DEFAULT_FILTER } from "@upclass/shared/market.ts";
import { UPDATE_NEWS } from "@upclass/shared/update-news.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5312"), LOCK = "D:/upclass-tmp/browser.lock", BUILD = "test-build";
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team C hud-notices ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const temp = mkdtempSync(join(tmpdir(), "upclass-notices-e2e-"));
const out = opt("out", join(temp, "shots"));
mkdirSync(out, { recursive: true });
const services = createDurableServices(join(temp, "save.sqlite"));
const port = await freePort(), server = createServer(services);
await server.listen(port);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
let failed = 0, mails = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : JSON.stringify(more)); };

interface Who { name: string; key: string; id: string }
const mail = (who: Who, items: { itemTypeId: string; qty: number }[], coins = 0) =>
  services.mailbox!.enqueue({ playerId: who.id, deliveryId: `t-${++mails}`, kind: "admin", title: "ของขวัญทดสอบ", body: "ขอบคุณที่มาร่วมทดสอบ", items, coins });
async function hero(name: string, level: number): Promise<Who> {
  const key = randomUUID(), id = (await services.save.loadOrCreatePlayer(key, name)).playerId;
  if (level > 1) await services.save.applyKillReward({ playerId: id, rewardId: `${key}-level`, expGained: EXP_TO_NEXT.slice(0, level - 1).reduce((a, b) => a + b, 0), newLevel: level, newExp: 0 } as never);
  return { name, key, id };
}
/** รับของจากจดหมายแล้ว (ให้มีของขายและเงินซื้อ) */
function give(who: Who, items: { itemTypeId: string; qty: number }[], coins = 0) {
  mail(who, items, coins);
  const page = services.mailbox!.act(who.id, { action: "list" })!.page!.messages;
  services.mailbox!.act(who.id, { action: "claim", id: page[0]!.id });
}
const buyer = await hero("Buyer", 30);
give(buyer, [], 100_000);
/** ผู้ขายลงขายสำเร็จ แล้วอีกคนซื้อ ผ่านบัญชีตลาดจริง */
function sell(seller: Who, qty: number) {
  const ask = { filter: MARKET_DEFAULT_FILTER, requestId: randomUUID() };
  const bag = services.market!.act(seller.id, { action: "list" })!.bag.find((s) => s.itemTypeId === ITEM.hpPotionM && s.sellable)!;
  const listed = services.market!.act(seller.id, { ...ask, action: "sell", stackId: bag.stackId, qty, unitPrice: 40 })!;
  const bought = services.market!.act(buyer.id, { ...ask, requestId: randomUUID(), action: "buy", id: listed.own[0]!.id, qty, unitPrice: 40 })!;
  if (bought.result?.status !== "bought") throw new Error(`sale: ${listed.result?.status} ${bought.result?.status}`);
}

/** ประกาศรุ่นแบบเดียวกับเซิร์ฟเวอร์จริง (beta/update-notice.ts) ส่งผ่านห้องจริง */
async function announce(times = 1) {
  for (const { roomId } of await matchMaker.query({})) for (const c of matchMaker.getLocalRoomById(roomId)?.clients ?? [])
    for (let i = 0; i < times; i++) c.send(S2C.updateNotice, { version: "test", build: BUILD, news: UPDATE_NEWS[0] });
}
async function enter(page: any, who: Who, touch: boolean) {
  await page.goto(`${CLIENT}/?port=${port}&slot=${who.name}&name=${who.name}&mute=1${touch ? "&touch=1" : ""}`, { timeout: 120_000 });
  await page.waitForFunction(() => { const u = (window as any).__upclass; return u?.view?.().status === "connected" && u.view().players.some((x: any) => x.self) && !u.naming?.()?.open; }, null, { timeout: 120_000 });
  await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60_000 });
  await page.waitForTimeout(1500);
}
async function open(who: Who, width: number, height: number, touch: boolean) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  page.setDefaultTimeout(35_000);
  page.on("pageerror", (e: Error) => check(`${who.name} no page error`, false, e.message));
  await page.addInitScript("globalThis.__name = (f) => f");
  await page.addInitScript(({ slot, key, build }: any) => {
    localStorage.setItem("upclass.playerKey." + slot, key);
    document.addEventListener("DOMContentLoaded", () => { const m = document.createElement("meta"); m.name = "upclass-build"; m.content = build; document.head.append(m); });
    setInterval(() => { const n = (window as any).__upclass?.naming?.(); if (n?.flow.phase === "editing") n.submit(); }, 180);
  }, { slot: who.name, key: who.key, build: BUILD });
  await enter(page, who, touch);
  return page;
}
const row = (page: any): Promise<Record<string, string>> => page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>(".ahud-shortcuts .ahud-on-button")].map((b) => [b.dataset.badge, b.hidden ? "" : b.textContent])));
const lines = async (page: any): Promise<number> => {
  await page.locator(".ahud-chat-anchor button").filter({ hasText: /^ระบบ$/ }).first().click();
  await page.waitForTimeout(150);
  return page.evaluate(() => (document.querySelector(".ahud-chat-anchor")!.textContent!.match(/มีบันทึกอัปเดตใหม่ \d+ เรื่อง/g) ?? []).length);
};
const shut = (page: any) => page.evaluate(() => document.querySelectorAll<HTMLDialogElement>("dialog[open]").forEach((d) => d.close()));
const shot = (page: any, name: string, clip?: object) => page.screenshot({ path: join(out, `${name}.jpg`), type: "jpeg", quality: 90, ...(clip ? { clip } : {}) });
/** ป้ายทับกันเองหรือออกนอกจอ */
const overlaps = (page: any, selector: string): Promise<string[]> => page.evaluate((sel: string) => {
  const all = [...document.querySelectorAll<HTMLElement>(sel)].filter((n) => n.offsetParent && !n.hidden).map((n) => ({ n: n.dataset.badge ?? n.className, r: n.getBoundingClientRect() }));
  const bad: string[] = [];
  all.forEach((a, i) => {
    // ป้ายแต้มและป้ายเมนูเดิมเลยขอบจอ 1–3 px ตัวเลขยังเห็นครบ
    if (a.r.x < -4 || a.r.y < -4 || a.r.right > innerWidth + 4 || a.r.bottom > innerHeight + 4) bad.push(`${a.n} off screen ${Math.round(a.r.y)}`);
    for (const b of all.slice(i + 1)) if (a.r.x < b.r.right && b.r.x < a.r.right && a.r.y < b.r.bottom && b.r.y < a.r.bottom) bad.push(`${a.n} x ${b.n}`);
  });
  return bad;
}, selector);

try {
  // ---------- คอม ----------
  const a = await hero("NoticeA", 30);
  give(a, [{ itemTypeId: ITEM.hpPotionM, qty: 10 }]);
  mail(a, [{ itemTypeId: ITEM.mpPotionS, qty: 1 }]);
  let page = await open(a, 1366, 768, false);
  let now = await row(page);
  check("desktop first visit: reward 1, mail 1, news 1, no market number", now.reward === "1" && now.mail === "1" && now.news === "1" && now.market === "", now);
  check("desktop locked buttons carry no number", await page.evaluate(() => [...document.querySelectorAll(".ahud-hit[data-locked] .ahud-badge:not([hidden])")].length === 0));
  check("desktop numbers do not overlap", !(await overlaps(page, ".ahud-badge")).length, await overlaps(page, ".ahud-badge"));
  await page.evaluate(() => (window as any).__upclass.scene.auto.start?.());
  await announce(3);
  await page.waitForTimeout(800);
  check("one chat line for three announcements", (await lines(page)) === 1, await lines(page));
  await page.waitForTimeout(4500);
  check("no window opens by itself", !(await page.locator(".un-window,.un-root,dialog[open]").count()));
  await shot(page, "pc-1-first");
  for (let visit = 0; visit < 2; visit++) {
    await enter(page, a, false);
    await announce(2);
    await page.waitForTimeout(1000);
    check(`refresh ${visit + 1}: nothing said again, number still there`, (await lines(page)) === 0 && (await row(page)).news === "1", [await lines(page), await row(page)]);
  }
  sell(a, 2); sell(a, 3);
  await page.waitForFunction(() => document.querySelector('.ahud-shortcuts [data-badge="market"]')?.textContent === "2", null, { timeout: 25_000 });
  now = await row(page);
  check("two sales while online: market 2, mail 3", now.market === "2" && now.mail === "3", now);
  await shot(page, "pc-2-sold");
  await shot(page, "pc-2-sold-row", { x: 766, y: 0, width: 600, height: 130 });
  await page.locator("[data-market]").click();
  await page.locator("dialog.world-market[open]").waitFor();
  await page.waitForTimeout(700);
  await shut(page);
  now = await row(page);
  check("opening the market clears its number only", now.market === "" && now.mail === "3" && now.news === "1", now);
  await page.getByRole("button", { name: "บันทึกอัปเดต", exact: true }).click();
  await page.locator("dialog.patch-note[open]").waitFor();
  await shot(page, "pc-3-news-open");
  await page.keyboard.press("Escape");
  check("opening the log clears its number", (await row(page)).news === "", await row(page));
  await page.locator(".ahud-shortcuts .ahud-hit").first().click();
  await page.locator("dialog.daily-reward[open]").waitFor();
  await page.locator("dialog.daily-reward button").filter({ hasText: /^รับ/ }).first().click();
  await page.waitForFunction(() => (document.querySelector('.ahud-shortcuts [data-badge="reward"]') as HTMLElement).hidden, null, { timeout: 10_000 });
  await shut(page);
  check("taking the reward clears its number", (await row(page)).reward === "");
  await enter(page, a, false);
  now = await row(page);
  check("after a refresh only the unread mail is left", now.market === "" && now.news === "" && now.reward === "" && now.mail === "3", now);
  await shot(page, "pc-4-after-refresh");
  await page.close();

  const b = await hero("NoticeNew", 1);
  page = await open(b, 1366, 768, false);
  await announce();
  await page.waitForTimeout(800);
  check("a new character has no unread news and hears nothing", (await row(page)).news === "" && (await lines(page)) === 0, await row(page));
  await page.close();

  // ---------- มือถือ ----------
  for (const [tag, width, height] of [["portrait", 393, 676], ["landscape", 844, 390]] as const) {
    const m = await hero(`Notice${tag.slice(0, 4)}`, 30);
    give(m, [{ itemTypeId: ITEM.hpPotionM, qty: 10 }]);
    mail(m, [{ itemTypeId: ITEM.mpPotionS, qty: 1 }]);
    page = await open(m, width, height, true);
    sell(m, 2);
    await page.waitForFunction(() => !(document.querySelectorAll(".tch-noted")[2]?.querySelector("b") as HTMLElement)?.hidden, null, { timeout: 25_000 });
    await shot(page, `${tag}-1-closed`);
    check(`${tag} reward button carries 1`, (await page.locator(".boost-daily .ahud-badge").textContent()) === "1");
    check(`${tag} numbers on the play screen do not overlap`, !(await overlaps(page, ".ahud-badge")).length, await overlaps(page, ".ahud-badge"));
    const sum = await page.evaluate(() => {
      const n = (q: string) => Number((document.querySelector(q) as HTMLElement | null)?.textContent || 0);
      const inMenu = [...document.querySelectorAll<HTMLElement>(".tch-noted b")].reduce((s, e) => s + Number(e.textContent || 0), 0);
      return { menu: document.querySelector(".tch-menu .tch-badge")!.textContent, want: inMenu + n('[data-badge="skill"]') + n('[data-badge="friends"]') + n('[data-badge="guild"]'), title: (document.querySelector(".tch-menu") as HTMLElement).title, skill: n('[data-badge="skill"]') };
    });
    check(`${tag} menu number is the sum of what is inside`, Number(sum.menu) === sum.want || sum.menu === "99+", sum);
    console.log("    ", tag, sum.title);
    await page.locator(".tch-menu").tap();
    await page.waitForTimeout(400);
    const pills = await page.locator(".tch-noted").evaluateAll((all: HTMLElement[]) => all.map((e) => ({ name: e.getAttribute("aria-label"), fits: e.scrollWidth <= e.clientWidth + 1 })));
    check(`${tag} menu buttons name their numbers and fit`, pills.length === 3 && pills.every((p: any) => / (1|2) รายการ$/.test(p.name) && p.fits), pills);
    await shot(page, `${tag}-2-menu`);
    await page.locator(".tch-noted").filter({ hasText: "บันทึกอัปเดต" }).tap();
    await page.locator("dialog.patch-note[open]").waitFor();
    await page.getByRole("button", { name: "ปิดบันทึกอัปเดต" }).tap();
    await page.locator(".tch-menu").tap();
    await page.locator(".tch-noted").filter({ hasText: "ตลาดโลก" }).tap();
    await page.locator("dialog.world-market[open]").waitFor();
    await page.waitForTimeout(600);
    await shut(page);
    await page.locator(".tch-menu").tap();
    await page.waitForTimeout(300);
    const left = await page.locator(".tch-noted b:visible").allTextContents();
    check(`${tag} only the mail number is left inside`, left.length === 1 && left[0] === "2", left);
    await shot(page, `${tag}-3-read`);
    await page.close();
  }
  console.log(failed ? `${failed} FAILED` : "PASS", out);
} catch (e) {
  failed++;
  console.log("FAIL stopped", String(e).slice(0, 600));
  for (const p of browser.contexts().flatMap((c: any) => c.pages())) await p.screenshot({ path: join(out, "stuck.jpg"), type: "jpeg", quality: 85 }).catch(() => {});
} finally {
  await browser.close();
  rmSync(LOCK, { recursive: true, force: true });
  await server.gracefullyShutdown(false).catch(() => {});
  await services.save.close();
  if (!out.startsWith(temp)) rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
  process.exit(failed ? 1 : 0);
}
