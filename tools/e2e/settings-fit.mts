// (G15.71 แชมป์ ทีม C) หน้าตั้งค่าต้องพอดีจอมือถือทุกแท็บ เข้าเกมด้วยบัญชีจริง (การ์ดบัญชีมีปุ่มเพิ่ม) บนเซฟทิ้งในเครื่องนี้
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/settings-fit.mts [--client http://127.0.0.1:5312] [--out <folder>]
// Always muted. Waits for D:/upclass-tmp/browser.lock and gives it back.
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "../../packages/server/src/app.ts";
import { Accounts } from "../../packages/server/src/auth/accounts.ts";
import { CharacterEntry } from "../../packages/server/src/auth/character-entry.ts";
import { cookieName } from "../../packages/server/src/auth/cookie.ts";
import { FileMailer } from "../../packages/server/src/auth/mailer.ts";
import { AccountRecovery } from "../../packages/server/src/auth/recovery.ts";
import { startRedeemCodes } from "../../packages/server/src/auth/redeem-start.ts";
import { accountSetup } from "../../packages/server/src/auth/setup.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5312"), LOCK = "D:/upclass-tmp/browser.lock";
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team C settings-fit ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));

const temp = mkdtempSync(join(tmpdir(), "settings-fit-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
setNoviceMode(true);
const services = createDurableServices(file);
const accounts = new Accounts(file, Date.now, { derive: async (p: string, s: string) => createHash("sha512").update(s + p).digest() });
const server = createServer(services, accountSetup({}, accounts, CLIENT, false, new CharacterEntry(accounts, services.save), new AccountRecovery(accounts, new FileMailer(undefined)), startRedeemCodes(accounts)));
const port = await freePort();
await server.listen(port);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
let failed = 0;
try {
  const { token } = await accounts.register("e2e_fit", randomUUID());
  const made = await fetch(`http://127.0.0.1:${port}/account-api/create-character`, { method: "POST", headers: { Origin: CLIENT, "Content-Type": "application/json", Cookie: `${cookieName}=${token}` }, body: JSON.stringify({ slot: "main", name: "Fitone", appearance: "M01:3:0" }) });
  if (!((await made.json()) as { ok?: boolean }).ok) throw new Error("no character");
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await context.addCookies([{ name: cookieName, value: token, url: `http://127.0.0.1:${port}/`, httpOnly: true }]);
  const page = await context.newPage();
  await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", entry: "1", slot: "main", port: String(port), touch: "1" })}`, { timeout: 120_000 });
  await page.waitForFunction(() => { const u = (globalThis as any).__upclass; return u?.view()?.status === "connected" && !!u.scene.selfPos() && !u.scene.arrival; }, null, { timeout: 150_000 });
  await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelector<HTMLElement>(".un-window .un-go")?.click());
  await page.waitForFunction(() => !!document.querySelector(".set-codes-open:not([hidden])"), null, { timeout: 30_000 });
  // With the code button (four buttons), then as on a server without codes (three).
  for (const [w, h, codes] of [[390, 844, true], [360, 740, true], [844, 390, true], [390, 844, false], [360, 740, false], [844, 390, false]] as const) {
    await page.evaluate((codes: boolean) => { document.querySelector<HTMLElement>(".set-codes-open")!.hidden = !codes; }, codes);
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(500);
    await page.evaluate(() => (window as any).__upclass.scene.hud.settingsWindow.open(null));
    for (const t of await page.locator(".hwin-settings .set-tab:visible").all()) {
      await t.click();
      await page.waitForTimeout(300);
      const name = await t.getAttribute("data-tab");
      const got = await page.evaluate((w: number) => {
        const wide: string[] = [];
        for (const e of document.querySelectorAll<HTMLElement>(".hwin-settings, .hwin-settings *")) {
          const r = e.getBoundingClientRect();
          if (r.width && r.height && (r.right > w + 1 || r.left < -1)) wide.push(`${e.tagName}.${e.className} ${Math.round(r.left)}..${Math.round(r.right)}`);
        }
        return { inner: innerWidth, wide: wide.length, list: wide.slice(0, 14) };
      }, w);
      await page.screenshot({ path: join(out, `settings-${w}x${h}-${codes ? 4 : 3}-${name}.png`) });
      const ok = got.inner === w && !got.wide;
      if (!ok) failed++;
      console.log(ok ? "ok  " : "FAIL", `${w}x${h}`, codes ? "4 buttons" : "3 buttons", name, ok ? "" : JSON.stringify(got));
    }
    await page.evaluate(() => (window as any).__upclass.scene.hud.settingsWindow.close());
  }
} catch (e) {
  failed++;
  console.log("FAIL", e);
} finally {
  await browser.close();
  await server.gracefullyShutdown(false);
  accounts.close?.();
  await services.save.close();
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
