// (G1.47 G1.48 แชมป์ ทีม C 1 ม.ค. 2027) ปุ่มตรวจสอบชื่อ และการบังคับตั้งชื่อใหม่ · บัญชีจริงในเซฟทิ้ง 3 ขนาดจอ Chrome จริง
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/name-check.mts [--client http://127.0.0.1:5312] [--out <folder>] [--size 393]
// เซิร์ฟเวอร์ที่ยังไม่มี check-name (ก่อน G1.46) = ใช้คำตอบจำลองตามข้อตกลง และบอกไว้ในผล
// Generated names and accounts only, always muted. Holds D:/upclass-tmp/browser.lock only while the pages run.
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ServerError } from "colyseus";
import { createServer } from "../../packages/server/src/app.ts";
import { Accounts } from "../../packages/server/src/auth/accounts.ts";
import { CharacterEntry } from "../../packages/server/src/auth/character-entry.ts";
import { cookieName } from "../../packages/server/src/auth/cookie.ts";
import { accountSetup } from "../../packages/server/src/auth/setup.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5312"), ONLY = opt("size", "");
const LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-name-check-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };
const SIZES = ([[1366, 768, false], [393, 676, true], [844, 390, true]] as const).filter((s) => !ONLY || String(s[0]) === ONLY);
/** คำที่ตัวกรองของเซิร์ฟเวอร์ไม่ให้ใช้ แต่หน้าเกมไม่รู้ (คำห้ามไม่ถูกส่งลงมา) */
const BAD = "Shit";

setNoviceMode(true);
const services = createDurableServices(file);
const accounts = new Accounts(file, Date.now, { derive: async (p, s) => createHash("sha512").update(s + p).digest() });
const setup: any = accountSetup({}, accounts, CLIENT, false, new CharacterEntry(accounts, services.save));
const port = await freePort(), api = `http://127.0.0.1:${port}/account-api/`;
const post = async (token: string, path: string, body: unknown) => {
  const res = await fetch(api + path, { method: "POST", headers: { Origin: CLIENT, "Content-Type": "application/json", Cookie: `${cookieName}=${token}` }, body: JSON.stringify(body) });
  return { status: res.status, body: (await res.json()) as any };
};
/** โหมดจำลอง: ตัวที่ยังต้องตั้งชื่อใหม่ (โทเคนบัญชี) */
const flagged = new Set<string>();
let stub = false;
const admit = setup.seatGate.admit;
setup.seatGate.admit = (method: string, options: any) => {
  if (stub && flagged.size && options?.accountSlot === "extra") throw new ServerError(4214, "ต้องตั้งชื่อใหม่ก่อนเข้าเกม");
  return admit(method, options);
};
await createServer(services, setup).listen(port);

const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout=5000");
type Team = { token: string; good: string; old: string; fresh: string; made: string };
async function team(i: number): Promise<Team> {
  const { token } = await accounts.register(`namecheck${i}`, randomUUID());
  const who = { token, good: `Goodone${i}`, old: `${BAD}${i}`, fresh: `Renamed${i}`, made: `Created${i}` };
  for (const [slot, name] of [["main", who.good], ["extra", `Before${i}`]] as const) {
    const r = await post(token, "create-character", { slot, name, appearance: "F01:3:0" });
    if (!r.body.ok) throw new Error(`create ${name}: ${JSON.stringify(r)}`);
  }
  // ตัวละครเก่าที่ตั้งชื่อนี้ไว้ก่อนตัวกรองใหม่
  db.prepare("UPDATE players SET name=?,name_key=?,level=7 WHERE name=?").run(who.old, who.old.toLowerCase(), `Before${i}`);
  return who;
}
const teams = await Promise.all(SIZES.map((_, i) => team(i)));
stub = (await post(teams[0]!.token, "check-name", { name: "Somebody" })).status === 404;
console.log(stub ? "คำตอบจำลอง: เซิร์ฟเวอร์นี้ยังไม่มี check-name" : "เซิร์ฟเวอร์จริง: check-name rename-character และ mustRename");
const level = (name: string) => (db.prepare("SELECT level FROM players WHERE name=?").get(name) as { level: number } | undefined)?.level;

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team C name-check ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });

