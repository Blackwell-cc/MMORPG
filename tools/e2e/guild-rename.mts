// (G11.127 แชมป์ 1 ม.ค. 2027) กิลด์ที่ชื่อไม่เหมาะสม: ทุกคนเห็นคำแทนชื่อ หัวหน้าเหลือหน้าตั้งชื่อใหม่ ตั้งแล้วกลับเป็นปกติ · เบราว์เซอร์จริง 3 ขนาดจอ
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5290 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/guild-rename.mts [--client http://127.0.0.1:5290] [--out <folder>]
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
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom } from "../../packages/server/test/rooms/helpers.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5290"), LOCK = "D:/upclass-tmp/browser.lock", WAITING = "รอตั้งชื่อใหม่";
const temp = mkdtempSync(join(tmpdir(), "upclass-guild-rename-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };
const SIZES = [[1366, 768, false], [393, 676, true], [844, 390, true]] as const, now = Date.now();

let services = createDurableServices(file);
type Hero = { key: string; id: string; name: string };
const hero = async (name: string): Promise<Hero> => {
  const key = randomUUID(), id = (await services.save.loadOrCreatePlayer(key, name)).playerId;
  await services.save.setLastMap(id, "town-01", { x: 1500, y: 900 });
  return { key, id, name };
};
const teams: { lead: Hero; memb: Hero }[] = [], g = services.save.guilds;
for (const [i] of SIZES.entries()) {
  const lead = await hero(`NameLead${i}`), memb = await hero(`NameMemb${i}`);
  assert.ok(g.create(lead.id, { name: `Plain${i}`, description: "", emblem: "wolf", color: "#23574a" }, now).ok);
  assert.ok(g.invite(lead.id, memb.id, now).ok);
  assert.ok(g.answer(memb.id, g.membership(lead.id)!.id, true, now).ok);
  teams.push({ lead, memb });
}
await services.save.close();
const db = new DatabaseSync(file); // as if made before the name rules knew the word
db.exec("UPDATE guilds SET name='เกมกาก'||substr(name,6), name_key='old'||substr(name,6), level=3, exp=250");
db.close();
services = createDurableServices(file);

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `lead guild-rename ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const port = await freePort(), server = createServer(services);
await server.listen(port);
const testServer = new ColyseusTestServer(server);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
let tick: ReturnType<typeof setInterval> | undefined;
async function enter([width, height, touch]: (typeof SIZES)[number], who: Hero, tag: string) {
  const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })).newPage();
  page.setDefaultTimeout(35_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  await page.addInitScript("globalThis.__name = (f) => f");
  await page.addInitScript(({ slot, key }: any) => localStorage.setItem("upclass.playerKey." + slot, key), { slot: who.name, key: who.key });
  await page.addInitScript(() => setInterval(() => { const naming = (window as any).__upclass?.naming?.(); if (naming?.flow.phase === "editing") naming.submit(); }, 180));
  await page.goto(`${CLIENT}/?port=${port}&slot=${who.name}&name=${who.name}&mute=1`, { timeout: 120_000 });
  await page.waitForFunction(() => { const u = (window as any).__upclass; return u?.view?.().status === "connected" && u.view().players.some((x: any) => x.self) && !u.naming?.()?.open; }, null, { timeout: 120_000 });
  await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60_000 });
  const notice = page.locator(".un-window .un-go");
  if (await notice.isVisible()) await notice.click();
  const dialog = page.locator("dialog.gd-window[open]");
  return {
    page, dialog,
    tagOver: () => page.evaluate(() => { const { state, sessionId } = (window as any).__upclass.link; return state.players.get(sessionId).guild as string; }),
    shot: (name: string) => page.screenshot({ path: join(out, `${tag}-${name}.png`) }),
    openGuild: async () => {
      if (touch) await page.locator(".tch-menu").click();
      await page.locator('[data-menu="guild"]').click();
      await dialog.waitFor({ state: "visible" });
      await page.waitForTimeout(300);
    },
    close: () => page.context().close(),
  };
}
try {
  const { room } = await makeRoom(testServer, { slimes: [], spawn: { x: 1500, y: 900 }, arrivalGuardMs: 0 });
  room.autoDispose = false;
  tick = setInterval(() => room.advance(50), 50);
  for (const [i, size] of SIZES.entries()) {
    const tag = `${size[0]}x${size[1]}`, [width, height, touch] = size, { lead, memb } = teams[i]!;
    const m = await enter(size, memb, `${tag}-member`);
    check(`${tag} member: the tag over the head hides the name`, (await m.tagOver()) === WAITING, await m.tagOver());
    await m.openGuild();
    const seen = await m.dialog.textContent();
    check(`${tag} member: sees that the leader has to choose a name`, seen.includes(WAITING) && seen.includes("รอหัวหน้ากิลด์ตั้งชื่อใหม่") && !seen.includes("กาก"), seen.slice(0, 200));
    check(`${tag} member: has the usual pages and no name box`, (await m.dialog.locator(".gd-tabs").count()) === 1 && (await m.dialog.locator(".gd-rename").count()) === 0);
    await m.shot("1-waiting");

    const l = await enter(size, lead, `${tag}-leader`);
    await l.openGuild();
    const box = l.dialog.locator(".gd-rename"), field = box.locator("input"), go = box.getByRole("button", { name: "ยืนยันชื่อใหม่" });
    check(`${tag} leader: only the name page`, (await box.count()) === 1 && (await l.dialog.locator(".gd-tabs").count()) === 0);
    check(`${tag} leader: nothing to send yet`, await go.isDisabled());
    for (const [what, part] of [["field", field], ["button", go]] as const) {
      const r = await part.boundingBox();
      check(`${tag} leader: the ${what} is in sight${touch ? " and big enough to tap" : ""}`, !!r && r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height && (!touch || r.height >= 43.5), r);
    }
    await l.shot("2-name-page");
    await field.fill("เกมห่วย");
    await go.click();
    await l.dialog.getByText("ชื่อนี้ไม่เหมาะสม", { exact: false }).last().waitFor();
    check(`${tag} leader: a refused name stays in the box`, (await field.inputValue()) === "เกมห่วย");
    const said = await box.locator(".gd-name-said").boundingBox();
    check(`${tag} leader: the reason is in sight under the box`, !!said && said.y >= 0 && said.y + said.height <= height, said);
    const press = await go.boundingBox();
    check(`${tag} leader: and so is the button, without scrolling`, !!press && press.y >= 0 && press.y + press.height <= height, press);
    await l.shot("3-refused");
    const fresh = `สายลมเหนือ${i}`;
    await field.fill(fresh);
    if (touch) await go.click(); else await field.press("Enter");
    await l.dialog.locator(".gd-tabs").waitFor();
    check(`${tag} leader: the window is back with the new name`, (await l.dialog.locator(".gd-hero h2").textContent()) === fresh && (await box.count()) === 0);
    check(`${tag} leader: level and members are as before`, /กิลด์ Lv\. 3 · สมาชิก 2/.test(await l.dialog.locator(".gd-level").textContent()), await l.dialog.locator(".gd-level").textContent());
    await l.shot("4-done");
    await m.dialog.locator(".gd-hero h2", { hasText: fresh }).waitFor();
    check(`${tag} member: the open window follows, the line is gone`, (await m.dialog.locator(".gov-rename").count()) === 0);
    await m.page.waitForFunction((name: string) => [...(window as any).__upclass.link.state.players.values()].filter((p: any) => p.guild === name).length === 2, fresh);
    check(`${tag} both tags over the heads have the new name`, true);
    await m.close();
    await l.close();
  }
} catch (e) {
  check("run", false, (e as Error).stack);
} finally {
  clearInterval(tick);
  await browser.close();
  await testServer.shutdown().catch(() => {});
}
console.log(failed ? `${failed} FAILED` : "ผ่านทุกข้อ", out);
process.exit(failed ? 1 : 0);
