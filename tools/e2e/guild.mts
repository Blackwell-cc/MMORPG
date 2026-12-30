// Verify the Guild creation, membership and chat in a real browser against an isolated game server.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { GUILD_LEVEL_GIFT } from "@upclass/shared/guild.ts";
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
  ignoreDefaultArgs: ["--hide-scrollbars"],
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
    page.setDefaultTimeout(35000);
    const slot = name.slice(0, 16);
    const key = randomUUID();
    const board = NPC_BY_ID.get("quest-board")!;
    const seed = await services.save.loadOrCreatePlayer(key, name);
    await services.save.setLastMap(seed.playerId, "town-01", {
      x: board.x,
      y: board.y + 70,
    });
    await page.addInitScript(
      ({ slot, key }) => localStorage.setItem("upclass.playerKey." + slot, key),
      { slot, key },
    );
    await page.addInitScript(() =>
      setInterval(() => {
        const naming = (window as any).__upclass?.naming?.();
        if (naming?.flow.phase === "editing") naming.submit();
      }, 180),
    );
    await page.goto(
      `http://127.0.0.1:${process.env.GUILD_VITE_PORT ?? 5395}/?port=${port}&slot=${slot}&name=${name}&mute=1`,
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
  // Real key presses: the game itself listens for W A S D E O and the digits.
  const place = () =>
    a.evaluate(() => {
      const me = (window as any).__upclass
        .view()
        .players.find((p: any) => p.self);
      return [me.x, me.y];
    });
  const stood = await place();
  await dialog
    .locator('[data-gd-field="name"]')
    .pressSequentially("Leafbound", { delay: 60 });
  assert.equal(
    await dialog.locator('[data-gd-field="name"]').inputValue(),
    "Leafbound",
  );
  assert.deepEqual(
    await place(),
    stood,
    "typing a name does not walk the character",
  );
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
  // Take the real daily and weekly cards from the town board.
  await dialog.locator(".gd-header button").click();
  await a.keyboard.press("e");
  const boardPanel = a.locator(".tboard:not([hidden])");
  await boardPanel.waitFor({ state: "visible" });
  await boardPanel.locator('[data-side="guild"]').click();
  for (const kind of ["hunt", "map", "species", "pack"] as const) {
    const row = boardPanel.locator(`[data-card="${kind}"]`);
    await row.getByRole("button", { name: "รับเควส" }).click();
    await row
      .getByText("กำลังทำ", { exact: true })
      .waitFor({ state: "visible" });
  }
  await a.screenshot({ path: join(out, "guild-town-board.png") });
  await a.keyboard.press("Escape");
  const cards = guilds.quests(guildId, Date.now())!.cards;
  const hunt = cards.find((c) => c.kind === "hunt")!;
  const map = cards.find((c) => c.kind === "map")!;
  const species = cards.find((c) => c.kind === "species")!;
  for (let i = 0; i < hunt.goal; i++)
    guilds.recordKill(
      playerId,
      {
        id: "e2e-hunt-" + i,
        typeId: species.typeId!,
        mapId: map.mapId!,
        level: 5,
        hunterLevel: 5,
        pack: true,
      },
      Date.now(),
    );
  await open(a);
  await dialog.getByRole("button", { name: "เควสกิลด์", exact: true }).click();
  await a.waitForFunction(
    () => document.querySelectorAll(".gqv-card.gqv-done").length === 3,
  );
  assert.equal(guilds.guild(guildId)?.level, 1);
  assert.equal(guilds.guild(guildId)?.exp, 300);
  await a.screenshot({ path: join(out, "guild-daily.png") });
  await dialog.getByRole("button", { name: "รายสัปดาห์", exact: true }).click();
  await dialog
    .getByText("พิชิตฝูงมอนสเตอร์", { exact: true })
    .waitFor({ state: "visible" });
  await a.screenshot({ path: join(out, "guild-weekly.png") });
  const pack = cards.find((c) => c.kind === "pack")!;
  for (let i = hunt.goal; i < pack.goal; i++)
    guilds.recordKill(
      playerId,
      {
        id: "e2e-hunt-" + i,
        typeId: species.typeId!,
        mapId: map.mapId!,
        level: 5,
        hunterLevel: 5,
        pack: true,
      },
      Date.now(),
    );
  assert.equal(guilds.guild(guildId)?.level, 2);
  await a.waitForFunction(() =>
    document.querySelector(".gd-level")?.textContent?.includes("Lv. 2"),
  );
  await a.waitForFunction(
    () => document.querySelectorAll(".gqv-done").length === 1,
  );
  await dialog
    .getByRole("button", { name: "รางวัลเลเวล", exact: true })
    .click();
  await a.screenshot({ path: join(out, "guild-level-rewards.png") });
  await dialog.getByRole("button", { name: "อันดับ", exact: true }).click();
  await dialog
    .locator(".gd-rank")
    .filter({ hasText: "Leafbound" })
    .waitFor({ state: "visible" });
  // Fill the level-2 roster with persisted offline players to exercise real overflow.
  const offlineMembers: string[] = [];
  for (let i = 1; i <= 10; i++) {
    const member = await services.save.loadOrCreatePlayer(
      "guild-roster-" + i,
      "Member" + String(i).padStart(2, "0"),
    );
    offlineMembers.push(member.playerId);
    const now = Date.now();
    assert.ok(guilds.invite(playerId, member.playerId, now).ok);
    assert.ok(guilds.answer(member.playerId, guildId, true, now).ok);
  }
  await dialog.getByRole("button", { name: "สมาชิก", exact: true }).click();
  await a.waitForFunction(
    () => document.querySelectorAll(".gd-member").length === 12,
  );
  const list = dialog.locator(".gd-list");
  const metrics = await list.evaluate((el) => {
    const bounds = el.getBoundingClientRect();
    const visible = [...el.querySelectorAll(".gd-member")].filter((row) => {
      const rect = row.getBoundingClientRect();
      return rect.top >= bounds.top && rect.bottom <= bounds.bottom;
    }).length;
    return {
      visible,
      height: el.clientHeight,
      scrollHeight: el.scrollHeight,
      overflow: getComputedStyle(el).overflowY,
    };
  });
  console.log("Desktop roster:", metrics);
  assert.ok(metrics.visible >= 8, "at least eight full rows visible");
  assert.ok(metrics.scrollHeight > metrics.height);
  assert.equal(metrics.overflow, "auto");
  await a.screenshot({ path: join(out, "roster-many.png") });
  await list.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const bottom = await list.evaluate((el) => el.scrollTop);
  assert.ok(bottom > 0);
  await a.screenshot({ path: join(out, "roster-scroll.png") });
  await dialog.getByRole("button", { name: "เควสกิลด์", exact: true }).click();
  await a.screenshot({ path: join(out, "quest.png") });
  await dialog.getByRole("button", { name: "สมาชิก", exact: true }).click();
  assert.equal(await list.evaluate((el) => el.scrollTop), bottom);
  assert.ok(guilds.manage(playerId, offlineMembers[9]!, "role", "officer").ok);
  await dialog
    .locator(".gd-member")
    .filter({ hasText: "Member10" })
    .getByText("รองหัวหน้า", { exact: true })
    .waitFor({ state: "visible" });
  assert.equal(await list.evaluate((el) => el.scrollTop), bottom);
  await open(b, true);
  await b.waitForFunction(
    () => document.querySelectorAll(".gd-member").length === 12,
  );
  const mobileList = b.locator(".gd-list");
  assert.ok(
    await mobileList.evaluate((el) => el.scrollHeight > el.clientHeight),
  );
  await b.screenshot({ path: join(out, "roster-mobile-many.png") });
  await mobileList.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  assert.ok(await mobileList.evaluate((el) => el.scrollTop > 0));
  await b.screenshot({ path: join(out, "roster-mobile-scroll.png") });
  const mobileDialog = b.locator("dialog.gd-window");
  await mobileDialog
    .getByRole("button", { name: "เควสกิลด์", exact: true })
    .click();
  await mobileDialog
    .getByRole("button", { name: "รายสัปดาห์", exact: true })
    .click();
  await mobileDialog
    .getByText("พิชิตฝูงมอนสเตอร์", { exact: true })
    .waitFor({ state: "visible" });
  assert.ok(
    await mobileDialog
      .locator(".gqv-list")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  await b.screenshot({ path: join(out, "guild-weekly-mobile.png") });
  await list.evaluate((el) => {
    el.scrollTop = 0;
  });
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
  assert.equal(guilds.members(guildId).length, 11);
  // Seed only this isolated test save to exercise the higher-level rewards.
  const save = new DatabaseSync(join(temp, "save.sqlite"));
  save.prepare("UPDATE guilds SET level=5 WHERE id=?").run(guildId);
  save.close();
  await dialog.getByRole("button", { name: "เควสกิลด์", exact: true }).click();
  await dialog
    .getByRole("button", { name: "รางวัลเลเวล", exact: true })
    .click();
  const emblem = dialog.getByRole("button", { name: "อินทรีทอง", exact: true });
  await emblem.click();
  await a.waitForFunction(
    () =>
      document
        .querySelector(".gqv-emblem-btn.selected")
        ?.getAttribute("aria-label") === "อินทรีทอง",
  );
  assert.equal(guilds.guild(guildId)?.emblem, "eagle");
  const countGift = async () =>
    (await services.save.getInventory(playerId))
      .filter((it) => it.itemTypeId === GUILD_LEVEL_GIFT.itemTypeId)
      .reduce((total, it) => total + it.qty, 0);
  const before = await countGift();
  await dialog.getByRole("button", { name: "รับรางวัล", exact: true }).click();
  await dialog
    .getByText("✓ รับแล้ว", { exact: true })
    .waitFor({ state: "visible" });
  assert.equal(await countGift(), before + 1);
  assert.equal(
    guilds.claimLevelGift(playerId, Date.now()).reason,
    "already-claimed",
  );
  assert.equal(await countGift(), before + 1);
  await a.screenshot({ path: join(out, "guild-claimed.png") });
  console.log(
    "PASS: create, art, invite, mobile, roles, guild chat, outsider isolation, daily/weekly board, ranks, 12-member scroll, kick, emblem and bound gift",
    out,
  );
} finally {
  clearInterval(tick);
  await browser.close();
  await testServer.shutdown();
  await services.save.close();
  rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
}
