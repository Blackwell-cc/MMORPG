// (G15.86 owner, 2 Jan 2027) The line above the menu buttons shows everybody in the game, not only the people on this map.
import { test } from "node:test";
import assert from "node:assert/strict";
import { S2C } from "@upclass/shared";
import { ROOM_TOWN } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { attachOnlineCount, ONLINE_EVERY_MS, onlineCount } from "../../src/world/online-count.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, until } from "./helpers.ts";

test("a room repeats the count only when it changed", () => {
  const sent: unknown[] = [];
  let tick = () => {}, every = 0, now = 3;
  attachOnlineCount({
    clock: { setInterval: (run, ms) => { tick = run; every = ms; } },
    broadcast: (type, n) => sent.push([type, n]),
  }, () => now);
  assert.equal(every, ONLINE_EVERY_MS);
  tick(); tick();
  now = 4; tick(); tick();
  assert.deepEqual(sent, [[S2C.online, 3], [S2C.online, 4]]);
});

test("a player on the meadow and a player in town both see two", async (t) => {
  const services = tempSaves(t).open({ sqlite: { checkpointWorker: false } });
  const server = await bootFreePort(createServer(services));
  const before = onlineCount();
  try {
    const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
    const walker = await services.save.loadOrCreatePlayer("online-town", "OnlineTown");
    await services.world!.setLastMap(walker.playerId, "town");
    const town = await server.sdk.joinOrCreate(ROOM_TOWN, { playerKey: "online-town", name: "OnlineTown" });
    const seenTown: number[] = [];
    town.onMessage(S2C.online, (n: number) => seenTown.push(n));
    town.onMessage("*", () => {});
    const hunter = await join(server, room, "online-field", "OnlineField");
    const seenField: number[] = [];
    hunter.sdk.onMessage(S2C.online, (n: number) => seenField.push(n));
    await until(() => seenField.at(-1) === before + 2, "the field tells the arriving player", ONLINE_EVERY_MS + 3000);
    await until(() => seenTown.at(-1) === before + 2, "the town hears about the newcomer", ONLINE_EVERY_MS + 3000);
    assert.equal(onlineCount(), before + 2);
  } finally {
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
  }
});