async function play(size: (typeof SIZES)[number], who: Team) {
  const [width, height, touch] = size, tag = `${width}x${height}`;
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  await ctx.addCookies([{ name: cookieName, value: who.token, url: `http://127.0.0.1:${port}` }]);
  const page = await ctx.newPage();
  page.setDefaultTimeout(40_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  await page.addInitScript("globalThis.__name = (f) => f"); // tsx names inner functions
  flagged.clear();
  if (stub) {
    flagged.add(who.token);
    const marked = async () => {
      const { slots } = (await post(who.token, "characters", {})).body;
      if (flagged.size) slots.find((s: any) => s.slot === "extra").character.mustRename = true;
      return slots;
    };
    const problem = (name: string) => name.toLowerCase().startsWith(BAD.toLowerCase()) ? "not-allowed" : level(name) !== undefined ? "taken" : undefined;
    await page.route(/\/account-api\/(check-name|characters|rename-character)$/, async (r: any) => {
      const path = new URL(r.request().url()).pathname.split("/").pop(), headers = { "Access-Control-Allow-Origin": CLIENT, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "Content-Type" };
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers });
      if (path === "characters") return r.fulfill({ headers, json: { slots: await marked() } });
      const { name } = r.request().postDataJSON(), reason = problem(name);
      if (reason) return r.fulfill({ headers, json: { ok: false, reason } });
      if (path === "rename-character") {
        db.prepare("UPDATE players SET name=?,name_key=? WHERE name=?").run(name, name.toLowerCase(), who.old);
        flagged.clear();
        return r.fulfill({ headers, json: { ok: true, name, slots: await marked() } });
      }
      return r.fulfill({ headers, json: { ok: true, name } });
    });
  }
  const shot = (name: string) => page.screenshot({ path: join(out, `${tag}-${name}.png`) });
  const text = async (q: string) => ((await page.locator(q).first().textContent()) ?? "").trim();
  const said = (q: string, want: string) => page.waitForFunction(([q, want]: string[]) => document.querySelector(q!)?.textContent === want, [q, want]).then(() => true, () => false);
  /** ปุ่มที่ใช้ได้ครบ: อยู่ในจอ ไม่มีชิ้นอื่นทับ จอสัมผัสสูงอย่างน้อย 44 */
  const reach = (...qs: string[]) => page.evaluate(([qs, touch]: [string[], boolean]) => qs.flatMap((q) => {
    const e = document.querySelector<HTMLElement>(q);
    if (!e) return [`ไม่พบ ${q}`];
    const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2), bad: string[] = [];
    if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push(`${q} นอกจอ ${[r.x, r.y, r.width, r.height].map(Math.round)}`);
    if (top !== e && !e.contains(top)) bad.push(`${q} ถูกทับด้วย ${top?.className || top?.tagName}`);
    if (touch && r.height < 43.5) bad.push(`${q} สูง ${r.height}`);
    return bad;
  }), [qs, touch]);
  const reachable = async (what: string, ...qs: string[]) => { const bad = await reach(...qs); check(`${tag} ${what}`, bad.length === 0, bad); };
  const inGame = async (name: string) => {
    await page.waitForFunction((name: string) => { const u = (window as any).__upclass; return u?.view?.().status === "connected" && u.view().players.some((x: any) => x.self && x.name === name); }, name, { timeout: 120_000 });
    await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60_000 });
  };
  const keyboard = async (up: boolean) => { await page.setViewportSize({ width, height: up ? height - (width < height ? 280 : 205) : height }); await page.waitForTimeout(400); };
  const select = `${CLIENT}/characters.html?port=${port}&mute=1`;

  // 1) เข้าเกมตรง ๆ ด้วยตัวที่ต้องตั้งชื่อใหม่ → กลับหน้าเลือกตัวละคร กล่องเปิดให้เอง
  await page.goto(`${CLIENT}/?entry=1&slot=extra&port=${port}&mute=1`, { timeout: 120_000 });
  await page.locator(".stage-rename[open]").waitFor({ timeout: 90_000 });
  check(`${tag} a refused join returns to the character page`, new URL(page.url()).pathname === "/characters.html", page.url());
  check(`${tag} the box names the right character`, (await text(".stage-rename .stage-delete-who strong")) === who.old);
  await shot("rename");
  await reachable("rename box buttons", ".stage-rename .name-check", ".stage-rename .stage-delete-cancel", ".stage-rename-confirm");

  // 2) ไม่ตั้ง: ปิดได้ ตัวละครยังอยู่ ป้ายขึ้นเฉพาะตัวนั้น เข้าเกมไม่ได้
  await page.keyboard.press("Escape");
  check(`${tag} Esc closes the box`, (await page.locator(".stage-rename[open]").count()) === 0);
  await page.waitForTimeout(1500);
  await shot("select");
  check(`${tag} the slot still shows the character and the badge`, (await text('[data-slot="extra"] .stage-must')) === "ต้องตั้งชื่อใหม่" && (await text('[data-slot="extra"] .stage-name')).includes(who.old) && (await text('[data-slot="main"] .stage-must')) === "");
  check(`${tag} sign out stays available`, await page.locator(".stage-logout").isEnabled());
  await page.locator(".stage-enter").click();
  await page.locator(".stage-rename[open]").waitFor();

  // 3) ตรวจชื่อ ตั้งซ้ำ แล้วตั้งสำเร็จ
  const field = page.locator("#stage-rename-name"), line = "#stage-rename-check";
  await field.fill(who.good);
  await page.locator(".stage-rename .name-check").click();
  check(`${tag} taken name`, await said(line, "มีคนใช้ชื่อนี้แล้ว"), await text(line));
  await field.press("End");
  await field.type("x");
  check(`${tag} editing clears the old result`, (await text(line)) === "");
  await field.fill(`${BAD}9`);
  await page.locator(".stage-rename .name-check").click();
  check(`${tag} unsuitable name`, await said(line, "ชื่อนี้ไม่เหมาะสม กรุณาใช้ชื่ออื่น"), await text(line));
  await field.fill(who.good);
  await page.keyboard.press("Enter");
  check(`${tag} confirming a taken name keeps the box and says why`, await said("#stage-rename-error", "มีคนใช้ชื่อนี้แล้ว"), await text("#stage-rename-error"));
  await field.fill(who.fresh);
  await page.locator(".stage-rename .name-check").click();
  check(`${tag} free name`, await said(line, "ใช้ชื่อนี้ได้"), await text(line));
  if (touch) {
    await keyboard(true);
    await shot("rename-keyboard");
    await reachable("rename box with the keyboard up", "#stage-rename-name", ".stage-rename .name-check", ".stage-rename-confirm");
    await keyboard(false);
  }
  await shot("rename-ok");
  await page.locator(".stage-rename-confirm").click();
  await inGame(who.fresh);
  check(`${tag} renamed and straight into the game, level kept`, level(who.fresh) === 7 && level(who.old) === undefined, level(who.fresh));

  // 4) การ์ดเปลี่ยนชื่อในเกมมีปุ่มเดียวกัน
  await page.evaluate(() => (window as any).__upclass.naming().remake.start());
  await page.locator(".rm-root .name-check").waitFor();
  await page.locator("#rm-input").fill(who.good);
  await page.locator(".rm-root .name-check").click();
  check(`${tag} card: taken name`, await said("#rm-check", "มีคนใช้ชื่อนี้แล้ว"), await text("#rm-check"));
  await page.waitForTimeout(1200);
  await shot("card");
  await reachable("card buttons", "#rm-input", ".rm-root .name-check", ".rm-root .nm-submit", ".rm-root .rm-close");
  await page.locator("#rm-input").fill(`Another${width}`);
  check(`${tag} card: editing clears`, (await text("#rm-check")) === "");
  await page.locator(".rm-root .name-check").click();
  check(`${tag} card: free name`, await said("#rm-check", "ใช้ชื่อนี้ได้"), await text("#rm-check"));

  // 5) ชื่อถูกตัดสินว่าไม่เหมาะสมระหว่างเล่นอยู่: รีเฟรช (ต่อห้องเดิม) แล้วกลับหน้าเลือกตัวละครพร้อมกล่อง ไม่ค้างหน้าโหลด
  if (!stub) {
    db.prepare("UPDATE players SET name=?,name_key=? WHERE name=?").run(who.old, who.old.toLowerCase(), who.fresh);
    await page.reload();
    const back = await page.locator(".stage-rename[open]").waitFor({ timeout: 90_000 }).then(() => true, () => false);
    check(`${tag} flagged while playing: a refresh leads to the box`, back, page.url());
  }

  // 6) สร้างตัวละครใหม่
  await page.goto(select);
  await page.locator('[data-slot="third"]').click();
  await page.locator(".nm-root .name-check").waitFor();
  const name = page.locator("#nm-input");
  await name.fill(who.good);
  await page.locator(".nm-root .name-check").click();
  check(`${tag} creator: taken name`, await said("#nm-check", "มีคนใช้ชื่อนี้แล้ว"), await text("#nm-check"));
  await name.fill(`${who.good}y`);
  check(`${tag} creator: editing clears`, (await text("#nm-check")) === "");
  await name.fill(`${BAD}${width}`);
  await page.locator(".nm-submit").click();
  check(`${tag} creating without checking still says why`, await said("#nm-error", "ชื่อนี้ไม่เหมาะสม กรุณาใช้ชื่ออื่น"), await text("#nm-error"));
  await name.fill(who.made);
  await page.locator(".nm-root .name-check").click();
  check(`${tag} creator: free name`, await said("#nm-check", "ใช้ชื่อนี้ได้"), await text("#nm-check"));
  await page.waitForTimeout(1500);
  await shot("create");
  await reachable("creator buttons", "#nm-input", ".nm-root .name-check", ".nm-roll", ".nm-submit", ".stage-creator-back");
  if (touch) {
    await keyboard(true);
    await shot("create-keyboard");
    await reachable("creator with the keyboard up", "#nm-input", ".nm-root .name-check", ".nm-submit");
    await keyboard(false);
  }
  await name.focus();
  await page.keyboard.press("Enter");
  await inGame(who.made);
  check(`${tag} Enter creates and enters`, level(who.made) !== undefined);
  await ctx.close();
}
try {
  for (const [i, size] of SIZES.entries()) {
    try { await play(size, teams[i]!); } catch (err) { check(`${size[0]} finished`, false, (err as Error).message.split("\n").slice(0, 4).join(" | ")); }
  }
} finally {
  await browser.close();
  rmSync(LOCK, { recursive: true, force: true });
}
console.log(failed ? `ไม่ผ่าน ${failed} ข้อ` : "ผ่านทุกข้อ", out);
process.exit(failed ? 1 : 0);
