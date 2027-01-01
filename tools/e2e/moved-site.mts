// (G17.72 แชมป์ 1 ม.ค. 2027) ลิงก์เดิมของเกมพาไปชื่อใหม่: เกมแบบออนไลน์จริง (โหมดจริง https สองชื่อ รหัสเชิญ) ใน Chrome
//   (packages/client) UPCLASS_LINK_PUBLIC=1 node ../../node_modules/vite/bin/vite.js build --emptyOutDir
//   แล้วประทับรุ่นด้วย stampPages("packages/client/dist", "<รุ่น>") จาก tools/beta-client-build.mjs (ไม่ประทับ = ป้ายใหญ่ไม่ขึ้น)
//   node --import tsx tools/e2e/moved-site.mts [--dist <dist>] [--out <folder>] [--port 2905]
// https://localhost = ชื่อเดิม · https://127.0.0.1 = ชื่อใหม่ (คุกกี้และที่เก็บแยกกันเหมือนสองเว็บ) · เซฟชั่วคราว ผู้เล่นที่สร้างเอง ปิดเสียงเสมอ
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, openSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { GRAND_NEWS, UPDATE_NEWS } from "../../packages/shared/src/update-news.ts";
import { httpsFront } from "./local-tls.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const REPO = fileURLToPath(new URL("../..", import.meta.url)), PORT = Number(opt("port", "2905")), DIST = opt("dist", join(REPO, "packages/client/dist"));
const temp = mkdtempSync(join(tmpdir(), "upclass-moved-")), out = opt("out", join(temp, "shots")), LOCK = "D:/upclass-tmp/browser.lock";
mkdirSync(out, { recursive: true });
const INVITE = "TEST-2345-ABCD", PASS = "a long made up passphrase";
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const front = httpsFront(PORT), tlsPort: number = await front.listen(0), OLD = `https://localhost:${tlsPort}`, NEW = `https://127.0.0.1:${tlsPort}`;
let server: ChildProcess | undefined;
async function serve(settings: Record<string, string>) {
  if (server) { server.kill(); await new Promise((r) => server!.once("exit", r)); await sleep(500); }
  const env: NodeJS.ProcessEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("UPCLASS_") && k !== "PORT"));
  writeFileSync(join(temp, "empty.env"), "");
  Object.assign(env, { UPCLASS_ENV_FILE: join(temp, "empty.env"), PORT: String(PORT), UPCLASS_HOST: "127.0.0.1", UPCLASS_SAVE_FILE: join(temp, "save.sqlite"), UPCLASS_CLIENT_DIST: DIST, UPCLASS_INVITE_CODES: INVITE,
    UPCLASS_BACKUP_EVERY_HOURS: "0", UPCLASS_LOG_DIR: temp, UPCLASS_VERSION: "moved-site", UPCLASS_ACCOUNTS: "1", UPCLASS_NOVICE_ENTRY: "1", UPCLASS_TUTORIAL: "1", ...settings });
  const log = openSync(join(temp, "server.txt"), "a");
  // --serve: เซิร์ฟเวอร์ในโปรเซสเดียว ปิดด้วย pid นี้ได้ตรง ๆ
  server = spawn(process.execPath, [join(REPO, "tools/beta-start.mjs"), "--serve"], { cwd: REPO, env, stdio: ["ignore", log, log] });
  for (let t = Date.now(); !(await fetch(`http://127.0.0.1:${PORT}/health`).then((r) => r.ok, () => false)); await sleep(300)) if (Date.now() - t > 60_000 || server.exitCode !== null) throw new Error("server did not start: " + join(temp, "server.txt"));
}
process.on("exit", () => { server?.kill(); rmSync(LOCK, { recursive: true, force: true }); });

await serve({ UPCLASS_PUBLIC_ORIGIN: OLD, UPCLASS_ACCOUNT_ORIGIN: OLD });
while (true) { try { mkdirSync(LOCK); break; } catch { await sleep(1000); } }
writeFileSync(join(LOCK, "who"), `lead moved-site ${new Date().toISOString()}`);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
const where = (p: any) => { const u = new URL(p.url()); return u.origin === NEW ? "new " + u.pathname + u.hash : u.origin === OLD ? "old " + u.pathname + u.hash : p.url(); };
const run = async ([width, height, touch]: readonly [number, number, boolean], i: number) => {
  const tag = `${width}x${height}`, context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, ignoreHTTPSErrors: true });
  await context.addInitScript("try{localStorage.setItem('upclass.mute','1')}catch{}");
  const page = await context.newPage();
  page.setDefaultTimeout(60_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  const inGame = async (p: any) => { await p.waitForFunction(() => /entry=1/.test(location.search), undefined, { timeout: 60_000 }); await p.locator("canvas").first().waitFor({ state: "visible", timeout: 90_000 }); await p.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 90_000 }); };
  return { tag, context, page, inGame, name: `Mover${i}`, user: `mover_${i}` };
};
const SIZES = [[1366, 768, false], [393, 676, true]] as const;
const players = await Promise.all(SIZES.map(run));

