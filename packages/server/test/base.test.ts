// ทดสอบฐาน: ผู้เล่น 2 คนเข้าห้องเดียวกันแล้วเห็นกัน และเดินแล้วอีกคนเห็นตำแหน่งเปลี่ยน
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "./rooms/boot-free-port.ts";
import { C2S, ROOM_FIELD } from "@upclass/shared";
import { createServer } from "../src/app.ts";

let colyseus: ColyseusTestServer;
before(async () => { colyseus = await bootFreePort(createServer()); });
after(async () => { await colyseus.shutdown(); });

test("สองคนเข้าห้องแล้วเห็นกันและเห็นการเดิน", async () => {
  const room = await colyseus.createRoom(ROOM_FIELD, {});
  const a = await colyseus.connectTo(room, { playerKey: "player-key-a", name: "A" });
  const b = await colyseus.connectTo(room, { playerKey: "player-key-b", name: "B" });
  await room.waitForNextPatch();
  assert.equal(room.state.players.size, 2);

  const before = room.state.players.get(a.sessionId)!.x;
  a.send(C2S.input, { seq: 1, moveX: 1, moveY: 0 });
  await new Promise((r) => setTimeout(r, 300));
  await b.waitForNextPatch();
  const seenByB = (b.state as any).players.get(a.sessionId).x;
  assert.ok(seenByB > before, `B ควรเห็น A เดินไปทางขวา (${before} -> ${seenByB})`);
});
