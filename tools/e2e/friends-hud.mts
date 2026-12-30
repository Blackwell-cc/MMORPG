// Verify the Friends HUD entry points in a real browser against an isolated game server.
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


const { chromium } = createRequire(import.meta.url)("playwright");
const temp = mkdtempSync(join(tmpdir(), "upclass-friends-"));
const out = join(tmpdir(), "upclass-friends-hud-browser");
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
  async function joinPlayer(name: string, mobile: boolean) {
    const page = await browser.newPage({ viewport: mobile ? { width: 393, height: 676 } : { width: 1366, height: 768 }, hasTouch: mobile, isMobile: mobile });
    page.setDefaultTimeout(25000);
    await page.addInitScript(() => setInterval(() => {
      const naming = (window as any).__upclass?.naming?.();
      if (naming?.flow.phase === "editing") naming.submit();
    }, 180));
    await page.goto(`http://127.0.0.1:${process.env.FRIENDS_HUD_VITE_PORT ?? 5393}/?port=${port}&slot=friends-${name}-${Date.now()}&name=${name}&mute=1`, { timeout: 90000 });
    await page.waitForFunction(() => (window as any).__upclass?.view?.().status === "connected" && (window as any).__upclass.view().players.some((p: any) => p.self) && !(window as any).__upclass.naming?.()?.open, null, { timeout: 90000 });
    await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60000 });
    const notice = page.locator(".un-window .un-go");
    if (await notice.isVisible()) await notice.click();
    console.log("Connected:", name);
    return page;
  }
  const a = await joinPlayer("FriendAster", false);
  const b = await joinPlayer("FriendMira", true);
  const button = '[data-menu="friends"]';
  const badge = '[data-badge="friends"]';
  await a.screenshot({ path: join(out, "desktop-hud.png") });
  await a.locator(button).click();
  await a.locator(".frd-panel").waitFor({ state: "visible" });
  await a.locator(".frd-find input").fill("FriendMira");
  await a.locator(".frd-add").click();
  await a.locator('.frd-dialog[data-kind="add"] .frd-gold').click();
  await b.waitForFunction(() => document.querySelector(".tch-menu .tch-badge")?.textContent === "1");
  await b.locator(".tch-menu").click();
  await b.locator(badge).waitFor({ state: "visible" });
  assert.equal(await b.locator(badge).textContent(), "1");
  await b.screenshot({ path: join(out, "mobile-menu-request.png") });
  await b.locator(button).click();
  await b.locator('.frd-tab[data-tab="requests"]').click();
  await b.locator('.frd-request[data-dir="in"] .frd-gold').click();
  await a.locator(".frd-row.online").filter({hasText: "FriendMira"}).waitFor({state:"visible"});
  await b.locator('.frd-tab[data-tab="all"]').click();
  await b.locator(".frd-row.online").filter({hasText: "FriendAster"}).waitFor({state:"visible"});
  await a.screenshot({ path: join(out, "desktop-friends.png") });
  await b.screenshot({ path: join(out, "mobile-friends.png") });
  await b.locator(".frd-panel .frd-x").click();
  await b.locator(".tch-menu").click();
  await b.locator(badge).waitFor({state:"hidden"});
  await b.close();
  await a.locator(".frd-row.off").filter({hasText: "FriendMira"}).waitFor({state:"visible", timeout:45000});
  await a.screenshot({ path: join(out, "desktop-offline.png") });
  console.log("PASS: desktop HUD, mobile HUD, request badge, accept, online, offline", out);
} finally {
  clearInterval(tick);
  await browser.close();
  await testServer.shutdown();
  await services.save.close();
  rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
}