// 1) แบบวันนี้: สมัคร ใส่รหัสเชิญ สร้างตัวละคร และเล่นบนลิงก์เดิม
await Promise.all(players.map(async ({ tag, page, inGame, name, user }) => {
  await page.goto(OLD + "/");
  check(`${tag} the front page asks to sign in, with the short name`, new URL(page.url()).pathname === "/login", page.url());
  await page.locator("#register").click();
  await page.locator("#username").fill(user); await page.locator("#password").fill(PASS); await page.locator("#confirm").fill(PASS);
  await page.locator("#submit").click();
  await page.waitForURL("**/characters");
  await page.locator(".stage-enter").click();
  await page.locator("#nm-input").fill(name);
  await page.locator(".nm-submit").click();
  const code = page.locator("#bg-input");
  await code.waitFor();
  await code.fill(INVITE);
  await page.locator(".bg-submit").click();
  await inGame(page);
  check(`${tag} playing on the old link; the tab says only the game's name`, (await page.title()) === "UPCLASS Online", await page.title());
}));

// 2) เปิดรุ่นที่ย้ายชื่อแล้ว: แท็บที่เล่นค้างกลับเข้าเกมเองได้ผ่านชื่อเดิม
// (G17.73) เหมือนผู้เล่นจริง: บัญชีที่ยังไม่อ่านเรื่องชื่อเว็บใหม่
const older = UPDATE_NEWS[UPDATE_NEWS.findIndex((n) => n.id === GRAND_NEWS) + 1]!.id;
const settings = (run: (db: DatabaseSync) => number) => { const db = new DatabaseSync(join(temp, "save.sqlite")); db.exec("PRAGMA busy_timeout=5000"); try { return run(db); } finally { db.close(); } };
for (let t = Date.now(); Date.now() - t < 20_000 && settings((db) => (db.prepare("SELECT count(*) n FROM account_settings WHERE name='newsRead'").get() as { n: number }).n) < players.length; ) await sleep(500);
check("the save keeps what each account has read", settings((db) => Number(db.prepare("UPDATE account_settings SET value=? WHERE name='newsRead'").run(JSON.stringify(older)).changes)) === players.length);
const joins = async () => ((await (await fetch(`http://127.0.0.1:${PORT}/health`)).json()) as { players: number }).players;
await serve({ UPCLASS_PUBLIC_ORIGIN: NEW, UPCLASS_ACCOUNT_ORIGIN: NEW, UPCLASS_MOVED_FROM: OLD });
// (G17.75) ทุกคนที่เข้าเกมหลังวันย้ายถือว่าเห็นป้ายแล้ว · ลบออกเพื่อลองเป็นคนที่เพิ่งกลับมา
check("everyone who came in since the move counts as having seen the sign", settings((db) => Number(db.prepare("DELETE FROM account_settings WHERE name='signSeen'").run().changes)) === players.length);
let back = 0;
for (let t = Date.now(); Date.now() - t < 45_000 && (back = await joins()) < players.length; ) await sleep(500);
check("open tabs on the old link come back into the game by themselves", back === players.length, back);

