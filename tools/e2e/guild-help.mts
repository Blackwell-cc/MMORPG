// (G11.106 G11.107 G11.108 แชมป์ ทีม C) อันดับสมาชิก กฎรับ 3 ภารกิจ และอันดับกิลด์ ในเบราว์เซอร์จริง
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/guild-help.mts [--client http://127.0.0.1:5312] [--out <folder>]
// Throwaway save, one page at a time, always muted. Waits for D:/upclass-tmp/browser.lock and gives it back.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ColyseusTestServer } from "@colyseus/testing";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { setBoard } from "../../packages/server/test/guild/kills.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom } from "../../packages/server/test/rooms/helpers.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5312");
const LOCK = "D:/upclass-tmp/browser.lock";
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team C guild-help ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const temp = mkdtempSync(join(tmpdir(), "upclass-guild-help-")), out = opt("out", join(temp, "shots"));
mkdirSync(out, { recursive: true });
const services = createDurableServices(join(temp, "save.sqlite")), g = services.save.guilds;
const port = await freePort(), server = createServer(services);
await server.listen(port);
const testServer = new ColyseusTestServer(server);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
let tick: ReturnType<typeof setInterval> | undefined, failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };
const LOOK = { description: "", emblem: "wolf", color: "#23574a" };
try {
  const { room } = await makeRoom(testServer, { slimes: [], spawn: { x: 1500, y: 900 }, arrivalGuardMs: 0 });
  room.autoDispose = false;
  tick = setInterval(() => room.advance(50), 50);
  const board = NPC_BY_ID.get("quest-board")!, now = Date.now();
  const people = [];
  for (const [i, name] of ["HelpLead", "HelpOfficer", "HelpMember", ...Array.from({ length: 6 }, (_, n) => `Mate${n + 1}`), "RivalOne", "RivalTwo"].entries()) {
    const key = randomUUID(), id = (await services.save.loadOrCreatePlayer(key, name)).playerId;
    await services.save.setLastMap(id, "town-01", { x: board.x, y: board.y + 70 });
    people.push({ key, id, name, i });
  }
  const [lead, officer, member] = people as [typeof people[0], typeof people[0], typeof people[0]];
  assert.ok(g.create(lead.id, { name: "Leafbound", ...LOOK }, now).ok);
  assert.ok(g.create(people[9]!.id, { name: "Moonbound", ...LOOK }, now).ok);
  assert.ok(g.create(people[10]!.id, { name: "Sunbound", ...LOOK }, now).ok);
  const id = g.membership(lead.id)!.id;
  for (const p of people.slice(1, 9)) { assert.ok(g.invite(lead.id, p.id, now + p.i).ok); assert.ok(g.answer(p.id, id, true, now + p.i).ok); }
  assert.ok(g.manage(lead.id, officer.id, "role", "officer").ok);
  const card = (kind: string) => g.quests(id, Date.now())!.cards.find((c) => c.kind === kind)!;
  let n = 0;
  const hunt = (who: string, times: number) => { for (let i = 0; i < times; i++) g.recordKill(who, { id: `e2e${n++}`, typeId: "x", mapId: "x", level: 5, hunterLevel: 5 }, Date.now()); };
  setBoard(g, id, Date.now(), ["hunt", "map", "species", "dayPack", "dayHigh"]);
  assert.ok(g.takeCard(lead.id, card("hunt").id, Date.now()).ok);
  hunt(member.id, 700); hunt(people[4]!.id, 40); hunt(lead.id, 12);

  async function play(p: typeof lead, width: number, height: number, touch: boolean, run: (page: any, tag: string) => Promise<void>) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), tag = `${width}x${height}`;
    page.setDefaultTimeout(35_000);
    page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
    await page.addInitScript(({ slot, key }: any) => localStorage.setItem("upclass.playerKey." + slot, key), { slot: p.name, key: p.key });
    await page.addInitScript(() => setInterval(() => { const naming = (window as any).__upclass?.naming?.(); if (naming?.flow.phase === "editing") naming.submit(); }, 180));
    await page.goto(`${CLIENT}/?port=${port}&slot=${p.name}&name=${p.name}&mute=1`, { timeout: 120_000 });
    await page.waitForFunction(() => { const u = (window as any).__upclass; return u?.view?.().status === "connected" && u.view().players.some((x: any) => x.self) && !u.naming?.()?.open; }, null, { timeout: 120_000 });
    await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60_000 });
    const notice = page.locator(".un-window .un-go");
    if (await notice.isVisible()) await notice.click();
    await run(page, tag);
    await page.close();
  }
  /** Anything of the window wider than the screen, or text cut inside its own box. */
  const cut = (page: any, root: string) => page.evaluate((root: string) => {
    const bad: string[] = [], w = innerWidth;
    for (const e of document.querySelectorAll<HTMLElement>(`${root}, ${root} *`)) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(e).visibility === "hidden") continue;
      if (r.right > w + 1 || r.left < -1) bad.push(`${e.tagName}.${e.className} ${Math.round(r.left)}..${Math.round(r.right)}`);
    }
    return bad.slice(0, 12);
  }, root);
  const guildWindow = async (page: any, touch: boolean) => {
    if (touch) await page.locator(".tch-menu").click();
    await page.locator('[data-menu="guild"]').click();
    await page.locator("dialog.gd-window[open]").waitFor({ state: "visible" });
    return page.locator("dialog.gd-window");
  };
  const pages = async (page: any, tag: string, touch: boolean, self: string) => {
    const dialog = await guildWindow(page, touch), tab = (name: string) => dialog.getByRole("button", { name, exact: true }).click();
    await tab("เควสกิลด์");
    check(`${tag} the quest page says the rule`, /พร้อมกัน 3 ภารกิจ.*รับแล้ว \d\/3.*หัวหน้ากิลด์หรือ/.test(await dialog.locator(".gqv-rule").textContent()));
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(out, `${tag}-quests.png`) });
    check(`${tag} quest page fits`, !(await cut(page, "dialog.gd-window")).length, await cut(page, "dialog.gd-window"));
    await tab("อันดับ");
    const names = () => dialog.locator(".gd-help .gd-who strong").allTextContents();
    check(`${tag} members in order of points`, (await names())[0].startsWith("HelpMember"), await names());
    check(`${tag} own row stands out`, (await dialog.locator(".gd-help.gd-own-member .gd-who strong").textContent()) === `${self} (คุณ)`);
    const first = dialog.locator(".gd-help .gd-points strong").first(), had = await first.textContent();
    hunt(member.id, 5);
    await page.waitForFunction((had: string) => document.querySelector(".gd-help .gd-points strong")?.textContent !== had, had);
    check(`${tag} points move while the page is open`, true);
    await dialog.locator(".gd-help-bar select").selectOption("week");
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(out, `${tag}-members.png`) });
    check(`${tag} member ranking fits`, !(await cut(page, "dialog.gd-window")).length, await cut(page, "dialog.gd-window"));
    const end = dialog.locator(".gd-help").last();
    await end.scrollIntoViewIfNeeded();
    check(`${tag} the last member can be scrolled to`, await end.evaluate((e: Element) => { const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!hit && e.contains(hit); }));
    await tab("อันดับกิลด์");
    check(`${tag} own guild stands out`, (await dialog.locator(".gd-rank.gd-own-rank").count()) === 1);
    await page.screenshot({ path: join(out, `${tag}-guilds.png`) });
    check(`${tag} guild ranking fits`, !(await cut(page, "dialog.gd-window")).length);
    await dialog.locator(".gd-header button").click();
  };
  const townBoard = async (page: any) => {
    await page.keyboard.press("e");
    const box = page.locator(".tboard:not([hidden])");
    await box.waitFor({ state: "visible" });
    await box.locator('[data-side="guild"]').click();
    return box;
  };
  await play(lead, 1366, 768, false, async (page, tag) => {
    await pages(page, tag, false, lead.name);
    const box = await townBoard(page);
    for (const kind of ["map", "dayPack"]) {
      await box.locator(`[data-card="${kind}"]`).getByRole("button", { name: "รับเควส" }).click();
      await box.locator(`[data-card="${kind}"]`).getByText("กำลังทำ", { exact: true }).waitFor({ state: "visible" });
    }
    check(`${tag} three taken: 3/3 and no more`, /เลือกแล้ว 3\/3/.test(await box.locator(".gq-rule").textContent()) && await box.locator('[data-card="dayHigh"]').getByRole("button", { name: "เลือกครบแล้ว" }).isDisabled());
    await page.screenshot({ path: join(out, `${tag}-board.png`) });
  });
  await play(member, 844, 390, true, async (page, tag) => {
    await pages(page, tag, true, member.name);
    const box = await townBoard(page);
    check(`${tag} (G11.121) a member sees the three taken cards and no button`, (await box.getByRole("button", { name: /^รับ/ }).count()) === 0 && (await box.locator(".gq-row").count()) === 3);
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(out, `${tag}-board.png`) });
    check(`${tag} board fits`, !(await cut(page, ".tboard:not([hidden])")).length, await cut(page, ".tboard:not([hidden])"));
  });
  await play(officer, 390, 844, true, async (page, tag) => {
    await pages(page, tag, true, officer.name);
    await townBoard(page);
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(out, `${tag}-board.png`) });
    check(`${tag} board fits`, !(await cut(page, ".tboard:not([hidden])")).length, await cut(page, ".tboard:not([hidden])"));
  });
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
