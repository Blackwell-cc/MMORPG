// (G11.34) ปาร์ตี้คงอยู่หลังปิดเปิดเซิร์ฟเวอร์ · เจ้าของไฟล์: แชมป์ ทีม E (31 ธ.ค. 2026)
// ใช้ไฟล์เซฟจริงใน temp กับห้องปลอม นาฬิกาของบริการปรับเอง · เทสต์สุดท้ายใช้ห้องจริงและเซิร์ฟเวอร์จริง
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { S2C, type PartyInvitesEvent, type PartyResult, type PartySnapshot } from "@upclass/shared";
import { PARTY } from "@upclass/shared/data/party.ts";
import { readAvatar } from "@upclass/shared/avatar.ts";
import { PartyService } from "../../src/party/party-service.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { FakeRoom } from "./fake-room.ts";

const MIN = 60_000;

/** เซฟจริงหนึ่งไฟล์ เปิดปิดเซิร์ฟเวอร์ได้หลายรอบ · บัญชี = ตัวแรกของกุญแจตัวละคร ("a", "a2" = บัญชี a) */
async function world(t: TestContext) {
  const saves = tempSaves(t);
  const clock = { t: 1_000_000 };
  const ids: Record<string, string> = {};
  const keyOf = (playerId: string) => Object.keys(ids).find((k) => ids[k] === playerId)!;
  let n = 0;
  let req = 0;
  let live!: { services: DurableServices; service: PartyService; town: FakeRoom };
  const open = () => {
    const services = saves.open();
    const service = new PartyService({ now: () => clock.t, autoPump: false, newId: () => `id${++n}`, accountOf: (id) => keyOf(id)[0]! });
    service.useStore(services.parties);
    const town = new FakeRoom(`town-${++n}`, "town-01");
    service.addRoom(town);
    live = { services, service, town };
  };
  open();
  for (const k of ["a", "a2", "b", "c", "d"]) ids[k] = (await live.services.save.loadOrCreatePlayer(`key-${k}`, `Hero ${k}`)).playerId;
  const w = {
    file: saves.file,
    clock,
    id: (k: string) => ids[k]!,
    get service() {
      return live.service;
    },
    get town() {
      return live.town;
    },
    get save() {
      return live.services.save;
    },
    close: () => live.services.save.close(),
    open,
    /** ปิดแล้วเปิดใหม่ · away = ปิดอยู่นานเท่าไร */
    async restart(away = 0) {
      await live.services.save.close();
      clock.t += away;
      open();
    },
    join: (...keys: string[]) => {
      for (const k of keys) live.town.join(ids[k]!, `Hero ${k}`);
      live.service.pump();
    },
    addId: (k: string, playerId: string) => void (ids[k] = playerId),
    leave: (...keys: string[]) => {
      for (const k of keys) live.town.leave(ids[k]!);
    },
    wait(ms: number) {
      clock.t += ms;
      live.service.pump();
    },
    ask(k: string, action: Parameters<PartyService["handle"]>[0], body: Record<string, unknown> = {}): PartyResult {
      const requestId = `r${++req}`;
      live.service.handle(action, live.town, live.town.sid(ids[k]!), { requestId, ...body });
      return live.town.last<PartyResult>(ids[k]!, S2C.partyResult)!;
    },
    /** คนแรกเป็นหัวหน้า เข้าห่างกันคนละ 1 วินาที */
    party(...keys: string[]) {
      const [lead, ...rest] = keys as [string, ...string[]];
      assert.equal(w.ask(lead, "create").ok, true);
      for (const k of rest) {
        clock.t += 1000;
        assert.equal(w.ask(lead, "invite", { targetId: ids[k] }).ok, true);
        const inv = live.town.last<PartyInvitesEvent>(ids[k]!, S2C.partyInvites)!.invites.at(-1)!;
        assert.equal(w.ask(k, "answer", { inviteId: inv.inviteId, accept: true }).ok, true);
      }
      return live.service.partyIdOf(ids[lead]!)!;
    },
    /** สมาชิกตามลำดับเข้า เห็นจากคนนี้ */
    names: (k: string) => live.service.viewOf(ids[k]!)?.members.map((m) => keyOf(m.playerId)),
    leader: (k: string) => keyOf(live.service.viewOf(ids[k]!)!.leaderId),
    sent: (k: string) => live.town.last<PartySnapshot>(ids[k]!, S2C.party)?.party,
    sql<T>(run: (db: DatabaseSync) => T): T {
      const db = new DatabaseSync(saves.file);
      try {
        return run(db);
      } finally {
        db.close();
      }
    },
    rows: () => w.sql((db) => db.prepare("SELECT party_id, body FROM party_groups").all() as Array<{ party_id: string; body: string }>),
  };
  return w;
}

