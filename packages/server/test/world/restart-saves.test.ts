// ปิดเซิร์ฟเวอร์ระหว่างที่การบันทึกยังค้าง แล้วเปิดใหม่ด้วยไฟล์ SQLite เดิม (ไฟล์ทิ้งได้) · เจ้าของไฟล์: ลูกทีม ข (13 ธ.ค. 2026)
// ใช้ผังจริงที่เปิดประตูเมืองแล้ว (ทุ่ง town-gate ↔ เมือง v69 meadow-gate) ไม่ใส่ผังทดสอบ
// 1. ปิดแบบ Ctrl+C (ห้องปิดก่อน แล้วปิดไฟล์บันทึก ลำดับเดียวกับ src/index.ts) ตอนระบบบันทึกช้า: ห้องต้องรองานให้เสร็จก่อนปิดไฟล์
// 2. ตายกะทันหัน (ฆ่าโปรเซส ไม่ปิดไฟล์): ทุกอย่างที่ตอบผู้เล่นไปแล้วต้องยังอยู่ และส่งซ้ำไม่ได้ซ้ำ
// 3. (เทสต์สุดท้ายของไฟล์) ปิดจริงทางเดียวกับ Ctrl+C: gracefullyShutdown แล้ว onShutdown ปิดไฟล์ (แบบ src/index.ts)
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { fileURLToPath } from "node:url";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S,
  FIRST_MAP,
  PICKUP_RANGE,
  ROOM_FIELD,
  S2C,
  readJoinRedirect,
  type InventorySnapshot,
  type JoinRedirect,
  type PickupResult,
  type QuestEvent,
  type RewardEvent,
  type TransferEvent,
} from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MEADOW_01, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { FIRST_STEPS_QUEST } from "@upclass/shared/data/quests.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { TOWN_01_SPOTS } from "@upclass/shared/data/town-01.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { applyExpGain } from "@upclass/shared/rules/progression.ts";
// Exercise first-steps on a server without the replacement tutorial.
// The tutorial-enabled journey is tested in tutorial-room.test.ts.
function legacyQuests({ tutorial: _tutorial, ...rest }: DurableServices) { return rest; }

import { createServer } from "../../src/app.ts";
import { setServices } from "../../src/services.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-restart-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(legacyQuests(services)));
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

/** ประตูเมืองในทุ่ง (ผังจริง เปิดแล้ว) · จุดเริ่มทดสอบใต้ประตู 340 px มีสไลม์ 1 ตัวข้าง ๆ */
const GATE = MEADOW_01.links!.find((l) => l.id === "town-gate")!;
const TOWN_GATE = TOWN_01.links!.find((l) => l.id === "meadow-gate")!;
const FIELD_START = { x: GATE.x, y: GATE.y - 340 };
const CLERK = TOWN_01_SPOTS.clerk;
const TO_FIELD: JoinRedirect = { reason: "wrong-map", mapId: FIRST_MAP.id, roomName: ROOM_FIELD };
const TO_TOWN: JoinRedirect = { reason: "wrong-map", mapId: TOWN_MAP_ID, roomName: ROOM_TOWN };

let clock: ManualClock;
let opened: (FieldRoom | TownRoom)[] = [];

beforeEach(() => {
  clock = { t: 5_000_000 };
  resetTransferDesk();
  resetPresence();
  configureFieldRoom({
    manualClock: clock,
    random: () => 0.1,
    slimeSpawns: [{ x: FIELD_START.x + 60, y: FIELD_START.y }],
    playerSpawn: FIELD_START,
    playerSpawnJitter: 0,
  });
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
});
afterEach(async () => {
  setServices(legacyQuests(services));
  for (const r of opened) await r.disconnect().catch(() => {});
  opened = [];
  resetFieldRoomConfig();
  resetTownRoomConfig();
  resetEntry();
  resetTransferDesk();
  resetPresence();
  await colyseus.cleanup();
});

async function openRooms(): Promise<{ field: FieldRoom; town: TownRoom }> {
  const field = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const town = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  field.autoDispose = false;
  town.autoDispose = false;
  opened.push(field, town);
  return { field, town };
}

