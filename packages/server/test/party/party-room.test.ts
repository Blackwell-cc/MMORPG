// ปาร์ตี้ในห้องแมพจริง (G11.2 G11.3) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ชวน ตอบรับ ผ่านข้อความจริง แล้วตีสไลม์ตัวเดียวกัน: EXP แบ่งตามกติกาปาร์ตี้ ของดรอปมีสิทธิ์ตามกติกา
import { avatarOfPlayer, jobNameOf } from "@upclass/shared/avatar.ts";
import { test, before, after, afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type PartyInvitesEvent, type PartyResult, type PartySnapshot } from "@upclass/shared";
import { PARTY_SHARE } from "@upclass/shared/data/party.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { getPartyService, resetPartyService } from "../../src/party/party-service.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "../rooms/helpers.ts";

let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  // ของบนพื้นตัวจริง (loot-service.ts) แบบเดียวกับเซิร์ฟเวอร์ที่เล่นจริง · บันทึกในหน่วยความจำ
  services = createDurableServices(":memory:");
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => {
  resetPartyService();
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  services.save.close();
});

const SLIME = "slime-1";

interface PartyWatch {
  results: PartyResult[];
  snaps: PartySnapshot[];
  invites: PartyInvitesEvent[];
}

function watchParty(p: TestPlayer): PartyWatch {
  const w: PartyWatch = { results: [], snaps: [], invites: [] };
  p.sdk.onMessage(S2C.partyResult, (m: PartyResult) => w.results.push(m));
  p.sdk.onMessage(S2C.party, (m: PartySnapshot) => w.snaps.push(m));
  p.sdk.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => w.invites.push(m));
  p.sdk.onMessage(S2C.partyEvent, () => {});
  return w;
}

async function ask(room: FieldRoom, p: TestPlayer, w: PartyWatch, type: string, body: Record<string, unknown>): Promise<PartyResult> {
  const requestId = newRequestId("party");
  await sendAndWait(room, p, type, { requestId, ...body });
  await until(() => w.results.some((r) => r.requestId === requestId), `ผล ${type}`);
  return w.results.find((r) => r.requestId === requestId)!;
}

async function basicHit(room: FieldRoom, p: TestPlayer) {
  const m = room.monster(SLIME)!.state;
  await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: m.x, aimY: m.y });
  room.advance(450);
}

async function partyOfTwo(tag: string) {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, `party-${tag}-a`, "Mali");
  const b = await join(colyseus, room, `party-${tag}-b`, "Rin");
  const wa = watchParty(a);
  const wb = watchParty(b);
  const idA = room.state.players.get(a.sessionId)!.id;
  const idB = room.state.players.get(b.sessionId)!.id;
  assert.equal((await ask(room, a, wa, C2S.partyInvite, { targetName: "Rin" })).ok, true);
  await until(() => (wb.invites.at(-1)?.invites.length ?? 0) === 1, "B เห็นคำเชิญ");
  const inv = wb.invites.at(-1)!.invites[0]!;
  assert.equal(inv.fromName, "Mali");
  assert.equal((await ask(room, b, wb, C2S.partyAnswer, { inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version })).ok, true);
  await until(() => wa.snaps.at(-1)?.party?.members.length === 2, "A เห็นสมาชิก 2 คน");
  return { room, a, b, wa, wb, idA, idB };
}

/** A ตี 78 B ตี 42 (เหมือน field-combat) สไลม์ EXP 12 ตาย */
async function killTogether(room: FieldRoom, a: TestPlayer, b: TestPlayer) {
  await basicHit(room, a);
  await basicHit(room, a);
  await basicHit(room, a);
  await basicHit(room, b);
  await basicHit(room, b);
  await until(() => a.rewards.length === 1 && b.rewards.length === 1, "ทั้งสองได้รางวัล");
}

