// คลัง N10: ฝากและถอนที่ชั้นบริการ + ฐานข้อมูล · เพิ่มโดย will 14 ธันวาคม 2026
// เทสต์ชุดเดียวกันรันทั้งตัว SQLite จริงและตัวในหน่วยความจำ (createMemoryStorageLedger) ต้องได้ผลเหมือนกัน
// ฝาก/ถอน · ของซ้อนได้รวมช่อง · ซ้อนไม่ได้ช่องละชิ้น · คลังเต็ม · กระเป๋าเต็ม · ไม่มีของ · ล็อก · จำนวนผิด
// requestId ซ้ำ (ทีละครั้ง พร้อมกัน ข้ามชนิด) · พังกลางทาง · ลำดับสุ่มแล้วของไม่หายไม่ซ้ำ
// เฉพาะ SQLite: ปิดเปิดไฟล์ · พังกลางรายการจริง (ทริกเกอร์) · ของที่สวม/กระเป๋าเงินฝากไม่ได้ · อัปเดตไฟล์รุ่น 8 → 9
// จำนวนช่องในเทสต์ (4) ไม่ใช่ค่าจริง · STORAGE_SLOTS เป็นค่าทดลอง รอเจ้าของ
import { test, after, describe } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ItemStack, StoredStack } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { STORAGE_SLOTS } from "@upclass/shared/data/storage.ts";
import { planDeposit } from "@upclass/shared/rules/storage.ts";
import { createStorageService, type StorageDecision, type StorageRequest, type StorageService } from "../../src/items/storage-service.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import type { StorageLedger } from "../../src/persistence/types.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { createMemoryStorageLedger } from "../../src/testing/memory-storage.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-storage-"));
const opened: DurableServices[] = [];
after(async () => {
  for (const s of opened) await s.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const JELLY = ITEM.slimeJelly; // กองละ 99
const POTION = ITEM.hpPotionS; // กองละ 9999
const SWORD = ITEM.travelerSword; // ซ้อนไม่ได้ (maxStack 1)
const SHIELD = ITEM.travelerShield;
const SLOTS = 4;
const BAG = 5;
const OPTIONS = { maxSlots: SLOTS, bag: { maxBagStacks: BAG } };

/** ตัวทดสอบ 1 ชุด: บริการคลังบนฐานข้อมูลตัวหนึ่ง + วิธีให้ของ/อ่านกระเป๋าของตัวนั้น */
interface Rig {
  storage: StorageService;
  ledger: StorageLedger;
  player(key: string): Promise<string>;
  /** ใส่กองใหม่ qty ชิ้นเข้ากระเป๋า (ไม่รวมกองเดิม) คืนรหัสกอง */
  give(playerId: string, itemTypeId: string, qty: number, locked?: boolean): Promise<string>;
  /** กระเป๋าไม่รวมเงิน */
  bag(playerId: string): Promise<ItemStack[]>;
}

let fileSeq = 0;
function sqliteRig(file = joinPath(dir, `save-${++fileSeq}.sqlite`)): Rig & { s: DurableServices; file: string } {
  const s = createDurableServices(file, { loot: OPTIONS.bag });
  opened.push(s);
  let seq = 0;
  return {
    s,
    file,
    storage: createStorageService(s.save, OPTIONS),
    ledger: s.save,
    player: async (key) => (await s.save.loadOrCreatePlayer(key, key)).playerId,
    async give(playerId, itemTypeId, qty, locked = false) {
      const before = new Set((await s.save.getInventory(playerId)).map((st) => st.stackId));
      const r = await s.save.commitBuy({
        requestId: `give-${++seq}`, playerId, npcId: "smith", itemTypeId, qty, unitPrice: 0,
        bagRules: { maxBagStacks: 1000, maxStackQty: 1_000_000, stackable: false },
      });
      assert.equal(typeof r, "object", `ให้ ${itemTypeId} ${qty}`);
      const id = (await s.save.getInventory(playerId)).find((st) => !before.has(st.stackId))!.stackId;
      if (locked) assert.equal(await s.save.setLocked(playerId, id, true), "ok");
      return id;
    },
    bag: async (playerId) => (await s.save.getInventory(playerId)).filter((st) => st.itemTypeId !== ITEM.coin),
  };
}

function memoryRig(): Rig {
  const bags = new Map<string, ItemStack[]>();
  const players = new Set<string>();
  const ledger = createMemoryStorageLedger(bags, (id) => players.has(id));
  return {
    storage: createStorageService(ledger, OPTIONS),
    ledger,
    async player(key) {
      players.add(key);
      return key;
    },
    async give(playerId, itemTypeId, qty, locked = false) {
      const stack: ItemStack = { stackId: randomUUID(), itemTypeId, qty };
      if (locked) stack.locked = true;
      bags.set(playerId, [...(bags.get(playerId) ?? []), stack]);
      return stack.stackId;
    },
    bag: async (playerId) => (bags.get(playerId) ?? []).filter((st) => st.itemTypeId !== ITEM.coin).map((st) => ({ ...st })),
  };
}

const NEAR = { place: null } as const;
const deposit = (r: Rig, playerId: string, requestId: string, stackId: unknown, qty: unknown, extra: Partial<StorageRequest> = {}) =>
  r.storage.answer({ requestId, playerId, kind: "deposit", stackId, qty, ...NEAR, ...extra });
const withdraw = (r: Rig, playerId: string, requestId: string, slot: unknown, qty: unknown, extra: Partial<StorageRequest> = {}) =>
  r.storage.answer({ requestId, playerId, kind: "withdraw", slot, qty, ...NEAR, ...extra });
const ok = (requestId: string, kind: "deposit" | "withdraw", itemTypeId: string, qty: number): StorageDecision => ({ requestId, ok: true, kind, itemTypeId, qty });
const stored = (r: Rig, playerId: string) => r.ledger.getStorage(playerId);
async function snapshot(r: Rig, playerId: string) {
  return { bag: await r.bag(playerId), storage: await stored(r, playerId) };
}
/** รวมจำนวนต่อชนิดทั้งกระเป๋าและคลัง (ใช้ตรวจของไม่หายไม่ซ้ำ) */
async function totals(r: Rig, playerId: string): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const s of [...(await r.bag(playerId)), ...(await stored(r, playerId))]) out[s.itemTypeId] = (out[s.itemTypeId] ?? 0) + s.qty;
  return out;
}