interface Player {
  sdk: SdkRoom;
  sessionId: string;
  transfers: TransferEvent[];
  rewards: RewardEvent[];
  quests: QuestEvent[];
  inventories: InventorySnapshot[];
  pickups: PickupResult[];
  answers: unknown[];
}

async function enter(room: FieldRoom | TownRoom, playerKey: string, extra: Record<string, unknown> = {}): Promise<Player> {
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Restart", ...extra })) as SdkRoom;
  const p: Player = { sdk, sessionId: sdk.sessionId, transfers: [], rewards: [], quests: [], inventories: [], pickups: [], answers: [] };
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => p.transfers.push(m));
  sdk.onMessage(S2C.reward, (m: RewardEvent) => p.rewards.push(m));
  sdk.onMessage(S2C.quest, (m: QuestEvent) => p.quests.push(m));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => p.inventories.push(m));
  sdk.onMessage(S2C.pickupResult, (m: PickupResult) => p.pickups.push(m));
  sdk.onMessage(S2C.interaction, (m: unknown) => p.answers.push(m));
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  return p;
}

async function redirected(join: Promise<unknown>): Promise<JoinRedirect> {
  try {
    await join;
  } catch (err) {
    const r = readJoinRedirect(err);
    if (r) return r;
    throw err;
  }
  assert.fail("ควรถูกปฏิเสธพร้อมบอกห้องที่ถูก");
}

async function until(check: () => boolean, label: string, timeoutMs = 3000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}

function me(room: FieldRoom | TownRoom, p: Player) {
  return room.state.players.get(p.sessionId)!;
}

/** กดเดินทิศเดียวค้าง ms มิลลิวินาที (เวลาห้อง) แล้วปล่อย */
async function walk(room: FieldRoom | TownRoom, p: Player, moveX: number, moveY: number, ms: number) {
  const moved = (room as any).waitForMessage(C2S.input);
  p.sdk.send(C2S.input, { seq: 1, moveX, moveY });
  await moved;
  room.advance(ms);
  const stopped = (room as any).waitForMessage(C2S.input);
  p.sdk.send(C2S.input, { seq: 2, moveX: 0, moveY: 0 });
  await stopped;
}

/** เดินขึ้นเข้าวงประตูเมืองจนได้ตั๋ว */
async function walkToGate(field: FieldRoom, p: Player): Promise<TransferEvent> {
  const before = p.transfers.length;
  const moved = (field as any).waitForMessage(C2S.input);
  p.sdk.send(C2S.input, { seq: 1, moveX: 0, moveY: 1 });
  await moved;
  field.advance(2500);
  await until(() => p.transfers.length === before + 1, "ได้ตั๋วไปเมือง");
  return p.transfers[before]!;
}

/** ตีสไลม์ข้างตัวจนตาย (ไม่รอรางวัล เพราะบางเทสต์ค้างการบันทึกไว้) คืนของที่ตกในระยะเก็บ */
async function killSlime(field: FieldRoom, p: Player) {
  const myId = me(field, p).id;
  for (let i = 0; i < 12 && field.state.drops.size === 0; i++) {
    const m = field.monster("slime-1")!.state;
    const handled = (field as any).waitForMessage(C2S.attack);
    p.sdk.send(C2S.attack, { requestId: `restart-hit-${i}`, kind: "basic", aimX: m.x, aimY: m.y });
    await handled;
    field.advance(450);
    await new Promise((r) => setTimeout(r, 20));
  }
  const at = me(field, p);
  const drop = [...field.state.drops.values()].find(
    (d) => d.priorityOwnerId === myId && Math.hypot(d.x - at.x, d.y - at.y) <= PICKUP_RANGE,
  );
  assert.ok(drop, "สไลม์ตายและมีของตกในระยะเก็บ");
  return { id: drop.id, itemTypeId: drop.itemTypeId, qty: drop.qty };
}

const qtyOf = (stacks: { itemTypeId: string; qty: number }[] | undefined, itemTypeId: string) =>
  (stacks ?? []).filter((s) => s.itemTypeId === itemTypeId).reduce((sum, s) => sum + s.qty, 0);

