import { test } from "node:test";
import assert from "node:assert/strict";
import { C2S } from "@upclass/shared";
import { boostId } from "@upclass/shared/boosts.ts";
import { createServer } from "../../src/app.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until } from "./helpers.ts";

test("G7.132 FieldRoom uses real bag items and grants 18 Base and 9 Job for the first slime", async (t) => {
  const services = memorySaves(t);
  const server = await bootFreePort(createServer(services));
  try {
    const { room } = await makeRoom(server, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
    const a = await join(server, room, "boost-hunter", "Hunter");
    const id = room.state.players.get(a.sessionId)!.id;
    await sendAndWait(room, a, "boostAction", { action: "claim" });
    const bag = await services.save.getInventory(id);
    for (const k of ["base", "job"] as const) {
      const { stackId } = bag.find((i) => i.itemTypeId === boostId(k, true))!;
      await sendAndWait(room, a, "boostAction", { action: "use", stackId, requestId: newRequestId() });
      assert.ok(services.save.boosts.active(id, k));
    }
    for (let n = 0; n < 5; n++) {
      const m = room.monster("slime-1")!.state;
      await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: m.x, aimY: m.y });
      room.advance(450);
    }
    await until(() => a.rewards.length === 1, "monster defeated");
    assert.equal(a.rewards[0]!.expGained, 18);
    assert.equal(a.rewards[0]!.jobExpGained, 9);
  } finally {
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
  }
});
test("G15.62 FieldRoom forwards daily claims to the account ledger and updates the inventory", async (t) => {
  const { ITEM } = await import("@upclass/shared/data/items.ts");
  const services = memorySaves(t);
  const server = await bootFreePort(createServer(services));
  try {
    const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
    const player = await join(server, room, "daily-room-test", "Daily");
    const id = room.state.players.get(player.sessionId)!.id;
    const qty = async () => (await services.save.getInventory(id)).filter(i => i.itemTypeId === ITEM.hpPotionS).reduce((sum, i) => sum + i.qty, 0);
    const before = await qty();
    await sendAndWait(room, player, "boostAction", { action: "dailyStatus" });
    assert.equal(await qty(), before);
    await sendAndWait(room, player, "boostAction", { action: "dailyClaim" });
    assert.equal(await qty(), before + 10);
    await sendAndWait(room, player, "boostAction", { action: "dailyClaim" });
    assert.equal(await qty(), before + 10);
  } finally {
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
  }
});
