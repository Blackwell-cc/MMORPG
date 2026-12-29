import { test } from "node:test";
import assert from "node:assert/strict";

import { ITEM } from "@upclass/shared/data/items.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import type { BoostState } from "@upclass/shared/boosts.ts";
import { createServer } from "../../src/app.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { until } from "../rooms/helpers.ts";

test("G15.62 TownRoom returns server daily state and prevents duplicate claims", async (t) => {
  const services = memorySaves(t);
  const server = await bootFreePort(createServer(services));
  try {
    const playerKey = "account.town-daily.main";
    const progress = await services.save.loadOrCreatePlayer(playerKey, "TownDaily");
    await services.world.setLastMap(progress.playerId, TOWN_MAP_ID);
    const room = await server.createRoom(ROOM_TOWN, {});
    const sdk = await server.sdk.joinById(room.roomId, { playerKey, name: "TownDaily" });
    const states: BoostState[] = [];
    sdk.onMessage("boostState", (state: BoostState) => states.push(state));
    await sdk.waitForInitialState();

    const count = async () => (await services.save.getInventory(progress.playerId)).filter(i => i.itemTypeId === ITEM.hpPotionS).reduce((n, i) => n + i.qty, 0);
    const before = await count();
    sdk.send("boostAction", { action: "dailyStatus" });
    await until(() => states.some(s => s.daily?.claimDay === 1), "daily state in town");
    sdk.send("boostAction", { action: "dailyClaim" });
    await until(() => states.some(s => s.daily?.claimed === 1), "daily claim in town");
    assert.equal(await count(), before + 10);
    sdk.send("boostAction", { action: "dailyClaim" });
    await until(() => states.some(s => s.notice?.includes("รับรางวัลวันนี้แล้ว")), "duplicate denied");
    assert.equal(await count(), before + 10);
  } finally {
    await server.cleanup();
    await server.shutdown();
  }
});


