// Verify the Guild creation, membership and chat in a real browser against an isolated game server.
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
const temp = mkdtempSync(join(tmpdir(), "upclass-guild-"));
const out = join(tmpdir(), "upclass-guild-hud-browser");
mkdirSync(out, { recursive: true });
const services = createDurableServices(join(temp, "save.sqlite"));
const port = await freePort();
const server = createServer(services);
await server.listen(port);
const testServer = new ColyseusTestServer(server);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--disable-gpu"],
});
let tick: ReturnType<typeof setInterval> | undefined;
try {
  const { room } = await makeRoom(testServer, {
    slimes: [],
    spawn: { x: 1500, y: 900 },
    arrivalGuardMs: 0,
  });
  room.autoDispose = false;
  tick = setInterval(() => room.advance(50), 50);
  async function joinPlayer(name: string, mobile: boolean) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 393, height: 676 }
        : { width: 1366, height: 768 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.setDefaultTimeout(25000);
    await page.addInitScript(() =>
      setInterval(() => {
        const naming = (window as any).__upclass?.naming?.();
        if (naming?.flow.phase === "editing") naming.submit();
      }, 180),
    );
    await page.goto(
      `http://127.0.0.1:${process.env.GUILD_VITE_PORT ?? 5395}/?port=${port}&slot=guild-${name}-${Date.now()}&name=${name}&mute=1`,
      { timeout: 90000 },
    );
    await page.waitForFunction(
      () =>
        (window as any).__upclass?.view?.().status === "connected" &&
        (window as any).__upclass.view().players.some((p: any) => p.self) &&
        !(window as any).__upclass.naming?.()?.open,
      null,
      { timeout: 90000 },
    );
    await page
      .locator("#arrival,.map-cover:not([hidden])")
      .first()
      .waitFor({ state: "hidden", timeout: 60000 });
    const notice = page.locator(".un-window .un-go");
    if (await notice.isVisible()) await notice.click();
    console.log("Connected:", name);
    return page;
  }
  const a = await joinPlayer("GuildAster", false);
  const b = await joinPlayer("GuildMira", true);
  const c = await joinPlayer("GuildOutsider", false);
  async function open(page: any, mobile = false) {
    if (mobile) await page.locator(".tch-menu").click();
    await page.locator('[data-menu="guild"]').click();
    await page.locator("dialog.gd-window[open]").waitFor({ state: "visible" });
  }
  await open(a);
  const dialog = a.locator("dialog.gd-window");
  await dialog.locator('[data-gd-field="name"]').fill("Leafbound");
  await dialog
    .locator('[data-gd-field="description"]')
    .fill("Friends who adventure together");
  await dialog
    .locator(".gd-symbol-swatch")
    .first()
    .waitFor({ state: "visible" });
  assert.equal(await dialog.locator(".gd-symbol-swatch").count(), 16);
  assert.ok(
    await dialog
      .locator(".gd-symbol-swatch")
      .evaluateAll((nodes) =>
        nodes.every(
          (n) =>
            n.getBoundingClientRect().height >= 20 &&
            getComputedStyle(n).backgroundImage !== "none",
        ),
      ),
  );
  await a.screenshot({ path: join(out, "create-default.png") });
  await dialog.getByRole("button", { name: "หมาป่า", exact: true }).click();
  await dialog.getByRole("button", { name: "สีตรา 3", exact: true }).click();
  await a.screenshot({ path: join(out, "create.png") });
  assert.equal(
    await dialog
      .getByRole("button", { name: "สร้างกิลด์", exact: true })
      .isVisible(),
    true,
  );
  await dialog.getByRole("button", { name: "สร้างกิลด์", exact: true }).click();
  await dialog.locator(".gd-hero").waitFor({ state: "visible" });
  await dialog
    .getByRole("button", { name: "+ เชิญสมาชิก", exact: true })
    .click();
  await dialog.locator('[data-gd-field="invite"]').fill("GuildMira");
  await dialog.getByRole("button", { name: "ส่งคำเชิญ", exact: true }).click();
  await b.waitForFunction(
    () => document.querySelector(".tch-menu .tch-badge")?.textContent === "1",
  );
  await open(b, true);
  await b
    .locator(".gd-invites")
    .getByRole("button", { name: "เข้าร่วม", exact: true })
    .click();
  await dialog
    .locator(".gd-member")
    .filter({ hasText: "GuildMira" })
    .waitFor({ state: "visible" });
  await b
    .locator(".gd-member")
    .filter({ hasText: "GuildAster" })
    .waitFor({ state: "visible" });
  await a.screenshot({ path: join(out, "members.png") });
  await b.screenshot({ path: join(out, "mobile.png") });
  await dialog
    .locator(".gd-member")
    .filter({ hasText: "GuildMira" })
    .locator("select")
    .selectOption("role");
  await dialog
    .locator(".gd-member")
    .filter({ hasText: "GuildMira" })
    .getByText("รองหัวหน้า", { exact: true })
    .waitFor({ state: "visible" });
  await dialog.getByRole("button", { name: "แชทกิลด์", exact: true }).click();
  await b.locator(".gd-header button").click();
  // Desktop sender uses the real guild tab and chat composer. Outsider stays in the global tab.
  const text = "Guild-private-" + Date.now();
  await a.locator(".chat-a-input").fill(text);
  await a.locator(".chat-a-input").press("Enter");
  await a
    .locator(".chat-a-row")
    .filter({ hasText: text })
    .waitFor({ state: "visible" });
  await b.waitForFunction(
    (text) =>
      JSON.stringify((window as any).__upclassHud?.chat?.()).includes(text),
    text,
  );
  assert.equal(
    await c.locator(".chat-a-row").filter({ hasText: text }).count(),
    0,
  );
  // Reopen and verify member management plus real progress display using deterministic kill fixtures.
  await open(a);
  const playerId = await a.evaluate(
    () => (window as any).__upclass.view().players.find((p: any) => p.self).id,
  );
  const guilds = services.save.guilds;
  const guildId = guilds.membership(playerId)!.id;
  for (let i = 0; i < 30; i++)
    guilds.recordKill(playerId, `e2e-hunt-${i}`, Date.now());
  await dialog.getByRole("button", { name: "เควสกิลด์", exact: true }).click();
  await dialog.getByText(/สำเร็จแล้ว/).waitFor({ state: "visible" });
  assert.equal(guilds.guild(guildId)?.level, 2);
  await a.screenshot({ path: join(out, "quest.png") });
  await dialog.getByRole("button", { name: "อันดับ", exact: true }).click();
  await dialog
    .locator(".gd-rank")
    .filter({ hasText: "Leafbound" })
    .waitFor({ state: "visible" });
  await dialog.getByRole("button", { name: "สมาชิก", exact: true }).click();
  await dialog
    .locator(".gd-member")
    .filter({ hasText: "GuildMira" })
    .locator("select")
    .selectOption("kick");
  await dialog
    .locator(".gd-confirm")
    .getByRole("button", { name: "ยืนยัน", exact: true })
    .click();
  await dialog
    .locator(".gd-member")
    .filter({ hasText: "GuildMira" })
    .waitFor({ state: "hidden" });
  assert.equal(guilds.members(guildId).length, 1);
  console.log(
    "PASS: create, art, invite, mobile, roles, guild chat, outsider isolation, quest, rank, kick",
    out,
  );
} finally {
  clearInterval(tick);
  await browser.close();
  await testServer.shutdown();
  await services.save.close();
  rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
}