test("ปาร์ตี้ค่าเริ่มต้น (EXP เท่ากัน ของใครของมัน): 12 × 1.1 = 13 แบ่ง 7/6 · แต่ละคนได้กองของตัวเองจนของหาย", async () => {
  const { room, a, b, wa, wb, idA, idB } = await partyOfTwo("default");
  // (G11.61) ปาร์ตี้และคำเชิญบอกหน้าตาตามอาชีพจริงของแต่ละคน
  const looks = [a, b].map((p) => avatarOfPlayer(room.state.players.get(p.sessionId)!));
  assert.deepEqual(wa.snaps.at(-1)!.party!.members.map((m) => m.avatar), looks);
  assert.notEqual(jobNameOf(looks[0]), "");
  assert.equal(wb.invites.find((m) => m.invites.length)!.invites[0]!.fromAvatar, looks[0]);
  const changing = room.state.players.get(b.sessionId)!;
  changing.novice = false;
  changing.archerTrial = true;
  getPartyService().pump();
  await until(() => jobNameOf(wa.snaps.at(-1)!.party!.members[1]!.avatar) === "Archer", "เปลี่ยนอาชีพแล้วปาร์ตี้เห็นตาม");
  changing.archerTrial = false;
  assert.deepEqual(wa.snaps.at(-1)!.party!.rules, { exp: "equal", loot: "personal", version: 1 });
  await killTogether(room, a, b);
  assert.equal(a.rewards[0]!.expGained, 7, "13 หาร 2 เศษให้คนตีมากกว่า");
  assert.equal(b.rewards[0]!.expGained, 6);
  // ตัวสุ่ม 0.1: แต่ละคนสุ่มตารางเอง โอกาส × 0.55 → เยลลี่ (44%) และกลีบชบา (12.1%) ตก เมล็ดใส (8.25%) ไม่ตก
  // (G6.46 แก้ตั้งใจ) ได้หลายแถวเก็บแถวหายากสุด 1 ชิ้น: แต่ละคนได้กลีบชบา 1 กอง
  // (G7.138) สไลม์ทุ่งใบอ่อนมีมีดในตาราง จึงสุ่มครั้งเดียวต่อคนตามโอกาสจริงเดิม: 0.1 อยู่ในช่วงเยลลี่ (50.6% × 0.55) → เยลลี่คนละ 1 กอง
  await until(() => room.state.drops.size === 2, "ของ 2 กอง คนละ 1");
  const drops = [...room.state.drops.values()];
  const pid = wa.snaps.at(-1)!.party!.partyId;
  for (const owner of [idA, idB]) {
    const mine = drops.filter((d) => d.priorityOwnerId === owner);
    assert.deepEqual(mine.map((d) => [d.itemTypeId, d.qty]), [[ITEM.slimeJelly, 1]], `ของของ ${owner}`);
  }
  assert.ok(drops.every((d) => d.personal && d.priorityParty === pid));
  const record = services.loot.listDrops().find((d) => room.state.drops.has(d.dropId) && d.priorityOwnerId === idB)!;
  assert.equal(record.priorityUntil, record.expiresAt, "เป็นของ B จนของหาย");
});