interface Gate {
  /** ปล่อยคำสั่งบันทึกชื่อนี้ (ทุกตัวที่ค้างอยู่และที่จะมา) */
  release(name: string): void;
  /** ชื่อคำสั่งที่ทำให้ช้า */
  names: string[];
  /** ชื่อคำสั่งบันทึกที่กำลังรอ ตามลำดับที่เรียก */
  waiting: string[];
  /** อาร์กิวเมนต์ของแต่ละคำสั่งที่ค้าง (ใช้ส่งซ้ำหลังเปิดใหม่) */
  calls: { name: string; args: unknown[] }[];
}

/**
 * ระบบบันทึกช้า: คำสั่งที่ระบุค้างไว้จนกว่า release(ชื่อ) แล้วจึงเขียนจริง (แต่ละชื่อปล่อยแยกกัน)
 * ถ้าไฟล์บันทึกปิดไปก่อน การเขียนจริงจะล้ม (ข้อมูลหาย) ซึ่งเทสต์จับได้ตอนเปิดใหม่
 */
function slowSaves(names: { save?: string[]; loot?: string[]; world?: string[] }): Gate {
  const all = [...(names.save ?? []), ...(names.loot ?? []), ...(names.world ?? [])];
  const opens = new Map<string, () => void>();
  const gates = new Map(all.map((n) => [n, new Promise<void>((resolve) => opens.set(n, resolve))]));
  const g: Gate = { release: (n) => opens.get(n)!(), names: all, waiting: [], calls: [] };
  const wrap = <T extends object>(target: T, slow: string[]): T =>
    new Proxy(target, {
      get(t, key) {
        const value = Reflect.get(t, key, t);
        if (typeof value !== "function") return value;
        if (!slow.includes(String(key))) return value.bind(t);
        return async (...args: unknown[]) => {
          g.waiting.push(String(key));
          g.calls.push({ name: String(key), args });
          await gates.get(String(key));
          return value.apply(t, args);
        };
      },
    });
  setServices({
    ...legacyQuests(services),
    save: wrap(services.save, names.save ?? []),
    loot: wrap(services.loot, names.loot ?? []),
    world: wrap(services.world, names.world ?? []),
  });
  return g;
}

/**
 * ปิดเซิร์ฟเวอร์ลำดับเดียวกับ Ctrl+C (ปิดห้องทั้งหมดก่อน แล้วปิดไฟล์บันทึก) ขณะการบันทึกยังค้าง
 * ระบบบันทึกเสร็จทีละคำสั่งหลังเริ่มปิดไปแล้ว 40, 120, 200 ... ms ตามลำดับ order
 * (ห่างกันพอที่ถ้ารอแค่บางงาน งานหลังจะยังค้างตอนปิดไฟล์ แล้วหาย) · แล้วเปิดไฟล์เดิมใหม่เหมือนเปิดโปรเซสใหม่
 */
async function restartWhileSaving(gate: Gate, order: string[] = gate.names) {
  const closing = (async () => {
    await colyseus.cleanup();
    await services.save.close();
  })();
  order.forEach((n, i) => setTimeout(() => gate.release(n), 40 + 80 * i));
  await closing;
  opened = [];
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(file);
  setServices(legacyQuests(services));
}

