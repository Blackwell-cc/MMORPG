// (G9.77 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้ารับแบบ) ช่วงกันโดนตอนมาถึงแมพ ดู src/rooms/arrival-guard.ts
// เครื่องผู้เล่นขึ้นจอโหลดจนแมพพร้อม ระหว่างนั้นห้องไม่ให้มอนเลือกหรือตีโดนตัวนี้ จบเมื่อเริ่มเล่น ส่ง arrived หรือครบ 60 วินาที
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { ARRIVAL_GUARD_MS, C2S, S2C } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { ARRIVAL_GRACE_MS, ARRIVAL_HOLD_MS, ArrivalGuard, arrivalStep, guardArrivalMessages, wantsRest } from "../../src/rooms/arrival-guard.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "./helpers.ts";

// บันทึกจริงในไฟล์ชั่วคราว (บริการในหน่วยความจำไม่มีระบบของ ใช้ยาไม่ได้)
const dir = mkdtempSync(joinPath(tmpdir(), "upclass-arrival-guard-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

/** สไลม์ข้างจุดเกิดที่เห็นแล้วไล่เอง (สไลม์ทุ่งจริงไม่ไล่จนโดนตี: ตั้งระยะมองให้เหมือนมอนป่า) */
async function aggroRoom() {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 }, arrivalGuardMs: ARRIVAL_GUARD_MS });
  const slime = room.monster("slime-1")!;
  (slime as { def: unknown }).def = { ...slime.def, aggroRadius: 300 };
  return { room, slime };
}
const hpOf = (room: FieldRoom, p: TestPlayer) => room.state.players.get(p.sessionId)!.hp;
const hitsOn = (p: TestPlayer, sid: string) => p.hits.filter((h) => h.targetKind === "player" && h.targetId === sid);
const steps = (room: FieldRoom, ms: number) => {
  for (let t = 0; t < ms; t += 250) room.advance(250);
};

test("G9.77 arriving player is neither targeted nor hit, even inside a slam aimed at a playing player on the same spot", async () => {
  const { room, slime } = await aggroRoom();
  const a = await join(colyseus, room, "key-arrive-a", "A");
  steps(room, 6000);
  assert.equal(room.targetablePlayer(a.sessionId), undefined, "มอนมองไม่เห็นตัวที่ยังอยู่หลังจอโหลด");
  assert.equal(slime.targetSession, null, "สไลม์ข้าง ๆ ไม่ไล่");
  assert.equal(hpOf(room, a), 100);
  // B เล่นอยู่แล้ว ยืนจุดเดียวกัน: สไลม์ไล่ B และทุบเป็นวง วงครอบ A ด้วยแต่ A ไม่โดน
  const b = await join(colyseus, room, "key-arrive-b", "B");
  await sendAndWait(room, b, C2S.arrived, {});
  steps(room, ARRIVAL_GRACE_MS);
  slime.attackCount = 2; // ท่าถัดไปเป็นท่าทุบมีวง (ชน ชน ทุบ)
  steps(room, 4000);
  await until(() => hitsOn(a, b.sessionId).length > 0, "B โดนตี");
  assert.equal(slime.targetSession, b.sessionId);
  assert.ok(a.actions.some((e) => e.actorKind === "monster" && e.moveId === "slime.slam" && !!e.area), "มีท่าทุบเป็นวง");
  assert.deepEqual(hitsOn(a, a.sessionId), [], "A ไม่โดนทั้งชนและทุบ");
  assert.equal(hpOf(room, a), 100);
  const me = room.state.players.get(a.sessionId)!;
  assert.deepEqual([me.x, me.y], [1050, 800], "ไม่ถูกผลัก");
});

