// (G11.124 G11.125 G11.126 แชมป์ ทีม C) หน้าภาพรวมกิลด์ ตั้งค่าแบบบันทึกครั้งเดียว เงื่อนไขรับสมัคร และตราที่แท็บรางวัล
//   หัวหน้า รองหัวหน้า สมาชิก และคนไม่มีกิลด์ · 3 ขนาดจอ ในเบราว์เซอร์จริง
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/guild-overview.mts [--client http://127.0.0.1:5312] [--out <folder>]
// Throwaway save and generated players, always muted. Holds D:/upclass-tmp/browser.lock only while the pages run.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ColyseusTestServer } from "@colyseus/testing";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { setBoard } from "../../packages/server/test/guild/kills.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom } from "../../packages/server/test/rooms/helpers.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5312");
const LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-guild-overview-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };

const SIZES = [[1366, 768, false], [393, 676, true], [844, 390, true]] as const;
const now = Date.now();
const VISION = "รวมพลคนชอบล่าด้วยกันทุกเย็น ใครใหม่เราสอน ใครเก่าช่วยกันพา ตั้งใจพากิลด์ไปให้ถึงเลเวลสิบก่อนสิ้นเดือน แล้วค่อยขยับไปล่าบอสทุ่งทุกชั่วโมง ไม่บังคับเวลา แต่ขอให้ช่วยกันทำเควสกิลด์วันละนิด ".repeat(3).slice(0, 300);
const RULE = "เล่นอย่างน้อยสัปดาห์ละสามวัน ช่วยกันทำเควสกิลด์ พูดจาสุภาพ และเข้าแชทกิลด์เวลาออนไลน์";
let services = createDurableServices(file);
type Hero = { key: string; id: string; name: string };
const hero = async (name: string): Promise<Hero> => {
  const key = randomUUID(), id = (await services.save.loadOrCreatePlayer(key, name)).playerId;
  await services.save.setLastMap(id, "town-01", { x: 1500, y: 900 });
  return { key, id, name };
};
const teams: Record<"lead" | "offi" | "memb" | "guest" | "easy", Hero>[] = [];
const g = services.save.guilds, LOOK = { emblem: "wolf", color: "#23574a" };
for (const [i] of SIZES.entries()) {
  const lead = await hero(`OverLead${i}`), offi = await hero(`OverOffi${i}`), memb = await hero(`OverMemb${i}`), guest = await hero(`OverGuest${i}`), easy = await hero(`EasyLead${i}`);
  assert.ok(g.create(lead.id, { name: `Overview${i}`, description: "", ...LOOK }, now).ok);
  assert.ok(g.create(easy.id, { name: `EasyGoing${i}`, description: "มาได้เลย", ...LOOK }, now).ok);
  const id = g.membership(lead.id)!.id;
  for (const p of [offi, memb]) { assert.ok(g.invite(lead.id, p.id, now).ok); assert.ok(g.answer(p.id, id, true, now).ok); }
  assert.ok(g.manage(lead.id, offi.id, "role", "officer").ok);
  setBoard(g, id, now, ["hunt"]);
  assert.ok(g.takeCard(lead.id, g.quests(id, now)!.cards.find((c) => c.kind === "hunt")!.id, now).ok);
  for (let k = 0; k < 30 + i; k++) g.recordKill(k % 3 ? memb.id : offi.id, { id: `${i}-${k}`, typeId: "x", mapId: "x", level: 1, hunterLevel: 1 }, now);
  teams.push({ lead, offi, memb, guest, easy });
}
await services.save.close();
const db = new DatabaseSync(file);
db.prepare("UPDATE guilds SET level=3,exp=250 WHERE name LIKE 'Overview%'").run();
db.close();
services = createDurableServices(file);

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team C guild-overview ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const port = await freePort(), server = createServer(services);
await server.listen(port);
const testServer = new ColyseusTestServer(server);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
let tick: ReturnType<typeof setInterval> | undefined;
/** Outside the screen, text wider than its own box, or two parts of a card on top of each other. */
const faults = (page: any, root: string, row: string) => page.evaluate(([root, row]: string[]) => {
  const bad: string[] = [], shown = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  for (const e of document.querySelectorAll<HTMLElement>(`${root}, ${root} *`)) {
    const r = e.getBoundingClientRect();
    if (shown(e) && (r.right > innerWidth + 1 || r.left < -1)) bad.push(`off screen ${e.tagName}.${e.className}`);
  }
  for (const line of document.querySelectorAll<HTMLElement>(`${root} ${row}`)) {
    const box = line.getBoundingClientRect(), parts = [...line.children].filter(shown);
    for (const e of line.querySelectorAll<HTMLElement>("strong,small,b,span,div,button")) {
      if (e.childElementCount === 0 && shown(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" && getComputedStyle(e).textOverflow !== "ellipsis") bad.push(`cut "${e.textContent}" ${e.scrollWidth}>${e.clientWidth}`);
      const r = e.getBoundingClientRect();
      if (shown(e) && (r.right > box.right + 1 || r.bottom > box.bottom + 1)) bad.push(`out of its row "${e.textContent}"`);
    }
    parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => {
      const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
      if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) bad.push(`overlap ${a.className}/${b.className}`);
    }));
  }
  return bad.slice(0, 10);
}, [root, row]);
async function enter(size: (typeof SIZES)[number], who: Hero, tag: string) {
  const [width, height, touch] = size;
  const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })).newPage();
  page.setDefaultTimeout(35_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  await page.addInitScript("globalThis.__name = (f) => f"); // tsx names inner functions
  await page.addInitScript(({ slot, key }: any) => localStorage.setItem("upclass.playerKey." + slot, key), { slot: who.name, key: who.key });
  await page.addInitScript(() => setInterval(() => { const naming = (window as any).__upclass?.naming?.(); if (naming?.flow.phase === "editing") naming.submit(); }, 180));
  await page.goto(`${CLIENT}/?port=${port}&slot=${who.name}&name=${who.name}&mute=1`, { timeout: 120_000 });
  await page.waitForFunction(() => { const u = (window as any).__upclass; return u?.view?.().status === "connected" && u.view().players.some((x: any) => x.self) && !u.naming?.()?.open; }, null, { timeout: 120_000 });
  await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60_000 });
  const notice = page.locator(".un-window .un-go");
  if (await notice.isVisible()) await notice.click();
  const shot = (name: string) => page.screenshot({ path: join(out, `${tag}-${name}.png`) });
  const openGuild = async () => {
    if (touch) await page.locator(".tch-menu").click();
    await page.locator('[data-menu="guild"]').click();
    await page.locator("dialog.gd-window[open]").waitFor({ state: "visible" });
  };
  const dialog = page.locator("dialog.gd-window[open]");
  const tab = (name: string) => dialog.getByRole("button", { name, exact: true }).first().click();
  const fits = async (name: string, rows: string) => {
    await page.waitForTimeout(300);
    await shot(name);
    const bad = await faults(page, "dialog.gd-window", rows);
    check(`${tag} ${name} fits`, !bad.length, bad);
  };
  await openGuild();
  await page.waitForTimeout(300);
  return { page, shot, dialog, tab, fits, close: () => page.context().close() };
}
try {
  const { room } = await makeRoom(testServer, { slimes: [], spawn: { x: 1500, y: 900 }, arrivalGuardMs: 0 });
  room.autoDispose = false;
  tick = setInterval(() => room.advance(50), 50);
  const CARDS = ".gov-card";
  for (const [i, size] of SIZES.entries()) {
    const tag = `${size[0]}x${size[1]}`, { lead, offi, memb, guest } = teams[i]!, [, height] = size;
    const m = await enter(size, memb, `${tag}-member`);
    await m.dialog.locator(".gov-facts").waitFor();
    const facts = await m.dialog.locator(".gov-fact").allTextContents();
    check(`${tag} member: the overview comes first`, /ขาดอีก950 EXPถึง Lv\. 4/.test(facts[0]!) && /อันดับ [123]จาก 6 กิลด์/.test(facts[1]!) && /3 \/ 14/.test(facts[2]!), facts);
    check(`${tag} member: best helpers of the week`, (await m.dialog.locator(".gov-help .gov-line").count()) === 2);
    check(`${tag} member: the week still waits for the leader`, /^สัปดาห์นี้ยังไม่ได้รับเควส/.test(await m.dialog.locator(".gd-round").textContent()));
    check(`${tag} member: no settings`, (await m.dialog.getByRole("button", { name: "ตั้งค่า", exact: true }).count()) === 0 && (await m.dialog.getByRole("button", { name: "ออกจากกิลด์", exact: true }).count()) === 1);
    await m.fits("1-overview", CARDS);

    const l = await enter(size, lead, `${tag}-leader`);
    await l.fits("1-overview", CARDS);
    await l.tab("แก้ไข");
    check(`${tag} leader: no emblem and no rank names to set`, !/ตรากิลด์|ตำแหน่ง/.test(await l.dialog.locator(".gd-roster-content").textContent()));
    await l.fits("2-settings", ".gd-set-row");
    await l.dialog.locator('[data-gd-field="description"]').fill(VISION);
    await l.dialog.locator('[data-gd-field="joinNote"]').fill(RULE);
    await l.dialog.locator(".gd-set-row select").selectOption("20");
    await l.tab("บันทึก");
    await l.dialog.getByText("บันทึกข้อมูลกิลด์แล้ว", { exact: true }).waitFor();
    await l.fits("3-saved", ".gd-set-row");
    const save = await l.dialog.getByRole("button", { name: "บันทึก", exact: true }).boundingBox(), said = await l.dialog.locator(".gd-set-said .gd-status").boundingBox();
    check(`${tag} leader: save button and its answer are in sight`, [save, said].every((b) => !!b && b.y >= 0 && b.y + b.height <= height), [save, said]);
    await m.page.waitForFunction((text: string) => document.querySelector(".gov-about")?.textContent?.includes(text), VISION.trim());
    check(`${tag} member: the new vision appears in the open page`, true);
    await m.fits("2-vision", CARDS);
    await l.tab("ภาพรวม");
    await l.fits("4-overview", CARDS);
    if (height === 768)
      for (const [who, p] of [["leader", l], ["member", m]] as const) {
        const room = await p.dialog.locator(".gd-roster-content").evaluate((e: HTMLElement) => [e.scrollHeight, e.clientHeight]);
        check(`${tag} ${who}: all of it without scrolling, with the longest vision`, room[0]! <= room[1]! + 1, room);
      }
    await l.tab("เควสกิลด์");
    await l.tab("รางวัลเลเวล");
    await l.fits("5-rewards", ".gqv-level");
    await l.dialog.getByRole("button", { name: "ใช้ตรานี้", exact: true }).first().click();
    await l.dialog.getByRole("button", { name: "ใช้ตราเดิม", exact: true }).waitFor();
    await l.fits("6-eagle", ".gqv-level");
    await l.dialog.getByRole("button", { name: "ใช้ตราเดิม", exact: true }).click();
    await l.dialog.getByRole("button", { name: "ใช้ตราเดิม", exact: true }).waitFor({ state: "detached" });
    check(`${tag} leader: the first emblem is back`, services.save.guilds.guild(services.save.guilds.membership(lead.id)!.id)?.emblem === "wolf");
    await l.close();
    await m.close();

    const o = await enter(size, offi, `${tag}-officer`);
    check(`${tag} officer: no settings`, (await o.dialog.getByRole("button", { name: "ตั้งค่า", exact: true }).count()) === 0);
    await o.fits("1-overview", CARDS);
    await o.dialog.locator(".gd-tabs button", { hasText: "ใบสมัคร" }).click();
    check(`${tag} officer: reads what the guild asks`, (await o.dialog.locator(".gd-ask").textContent()) === `เปิดรับสมัคร · Lv. 20 ขึ้นไป · ${RULE}`, await o.dialog.locator(".gd-ask").textContent());
    await o.fits("2-applications", ".gd-ask");
    await o.close();

    const n = await enter(size, guest, `${tag}-guest`);
    const row = (name: string) => n.dialog.locator(".gd-recruit-row", { has: n.page.locator(".gd-recruit-name", { hasText: name }) });
    await row(`Overview${i}`).waitFor();
    await row(`Overview${i}`).scrollIntoViewIfNeeded();
    const ask = row(`Overview${i}`).getByRole("button");
    check(`${tag} guest: too low for this guild, and it says so`, (await ask.textContent()) === "ต้อง Lv. 20 ขึ้นไป" && await ask.isDisabled());
    check(`${tag} guest: reads the whole condition`, (await row(`Overview${i}`).locator(".gd-recruit-rule").textContent()) === `เงื่อนไข: Lv. 20 ขึ้นไป · ${RULE}`);
    await n.fits("1-directory", ".gd-recruit-row");
    services.save.guilds.profile(lead.id, { description: VISION, joinNote: RULE, minLevel: 1, open: true });
    await n.page.waitForFunction((name: string) => [...document.querySelectorAll(".gd-recruit-row")].some((r) => r.textContent!.includes(name) && /ขอเข้าร่วม/.test(r.textContent!)), `Overview${i}`);
    await ask.click();
    await n.fits("2-apply", ".gd-apply-summary");
    await n.dialog.getByRole("button", { name: "ส่งใบสมัคร", exact: true }).click();
    await n.dialog.locator(".gd-recruit-tag", { hasText: "รอพิจารณา" }).waitFor();
    check(`${tag} guest: applied`, services.save.guilds.recruitment.outgoing(guest.id).length === 1);
    await n.close();
  }
} catch (e) {
  check("the run reached its end", false, e);
} finally {
  clearInterval(tick);
  await browser.close();
  await testServer.shutdown();
  await services.save.close();
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
