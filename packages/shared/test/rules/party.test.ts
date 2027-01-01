// กติกาแบ่ง EXP และของในปาร์ตี้ (G11.3) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
import { test } from "node:test";
import assert from "node:assert/strict";
import { byPartySize, PARTY, PARTY_SHARE_NONE_GAP, partyBonus, partySharePct, type PartyExpMode, type PartyLootMode } from "../../src/data/party.ts";
import { rollDrops, splitExpByDamage } from "../../src/rules/combat.ts";
import { groupDamage, planKillDrops, splitKillExp, type KillParty, type PartyOf } from "../../src/rules/party.ts";
import { createRng } from "../../src/rules/random.ts";

/** ปาร์ตี้ทดสอบ: คิวแบ่งของวนตามลำดับ eligible */
function party(id: string, eligible: string[], exp: PartyExpMode = "equal", loot: PartyLootMode = "personal"): KillParty {
  const last = new Map<string, number>();
  return {
    partyId: id,
    exp,
    loot,
    eligible,
    turn: (among, key) => {
      for (let k = 1; k <= eligible.length; k++) {
        const i = ((last.get(key) ?? -1) + k) % eligible.length;
        if (among.includes(eligible[i]!)) {
          last.set(key, i);
          return eligible[i]!;
        }
      }
      return among[0]!;
    },
  };
}

const ofMembers = (p: KillParty, members: string[] = [...p.eligible]): PartyOf => (id) => (members.includes(id) ? p : undefined);
const nobody: PartyOf = () => undefined;
const sum = (rows: { exp: number }[]) => rows.reduce((t, r) => t + r.exp, 0);
const expOf = (rows: { playerId: string; exp: number }[], id: string) => rows.find((r) => r.playerId === id)?.exp ?? 0;

test("ตารางปาร์ตี้: 5 คน ค่าเริ่มต้น EXP เท่ากัน ของใครของมัน · ค่าตามจำนวนคนเกินตารางใช้ช่องสุดท้าย", () => {
  assert.equal(PARTY.maxMembers, 5);
  assert.equal(PARTY.exp.defaultMode, "equal");
  assert.equal(PARTY.loot.defaultMode, "personal");
  assert.equal(byPartySize(PARTY.exp.poolBonus, 1), 1);
  assert.equal(byPartySize(PARTY.exp.poolBonus, 2), 1.1);
  assert.equal(byPartySize(PARTY.loot.personalChance, 9), PARTY.loot.personalChance.at(-1));
  assert.equal(byPartySize(PARTY.loot.personalChance, 0), 1);
});

test("ไม่มีปาร์ตี้: แบ่ง EXP เหมือนเดิมทุกประการ (splitExpByDamage)", () => {
  const shares = [
    { playerId: "a", damage: 30 },
    { playerId: "b", damage: 70 },
    { playerId: "c", damage: 0 },
  ];
  const plain = (rows: { playerId: string; exp: number }[]) => rows.map((r) => ({ playerId: r.playerId, exp: r.exp }));
  assert.deepEqual(plain(splitKillExp(17, shares, nobody)), splitExpByDamage(17, shares));
  assert.deepEqual(plain(splitKillExp(17, shares, nobody, "a")), splitExpByDamage(17, shares));
  assert.ok(splitKillExp(17, shares, nobody).every((r) => r.byDamage), "ไม่มีปาร์ตี้ = ทุกแถวมาจากการตีเอง");
});

test("แบ่งเท่ากัน: ส่วนของปาร์ตี้ × กองกลาง แล้วหารเท่า · เศษให้คนทำดาเมจมากกว่า · คนนอกได้ส่วนตามดาเมจของตัวเอง", () => {
  const p = party("p1", ["a", "b"]);
  // a ตี 10 b ตี 30 คนนอก z ตี 60 · EXP 100: ปาร์ตี้ 40 ×1.1 = 44 แบ่ง 22/22 · z 60
  const rows = splitKillExp(100, [{ playerId: "a", damage: 10 }, { playerId: "z", damage: 60 }, { playerId: "b", damage: 30 }], ofMembers(p));
  assert.equal(expOf(rows, "a"), 22);
  assert.equal(expOf(rows, "b"), 22);
  assert.equal(expOf(rows, "z"), 60);
  // 9 × 1.1 = 9.9 ปัดลง 9 แบ่งสองคน: b ตีมากกว่าได้เศษ
  const odd = splitKillExp(9, [{ playerId: "a", damage: 1 }, { playerId: "b", damage: 5 }], ofMembers(p));
  assert.equal(sum(odd), 9);
  assert.equal(expOf(odd, "b"), 5);
  assert.equal(expOf(odd, "a"), 4);
});

