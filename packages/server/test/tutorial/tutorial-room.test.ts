// (G10.2 แชมป์ 16 ธ.ค. 2026) บทสอนต่อกัน 9 ขั้นผ่านห้องจริง + SQLite จริง ครบเส้นทาง G10-c1 / V109b
// เมือง: สมัคร (ระยะ ขั้น ส่งซ้ำ) → สวมดาบ → ซื้อยา · ทุ่ง: เข้าแมพ → ล่าสไลม์ 3 → เก็บเยลลี่ · เมือง: กลับถึง → ขาย → ส่งเควส (ธง A ครั้งเดียว)
// ทุกขั้นส่ง S2C.tutorial พร้อมจุดหมาย · เข้าใหม่ได้ขั้นเดิม ไม่มี justFinished ซ้ำ · ภารกิจแรก first-steps คงเดิม
// ตัวเลข (เงิน 12 ยา 12 สไลม์ 3) ค่าทดลอง ยังไม่อนุมัติ
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S,
  FIRST_MAP,
  PICKUP_RANGE,
  S2C,
  type InventorySnapshot,
  type PickupResult,
  type QuestEvent,
  type RejectedEvent,
  type RewardEvent,
  type TutorialEvent,
  type TutorialResult,
} from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { FIRST_STEPS_QUEST } from "@upclass/shared/data/quests.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { TOWN_01 } from "@upclass/shared/data/town-01.ts";
import { TOWN_V69_LANDMARKS } from "@upclass/shared/data/town-v69.generated.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import type { ManualClock } from "../../src/rooms/config.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { configureEntry, GAME_NEW_CHARACTER_MAP, resetEntry } from "../../src/world/entry.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(":memory:");
  colyseus = await bootFreePort(createServer(services));
});
afterEach(() => {
  resetEntry();
  resetTownRoomConfig();
  resetFieldRoomConfig();
});
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
});

const CLERK = NPC_BY_ID.get("guild-clerk")!;
const POTIONS = NPC_BY_ID.get("potion-seller")!;
const BUYER = NPC_BY_ID.get("town-buyer")!;

interface Client {
  sdk: SdkRoom;
  playerId: string;
  quests: QuestEvent[];
  tutorials: TutorialEvent[];
  results: TutorialResult[];
  rejected: RejectedEvent[];
  inventories: InventorySnapshot[];
  rewards: RewardEvent[];
  pickups: PickupResult[];
  other: { type: string; msg: any }[];
}

function watch(sdk: SdkRoom, playerId: string): Client {
  const c: Client = { sdk, playerId, quests: [], tutorials: [], results: [], rejected: [], inventories: [], rewards: [], pickups: [], other: [] };
  sdk.onMessage(S2C.quest, (m: QuestEvent) => c.quests.push(m));
  sdk.onMessage(S2C.tutorial, (m: TutorialEvent) => c.tutorials.push(m));
  sdk.onMessage(S2C.tutorialResult, (m: TutorialResult) => c.results.push(m));
  sdk.onMessage(S2C.rejected, (m: RejectedEvent) => c.rejected.push(m));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => c.inventories.push(m));
  sdk.onMessage(S2C.reward, (m: RewardEvent) => c.rewards.push(m));
  sdk.onMessage(S2C.pickupResult, (m: PickupResult) => c.pickups.push(m));
  for (const type of [S2C.equipResult, S2C.buyResult, S2C.sellResult, S2C.interaction]) sdk.onMessage(type, (msg: any) => c.other.push({ type, msg }));
  for (const type of [S2C.transfer, S2C.action, S2C.hit, S2C.growth]) sdk.onMessage(type, () => {});
  return c;
}

const tutorialOf = (c: Client) => c.tutorials.at(-1);
const bag = (c: Client) => c.inventories.at(-1)!;
const qty = (c: Client, id: string) => bag(c).stacks.filter((s) => s.itemTypeId === id).reduce((n, s) => n + s.qty, 0);

