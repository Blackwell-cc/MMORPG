// (G11.121 G11.122 แชมป์ ทีม C) เควสกิลด์ให้เลือก: สมาชิกไม่เห็นใบที่ยังไม่รับ หัวหน้ามีตัวเลข ปุ่มนำทาง และเลือก 3 จาก 5 · 3 ขนาดจอ ในเบราว์เซอร์จริง
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/guild-quest-choice.mts [--client http://127.0.0.1:5312] [--out <folder>]
// Throwaway save and generated players, always muted. Holds D:/upclass-tmp/browser.lock only while the pages run.
// Set the UPCLASS_* map switches of west-access.ts to draw from every map, as online.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ColyseusTestServer } from "@colyseus/testing";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom } from "../../packages/server/test/rooms/helpers.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5312");
const LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-guild-choice-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };

const SIZES = [[1366, 768, false], [393, 676, true], [844, 390, true]] as const;
const now = Date.now(), board = NPC_BY_ID.get("quest-board")!, away = NPC_BY_ID.get("town-buyer")!;
let services = createDurableServices(file);
type Hero = { key: string; id: string; name: string };
const hero = async (name: string, at: { x: number; y: number }): Promise<Hero> => {
  const key = randomUUID(), id = (await services.save.loadOrCreatePlayer(key, name)).playerId;
  await services.save.setLastMap(id, "town-01", { x: at.x, y: at.y + 70 });
  return { key, id, name };
};
const teams: { lead: Hero; mate: Hero }[] = [];
for (const [i] of SIZES.entries()) {
  const lead = await hero(`ChoiceLead${i}`, away), mate = await hero(`ChoiceMate${i}`, board), g = services.save.guilds;
  assert.ok(g.create(lead.id, { name: `Choosers${i}`, description: "ล่าด้วยกันทุกเย็น", emblem: "wolf", color: "#23574a" }, now).ok);
  assert.ok(g.invite(lead.id, mate.id, now).ok);
  assert.ok(g.answer(mate.id, g.membership(lead.id)!.id, true, now).ok);
  teams.push({ lead, mate });
}
await services.save.close();
services = createDurableServices(file);

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team C guild-quest-choice ${new Date().toISOString()}`);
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
  const dialog = page.locator("dialog.gd-window[open]"), box = page.locator(".tboard:not([hidden])");
  const tab = (name: string) => dialog.getByRole("button", { name, exact: true }).click();
  const openBoard = async () => {
    await page.keyboard.press("e");
    await box.waitFor({ state: "visible" });
    await box.locator('[data-side="guild"]').click();
    await page.waitForTimeout(300);
  };
  const number = () => page.evaluate((touch: boolean) => {
    // On phones the menu button adds everything that waits; its title names the guild's part.
    if (touch) return /กิลด์ (\d+)/.exec(document.querySelector<HTMLElement>(".tch-menu")!.title)?.[1] ?? "";
    const e = document.querySelector<HTMLElement>('[data-badge="guild"]');
    return !e || e.hidden ? "" : e.textContent;
  }, touch);
  return { page, shot, openGuild, dialog, box, tab, openBoard, number };
}
try {
  const { room } = await makeRoom(testServer, { slimes: [], spawn: { x: 1500, y: 900 }, arrivalGuardMs: 0 });
  room.autoDispose = false;
  tick = setInterval(() => room.advance(50), 50);
  for (const [i, size] of SIZES.entries()) {
    const tag = `${size[0]}x${size[1]}`, { lead, mate } = teams[i]!;
    const m = await enter(size, mate, `${tag}-member`);
    check(`${tag} member: no number`, (await m.number()) === "", await m.number());
    await m.openGuild();
    await m.page.waitForTimeout(300);
    await m.shot("1-first-page");
    check(`${tag} member: the first page says whom it waits for`, /วันนี้และสัปดาห์นี้ยังไม่ได้รับเควส · รอหัวหน้ากิลด์/.test(await m.dialog.locator(".gd-round").textContent()));
    const line = await m.dialog.locator(".gd-round").boundingBox();
    check(`${tag} member: the reminder is in sight without scrolling`, !!line && line.y + line.height <= size[1], line);
    await m.tab("เควสกิลด์");
    await m.page.waitForTimeout(300);
    await m.shot("2-quests");
    check(`${tag} member: nothing on offer in the window`, (await m.dialog.locator(".gqv-card").count()) === 0 && /ยังไม่ได้รับเควส/.test(await m.dialog.locator(".gqv-list").textContent()));
    await m.dialog.locator(".gd-header button").click();
    await m.openBoard();
    await m.shot("3-board");
    check(`${tag} member: nothing on offer at the board`, (await m.box.locator(".gq-row").count()) === 0);

    const l = await enter(size, lead, `${tag}-leader`);
    await l.page.waitForTimeout(500);
    check(`${tag} leader: number 2`, (await l.number()) === "2", await l.number());
    await l.shot("1-number");
    await l.openGuild();
    await l.tab("เควสกิลด์");
    await l.page.waitForTimeout(300);
    await l.shot("2-quests");
    await l.tab("นำทางไปกระดาน");
    const gap = () => l.page.evaluate(([x, y]: number[]) => { const me = (window as any).__upclass.view().players.find((p: any) => p.self); return me ? Math.round(Math.hypot(me.x - x!, me.y - y!)) : -1; }, [board.x, board.y]);
    const path = [await gap()];
    while (path.length < 60 && (path.at(-1)! < 0 || path.at(-1)! > TALK_RANGE)) { await l.page.waitForTimeout(1000); path.push(await gap()); }
    check(`${tag} leader: the button walks to the board`, path[0]! > TALK_RANGE && path.at(-1)! <= TALK_RANGE, path);
    if (path.at(-1)! > TALK_RANGE) await l.shot("walk-failed");
    await l.page.waitForTimeout(900);
    check(`${tag} leader: the number is gone`, (await l.number()) === "", await l.number());
    await l.openBoard();
    await l.shot("3-board-daily");
    for (const [label, name] of [["รายวัน", "daily"], ["รายสัปดาห์", "weekly"]] as const) {
      await l.box.getByRole("tab", { name: label, exact: true }).click();
      await l.page.waitForTimeout(250);
      check(`${tag} ${name}: five cards`, (await l.box.locator(".gq-row").count()) === 5);
      if (size[1] === 768) check(`${tag} ${name}: all five without scrolling`, await l.box.locator(".gq-list").evaluate((e: HTMLElement) => e.scrollHeight <= e.clientHeight + 1), await l.box.locator(".gq-list").evaluate((e: HTMLElement) => [e.scrollHeight, e.clientHeight]));
      const bad = await faults(l.page, ".tboard:not([hidden])", ".gq-row");
      check(`${tag} ${name}: cards fit`, !bad.length, bad);
      for (let k = 1; k <= 3; k++) {
        await l.box.getByRole("button", { name: /^รับเควส/ }).first().click();
        await l.page.waitForFunction((k: number) => document.querySelector(".gq-rule b")?.textContent === `เลือกแล้ว ${k}/3`, k);
      }
      check(`${tag} ${name}: the other two wait`, (await l.box.getByRole("button", { name: /^เลือกครบแล้ว/ }).count()) === 2);
      const after = await faults(l.page, ".tboard:not([hidden])", ".gq-row");
      check(`${tag} ${name}: taken cards fit`, !after.length, after);
      await l.shot(`4-${name}-full`);
      await l.box.locator(".gq-row").last().scrollIntoViewIfNeeded();
      await l.page.waitForTimeout(200);
      await l.shot(`5-${name}-end`);
    }
    await m.box.getByRole("tab", { name: "รายวัน", exact: true }).click();
    await m.page.waitForFunction(() => document.querySelectorAll(".tboard:not([hidden]) .gq-row").length === 3);
    check(`${tag} member: three cards appear at the open board`, true);
    await m.shot("4-board-after");
    await m.page.keyboard.press("Escape");
    await m.openGuild();
    await m.tab("เควสกิลด์");
    await m.tab("รายสัปดาห์");
    await m.page.waitForTimeout(300);
    check(`${tag} member: three weekly cards in the window`, (await m.dialog.locator(".gqv-card").count()) === 3);
    const own = await faults(m.page, "dialog.gd-window", ".gqv-card");
    check(`${tag} member: cards fit the window`, !own.length, own);
    await m.shot("5-quests-after");
    await l.page.context().close();
    await m.page.context().close();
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