test("สมาชิกที่มีสิทธิ์แต่ไม่ได้ตีก็ได้ส่วน (เท่ากัน) · สมาชิกที่ไม่มีสิทธิ์ (หลุด/อยู่ห้องอื่น) ไม่ได้", () => {
  const p = party("p1", ["a", "b", "c"]);
  // d เป็นสมาชิกแต่ไม่อยู่ใน eligible: ดาเมจของ d ยังนับเป็นของปาร์ตี้ แต่ไม่ได้ส่วนแบ่ง
  const rows = splitKillExp(30, [{ playerId: "a", damage: 50 }, { playerId: "d", damage: 50 }], ofMembers(p, ["a", "b", "c", "d"]));
  assert.equal(expOf(rows, "d"), 0);
  // (ทีม ก G10.2) แถวของคนที่ไม่ได้ตีเป็นส่วนแบ่งปาร์ตี้ ไม่ใช่เครดิตการฆ่า
  const by = Object.fromEntries(rows.map((r) => [r.playerId, r.byDamage]));
  assert.deepEqual([by.a, by.b, by.c], [true, false, false]);
  assert.equal(expOf(rows, "a") + expOf(rows, "b") + expOf(rows, "c"), 33, "30 × 1.1 = 33");
  assert.deepEqual([expOf(rows, "a"), expOf(rows, "b"), expOf(rows, "c")], [11, 11, 11]);
});

test("ตามส่วนร่วม: แบ่งตามดาเมจในทีม · คนไม่ได้ตีได้ 0", () => {
  const p = party("p1", ["a", "b", "c"], "contribution");
  const rows = splitKillExp(100, [{ playerId: "a", damage: 25 }, { playerId: "b", damage: 75 }], ofMembers(p));
  // 110 × 25% = 27.5 · 110 × 75% = 82.5 · เศษเท่ากัน ให้คนที่ตีมากกว่า
  assert.equal(expOf(rows, "a"), 27);
  assert.equal(expOf(rows, "b"), 83);
  assert.equal(expOf(rows, "c"), 0);
  assert.equal(sum(rows), 110);
});

test("แยกตามผู้สังหาร: คนตีปิดได้ทั้งหมด · คนนอกตีปิด = คนทำดาเมจมากสุดในทีม", () => {
  const p = party("p1", ["a", "b"], "killer");
  const shares = [{ playerId: "a", damage: 10 }, { playerId: "b", damage: 30 }];
  const byA = splitKillExp(20, shares, ofMembers(p), "a");
  assert.equal(expOf(byA, "a"), 22);
  assert.equal(expOf(byA, "b"), 0);
  // ปาร์ตี้ 40 คนนอก 1: ก้อนปาร์ตี้ 20 (เศษปัดให้ปาร์ตี้) ×1.1 = 22 ไปที่ b (ดาเมจมากสุดในทีม) · z ได้ 0
  const byOutsider = splitKillExp(20, [...shares, { playerId: "z", damage: 1 }], ofMembers(p), "z");
  assert.equal(expOf(byOutsider, "b"), 22);
  assert.equal(expOf(byOutsider, "a"), 0);
  assert.equal(expOf(byOutsider, "z"), 0);
});

test("สองปาร์ตี้ตีตัวเดียวกัน: แต่ละปาร์ตี้ได้ส่วนตามดาเมจรวมของทีม แบ่งตามกติกาของทีมตัวเอง", () => {
  const p1 = party("p1", ["a", "b"], "equal");
  const p2 = party("p2", ["c", "d"], "contribution");
  const of: PartyOf = (id) => (id === "a" || id === "b" ? p1 : id === "c" || id === "d" ? p2 : undefined);
  const groups = groupDamage([{ playerId: "a", damage: 10 }, { playerId: "c", damage: 30 }, { playerId: "b", damage: 10 }, { playerId: "d", damage: 10 }], of);
  assert.deepEqual(groups.map((g) => [g.key, g.damage]), [["party:p1", 20], ["party:p2", 40]]);
  const rows = splitKillExp(60, [{ playerId: "a", damage: 10 }, { playerId: "c", damage: 30 }, { playerId: "b", damage: 10 }, { playerId: "d", damage: 10 }], of);
  assert.equal(expOf(rows, "a"), 11);
  assert.equal(expOf(rows, "b"), 11);
  assert.equal(expOf(rows, "c") + expOf(rows, "d"), 44);
  assert.equal(expOf(rows, "c"), 33);
});

