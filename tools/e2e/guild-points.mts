// (G11.111 G11.112 แชมป์ ทีม C) อันดับกิลด์แบบแต้มผลงาน และการ์ดรายสัปดาห์เลขหกหลัก 4 ขนาดจอ ในเบราว์เซอร์จริง
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/guild-points.mts [--client http://127.0.0.1:5312] [--out <folder>]
// Throwaway save with the widest values, one page at a time, always muted. Waits for D:/upclass-tmp/browser.lock.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ColyseusTestServer } from "@colyseus/testing";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { guildPeriodStart, guildQuestExp, guildQuestGoal } from "@upclass/shared/guild.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom } from "../../packages/server/test/rooms/helpers.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5312");
const LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-guild-points-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };

// The widest things that can be shown: 16 wide letters, 7 digits, 28/28 members, weekly goals of level 10.
const WIDE = "W".repeat(16), THAI = "ผู้พิทักษ์แห่งแสงจันทร์", now = Date.now(), board = NPC_BY_ID.get("quest-board")!;
let services = createDurableServices(file);
const people: { key: string; id: string; name: string }[] = [];
for (const name of ["PointLead", "RivalOne", "RivalTwo", ...Array.from({ length: 27 }, (_, i) => `Mate${i + 1}`)]) {
  const key = randomUUID(), id = (await services.save.loadOrCreatePlayer(key, name)).playerId;
  await services.save.setLastMap(id, "town-01", { x: board.x, y: board.y + 70 });
  people.push({ key, id, name });
}
const [lead, one, two] = people as [typeof people[0], typeof people[0], typeof people[0]];
for (const [who, name] of [[lead, WIDE], [one, THAI], [two, "Moonbound"]] as const) {
  const made = services.save.guilds.create(who.id, { name, description: "", emblem: "wolf", color: "#23574a" }, now);
  assert.ok(made.ok, `${name}: ${made.reason}`);
}
const id = services.save.guilds.membership(lead.id)!.id, rival = services.save.guilds.membership(one.id)!.id;
await services.save.close();
const db = new DatabaseSync(file, { enableForeignKeyConstraints: true });
for (const p of people.slice(3)) db.prepare("INSERT INTO guild_members VALUES(?,?,?,?)").run(p.id, id, "member", now);
db.prepare("UPDATE guilds SET level=10,total_exp=18000").run();
db.prepare("UPDATE guild_points SET points=8888880").run();
db.prepare("UPDATE guild_points SET points=8888886 WHERE guild_id=?").run(rival);
const goal = guildQuestGoal("high", 10), week = guildPeriodStart("weekly", now);
db.prepare("INSERT INTO guild_cards(guild_id,kind,card_id,goal,count,exp,taken_by,taken_at) VALUES(?,?,?,?,?,?,?,?)")
  .run(id, "high", `${week}:high:any:${goal}`, goal, goal - 1000, guildQuestExp("high", 10), lead.name, now);
