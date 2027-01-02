// (G15.79–G15.81 แชมป์ 2 ม.ค. 2027) เกมภาษาอังกฤษแบบออนไลน์จริง (โหมด beta, หน้าเกมที่ build แล้ว, https) ปิดเสียง
//   (packages/client) UPCLASS_LINK_PUBLIC=1 npm run build   แล้วประทับรุ่นด้วย stampPages
//   node --import tsx tools/e2e/english.mts [--dist <dist>] [--out <folder>] [--port 2905] [--save <ไฟล์เซฟสำเนา>]
// ตรวจ: เลือกภาษาให้ครั้งแรกตามเบราว์เซอร์ · ปุ่มสลับภาษา · เปิดทุกหน้าต่างแล้วไม่เหลือตัวไทยทั้งใน DOM และบน canvas · ข้อความไม่ถูกตัด
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, openSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PAGE_BUILD_META } from "@upclass/shared/update-news.ts";
import { httpsFront } from "./local-tls.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const REPO = fileURLToPath(new URL("../..", import.meta.url)), PORT = Number(opt("port", "2905")), DIST = opt("dist", join(REPO, "packages/client/dist"));
const temp = mkdtempSync(join(tmpdir(), "upclass-english-")), out = opt("out", join(temp, "shots")), LOCK = "D:/upclass-tmp/browser.lock";
mkdirSync(out, { recursive: true });
const INVITE = "TEST-2345-ABCD", PASS = "a long made up passphrase";
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const front = httpsFront(PORT), tlsPort: number = await front.listen(0), SITE = `https://localhost:${tlsPort}`;
writeFileSync(join(temp, "empty.env"), "");
const env: NodeJS.ProcessEnv = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== "PORT")),
  UPCLASS_ENV_FILE: join(temp, "empty.env"), PORT: String(PORT), UPCLASS_HOST: "127.0.0.1", UPCLASS_SAVE_FILE: join(temp, "save.sqlite"), UPCLASS_CLIENT_DIST: DIST, UPCLASS_INVITE_CODES: INVITE,
  UPCLASS_BACKUP_EVERY_HOURS: "0", UPCLASS_LOG_DIR: temp, UPCLASS_VERSION: "english", UPCLASS_ACCOUNTS: "1", UPCLASS_NOVICE_ENTRY: "1", UPCLASS_TUTORIAL: "1", UPCLASS_PUBLIC_ORIGIN: SITE, UPCLASS_ACCOUNT_ORIGIN: SITE };
const log = openSync(join(temp, "server.txt"), "a");
const server: ChildProcess = spawn(process.execPath, [join(REPO, "tools/beta-start.mjs"), "--serve"], { cwd: REPO, env, stdio: ["ignore", log, log] });
process.on("exit", () => { server.kill(); rmSync(LOCK, { recursive: true, force: true }); });
for (let t = Date.now(); !(await fetch(`http://127.0.0.1:${PORT}/health`).then((r) => r.ok, () => false)); await sleep(300)) if (Date.now() - t > 60_000 || server.exitCode !== null) throw new Error(`server did not start: ${temp}/server.txt`);

while (true) { try { mkdirSync(LOCK); break; } catch { await sleep(1000); } }
writeFileSync(join(LOCK, "who"), `lead english ${new Date().toISOString()}`);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });

