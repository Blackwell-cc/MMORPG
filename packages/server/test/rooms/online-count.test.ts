// (G15.86 owner, 2 Jan 2027) The line above the menu buttons shows everybody in the game, not only the people on this map.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { S2C, type OnlineEvent } from "@upclass/shared";
import { ROOM_TOWN } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { attachOnlineCount, ONLINE_EVERY_MS, onlineCount } from "../../src/world/online-count.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, until } from "./helpers.ts";

test("a room repeats the count only when it changed", () => {
  const sent: unknown[] = [];
  let tick = () => {}, every = 0, now = 3, day = 9;
  attachOnlineCount({
    clock: { setInterval: (run, ms) => { tick = run; every = ms; } },
    broadcast: (type, n) => sent.push([type, n]),
  }, () => ({ now, day }));
  assert.equal(every, ONLINE_EVERY_MS);
  tick(); tick();
  now = 4; tick(); tick();
  day = 10; tick(); tick();
  assert.deepEqual(sent, [{ now: 3, day: 9 }, { now: 4, day: 9 }, { now: 4, day: 10 }].map((e) => [S2C.online, e]));
});

test("a player on the meadow and a player in town both see two", async (t) => {
  const services = tempSaves(t).open({ sqlite: { checkpointWorker: false } });
  const server = await bootFreePort(createServer(services));
  resetPresence();
  try {
    const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
    const walker = await services.save.loadOrCreatePlayer("online-town", "OnlineTown");
    await services.world!.setLastMap(walker.playerId, "town");
    const town = await server.sdk.joinOrCreate(ROOM_TOWN, { playerKey: "online-town", name: "OnlineTown" });
    const seenTown: OnlineEvent[] = [];
    town.onMessage(S2C.online, (n: OnlineEvent) => seenTown.push(n));
    town.onMessage("*", () => {});
    const hunter = await join(server, room, "online-field", "OnlineField");
    const seenField: OnlineEvent[] = [];
    hunter.sdk.onMessage(S2C.online, (n: OnlineEvent) => seenField.push(n));
    await until(() => seenField.at(-1)?.now === 2, "the field tells the arriving player", ONLINE_EVERY_MS + 3000);
    await until(() => seenTown.at(-1)?.now === 2, "the town hears about the newcomer", ONLINE_EVERY_MS + 3000);
    assert.deepEqual(onlineCount(), { now: 2, day: 2 });
  } finally {
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
  }
});

test("played in 24 hours counts people, not characters, and forgets older visits", (t) => {
  const saves = tempSaves(t), services = saves.open({ sqlite: { checkpointWorker: false } });
  const db = new DatabaseSync(saves.file), now = Date.now(), hour = 3600_000;
  const visit = (id: string, key: string, hoursAgo: number, table = "player_vitals") => {
    db.prepare("INSERT OR IGNORE INTO players (player_id, player_key, name, created_at, updated_at) VALUES (?,?,?,?,?)").run(id, key, id, now, now);
    db.prepare(table === "player_vitals" ? "INSERT INTO player_vitals (player_id,map_id,hp,mp,saved_at) VALUES (?,'town-01',1,0,?)" : "INSERT INTO player_spots (player_id,map_id,x,y,saved_at) VALUES (?,'town-01',1,1,?)").run(id, now - hoursAgo * hour);
  };
  visit("p1", "account.one.1", 1);
  visit("p2", "account.one.2", 5); // the same person's second character
  visit("p3", "deleted.123.account.one.3", 2);
  visit("p4", "account.two.1", 23, "player_spots");
  visit("p5", "account.old.1", 25);
  db.close();
  assert.deepEqual(services.visits!.playedSince(now - 24 * hour).sort(), ["one", "two"]);
});