test("G1.31 what the page sends by itself while the cover is still up does not end it; monsters next to the player never touch them", async () => {
  // เจ้าของเจอจริง 27 ธ.ค.: จอโหลดยังไม่เสร็จก็โดนตีจนล้ม · เครื่องขอจุดเกิดมอนทันทีที่ได้สถานะแรก
  const { room, slime } = await aggroRoom();
  const a = await join(colyseus, room, "key-arrive-sites", "A");
  await sendAndWait(room, a, C2S.monsterSites, {});
  await sendAndWait(room, a, C2S.autoArea, {});
  await sendAndWait(room, a, C2S.mageCancel, {});
  steps(room, 40_000);
  assert.equal(room.targetablePlayer(a.sessionId), undefined, "ยังอยู่หลังจอโหลด");
  assert.equal(slime.targetSession, null);
  assert.deepEqual(hitsOn(a, a.sessionId), []);
  assert.equal(hpOf(room, a), 100);
});

test("G1.31 when the cover opens there are 5 s to look around: walking keeps them, the first attack ends them", async () => {
  const { room } = await aggroRoom();
  const a = await join(colyseus, room, "key-arrive-grace", "A");
  await sendAndWait(room, a, C2S.arrived, {});
  steps(room, ARRIVAL_GRACE_MS - 500);
  await sendAndWait(room, a, C2S.input, { seq: 1, moveX: 1, moveY: 0 });
  await sendAndWait(room, a, C2S.arrived, {});
  assert.equal(room.targetablePlayer(a.sessionId), undefined, "ยังอยู่ในช่วงตั้งตัว เดินได้");
  steps(room, 500);
  assert.ok(room.targetablePlayer(a.sessionId), "ครบ 5 วินาที · เดินหรือส่งซ้ำไม่ต่อเวลา");
  const b = await join(colyseus, room, "key-arrive-grace-b", "B");
  await sendAndWait(room, b, C2S.arrived, {});
  assert.equal(room.targetablePlayer(b.sessionId), undefined);
  await sendAndWait(room, b, C2S.attack, { requestId: newRequestId(), kind: "basic", dirX: 1, dirY: 0 });
  assert.ok(room.targetablePlayer(b.sessionId), "ลงมือตี = เริ่มเล่นแล้ว");
});

test("G9.77 the first real move means the player can see; a stop (direction 0) and choosing a name do not", async () => {
  const { room } = await aggroRoom();
  const a = await join(colyseus, room, "key-arrive-move", "A");
  await sendAndWait(room, a, C2S.input, { seq: 1, moveX: 0, moveY: 0 });
  await sendAndWait(room, a, C2S.chooseName, { requestId: newRequestId(), name: "" });
  assert.equal(room.targetablePlayer(a.sessionId), undefined, "ยังไม่เริ่มเล่น");
  await sendAndWait(room, a, C2S.input, { seq: 2, moveX: 1, moveY: 0 });
  steps(room, ARRIVAL_GRACE_MS);
  assert.ok(room.targetablePlayer(a.sessionId), "เดินแล้ว = เล่นแล้ว");
});

test("G9.77 drinking a potion ends it (reloading in a fight cannot heal safely behind the cover)", async () => {
  const { room } = await aggroRoom();
  const a = await join(colyseus, room, "key-arrive-potion", "A");
  const playerId = room.state.players.get(a.sessionId)!.id;
  const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId: ITEM.hpPotionS, qty: 1 }] });
  assert.equal((await services.loot.pickup({ requestId: "arrive-give", playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 })).ok, true);
  room.state.players.get(a.sessionId)!.hp = 40;
  let answer: { ok: boolean; reason?: string } | undefined;
  a.sdk.onMessage(S2C.useItemResult, (m: { ok: boolean; reason?: string }) => (answer = m));
  await sendAndWait(room, a, C2S.useItem, { requestId: newRequestId(), itemTypeId: ITEM.hpPotionS });
  await until(() => answer !== undefined || a.rejected.length > 0, "ตอบการใช้ยา");
  assert.equal(answer?.ok, true, JSON.stringify(answer ?? a.rejected));
  assert.ok(room.targetablePlayer(a.sessionId), "ใช้ยาแล้ว มอนเห็นตัว");
});

