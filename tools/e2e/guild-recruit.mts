// (G11.113 แชมป์) หน้าค้นหากิลด์และใบสมัครของ Codex เล่นร่วมกับแต้มกิลด์ G11.111: สองคนจริง สี่ขนาดจอ
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5290 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/guild-recruit.mts --client http://127.0.0.1:5290 --out <folder>
// Throwaway save with the widest values, always muted. Waits for D:/upclass-tmp/browser.lock.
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
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom } from "../../packages/server/test/rooms/helpers.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5290"), LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-guild-recruit-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };

const WIDE = "W".repeat(16), THAI = "ผู้พิทักษ์แห่งแสงจันทร์", LONG = "กลุ่มนักผจญภัยสายฟาร์มและช่วยทำเควส ยินดีต้อนรับมือใหม่ทุกคนที่อยากเล่นด้วยกันทุกเย็น ".repeat(3).slice(0, 160), now = Date.now();
let services = createDurableServices(file);
const people: { key: string; id: string; name: string }[] = [];
for (const name of ["LeadPerson", "OtherLead", "FullLead", "Guest1", "Guest2", "Guest3", "Guest4", ...Array.from({ length: 9 }, (_, i) => `Mate${i + 1}`)]) {
  const key = randomUUID(), id = (await services.save.loadOrCreatePlayer(key, name)).playerId;
  await services.save.setLastMap(id, "town-01", { x: 1500, y: 900 });
  people.push({ key, id, name });
}
const [lead, other, full] = people as [typeof people[0], typeof people[0], typeof people[0]];
for (const [who, name, description] of [[lead, WIDE, LONG], [other, THAI, ""], [full, "Moonbound", "เต็มแล้ว"]] as const) {
  const made = services.save.guilds.create(who.id, { name, description, emblem: "wolf", color: "#23574a" }, now);
  assert.ok(made.ok, `${name}: ${made.reason}`);
}
const fullId = services.save.guilds.membership(full.id)!.id, ownId = services.save.guilds.membership(lead.id)!.id;
await services.save.close();
const db = new DatabaseSync(file, { enableForeignKeyConstraints: true });
for (const p of people.slice(7)) db.prepare("INSERT INTO guild_members VALUES(?,?,?,?)").run(p.id, fullId, "member", now);
db.prepare("UPDATE guild_points SET points=1234567 WHERE guild_id=?").run(ownId);
db.close();
services = createDurableServices(file);

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 500));
writeFileSync(join(LOCK, "who"), `lead guild-recruit ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const port = await freePort(), server = createServer(services);
await server.listen(port);
const testServer = new ColyseusTestServer(server), browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
let tick: ReturnType<typeof setInterval> | undefined;
/** Outside the window, text wider than its own box, parts of a row on each other, buttons too small for a finger. */
const faults = (page: any, touch: boolean) => page.evaluate((touch: boolean) => {
  const bad: string[] = [], root = document.querySelector("dialog.gd-window[open]") as HTMLElement, w = root.getBoundingClientRect();
  const shown = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  if (w.left < -1 || w.right > innerWidth + 1 || w.top < -1 || w.bottom > innerHeight + 1) bad.push(`window ${w.left},${w.top} ${w.right},${w.bottom}`);
  for (const e of root.querySelectorAll<HTMLElement>("*")) {
    const r = e.getBoundingClientRect(); if (!shown(e)) continue;
    if (r.right > w.right + 1 || r.left < w.left - 1) bad.push(`sideways ${e.tagName}.${e.className}`);
    if (e.childElementCount === 0 && e.textContent && /STRONG|B|SPAN|BUTTON|H3/.test(e.tagName) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" && getComputedStyle(e).textOverflow !== "ellipsis") bad.push(`cut "${e.textContent.slice(0, 30)}" ${e.scrollWidth}>${e.clientWidth}`);
    if (touch && e.tagName === "BUTTON" && r.height < 30) bad.push(`small button "${e.textContent}" ${Math.round(r.height)}`);
  }
  for (const line of root.querySelectorAll<HTMLElement>(".gd-recruit-row,.gd-recruit-pending,.gd-recruit-toolbar,.gd-recruit-search,.gd-recruit-pages,.gd-actions")) {
    const parts = [...line.children].filter(shown);
    parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
      if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) bad.push(`overlap ${a.className}/${b.className}`); }));
  }
  const list = root.querySelector<HTMLElement>(".gd-recruit-list"); if (list && list.clientHeight < 90) bad.push(`list only ${list.clientHeight}px high`);
  return bad.slice(0, 8);
}, touch);
async function enter(who: typeof people[0], width: number, height: number, touch: boolean) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), page = await context.newPage();
  page.setDefaultTimeout(35_000);
  page.on("pageerror", (e: Error) => check(`${width}x${height} ${who.name} no page error`, false, e.message));
  await page.addInitScript("globalThis.__name = (f) => f");
  await page.addInitScript(({ slot, key }: any) => localStorage.setItem("upclass.playerKey." + slot, key), { slot: who.name, key: who.key });
  await page.addInitScript(() => setInterval(() => { const naming = (window as any).__upclass?.naming?.(); if (naming?.flow.phase === "editing") naming.submit(); }, 180));
  await page.goto(`${CLIENT}/?port=${port}&slot=${who.name}&name=${who.name}&mute=1`, { timeout: 120_000 });
  await page.waitForFunction(() => { const u = (window as any).__upclass; return u?.view?.().status === "connected" && u.view().players.some((x: any) => x.self) && !u.naming?.()?.open; }, null, { timeout: 120_000 });
  await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60_000 });
  const notice = page.locator(".un-window .un-go");
  if (await notice.isVisible()) await notice.click();
  if (touch) await page.locator(".tch-menu").click();
  await page.locator('[data-menu="guild"]').click();
  const dialog = page.locator("dialog.gd-window[open]");
  await dialog.waitFor({ state: "visible" });
  return { page, dialog, close: () => context.close() };
}
try {
  const { room } = await makeRoom(testServer, { slimes: [], spawn: { x: 1500, y: 900 }, arrivalGuardMs: 0 });
  room.autoDispose = false;
  tick = setInterval(() => room.advance(50), 50);
  let turn = 3;
  for (const [width, height, touch] of [[1366, 768, false], [844, 390, true], [390, 844, true], [360, 780, true]] as const) {
    const tag = `${width}x${height}`, guest = people[turn++]!;
    const fits = async (what: string, page: any) => { await page.waitForTimeout(250); await page.screenshot({ path: join(out, `${tag}-${what}.png`) }); const bad = await faults(page, touch); check(`${tag} ${what} fits`, !bad.length, bad); };
    const [a, b] = await Promise.all([enter(lead, width, height, touch), enter(guest, width, height, touch)]);
    const row = (name: string) => b.dialog.locator(".gd-recruit-row", { has: b.page.locator(".gd-recruit-name", { hasText: name }) });
    await row(WIDE).waitFor();
    check(`${tag} all three guilds`, (await b.dialog.locator(".gd-recruit-row").count()) === 3);
    check(`${tag} the full guild cannot be asked`, await row("Moonbound").getByRole("button").isDisabled());
    await fits("directory", b.page);
    await b.dialog.locator(".gd-recruit-search input").fill("แสงจันทร์");
    await b.dialog.getByRole("button", { name: "ค้นหา", exact: true }).click();
    await row(WIDE).waitFor({ state: "detached" });
    check(`${tag} search finds the Thai name`, (await b.dialog.locator(".gd-recruit-row").count()) === 1);
    await b.dialog.locator(".gd-recruit-search input").fill("");
    await b.dialog.getByRole("button", { name: "ค้นหา", exact: true }).click();
    await row(WIDE).getByRole("button").click();
    await b.dialog.locator("textarea").fill(LONG);
    await fits("application", b.page);
    await b.dialog.getByRole("button", { name: "ส่งใบสมัคร", exact: true }).click();
    await b.dialog.locator(".gd-recruit-tag", { hasText: "รอพิจารณา" }).waitFor();
    await fits("waiting", b.page);
    const tab = (name: RegExp) => a.dialog.locator("button", { hasText: name }).first().click();
    await tab(/^ใบสมัคร/);
    await a.dialog.locator(".gd-recruit-inbox .gd-recruit-row").waitFor();
    await fits("inbox", a.page);
    await a.dialog.getByRole("button", { name: "รับเข้ากิลด์", exact: true }).click();
    await b.page.waitForFunction((name: string) => [...document.querySelectorAll("dialog.gd-window[open] *")].some((e) => e.childElementCount === 0 && e.textContent?.includes(name)) && !document.querySelector(".gd-recruit-search"), WIDE);
    check(`${tag} the guest is in the guild`, services.save.guilds.membership(guest.id)?.id === ownId);
    await tab(/^อันดับ$/);
    await a.dialog.getByRole("button", { name: "อันดับกิลด์", exact: true }).click();
    const mine = a.dialog.locator(".gd-rank", { hasText: WIDE }).first();
    await mine.waitFor();
    const text = (await mine.textContent())!;
    check(`${tag} ranking: points kept, members counted`, text.includes("1,234,567") && text.includes(`สมาชิก ${turn - 2}/10`), text);
    await fits("ranking", a.page);
    const tabs = await a.dialog.locator("button", { hasText: /^(สมาชิก|เควสกิลด์|อันดับ|ใบสมัคร\d*|ตั้งค่า)/ }).count();
    check(`${tag} the leader has every tab`, tabs >= 5, tabs);
    await tab(/^ตั้งค่า/);
    await a.dialog.locator(".gd-recruit-toggle").scrollIntoViewIfNeeded();
    await fits("settings", a.page);
    await Promise.all([a.close(), b.close()]);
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