/** ตัวไทยที่วาดบน canvas ระหว่างเล่น */
const WATCH = `try{localStorage.setItem('upclass.mute','1')}catch{}
window.__drawn=new Set();for(const k of ['fillText','strokeText']){const o=CanvasRenderingContext2D.prototype[k];CanvasRenderingContext2D.prototype[k]=function(t,...a){if(/[\\u0E01-\\u0E5B]/.test(t))window.__drawn.add(String(t));return o.call(this,t,...a)}}`;
/** ตัวไทยที่เห็นใน DOM และข้อความที่ล้นกล่อง */
const LOOK = `(() => { const th=/[\\u0E01-\\u0E5B]/, seen=new Set(), cut=new Set();
  const shown=(e)=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(w.nextNode()){const n=w.currentNode,e=n.parentElement,t=n.nodeValue.trim();if(!t||!e||/^(SCRIPT|STYLE)$/.test(e.tagName)||e.closest('.lang-switch,.stage-langs,.nm-langs,.set-language'))continue;if(th.test(t)&&shown(e))seen.add(t.slice(0,120));
    if(/[a-z]{2}/i.test(t)&&shown(e)){const s=getComputedStyle(e);if((s.overflowX!=='visible'||s.textOverflow==='ellipsis')&&e.scrollWidth>e.clientWidth+1&&e.clientWidth>0)cut.add((e.className||e.tagName)+' | '+t.slice(0,80));}}
  for(const e of document.querySelectorAll('[aria-label],[title],[placeholder]'))for(const a of ['aria-label','title','placeholder']){const t=e.getAttribute(a);if(t&&th.test(t)&&shown(e)&&!e.closest('.lang-switch,.stage-langs'))seen.add('@'+a+' '+t.slice(0,120));}
  const drawn=[...window.__drawn];window.__drawn.clear();
  return {seen:[...seen],cut:[...cut],drawn}; })()`;