test("หัวหน้าเปลี่ยนกติกา (ตามส่วนร่วม ใครเก็บก่อนได้ก่อน): 13 แบ่งตามดาเมจ 8/5 · ของสุ่มครั้งเดียว สมาชิกเก็บได้ทุกคน", async () => {
  const { room, a, b, wa, wb, idA, idB } = await partyOfTwo("rules");
  assert.equal((await ask(room, b, wb, C2S.partyRules, { exp: "contribution", loot: "first-come", rulesVersion: 1 })).reason, "not-leader");
  assert.equal((await ask(room, a, wa, C2S.partyRules, { exp: "contribution", loot: "first-come", rulesVersion: 1 })).ok, true);
  await until(() => wb.snaps.at(-1)?.party?.rules.version === 2, "B เห็นกติกาใหม่");
  await killTogether(room, a, b);
  assert.equal(a.rewards[0]!.expGained, 8, "13 × 78/120 = 8.45");
  assert.equal(b.rewards[0]!.expGained, 5, "13 × 42/120 = 4.55 เศษมากกว่าได้ 1");
  // (G6.46 แก้ตั้งใจ) สุ่มครั้งเดียวเหมือนคนเดียว ได้ 1 ชิ้น (เมล็ดใส แถวหายากสุดที่ตก)
  await until(() => room.state.drops.size === 1, "ของ 1 กอง (สุ่มครั้งเดียวเหมือนคนเดียว)");
  // บริการของบนพื้นใช้ร่วมกันทุกเทสต์ในไฟล์นี้: ดูเฉพาะกองของห้องนี้
  for (const d of services.loot.listDrops().filter((r) => room.state.drops.has(r.dropId))) {
    assert.equal(d.priorityOwnerId, idA);
    assert.deepEqual([...(d.sharedWith ?? [])].sort(), [idA, idB].sort());
    assert.equal(d.personal, undefined);
  }
});

test("ออกจากปาร์ตี้แล้ว: ตีด้วยกันกลับไปแบ่งตามดาเมจแบบเดิม 8/4", async () => {
  const { room, a, b, wb } = await partyOfTwo("leave");
  assert.equal((await ask(room, b, wb, C2S.partyLeave, {})).ok, true);
  await until(() => wb.snaps.at(-1)?.party === null, "B ไม่มีปาร์ตี้");
  await killTogether(room, a, b);
  assert.equal(a.rewards[0]!.expGained, 8);
  assert.equal(b.rewards[0]!.expGained, 4);
});

test("G11.115 สมาชิกคนที่สามออฟไลน์อยู่ในรายชื่อ: EXP และของดรอปแบ่งเท่าตอนมีสองคน", async () => {
  const { room, a, b, wa, idA, idB } = await partyOfTwo("offline");
  const c = await join(colyseus, room, "party-offline-c", "Nok");
  const wc = watchParty(c);
  const idC = room.state.players.get(c.sessionId)!.id;
  assert.equal((await ask(room, a, wa, C2S.partyInvite, { targetName: "Nok" })).ok, true);
  await until(() => (wc.invites.at(-1)?.invites.length ?? 0) === 1, "C เห็นคำเชิญ");
  assert.equal((await ask(room, c, wc, C2S.partyAnswer, { inviteId: wc.invites.at(-1)!.invites[0]!.inviteId, accept: true })).ok, true);
  await c.sdk.leave();
  await until(() => !room.state.players.has(c.sessionId), "C ออกจากห้อง");
  await killTogether(room, a, b);
  assert.equal(getPartyService().viewOf(idA)!.members.length, 3);
  assert.deepEqual([a.rewards[0]!.expGained, b.rewards[0]!.expGained], [7, 6], "12 × 1.1 for two people, as without C");
  await until(() => room.state.drops.size === 2, "ของ 2 กอง คนละ 1");
  const owners = services.loot.listDrops().filter((d) => room.state.drops.has(d.dropId)).map((d) => d.priorityOwnerId);
  assert.deepEqual(owners.sort(), [idA, idB].sort());
  assert.equal(owners.includes(idC), false);
});