// 3) รีเฟรชลิงก์เดิม → ชื่อใหม่ ยังอยู่ในบัญชี รหัสเชิญยังจำ ที่อยู่ไม่มีใบผ่านทาง แล้วเข้าเกมได้
await Promise.all(players.map(async ({ tag, context, page, inGame, name }) => {
  await page.goto(OLD + "/", { waitUntil: "commit" });
  await page.waitForURL((u: URL) => u.origin === NEW && u.pathname === "/characters");
  check(`${tag} the old link ends at the new name's character page, already signed in`, where(page) === "new /characters", where(page));
  await page.locator(".stage-enter:not([disabled])").waitFor();
  check(`${tag} the same character is there`, (await page.locator("body").innerText()).includes(name));
  await page.screenshot({ path: join(out, `${tag}-characters.png`) });
  await page.locator(".stage-enter").click();
  await inGame(page);
  check(`${tag} in the game at the new name, no invite code asked`, new URL(page.url()).origin === NEW && (await page.locator("#bg-input").count()) === 0, page.url());
  // (G17.73) ป้ายใหญ่ชื่อเว็บใหม่: ขึ้นเอง บอกชื่อเว็บนี้ ปุ่มอยู่ในจอ ปิดแล้วไม่กลับมา
  const sign = page.locator(".gn-root:not([hidden])");
  await sign.waitFor({ timeout: 30_000 });
  await page.waitForTimeout(3000);
  check(`${tag} the big sign shows this site's name`, (await page.locator(".gn-name").textContent()) === new URL(NEW).host);
  await page.screenshot({ path: join(out, `${tag}-sign.png`) });
  const flags = (await page.evaluate("[...document.querySelectorAll('.gn-flag')].map((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return [s.display, s.opacity, s.transform, s.backgroundImage.slice(-30), Math.round(r.width), Math.round(r.height)].join(' '); })")) as string[];
  check(`${tag} both flags hang beside the sign`, flags.length === 2 && flags.every((f) => /^block 1 (none|matrix\(1, 0, 0, 1, 0, 0\))/.test(f)), flags);
  const fits = (await page.evaluate("[...document.querySelectorAll('.gn-board,.gn-sign,.gn-name,.gn-acts button')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight; }).map((e) => e.className)")) as string[];
  check(`${tag} the sign and its buttons are inside the screen`, fits.length === 0, fits);
  // (G17.75) จอเล็กไม่กดปิด แค่เห็นแล้วเปิดหน้าใหม่: ก็ไม่ขึ้นอีก
  if (tag !== "393x676") {
    await page.locator(".gn-play").click();
    check(`${tag} the button closes the sign`, (await page.locator(".gn-root").count()) === 0);
  }
  await page.screenshot({ path: join(out, `${tag}-game.png`) });
  await page.reload();
  await inGame(page);
  await page.waitForTimeout(6000);
  check(`${tag} the sign does not come back`, (await page.locator(".gn-root").count()) === 0);
  // เครื่องอื่นของบัญชีเดียวกัน: มีแค่คุกกี้เข้าสู่ระบบ ไม่มีค่าในเครื่อง
  await page.goto("about:blank");
  const device = await browser.newContext({ viewport: page.viewportSize(), ignoreHTTPSErrors: true });
  await device.addInitScript("try{localStorage.setItem('upclass.mute','1')}catch{}");
  await device.addCookies(await context.cookies(NEW));
  const second = await device.newPage();
  second.setDefaultTimeout(60_000);
  await second.goto(NEW + "/characters");
  await second.locator(".stage-enter:not([disabled])").click();
  const code = second.locator("#bg-input");
  if (await code.waitFor({ timeout: 8000 }).then(() => true, () => false)) { await code.fill(INVITE); await second.locator(".bg-submit").click(); }
  await inGame(second);
  await second.waitForTimeout(6000);
  check(`${tag} another device of the same account does not show the sign`, (await second.locator(".gn-root").count()) === 0);
  await device.close();
  const cookies = await context.cookies(NEW);
  check(`${tag} the new name has its own secure sign-in`, cookies.some((c: any) => c.name === "upclass_account" && c.httpOnly && c.secure && c.domain === "127.0.0.1"), cookies.map((c: any) => c.domain));
  // กดลิงก์เดิมซ้ำตอนเข้าสู่ระบบบนชื่อใหม่แล้ว
  const again = await context.newPage();
  await again.goto(OLD + "/characters.html", { waitUntil: "commit" });
  await again.waitForURL((u: URL) => u.origin === NEW && u.pathname === "/characters");
  check(`${tag} the old link again still works`, where(again) === "new /characters", where(again));
}));

// 4) คนที่ไม่เคยเข้าสู่ระบบ: หน้าเข้าสู่ระบบของชื่อใหม่ · และหน้าย้ายบ้านตอนสคริปต์ไม่ทำงาน
const fresh = await browser.newContext({ viewport: { width: 393, height: 676 }, ignoreHTTPSErrors: true }), first = await fresh.newPage();
await first.goto(OLD + "/", { waitUntil: "commit" });
await first.waitForURL((u: URL) => u.origin === NEW && u.pathname === "/login" && !u.hash);
await first.locator("#username").waitFor();
check("a new visitor gets the new name's sign-in page", where(first) === "new /login", where(first));
await first.screenshot({ path: join(out, "new-visitor.png") });
const plain = await browser.newContext({ viewport: { width: 393, height: 676 }, ignoreHTTPSErrors: true, javaScriptEnabled: false }), still = await plain.newPage();
await still.goto(OLD + "/");
check("the moving page shows a link to press", (await still.locator("#go").getAttribute("href")) === NEW + "/");
await still.screenshot({ path: join(out, "moving-page.png") });

await browser.close();
front.close();
console.log(failed ? `${failed} FAILED` : "all ok", out);
process.exit(failed ? 1 : 0);