const TABLE = [
  { itemTypeId: "jelly", chance: 0.8, min: 3, max: 3 },
  { itemTypeId: "sword", chance: 0.5, min: 1, max: 1 },
];
const caps = (id: string) => (id === "sword" ? 1 : 99);

test("ของดรอปไม่มีปาร์ตี้: สุ่มครั้งเดียวลำดับเดียวกับเดิม คนทำดาเมจมากสุดเก็บก่อน", () => {
  const shares = [{ playerId: "a", damage: 10 }, { playerId: "b", damage: 30 }];
  const plan = planKillDrops({ table: TABLE, level: 1, shares, partyOf: nobody, rng: createRng(7), stackCap: caps });
  const before = rollDrops(TABLE, createRng(7), 1);
  assert.deepEqual(plan.map((d) => [d.itemTypeId, d.qty]), before.map((d) => [d.itemTypeId, d.qty]));
  for (const d of plan) {
    assert.equal(d.ownerId, "b");
    assert.equal(d.ownerForLife, undefined);
    assert.equal(d.personal, undefined);
  }
});

test("ของใครของมัน: แต่ละคนสุ่มของตัวเอง เป็นของคนนั้นจนหาย คนอื่นไม่เห็น · (G6.46) คนละไม่เกิน 1 ชิ้นต่อตัว", () => {
  const p = party("p1", ["a", "b"], "equal", "personal");
  const rng = createRng(11);
  const N = 4000;
  let jellyTeam = 0;
  const owners = new Set<string>();
  for (let i = 0; i < N; i++) {
    const plan = planKillDrops({ table: TABLE, level: 1, shares: [{ playerId: "a", damage: 5 }], partyOf: ofMembers(p), rng, stackCap: caps });
    for (const id of ["a", "b"]) assert.ok(plan.filter((d) => d.ownerId === id).length <= 1, "(G6.46) คนละไม่เกิน 1 ชิ้นต่อตัว");
    for (const d of plan) {
      assert.equal(d.personal, true);
      assert.equal(d.qty, 1);
      assert.equal(d.ownerForLife, true);
      assert.equal(d.partyId, "p1");
      owners.add(d.ownerId!);
      if (d.itemTypeId === "jelly") jellyTeam++;
    }
  }
  assert.deepEqual([...owners].sort(), ["a", "b"]);
  // (G6.46 แชมป์ 19 ธ.ค. แก้ตั้งใจ) ดรอป 1 ชิ้นต่อการสุ่ม 1 ครั้ง: สมาชิกแต่ละคนได้ไม่เกิน 1 ชิ้นต่อตัว ·
  //   เยลลี่ (แถวง่าย) ได้เมื่อดาบไม่ตก: คนละ 0.8f × (1 − 0.5f) · ทั้งทีม = 2 เท่า
  const f = PARTY.loot.personalChance[1]!;
  const expected = 2 * 0.8 * f * (1 - 0.5 * f);
  assert.ok(Math.abs(jellyTeam / N - expected) < 0.04, `ทีมได้เยลลี่ ${(jellyTeam / N).toFixed(3)} ต่อตัว (คาด ${expected.toFixed(3)})`);
});

test("ใครเก็บก่อนได้ก่อน: สุ่มครั้งเดียว สมาชิกที่มีสิทธิ์ทุกคนเก็บได้ในช่วงเก็บก่อน", () => {
  const p = party("p1", ["a", "b", "c"], "equal", "first-come");
  const plan = planKillDrops({ table: TABLE, level: 1, shares: [{ playerId: "b", damage: 9 }, { playerId: "a", damage: 3 }], partyOf: ofMembers(p), rng: createRng(7), stackCap: caps });
  assert.deepEqual(plan.map((d) => [d.itemTypeId, d.qty]), rollDrops(TABLE, createRng(7), 1).map((d) => [d.itemTypeId, d.qty]));
  for (const d of plan) {
    assert.equal(d.ownerId, "b");
    assert.deepEqual(d.sharedWith, ["a", "b", "c"]);
    assert.equal(d.ownerForLife, undefined);
  }
});

