import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { C2S, FIRST_MAP } from "@upclass/shared";
import { BP_DAY, BP_THAI_OFFSET } from "@upclass/shared/battle-pass.ts";
import { createServer } from "../../src/app.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until } from "./helpers.ts";

test("Battle Pass records a genuine FieldRoom combat kill", async (t) => {
  const day = Math.floor((Date.now() + BP_THAI_OFFSET) / BP_DAY);
  const monday = day - ((day + 3) % 7);
  const previous = process.env.UPCLASS_BATTLE_PASS_START;
  process.env.UPCLASS_BATTLE_PASS_START = new Date(monday * BP_DAY - BP_THAI_OFFSET).toISOString();
  t.after(() => {
    if (previous === undefined) delete process.env.UPCLASS_BATTLE_PASS_START;
    else process.env.UPCLASS_BATTLE_PASS_START = previous;
  });
  const saves = tempSaves(t);
  const services = saves.open({ sqlite: { checkpointWorker: false } });
  const key = "battle-pass-real-hunter";
  const player = await services.save.loadOrCreatePlayer(key, "PassHunter");
  const db = new DatabaseSync(saves.file);
  db.prepare("UPDATE players SET level=10,job_id='warrior',job_level=10,name_chosen=1 WHERE player_id=?").run(player.playerId);
  db.close();
  await services.world!.setLastMap(player.playerId, FIRST_MAP.id);
  const server = await bootFreePort(createServer(services));
  try {
    const { room } = await makeRoom(server, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
    const hunter = await join(server, room, key, "PassHunter");
    assert.equal(services.battlePass!.state(player.playerId).unlocked, true);
    for (let i = 0; i < 8 && hunter.rewards.length === 0; i++) {
      const monster = room.monster("slime-1")!.state;
      if (monster.hp <= 0) break;
      await sendAndWait(room, hunter, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: monster.x, aimY: monster.y });
      room.advance(450);
    }
    await until(() => services.battlePass!.state(player.playerId).missions.find(m => m.id === "daily-kill")!.progress === 1, "actual combat recorded");
    assert.equal(services.battlePass!.state(player.playerId).missions.find(m => m.id === "daily-kill")!.progress, 1);
  } finally {
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
  }
});