test("ทุ่ง ฆ่าสไลม์ เก็บของ → เมือง คุยเจ้าหน้าที่ → ปิดเซิร์ฟเวอร์ตอนภารกิจยังบันทึก → เปิดใหม่: กลับเมือง EXP ของ ภารกิจครบ ไม่ซ้ำ", async () => {
  const KEY = "restart-key-town";
  let { field, town } = await openRooms();
  const p = await enter(field, KEY);
  const id = me(field, p).id;

  // ทุ่ง: ฆ่าสไลม์ (EXP) เก็บของ
  const loot = await killSlime(field, p);
  await until(() => p.rewards.length === 1, "ได้ EXP");
  const handled = (field as any).waitForMessage(C2S.pickup);
  p.sdk.send(C2S.pickup, { requestId: "restart-pick-1", dropId: loot.id });
  await handled;
  await until(() => p.pickups.length === 1 && p.pickups[0]!.ok, "เก็บของได้");
  const earned = { level: me(field, p).level, exp: me(field, p).exp };
  assert.deepEqual(earned, (({ level, exp }) => ({ level, exp }))(applyExpGain(1, 0, SLIME_LEAF.exp)));

  // เข้าเมืองทางประตู (ลำดับของเครื่องผู้เล่น: ออกทุ่ง แล้วเข้าเมืองด้วยตั๋ว)
  const ticket = await walkToGate(field, p);
  assert.equal(ticket.roomName, ROOM_TOWN);
  await p.sdk.leave();
  const q = await enter(town, KEY, { transferTicket: ticket.ticket });
  assert.deepEqual({ x: me(town, q).x, y: me(town, q).y }, TOWN_GATE.arrive);

  // เดินจากใต้ประตูเมืองไปหาเจ้าหน้าที่กิลด์ (ผังชนจริง v69): ลงใต้ถึงแนวเดียวกับเจ้าหน้าที่ แล้วไปตะวันตกจนชนอาคารกิลด์
  await walk(town, q, 0, 1, Math.round(((CLERK.y - TOWN_GATE.arrive.y) / PLAYER.walkSpeed) * 1000));
  await walk(town, q, -1, 0, Math.round((2090 / PLAYER.walkSpeed) * 1000)); // ระยะเท่าเดิม (9.5 วินาทีที่ 220)
  const at = me(town, q);
  assert.ok(Math.hypot(CLERK.x - at.x, CLERK.y - at.y) <= TALK_RANGE, `อยู่ในระยะคุย (${Math.round(at.x)}, ${Math.round(at.y)})`);

  // คุย: ภารกิจกำลังบันทึก (ช้า) แล้วปิดเซิร์ฟเวอร์ทันที
  const gate = slowSaves({ world: ["advanceQuest"] });
  q.sdk.send(C2S.interact, { requestId: "restart-talk-1", targetId: "guild-clerk" });
  await until(() => gate.waiting.includes("advanceQuest"), "ภารกิจกำลังบันทึก");
  await restartWhileSaving(gate);

  // เปิดใหม่ เข้าเกมใหม่ (ไม่มีตั๋ว): ทุ่งบอกให้ไปเมือง · เมืองรับ
  ({ field, town } = await openRooms());
  assert.deepEqual(await redirected(enter(field, KEY)), TO_TOWN);
  const back = await enter(town, KEY);
  assert.equal(me(town, back).id, id);
  assert.deepEqual({ level: me(town, back).level, exp: me(town, back).exp }, earned, "EXP ครบ ไม่ซ้ำ");
  await until(() => back.inventories.length >= 1 && back.quests.length >= 1, "ได้กระเป๋าและภารกิจ");
  assert.equal(qtyOf(back.inventories[0]!.stacks, loot.itemTypeId), loot.qty, "ของครบ ไม่ซ้ำ");
  assert.deepEqual(back.quests[0]!.quests.find((x) => x.questId === FIRST_STEPS_QUEST.id), {
    questId: FIRST_STEPS_QUEST.id,
    progress: 1,
    goal: FIRST_STEPS_QUEST.goal,
    completed: true,
  });

  // ฐานข้อมูลตรงกัน: ของ 1 กอง ภารกิจ 1/1 แมพล่าสุดเมือง
  assert.equal(qtyOf(await services.save.getInventory(id), loot.itemTypeId), loot.qty);
  assert.deepEqual(await services.world.getQuests(id), [{ questId: FIRST_STEPS_QUEST.id, progress: 1, goal: 1, completed: true }]);
  assert.equal(await services.world.getLastMap(id), TOWN_MAP_ID);
});