test("สุ่มผู้รับ: แต่ละกองมีเจ้าของ 1 คนจากสมาชิกที่มีสิทธิ์ จนของหาย", () => {
  const p = party("p1", ["a", "b"], "equal", "random");
  const seen = new Set<string>();
  const rng = createRng(3);
  for (let i = 0; i < 200; i++) {
    for (const d of planKillDrops({ table: TABLE, level: 1, shares: [{ playerId: "a", damage: 1 }], partyOf: ofMembers(p), rng, stackCap: caps })) {
      assert.equal(d.ownerForLife, true);
      assert.ok(d.ownerId === "a" || d.ownerId === "b");
      seen.add(d.ownerId!);
    }
  }
  assert.equal(seen.size, 2);
});

test("แบ่งเท่ากัน: ของซ้อนได้หารเท่า เศษวนคิว ของชิ้นเดียววนคิว ไม่มีของหายหรือเกิน", () => {
  const p = party("p1", ["a", "b"], "equal", "equal");
  // (G6.46 แชมป์ 19 ธ.ค. แก้ตั้งใจ) มอน 1 ตัวดรอป 1 ชิ้น จำนวน 1 เสมอ: ของซ้อนได้ 1 ชิ้นหารไม่ได้ จึงวนคิวเหมือนของชิ้นเดียว
  //   แยกตาราง เยลลี่อย่างเดียว / ดาบอย่างเดียว (ตารางที่มีทั้งสองแถวโอกาส 1 จะได้แถวแรกที่หายากเท่ากัน)
  const jellyOnly = [{ itemTypeId: "jelly", chance: 1, min: 3, max: 3 }];
  const swordOnly = [{ itemTypeId: "sword", chance: 1, min: 1, max: 1 }];
  const got = new Map<string, number>();
  for (const table of [jellyOnly, swordOnly]) {
    for (let i = 0; i < 4; i++) {
      const plan = planKillDrops({ table, level: 1, shares: [{ playerId: "a", damage: 1 }], partyOf: ofMembers(p), rng: createRng(i), stackCap: caps });
      assert.equal(plan.length, 1, "ตัวละ 1 ชิ้น");
      for (const d of plan) {
        assert.equal(d.ownerForLife, true);
        const key = `${d.ownerId}:${d.itemTypeId}`;
        got.set(key, (got.get(key) ?? 0) + d.qty);
      }
    }
  }
  // 4 ตัว × เยลลี่ 1 = 4 → คนละ 2 · ดาบ 4 เล่ม → คนละ 2
  assert.equal(got.get("a:jelly"), 2);
  assert.equal(got.get("b:jelly"), 2);
  assert.equal(got.get("a:sword"), 2);
  assert.equal(got.get("b:sword"), 2);
});

test("ปาร์ตี้ไม่มีสมาชิกที่มีสิทธิ์ (หลุดหมด): ของตกแบบเดิม", () => {
  const p = party("p1", [], "equal", "personal");
  const plan = planKillDrops({ table: TABLE, level: 1, shares: [{ playerId: "a", damage: 1 }], partyOf: ofMembers(p, ["a"]), rng: createRng(7), stackCap: caps });
  assert.deepEqual(plan.map((d) => [d.itemTypeId, d.qty, d.ownerId]), rollDrops(TABLE, createRng(7), 1).map((d) => [d.itemTypeId, d.qty, "a"]));
  assert.deepEqual(splitKillExp(10, [{ playerId: "a", damage: 1 }], ofMembers(p, ["a"])), []);
});

test("G11.117 เลเวลห่าง: ไม่เกิน 5 ได้เต็ม · 6 ถึง 14 ลดทีละ 10% · ตั้งแต่ 15 ไม่ได้เลย", () => {
  assert.deepEqual([0, 5, 6, 10, 14, 15, 20].map((gap) => partySharePct(20, 20 + gap)), [100, 100, 90, 50, 10, 0, 0]);
  assert.equal(partySharePct(40, 20), partySharePct(20, 40));
  assert.equal(PARTY_SHARE_NONE_GAP, 15);
});

/** ปาร์ตี้ที่ห้องบอกเลเวลมาด้วย */
const leveled = (levels: Record<string, number>, exp: PartyExpMode = "equal"): KillParty => ({ ...party("p", Object.keys(levels), exp), levelOf: (id) => levels[id] });
const hit = (damage: Record<string, number>) => Object.entries(damage).map(([playerId, d]) => ({ playerId, damage: d }));

