// ที่บันทึกเพื่อนและคำขอ (G11.17 G11.19 G11.21 · แชมป์ ทีม E 16 ธ.ค. 2026 · ฐานข้อมูลรุ่น 11)
// ชุดเดียวกันรันกับ SQLite และตัวในหน่วยความจำ ผลต้องตรงกัน · SQLite: ปิดเปิดแล้วอยู่ครบ และไฟล์รุ่น 10 อัปเดตได้
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { test, type TestContext } from "node:test";
import type { SaveStore } from "@upclass/shared";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import type { FriendLedger } from "../../src/social/friend-ledger.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

interface Kit {
  save: SaveStore;
  friends: FriendLedger;
}

const kinds: Array<[string, (t: TestContext) => Kit]> = [
  ["SQLite", (t) => memorySaves(t)],
  [
    "หน่วยความจำ",
    () => {
      const s = createMemoryServices();
      return { save: s.save, friends: s.friends! };
    },
  ],
];

async function people(kit: Kit, ...names: string[]): Promise<string[]> {
  const ids: string[] = [];
  for (const name of names) ids.push((await kit.save.loadOrCreatePlayer(`key-${name}`, name)).playerId);
  return ids;
}

for (const [kind, make] of kinds) {
  test(`${kind}: ขอ → ซ้ำไม่สร้างใหม่ → อีกฝ่ายเห็นคำขอเข้า → ตอบรับ → เพื่อนสองฝั่ง คำขอหาย`, async (t) => {
    const kit = make(t);
    const [a, b] = await people(kit, "Aster", "Rin");
    const go = (playerId: string, targetId: string, action: Parameters<FriendLedger["commitFriend"]>[0]["action"], now = 100, on?: boolean) =>
      kit.friends.commitFriend({ playerId, targetId, action, blocked: false, now, on });

    assert.deepEqual(await go(a!, b!, "request"), { ok: true, outcome: "sent", ops: [{ op: "send" }] });
    assert.deepEqual(await go(a!, b!, "request", 200), { ok: true, outcome: "already-sent", ops: [] }, "กดซ้ำไม่สร้างคำขอเพิ่ม");
    assert.deepEqual(await kit.friends.friendGraph(a!), { friends: [], incoming: [], outgoing: [{ playerId: b!, at: 100 }] });
    assert.deepEqual(await kit.friends.friendGraph(b!), { friends: [], incoming: [{ playerId: a!, at: 100 }], outgoing: [] });

    assert.equal((await go(b!, a!, "accept", 300)).ok, true);
    assert.deepEqual(await kit.friends.friendGraph(a!), { friends: [{ friendId: b!, favorite: false, since: 300 }], incoming: [], outgoing: [] });
    assert.deepEqual(await kit.friends.friendGraph(b!), { friends: [{ friendId: a!, favorite: false, since: 300 }], incoming: [], outgoing: [] });
    assert.deepEqual(await go(b!, a!, "accept", 301), { ok: false, reason: "already-friends" }, "ตอบรับซ้ำไม่ทำซ้ำ");
    assert.deepEqual(await go(a!, b!, "request", 302), { ok: false, reason: "already-friends" });
  });

  test(`${kind}: ต่างคนต่างขอ = เป็นเพื่อนทันที · ปฏิเสธ · ยกเลิก · ตอบพร้อมยกเลิกได้ผลเดียว`, async (t) => {
    const kit = make(t);
    const [a, b, c, d] = await people(kit, "A1", "B1", "C1", "D1");
    const go = (p: string, q: string, action: Parameters<FriendLedger["commitFriend"]>[0]["action"]) =>
      kit.friends.commitFriend({ playerId: p, targetId: q, action, blocked: false, now: 50 });

    await go(a!, b!, "request");
    assert.deepEqual(await go(b!, a!, "request"), { ok: true, outcome: "friends", ops: [{ op: "drop", from: "b" }, { op: "link" }] });
    assert.equal((await kit.friends.friendGraph(a!)).friends.length, 1);
    assert.deepEqual((await kit.friends.friendGraph(a!)).outgoing, []);

    await go(c!, a!, "request");
    assert.deepEqual(await go(a!, c!, "decline"), { ok: true, outcome: "declined", ops: [{ op: "drop", from: "b" }] });
    assert.deepEqual(await go(a!, c!, "decline"), { ok: false, reason: "no-request" }, "ปฏิเสธซ้ำ");
    assert.deepEqual((await kit.friends.friendGraph(c!)).outgoing, [], "คนขอเห็นว่าคำขอหายไป");

    await go(d!, a!, "request");
    const [cancel, accept] = await Promise.all([go(d!, a!, "cancel"), go(a!, d!, "accept")]);
    assert.equal(cancel.ok !== accept.ok, true, "ยกเลิกกับตอบรับพร้อมกัน สำเร็จได้อย่างเดียว");
    const graph = await kit.friends.friendGraph(a!);
    assert.equal(graph.incoming.length, 0);
    assert.equal(graph.friends.some((f) => f.friendId === d), accept.ok);
  });

  test(`${kind}: ดาวแยกรายผู้ใช้ · ลบเพื่อนลบทั้งสองฝั่งพร้อมดาว · บล็อกขอไม่ได้แต่ลบได้ · ตัวเองและคนที่ไม่มีจริง`, async (t) => {
    const kit = make(t);
    const [a, b] = await people(kit, "Star", "Luna");
    const go = (p: string, q: string, action: Parameters<FriendLedger["commitFriend"]>[0]["action"], extra: { on?: boolean; blocked?: boolean } = {}) =>
      kit.friends.commitFriend({ playerId: p, targetId: q, action, blocked: extra.blocked ?? false, now: 10, on: extra.on });

    assert.deepEqual(await go(a!, b!, "favorite"), { ok: false, reason: "not-friends" });
    assert.deepEqual(await go(a!, b!, "request", { blocked: true }), { ok: false, reason: "unavailable" });
    assert.deepEqual((await kit.friends.friendGraph(b!)).incoming, [], "บล็อกแล้วไม่มีคำขอค้าง");
    await go(a!, b!, "request");
    await go(b!, a!, "accept");
    assert.deepEqual(await go(a!, b!, "favorite", { on: true }), { ok: true, outcome: "starred", ops: [{ op: "star", on: true }] });
    assert.equal((await kit.friends.friendGraph(a!)).friends[0]!.favorite, true);
    assert.equal((await kit.friends.friendGraph(b!)).friends[0]!.favorite, false, "ดาวของ a ไม่ขึ้นที่ b");
    assert.deepEqual(await go(b!, a!, "remove", { blocked: true }), { ok: true, outcome: "removed", ops: [{ op: "unlink" }] });
    assert.deepEqual((await kit.friends.friendGraph(a!)).friends, []);
    assert.deepEqual((await kit.friends.friendGraph(b!)).friends, []);
    await go(a!, b!, "request");
    await go(b!, a!, "accept");
    assert.equal((await kit.friends.friendGraph(a!)).friends[0]!.favorite, false, "เป็นเพื่อนใหม่ ดาวเก่าไม่กลับมา");

    assert.deepEqual(await go(a!, a!, "request"), { ok: false, reason: "self" });
    assert.deepEqual(await go(a!, "nobody", "request"), { ok: false, reason: "not-found" });
  });

  test(`${kind}: ชื่อและการ์ดผู้เล่น · ชื่อที่ตั้งเองหาได้ไม่สนตัวพิมพ์ · ชื่ออัตโนมัติซ้ำ = ambiguous`, async (t) => {
    const kit = make(t);
    const [a, , c] = await people(kit, "นักล่า-x", "Hunter", "Hunter2");
    await kit.save.loadOrCreatePlayer("key-dup", "Hunter");
    assert.ok(kit.save.chooseName);
    assert.equal((await kit.save.chooseName!({ requestId: "n", playerId: c!, name: "Mira" })).ok, true);
    assert.deepEqual(await kit.friends.findPlayerByName("  mira "), { playerId: c! });
    assert.deepEqual(await kit.friends.findPlayerByName("นักล่า-x"), { playerId: a! });
    assert.equal(await kit.friends.findPlayerByName("Hunter"), "ambiguous");
    assert.equal(await kit.friends.findPlayerByName("ไม่มีคนนี้"), undefined);
    assert.equal(await kit.friends.findPlayerByName("   "), undefined);
    const cards = await kit.friends.playerCards([c!, "nobody", c!]);
    assert.equal(cards.length, 1);
    assert.equal(cards[0]!.name, "Mira");
    assert.equal(cards[0]!.level, 1);
  });

  test(`${kind}: เพดานคำขอและเพื่อนตาม FRIENDS`, async (t) => {
    const kit = make(t);
    const { FRIENDS } = await import("@upclass/shared/data/friends.ts");
    const [a] = await people(kit, "Busy");
    const others = await people(kit, ...Array.from({ length: FRIENDS.maxOutgoing + 1 }, (_, i) => `o${i}`));
    for (let i = 0; i < FRIENDS.maxOutgoing; i++) {
      assert.equal((await kit.friends.commitFriend({ playerId: a!, targetId: others[i]!, action: "request", blocked: false, now: i })).ok, true, `คำขอที่ ${i + 1}`);
    }
    assert.deepEqual(await kit.friends.commitFriend({ playerId: a!, targetId: others.at(-1)!, action: "request", blocked: false, now: 99 }), {
      ok: false,
      reason: "too-many-requests",
    });
  });

  test(`${kind}: บล็อกแชต (G11.37) · ทิศเดียว ซ้ำคงเวลาเดิม ปลดได้ · ชื่อปัจจุบัน · บล็อกในที่บันทึกกันขอเป็นเพื่อนทั้งสองทิศ`, async (t) => {
    const kit = make(t);
    const [a, b, c] = await people(kit, "Mia", "Spam", "Calm");
    assert.equal(await kit.friends.setBlock(a!, b!, true, 10), true);
    assert.equal(await kit.friends.setBlock(a!, b!, true, 20), true, "บล็อกซ้ำ = สำเร็จ ไม่เปลี่ยนเวลา");
    assert.equal(await kit.friends.setBlock(a!, c!, true, 15), true);
    assert.deepEqual(await kit.friends.blockList(a!), [
      { playerId: b!, name: "Spam", at: 10 },
      { playerId: c!, name: "Calm", at: 15 },
    ]);
    assert.deepEqual(await kit.friends.blockList(b!), [], "ทิศเดียว");
    assert.equal(await kit.friends.setBlock(a!, a!, true, 1), false, "บล็อกตัวเองไม่ได้");
    assert.equal(await kit.friends.setBlock(a!, "nobody", true, 1), false, "คนที่ไม่มีจริง");
    // บริการไม่รู้ว่าบล็อก (blocked: false) ที่บันทึกก็ยังกัน ทั้งคนบล็อกและคนถูกบล็อก
    assert.deepEqual(await kit.friends.commitFriend({ playerId: b!, targetId: a!, action: "request", blocked: false, now: 30 }), { ok: false, reason: "unavailable" });
    assert.deepEqual(await kit.friends.commitFriend({ playerId: a!, targetId: b!, action: "request", blocked: false, now: 30 }), { ok: false, reason: "unavailable" });
    assert.equal(await kit.friends.setBlock(a!, b!, false, 40), true);
    assert.equal(await kit.friends.setBlock(a!, b!, false, 41), true, "ปลดซ้ำ = สำเร็จ");
    assert.deepEqual(await kit.friends.blockList(a!), [{ playerId: c!, name: "Calm", at: 15 }]);
    assert.equal((await kit.friends.commitFriend({ playerId: b!, targetId: a!, action: "request", blocked: false, now: 50 })).ok, true, "ปลดแล้วขอได้");
  });
}

