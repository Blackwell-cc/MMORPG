// G11.4 / G11.5 แชตผ่านห้องจริง (แชมป์ 16 ธ.ค. 2026) · เมือง + ทุ่ง พร้อมกัน SQLite ชั่วคราว
// ตะขอรับข้อความในทั้งสองห้อง (ไม่ตัดการเชื่อมต่อ) · ช่องโลกข้ามห้อง · กระซิบข้ามห้อง · ชื่อผู้ส่งเป็นชื่อบนหัว
// หลุดแล้วต่อใหม่: ส่งรหัสเดิมได้คำตอบเดิม ไม่ซ้ำ · ระหว่างหลุดไม่ได้รับ · ต่อแล้วได้รับอีก · บล็อกข้ามห้อง
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP, S2C, type ChatBlocksEvent, type ChatEvent, type ChatResult } from "@upclass/shared";
import { ChatRate } from "@upclass/shared/rules/chat.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { ChatService, resetChatService } from "../../src/chat/chat-service.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-chat-room-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
afterEach(async () => {
  resetTownRoomConfig();
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  resetTransferDesk();
  resetChatService();
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

interface Seat {
  sdk: SdkRoom;
  chats: ChatEvent[];
  results: ChatResult[];
  blocks: ChatBlocksEvent[];
}

const QUIET = [S2C.inventory, S2C.quest, S2C.transfer, S2C.action, S2C.hit, S2C.reward, S2C.pickupResult, S2C.growth, S2C.interaction, S2C.storageResult, S2C.nameRequired, S2C.rejected];
function watch(sdk: SdkRoom): Seat {
  const s: Seat = { sdk, chats: [], results: [], blocks: [] };
  sdk.onMessage(S2C.chat, (m: ChatEvent) => s.chats.push(m));
  sdk.onMessage(S2C.chatResult, (m: ChatResult) => s.results.push(m));
  sdk.onMessage(S2C.chatBlocks, (m: ChatBlocksEvent) => s.blocks.push(m));
  for (const t of QUIET) sdk.onMessage(t, () => {});
  return s;
}

async function enter(roomId: string, playerKey: string, name: string, mapId: string): Promise<Seat> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, name);
  await services.world.setLastMap(playerId, mapId);
  const s = watch((await colyseus.sdk.joinById(roomId, { playerKey, name })) as SdkRoom);
  await (s.sdk as any).waitForInitialState();
  return s;
}

async function send(s: Seat, msg: object): Promise<ChatResult> {
  const n = s.results.length;
  s.sdk.send(C2S.chatSend, msg);
  await until(() => s.results.length > n, "คำตอบแชต");
  return s.results[n]!;
}

test("เมือง + ทุ่ง: ช่องโลกข้ามห้อง ชื่อผู้ส่งจากที่นั่ง · กระซิบข้ามห้อง · ต่อใหม่ส่งรหัสเดิมได้ผลเดิม · บล็อกข้ามห้อง", async () => {
  resetChatService(new ChatService({ rate: () => new ChatRate(100, 10_000, 0) }));
  const clock: ManualClock = { t: 4_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
  const town = await colyseus.createRoom(ROOM_TOWN, {});
  const { room: field } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await enter(town.roomId, "chat-room-aaaa", "Aster", TOWN_MAP_ID);
  const b = await enter(field.roomId, "chat-room-bbbb", "ใบไม้", FIRST_MAP.id);

  const r1 = await send(a, { requestId: "a-1", channel: "world", text: "สวัสดีจากเมือง", fromName: "ปลอม" });
  assert.equal(r1.ok, true);
  await until(() => b.chats.length === 1 && a.chats.length === 1, "ทั้งสองห้องได้รับ");
  assert.equal(b.chats[0]!.fromName, "Aster");
  assert.equal(b.chats[0]!.text, "สวัสดีจากเมือง");
  assert.equal(b.chats[0]!.id, r1.messageId);

  const w = await send(b, { requestId: "b-1", channel: "whisper", to: "aster", text: "มียาไหม" });
  assert.equal(w.ok, true);
  await until(() => a.chats.length === 2 && b.chats.length === 2, "กระซิบถึงทั้งสองฝั่ง");
  assert.equal(a.chats[1]!.channel, "whisper");
  assert.equal(a.chats[1]!.toName, "Aster");

  // A หลุด: ระหว่างหลุดไม่ได้รับ · ต่อใหม่แล้วส่งรหัสเดิม = คำตอบเดิม ไม่ส่งซ้ำ
  const token = a.sdk.reconnectionToken;
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(false);
  await until(() => (town.state as any).players.get(a.sdk.sessionId)?.disconnected === true, "A หลุด");
  const lost = await send(b, { requestId: "b-2", channel: "whisper", to: "Aster", text: "อยู่ไหม" });
  assert.equal(lost.reason, "target-unavailable");
  const back = watch(await colyseus.sdk.reconnect(token));
  await until(() => (town.state as any).players.get(back.sdk.sessionId)?.disconnected === false, "A กลับมา");
  const again = await send(back, { requestId: "a-1", channel: "world", text: "สวัสดีจากเมือง" });
  assert.deepEqual(again, r1);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(b.chats.filter((c) => c.id === r1.messageId).length, 1, "ไม่ส่งซ้ำ");
  assert.deepEqual(back.chats.map((c) => c.id), [r1.messageId], "คนส่งได้ข้อความตัวเองคืน (หลุดก่อนได้รับ)");

  // A บล็อก B (รหัสจากบรรทัดแชต) · B ส่งช่องโลก A ไม่ได้รับ
  const bId = b.chats[1]!.fromId; // กระซิบของ B (A กดชื่อ B จากบรรทัดนี้)
  back.sdk.send(C2S.chatBlock, { requestId: "k-1", playerId: bId, block: true });
  await until(() => back.blocks.length === 1, "ผลบล็อก");
  assert.deepEqual(back.blocks[0], { requestId: "k-1", ok: true, blocked: [{ playerId: bId, name: "ใบไม้" }] });
  await send(b, { requestId: "b-3", channel: "world", text: "ขายของ" });
  await until(() => b.chats.length === 3, "B เห็นข้อความตัวเอง");
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(back.chats.filter((c) => c.fromId === bId).length, 0, "A ไม่ได้รับข้อความของคนที่บล็อก");
  back.sdk.send(C2S.chatSync, {});
  await until(() => back.blocks.length === 2, "รายชื่อบล็อกหลังเข้าห้อง");
  assert.deepEqual(back.blocks[1], { blocked: [{ playerId: bId, name: "ใบไม้" }] });
  resetChatService();
});