for(const mode of ['personal','first-come'] as const)test('tutorial jelly entitlement preserves party '+mode+' loot and cannot be used by the other member',async()=>{
 const {room,a,b,wa,idA,idB}=await partyOfTwo('tutorial-'+mode);
 if(mode==='first-come')assert.equal((await ask(room,a,wa,C2S.partyRules,{exp:'equal',loot:mode,rulesVersion:1})).ok,true);
 for(const id of [idA,idB]){
  await services.tutorial.apply(id,{kind:'confirm',step:'join-guild'},'town-01');
  await services.tutorial.killLoot(id,'seed-1',0);await services.tutorial.killLoot(id,'seed-2',0);
 }
 // (G10.44) main G6.46: มอน 1 ตัวได้ของ 1 ชิ้น · ใครเก็บก่อนสุ่มครั้งเดียว จึงตั้งตารางเป็นเยลลี่อย่างเดียวเพื่อตรวจว่าเยลลี่ธรรมดาที่แบ่งกันยังเป็นของปาร์ตี้
 if(mode==='first-come'){const mon=room.monster(SLIME)! as any;mon.def={...mon.def,drops:[{itemTypeId:ITEM.slimeJelly,chance:1,min:1,max:1}]};}
 // (G7.138) ของใครของมัน: ตั้งตารางเป็นกลีบชบาอย่างเดียว เพราะเยลลี่ที่ตกเองจะแทนเยลลี่ชดเชย
 if(mode==='personal'){const mon=room.monster(SLIME)! as any;mon.def={...mon.def,drops:[{itemTypeId:'herb.hibiscus',chance:1,min:1,max:1}]};}
 await killTogether(room,a,b);
 // ของใครของมัน: กลีบชบาคนละ 1 + เยลลี่ชดเชยคนละ 1 · ใครเก็บก่อน: เยลลี่ที่แบ่งกัน 1 + เยลลี่ชดเชยคนละ 1
 await until(()=>room.state.drops.size===(mode==='first-come'?3:4),'normal party drops plus protected entitlement');
 const pendingA=await services.tutorial.pendingLoot(idA),pendingB=await services.tutorial.pendingLoot(idB);assert.ok(pendingA);assert.ok(pendingB);assert.notEqual(pendingA.dropId,pendingB.dropId);
 const d=services.loot.listDrops().find(d=>d.dropId===pendingA.dropId)!;
 assert.equal((await services.loot.pickup({playerId:idB,requestId:'cannot-steal-'+mode,dropId:d.dropId,playerX:d.x,playerY:d.y,now:d.expiresAt-1})).ok,false);
 assert.equal((await services.loot.pickup({playerId:idA,requestId:'own-'+mode,dropId:d.dropId,playerX:d.x,playerY:d.y,now:d.expiresAt-1})).ok,true);
 if(mode==='first-come'){const shared=services.loot.listDrops().find(d=>d.itemTypeId===ITEM.slimeJelly&&d.sharedWith?.includes(idB));assert.ok(shared,'shared natural jelly remains normal party loot');}
});

test('shared natural jelly collected before kill three suppresses only the collector compensation even without room callback',async()=>{
 const {room,a,b,wa,idA,idB}=await partyOfTwo('natural-before-third');
 assert.equal((await ask(room,a,wa,C2S.partyRules,{exp:'equal',loot:'first-come',rulesVersion:1})).ok,true);
 for(const id of [idA,idB])await services.tutorial.apply(id,{kind:'confirm',step:'join-guild'},'town-01');
 // (G10.44) main G6.46: มอน 1 ตัวได้ของ 1 ชิ้น · ตั้งตารางเป็นเยลลี่อย่างเดียวให้ได้เยลลี่ที่แบ่งกัน 1 กอง
 {const mon=room.monster(SLIME)! as any;mon.def={...mon.def,drops:[{itemTypeId:ITEM.slimeJelly,chance:1,min:1,max:1}]};}
 await killTogether(room,a,b);await until(()=>room.state.drops.size===1,'shared natural drops');
 const natural=services.loot.listDrops().find(d=>room.state.drops.has(d.dropId)&&d.itemTypeId===ITEM.slimeJelly)!;assert.ok(natural.sharedWith?.includes(idA));
 assert.equal((await services.loot.pickup({playerId:idA,requestId:'natural-without-callback',dropId:natural.dropId,playerX:natural.x,playerY:natural.y,now:room.now})).ok,true);
 // Do not send tutorialFact: the item and picked counter must already be atomic.
 assert.equal((await services.save.getQuests(idA)).find(q=>q.questId==='guild-journey.jelly-received')?.progress,1);
 for(const id of [idA,idB]){await services.tutorial.killLoot(id,'next-2',0);await services.tutorial.killLoot(id,'next-3',0);}
 assert.equal(await services.tutorial.pendingLoot(idA),undefined);
 assert.equal((await services.tutorial.pendingLoot(idB))?.qty,1);
});

