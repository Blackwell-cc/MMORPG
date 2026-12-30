// Verify the Patch Note entry points in a real browser against an isolated game server.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ColyseusTestServer } from "@colyseus/testing";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom } from "../../packages/server/test/rooms/helpers.ts";
import { UPDATE_NEWS } from "@upclass/shared/update-news.ts";

const { chromium } = createRequire(import.meta.url)("playwright");
const temp = mkdtempSync(join(tmpdir(), "upclass-patches-"));
const out = join(tmpdir(), "upclass-patch-note-browser");
mkdirSync(out, { recursive: true });
const services = createDurableServices(join(temp, "save.sqlite"));
const port = await freePort();
const server = createServer(services);
await server.listen(port);
const testServer = new ColyseusTestServer(server);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
let tick: ReturnType<typeof setInterval> | undefined;
try {
  const { room } = await makeRoom(testServer, { slimes: [], spawn: { x: 1500, y: 900 }, arrivalGuardMs: 0 });
  room.autoDispose = false;
  tick = setInterval(() => room.advance(50), 50);
  for (const [name, viewport, mobile] of [
    ["desktop", { width: 1366, height: 768 }, false],
    ["portrait", { width: 393, height: 676 }, true],
    ["landscape", { width: 844, height: 390 }, true],
  ] as const) {
    const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile });
    page.setDefaultTimeout(25000);
    await page.addInitScript(() => setInterval(() => {
      const naming = (window as any).__upclass?.naming?.();
      if (naming?.flow.phase === "editing") naming.submit();
    }, 180));
    await page.goto(`http://127.0.0.1:${process.env.PATCH_NOTE_VITE_PORT ?? 5391}/?port=${port}&slot=patch-${name}-${Date.now()}&name=Patch${name}&mute=1`, { timeout: 90000 });
    await page.waitForFunction(() => (window as any).__upclass?.view?.().status === "connected" && (window as any).__upclass.view().players.some((p: any) => p.self) && !(window as any).__upclass.naming?.()?.open, null, { timeout: 90000 });
    await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60000 });
    const notice = page.locator(".un-window .un-go");
    if (await notice.isVisible()) await notice.click();
    const open = async () => {
      if (mobile) {
        await page.getByRole("button", { name: "เมนู", exact: true }).click();
        await page.locator(".tch-extra").filter({ hasText: "บันทึกอัปเดต" }).click();
      } else await page.getByRole("button", { name: "บันทึกอัปเดต", exact: true }).click();
    };
    await open();
    const dialog = page.locator("dialog.patch-note");
    await dialog.waitFor({ state: "visible" });
    assert.equal(await dialog.locator(".pn-row").count(), UPDATE_NEWS.length);
    assert.equal(await dialog.locator(".pn-release-title").textContent(), UPDATE_NEWS[0]!.title);
    await page.waitForFunction(() => { const img = document.querySelector<HTMLImageElement>(".pn-icon"); return img?.complete && img.naturalWidth > 0; });
    await page.screenshot({ path: join(out, `${name}.png`) });
    const oldest = UPDATE_NEWS.at(-1)!;
    if (mobile) await dialog.locator(".pn-select").selectOption(oldest.id);
    else await dialog.locator(`[data-patch-id="${oldest.id}"]`).click();
    assert.equal(await dialog.locator(".pn-release-title").textContent(), oldest.title);
    assert.deepEqual(await dialog.locator(".pn-changes li").allTextContents(), [...oldest.items]);
    await page.screenshot({ path: join(out, `${name}-history.png`) });
    await dialog.getByRole("button", { name: "ปิดบันทึกอัปเดต" }).click();
    await dialog.waitFor({ state: "hidden" });
    await open();
    assert.equal(await dialog.locator(".pn-release-title").textContent(), UPDATE_NEWS[0]!.title);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.close();
    console.log(`${name}: ${UPDATE_NEWS.length} records, latest, oldest, close and reopen passed`);
  }
  console.log("Screenshots:", out);
} finally {
  clearInterval(tick);
  await browser.close();
  await testServer.shutdown();
  await services.save.close();
  rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
}