test("ค่าคลัง: STORAGE_SLOTS เป็นค่าทดลอง 40 · ฐานข้อมูลรุ่น 9 = คลัง · ตัวจำลองมีบริการคลัง", () => {
  assert.equal(STORAGE_SLOTS, 40);
  assert.ok(SCHEMA_VERSION >= 9, "รุ่น 9 = คลัง (รุ่น 10 ตั้งชื่อ G1.2 ต่อท้าย)");
  assert.ok(createMemoryServices().storage, "createMemoryServices ใส่บริการคลัง");
});

test("planDeposit: รวมช่องเดิมเลขน้อยก่อน · ที่เหลือเปิดช่องว่างเลขน้อยสุด · ช่องไม่พอ = undefined (ไม่วางบางส่วน)", () => {
  const have: StoredStack[] = [{ slot: 2, itemTypeId: JELLY, qty: 95 }, { slot: 0, itemTypeId: SWORD, qty: 1 }];
  assert.deepEqual(planDeposit(have, JELLY, 10, 99, 4), [{ slot: 2, add: 4, fresh: false }, { slot: 1, add: 6, fresh: true }]);
  assert.deepEqual(planDeposit(have, SWORD, 2, 1, 4), [{ slot: 1, add: 1, fresh: true }, { slot: 3, add: 1, fresh: true }]);
  assert.equal(planDeposit(have, SWORD, 3, 1, 4), undefined);
  assert.throws(() => planDeposit(have, JELLY, 0, 99, 4), RangeError);
});