test("G9.77 arrived ends it; a second arrived changes nothing; arrived never starts or extends it", async () => {
  const { room, slime } = await aggroRoom();
  const a = await join(colyseus, room, "key-arrive-msg", "A");
  assert.equal(room.targetablePlayer(a.sessionId), undefined);
  await sendAndWait(room, a, C2S.arrived, {});
  steps(room, ARRIVAL_GRACE_MS);
  assert.ok(room.targetablePlayer(a.sessionId), "จอโหลดปิดและครบเวลาตั้งตัว = เล่นได้");
  await sendAndWait(room, a, C2S.arrived, undefined);
  await sendAndWait(room, a, C2S.arrived, { until: Number.MAX_SAFE_INTEGER });
  assert.ok(room.targetablePlayer(a.sessionId), "ส่งซ้ำ (มีข้อมูลแปลก ๆ ก็ตาม) ไม่กันใหม่");
  steps(room, 2000);
  assert.equal(slime.targetSession, a.sessionId, "มอนไล่ตามปกติ");
  assert.equal(room.state.players.get(a.sessionId)!.disconnected, false, "ไม่ถูกตัดการเชื่อมต่อ");
});

test("G9.77 it ends by itself at the 60 s cap, and a late arrived does not start it again", async () => {
  const { room } = await aggroRoom();
  const a = await join(colyseus, room, "key-arrive-cap", "A");
  steps(room, ARRIVAL_GUARD_MS - 500);
  assert.equal(room.targetablePlayer(a.sessionId), undefined, "ยังไม่ครบ");
  steps(room, 500);
  assert.ok(room.targetablePlayer(a.sessionId), "ครบ 60 วินาที");
  await sendAndWait(room, a, C2S.arrived, {});
  assert.ok(room.targetablePlayer(a.sessionId));
});

test("G1.31 a reconnect to the same seat gets the same 5 s; a new page taking over the character is covered again", async () => {
  const { room } = await aggroRoom();
  const a = await join(colyseus, room, "key-arrive-back", "A");
  await sendAndWait(room, a, C2S.arrived, {});
  steps(room, ARRIVAL_GRACE_MS);
  const token = a.sdk.reconnectionToken;
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(false);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === true, "หลุด");
  const back = watch(await colyseus.sdk.reconnect(token));
  await until(() => room.state.players.get(back.sessionId)?.disconnected === false, "กลับมา");
  assert.equal(room.targetablePlayer(back.sessionId), undefined, "เพิ่งต่อกลับมา: มีเวลาตั้งตัว");
  steps(room, ARRIVAL_GRACE_MS);
  assert.ok(room.targetablePlayer(back.sessionId), "ครบ 5 วินาที ไม่ต่อเวลา");
  // เปิดหน้าใหม่ (ได้ที่นั่งใหม่ ขึ้นจอแรกใหม่): กันอีกครั้งจนจอปิด
  const page = await join(colyseus, room, "key-arrive-back", "A");
  await until(() => room.state.players.has(page.sessionId), "หน้าใหม่รับช่วง");
  assert.equal(room.targetablePlayer(page.sessionId), undefined);
  await sendAndWait(room, page, C2S.arrived, {});
  steps(room, ARRIVAL_GRACE_MS);
  assert.ok(room.targetablePlayer(page.sessionId));
});