// สองลำดับ: งานที่เสร็จทีหลังสุดสลับกัน ถ้าห้องรอแค่งานใดงานหนึ่ง อีกงานจะหายในลำดับใดลำดับหนึ่ง
for (const order of [
  ["pickup", "applyKillReward"],
  ["applyKillReward", "pickup"],
]) test(`ปิดเซิร์ฟเวอร์ตอนถือตั๋ว ขณะ EXP และของที่เก็บยังบันทึก (เสร็จตามลำดับ ${order.join(" → ")}) → เปิดใหม่: ตั๋วหาย กลับทุ่ง EXP ของครบครั้งเดียว ส่งซ้ำไม่ได้เพิ่ม`, async () => {
  const KEY = `restart-key-ticket-${order[0]}`;
  let { field, town } = await openRooms();
  const p = await enter(field, KEY);
  const id = me(field, p).id;

  // ระบบบันทึกช้าตั้งแต่ก่อนฆ่า: EXP และการเก็บของค้างทั้งคู่ · ตอนปิดเสร็จตาม order (40 ms แล้ว 120 ms)
  const gate = slowSaves({ save: ["applyKillReward"], loot: ["pickup"] });
  const loot = await killSlime(field, p);
  await until(() => gate.waiting.includes("applyKillReward"), "EXP กำลังบันทึก");
  p.sdk.send(C2S.pickup, { requestId: "restart-pick-2", dropId: loot.id });
  await until(() => gate.waiting.includes("pickup"), "การเก็บของกำลังบันทึก");
  assert.equal(p.rewards.length, 0, "ยังไม่แจ้ง EXP (แจ้งหลังบันทึกเสร็จเท่านั้น)");
  const ticket = await walkToGate(field, p);

  await restartWhileSaving(gate, order);
  ({ field, town } = await openRooms());

  // ตั๋วอยู่ในหน่วยความจำ หายไปกับเซิร์ฟเวอร์เก่า · แมพล่าสุดยังเป็นทุ่ง (ยังไม่ถึงเมือง)
  assert.deepEqual(await redirected(enter(town, KEY, { transferTicket: ticket.ticket })), TO_FIELD);
  assert.deepEqual(await redirected(enter(town, KEY)), TO_FIELD);
  const back = await enter(field, KEY);
  assert.equal(me(field, back).id, id);
  assert.deepEqual({ x: me(field, back).x, y: me(field, back).y }, GATE.arrive, "ปิดตอนยืนในวงประตู: เกิดหน้าประตู (G1.30)");
  const expected = applyExpGain(1, 0, SLIME_LEAF.exp);
  assert.deepEqual({ level: me(field, back).level, exp: me(field, back).exp }, { level: expected.level, exp: expected.exp }, "EXP ที่ค้างตอนปิดบันทึกครบ");
  await until(() => back.inventories.length >= 1, "ได้กระเป๋า");
  assert.equal(qtyOf(back.inventories[0]!.stacks, loot.itemTypeId), loot.qty, "ของที่ค้างตอนปิดเข้ากระเป๋าครบ");

  // ส่งซ้ำแบบเดิมเป๊ะ (เช่นเครื่องผู้เล่นส่งใหม่ หรือระบบลองใหม่): ไม่ได้ EXP ไม่ได้ของเพิ่ม
  const rewardCall = gate.calls.find((c) => c.name === "applyKillReward")!;
  const pickCall = gate.calls.find((c) => c.name === "pickup")!;
  await services.save.applyKillReward(rewardCall.args[0] as Parameters<typeof services.save.applyKillReward>[0]);
  const replay = await services.loot.pickup(pickCall.args[0] as Parameters<typeof services.loot.pickup>[0]);
  assert.equal(replay.ok, true, "คำขอเก็บเดิมได้ผลเดิม");
  const after = await services.save.loadOrCreatePlayer(KEY, "Restart");
  assert.deepEqual({ level: after.level, exp: after.exp }, { level: expected.level, exp: expected.exp });
  assert.equal(qtyOf(await services.save.getInventory(id), loot.itemTypeId), loot.qty);
});

/** โปรเซสลูกบันทึกตามลำดับเกมจริงแล้วถูกฆ่า (ดู crash-child.ts) · คืนสิ่งที่รายงานก่อนตาย */
async function crashChild(crashFile: string, key: string, mode?: "map-last") {
  const args = ["--import", "tsx", fileURLToPath(new URL("./crash-child.ts", import.meta.url)), crashFile, key];
  if (mode) args.push(mode);
  const child = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  let err = "";
  child.stdout.on("data", (b) => (out += b));
  child.stderr.on("data", (b) => (err += b));
  const exit = await new Promise<{ code: number | null; signal: string | null }>((resolve) =>
    child.on("exit", (code, signal) => resolve({ code, signal })),
  );
  assert.ok(out.trim(), `โปรเซสลูกรายงานก่อนตาย (stderr: ${err.slice(0, 300)})`);
  assert.notEqual(exit.code, 0, "โปรเซสลูกตายแบบถูกฆ่า ไม่ได้ออกปกติ");
  const done = JSON.parse(out.trim().split("\n").at(-1)!) as {
    playerId: string;
    reward: Parameters<DurableServices["save"]["applyKillReward"]>[0];
    pick: Parameters<DurableServices["loot"]["pickup"]>[0];
    picked: PickupResult;
  };
  assert.equal(done.picked.ok, true);
  return done;
}