for (const [name, make] of [["SQLite", () => sqliteRig()], ["หน่วยความจำ", memoryRig]] as const) {
  describe(`คลัง (${name})`, () => {
    test("ฝากบางส่วนของที่ซ้อนได้: กระเป๋าเหลือ คลังรวมเป็นช่องเดียว (ฝากซ้ำ กองอื่นชนิดเดียวกัน) · ถอนกลับรวมกองเดิมในกระเป๋า", async () => {
      const r = make();
      const p = await r.player("merge");
      const a = await r.give(p, JELLY, 30);
      const b = await r.give(p, JELLY, 7);
      assert.deepEqual(await deposit(r, p, "d1", a, 10), ok("d1", "deposit", JELLY, 10));
      assert.deepEqual(await deposit(r, p, "d2", a, 5), ok("d2", "deposit", JELLY, 5));
      assert.deepEqual(await deposit(r, p, "d3", b, 7), ok("d3", "deposit", JELLY, 7));
      assert.deepEqual(await stored(r, p), [{ slot: 0, itemTypeId: JELLY, qty: 22 }]);
      assert.deepEqual((await r.bag(p)).map((s) => [s.stackId, s.qty]), [[a, 15]], "กอง b ฝากหมดแล้วหายจากกระเป๋า");
      assert.deepEqual(await withdraw(r, p, "w1", 0, 20), ok("w1", "withdraw", JELLY, 20));
      assert.deepEqual((await r.bag(p)).map((s) => [s.stackId, s.qty]), [[a, 35]], "ถอนแล้วรวมเข้ากองเดิม");
      assert.deepEqual(await stored(r, p), [{ slot: 0, itemTypeId: JELLY, qty: 2 }]);
      assert.deepEqual(await withdraw(r, p, "w2", 0, 2), ok("w2", "withdraw", JELLY, 2));
      assert.deepEqual(await stored(r, p), [], "ถอนหมดแล้วช่องว่าง");
    });

    test("เกินกองละ: เติมช่องเดิมให้เต็ม (99) แล้วเปิดช่องใหม่ · ของซ้อนไม่ได้ใช้ช่องละชิ้น ไม่รวมกัน", async () => {
      const r = make();
      const p = await r.player("cap");
      const j = await r.give(p, JELLY, 99);
      await deposit(r, p, "c1", j, 95);
      await deposit(r, p, "c2", j, 4);
      assert.deepEqual(await stored(r, p), [{ slot: 0, itemTypeId: JELLY, qty: 99 }]);
      const j2 = await r.give(p, JELLY, 10);
      await deposit(r, p, "c3", j2, 10);
      const s1 = await r.give(p, SWORD, 1);
      const s2 = await r.give(p, SWORD, 1);
      await deposit(r, p, "c4", s1, 1);
      await deposit(r, p, "c5", s2, 1);
      assert.deepEqual(await stored(r, p), [
        { slot: 0, itemTypeId: JELLY, qty: 99 },
        { slot: 1, itemTypeId: JELLY, qty: 10 },
        { slot: 2, itemTypeId: SWORD, qty: 1 },
        { slot: 3, itemTypeId: SWORD, qty: 1 },
      ]);
      // ถอนช่องกลางแล้วช่องว่างนั้นถูกใช้ก่อน (เลขน้อยสุด)
      await withdraw(r, p, "c6", 1, 10);
      const shield = await r.give(p, SHIELD, 1);
      await deposit(r, p, "c7", shield, 1);
      assert.deepEqual((await stored(r, p)).map((s) => [s.slot, s.itemTypeId]), [[0, JELLY], [1, SHIELD], [2, SWORD], [3, SWORD]]);
    });

    test("คลังเต็ม: storage-full ไม่มีอะไรเปลี่ยน ไม่บันทึก (ไม่วางบางส่วน) · รวมช่องเดิมได้ยังฝากได้ · มีที่แล้ว requestId เดิมทำได้", async () => {
      const r = make();
      const p = await r.player("full");
      for (let i = 0; i < 3; i++) await deposit(r, p, `f-s${i}`, await r.give(p, SWORD, 1), 1);
      const j = await r.give(p, JELLY, 120); // กองในกระเป๋าเกิน 99 ได้ในเทสต์ (ให้ของด้วยกติกาของเทสต์เอง)
      await deposit(r, p, "f-j", j, 90);
      const before = await snapshot(r, p);
      const extra = await r.give(p, SHIELD, 1);
      const withExtra = await snapshot(r, p);
      assert.deepEqual(await deposit(r, p, "f1", extra, 1), { requestId: "f1", ok: false, reason: "storage-full", kind: "deposit", itemTypeId: "", qty: 0 });
      assert.deepEqual(await deposit(r, p, "f2", j, 10), { requestId: "f2", ok: false, reason: "storage-full", kind: "deposit", itemTypeId: "", qty: 0 }, "90 + 10 เกินกองละ 99 ต้องการช่องใหม่ ไม่วางแค่ 9");
      assert.deepEqual(await snapshot(r, p), withExtra);
      assert.equal(await r.ledger.findStorage(p, "f1"), undefined);
      assert.deepEqual(await deposit(r, p, "f3", j, 9), ok("f3", "deposit", JELLY, 9), "รวมเข้าช่องเดิมได้ = ฝากได้");
      await withdraw(r, p, "f4", 0, 1);
      assert.deepEqual(await deposit(r, p, "f1", extra, 1), ok("f1", "deposit", SHIELD, 1), "มีที่แล้ว requestId เดิมทำได้");
      assert.notDeepEqual(before, await snapshot(r, p));
    });

    test("กระเป๋าเต็มตอนถอน: bag-full ไม่มีอะไรเปลี่ยน · ของที่รวมกองเดิมในกระเป๋าได้ยังถอนได้", async () => {
      const r = make();
      const p = await r.player("bagfull");
      const sword = await r.give(p, SWORD, 1);
      const j = await r.give(p, JELLY, 20);
      await deposit(r, p, "b1", sword, 1);
      await deposit(r, p, "b2", j, 10);
      for (let i = 0; i < BAG - 1; i++) await r.give(p, POTION, 1); // กระเป๋า = เยลลี่ 10 + ยา 4 กอง = 5 (เต็ม)
      assert.equal((await r.bag(p)).length, BAG);
      const before = await snapshot(r, p);
      assert.deepEqual(await withdraw(r, p, "b3", 0, 1), { requestId: "b3", ok: false, reason: "bag-full", kind: "withdraw", itemTypeId: "", qty: 0 });
      assert.deepEqual(await snapshot(r, p), before);
      assert.equal(await r.ledger.findStorage(p, "b3"), undefined);
      assert.deepEqual(await withdraw(r, p, "b4", 1, 10), ok("b4", "withdraw", JELLY, 10), "เยลลี่รวมกองเดิมได้ ไม่ต้องมีช่องใหม่");
      assert.deepEqual(await stored(r, p), [{ slot: 0, itemTypeId: SWORD, qty: 1 }]);
    });

    test("ไม่มีของ: รหัสไม่มี/ผิดรูป ของคนอื่น ช่องว่าง เลขช่องผิดรูป = not-found · ล็อก = locked · จำนวนผิด = bad-qty · เกินที่มี = not-enough", async () => {
      const r = make();
      const p = await r.player("bad");
      const q = await r.player("other");
      const mine = await r.give(p, JELLY, 5);
      const theirs = await r.give(q, JELLY, 5);
      const locked = await r.give(p, POTION, 3, true);
      const before = await snapshot(r, p);
      const reason = async (d: Promise<StorageDecision>) => (await d).reason;
      assert.equal(await reason(deposit(r, p, "n1", "no-such-stack", 1)), "not-found");
      assert.equal(await reason(deposit(r, p, "n2", theirs, 1)), "not-found");
      assert.equal(await reason(deposit(r, p, "n3", 42, 1)), "not-found");
      assert.equal(await reason(deposit(r, p, "n4", "", 1)), "not-found");
      assert.equal(await reason(withdraw(r, p, "n5", 0, 1)), "not-found");
      for (const slot of [-1, 1.5, "0", null, undefined]) assert.equal(await reason(withdraw(r, p, `n6-${String(slot)}`, slot, 1)), "not-found", String(slot));
      assert.equal(await reason(deposit(r, p, "n7", locked, 1)), "locked");
      for (const qty of [0, -1, 1.5, "3", null, Number.NaN, Infinity]) assert.equal(await reason(deposit(r, p, `n8-${String(qty)}`, mine, qty)), "bad-qty", String(qty));
      assert.equal(await reason(deposit(r, p, "n9", mine, 6)), "not-enough");
      await deposit(r, p, "n10", mine, 2);
      assert.equal(await reason(withdraw(r, p, "n11", 0, 3)), "not-enough");
      assert.equal(await reason(withdraw(r, p, "n12", 0, 0)), "bad-qty");
      assert.deepEqual((await r.bag(q)).map((s) => s.qty), [5], "ของคนอื่นไม่ถูกแตะ");
      assert.deepEqual((await snapshot(r, p)).bag.find((s) => s.stackId === locked), before.bag.find((s) => s.stackId === locked));
    });

    test("ห้องตอบ too-far / not-storage: ไม่ย้ายของ · แต่ requestId ที่สำเร็จแล้วตอบผลเดิมก่อนตรวจระยะ", async () => {
      const r = make();
      const p = await r.player("place");
      const j = await r.give(p, JELLY, 5);
      assert.deepEqual(await deposit(r, p, "p1", j, 1, { place: "too-far" }), { requestId: "p1", ok: false, reason: "too-far", kind: "deposit", itemTypeId: "", qty: 0 });
      assert.equal((await deposit(r, p, "p2", j, 1, { place: "not-storage" })).reason, "not-storage");
      assert.deepEqual(await stored(r, p), []);
      await deposit(r, p, "p3", j, 1);
      assert.deepEqual(await deposit(r, p, "p3", j, 1, { place: "too-far" }), ok("p3", "deposit", JELLY, 1));
    });

    test("requestId ซ้ำ: ทีละครั้ง พร้อมกัน และข้ามชนิด (ฝาก → ถอน) = ผลเดิม ย้ายครั้งเดียว", async () => {
      const r = make();
      const p = await r.player("dup");
      const j = await r.give(p, JELLY, 50);
      const first = await deposit(r, p, "x1", j, 10);
      assert.deepEqual(await deposit(r, p, "x1", j, 10), first);
      assert.deepEqual(await deposit(r, p, "x1", j, 30), first, "จำนวนต่างแต่ requestId เดิม = ผลเดิม");
      assert.deepEqual(await withdraw(r, p, "x1", 0, 5), first, "ใช้ requestId เดิมกับการถอน = ผลของคำขอแรก");
      const together = await Promise.all([deposit(r, p, "x2", j, 10), deposit(r, p, "x2", j, 10), deposit(r, p, "x2", j, 10)]);
      for (const d of together) assert.deepEqual(d, ok("x2", "deposit", JELLY, 10));
      assert.deepEqual(await stored(r, p), [{ slot: 0, itemTypeId: JELLY, qty: 20 }]);
      assert.deepEqual((await r.bag(p)).map((s) => s.qty), [30]);
      assert.deepEqual(await r.ledger.findStorage(p, "x2"), { requestId: "x2", kind: "deposit", itemTypeId: JELLY, qty: 10 });
    });

    test("พังกลางทาง (กติกากอง/กระเป๋าโยน error): ไม่มีอะไรเปลี่ยน ไม่บันทึก · ส่ง requestId เดิมใหม่ได้", async () => {
      const r = make();
      const p = await r.player("throw");
      const j = await r.give(p, JELLY, 10);
      await deposit(r, p, "t0", j, 4);
      const before = await snapshot(r, p);
      const boom = () => {
        throw new Error("boom");
      };
      await assert.rejects(r.ledger.commitDeposit({ requestId: "t1", playerId: p, stackId: j, qty: 3, maxSlots: SLOTS, stackCap: boom }), /boom/);
      await assert.rejects(r.ledger.commitWithdraw({ requestId: "t2", playerId: p, slot: 0, qty: 3, bagRules: boom }), /boom/);
      assert.deepEqual(await snapshot(r, p), before);
      assert.equal(await r.ledger.findStorage(p, "t1"), undefined);
      assert.equal(await r.ledger.findStorage(p, "t2"), undefined);
      await assert.rejects(r.ledger.commitDeposit({ requestId: "t3", playerId: "nobody", stackId: j, qty: 1, maxSlots: SLOTS, stackCap: () => 99 }), /ไม่พบผู้เล่น/);
      assert.deepEqual(await withdraw(r, p, "t2", 0, 3), ok("t2", "withdraw", JELLY, 3));
    });

    test("ลำดับสุ่ม 300 คำสั่ง: ของแต่ละชนิด (กระเป๋า + คลัง) ไม่หายไม่ซ้ำ · คลังไม่เกินช่อง ไม่เกินกองละ · กระเป๋าไม่เกินเพดาน", async () => {
      const r = make();
      const p = await r.player("fuzz");
      await r.give(p, JELLY, 99);
      await r.give(p, JELLY, 60);
      await r.give(p, SWORD, 1);
      await r.give(p, SHIELD, 1);
      await r.give(p, POTION, 40);
      const expected = await totals(r, p);
      let x = 12345;
      const rand = (n: number) => ((x = (x * 1103515245 + 12345) % 2 ** 31), x % n);
      for (let i = 0; i < 300; i++) {
        if (rand(2) === 0) {
          const bag = await r.bag(p);
          const s = bag[rand(bag.length + 1)];
          await deposit(r, p, `z${i}`, s?.stackId ?? "gone", 1 + rand(s ? s.qty + 1 : 3));
        } else {
          const st = await stored(r, p);
          const s = st[rand(st.length + 1)];
          await withdraw(r, p, `z${i}`, s?.slot ?? rand(SLOTS + 1), 1 + rand(s ? s.qty + 1 : 3));
        }
        if (i % 25 === 0) assert.deepEqual(await totals(r, p), expected, `หลังคำสั่ง ${i}`);
      }
      assert.deepEqual(await totals(r, p), expected);
      const st = await stored(r, p);
      assert.ok(st.length <= SLOTS);
      assert.ok(st.every((s) => s.slot >= 0 && s.slot < SLOTS && s.qty <= (s.itemTypeId === JELLY ? 99 : s.itemTypeId === POTION ? 9999 : 1)));
      assert.ok((await r.bag(p)).length <= BAG);
    });
  });
}