test("G1.48 สมาชิกที่ไม่ได้อยู่ในเกมตั้งชื่อใหม่: เพื่อนในปาร์ตี้เห็นชื่อใหม่ทันที และยังเป็นชื่อใหม่หลังเปิดเซิร์ฟเวอร์ใหม่", async (t) => {
  const w = await world(t);
  w.join("a", "b");
  w.party("a", "b");
  w.leave("b");
  w.wait(1000);
  w.sql((db) => db.prepare("UPDATE players SET name='ไอ้ควายดำ', name_key='ไอ้ควายดำ', name_chosen=1 WHERE player_id=?").run(w.id("b")));
  assert.deepEqual(await w.save.renameUnfit({ playerId: w.id("b"), name: "Mira" }), { ok: true, name: "Mira" });
  w.service.renamePlayer(w.id("b"), "Mira");
  w.service.renamePlayer("nobody", "Mira");
  w.wait(1000);
  const nameOf = () => w.service.viewOf(w.id("a"))!.members.find((m) => m.playerId === w.id("b"))!.name;
  assert.equal(nameOf(), "Mira");
  assert.equal(w.sent("a")!.members.find((m) => m.playerId === w.id("b"))!.name, "Mira");
  await w.restart();
  assert.equal(nameOf(), "Mira");
});

test("ปิดนานแค่ไหนก็ได้: คนที่กลับเข้ามาอยู่ปาร์ตี้เดิม หัวหน้า ลำดับ และกติกาเดิม · คนที่ยังไม่กลับแสดงว่าไม่อยู่", async (t) => {
  const w = await world(t);
  await w.save.setLastMap(w.id("c"), "meadow-01");
  w.join("a", "b", "c");
  const partyId = w.party("b", "a", "c");
  assert.equal(w.ask("b", "rules", { exp: "contribution", loot: "first-come", rulesVersion: 1 }).ok, true);
  const before = w.service.viewOf(w.id("a"))!;

  await w.restart(3 * 60 * MIN);
  w.join("a");
  const now = w.sent("a")!;
  assert.equal(now.partyId, partyId);
  assert.equal(w.leader("a"), "b");
  assert.deepEqual(now.rules, before.rules);
  assert.deepEqual(now.members.map((m) => [m.playerId, m.joinedAt]), before.members.map((m) => [m.playerId, m.joinedAt]));
  assert.deepEqual(now.members.map((m) => m.online), [false, true, false], "not back yet = away at once");
  const c = now.members[2]!;
  assert.deepEqual([c.name, c.level, c.mapId, c.down, c.maxHp], ["Hero c", 1, "meadow-01", false, -1]);
  assert.ok(readAvatar(c.avatar), "the picture of a member who is not here");

  w.wait(30_000);
  w.join("b", "c");
  assert.deepEqual(w.sent("b")!.members.map((m) => m.online), [true, true, true]);
  assert.equal(w.sent("c")!.members[2]!.maxHp, 120, "real numbers again");
  w.wait(20 * MIN);
  assert.equal(w.leader("c"), "b");
  assert.equal(w.ask("b", "rules", { exp: "equal", loot: "first-come", rulesVersion: before.rules.version }).ok, true, "the same leader still rules");
});

test("คนที่เล่นอยู่ตอนปิดเริ่มนับเวลาหลุดจากตอนเปิด คนที่ออกก่อนนั้นนับต่อ · หัวหน้าไม่กลับ 3 นาที ย้าย · ครบ 24 ชั่วโมงถูกนำออก (G11.115)", async (t) => {
  const w = await world(t);
  w.join("a", "b", "c");
  w.party("a", "b", "c");
  w.leave("c"); // ออกไป 9 นาทีก่อนปิด
  w.wait(9 * MIN);
  await w.restart(60 * MIN);
  w.join("b");
  const long = () => w.sent("b")!.members.filter((m) => m.longOffline).map((m) => m.name);
  assert.deepEqual(long(), ["Hero c"], "a was playing when it closed, c had left before");
  w.wait(PARTY.leaderHandoffMs);
  assert.equal(w.leader("b"), "a");
  w.wait(250);
  assert.equal(w.leader("b"), "b");
  w.wait(PARTY.offlineKeepMs - 69 * MIN - PARTY.leaderHandoffMs - 250);
  assert.deepEqual(w.names("b"), ["a", "b", "c"]);
  w.wait(250);
  assert.deepEqual(w.names("b"), ["a", "b"]);
  w.wait(69 * MIN - 250);
  assert.deepEqual(w.names("b"), ["a", "b"]);
  w.wait(250);
  assert.deepEqual(w.names("b"), ["b"]);
  await w.restart();
  w.join("a", "b", "c");
  assert.deepEqual([w.names("a"), w.names("b"), w.names("c")], [undefined, ["b"], undefined]);
});