test("ตายกะทันหัน (ฆ่าโปรเซส ไม่ปิดไฟล์): สิ่งที่ตอบผู้เล่นแล้วยังอยู่ครบ เข้าเกมใหม่กลับเมือง ส่งซ้ำไม่ได้ซ้ำ", async () => {
  const KEY = "restart-key-crash";
  const crashFile = joinPath(dir, "crash.sqlite");
  const done = await crashChild(crashFile, KEY);

  // เปิดไฟล์ที่ไม่ได้ปิด (มี -wal ค้าง) ด้วยเซิร์ฟเวอร์ตัวนี้
  services.save.close();
  services = createDurableServices(crashFile);
  setServices(legacyQuests(services));
  try {
    const { field, town } = await openRooms();
    assert.deepEqual(await redirected(enter(field, KEY)), TO_TOWN, "แมพล่าสุด = เมือง");
    const back = await enter(town, KEY);
    assert.equal(me(town, back).id, done.playerId);
    assert.deepEqual({ level: me(town, back).level, exp: me(town, back).exp }, { level: 1, exp: 12 });
    await until(() => back.inventories.length >= 1 && back.quests.length >= 1, "ได้กระเป๋าและภารกิจ");
    assert.equal(qtyOf(back.inventories[0]!.stacks, ITEM.coin), 3);
    assert.equal(back.quests[0]!.quests.find((x) => x.questId === FIRST_STEPS_QUEST.id)?.progress, 1);

    // ส่งซ้ำทุกอย่าง: ไม่ได้เพิ่ม
    await services.save.applyKillReward(done.reward);
    assert.deepEqual(await services.loot.pickup(done.pick), done.picked);
    await services.world.advanceQuest({ playerId: done.playerId, questId: FIRST_STEPS_QUEST.id, eventId: "crash:talk-1", goal: 1 });
    const after = await services.save.loadOrCreatePlayer(KEY, "Restart");
    assert.deepEqual({ level: after.level, exp: after.exp }, { level: 1, exp: 12 });
    assert.equal(qtyOf(await services.save.getInventory(done.playerId), ITEM.coin), 3);
    assert.deepEqual(await services.world.getQuests(done.playerId), [{ questId: FIRST_STEPS_QUEST.id, progress: 1, goal: 1, completed: true }]);
  } finally {
    await colyseus.cleanup();
    opened = [];
    await services.save.close();
    services = createDurableServices(file);
    setServices(legacyQuests(services));
  }
});

test("ตายกะทันหันทันทีหลังจดแมพล่าสุด (รายการเดียวที่ไม่รอดิสก์): เปิดใหม่ได้แมพล่าสุดใหม่ (ค้างในแคชของระบบ โปรเซสตายไม่หาย) ของ EXP ภารกิจครบ", async () => {
  const KEY = "restart-key-crash-map";
  const crashFile = joinPath(dir, "crash-map.sqlite");
  const done = await crashChild(crashFile, KEY, "map-last");
  services.save.close();
  services = createDurableServices(crashFile);
  setServices(legacyQuests(services));
  try {
    assert.equal(await services.world.getLastMap(done.playerId), FIRST_MAP.id, "แมพล่าสุด = ทุ่ง (รายการสุดท้ายก่อนตาย)");
    const { field, town } = await openRooms();
    assert.deepEqual(await redirected(enter(town, KEY)), TO_FIELD, "เข้าเกมใหม่ไปทุ่ง");
    const back = await enter(field, KEY);
    assert.equal(me(field, back).id, done.playerId);
    assert.deepEqual({ level: me(field, back).level, exp: me(field, back).exp }, { level: 1, exp: 12 });
    await until(() => back.inventories.length >= 1 && back.quests.length >= 1, "ได้กระเป๋าและภารกิจ");
    assert.equal(qtyOf(back.inventories[0]!.stacks, ITEM.coin), 3);
    assert.equal(back.quests[0]!.quests.find((x) => x.questId === FIRST_STEPS_QUEST.id)?.progress, 1);
  } finally {
    await colyseus.cleanup();
    opened = [];
    await services.save.close();
    services = createDurableServices(file);
    setServices(legacyQuests(services));
  }
});

