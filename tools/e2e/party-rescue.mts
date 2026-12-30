// Browser test against a disposable real Colyseus server. Start Vite on 5388 first.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ColyseusTestServer } from "@colyseus/testing";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { getPartyService, resetPartyService } from "../../packages/server/src/party/party-service.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom, until } from "../../packages/server/test/rooms/helpers.ts";
import { ITEM } from "@upclass/shared/data/items.ts";

const { chromium } = createRequire(import.meta.url)("playwright");
const temp = mkdtempSync(join(tmpdir(), "upclass-rescue-browser-"));
const out = join(tmpdir(), "upclass-rescue-browser");
mkdirSync(out, { recursive: true });
const services = createDurableServices(join(temp, "save.sqlite"));
const port = await freePort();
const gameServer = createServer(services);
await gameServer.listen(port);
const testServer = new ColyseusTestServer(gameServer);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
let tick: ReturnType<typeof setInterval> | undefined;
try {
  const { room } = await makeRoom(testServer, { slimes: [], spawn: { x: 1500, y: 900 }, arrivalGuardMs: 0 });
  room.autoDispose = false;
  tick = setInterval(() => room.advance(50), 50);
  const page = async (name: string, mobile = false) => {
    const p = await browser.newPage({ viewport: mobile ? { width: 393, height: 676 } : { width: 1366, height: 768 }, hasTouch: mobile, isMobile: mobile });
    p.setDefaultTimeout(20000);
    p.on("pageerror", err => console.error("PAGE", err.message));
    await p.addInitScript(() => setInterval(() => {
      const naming = (window as any).__upclass?.naming?.();
      if (naming?.flow.phase === "editing") naming.submit();
    }, 180));
    await p.goto(`http://127.0.0.1:5388/?port=${port}&slot=${name}-${Date.now()}&name=${name}&mute=1`, { timeout: 90000 });
    await p.waitForFunction(() => (window as any).__upclass?.view?.().status === "connected" && (window as any).__upclass.view().players.some((x: any) => x.self) && !(window as any).__upclass.naming?.()?.open, null, { timeout: 90000 });
    await p.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60000 });
    const news = p.locator(".un-window .un-go");
    if (await news.isVisible()) await news.click();
    return p;
  };
  const a = await page("RescueA");
  const b = await page("RescueB", true);
  const self = (p: any) => p.evaluate(() => (window as any).__upclass.view().players.find((x: any) => x.self));
  const va = await self(a), vb = await self(b);
  const ra = (room as any).runtimeByPlayerId(va.id), rb = (room as any).runtimeByPlayerId(vb.id);
  assert.ok(ra && rb, "both real browsers are in the same disposable room");
  const drop = services.loot.spawnDrops({ monsterId: "rescue-fixture", x: 0, y: 0, topDamagePlayerId: va.id, now: 0, drops: [{ itemTypeId: ITEM.dawnDrop, qty: 1 }] })[0]!;
  await services.loot.pickup({ requestId: "rescue-give", playerId: va.id, playerX: 0, playerY: 0, dropId: drop.dropId, now: 1 });
  await (room as any).sendInventory(room.clients.getById(ra.sessionId), va.id);
  const fall = (rt: any) => { rt.state.hp = 0; (room as any).onPlayerKilled(rt); };
  const down = (p: any) => p.locator(".frevive-pick:not([hidden])").waitFor();
  fall(ra); await down(a);
  assert.ok(await a.locator(".frevive-party").isHidden());
  const first = await a.locator(".frevive-encouragement").innerText();
  await a.screenshot({ path: join(out,"solo.png") });
  await a.locator(".frevive-here").click();
  await a.waitForFunction(() => (window as any).__upclass.view().players.find((x: any) => x.self)?.hp > 0);
  assert.equal((await services.save.getInventory(va.id)).filter(s => s.itemTypeId === ITEM.dawnDrop).length,0);

  const party = getPartyService(), link = (room as any).party.link;
  party.handle("invite", link, ra.sessionId, { requestId: "browser-invite", targetId: vb.id });
  const inv = party.invitesFor(vb.id)[0]!;
  party.handle("answer", link, rb.sessionId, { requestId: "browser-accept", inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version });
  await until(() => party.viewOf(va.id)?.members.length === 2, "party joined");
  ra.state.x = rb.state.x - 40; ra.state.y = rb.state.y;
  fall(ra); await down(a);
  await a.locator(".frevive-party:visible").waitFor();
  assert.notEqual(await a.locator(".frevive-encouragement").innerText(),first);
  await a.screenshot({ path: join(out,"party.png") });
  await a.locator(".frevive-party").click();
  await b.locator(".party-rescue-panel button:enabled").waitFor();
  await b.screenshot({ path: join(out,"mobile-helper.png") });
  await b.locator(".party-rescue-panel button:enabled").tap();
  await a.waitForFunction(() => (window as any).__upclass.view().players.find((x: any) => x.self)?.hp > 0);
  await b.locator(".party-rescue-panel button").waitFor({state:"hidden"});

  fall(rb); await down(b);
  const mobileBox = await b.locator(".frevive-pick").boundingBox();
  assert.ok(mobileBox && mobileBox.x >= 0 && mobileBox.y >= 0 && mobileBox.x + mobileBox.width <= 393 && mobileBox.y + mobileBox.height <= 676);
  await b.screenshot({ path: join(out,"mobile-downed.png") });
  await b.locator(".frevive-party:visible").tap();
  await a.locator(".party-rescue-panel button:enabled").click();
  await b.waitForFunction(() => (window as any).__upclass.view().players.find((x: any) => x.self)?.hp > 0);

  fall(ra); await down(a);
  await a.locator(".frevive-town").click();
  await a.waitForFunction(() => (window as any).__upclass.view().mapId === "town-01" && (window as any).__upclass.view().players.find((x: any) => x.self)?.hp > 0,{},{timeout:90000});
  console.log("Real browser self revive, party request/rescue, changing dialogue and return to town passed; evidence",out);
} finally {
  clearInterval(tick);
  await browser.close();
  await new Promise(resolve => setTimeout(resolve, 1500));
  await testServer.shutdown();
  await services.save.close();
  resetPartyService();
  rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
}