// ---------- เฉพาะ SQLite ----------

test("SQLite ปิดเปิดไฟล์: คลังอยู่ครบ · requestId เดิมได้ผลเดิมไม่ย้ายซ้ำ · คลังไม่ผูกเลเวล (ขึ้นเลเวลแล้วยังอยู่)", async () => {
  const r1 = sqliteRig();
  const p = await r1.player("restart");
  const j = await r1.give(p, JELLY, 30);
  const sword = await r1.give(p, SWORD, 1);
  await deposit(r1, p, "r1", j, 12);
  await deposit(r1, p, "r2", sword, 1);
  await r1.s.save.applyKillReward({ rewardId: "lv", playerId: p, expGained: 0, newLevel: 9, newExp: 0 });
  const before = await snapshot(r1, p);
  await r1.s.save.close();

  const r2 = sqliteRig(r1.file);
  assert.deepEqual(await snapshot(r2, p), before);
  assert.deepEqual(await stored(r2, p), [{ slot: 0, itemTypeId: JELLY, qty: 12 }, { slot: 1, itemTypeId: SWORD, qty: 1 }]);
  assert.deepEqual(await deposit(r2, p, "r1", j, 12), ok("r1", "deposit", JELLY, 12));
  assert.deepEqual(await withdraw(r2, p, "r2", 1, 1), ok("r2", "deposit", SWORD, 1), "requestId ของการฝากที่ส่งมาเป็นถอน = ผลเดิม");
  assert.deepEqual(await snapshot(r2, p), before);
  assert.deepEqual(await withdraw(r2, p, "r3", 1, 1), ok("r3", "withdraw", SWORD, 1));
});