const found = new Map<string, string>(), cuts = new Map<string, string>();
const SIZES = opt("sizes", "1366x768,393x676,844x390").split(",").map((s) => s.split("x").map(Number) as [number, number]);
await Promise.all(SIZES.map(async ([width, height], i) => {
  const touch = width < 1000, tag = `${width}x${height}`;
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, ignoreHTTPSErrors: true, locale: "en-US", timezoneId: "America/New_York" });
  await context.addInitScript(WATCH);
  const page = await context.newPage();
  page.setDefaultTimeout(60_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  const look = async (where: string, shot = true) => {
    const r = (await page.evaluate(LOOK)) as { seen: string[]; cut: string[]; drawn: string[] };
    for (const t of r.seen) if (!found.has(t)) found.set(t, `${tag} ${where}`);
    for (const t of r.drawn) if (!found.has(`canvas ${t}`)) found.set(`canvas ${t}`, `${tag} ${where}`);
    for (const t of r.cut) if (!cuts.has(t)) cuts.set(t, `${tag} ${where}`);
    if (shot) await page.screenshot({ path: join(out, `${tag}-${where}.png`) });
  };
  const lang = () => page.evaluate("document.documentElement.lang") as Promise<string>;

  await page.goto(SITE + "/");
  await page.waitForFunction("document.documentElement.lang==='en'");
  check(`${tag} an English browser starts in English`, (await lang()) === "en");
  await page.locator(".lang-switch").waitFor();
  await look("sign-in");
  await page.locator('.lang-switch [data-language="th"]').click();
  await page.waitForFunction("document.documentElement.lang==='th'");
  check(`${tag} the switch brings Thai back`, (await page.locator("body").innerText()).includes("เข้าสู่ระบบ"));
  await page.screenshot({ path: join(out, `${tag}-sign-in-thai.png`) });
  await page.locator('.lang-switch [data-language="en"]').click();
  await page.waitForFunction("document.documentElement.lang==='en'");
  // ข้อความจากเซิร์ฟเวอร์ต้องเป็นอังกฤษด้วย (รหัสผ่านผิด)
  await page.locator("#username").fill("nobody_here"); await page.locator("#password").fill(PASS);
  await page.locator("#submit").click();
  await page.waitForTimeout(1500);
  await look("sign-in-wrong");
  await page.locator("#register").click();
  await look("register");
  await page.locator("#username").fill(`english_${i}`); await page.locator("#password").fill(PASS); await page.locator("#confirm").fill("not the same");
  await page.locator("#submit").click();
  await page.waitForTimeout(500);
  await look("register-error", false);
  await page.locator("#confirm").fill(PASS);
  await page.locator("#submit").click();
  await page.waitForURL("**/characters");
  await page.locator(".stage-enter:not([disabled])").waitFor();
  check(`${tag} the character page is English too`, (await lang()) === "en");
  await look("characters");
  await page.locator(".stage-enter").click();
  await page.locator("#nm-input").fill(`Tester${i}`);
  await look("create");
  await page.locator(".nm-submit").click();
  const code = page.locator("#bg-input");
  await code.waitFor();
  await look("invite");
  await code.fill("WRONG-CODE-1");
  await page.locator(".bg-submit").click();
  await page.waitForTimeout(800);
  await look("invite-wrong", false);
  await code.fill(INVITE);
  await page.locator(".bg-submit").click();
  await page.waitForFunction(() => /entry=1/.test(location.search));
  await page.locator("canvas").first().waitFor({ state: "visible", timeout: 90_000 });
  await look("loading");
  await page.waitForTimeout(12_000);
  check(`${tag} the game is English`, (await lang()) === "en");
  await look("town");
  if (!touch) for (const [name, key] of Object.entries({ character: "c", bag: "i", skills: "k", quests: "j", party: "p", friends: "o", auto: "x", map: "m", settings: "" })) {
    if (key) await page.keyboard.press(key);
    else await page.locator('.ahud-hit[data-menu="settings"]').first().click();
    await page.waitForTimeout(1500);
    await look(name);
    if (name === "settings") for (const tab of await page.locator(".set-tab").all()) { await tab.click(); await page.waitForTimeout(300); await look(`settings-${await tab.getAttribute("data-tab")}`); }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
  }
  // ปุ่มแถวบน (รางวัล ตลาด จดหมาย บันทึกอัปเดต) กิลด์ และคลัง: เปิดทีละหน้าต่างทั้งจอคอมและมือถือ รวมแท็บในหน้าต่าง
  const hits = '.ahud-shortcuts .ahud-hit, .ahud-menu .ahud-hit[data-menu="guild"], .ahud-menu .ahud-hit[data-menu="storage"]';
  for (let n = 0, all = await page.locator(hits).count(); n < all; n++) {
    const name = `button-${n}-${((await page.locator(hits).nth(n).getAttribute("aria-label")) ?? "").replace(/[^A-Za-z]+/g, "-").toLowerCase()}`;
    await page.locator(hits).nth(n).evaluate((e: HTMLElement) => e.click());
    await page.waitForTimeout(1500);
    await look(name);
    const tabs = page.locator('dialog[open] [role="tab"], [role="dialog"] [role="tab"]');
    for (let k = 1, many = Math.min(8, await tabs.count()); k < many; k++) {
      if (!(await tabs.nth(k).isVisible().catch(() => false))) continue;
      await tabs.nth(k).evaluate((e: HTMLElement) => e.click());
      await page.waitForTimeout(500);
      await look(`${name}-tab${k}`);
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    // บางหน้าต่างไม่ปิดด้วย Esc (G15.76)
    await page.evaluate("document.querySelectorAll('dialog[open]').forEach((d)=>d.close())");
    await page.waitForTimeout(300);
  }
  // (G17.77) หน้าที่รีเฟรชเพราะอัปเดต: กล่องพักหลังอัปเดตเป็นอังกฤษ กดครั้งเดียวแล้วไม่ขึ้นอีก
  await page.evaluate(`sessionStorage.setItem("upclass.update.refresh",document.querySelector('meta[name="${PAGE_BUILD_META}"]').content+" asked")`);
  await page.reload();
  await page.locator(".un-root[data-rest] .un-go").waitFor();
  check(`${tag} the box after an update lists what changed`, (await page.locator(".un-root li").count()) > 0);
  await look("after-update");
  await page.locator(".un-root .un-go").click();
  check(`${tag} one press closes it`, (await page.locator(".un-root").count()) === 0);
  await context.close();
}));
console.log("---- ตัวไทยที่เหลือ");
for (const [t, where] of found) console.log(`${where} · ${t}`);
console.log("---- ข้อความล้นกล่อง");
for (const [t, where] of cuts) console.log(`${where} · ${t}`);
check("no Thai text is left on the English pages", found.size === 0, found.size);
await browser.close();
console.log(`ภาพ ${out} · ไม่ผ่าน ${failed}`);
process.exit(failed ? 1 : 0);
