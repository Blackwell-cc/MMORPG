// เพื่อนและโปรไฟล์ผ่านห้องแมพจริง (G11.16 G11.17 G11.19 · แชมป์ ทีม E 16 ธ.ค. 2026)
// ข้อความจริง C2S.friend C2S.profile → บันทึก SQLite (":memory:") → S2C.friends friendResult friendEvent profileResult
import { test, before, after, afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type FriendEvent, type FriendResult, type FriendsSnapshot, type ProfileResult } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { resetPartyService } from "../../src/party/party-service.ts";
import { resetSocialService, type SocialService } from "../../src/social/social-service.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "../rooms/helpers.ts";

let colyseus: ColyseusTestServer;
let services: DurableServices;
let social: SocialService;

before(async () => {
  services = createDurableServices(":memory:");
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => {
  resetPartyService();
  social = resetSocialService();
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  services.save.close();
});

interface Watch {
  results: FriendResult[];
  snaps: FriendsSnapshot[];
  events: FriendEvent[];
  profiles: ProfileResult[];
}

function watch(p: TestPlayer): Watch {
  const w: Watch = { results: [], snaps: [], events: [], profiles: [] };
  p.sdk.onMessage(S2C.friendResult, (m: FriendResult) => w.results.push(m));
  p.sdk.onMessage(S2C.friends, (m: FriendsSnapshot) => w.snaps.push(m));
  p.sdk.onMessage(S2C.friendEvent, (m: FriendEvent) => w.events.push(m));
  p.sdk.onMessage(S2C.profileResult, (m: ProfileResult) => w.profiles.push(m));
  for (const type of [S2C.party, S2C.partyInvites, S2C.partyResult, S2C.partyEvent]) p.sdk.onMessage(type, () => {});
  return w;
}

test("ห้องจริง: ได้รายชื่อตอนเข้า → ขอด้วยชื่อ → อีกฝ่ายได้แจ้ง → ตอบรับ → เห็นพื้นที่ → ดูโปรไฟล์ → บันทึกอยู่ในฐานข้อมูล", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "social-a", "Aster");
  const b = await join(colyseus, room, "social-b", "Rin");
  const wa = watch(a);
  const wb = watch(b);
  const idA = room.state.players.get(a.sessionId)!.id;
  const idB = room.state.players.get(b.sessionId)!.id;

  await social.pump();
  await until(() => wa.snaps.length > 0 && wb.snaps.length > 0, "ได้รายชื่อว่างตอนเข้า");
  assert.deepEqual(wa.snaps.at(-1)!.friends, []);

  const ask = async (p: TestPlayer, w: Watch, body: Record<string, unknown>) => {
    const requestId = newRequestId("friend");
    await sendAndWait(room, p, C2S.friend, { requestId, ...body });
    await until(() => w.results.some((r) => r.requestId === requestId), `ผล ${String(body.action)}`);
    return w.results.find((r) => r.requestId === requestId)!;
  };

  assert.equal((await ask(a, wa, { action: "request", targetName: "rin" })).outcome, "sent");
  await until(() => wb.events.length === 1, "B ได้แจ้งคำขอ");
  assert.deepEqual(wb.events[0], { kind: "request-in", playerId: idA, name: "Aster" });
  await until(() => wb.snaps.at(-1)?.incoming.length === 1, "B เห็นคำขอเข้า");

  assert.equal((await ask(b, wb, { action: "accept", targetId: idA })).outcome, "friends");
  await until(() => wa.snaps.at(-1)?.friends.length === 1, "A เห็นเพื่อน");
  assert.equal(wa.snaps.at(-1)!.friends[0]!.mapId, room.state.mapId, "เพื่อนเห็นแมพที่อยู่");
  assert.equal(wa.snaps.at(-1)!.friends[0]!.online, true);

  const requestId = newRequestId("profile");
  await sendAndWait(room, a, C2S.profile, { requestId, targetId: idB });
  await until(() => wa.profiles.some((r) => r.requestId === requestId), "ได้โปรไฟล์");
  const profile = wa.profiles.find((r) => r.requestId === requestId)!.profile!;
  assert.equal(profile.name, "Rin");
  assert.equal(profile.relation, "friend");
  assert.equal(profile.online, true);
  assert.equal(profile.party, null);
  assert.equal(profile.mapId, room.state.mapId);

  // (G11.129) ของที่สวมตรงกับที่สวมอยู่ตอนถาม และไม่มีรหัสกองหรือรหัสชิ้น
  const gearOf = async () => {
    const requestId = newRequestId("profile");
    await sendAndWait(room, a, C2S.profile, { requestId, targetId: idB });
    await until(() => wa.profiles.some((r) => r.requestId === requestId), "ได้โปรไฟล์อีกครั้ง");
    return wa.profiles.find((r) => r.requestId === requestId)!.profile!.gear;
  };
  assert.deepEqual(profile.gear, [], "ยังไม่ได้สวมอะไร");
  const bought = await services.save.commitBuy({ requestId: newRequestId("buy"), playerId: idB, npcId: "smith", itemTypeId: "hat.leather-cap", qty: 1, unitPrice: 0, bagRules: { maxBagStacks: 50, maxStackQty: 1, stackable: true } });
  assert.equal(typeof bought, "object");
  const stackId = (await services.save.getInventory(idB)).find((s) => s.itemTypeId === "hat.leather-cap")!.stackId;
  b.sdk.onMessage("*", () => {});
  await sendAndWait(room, b, C2S.equip, { requestId: newRequestId("on"), stackId });
  await until(() => room.state.players.get(b.sessionId)!.gear.get("head") === "hat.leather-cap", "B สวมหมวกแล้ว");
  assert.deepEqual(await gearOf(), [{ slot: "head", itemTypeId: "hat.leather-cap" }], "ตรงกับที่สวมอยู่ตอนนี้");
  assert.equal(JSON.stringify(wa.profiles).includes(stackId), false);
  await sendAndWait(room, b, C2S.unequip, { requestId: newRequestId("off"), slot: "head" });
  await until(() => !room.state.players.get(b.sessionId)!.gear.has("head"), "B ถอดแล้ว");
  assert.deepEqual(await gearOf(), []);

  assert.deepEqual((await services.friends.friendGraph(idA)).friends.map((f) => f.friendId), [idB], "บันทึกในฐานข้อมูลจริง");
});
