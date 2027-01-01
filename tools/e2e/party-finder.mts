// (G11.116 แชมป์) ค้นหาปาร์ตี้: สองตัวละครจริงในสองหน้าต่าง กับปาร์ตี้ของคนอื่นที่เปิดรับอยู่ (ต่อเซิร์ฟเวอร์โดยไม่มีจอ)
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5301 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/party-finder.mts --client http://127.0.0.1:5301 --out <folder>
// Throwaway save, always muted. Waits for D:/upclass-tmp/browser.lock.
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type PartyInvitesEvent, type PartySnapshot } from "../../packages/shared/src/index.ts";
import { PARTY } from "../../packages/shared/src/data/party.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { getPartyService } from "../../packages/server/src/party/party-service.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { until } from "../../packages/server/test/rooms/helpers.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5301"), LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-party-finder-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };

// ---------- เซฟทดสอบ ----------
let services = createDurableServices(file);
const people = new Map<string, { key: string; id: string; name: string }>();
const levels: Record<string, number> = { Leader: 24, Guest: 21, WWWWWWWWWWWWWWWW: 50, "ผู้กล้าแสงจันทร์": 12, Mate1: 12, Mate2: 30, Mate3: 27 };
for (const name of Object.keys(levels)) {
  const key = randomUUID(), id = (await services.save.loadOrCreatePlayer(key, name)).playerId;
  await services.save.setLastMap(id, "town-01", { x: 1500, y: 900 });
  people.set(name, { key, id, name });
}
await services.save.close();
const db = new DatabaseSync(file);
for (const [name, level] of Object.entries(levels)) db.prepare("UPDATE players SET level=? WHERE player_id=?").run(level, people.get(name)!.id);
db.close();
services = createDurableServices(file);

