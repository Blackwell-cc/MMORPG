// G1.2 ตั้งชื่อตอนเข้าเกมครั้งแรก ฝั่งบันทึก (แชมป์ 16 ธันวาคม 2026)
// ตัว SQLite กับตัวในหน่วยความจำต้องตอบเหมือนกันทุกกรณี · SQLite: ปิดเปิดใหม่แล้วชื่ออยู่ · อัปเดตไฟล์รุ่น 9 → 10 ชื่อเดิมอยู่ครบ
// ใช้ไฟล์ชั่วคราวเท่านั้น ไม่แตะเซฟจริงของเจ้าของ
import { test, after, describe } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { SaveStore } from "@upclass/shared";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { withPlaytestStart } from "../../src/playtest.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-name-save-"));
const opened: DurableServices[] = [];
after(async () => {
  for (const s of opened) await s.save.close().catch(() => {});
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

let fileSeq = 0;
function sqlite(file = joinPath(dir, `save-${++fileSeq}.sqlite`)): DurableServices {
  const s = createDurableServices(file);
  opened.push(s);
  return s;
}

type Save = Required<Pick<SaveStore, "loadOrCreatePlayer" | "nameChoice" | "chooseName">>;
const kinds: [string, () => Save][] = [
  ["SQLite", () => sqlite().save as Save],
  ["หน่วยความจำ", () => createMemoryServices().save as Save],
];

for (const [kind, make] of kinds) {
  describe(`ตั้งชื่อ (${kind})`, () => {
    test("ตัวละครใหม่ยังไม่ตั้งชื่อ · ตั้งสำเร็จได้ชื่อที่จัดรูปแล้ว · สถานะเปลี่ยนเป็นตั้งแล้ว · เข้าใหม่ได้ชื่อนี้", async () => {
      const save = make();
      const { playerId } = await save.loadOrCreatePlayer("k-a", "นักล่า-ab12");
      assert.deepEqual(await save.nameChoice(playerId), { name: "นักล่า-ab12", chosen: false });
      assert.deepEqual(await save.chooseName({ requestId: "r1", playerId, name: "  ผู้กล้า   ใบไม้ " }), { ok: true, name: "ผู้กล้า ใบไม้" });
      assert.deepEqual(await save.nameChoice(playerId), { name: "ผู้กล้า ใบไม้", chosen: true });
      assert.equal((await save.loadOrCreatePlayer("k-a", "ชื่อจากเครื่องไม่ใช้แล้ว")).name, "ผู้กล้า ใบไม้");
    });

    test("ไม่ผ่านกติกา: empty / too-long / bad-chars ไม่บันทึกอะไร ยังตั้งได้ภายหลัง", async () => {
      const save = make();
      const { playerId } = await save.loadOrCreatePlayer("k-b", "Hunter");
      assert.deepEqual(await save.chooseName({ requestId: "e", playerId, name: "   " }), { ok: false, reason: "empty", name: "Hunter" });
      assert.deepEqual(await save.chooseName({ requestId: "l", playerId, name: "a".repeat(17) }), { ok: false, reason: "too-long", name: "Hunter" });
      assert.deepEqual(await save.chooseName({ requestId: "c", playerId, name: "<script>" }), { ok: false, reason: "bad-chars", name: "Hunter" });
      assert.deepEqual(await save.chooseName({ requestId: "n", playerId, name: 42 as unknown as string }), { ok: false, reason: "empty", name: "Hunter" });
      assert.deepEqual(await save.nameChoice(playerId), { name: "Hunter", chosen: false });
      assert.deepEqual(await save.chooseName({ requestId: "ok", playerId, name: "a".repeat(16) }), { ok: true, name: "a".repeat(16) });
    });

    test("ความยาวนับตัวที่เห็น: ชื่อไทยเครื่องหมายเยอะผ่าน · เกิน 32 จุดรหัส too-long", async () => {
      const save = make();
      const { playerId } = await save.loadOrCreatePlayer("k-len", "Hunter");
      assert.deepEqual(await save.chooseName({ requestId: "over", playerId, name: "กี่".repeat(11) }), { ok: false, reason: "too-long", name: "Hunter" });
      assert.deepEqual(await save.chooseName({ requestId: "ok", playerId, name: "ผู้ยิ่งใหญ่แห่งทุ่งหญ้า" }), { ok: true, name: "ผู้ยิ่งใหญ่แห่งทุ่งหญ้า" });
    });

    test("ชื่อซ้ำ: ไม่สนตัวพิมพ์และช่องว่าง · ชื่ออัตโนมัติที่ยังไม่ตั้งไม่กันคนอื่น และซ้ำกันเองได้", async () => {
      const save = make();
      const a = (await save.loadOrCreatePlayer("k-c1", "Hunter")).playerId;
      const b = (await save.loadOrCreatePlayer("k-c2", "Hunter")).playerId;
      const c = (await save.loadOrCreatePlayer("k-c3", "Aster")).playerId;
      assert.deepEqual(await save.chooseName({ requestId: "r", playerId: a, name: "Aster" }), { ok: true, name: "Aster" }, "c ชื่อ Aster อัตโนมัติ ไม่กัน");
      assert.deepEqual(await save.chooseName({ requestId: "r", playerId: b, name: "  aSTER " }), { ok: false, reason: "taken", name: "Hunter" });
      assert.deepEqual(await save.chooseName({ requestId: "r2", playerId: c, name: "aster" }), { ok: false, reason: "taken", name: "Aster" });
      assert.deepEqual(await save.chooseName({ requestId: "r3", playerId: b, name: "Hunter" }), { ok: true, name: "Hunter" });
    });

    test("ตั้งแล้ว: ชื่อเดิมซ้ำ (รหัสใหม่) = สำเร็จ · ชื่ออื่น = already-named ชื่อไม่เปลี่ยน", async () => {
      const save = make();
      const { playerId } = await save.loadOrCreatePlayer("k-d", "Hunter");
      await save.chooseName({ requestId: "r1", playerId, name: "Mossy" });
      assert.deepEqual(await save.chooseName({ requestId: "r2", playerId, name: " mossy " }), { ok: true, name: "Mossy" });
      assert.deepEqual(await save.chooseName({ requestId: "r3", playerId, name: "Other" }), { ok: false, reason: "already-named", name: "Mossy" });
      assert.deepEqual(await save.nameChoice(playerId), { name: "Mossy", chosen: true });
    });

    test("ส่งรหัสเดิมซ้ำ (ต่อใหม่แล้วส่งอีก) = ผลเดิม แม้ข้อความต่างไป · รหัสเดียวกันของคนละคนไม่ปนกัน", async () => {
      const save = make();
      const a = (await save.loadOrCreatePlayer("k-e1", "Hunter")).playerId;
      const b = (await save.loadOrCreatePlayer("k-e2", "Hunter")).playerId;
      assert.deepEqual(await save.chooseName({ requestId: "same", playerId: a, name: "Fern" }), { ok: true, name: "Fern" });
      assert.deepEqual(await save.chooseName({ requestId: "same", playerId: a, name: "Fern" }), { ok: true, name: "Fern" });
      assert.deepEqual(await save.chooseName({ requestId: "same", playerId: a, name: "Changed" }), { ok: true, name: "Fern" });
      assert.deepEqual(await save.chooseName({ requestId: "same", playerId: b, name: "Fern" }), { ok: false, reason: "taken", name: "Hunter" });
    });

    test("แข่งกันตั้งชื่อเดียวกันพร้อมกัน: ได้คนเดียว", async () => {
      const save = make();
      const ids = await Promise.all(["k-f1", "k-f2", "k-f3"].map(async (k) => (await save.loadOrCreatePlayer(k, "Hunter")).playerId));
      const results = await Promise.all(ids.map((playerId, i) => save.chooseName({ requestId: `r${i}`, playerId, name: "Solo" })));
      assert.equal(results.filter((r) => r.ok).length, 1);
      assert.deepEqual(results.filter((r) => !r.ok).map((r) => r.reason), ["taken", "taken"]);
    });

    test("ไม่พบผู้เล่น = โยน (ห้องตอบ save-error)", async () => {
      const save = make();
      await assert.rejects(save.nameChoice("nobody"));
      await assert.rejects(save.chooseName({ requestId: "r", playerId: "nobody", name: "Ghost" }));
    });
  });
}

test("SQLite: ปิดเปิดเซิร์ฟเวอร์ใหม่แล้วชื่อที่ตั้ง สถานะตั้งแล้ว ชื่อห้ามซ้ำ และคำขอเดิมยังอยู่", async () => {
  const file = joinPath(dir, "restart.sqlite");
  const first = sqlite(file);
  const a = (await first.save.loadOrCreatePlayer("k-r1", "Hunter")).playerId;
  const b = (await first.save.loadOrCreatePlayer("k-r2", "Hunter")).playerId;
  assert.deepEqual(await first.save.chooseName({ requestId: "r1", playerId: a, name: "Keeper" }), { ok: true, name: "Keeper" });
  await first.save.close();

  const second = sqlite(file);
  assert.deepEqual(await second.save.nameChoice(a), { name: "Keeper", chosen: true });
  assert.equal((await second.save.loadOrCreatePlayer("k-r1", "x")).name, "Keeper");
  assert.deepEqual(await second.save.chooseName({ requestId: "r1", playerId: a, name: "Different" }), { ok: true, name: "Keeper" }, "คำขอเดิมหลังเปิดใหม่ = ผลเดิม");
  assert.deepEqual(await second.save.chooseName({ requestId: "r1", playerId: b, name: "KEEPER" }), { ok: false, reason: "taken", name: "Hunter" });
});

test("SQLite: อัปเดตไฟล์รุ่น 9 → 10 · ชื่อเดิมอยู่ครบ (ซ้ำกันอยู่ก็ได้) ทุกตัวยังไม่ตั้งชื่อ · ตั้งชื่อเดิมของตัวเองได้", async () => {
  // (แชมป์ ทีม E 16 ธ.ค.) รุ่น 11 เพื่อนต่อท้ายแล้ว: ทดสอบขั้น 9 → 10 ตรง ๆ แล้วเปิดด้วยตัวบันทึก (อัปเดตต่อถึงรุ่นล่าสุด)
  assert.ok(SCHEMA_VERSION >= 10);
  const file = joinPath(dir, "v9.sqlite");
  const db = new DatabaseSync(file);
  migrate(db, 9);
  db.exec(`
    INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES ('p1', 'k1', 'นักล่า-aaaa', 5, 3, 0, 0);
    INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES ('p2', 'k2', 'Hunter', 2, 0, 0, 0);
    INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES ('p3', 'k3', 'Hunter', 1, 0, 0, 0);
  `);
  migrate(db, 10);
  assert.equal((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 10);
  db.close();

  const s = sqlite(file);
  assert.deepEqual(await s.save.loadOrCreatePlayer("k1", "x"), { playerId: "p1", name: "นักล่า-aaaa", level: 5, exp: 3 });
  for (const id of ["p1", "p2", "p3"]) assert.equal((await s.save.nameChoice(id)).chosen, false, id);
  assert.deepEqual(await s.save.chooseName({ requestId: "r", playerId: "p2", name: "Hunter" }), { ok: true, name: "Hunter" }, "เก็บชื่อเดิมไว้ได้");
  assert.deepEqual(await s.save.chooseName({ requestId: "r", playerId: "p3", name: "Hunter" }), { ok: false, reason: "taken", name: "Hunter" }, "คนที่ตั้งก่อนได้ชื่อ");
});

test("โหมดทดลองเล่น: ตัวละครใหม่ได้ของตั้งต้นครั้งเดียว ยังได้หน้าตั้งชื่อ ตั้งชื่อแล้วเข้าใหม่ไม่ได้ของซ้ำ", async () => {
  const s = withPlaytestStart(sqlite());
  const first = await s.save.loadOrCreatePlayer("k-play", "นักล่า-play");
  const bagAfterGrant = await s.save.getInventory(first.playerId);
  assert.ok(bagAfterGrant.length > 0, "ได้ของตั้งต้น");
  assert.deepEqual(await s.save.nameChoice(first.playerId), { name: "นักล่า-play", chosen: false });
  assert.deepEqual(await s.save.chooseName({ requestId: "r", playerId: first.playerId, name: "ทดลอง" }), { ok: true, name: "ทดลอง" });
  const again = await s.save.loadOrCreatePlayer("k-play", "นักล่า-play");
  assert.equal(again.name, "ทดลอง");
  assert.deepEqual(await s.save.getInventory(first.playerId), bagAfterGrant, "เข้าใหม่ไม่ได้ของซ้ำ");
});

for (const [kind, make] of kinds) {
  test(kind + " G1.12 only commit appearance on first successful name", async () => {
    const save = make();
    const { playerId } = await save.loadOrCreatePlayer("first", "One");
    const choice = { playerId, requestId: "create", name: "Ember", appearance: "F05:6:2" };
    await assert.rejects(save.chooseName({ ...choice, appearance: "F05:6:7" }), RangeError);
    assert.equal((await save.nameChoice(playerId)).chosen, false);
    const expected = { ok: true, name: choice.name, appearance: choice.appearance };
    assert.deepEqual(await save.chooseName(choice), expected);
    assert.deepEqual(await save.chooseName({ ...choice, requestId: "retry", appearance: "M01:0:0" }), expected);
    assert.equal((await save.loadOrCreatePlayer("first", "ignored")).appearance, choice.appearance);
  });
}
test("G1.12 SQLite reopen preserves customization and legacy characters", async () => {
  const file = joinPath(dir, "looks.sqlite");
  const one = sqlite(file).save as SaveStore & Save;
  const a = await one.loadOrCreatePlayer("old", "Old");
  await one.chooseName({ playerId: a.playerId, requestId: "original", name: "Elder" });
  const b = await one.loadOrCreatePlayer("new", "New");
  const request = { playerId: b.playerId, requestId: "new", name: "Jade", appearance: "F09:9:4" };
  await one.chooseName(request);
  await one.close();
  const two = sqlite(file).save as Save;
  assert.deepEqual(await two.loadOrCreatePlayer("old", "ignored"), { ...a, name: "Elder" });
  assert.deepEqual(await two.loadOrCreatePlayer("new", "ignored"), { ...b, name: "Jade", appearance: request.appearance });
  assert.equal((await two.chooseName({ ...request, appearance: "M01:0:0" })).appearance, request.appearance);
});