test("ไม่มีใครกลับมา = ยุบ แม้ไม่มีห้องเปิดอยู่เลย · ปิดก่อนครบเวลาแล้วเปิดใหม่ยังอยู่", async (t) => {
  const w = await world(t);
  w.join("a", "b");
  w.party("a", "b");
  await w.restart();
  await w.restart(); // เปิดแล้วปิดทันทีก่อนรอบแรก
  assert.equal(w.rows().length, 1);
  w.wait(PARTY.offlineKeepMs);
  assert.equal(w.rows().length, 1);
  w.wait(250);
  assert.equal(w.rows().length, 0);
  w.join("a");
  assert.equal(w.names("a"), undefined);
});

test("ไม่มีห้องเปิดอยู่: ตัวจับเวลายังเดินจนปาร์ตี้หมดเวลา แล้วหยุดเอง", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: 1_000_000 });
  const saved: number[] = [];
  const left = 20 * MIN;
  const member = (playerId: string) => ({ playerId, joinedAt: 1, awaySince: 1_000_000 + left - PARTY.offlineKeepMs, name: playerId, level: 1, jobLevel: 1, mapId: "" });
  const service = new PartyService();
  service.useStore({
    load: () => [{ id: "p", leaderId: "a", rules: { exp: "equal", loot: "personal", version: 1 }, listing: "closed", createdAt: 1, members: [member("a"), member("b")] }],
    save: (parties) => void saved.push(parties.length),
  });
  t.mock.timers.tick(left);
  assert.equal(service.partyIdOf("a"), "p");
  t.mock.timers.tick(PARTY.syncMs);
  assert.equal(service.partyIdOf("a"), undefined);
  assert.equal(saved.at(-1), 0);
  const rounds = saved.length;
  t.mock.timers.tick(MIN);
  assert.equal(saved.length, rounds, "nothing left to do");
});

test("ออกเอง ถูกเชิญออก และปาร์ตี้ที่ยุบ ไม่กลับมา แม้เซิร์ฟเวอร์ล้มทันทีหลังจากนั้น", async (t) => {
  const w = await world(t);
  w.join("a", "b", "c", "d");
  w.party("a", "b", "c", "d");
  assert.equal(w.ask("a", "kick", { targetId: w.id("b") }).ok, true);
  assert.equal(w.ask("c", "leave").ok, true);
  // ล้ม = เปิดไฟล์เดิมซ้ำโดยไม่ได้ปิดอย่างเรียบร้อย
  w.open();
  w.join("a", "b", "c", "d");
  assert.deepEqual([w.names("a"), w.names("b"), w.names("c")], [["a", "d"], undefined, undefined]);
  assert.equal(w.ask("d", "leave").ok, true);
  assert.equal(w.ask("a", "leave").ok, true);
  w.open();
  w.join("a", "d");
  assert.deepEqual([w.names("a"), w.names("d")], [undefined, undefined]);
});

