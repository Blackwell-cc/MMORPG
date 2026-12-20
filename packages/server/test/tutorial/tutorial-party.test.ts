// (G10.2 · G11.3 แชมป์ 16 ธ.ค. 2026) บทสอนกับปาร์ตี้: นับล่าและสิทธิ์เยลลี่เฉพาะคนที่ตีเอง (row.byDamage)
// ตกลงกับทีม E ใน playtest-contract.md: สมาชิกปาร์ตี้ที่ไม่ได้ตีได้ส่วนแบ่ง EXP แต่ไม่ได้ยอดบทสอน
import { test, before, after, afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type PartyInvitesEvent, type PartyResult, type PartySnapshot } from "@upclass/shared";
import { TUTORIAL_QUEST_ID, tutorialCounterId } from "@upclass/shared/data/tutorial.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { resetPartyService } from "../../src/party/party-service.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "../rooms/helpers.ts";

let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(":memory:");
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => resetPartyService());
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  services.save.close();
});

const SLIME = "slime-1";

function watchParty(p: TestPlayer) {
  const w = { results: [] as PartyResult[], snaps: [] as PartySnapshot[], invites: [] as PartyInvitesEvent[] };
  p.sdk.onMessage(S2C.partyResult, (m: PartyResult) => w.results.push(m));
  p.sdk.onMessage(S2C.party, (m: PartySnapshot) => w.snaps.push(m));
  p.sdk.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => w.invites.push(m));
  p.sdk.onMessage(S2C.partyEvent, () => {});
  p.sdk.onMessage(S2C.tutorial, () => {});
  return w;
}

async function ask(room: FieldRoom, p: TestPlayer, w: ReturnType<typeof watchParty>, type: string, body: Record<string, unknown>) {
  const requestId = newRequestId("party");
  await sendAndWait(room, p, type, { requestId, ...body });
  await until(() => w.results.some((r) => r.requestId === requestId), `ผล ${type}`);
  return w.results.find((r) => r.requestId === requestId)!;
}

/** รอจนค่าที่อ่านจากที่บันทึกตรงตามที่ต้องการ (until ของ helpers รับเฉพาะเงื่อนไขแบบไม่ async) */
async function waitCount(playerId: string, questId: string, want: number, label: string): Promise<void> {
  const started = Date.now();
  while ((await counter(playerId, questId)) !== want) {
    if (Date.now() - started > 5_000) throw new Error(`รอไม่ครบเวลา: ${label} (ได้ ${await counter(playerId, questId)})`);
    await new Promise((r) => setTimeout(r, 20));
  }
}

async function counter(playerId: string, questId: string): Promise<number> {
  return (await services.save.getQuests(playerId)).find((q) => q.questId === questId)?.progress ?? 0;
}

test("ปาร์ตี้: A ตีสไลม์ตายคนเดียว B ไม่ได้ตี · B ได้ส่วนแบ่ง EXP แต่ยอดล่าบทสอนและนับสไลม์ของสิทธิ์เยลลี่ไม่ขยับ", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "tut-party-a", "Mali");
  const b = await join(colyseus, room, "tut-party-b", "Rin");
  const wa = watchParty(a);
  const wb = watchParty(b);
  const idA = room.state.players.get(a.sessionId)!.id;
  const idB = room.state.players.get(b.sessionId)!.id;

  // ทั้งคู่สมัครกิลด์แล้ว (อยู่ในบทสอน) ก่อนตี
  for (const id of [idA, idB]) {
    const r = await services.tutorial.apply(id, { kind: "confirm", step: "join-guild" }, TOWN_MAP_ID);
    assert.equal(r.kind, "advanced");
    assert.equal(await counter(id, TUTORIAL_QUEST_ID), 1);
  }

  assert.equal((await ask(room, a, wa, C2S.partyInvite, { targetName: "Rin" })).ok, true);
  await until(() => (wb.invites.at(-1)?.invites.length ?? 0) === 1, "B เห็นคำเชิญ");
  const inv = wb.invites.at(-1)!.invites[0]!;
  assert.equal((await ask(room, b, wb, C2S.partyAnswer, { inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version })).ok, true);
  await until(() => wa.snaps.at(-1)?.party?.members.length === 2, "A เห็นสมาชิก 2 คน");

  // A ตีคนเดียวจนสไลม์ตาย (B ยืนอยู่ใกล้ ไม่ได้ตี)
  for (let i = 0; i < 8 && room.monster(SLIME)!.state.hp > 0; i++) {
    const m = room.monster(SLIME)!.state;
    await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: m.x, aimY: m.y });
    room.advance(450);
  }
  await until(() => a.rewards.length === 1 && b.rewards.length === 1, "ทั้งสองได้รางวัล EXP");
  assert.ok(b.rewards[0]!.expGained > 0, "B ได้ส่วนแบ่ง EXP ของปาร์ตี้");

  await waitCount(idA, tutorialCounterId("defeats"), 1, "A ได้ยอดล่า 1");
  // รอคิวบันทึกของทั้งห้องให้หมดก่อนตรวจว่า B ไม่ได้อะไร
  await waitCount(idA, "guild-journey.loot-kills", 1, "A นับสไลม์ของสิทธิ์เยลลี่ 1");
  room.advance(100);
  assert.equal(await counter(idB, tutorialCounterId("defeats")), 0, "B ไม่ได้ตี: ไม่ได้ยอดล่าบทสอน");
  assert.equal(await counter(idB, "guild-journey.loot-kills"), 0, "B ไม่ได้ตี: ไม่นับสไลม์ของสิทธิ์เยลลี่");
});