test("SQLite: ปิดเปิดเซิร์ฟเวอร์แล้วเพื่อน ดาว และคำขอค้างอยู่ครบ", async (t) => {
  const saves = tempSaves(t);
  const first = saves.open();
  const [a, b, c] = await people(first, "Keep", "Pal", "Wait");
  await first.friends.commitFriend({ playerId: a!, targetId: b!, action: "request", blocked: false, now: 1 });
  await first.friends.commitFriend({ playerId: b!, targetId: a!, action: "accept", blocked: false, now: 2 });
  await first.friends.commitFriend({ playerId: a!, targetId: b!, action: "favorite", on: true, blocked: false, now: 3 });
  await first.friends.commitFriend({ playerId: c!, targetId: a!, action: "request", blocked: false, now: 4 });
  await first.friends.setBlock(b!, c!, true, 5);
  await first.save.close();

  const second = saves.open();
  assert.deepEqual(await second.friends.friendGraph(a!), { friends: [{ friendId: b!, favorite: true, since: 2 }], incoming: [{ playerId: c!, at: 4 }], outgoing: [] });
  assert.deepEqual(await second.friends.commitFriend({ playerId: c!, targetId: a!, action: "request", blocked: false, now: 5 }), { ok: true, outcome: "already-sent", ops: [] });
  assert.deepEqual(await second.friends.blockList(b!), [{ playerId: c!, name: "Wait", at: 5 }], "บล็อกอยู่ครบหลังเปิดใหม่");
});