test("สลับตัวละครหลังเปิดใหม่: เปิดสองหน้าต่างไม่แย่งที่กัน · ตัวเดิมกลับมาแล้วใช้กติกาเดิม · มีตัวเดียวในเกม รับที่ใน 10 วินาที (G11.115)", async (t) => {
  const w = await world(t);
  w.join("a", "b");
  const partyId = w.party("a", "b");
  await w.restart();
  // เปิดสองหน้าต่าง ตัวที่ไม่ได้อยู่ปาร์ตี้กลับมาก่อน: ไม่แย่งที่
  w.join("a2", "b");
  w.wait(5000);
  w.join("a");
  assert.deepEqual([w.names("a"), w.names("a2")], [["a", "b"], undefined]);
  // กลับมาแล้ว = กติกาเดิม: ออกแล้วเข้าด้วยอีกตัว รับที่ทันที
  w.leave("a", "a2");
  w.wait(PARTY.travelGraceMs + 250);
  w.join("a2");
  assert.deepEqual([w.names("a2"), w.leader("a2")], [["a2", "b"], "a2"]);

  await w.restart();
  w.join("a");
  w.wait(5_000);
  w.wait(PARTY.restoredSwitchMs - 5_250);
  assert.equal(w.names("a"), undefined);
  w.join("b");
  w.wait(250);
  assert.deepEqual([w.names("a"), w.leader("a"), w.service.partyIdOf(w.id("a"))], [["a", "b"], "a", partyId]);
  await w.restart();
  w.join("a", "a2", "b");
  assert.deepEqual([w.names("a"), w.names("a2")], [["a", "b"], undefined], "the change of character was saved");
});

test("G11.115 หลังเปิดใหม่ สองตัวของบัญชีเดียวกันอยู่ในเกม: รอ 60 วินาทีเหมือนเดิม", async (t) => {
  const w = await world(t);
  const late = (await w.save.loadOrCreatePlayer("key-a3", "Hero a3")).playerId;
  w.join("a", "b");
  w.party("a", "b");
  await w.restart();
  // a2 กับ a3 เปิดอยู่ทั้งคู่ ตัวที่มีที่นั่งอาจกำลังโหลดอยู่
  w.join("a2", "b");
  w.town.join(late, "Hero a2b");
  w.addId("a3", late);
  w.wait(PARTY.twinSeatMs);
  assert.deepEqual(w.names("b"), ["a", "b"]);
  w.wait(250);
  assert.equal(w.names("b")!.includes("a"), false);
});

test("G11.115 เล่นเย็น ปิดเปิดเซิร์ฟเวอร์กลางคืน เช้ามาเล่นอีกตัว: ยังอยู่ปาร์ตี้เดิมกับเพื่อน", async (t) => {
  const w = await world(t);
  w.join("a", "b");
  const partyId = w.party("a", "b");
  w.leave("a", "b");
  w.wait(60 * MIN);
  await w.restart(MIN);
  w.wait(5 * 60 * MIN);
  await w.restart(MIN);
  w.wait(6 * 60 * MIN);
  w.join("a2");
  assert.deepEqual([w.names("a2"), w.leader("a2"), w.service.partyIdOf(w.id("a2"))], [["a2", "b"], "a2", partyId]);
  assert.deepEqual(w.sent("a2")!.members.map((m) => [m.online, !!m.longOffline]), [[true, false], [false, true]]);
  w.join("b");
  assert.deepEqual(w.sent("b")!.members.map((m) => [m.online, !!m.longOffline]), [[true, false], [true, false]]);
  // เวลาที่ออกไปเก็บไว้: ปิดเปิดบ่อยแค่ไหนก็ครบ 24 ชั่วโมงจริง
  w.leave("b");
  for (let i = 0; i < 24; i++) {
    w.wait(59 * MIN);
    await w.restart(MIN);
    w.join("a2");
  }
  assert.deepEqual(w.names("a2"), ["a2", "b"]);
  w.wait(PARTY.offlineYieldMs + 250);
  assert.deepEqual(w.names("a2"), ["a2"]);
});

test("G11.116 ปาร์ตี้ที่เปิดรับยังเปิดรับหลังปิดเปิดเซิร์ฟเวอร์ · ยังไม่ขึ้นรายชื่อจนหัวหน้ากลับมา", async (t) => {
  const w = await world(t);
  w.join("a", "b");
  const partyId = w.party("a", "b");
  assert.equal(w.ask("a", "listing", { listing: "open" }).ok, true);
  await w.restart(MIN);
  w.join("c");
  assert.equal(w.ask("c", "ask", { partyId }).reason, "not-listed");
  w.join("a");
  assert.equal(w.ask("c", "ask", { partyId }).joined, true);
  assert.equal(w.ask("a", "listing", { listing: "closed" }).ok, true);
  assert.equal("listing" in JSON.parse(w.rows()[0]!.body), false);
});