db.close();
services = createDurableServices(file);
const g = services.save.guilds;

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team C guild-points ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const port = await freePort(), server = createServer(services);
await server.listen(port);
const testServer = new ColyseusTestServer(server);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
let tick: ReturnType<typeof setInterval> | undefined, n = 0;
const hunt = (who: string, times: number) => { for (let i = 0; i < times; i++) g.recordKill(who, { id: `e2e${n++}`, typeId: "x", mapId: "x", level: 5, hunterLevel: 5 }, Date.now()); };
/** Outside the screen, text wider than its own box, or two parts of a row on top of each other. */
const faults = (page: any, root: string, row: string) => page.evaluate(([root, row]: string[]) => {
  const bad: string[] = [], shown = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  for (const e of document.querySelectorAll<HTMLElement>(`${root}, ${root} *`)) {
    const r = e.getBoundingClientRect();
    if (shown(e) && (r.right > innerWidth + 1 || r.left < -1)) bad.push(`off screen ${e.tagName}.${e.className}`);
  }
  for (const line of document.querySelectorAll<HTMLElement>(`${root} ${row}`)) {
    const box = line.getBoundingClientRect(), parts = [...line.children].filter(shown);
    for (const e of line.querySelectorAll<HTMLElement>("strong,small,b,span,div")) {
      if (e.childElementCount === 0 && shown(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline") bad.push(`cut "${e.textContent}" ${e.scrollWidth}>${e.clientWidth}`);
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
const fits = async (what: string, page: any, root: string, row: string) => {
  const bad = await faults(page, root, row);
  check(what, !bad.length && (await page.locator(`${root} ${row}`).count()) > 0, bad);
};
try {
  const { room } = await makeRoom(testServer, { slimes: [], spawn: { x: 1500, y: 900 }, arrivalGuardMs: 0 });
  room.autoDispose = false;
  tick = setInterval(() => room.advance(50), 50);
  for (const [width, height, touch] of [[1366, 768, false], [844, 390, true], [390, 844, true], [360, 780, true]] as const) {
    const tag = `${width}x${height}`, page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    page.setDefaultTimeout(35_000);
    page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
    await page.addInitScript("globalThis.__name = (f) => f"); // tsx names inner functions
    await page.addInitScript(({ slot, key }: any) => localStorage.setItem("upclass.playerKey." + slot, key), { slot: lead.name, key: lead.key });
    await page.addInitScript(() => setInterval(() => { const naming = (window as any).__upclass?.naming?.(); if (naming?.flow.phase === "editing") naming.submit(); }, 180));
    await page.goto(`${CLIENT}/?port=${port}&slot=${lead.name}&name=${lead.name}&mute=1`, { timeout: 120_000 });
    await page.waitForFunction(() => { const u = (window as any).__upclass; return u?.view?.().status === "connected" && u.view().players.some((x: any) => x.self) && !u.naming?.()?.open; }, null, { timeout: 120_000 });
    await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60_000 });
    const notice = page.locator(".un-window .un-go");
    if (await notice.isVisible()) await notice.click();

    if (touch) await page.locator(".tch-menu").click();
    await page.locator('[data-menu="guild"]').click();
    const dialog = page.locator("dialog.gd-window[open]"), tab = (name: string) => dialog.getByRole("button", { name, exact: true }).click();
    await dialog.waitFor({ state: "visible" });
    await tab("เควสกิลด์");
    await tab("รายสัปดาห์");
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(out, `${tag}-weekly.png`) });
    check(`${tag} weekly numbers of level 10`, /\/ 124,000.*1,200 Guild EXP/s.test(await dialog.locator(".gqv-list").textContent()));
    await fits(`${tag} weekly cards fit`, page, "dialog.gd-window", ".gqv-card");
    await tab("อันดับ");
    await tab("อันดับกิลด์");
    const rows = () => dialog.locator(".gd-rank").evaluateAll((all: Element[]) => all.map((r) => [r.querySelector(".gd-who strong")!.textContent, r.querySelector(".gd-who small")!.textContent, r.querySelector(".gd-points strong")!.textContent]));
    const before = await rows();
    check(`${tag} level, members, points and no EXP`, before.length === 3 && before.every((r: string[]) => /^Lv\. 10 · สมาชิก (28|1)\/28$/.test(r[1]!) && /^\d,\d{3},\d{3}$/.test(r[2]!)) && !/EXP/.test(await dialog.locator(".gd-list").textContent()), before);
    await fits(`${tag} guild ranking fits`, page, "dialog.gd-window", ".gd-rank");
    await page.screenshot({ path: join(out, `${tag}-guilds.png`) });
    const own = dialog.locator(".gd-own-rank .gd-points strong"), had = await own.textContent();
    // First only the number moves; at 1366x768 our guild (8,888,880) then passes the other one (8,888,886).
    hunt(lead.id, 4);
    await page.waitForFunction((had: string) => document.querySelector(".gd-own-rank .gd-points strong")?.textContent !== had, had);
    check(`${tag} points move while the page is open`, true);
    hunt(lead.id, 4);
    await page.waitForFunction((name: string) => document.querySelector(".gd-rank .gd-who strong")?.textContent === name, WIDE);
    check(`${tag} our guild is first once it has more`, (await rows())[0]![0] === WIDE);
    await dialog.locator(".gd-header button").click();
    await page.keyboard.press("e");
    const box = page.locator(".tboard:not([hidden])");
    await box.waitFor({ state: "visible" });
    await box.locator('[data-side="guild"]').click();
    await box.getByRole("tab", { name: "รายสัปดาห์", exact: true }).click(); // (G11.122) five cards, the held one among them
    const last = box.locator(".gq-row").last();
    await last.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(out, `${tag}-board.png`) });
    await fits(`${tag} board rows fit`, page, ".tboard:not([hidden])", ".gq-row");
    await page.close();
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