test("G17.77 a page refreshed by an update: the character rests untouched for hours until the player presses read, then gets the usual 5 s", async () => {
  const { room, slime } = await aggroRoom();
  const a = await join(colyseus, room, "key-rest-a", "A", { pageBuild: "new", resting: true });
  steps(room, ARRIVAL_HOLD_MS + 60_000);
  room.advance(8 * 3_600_000); // one long night
  steps(room, 2000);
  assert.equal(room.targetablePlayer(a.sessionId), undefined);
  assert.equal(slime.targetSession, null);
  assert.deepEqual(hitsOn(a, a.sessionId), []);
  assert.equal(hpOf(room, a), 100);
  await sendAndWait(room, a, C2S.arrived, {});
  steps(room, ARRIVAL_GRACE_MS - 500);
  assert.equal(room.targetablePlayer(a.sessionId), undefined, "มีเวลาตั้งตัวหลังกดอ่าน");
  steps(room, 500);
  assert.ok(room.targetablePlayer(a.sessionId), "แล้วเล่นตามปกติ");
  steps(room, 2000);
  assert.equal(slime.targetSession, a.sessionId);
});

test("G17.77 resting survives a dropped line and a page opened again, and ends when the player really plays", async () => {
  const { room } = await aggroRoom();
  const a = await join(colyseus, room, "key-rest-b", "A", { resting: true });
  steps(room, ARRIVAL_HOLD_MS + 5000);
  const token = a.sdk.reconnectionToken;
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(false);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === true, "หลุด");
  const back = watch(await colyseus.sdk.reconnect(token));
  await until(() => room.state.players.get(back.sessionId)?.disconnected === false, "กลับมา");
  steps(room, ARRIVAL_HOLD_MS + 5000);
  assert.equal(room.targetablePlayer(back.sessionId), undefined, "ต่อสายกลับมา ยังพักอยู่");
  const page = await join(colyseus, room, "key-rest-b", "A", { resting: true });
  await until(() => room.state.players.has(page.sessionId), "หน้าใหม่รับช่วง");
  steps(room, ARRIVAL_HOLD_MS + 5000);
  assert.equal(room.targetablePlayer(page.sessionId), undefined);
  await sendAndWait(room, page, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 0, aimY: 800 });
  assert.ok(room.targetablePlayer(page.sessionId), "ตีเอง = เล่นแล้ว");
  // หน้าใหม่ที่ไม่ได้มาจากอัปเดต ไม่พักต่อจากที่นั่งเดิม
  const plain = await join(colyseus, room, "key-rest-b", "A");
  await until(() => room.state.players.has(plain.sessionId), "หน้าใหม่รับช่วง");
  steps(room, ARRIVAL_GUARD_MS);
  assert.ok(room.targetablePlayer(plain.sessionId), "ครบเพดานปกติ");
  assert.deepEqual([{ resting: true }, { resting: 1 }, { resting: "yes" }, {}, null, undefined].map(wantsRest), [true, false, false, false, false, false]);
});

test("G9.77 a monster next to the arrival point behaves normally once it ends: chases and hits", async () => {
  const { room, slime } = await aggroRoom();
  const a = await join(colyseus, room, "key-arrive-fight", "A");
  steps(room, 5000);
  assert.deepEqual(hitsOn(a, a.sessionId), []);
  await sendAndWait(room, a, C2S.arrived, {});
  steps(room, ARRIVAL_GRACE_MS + 4000);
  await until(() => hitsOn(a, a.sessionId).length > 0, "โดนตีหลังจอปิด");
  assert.equal(slime.targetSession, a.sessionId);
  assert.ok(hpOf(room, a) < 100);
});

// ---------- กติกาในไฟล์ arrival-guard.ts ----------

