// (G18.25 แชมป์ 22 ธ.ค. 2026) ห้องทุ่งจริง + SQLite จริง: ใบรับรางวัลมอนอยู่ครบตอนห้องเปิด ลบได้หลังห้องปิดครบเวลารอ
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { killRewardRoom, roomRewardsInUse } from "../../src/persistence/room-rewards.ts";
import { startRewardSweeper } from "../../src/persistence/reward-sweeper.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until } from "./helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-reward-sweep-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

function rewardIds(playerId: string): string[] {
  const raw = new DatabaseSync(file, { readOnly: true });
  try {
    return (raw.prepare("SELECT reward_id FROM applied_rewards WHERE player_id = ?").all(playerId) as { reward_id: string }[]).map((r) => r.reward_id);
  } finally {
    raw.close();
  }
}

async function sweep(now: number): Promise<number> {
  const sweeper = startRewardSweeper(services.save, { pauseMs: 0, now: () => now, log: () => {} });
  sweeper.request();
  await sweeper.idle();
  sweeper.stop();
  return sweeper.deleted;
}

test("G18.25 ห้องจริง: ฆ่าสไลม์แล้วใบรับใช้รหัสห้องนี้ · กวาดตอนห้องเปิดไม่ลบ · ห้องปิดครบเวลารอแล้วลบ EXP ยังอยู่", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "reward-sweep-a", "A");
  const playerId = ((room as any).runtimes.get(a.sessionId) as { playerId: string }).playerId;
  assert.equal(roomRewardsInUse(room.roomId), true, "ห้องเปิดแล้วลงทะเบียนตั้งแต่ onCreate");

  for (let i = 0; i < 12 && a.rewards.length === 0; i++) {
    const m = (room as FieldRoom).monster("slime-1")!.state;
    await sendAndWait(room, a, C2S.attack, { requestId: newRequestId("sweep"), kind: "basic", aimX: m.x, aimY: m.y });
    room.advance(450);
  }
  await until(() => a.rewards.length >= 1, "ได้รางวัลจากสไลม์");
  const ids = rewardIds(playerId);
  assert.equal(ids.length, 1);
  assert.equal(killRewardRoom(ids[0]!, playerId), room.roomId, "รหัสใบรับขึ้นต้นด้วยรหัสห้องนี้");
  const exp = a.rewards[0]!.exp;

  assert.equal(await sweep(Date.now() + 10 * 60_000), 0, "ห้องยังเปิด: ไม่ลบ แม้เวลาผ่านไปนาน");
  assert.deepEqual(rewardIds(playerId), ids);

  const roomId = room.roomId;
  await a.sdk.leave();
  await until(() => !roomRewardsInUse(roomId, Date.now(), 0), "ห้องปิดแล้ว (onDispose)", 5000);
  assert.equal(roomRewardsInUse(roomId), true, "เพิ่งปิด: ยังอยู่ในเวลารอ");
  assert.equal(await sweep(Date.now()), 0, "ยังไม่ครบเวลารอ: ไม่ลบ");
  assert.equal(await sweep(Date.now() + 5 * 60_000 + 1), 1, "ครบเวลารอ: ลบ");
  assert.deepEqual(rewardIds(playerId), []);
  assert.equal((await services.save.loadOrCreatePlayer("reward-sweep-a", "A")).exp, exp, "EXP ที่ได้อยู่ครบ");
});