test("(G11.62 G11.63) ห้องจริง: ขอเข้าร่วมผ่านข้อความ คนในห้องเห็นป้ายมีปาร์ตี้ · สลับตัวละครในบัญชีเดียวกันแล้วยังอยู่ปาร์ตี้เดิม", async () => {
  const { room, a, wa, idA } = await partyOfTwo("ask");
  const c = await join(colyseus, room, "account.acc-one.main", "Knight");
  const wc = watchParty(c);
  const stateOf = (p: TestPlayer) => room.state.players.get(p.sessionId)!;
  getPartyService().pump();
  assert.equal(stateOf(a).inParty, true);
  assert.equal(stateOf(c).inParty, false);
  assert.equal((await ask(room, c, wc, C2S.partyInvite, { targetId: idA })).reason, "target-in-party");
  assert.equal((await ask(room, c, wc, C2S.partyAsk, { targetId: idA })).ok, true);
  await until(() => (wa.invites.at(-1)?.invites.length ?? 0) === 1, "หัวหน้าเห็นคำขอ");
  const card = wa.invites.at(-1)!.invites[0]!;
  assert.equal(card.ask, true);
  assert.equal((await ask(room, a, wa, C2S.partyAnswer, { inviteId: card.inviteId, accept: true })).ok, true);
  await until(() => wc.snaps.at(-1)?.party?.members.length === 3, "คนขอเข้าปาร์ตี้แล้ว");
  assert.equal(stateOf(c).inParty, true);
  const partyId = wc.snaps.at(-1)!.party!.partyId;
  await c.sdk.leave();
  await until(() => !room.state.players.has(c.sessionId), "ตัวเดิมออกจากห้อง");
  const d = await join(colyseus, room, "account.acc-one.extra", "Rogue");
  const other = await join(colyseus, room, "account.acc-two.main", "Stranger");
  getPartyService().pump();
  assert.equal(getPartyService().partyIdOf(stateOf(d).id), partyId);
  assert.equal(getPartyService().partyIdOf(stateOf(other).id), undefined);
  await until(() => wa.snaps.at(-1)!.party!.members.some((m) => m.name === "Rogue"), "หัวหน้าเห็นตัวใหม่");
  assert.deepEqual(wa.snaps.at(-1)!.party!.members.map((m) => m.name), ["Mali", "Rin", "Rogue"]);
});

test("G11.117 ห้องจริง: เพื่อนที่ยืนไกลเกินระยะไม่ได้ EXP และไม่แย่งโอกาสดรอป · คนตีได้เต็มเหมือนเล่นคนเดียว", async () => {
  const { room, a, b, idA } = await partyOfTwo("far");
  const mate = room.state.players.get(b.sessionId)!;
  mate.x = 1100 + PARTY_SHARE.reach + 1;
  for (let i = 0; i < 5; i++) await basicHit(room, a);
  await until(() => a.rewards.length === 1, "A ได้รางวัล");
  room.advance(300);
  assert.equal(a.rewards[0]!.expGained, 12);
  assert.equal(b.rewards.length, 0);
  assert.ok([...room.state.drops.values()].every((d) => d.priorityOwnerId === idA));
});

test("G11.117 ห้องจริง: เลเวลห่าง 15 ขึ้นไป ยืนข้างกันก็ไม่ได้ EXP จากเพื่อน", async () => {
  const { room, a, b } = await partyOfTwo("gap");
  room.state.players.get(b.sessionId)!.level = room.state.players.get(a.sessionId)!.level + 15;
  for (let i = 0; i < 5; i++) await basicHit(room, a);
  await until(() => a.rewards.length === 1, "A ได้รางวัล");
  room.advance(300);
  assert.equal(a.rewards[0]!.expGained, 12);
  assert.equal(b.rewards.length, 0);
});