test("G11.115 เซฟคง 14: แถวจากรุ่นก่อน (ไม่มีเวลาที่ออก) เปิดได้ · แถวใหม่ต่างจากรุ่นก่อนแค่ช่อง away", async (t) => {
  const w = await world(t);
  w.join("a", "b", "c");
  const partyId = w.party("a", "b", "c");
  const playing = w.rows()[0]!.body;
  assert.deepEqual(Object.keys(JSON.parse(playing)), ["leaderId", "exp", "loot", "version", "createdAt", "members"], "nobody away = the same row as before");
  w.leave("c");
  const left = w.clock.t;
  w.wait(PARTY.travelGraceMs + 250);
  const { away, ...rest } = JSON.parse(w.rows()[0]!.body);
  assert.deepEqual(away, { [w.id("c")]: left });
  assert.equal(JSON.stringify(rest), playing);
  await w.close();
  for (const odd of [undefined, null, [], "x", { [w.id("c")]: "soon" }, { nobody: 1 }]) {
    w.sql((db) => db.prepare("UPDATE party_groups SET body=? WHERE party_id=?").run(JSON.stringify({ ...rest, ...(odd !== undefined && { away: odd }) }), partyId));
    w.open();
    w.join("a");
    assert.deepEqual([w.names("a"), w.sent("a")!.members[2]!.longOffline], [["a", "b", "c"], undefined], JSON.stringify(odd));
    await w.close();
  }
});

test("คำเชิญและคำขอเข้าร่วมที่ค้างไม่เก็บ", async (t) => {
  const w = await world(t);
  w.join("a", "b", "c", "d");
  w.party("a", "b");
  assert.equal(w.ask("a", "invite", { targetId: w.id("c") }).ok, true);
  assert.equal(w.ask("d", "ask", { targetId: w.id("b") }).ok, true);
  assert.equal(w.service.invitesFor(w.id("a")).length, 1);
  await w.restart();
  w.join("a", "b", "c", "d");
  assert.deepEqual(["a", "c", "d"].flatMap((k) => w.service.invitesFor(w.id(k))), []);
  assert.deepEqual(w.sent("a")!.pending, []);
  assert.equal(w.ask("a", "invite", { targetId: w.id("c") }).ok, true, "and may be sent again at once");
});

test("เขียนไฟล์เฉพาะตอนปาร์ตี้เปลี่ยน: เดิน เสียเลือด ติดตาม ย้ายแมพ และหลุดต่อใหม่ ไม่เขียนเลย", async (t) => {
  const w = await world(t);
  w.join("a", "b", "c");
  w.party("a", "b");
  using db = new DatabaseSync(w.file, { readOnly: true });
  // data_version เปลี่ยนเมื่อการเชื่อมต่ออื่นเขียนไฟล์
  const version = () => db.prepare("PRAGMA data_version").get()!.data_version;
  let last = version();
  const wrote = () => {
    const now = version();
    const changed = now !== last;
    last = now;
    return changed;
  };
  const field = new FakeRoom("field-1", "meadow-01");
  w.service.addRoom(field);
  for (let i = 0; i < 200; i++) {
    if (i === 50) assert.equal(w.ask("b", "follow", { targetId: w.id("a") }).ok, true);
    if (i === 100) {
      w.leave("b");
      field.join(w.id("b"), "Hero b");
    }
    for (const room of [w.town, field]) {
      for (const s of room.seats()) Object.assign(s, { hp: 100 - (i % 50), x: i, level: 3 + i, disconnected: i > 150 && i < 170 });
    }
    w.wait(250);
  }
  assert.equal(wrote(), false);
  assert.equal(w.ask("a", "rules", { exp: "contribution", loot: "first-come", rulesVersion: 1 }).ok, true);
  assert.equal(wrote(), true);
  assert.equal(w.ask("c", "create").ok, true);
  assert.equal(wrote(), true);
  assert.equal(w.ask("a", "invite", { targetId: w.id("c") }).ok, false);
  w.wait(250);
  assert.equal(wrote(), false);
});