test("SQLite พังกลางรายการจริง (ทริกเกอร์ในไฟล์): ฝากพังตอนใส่คลัง / ถอนพังตอนใส่กระเป๋า → ย้อนทั้งหมด ของไม่หายไม่ซ้ำ", async () => {
  const r = sqliteRig();
  const p = await r.player("trigger");
  const j = await r.give(p, JELLY, 20);
  await deposit(r, p, "g0", j, 5);
  const before = await snapshot(r, p);
  const raw = new DatabaseSync(r.file);
  try {
    // ฝาก: หักกระเป๋าไปแล้ว (UPDATE item_stacks) แล้วพังตอนเพิ่มคลัง · ถอน: หักคลังไปแล้วแล้วพังตอนเพิ่มกระเป๋า
    raw.exec(`
      CREATE TRIGGER test_break_storage BEFORE UPDATE ON storage_stacks WHEN NEW.qty > OLD.qty BEGIN SELECT RAISE(ABORT, 'break storage'); END;
      CREATE TRIGGER test_break_bag BEFORE UPDATE ON item_stacks WHEN NEW.qty > OLD.qty BEGIN SELECT RAISE(ABORT, 'break bag'); END;
    `);
    await assert.rejects(deposit(r, p, "g1", j, 3), /break storage/);
    await assert.rejects(withdraw(r, p, "g2", 0, 2), /break bag/);
    assert.deepEqual(await snapshot(r, p), before);
    assert.equal(await r.ledger.findStorage(p, "g1"), undefined);
    raw.exec("DROP TRIGGER test_break_storage; DROP TRIGGER test_break_bag;");
  } finally {
    raw.close();
  }
  assert.deepEqual(await deposit(r, p, "g1", j, 3), ok("g1", "deposit", JELLY, 3), "ไม่ได้บันทึกคำขอที่พัง ส่งใหม่ได้");
  assert.deepEqual(await totals(r, p), { [JELLY]: 20 });
});