async function enterTown(playerKey: string): Promise<{ room: TownRoom; c: Client }> {
  const clock: ManualClock = { t: 3_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Novice");
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Novice" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => c.inventories.length > 0 && c.tutorials.length > 0, "ได้กระเป๋าและภารกิจตอนเข้าเมือง");
  return { room, c };
}

async function enterField(playerKey: string, random?:()=>number): Promise<{ room: FieldRoom; c: Client }> {
  const { room } = await makeRoom(colyseus, {
    slimes: [{ x: 1060, y: 800 }, { x: 2060, y: 800 }, { x: 3060, y: 800 }],
    spawn: { x: 1000, y: 800 },
    ...(random?{random}:{}),
  });
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Novice");
  // ข้ามการเดินผ่านประตู (ทดสอบแยกแล้วใน cross-room) · บันทึกว่าอยู่ทุ่งแล้วเข้าห้องตรง
  await services.world.setLastMap(playerId, FIRST_MAP.id);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Novice" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => c.inventories.length > 0 && c.tutorials.length > 0, "ได้กระเป๋าและภารกิจตอนเข้าทุ่ง");
  return { room, c };
}

/** ย้ายตัวบนเซิร์ฟเวอร์ (ข้ามการเดินที่ทดสอบแยกแล้ว) */
function teleport(room: TownRoom | FieldRoom, c: Client, at: { x: number; y: number }) {
  const me = room.state.players.get(c.sdk.sessionId)!;
  me.x = at.x;
  me.y = at.y;
}
async function send(room: TownRoom | FieldRoom, c: Client, type: string, msg: unknown) {
  const handled = (room as any).waitForMessage(type);
  c.sdk.send(type, msg);
  await handled;
}
async function confirm(room: TownRoom, c: Client, step: "join-guild" | "report-guild", requestId: string): Promise<TutorialResult | RejectedEvent> {
  const [r, j] = [c.results.length, c.rejected.length];
  await send(room, c, C2S.tutorialConfirm, { requestId, step });
  await until(() => c.results.length > r || c.rejected.length > j, `คำตอบบทสอน ${step}`);
  return c.results.length > r ? c.results.at(-1)! : c.rejected.at(-1)!;
}
async function waitStep(c: Client, step: TutorialEvent["step"], label: string) {
  await until(() => tutorialOf(c)?.step === step, `ขั้น ${step} (${label})`);
  return tutorialOf(c)!;
}
async function leave(c: Client) {
  (c.sdk as any).reconnection.enabled = false;
  await c.sdk.leave(true);
}

async function killSlime(room: FieldRoom, c: Client, n: number) {
  const before = c.rewards.length;
  const m0 = room.monster(`slime-${n}`)!.state;
  teleport(room, c, { x: m0.x - 60, y: m0.y });
  for (let i = 0; i < 12 && c.rewards.length === before; i++) {
    const m = room.monster(`slime-${n}`)!.state;
    await send(room, c, C2S.attack, { requestId: `tut-kill-${n}-${i}`, kind: "basic", aimX: m.x, aimY: m.y });
    room.advance(450);
    await new Promise((r) => setTimeout(r, 15));
  }
  await until(() => c.rewards.length === before + 1, `ฆ่าสไลม์ ${n}`);
}

test("G10.2 ครบ 9 ขั้น: สมัคร → สวมดาบ → ซื้อยา → ออกทุ่ง → ล่า 3 → เก็บเยลลี่ → กลับเมือง → ขาย → ส่งเควส · เซิร์ฟเวอร์ยืนยันทุกขั้นและบอกจุดหมาย", async () => {
  const KEY = "tutorial-journey";
  // ---------- เมือง: สมัคร ----------
  let { room: town, c } = await enterTown(KEY);
  let t = tutorialOf(c)!;
  assert.deepEqual(t, { step: "join-guild", stepIndex: 0, totalSteps: 9, progress: 0, goal: 1, target: { kind: "npc", mapId: TOWN_MAP_ID, npcId: "guild-clerk", x: CLERK.x, y: CLERK.y } });
  assert.equal(qty(c, ITEM.coin), 0, "เริ่มมือเปล่า ไม่มีเงิน");

  teleport(town, c, { x: CLERK.x + 400, y: CLERK.y });
  assert.deepEqual(await confirm(town, c, "join-guild", "join-far"), { requestId: "join-far", step: "join-guild", ok: false, reason: "too-far" });
  teleport(town, c, { x: CLERK.x + 60, y: CLERK.y });
  assert.deepEqual(await confirm(town, c, "report-guild", "report-early"), { requestId: "report-early", step: "report-guild", ok: false, reason: "wrong-step" });
  assert.deepEqual(await confirm(town, c, "dance" as any, "bad-step"), { requestId: "bad-step", reason: "bad-request" });

  // ภารกิจแรกเดิม: คุยกับเจ้าหน้าที่ = first-steps ครบ (ไม่ทำให้บทสอนผ่านขั้นสมัคร)
  await send(town, c, C2S.interact, { requestId: "talk-clerk", targetId: "guild-clerk" });
  await until(() => c.quests.at(-1)?.quests.find((q) => q.questId === FIRST_STEPS_QUEST.id)?.completed === true, "first-steps ครบตามเดิม");
  assert.equal(tutorialOf(c)!.step, "join-guild", "คุยเฉย ๆ ยังไม่สมัคร");

  const join = await confirm(town, c, "join-guild", "join-1");
  assert.ok("ok" in join && join.ok && join.reason === undefined);
  assert.deepEqual(
    [join.inventory?.stacks.filter((s) => s.itemTypeId === ITEM.travelerSword).length, join.inventory?.stacks.find((s) => s.itemTypeId === ITEM.coin)?.qty],
    [1, 12],
    "คำตอบสมัครมีกระเป๋าใหม่ (ดาบ เงิน 12)",
  );
  t = await waitStep(c, "equip-sword", "หลังสมัคร");
  assert.deepEqual(t.target, { kind: "bag", itemTypeId: ITEM.travelerSword });
  assert.deepEqual([qty(c, ITEM.travelerSword), qty(c, ITEM.coin)], [1, 12], "S2C.inventory ตามมา");
  for (const id of ["join-1", "join-2"]) {
    const again = await confirm(town, c, "join-guild", id);
    assert.deepEqual(again, { requestId: id, step: "join-guild", ok: true }, `สมัครซ้ำ ${id} = ok ไม่มีของ`);
  }
  assert.deepEqual([qty(c, ITEM.travelerSword), qty(c, ITEM.coin)], [1, 12], "ไม่ได้ของซ้ำ");

  // ---------- สวมดาบ ----------
  const sword = bag(c).stacks.find((s) => s.itemTypeId === ITEM.travelerSword)!;
  await send(town, c, C2S.equip, { requestId: "equip-sword", stackId: sword.stackId });
  t = await waitStep(c, "buy-potion", "หลังสวมดาบ");
  assert.deepEqual(t.target, { kind: "npc", mapId: TOWN_MAP_ID, npcId: "potion-seller", x: POTIONS.x, y: POTIONS.y });

  // ---------- ซื้อยา ----------
  teleport(town, c, { x: POTIONS.x + 40, y: POTIONS.y });
  await send(town, c, C2S.buy, { requestId: "buy-potion", npcId: "potion-seller", itemTypeId: ITEM.hpPotionS, qty: 1 });
  t = await waitStep(c, "go-field", "หลังซื้อยา");
  assert.deepEqual(t.passed, [{ step: "buy-potion", progress: 1, goal: 1 }], "V109c: ซื้อยา 1/1");
  assert.deepEqual(t.target, { kind: "gate", mapId: TOWN_MAP_ID, toMapId: FIRST_MAP.id, linkId: "meadow-gate", x: 6060, y: 550 });
  await until(() => qty(c, ITEM.hpPotionS) === 1);
  assert.equal(qty(c, ITEM.coin), 0, "หักเงิน 12 ครั้งเดียว");
  await leave(c);

  // ---------- ทุ่ง: เข้าแมพ ล่า เก็บ ----------
  const field = await enterField(KEY);
  const f = field.c;
  assert.equal(f.tutorials[0]?.step, "hunt-slime", "S2C.tutorial แรกตอนเข้าทุ่งเป็นขั้นล่าแล้ว");
  t = tutorialOf(f)!;
  assert.deepEqual([t.progress, t.goal, t.target], [0, 3, { kind: "monster", mapId: FIRST_MAP.id, typeId: "slime.leaf" }]);
  for (const n of [1, 2]) {
    await killSlime(field.room, f, n);
    await until(() => tutorialOf(f)?.progress === n, `นับสไลม์ ${n}/3`);
  }
  await killSlime(field.room, f, 3);
  t = await waitStep(f, "collect-loot", "ล่าครบ 3");
  assert.deepEqual(t.target, { kind: "drops", mapId: FIRST_MAP.id, itemTypeId: ITEM.slimeJelly });
  const me = field.room.state.players.get(f.sdk.sessionId)!;
  const drop = [...field.room.state.drops.values()].find(
    (d) => d.itemTypeId === ITEM.slimeJelly && d.priorityOwnerId === me.id && Math.hypot(d.x - me.x, d.y - me.y) <= PICKUP_RANGE,
  );
  assert.ok(drop, "มีเยลลี่ตกในระยะเก็บ");
  await send(field.room, f, C2S.pickup, { requestId: "tut-pick", dropId: drop.id });
  t = await waitStep(f, "return-town", "หลังเก็บเยลลี่");
  // ประตูหมู่บ้านของทุ่งย้ายได้ (G9.x) อ่านจุดจากแมพจริง ไม่ฝังพิกัด
  const townGate = MEADOW_01.links?.find((l) => l.id === "town-gate");
  assert.ok(townGate, "ทุ่งมีประตูหมู่บ้าน");
  assert.deepEqual(t.target, { kind: "gate", mapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "town-gate", x: townGate.x, y: townGate.y });
  // ทุ่งไม่รับคำยืนยันบทสอน
  await send(field.room, f, C2S.tutorialConfirm, { requestId: "tut-in-field", step: "report-guild" });
  await until(() => f.rejected.some((r) => r.requestId === "tut-in-field" && r.reason === "not-here"), "ในทุ่ง = not-here");
  await leave(f);

  // ---------- เมือง: กลับถึง ขาย ส่งเควส ----------
  ({ room: town, c } = await enterTown(KEY));
  assert.equal(c.tutorials[0]?.step, "sell-loot", "เข้าเมือง = ผ่านขั้นกลับเมือง ข้อความแรกเป็นขั้นขายเลย");
  assert.deepEqual(tutorialOf(c)!.target, { kind: "npc", mapId: TOWN_MAP_ID, npcId: "town-buyer", x: BUYER.x, y: BUYER.y });
  teleport(town, c, { x: BUYER.x + 40, y: BUYER.y });
  await send(town, c, C2S.sell, { requestId: "tut-sell", npcId: "town-buyer", itemTypeId: ITEM.slimeJelly, qty: 1 });
  t = await waitStep(c, "report-guild", "หลังขาย");
  assert.deepEqual(t.target, { kind: "npc", mapId: TOWN_MAP_ID, npcId: "guild-clerk", x: CLERK.x, y: CLERK.y });

  teleport(town, c, { x: CLERK.x + 60, y: CLERK.y });
  const done = await confirm(town, c, "report-guild", "report-1");
  assert.ok("ok" in done && done.ok);
  assert.ok("inventory" in done && done.inventory);
  assert.equal(done.inventory.stacks.filter(s=>s.itemTypeId===ITEM.hpPotionS).reduce((n,s)=>n+s.qty,0),3,"ยาเดิม1 + รางวัล2");
  await until(()=>town.state.players.get(c.sdk.sessionId)?.level===2,"persisted quest EXP refresh");
  const progress=await services.tutorial.progress(c.playerId);
  assert.equal(town.state.players.get(c.sdk.sessionId)!.exp,progress.exp);
  assert.equal(progress.jobExp,33);
  const finished = await waitStep(c, "done", "จบ");
  assert.deepEqual(
    finished,
    { step: "done", stepIndex: 9, totalSteps: 9, progress: 0, goal: 0, target: null, passed: [{ step: "report-guild", progress: 1, goal: 1 }], justFinished: true },
    "ข้อความหลังส่งเควสมี justFinished (ธง A) และยอดขั้นส่งเควส",
  );
  const again = await confirm(town, c, "report-guild", "report-2");
  assert.ok("ok" in again && again.ok);
  assert.equal(c.tutorials.filter((e) => e.justFinished).length, 1, "ธง A ครั้งเดียว");
  await leave(c);

  // ---------- เข้าใหม่หลังจบ: จบอยู่ ไม่มี justFinished ----------
  ({ room: town, c } = await enterTown(KEY));
  assert.deepEqual(tutorialOf(c), { step: "done", stepIndex: 9, totalSteps: 9, progress: 0, goal: 0, target: null }, "เข้าใหม่ไม่แสดงธงซ้ำ");
  const swords = qty(c, ITEM.travelerSword) + (bag(c).equipped?.filter((e) => e.itemTypeId === ITEM.travelerSword).length ?? 0);
  assert.equal(swords, 1, "ดาบชิ้นเดียว (สวมอยู่)");
  await leave(c);
});

test("G10.2 ต่อใหม่ระหว่างขั้น: ได้ขั้นและจุดหมายเดิมจากเซิร์ฟเวอร์ ไม่มี justFinished · ยืนยันซ้ำหลังต่อใหม่ = ok ไม่ได้ของซ้ำ", async () => {
  const KEY = "tutorial-reconnect";
  const { room, c } = await enterTown(KEY);
  teleport(room, c, { x: CLERK.x + 60, y: CLERK.y });
  await confirm(room, c, "join-guild", "rc-join");
  await waitStep(c, "equip-sword", "สมัครแล้ว");

  const token = c.sdk.reconnectionToken;
  (c.sdk as any).reconnection.enabled = false;
  await c.sdk.leave(false);
  await until(() => room.state.players.get(c.sdk.sessionId)?.disconnected === true, "หลุด");
  const sdk = (await colyseus.sdk.reconnect(token)) as SdkRoom;
  const back = watch(sdk, c.playerId);
  await until(() => back.tutorials.length > 0, "ได้บทสอนหลังต่อใหม่");
  assert.deepEqual([tutorialOf(back)!.step, tutorialOf(back)!.justFinished], ["equip-sword", undefined]);
  // ส่งคำขอเดิมซ้ำหลังต่อใหม่ (เครื่องผู้เล่นไม่รู้ว่าสำเร็จ) ยืนไกลแล้วก็ตาม
  teleport(room, back, { x: CLERK.x + 900, y: CLERK.y });
  assert.deepEqual(await confirm(room, back, "join-guild", "rc-join"), { requestId: "rc-join", step: "join-guild", ok: true });
  const bagNow = await services.save.getInventory(c.playerId);
  assert.equal(bagNow.filter((s) => s.itemTypeId === ITEM.travelerSword).length, 1, "ดาบชิ้นเดียว");
  await leave(back);
});

test("G10.2 หัวหน้าตัดสิน: เกมจริงให้ตัวละครใหม่เริ่มในหมู่บ้านหน้ากิลด์ · เข้าทุ่งตรง ๆ ถูกส่งไปเมือง · ตัวละครเดิมใช้แมพล่าสุด", async () => {
  assert.equal(GAME_NEW_CHARACTER_MAP, TOWN_MAP_ID);
  const guild = TOWN_V69_LANDMARKS.find((l) => l.id === "guild")!;
  assert.deepEqual({ x: TOWN_01.spawn.x, y: TOWN_01.spawn.y }, { x: guild.x, y: guild.y }, "จุดเกิดเมือง = หน้ากิลด์");
  configureEntry({ newCharacterMap: GAME_NEW_CHARACTER_MAP });

  // ตัวใหม่เปิดเกมแล้วเข้าทุ่ง (เครื่องผู้เล่นรุ่นเดิมเข้าทุ่งก่อน): เซิร์ฟเวอร์ปฏิเสธ wrong-map พร้อมบอกเมือง
  const { room: field } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  await services.save.loadOrCreatePlayer("tutorial-newbie", "Newbie");
  await assert.rejects(colyseus.sdk.joinById(field.roomId, { playerKey: "tutorial-newbie", name: "Newbie" }), /wrong-map.*town-01/);

  // เข้าเมือง: ยืนหน้ากิลด์ ขั้นแรกคือสมัคร
  configureTownRoom({ manualClock: { t: 3_000_000 }, random: () => 0.5, playerSpawnJitter: 0 });
  const town = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const { playerId } = await services.save.loadOrCreatePlayer("tutorial-newbie", "Newbie");
  const sdk = (await colyseus.sdk.joinById(town.roomId, { playerKey: "tutorial-newbie", name: "Newbie" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await until(() => c.tutorials.length > 0, "ได้บทสอน");
  const me = town.state.players.get(sdk.sessionId)!;
  assert.ok(Math.hypot(me.x - guild.x, me.y - guild.y) < 60, `ยืนหน้ากิลด์ (${me.x.toFixed(0)}, ${me.y.toFixed(0)})`);
  assert.equal(tutorialOf(c)!.step, "join-guild");
  assert.ok(Math.hypot(me.x - CLERK.x, me.y - CLERK.y) < 300, "เจ้าหน้าที่กิลด์อยู่ใกล้ เดินไม่กี่ก้าว");
  await leave(c);

  // ตัวละครเดิมที่อยู่ทุ่ง: เข้าทุ่งได้ตามเดิม
  const old = await services.save.loadOrCreatePlayer("tutorial-veteran", "Vet");
  await services.world.setLastMap(old.playerId, FIRST_MAP.id);
  const { room: field2 } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const vet = (await colyseus.sdk.joinById(field2.roomId, { playerKey: "tutorial-veteran", name: "Vet" })) as SdkRoom;
  assert.ok(field2.state.players.get(vet.sessionId), "ตัวละครเดิมเข้าทุ่งได้");
  (vet as any).reconnection.enabled = false;
  await vet.leave(true);
});

/** หลุดแล้วต่อใหม่ห้องเดิม (โทเค็นเดิม) */
async function reconnect(room: TownRoom | FieldRoom, c: Client): Promise<Client> {
  const token = c.sdk.reconnectionToken;
  (c.sdk as any).reconnection.enabled = false;
  await c.sdk.leave(false);
  await until(() => room.state.players.get(c.sdk.sessionId)?.disconnected === true, "หลุด");
  const back = watch((await colyseus.sdk.reconnect(token)) as SdkRoom, c.playerId);
  await until(() => back.tutorials.length > 0 && back.inventories.length > 0, "ได้บทสอนและกระเป๋าหลังต่อใหม่");
  return back;
}
const counter = async (playerId: string, name: "bought" | "defeats" | "picked" | "sold") =>
  (await services.save.getQuests(playerId)).find((q) => q.questId === `guild-journey.${name}`)?.progress ?? 0;

test("V110 ตรวจรับในห้องจริง: ต่อใหม่ก่อน/หลังซื้อ ล่า เก็บ ขาย ส่ง · ส่ง requestId เดิมซ้ำหลังต่อใหม่ไม่เพิ่มยอด ไม่มี ✓ ซ้ำ · ธง A ครั้งเดียว", async () => {
  const KEY = "tutorial-v110-reconnect";
  let { room: town, c } = await enterTown(KEY);
  teleport(town, c, { x: CLERK.x + 60, y: CLERK.y });
  await confirm(town, c, "join-guild", "v-join");
  const sword = bag(c).stacks.find((s) => s.itemTypeId === ITEM.travelerSword)!;
  await send(town, c, C2S.equip, { requestId: "v-equip", stackId: sword.stackId });
  await waitStep(c, "buy-potion", "สวมแล้ว");
  c = await reconnect(town, c);
  assert.deepEqual([tutorialOf(c)!.step, tutorialOf(c)!.progress, tutorialOf(c)!.goal], ["buy-potion", 0, 1], "ก่อนซื้อ: ต่อใหม่ได้งานเดิม");

  teleport(town, c, { x: POTIONS.x + 40, y: POTIONS.y });
  const buyMsg = { requestId: "v-buy", npcId: "potion-seller", itemTypeId: ITEM.hpPotionS, qty: 1 };
  await send(town, c, C2S.buy, buyMsg);
  await waitStep(c, "go-field", "ซื้อแล้ว");
  c = await reconnect(town, c);
  assert.equal(tutorialOf(c)!.step, "go-field", "หลังซื้อ: ต่อใหม่ได้งานเดิม");
  const seen = c.tutorials.length;
  await send(town, c, C2S.buy, buyMsg);
  await until(() => c.other.some((o) => o.type === S2C.buyResult && o.msg.requestId === "v-buy"), "ได้ผลซื้อเดิม");
  assert.equal(await counter(c.playerId, "bought"), 1, "ส่งซื้อเดิมซ้ำไม่เพิ่มยอด");
  assert.equal(c.tutorials.length, seen, "ไม่มีข้อความบทสอนซ้ำ");
  await leave(c);

  const field = await enterField(KEY);
  let f = field.c;
  await killSlime(field.room, f, 1);
  await until(() => tutorialOf(f)?.progress === 1, "ล่า 1/3");
  f = await reconnect(field.room, f);
  assert.deepEqual([tutorialOf(f)!.step, tutorialOf(f)!.progress], ["hunt-slime", 1], "ระหว่างล่า: ต่อใหม่ได้ยอดเดิม");
  await killSlime(field.room, f, 2);
  await killSlime(field.room, f, 3);
  await waitStep(f, "collect-loot", "ล่าครบ");
  f = await reconnect(field.room, f);
  assert.deepEqual([tutorialOf(f)!.step, tutorialOf(f)!.progress, tutorialOf(f)!.goal], ["collect-loot", 0, 1], "หลังล่า ก่อนเก็บ");
  const me = field.room.state.players.get(f.sdk.sessionId)!;
  const drop = [...field.room.state.drops.values()].find(
    (d) => d.itemTypeId === ITEM.slimeJelly && d.priorityOwnerId === me.id && Math.hypot(d.x - me.x, d.y - me.y) <= PICKUP_RANGE,
  )!;
  assert.ok(drop, "มีเยลลี่ตกในระยะเก็บ");
  const pickMsg = { requestId: "v-pick", dropId: drop.id };
  await send(field.room, f, C2S.pickup, pickMsg);
  await waitStep(f, "return-town", "เก็บแล้ว");
  f = await reconnect(field.room, f);
  assert.equal(tutorialOf(f)!.step, "return-town", "หลังเก็บ: ต่อใหม่ได้งานเดิม");
  await send(field.room, f, C2S.pickup, pickMsg);
  await until(() => f.pickups.some((p) => p.requestId === "v-pick"), "ได้ผลเก็บเดิม");
  assert.equal(await counter(f.playerId, "picked"), 1, "ส่งเก็บเดิมซ้ำไม่เพิ่มยอด");
  await leave(f);

  ({ room: town, c } = await enterTown(KEY));
  assert.equal(tutorialOf(c)!.step, "sell-loot");
  teleport(town, c, { x: BUYER.x + 40, y: BUYER.y });
  const sellMsg = { requestId: "v-sell", npcId: "town-buyer", itemTypeId: ITEM.slimeJelly, qty: 1 };
  await send(town, c, C2S.sell, sellMsg);
  await waitStep(c, "report-guild", "ขายแล้ว");
  c = await reconnect(town, c);
  assert.equal(tutorialOf(c)!.step, "report-guild", "หลังขาย: ต่อใหม่ได้งานเดิม ไม่ย้อนเป็นเก็บของ");
  await send(town, c, C2S.sell, sellMsg);
  await until(() => c.other.some((o) => o.type === S2C.sellResult && o.msg.requestId === "v-sell"), "ได้ผลขายเดิม");
  assert.equal(await counter(c.playerId, "sold"), 1, "ส่งขายเดิมซ้ำไม่เพิ่มยอด");

  teleport(town, c, { x: CLERK.x + 60, y: CLERK.y });
  await confirm(town, c, "report-guild", "v-report");
  const finished = await waitStep(c, "done", "ส่งแล้ว");
  assert.equal(finished.justFinished, true);
  c = await reconnect(town, c);
  assert.deepEqual(tutorialOf(c), { step: "done", stepIndex: 9, totalSteps: 9, progress: 0, goal: 0, target: null }, "หลังส่ง: ต่อใหม่ไม่มีธงซ้ำ");
  assert.deepEqual(await confirm(town, c, "report-guild", "v-report"), { requestId: "v-report", step: "report-guild", ok: true });
  assert.equal(c.tutorials.filter((e) => e.justFinished).length, 0, "ส่งซ้ำหลังต่อใหม่ไม่มีธง");
  await leave(c);
});

test("G10.27 no natural jelly: real kill path restores one stable entitlement after expiry and reconnect",async()=>{
 const key="approved-jelly-room";let {room:town,c}=await enterTown(key);
 teleport(town,c,{x:CLERK.x+60,y:CLERK.y});await confirm(town,c,"join-guild","ajoin");await leave(c);
 const field=await enterField(key,()=>0.99);let f=field.c;
 for(let n=1;n<=3;n++)await killSlime(field.room,f,n);
 await until(()=>[...field.room.state.drops.values()].some(d=>d.id==="tutorial-jelly:"+f.playerId),"guaranteed drop");
 const id="tutorial-jelly:"+f.playerId;
 services.loot.expire(Number.MAX_SAFE_INTEGER);
 assert.ok(!services.loot.listDrops().some(d=>d.dropId===id));
 f=await reconnect(field.room,f);
 assert.equal([...field.room.state.drops.values()].filter(d=>d.id===id).length,1);
 const drop=field.room.state.drops.get(id)!;
 teleport(field.room,f,{x:drop.x,y:drop.y});
 await send(field.room,f,C2S.pickup,{requestId:"apick",dropId:id});
 await until(()=>f.pickups.some(p=>p.requestId==="apick"&&p.ok));
 assert.equal(await services.tutorial.pendingLoot(f.playerId),undefined);
 await leave(f);
});
test("G10.27 tutorial ledger failure cannot discard unrelated normal rare loot",async()=>{
 const key="loot-failure-room";let {room:town,c}=await enterTown(key);
 teleport(town,c,{x:CLERK.x+60,y:CLERK.y});await confirm(town,c,"join-guild","fjoin");await leave(c);
 const field=await enterField(key);
 const monster=field.room.monster("slime-1")! as any;
 monster.def={...monster.def,drops:[{itemTypeId:ITEM.slimeJelly,chance:1,min:1,max:1},{itemTypeId:"meadow.jelly-pearl",chance:1,min:1,max:1}]};
 const original=services.tutorial.killLoot;
 services.tutorial.killLoot=async()=>{throw Error("injected tutorial write failure")};
 try{
 await killSlime(field.room,field.c,1);
 await until(()=>[...field.room.state.drops.values()].some(d=>d.itemTypeId==="meadow.jelly-pearl"),"rare loot despite tutorial failure");
 assert.ok([...field.room.state.drops.values()].some(d=>d.itemTypeId===ITEM.slimeJelly));
 }finally{services.tutorial.killLoot=original;await leave(field.c)}
});