test("ข้อมูลเสีย: แถวที่อ่านไม่ได้หรือผิดกติกาหายไป แถวที่ดียังอยู่ · ตัวละครที่ลบแล้วไม่กลับมา", async (t) => {
  const w = await world(t);
  w.join("a", "b", "c", "d");
  const good = w.party("a", "b", "c");
  await w.save.deleteCharacter!({ playerId: w.id("a"), playerKey: "key-a", now: Date.now() });
  await w.close();
  const body = (over: object) => JSON.stringify({ leaderId: w.id("d"), exp: "equal", loot: "first-come", version: 1, createdAt: 1, members: [[w.id("d"), 1]], ...over });
  const bad = [
    "",
    "{",
    "null",
    "[]",
    body({ exp: "all" }),
    body({ loot: 7 }),
    body({ version: "1" }),
    body({ createdAt: null }),
    body({ leaderId: "" }),
    body({ members: {} }),
    body({ members: [] }),
    body({ members: [[w.id("d")]] }),
    body({ members: [["nobody", 1]] }),
    body({ members: [[w.id("d"), "1"]] }),
    body({ members: Array.from({ length: PARTY.maxMembers + 1 }, (_, i) => [`x${i}`, i]) }),
    // คนที่อยู่ปาร์ตี้อื่นที่ใหม่กว่าแล้ว
    body({ leaderId: w.id("b"), members: [[w.id("b"), 1]] }),
  ];
  const fine = body({ leaderId: w.id("a2"), members: [[w.id("a2"), 1]] });
  w.sql((db) => {
    const put = db.prepare("INSERT INTO party_groups VALUES(?,?,0)");
    bad.forEach((b, i) => put.run(`bad-${i}`, b));
    put.run("fine", fine);
  });
  w.open();
  assert.deepEqual(w.rows().map((r) => r.party_id).sort(), ["fine", good].sort());
  w.join("b", "c", "d", "a2");
  assert.deepEqual(w.names("a2"), ["a2"]);
  assert.deepEqual([w.names("b"), w.leader("b"), w.names("d")], [["b", "c"], "b", undefined]);
  assert.equal(w.ask("d", "create").ok, true);
});

test("ตารางพังทั้งตาราง: เปิดได้โดยไม่มีปาร์ตี้ และเก็บปาร์ตี้ใหม่ได้ · เขียนไม่ได้ระหว่างเล่น: เล่นต่อ แล้วลองใหม่", async (t) => {
  t.mock.method(console, "error", () => {});
  const w = await world(t);
  w.join("a", "b");
  w.party("a", "b");
  await w.close();
  w.sql((db) => db.exec("DROP TABLE party_groups; CREATE TABLE party_groups(x); INSERT INTO party_groups VALUES('?')"));
  w.open();
  w.join("a", "b");
  assert.equal(w.names("a"), undefined);
  w.party("a", "b");
  await w.restart();
  w.join("a", "b");
  assert.deepEqual(w.names("a"), ["a", "b"]);

  w.sql((db) => db.exec("ALTER TABLE party_groups RENAME TO hidden"));
  assert.equal(w.ask("b", "leave").ok, true);
  assert.deepEqual([w.names("a"), w.names("b")], [["a"], undefined]);
  w.sql((db) => db.exec("ALTER TABLE hidden RENAME TO party_groups"));
  await w.restart(); // ปิด = ลองเขียนอีกครั้ง
  w.join("a", "b");
  assert.deepEqual([w.names("a"), w.names("b")], [["a"], undefined]);
});

test("ถอยรุ่น: รุ่นเซฟคง 14 · รุ่นเก่าเปิดแล้วไม่มีใครเล่น = ปาร์ตี้ยังอยู่ · มีคนเล่น = ปาร์ตี้เก่าไม่กลับมา", async (t) => {
  const w = await world(t);
  assert.equal(w.sql((db) => db.prepare("PRAGMA user_version").get()!.user_version), 14);
  w.join("a", "b");
  w.party("a", "b");
  await w.restart();
  w.join("a", "b");
  assert.deepEqual(w.names("a"), ["a", "b"]);
  await w.close();
  w.sql((db) => db.prepare("UPDATE players SET updated_at=updated_at+?").run(60 * MIN)); // รุ่นเก่าบันทึกตัวละครหลังเราปิด
  w.open();
  w.join("a", "b");
  assert.deepEqual([w.names("a"), w.names("b"), w.rows()], [undefined, undefined, []]);
  w.party("b", "a");
  await w.restart();
  w.join("a", "b");
  assert.deepEqual(w.names("a"), ["b", "a"], "works again from then on");
});

test("เครื่องมือที่เปิดเซฟเฉย ๆ ไม่สร้างตารางและไม่เขียนอะไร", async (t) => {
  const saves = tempSaves(t);
  const services = saves.open();
  services.parties!.save([]);
  await services.save.close();
  using db = new DatabaseSync(saves.file, { readOnly: true });
  assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'party%'").get()!.n, 0);
});