test("SQLite: ของที่สวมอยู่และกระเป๋าเงินฝากไม่ได้ (not-found)", async () => {
  const r = sqliteRig();
  const p = await r.player("equipped");
  const sword = await r.give(p, SWORD, 1);
  const [coins] = r.s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: p, now: 0, drops: [{ itemTypeId: ITEM.coin, qty: 7 }] });
  assert.equal((await r.s.loot.pickup({ requestId: "coins", playerId: p, playerX: 0, playerY: 0, dropId: coins!.dropId, now: 1 })).ok, true);
  assert.equal((await r.s.save.getInventory(p))[0]?.stackId, "wallet");
  const eq = await r.s.save.commitEquip({ requestId: "eq", playerId: p, stackId: sword, judge: () => "right-hand", maxBagStacks: 10 });
  assert.ok(!("reason" in eq));
  assert.equal((await deposit(r, p, "e1", sword, 1)).reason, "not-found");
  assert.equal((await deposit(r, p, "e2", "wallet", 1)).reason, "not-found");
  assert.deepEqual(await stored(r, p), []);
  assert.deepEqual((await r.s.save.getEquipped(p)).map((e) => e.stackId), [sword]);
});

test("อัปเดตไฟล์รุ่น 8 → 9: ผู้เล่น กระเป๋า เงิน ของที่สวม คำขอเดิมอยู่ครบ · ตารางคลังถูกเพิ่ม คลังว่าง · ฝากของเก่าได้", async () => {
  const file = joinPath(dir, "v8.sqlite");
  const db = new DatabaseSync(file);
  migrate(db, 8);
  db.exec(`
    INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins) VALUES ('p8', 'k8', 'old', 4, 10, 0, 0, 55);
    INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('old-jelly', 'p8', '${JELLY}', 9, 6);
    INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, locked, created_at, equipped_at) VALUES ('p8', 'head', 'old-cap', '${ITEM.leatherCap}', 0, 1, 2);
    INSERT INTO equip_requests (player_id, request_id, kind, slot, stack_id, result_json, created_at) VALUES ('p8', 'e', 'equip', 'head', 'old-cap', '{}', 0);
  `);
  migrate(db);
  assert.equal((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
  assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name = 'storage_stacks'").get());
  assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name = 'storage_requests'").get());
  db.close();

  const r = sqliteRig(file);
  assert.deepEqual(await r.s.save.getInventory("p8"), [
    { stackId: "wallet", itemTypeId: ITEM.coin, qty: 55 },
    { stackId: "old-jelly", itemTypeId: JELLY, qty: 9 },
  ]);
  assert.deepEqual(await r.s.save.getEquipped("p8"), [{ slot: "head", stackId: "old-cap", itemTypeId: ITEM.leatherCap }]);
  assert.deepEqual(await stored(r, "p8"), []);
  assert.deepEqual(await deposit(r, "p8", "m1", "old-jelly", 9), ok("m1", "deposit", JELLY, 9));
  assert.deepEqual(await stored(r, "p8"), [{ slot: 0, itemTypeId: JELLY, qty: 9 }]);
});