test("G11.117 ห่าง 20 เลเวล: เพื่อนตีให้ไม่ได้อะไร คนตีได้เท่าตีคนเดียว · ตีเองได้ส่วนของตัวเอง", () => {
  for (const mode of ["equal", "killer", "contribution"] as const) {
    const of = ofMembers(leveled({ high: 48, low: 28 }, mode));
    const idle = splitKillExp(100, hit({ high: 50 }), of, "high");
    assert.deepEqual([expOf(idle, "high"), expOf(idle, "low")], [100, 0], mode);
    const both = splitKillExp(100, hit({ high: 70, low: 30 }), of, "low");
    assert.deepEqual([expOf(both, "high"), expOf(both, "low")], [70, 30], mode + ": ตีปิดก็ไม่ได้ส่วนของคนเลเวลสูง");
  }
});

test("G11.117 ห่าง 10 เลเวล: คนไม่ได้ตีได้ครึ่งของส่วนแบ่ง ที่เหลือเป็นของคนตี ยอดรวมเท่าเดิม", () => {
  const rows = splitKillExp(100, hit({ high: 50 }), ofMembers(leveled({ high: 40, low: 30 })), "high");
  // กองกลาง 110 คนละ 55 · low ได้ 50% ของ 55 (เศษปัดให้คนเศษมากก่อน)
  assert.equal(sum(rows), 110);
  assert.ok([27, 28].includes(expOf(rows, "low")), JSON.stringify(rows));
});

test("G11.117 สามคน เลเวล 30 32 50: สองคนที่ใกล้กันแบ่งกันตามเดิม คนที่ห่างได้เฉพาะที่ตีเอง", () => {
  const of = ofMembers(leveled({ a: 30, b: 32, far: 50 }));
  const rows = splitKillExp(100, hit({ a: 10 }), of, "a");
  assert.deepEqual([expOf(rows, "a"), expOf(rows, "b"), expOf(rows, "far")], [55, 55, 0]);
  const own = splitKillExp(100, hit({ far: 10 }), of, "far");
  assert.deepEqual([expOf(own, "a"), expOf(own, "b"), expOf(own, "far")], [0, 0, 100]);
});

test("G11.117 เลเวลใกล้กันหมด: ผลเท่ากับก่อนมีกติกานี้ทุกวิธีแบ่ง", () => {
  for (const mode of ["equal", "killer", "contribution"] as const) {
    const shares = hit({ b: 13, a: 41, out: 7 });
    const near = splitKillExp(97, shares, ofMembers(leveled({ a: 20, b: 24, c: 25 }, mode)), "b");
    const before = splitKillExp(97, shares, ofMembers(party("p", ["a", "b", "c"], mode)), "b");
    assert.deepEqual(near, before, mode);
  }
});

test("G11.118 บัฟปาร์ตี้: 4 คนได้น้ำหนัก 5% · 5 คนได้ดรอปเพิ่มอีก 5% · ต่ำกว่านั้นไม่มี", () => {
  assert.deepEqual([1, 3, 4, 5].map(partyBonus), [
    { carryPct: 0, dropPct: 0 },
    { carryPct: 0, dropPct: 0 },
    { carryPct: 5, dropPct: 0 },
    { carryPct: 5, dropPct: 5 },
  ]);
});

test("G11.118 โอกาสดรอป +5%: สุ่มสองแสนครั้งได้ของมากขึ้นราว 1.05 เท่า · รวมกับโคลเวอร์ 1.5", () => {
  const table = [{ itemTypeId: "slime.gel", chance: 0.3, min: 1, max: 1 }];
  const count = (input: { bonusPct?: () => number; boosted?: () => boolean }) => {
    const rng = createRng(7);
    let got = 0;
    for (let i = 0; i < 200_000; i++) got += planKillDrops({ table, level: 1, shares: hit({ a: 1 }), partyOf: nobody, rng, stackCap: () => 99, ...input }).length;
    return got;
  };
  const base = count({});
  const near = (got: number, want: number) => assert.ok(Math.abs(got / base - want) < 0.02, `${got / base} ควรใกล้ ${want}`);
  near(count({ bonusPct: () => 5 }), 1.05);
  near(count({ bonusPct: () => 5, boosted: () => true }), 1.575);
});