// ---------- เซิร์ฟเวอร์และเบราว์เซอร์ ----------
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 500));
writeFileSync(join(LOCK, "who"), `team E party-finder ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const port = await freePort(), server = createServer(services);
await server.listen(port);
const testServer = new ColyseusTestServer(server), browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const party = getPartyService();
let browsed = 0;
const browse = party.browse.bind(party);
party.browse = (...args) => { browsed++; browse(...args); };

/** ล้นหน้าต่าง ตัวหนังสือล้นกล่อง ของทับกัน ปุ่มเล็กกว่า 44 px บนจอสัมผัส */
const faults = (page: any, touch: boolean) => page.evaluate((touch: boolean) => {
  const bad: string[] = [], root = document.querySelector(".pty-stage") as HTMLElement, w = root.getBoundingClientRect();
  const shown = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  if (w.left < -1 || w.right > innerWidth + 1 || w.top < -1 || w.bottom > innerHeight + 1) bad.push(`window ${w.left},${w.top} ${w.right},${w.bottom}`);
  const main = root.querySelector(".pty-main")!.getBoundingClientRect();
  for (const e of root.querySelectorAll<HTMLElement>("*")) {
    const r = e.getBoundingClientRect();
    if (!shown(e) || e.closest(".pty-pic,.pty-confirm,.pty-menu")) continue;
    if (r.right > w.right + 1 || r.left < w.left - 1) bad.push(`sideways ${e.tagName}.${e.className}`);
    if (!touch && e.closest(".pty-right") && r.bottom > main.bottom + 1) bad.push(`below the page ${e.tagName}.${e.className}`);
    if (e.childElementCount === 0 && e.textContent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" && getComputedStyle(e).textOverflow !== "ellipsis") bad.push(`cut "${e.textContent}"`);
    if (touch && e.tagName === "BUTTON" && r.height < 43.5) bad.push(`small button "${e.textContent}" ${Math.round(r.height)}`);
  }
  for (const line of root.querySelectorAll<HTMLElement>(".pty-card,.pty-line,.pty-open-side,.pty-listing,.pty-foot,.pty-right,.pty-head")) {
    const parts = [...line.children].filter(shown);
    parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
      if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) bad.push(`overlap ${a.className || a.tagName}/${b.className || b.tagName}`); }));
  }
  return [...new Set(bad)].slice(0, 10);
}, touch);

async function enter(name: string, width: number, height: number, touch: boolean) {
  const who = people.get(name)!;
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), page = await context.newPage();
  page.setDefaultTimeout(35_000);
  page.on("pageerror", (e: Error) => check(`${width}x${height} ${name} no page error`, false, e.message));
  await page.addInitScript("globalThis.__name = (f) => f");
  await page.addInitScript(({ slot, key }: any) => localStorage.setItem("upclass.playerKey." + slot, key), { slot: name, key: who.key });
  await page.addInitScript(() => setInterval(() => { const naming = (window as any).__upclass?.naming?.(); if (naming?.flow.phase === "editing") naming.submit(); }, 180));
  await page.goto(`${CLIENT}/?port=${port}&slot=${name}&name=${name}&mute=1`, { timeout: 120_000 });
  await page.waitForFunction(() => { const u = (window as any).__upclass; return u?.view?.().status === "connected" && u.view().players.some((x: any) => x.self) && !u.naming?.()?.open; }, null, { timeout: 120_000 });
  await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60_000 });
  const notice = page.locator(".un-window .un-go");
  if (await notice.isVisible()) await notice.click();
  const open = async () => {
    if (touch) await page.locator(".tch-menu").click();
    await page.locator('[data-menu="party"]').first().click();
    await page.locator(".pty-win:not([hidden]) .pty-stage").waitFor();
  };
  await open();
  const win = page.locator(".pty-win");
  return { page, win, open, close: () => context.close(), button: (text: string) => win.getByRole("button", { name: text, exact: true }) };
}

/** ผู้เล่นคนอื่นที่ไม่มีจอ */
async function headless(name: string) {
  const sdk: any = await testServer.sdk.joinOrCreate("town", { playerKey: people.get(name)!.key, name });
  const seen: { party?: PartySnapshot["party"]; invites: PartyInvitesEvent["invites"] } = { invites: [] };
  sdk.onMessage(S2C.party, (m: PartySnapshot) => (seen.party = m.party));
  sdk.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => (seen.invites = m.invites));
  sdk.onMessage("*", () => {});
  const send = (type: string, body: object = {}) => sdk.send(type, { requestId: randomUUID(), ...body });
  return { send, seen };
}

try {
  for (const [name, listing] of [["WWWWWWWWWWWWWWWW", "open"], ["ผู้กล้าแสงจันทร์", "ask"]] as const) {
    const p = await headless(name);
    p.send(C2S.partyCreate);
    await until(() => !!p.seen.party, "party of another player");
    p.send(C2S.partyRules, { exp: "killer", loot: "first-come", rulesVersion: 1 });
    p.send(C2S.partyListing, { listing });
  }
  const mates = await Promise.all(["Mate1", "Mate2", "Mate3"].map((n) => headless(n)));

  for (const [width, height, touch] of [[1366, 768, false], [844, 390, true], [390, 844, true], [360, 780, true]] as const) {
    const tag = `${width}x${height}`;
    const fits = async (what: string, page: any) => { await page.waitForTimeout(300); await page.screenshot({ path: join(out, `${tag}-${what}.png`) }); const bad = await faults(page, touch); check(`${tag} ${what} fits`, !bad.length, bad); };
    const [a, b] = await Promise.all([enter("Leader", width, height, touch), enter("Guest", width, height, touch)]);
    const row = (name: string) => b.win.locator(".pty-open", { has: b.page.locator(".pty-line b", { hasText: name }) });
    await row("WWWW").waitFor();
    check(`${tag} two open parties, the leader has none yet`, (await b.win.locator(".pty-open").count()) === 2);
    await a.button("ตั้งปาร์ตี้").click();
    await a.button("ปิด").first().waitFor();
    await a.win.locator('.pty-listing button[aria-pressed="true"]', { hasText: "ปิด" }).waitFor();
    await b.page.waitForTimeout(PARTY.browseMs + 800);
    check(`${tag} a new party is not listed by itself`, (await row("Leader").count()) === 0);

    await a.button("ต้องกดรับก่อน").click();
    await row("Leader").waitFor();
    check(`${tag} a party of one shows no member levels`, !(await row("Leader").innerText()).includes("สมาชิก"));
    check(`${tag} warns about far levels only`, (await row("ผู้กล้า").innerText()).includes("60%") && (await row("WWWW").innerText()).includes("ไม่ได้ EXP") && !(await row("Leader").innerText()).includes("ห่าง"));
    await fits("finder", b.page);
    await row("Leader").getByRole("button", { name: "ขอเข้าร่วม" }).click();
    await row("Leader").getByRole("button", { name: "รอหัวหน้ากดรับ" }).waitFor();
    await fits("waiting", b.page);
    const card = a.page.locator(".pty-invite-card:not([hidden])");
    await card.waitFor();
    await a.page.screenshot({ path: join(out, `${tag}-leader-card.png`) });
    await card.getByRole("button", { name: "รับเข้าปาร์ตี้" }).click();
    await b.win.locator(".pty-card.self").waitFor();
    check(`${tag} let in by the leader`, party.partyIdOf(people.get("Guest")!.id) === party.partyIdOf(people.get("Leader")!.id));
    check(`${tag} a member sees the choice but cannot change it`, await b.button("เปิดรับเลย").isDisabled());

    await a.button("เปิดรับเลย").click();
    await a.win.locator('.pty-listing button[aria-pressed="true"]', { hasText: "เปิดรับเลย" }).waitFor();
    for (const m of mates) m.send(C2S.partyAsk, { partyId: party.partyIdOf(people.get("Leader")!.id) });
    await a.page.waitForFunction(() => document.querySelectorAll(".pty-win .pty-card").length === 5);
    await fits("leader-five", a.page);
    await a.win.locator(".pty-rules").scrollIntoViewIfNeeded();
    await fits("leader-choice", a.page);
    await fits("member-five", b.page);
    await b.win.locator(".pty-rules").scrollIntoViewIfNeeded();
    await fits("member-choice", b.page);
    for (const m of mates.slice(0, 2)) m.send(C2S.partyLeave);

    await b.button("ออกจากปาร์ตี้").click();
    await b.button("ยืนยัน").click();
    await row("Leader").waitFor();
    // รายชื่อที่ได้ครั้งแรกอาจมาก่อนที่คนอื่นออกครบ รอบถัดไปต้องตรง
    await row("Leader").filter({ hasText: "สมาชิก Lv. 24–27" }).waitFor({ timeout: PARTY.browseMs * 3 });
    check(`${tag} a party of two shows its member levels`, true);
    await fits("finder-open", b.page);
    await row("Leader").getByRole("button", { name: "เข้าร่วมเลย" }).click();
    await b.win.locator(".pty-card.self").waitFor();
    check(`${tag} joined at once, no card for the leader`, (await card.count()) === 0);
    const notices = (await b.page.locator("body").innerText()).includes("รอหัวหน้ากดรับ");
    check(`${tag} no "wait for the leader" after joining at once`, !notices);

    mates[2]!.send(C2S.partyLeave);
    // ปิดหน้าต่าง = ไม่ขอรายชื่ออีก
    await b.button("ออกจากปาร์ตี้").click();
    await b.button("ยืนยัน").click();
    await row("Leader").waitFor();
    await a.button("ออกจากปาร์ตี้").click();
    await a.button("ยืนยัน").click();
    await a.win.locator(".pty-open").first().waitFor();
    for (const p of [a, b]) await p.win.locator(".pty-close").click();
    await b.page.waitForTimeout(400);
    const before = browsed;
    await b.page.waitForTimeout(PARTY.browseMs + 1_000);
    check(`${tag} a closed window asks for nothing`, browsed === before, browsed - before);
    await Promise.all([a.close(), b.close()]);
  }
} catch (e) {
  check("the run reached its end", false, e);
} finally {
  await browser.close();
  await testServer.shutdown();
  await services.save.close();
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