test("G1.31 which room messages count as playing: every message of the field room is decided here, a new one never ends it by accident", () => {
  assert.equal(arrivalStep(C2S.input, { seq: 1, moveX: 0, moveY: 0 }), undefined);
  assert.equal(arrivalStep(C2S.input, { seq: 1, moveX: 0, moveY: -0.5 }), "here");
  assert.equal(arrivalStep(C2S.input, "junk"), undefined);
  assert.equal(arrivalStep(C2S.arrived, {}), "here");
  const play = [C2S.attack, C2S.dash, C2S.useItem, C2S.pickup, C2S.equip, C2S.unequip, C2S.warp, C2S.revive, C2S.rescue, C2S.allocateStats, C2S.learnSkills, C2S.resetSkills, C2S.changeJob, "mainQuestAction"];
  // เครื่องผู้เล่นส่งเองได้ระหว่างจอโหลด หรือเป็นของในเมือง (ทุ่งตอบปฏิเสธ)
  const quiet = [C2S.closingPage, C2S.chooseName, C2S.remakeCharacter, C2S.monsterSites, C2S.autoArea, C2S.mageCancel, C2S.buy, C2S.brewPotion, C2S.buyCart, C2S.storageDeposit, C2S.storageWithdraw, C2S.storageAccountAccess, C2S.tutorialConfirm];
  for (const type of play) assert.equal(arrivalStep(type, {}), "play", type);
  for (const type of quiet) assert.equal(arrivalStep(type, {}), undefined, type);
  const source = readFileSync(new URL("../../src/rooms/FieldRoom.ts", import.meta.url), "utf8");
  const table = source.slice(source.indexOf("override messages = guardArrivalMessages("), source.indexOf("}, (client, step) =>"));
  const listed = [...table.matchAll(/^ {4}\[(?:C2S\.(\w+)|"(\w+)")\]:/gm)].map((m) => m[2] ?? (C2S as Record<string, string>)[m[1]!]!);
  assert.ok(listed.length > 20);
  assert.deepEqual(listed.filter((t) => t !== C2S.input && !play.includes(t as never) && !quiet.includes(t as never)), [], "ข้อความใหม่ของห้องต้องเลือกว่าเป็นการเล่นหรือไม่");
});

test("G9.77 guardArrivalMessages tells the room before the handler runs and adds an arrived handler", () => {
  const order: string[] = [];
  const table = guardArrivalMessages({ [C2S.useItem]: () => order.push("handler"), [C2S.closingPage]: () => order.push("close") }, (_c, step) => order.push(step));
  (table[C2S.useItem] as (c: unknown, m: unknown) => void)({}, {});
  (table[C2S.closingPage] as (c: unknown, m: unknown) => void)({}, {});
  (table[C2S.arrived as keyof typeof table] as unknown as (c: unknown) => void)({});
  assert.deepEqual(order, ["play", "handler", "close", "here"]);
  const guard = new ArrivalGuard();
  const rt = { move: { x: 1, y: 0 }, buffered: {} as unknown };
  guard.start(rt, 1000);
  assert.deepEqual([rt.move, rt.buffered], [{ x: 0, y: 0 }, null], "ปุ่มเดินและท่าที่ค้างจากหน้าเก่าทิ้ง");
  assert.equal(guard.active(rt, 1000 + ARRIVAL_GUARD_MS - 1), true);
  assert.equal(guard.active(rt, 1000 + ARRIVAL_GUARD_MS), false);
  assert.equal(guard.end(rt), false, "หมดแล้ว");
  guard.start(rt, 0, 0);
  assert.equal(guard.active(rt, 0), false, "0 = ไม่กัน");
  // (G1.31) ช่วงตั้งตัวไม่ยาวกว่าช่วงที่เหลือ และเริ่มได้ครั้งเดียว
  guard.start(rt, 0, 1000);
  guard.arrived(rt, 900);
  assert.equal(guard.active(rt, 1000), false);
  guard.start(rt, 0, ARRIVAL_HOLD_MS);
  assert.equal(guard.active(rt, ARRIVAL_HOLD_MS - 1), true, "แท็บถูกพับระหว่างโหลดนาน ๆ ก็ยังกัน");
  guard.arrived(rt, 100_000);
  guard.arrived(rt, 102_000);
  assert.deepEqual([guard.active(rt, 100_000 + ARRIVAL_GRACE_MS - 1), guard.active(rt, 100_000 + ARRIVAL_GRACE_MS)], [true, false]);
});