test("SQLite: ไฟล์รุ่น 10 อัปเดตถึงรุ่นล่าสุด · ตัวละครเดิมครบ ไม่มีเพื่อน ใช้เพื่อนได้ทันที", async (t) => {
  assert.ok(SCHEMA_VERSION >= 11);
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  const v10 = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(v10, 10);
  v10.exec(`
    INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES ('old1', 'k1', 'Old One', 7, 5, 1, 1);
    INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, name_chosen, name_key) VALUES ('old2', 'k2', 'Chosen', 3, 0, 1, 1, 1, 'chosen');
  `);
  v10.close();

  const s = saves.open();
  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.equal((raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
    assert.equal((raw.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
    assert.deepEqual(raw.prepare("PRAGMA foreign_key_check").all(), []);
  } finally {
    raw.close();
  }
  assert.deepEqual(await s.save.loadOrCreatePlayer("k1", "x"), { playerId: "old1", name: "Old One", level: 7, exp: 5 });
  assert.deepEqual(await s.friends.friendGraph("old1"), { friends: [], incoming: [], outgoing: [] });
  assert.deepEqual(await s.friends.findPlayerByName("CHOSEN"), { playerId: "old2" });
  assert.equal((await s.friends.commitFriend({ playerId: "old1", targetId: "old2", action: "request", blocked: false, now: 9 })).ok, true);
  assert.equal((await s.friends.commitFriend({ playerId: "old2", targetId: "old1", action: "accept", blocked: false, now: 10 })).ok, true);
  assert.deepEqual((await s.friends.friendGraph("old2")).friends, [{ friendId: "old1", favorite: false, since: 10 }]);
  assert.deepEqual(await s.friends.blockList("old1"), [], "ไฟล์เดิมไม่มีใครบล็อกใคร");
  assert.equal(await s.friends.setBlock("old2", "old1", true, 11), true);
});
