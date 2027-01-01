// (G11.34) ปิดเปิดเซิร์ฟเวอร์จริงบนเซฟเดียวกัน ผู้เล่นต่อเข้ามาใหม่ผ่านห้องจริง · เจ้าของไฟล์: แชมป์ ทีม E (31 ธ.ค. 2026)
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Room as SdkRoom } from "@colyseus/sdk";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type PartyInvitesEvent, type PartySnapshot } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { getPartyService, PartyService, resetPartyService } from "../../src/party/party-service.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, newRequestId, until } from "../rooms/helpers.ts";

test("เปิดเซิร์ฟเวอร์ใหม่ทั้งที่มีคนเล่นอยู่: ต่อเข้ามาแล้วได้ปาร์ตี้เดิมบนจอ คนที่ออกไปก่อนปิดไม่ได้", async (t) => {
  const saves = tempSaves(t);
  let server: ColyseusTestServer | undefined;
  const start = async () => {
    resetPartyService(new PartyService());
    const services = saves.open();
    server = await bootFreePort(createServer(services));
    const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
    const stop = async () => {
      await server!.shutdown();
      server = undefined;
      await services.save.close();
    };
    return { room, stop };
  };
  t.after(async () => {
    await server?.shutdown();
    resetFieldRoomConfig();
    resetPartyService();
  });
  const enter = async (room: FieldRoom, key: string, name: string) => {
    // ฟังข้อความทันทีที่เข้าห้อง: ก้อนปาร์ตี้มาครั้งเดียว เครื่องช้าแล้วรอสถานะก่อนจะพลาด
    const p = (await server!.sdk.joinById(room.roomId, { playerKey: key, name })) as SdkRoom;
    const seen: PartySnapshot[] = [];
    const invites: PartyInvitesEvent[] = [];
    p.onMessage(S2C.party, (m: PartySnapshot) => seen.push(m));
    p.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => invites.push(m));
    p.onMessage("*", () => {});
    await until(() => room.state.players.has(p.sessionId), `${name} in the room`);
    return { send: (type: string, body: object) => p.send(type, { requestId: newRequestId("party"), ...body }), id: room.state.players.get(p.sessionId)!.id, seat: () => room.state.players.get(p.sessionId)!, seen, invites };
  };

  let { room, stop } = await start();
  let a = await enter(room, "restart-a", "Mali");
  let b = await enter(room, "restart-b", "Rin");
  let c = await enter(room, "restart-c", "Tian");
  for (const [p, name] of [[b, "Rin"], [c, "Tian"]] as const) {
    a.send(C2S.partyInvite, { targetName: name });
    await until(() => (p.invites.at(-1)?.invites.length ?? 0) === 1, `invitation for ${name}`);
    const inv = p.invites.at(-1)!.invites[0]!;
    p.send(C2S.partyAnswer, { inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version });
    await until(() => !!p.seen.at(-1)?.party, `${name} joined`);
  }
  a.send(C2S.partyRules, { exp: "killer", loot: "random", rulesVersion: 1 });
  await until(() => b.seen.at(-1)?.party?.rules.exp === "killer", "new rules");
  c.send(C2S.partyLeave, {});
  await until(() => c.seen.at(-1)?.party === null, "left");
  const before = b.seen.at(-1)!.party!;
  await stop();

  ({ room, stop } = await start());
  assert.equal(getPartyService().partyIdOf(a.id), before.partyId, "back before anyone connects");
  b = await enter(room, "restart-b", "Rin");
  await until(() => !!b.seen.at(-1)?.party, "party on the screen");
  const now = b.seen.at(-1)!.party!;
  assert.deepEqual([now.partyId, now.leaderId, now.rules], [before.partyId, a.id, before.rules]);
  assert.deepEqual(now.members.map((m) => [m.name, m.online]), [["Mali", false], ["Rin", true]]);
  a = await enter(room, "restart-a", "Mali");
  c = await enter(room, "restart-c", "Tian");
  await until(() => b.seen.at(-1)?.party?.members[0]?.online === true && a.seat().inParty === true, "both together");
  assert.equal(c.seat().inParty, false);
  assert.equal(getPartyService().partyIdOf(c.id), undefined);
  await stop();
});