// ต้องเป็นเทสต์สุดท้าย: ปิดเซิร์ฟเวอร์จริงแล้วเปิดห้องในโปรเซสนี้ไม่ได้อีก (Colyseus จำว่ากำลังปิด)
test("ปิดจริงแบบ Ctrl+C (gracefullyShutdown แล้ว onShutdown ปิดไฟล์ เหมือน src/index.ts) ขณะ EXP ของที่เก็บ และภารกิจยังบันทึก: ไฟล์ปิดหลังงานเสร็จ ข้อมูลครบ", async () => {
  const { field, town } = await openRooms();
  // คนที่ 1 อยู่ทุ่ง ฆ่าสไลม์แล้วกดเก็บ · คนที่ 2 อยู่เมือง (ตัวละครใหม่เริ่มเมืองผ่านเครื่องมือทดสอบ) คุยเจ้าหน้าที่
  const hunter = await enter(field, "restart-key-shutdown-1");
  configureEntry({ newCharacterMap: TOWN_MAP_ID });
  const talker = await enter(town, "restart-key-shutdown-2");
  const hunterId = me(field, hunter).id;
  const talkerId = me(town, talker).id;
  await walk(town, talker, 1, 0, 1000);
  const at = me(town, talker);
  assert.ok(Math.hypot(CLERK.x - at.x, CLERK.y - at.y) <= TALK_RANGE, "คนที่ 2 อยู่ในระยะคุย");

  const gate = slowSaves({ save: ["applyKillReward"], loot: ["pickup"], world: ["advanceQuest"] });
  const loot = await killSlime(field, hunter);
  hunter.sdk.send(C2S.pickup, { requestId: "shutdown-pick-1", dropId: loot.id });
  talker.sdk.send(C2S.interact, { requestId: "shutdown-talk-1", targetId: "guild-clerk" });
  await until(() => ["applyKillReward", "pickup", "advanceQuest"].every((n) => gate.waiting.includes(n)), "ทั้งสามงานกำลังบันทึก");

  const closed: string[] = [];
  const saves = services;
  colyseus.server.onShutdown(async () => {
    closed.push("ปิดไฟล์");
    await saves.save.close();
  });
  const shutting = colyseus.server.gracefullyShutdown(false);
  // ภารกิจในเมืองเสร็จหลังสุด (ปิดจริงรอทุกห้องก่อนปิดไฟล์ งานหลังสุดจึงเป็นตัววัด) · แต่ละห้องแยกกันวัดในเทสต์ 1–3 แล้ว
  ["pickup", "applyKillReward", "advanceQuest"].forEach((n, i) => setTimeout(() => gate.release(n), 40 + 80 * i));
  await shutting;
  assert.equal(closed.length, 1, "ปิดไฟล์ครั้งเดียวตอนปิดเซิร์ฟเวอร์");

  // เปิดไฟล์ใหม่เหมือนเปิดโปรเซสใหม่: ทุกงานที่ค้างตอนกดปิดอยู่ครบ
  services = createDurableServices(file);
  setServices(legacyQuests(services));
  const hunterNow = await services.save.loadOrCreatePlayer("restart-key-shutdown-1", "Restart");
  const expected = applyExpGain(1, 0, SLIME_LEAF.exp);
  assert.deepEqual({ id: hunterNow.playerId, level: hunterNow.level, exp: hunterNow.exp }, { id: hunterId, level: expected.level, exp: expected.exp });
  assert.equal(qtyOf(await services.save.getInventory(hunterId), loot.itemTypeId), loot.qty);
  assert.deepEqual(await services.world.getQuests(talkerId), [{ questId: FIRST_STEPS_QUEST.id, progress: 1, goal: 1, completed: true }]);
});
