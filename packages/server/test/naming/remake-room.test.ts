// (G1.41) ใช้การ์ดเปลี่ยนชื่อและสีผมในห้องจริง · SQLite ชั่วคราว
// ชื่อใหม่ถึงชื่อบนหัว แชต กระซิบ ปาร์ตี้ และเพื่อนทันที · เพื่อนและบล็อกเดิมยังอยู่ · ล้ม สู้ ประลอง แลกของ = ยังใช้ไม่ได้
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP, S2C } from "@upclass/shared";
import { ChatRate } from "@upclass/shared/rules/chat.ts";
import { REMAKE_CARD } from "@upclass/shared/data/remake-card.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { ChatService, resetChatService } from "../../src/chat/chat-service.ts";
import { getPartyService, resetPartyService } from "../../src/party/party-service.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import { resetSocialService, type SocialService } from "../../src/social/social-service.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-remake-room-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;
let social: SocialService;
let db: DatabaseSync;

before(async () => {
  resetTransferDesk();
  resetPresence();
  resetPartyService();
  resetChatService(new ChatService({ rate: () => new ChatRate(100, 10_000, 0) }));
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
  social = resetSocialService();
  db = new DatabaseSync(file);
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
  db.close();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

/** ผู้เล่นจำลอง: เก็บทุกข้อความตามชนิด */
interface Seat { sdk: SdkRoom; id: string; got: Record<string, any[]> }

async function enter(roomId: string, playerKey: string, name: string, mapId: string): Promise<Seat> {
  const { playerId: id } = await services.save.loadOrCreatePlayer(playerKey, name);
  await services.save.chooseName({ requestId: "first", playerId: id, name, appearance: "F03:2:1" });
  await services.world.setLastMap(id, mapId);
  const sdk = (await colyseus.sdk.joinById(roomId, { playerKey, name })) as SdkRoom;
  const got: Record<string, any[]> = {};
  for (const type of Object.values(S2C)) sdk.onMessage(type, (m: any) => (got[type] ??= []).push(m));
  await (sdk as any).waitForInitialState();
  return { sdk, id, got };
}
async function ask(s: Seat, type: string, body: Record<string, unknown>, answer: string): Promise<any> {
  const mine = (): any => [...(s.got[answer] ?? []), ...(s.got[S2C.rejected] ?? [])].find((m) => m.requestId === body.requestId);
  s.sdk.send(type, body);
  await until(() => !!mine(), `${answer} ${String(body.requestId)}`);
  return mine();
}
let cardNo = 0;
const giveCard = (id: string) => db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, 1, 1)").run("card-" + ++cardNo, id, REMAKE_CARD.itemTypeId);
const cards = (id: string) => Number(db.prepare("SELECT COUNT(*) AS n FROM item_stacks WHERE player_id=? AND item_type_id=?").get(id, REMAKE_CARD.itemTypeId)!.n);
const head = (room: { state: unknown }, s: Seat) => (room.state as any).players.get(s.sdk.sessionId);

async function townRoom() {
  const clock: ManualClock = { t: 4_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
  return colyseus.createRoom(ROOM_TOWN, {});
}

test("G1.41 เมือง + ทุ่ง: ชื่อใหม่ถึงทุกที่โดยไม่เข้าใหม่ · เพื่อนและบล็อกเดิมอยู่ครบ · ชื่อเก่าว่าง", async () => {
  const town = await townRoom();
  const { room: field } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await enter(town.roomId, "remake-a", "Aster", TOWN_MAP_ID);
  const b = await enter(field.roomId, "remake-b", "Rin", FIRST_MAP.id);
  const c = await enter(town.roomId, "remake-c", "Cole", TOWN_MAP_ID);
  giveCard(a.id);

  // ก่อนเปลี่ยน: B เป็นเพื่อนกับ A และอยู่ปาร์ตี้เดียวกัน · C บล็อก A
  await social.pump();
  await ask(a, C2S.friend, { requestId: "f1", action: "request", targetName: "Rin" }, S2C.friendResult);
  assert.equal((await ask(b, C2S.friend, { requestId: "f2", action: "accept", targetId: a.id }, S2C.friendResult)).outcome, "friends");
  assert.equal((await ask(c, C2S.chatBlock, { requestId: "k1", playerId: a.id, block: true }, S2C.chatBlocks)).ok, true);
  await ask(a, C2S.partyCreate, { requestId: "p1" }, S2C.partyResult);
  assert.equal((await ask(a, C2S.partyInvite, { requestId: "p2", targetName: "Rin" }, S2C.partyResult)).ok, true);
  await until(() => b.got[S2C.partyInvites]?.at(-1)?.invites?.length === 1, "B ได้คำเชิญ");
  const invite = b.got[S2C.partyInvites]!.at(-1).invites[0];
  assert.equal((await ask(b, C2S.partyAnswer, { requestId: "p3", inviteId: invite.inviteId, accept: true, rulesVersion: invite.rules.version }, S2C.partyResult)).ok, true);
  const partyNames = () => (b.got[S2C.party]?.at(-1)?.party?.members ?? []).map((m: any) => m.name);
  await until(() => partyNames().includes("Aster"), "B เห็น A ในปาร์ตี้");

  const done = await ask(a, C2S.remakeCharacter, { requestId: "r1", name: "Nova", dye: 7 }, S2C.remakeResult);
  assert.deepEqual(done, { requestId: "r1", ok: true, name: "Nova", appearance: "F03:7:1" });
  assert.equal(cards(a.id), 0);
  assert.equal(a.got[S2C.inventory]!.at(-1).stacks.some((s: any) => s.itemTypeId === REMAKE_CARD.itemTypeId), false, "กระเป๋าใหม่มาก่อนคำตอบ");
  await until(() => (c.sdk.state as any).players.get(a.sdk.sessionId)?.name === "Nova", "คนอื่นเห็นชื่อบนหัว");
  assert.equal((c.sdk.state as any).players.get(a.sdk.sessionId).appearance, "F03:7:1");
  assert.deepEqual(await ask(a, C2S.remakeCharacter, { requestId: "r1", name: "Other", dye: 1 }, S2C.remakeResult), done);

  // แชตโลกและกระซิบด้วยชื่อใหม่ · ชื่อเก่าหาไม่เจอ
  await ask(a, C2S.chatSend, { requestId: "m1", channel: "world", text: "สวัสดี" }, S2C.chatResult);
  await until(() => !!b.got[S2C.chat]?.some((m) => m.text === "สวัสดี"), "B ได้แชตโลก");
  assert.equal(b.got[S2C.chat]!.find((m) => m.text === "สวัสดี").fromName, "Nova");
  assert.equal((await ask(b, C2S.chatSend, { requestId: "m2", channel: "whisper", to: "nova", text: "ไปกัน" }, S2C.chatResult)).ok, true);
  assert.equal((await ask(b, C2S.chatSend, { requestId: "m3", channel: "whisper", to: "Aster", text: "ไปกัน" }, S2C.chatResult)).ok, false);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(c.got[S2C.chat]?.some((m) => m.fromId === a.id) ?? false, false, "คนที่บล็อกไว้ยังไม่ได้รับ");
  c.sdk.send(C2S.chatSync, {});
  await until(() => c.got[S2C.chatBlocks]!.length === 2, "รายชื่อบล็อก");
  assert.deepEqual(c.got[S2C.chatBlocks]!.at(-1).blocked, [{ playerId: a.id, name: "Nova" }]);

  // ปาร์ตี้และเพื่อน
  getPartyService().pump();
  await until(() => partyNames().includes("Nova"), "ปาร์ตี้เห็นชื่อใหม่");
  assert.deepEqual(partyNames().sort(), ["Nova", "Rin"]);
  await social.pump();
  await until(() => b.got[S2C.friends]?.at(-1)?.friends[0]?.name === "Nova", "B เห็นชื่อใหม่ในรายชื่อเพื่อน");
  assert.deepEqual((await services.friends.friendGraph(b.id)).friends.map((f) => f.friendId), [a.id]);

  // ชื่อเก่าว่างให้คนอื่นใช้
  giveCard(c.id);
  assert.equal((await ask(c, C2S.remakeCharacter, { requestId: "c1", name: "Nova", dye: 2 }, S2C.remakeResult)).reason, "taken");
  assert.equal(cards(c.id), 1);
  assert.deepEqual([head(town, c).name, head(town, c).appearance], ["Cole", "F03:2:1"]);
  assert.equal((await ask(c, C2S.remakeCharacter, { requestId: "c2", name: "Aster", dye: 2 }, S2C.remakeResult)).ok, true);
  assert.equal(head(town, c).name, "Aster");
});

test("G1.41 ทุ่ง: ล้ม เพิ่งสู้ ประลอง แลกของ ย้ายแมพ = ไม่หักการ์ดและไม่เปลี่ยน · พร้อมแล้วใช้ได้ · รูปผิด = bad-request", async () => {
  const { room, clock } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await enter(room.roomId, "remake-field", "Mali", FIRST_MAP.id);
  giveCard(a.id);
  const rt = (room as any).runtimes.get(a.sdk.sessionId);
  const party = (room as any).party;
  let n = 0;
  const use = (extra = {}) => ask(a, C2S.remakeCharacter, { requestId: "u" + ++n, name: "Meadow", dye: 4, ...extra }, S2C.remakeResult);
  const kept = { ok: false, name: "Mali", appearance: "F03:2:1" };

  rt.fightAt = clock.t;
  assert.deepEqual(await use(), { requestId: "u1", ...kept, reason: "fighting" });
  rt.fightAt = -Infinity;
  const hp = rt.state.hp;
  rt.state.hp = 0;
  assert.equal((await use()).reason, "dead");
  rt.state.hp = hp;
  const busyWith = party.busyWith;
  for (const [kind, reason] of [["trade", "trading"], ["duel", "duel"]] as const) {
    party.busyWith = () => kind;
    assert.equal((await use()).reason, reason);
  }
  party.busyWith = busyWith;
  const exits = (room as any).exits;
  const isFrozen = exits.isFrozen;
  exits.isFrozen = () => true;
  assert.equal((await use()).reason, "transferring");
  exits.isFrozen = isFrozen;
  assert.equal((await use({ dye: 12 })).reason, "bad-request");
  for (const bad of [{ skin: 3 }, { sex: "M" }]) assert.equal((await use(bad)).reason, "bad-request", "เพศและสีผิวเปลี่ยนไม่ได้");
  assert.equal((await use({ style: "M05" })).reason, "bad-style");
  assert.equal((await use({ style: "F10" })).reason, "bad-request");
  assert.equal(cards(a.id), 1);
  assert.equal(rt.state.name, "Mali");

  // ช่องที่ห้องใช้บอกอาชีพ Cleric ไม่ถูกเขียนทับ · เซฟเปลี่ยนตามจริง
  rt.state.appearance = "cleric.sun";
  assert.deepEqual(await use({ style: "F05" }), { requestId: "u" + n, ok: true, name: "Meadow", appearance: "F05:4:1" });
  assert.deepEqual([rt.state.name, rt.state.appearance, cards(a.id)], ["Meadow", "cleric.sun", 0]);
  assert.equal((await services.save.loadOrCreatePlayer("remake-field", "x")).appearance, "F05:4:1");
});

test("G1.41 กระเป๋าเต็ม: เข้าแมพแล้วได้ข้อความว่าการ์ดยังรออยู่ · ได้การ์ดแล้วไม่เตือน", async () => {
  const town = await townRoom();
  const { playerId } = await services.save.loadOrCreatePlayer("remake-wait", "Wait");
  await services.save.chooseName({ requestId: "first", playerId, name: "Wait", appearance: "F03:2:1" });
  db.prepare("UPDATE players SET created_at=1 WHERE player_id=?").run(playerId);
  const add = db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, 'weapon.starter-sword', 1, 1)");
  db.exec("BEGIN");
  for (let i = 0; i < 1000; i++) add.run("w" + i, playerId);
  db.exec("COMMIT");
  const full = await enter(town.roomId, "remake-wait", "Wait", TOWN_MAP_ID);
  await until(() => full.got[S2C.remakeCardWaiting]?.length === 1, "เตือนว่ากระเป๋าเต็ม");
  await full.sdk.leave(true);
  db.prepare("DELETE FROM item_stacks WHERE player_id=? AND stack_id<>'w1'").run(playerId);
  const again = await townRoom(); // ห้องเดิมปิดเองเมื่อว่าง
  const ok = await enter(again.roomId, "remake-wait", "Wait", TOWN_MAP_ID);
  await until(() => ok.got[S2C.nameChecked]?.length === 1, "เข้าแล้ว");
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(ok.got[S2C.remakeCardWaiting], undefined);
  assert.equal(cards(playerId), 1);
});
