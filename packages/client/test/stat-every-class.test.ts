// (G4.32 เจ้าของสั่ง 26 ธ.ค. 2026 "อาชีพ Archer การอัพค่า STR ช่วยเพิ่มค่าอะไรไม่รู้ รวมถึงตรวจสอบอาชีพอื่นๆด้วย")
// ทุกอาชีพ ทุกค่า: +1 ต้องเปลี่ยนเลขที่มีผลจริงอย่างน้อยหนึ่งอย่าง และหน้าต่างบอกก่อนกด · คิดจากโค้ดเซิร์ฟเวอร์ (GrowthSeat) ไม่ใช่จากเอกสาร
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { StatId } from "@upclass/shared";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { NOVICE, type NoviceClass } from "@upclass/shared/data/novice.ts";
import { bagCapacity } from "@upclass/shared/rules/bag-weight.ts";
import { wardCapPct } from "@upclass/shared/rules/cleric-stats.ts";
import { noviceCombat, noviceStats } from "@upclass/shared/rules/novice.ts";
import { GrowthSeat } from "../../server/src/growth/room-growth.ts";
import { setNoviceMode } from "../../server/src/growth/novice-mode.ts";
import { previewInSync, previewShort, previewText, statPreview, type PreviewSource } from "../src/logic/stat-preview.ts";

before(() => setNoviceMode(true));
after(() => setNoviceMode(false));

const JOBS: readonly NoviceClass[] = ["novice", "warrior", "archer", "mage", "assassin", "cleric"];
const zero = () => Object.fromEntries(STAT_IDS.map((id) => [id, 0])) as Record<StatId, number>;
/** สิ่งที่เซิร์ฟเวอร์ส่งให้หน้าต่างจริง (S2C.growth) */
function windowOf(job: NoviceClass, level: number, added: Partial<Record<StatId, number>>, skillsLearned: Record<string, number> = {}): PreviewSource {
  const seat = new GrowthSeat({ jobId: job, jobLevel: 5, jobExp: 0, record: { statsAdded: { ...zero(), ...added }, skillsLearned } } as never, level);
  seat.configureTrial(job === "mage" || job === "cleric" || job === "archer", job === "archer");
  seat.bowWorn = job === "archer";
  const g = seat.snapshot(level);
  return { level, jobId: g.jobId, stats: g.stats, skillRanks: g.skillRanks, combat: g.combat! };
}

/** ตารางที่ส่งเจ้าของ: อาชีพ × ค่า → เลขที่ +1 เปลี่ยน (ค่าที่ไม่มีผลกับอาชีพนั้นไม่นับ) */
const RAISES: Record<NoviceClass, Record<StatId, string[]>> = {
  novice: { str: ["atk", "carry"], agi: ["attackSpeedPct", "dodgePct"], vit: ["def", "maxHp", "hpRegen"], int: ["maxMp"], dex: ["penetrationPct"], luk: ["critPct", "critDamagePct"] },
  warrior: { str: ["atk", "carry"], agi: ["attackSpeedPct", "dodgePct"], vit: ["def", "maxHp", "hpRegen"], int: ["maxMp"], dex: ["penetrationPct"], luk: ["critPct", "critDamagePct"] },
  assassin: { str: ["atk", "carry"], agi: ["atk", "attackSpeedPct", "dodgePct"], vit: ["def", "maxHp", "hpRegen"], int: ["maxMp"], dex: ["penetrationPct"], luk: ["critPct", "critDamagePct"] },
  archer: { str: ["atk", "carry"], agi: ["attackSpeedPct", "dodgePct"], vit: ["def", "maxHp", "hpRegen"], int: ["maxMp"], dex: ["atk", "penetrationPct"], luk: ["critPct", "critDamagePct"] },
  mage: { str: ["carry"], agi: ["attackSpeedPct", "dodgePct"], vit: ["def", "maxHp", "hpRegen"], int: ["matk", "maxMp", "magicPenetrationPct"], dex: ["magicPenetrationPct", "castSpeedPct"], luk: ["critPct", "critDamagePct"] },
  "soul-binder": { str: ["carry"], agi: ["attackSpeedPct", "dodgePct"], vit: ["def", "maxHp", "hpRegen"], int: ["matk", "maxMp", "magicPenetrationPct"], dex: ["magicPenetrationPct", "castSpeedPct"], luk: ["critPct", "critDamagePct"] },
  cleric: { str: ["carry"], agi: ["attackSpeedPct", "dodgePct"], vit: ["def", "maxHp", "hpRegen", "wardCap"], int: ["matk", "maxMp", "magicPenetrationPct"], dex: ["magicPenetrationPct", "castSpeedPct"], luk: ["critPct", "critDamagePct"] },
};

test("G4.32 ทุกอาชีพ ทุกค่า: +1 เปลี่ยนเลขที่มีผลจริง และหน้าต่างบอกครบก่อนกด", () => {
  for (const job of JOBS) for (const id of STAT_IDS) {
    const src = windowOf(job, 12, { str: 2, dex: 3 });
    assert.ok(previewInSync(src), `${job} หน้าต่างคิดเลขเท่าเซิร์ฟเวอร์`);
    const lines = statPreview(src, { [id]: 1 });
    const real = lines.filter((l) => !l.pending && !l.unused);
    assert.deepEqual(real.map((l) => l.key).sort(), [...RAISES[job][id]].sort(), `${job} ${id}`);
    // ตัวเลขก่อนกด = ตัวเลขที่เซิร์ฟเวอร์ให้หลังกด
    const next = windowOf(job, 12, { str: 2, dex: 3, [id]: (id === "str" ? 2 : id === "dex" ? 3 : 0) + 1 });
    for (const l of lines) {
      const read = (s: PreviewSource) => l.key === "carry" ? bagCapacity(s.stats.str) : l.key === "wardCap" ? wardCapPct(s.stats.vit) : s.combat[l.key]!;
      const now = read(src), then = read(next);
      assert.ok(Math.abs(then - now - l.delta) < 1e-6, `${job} ${id} ${l.key}: ${now} → ${then} แต่บอก +${l.delta}`);
    }
    assert.ok(previewText(id, lines).length > 0 && previewShort(lines).length > 0, `${job} ${id}`);
  }
});

test("G4.32 ไม่มีแต้มเสียเปล่าที่ผู้เล่น Lv 20 ลงถึง: ทุกค่าตั้งแต่เริ่มจนแต้มหมดยังเพิ่มเลขจริง", () => {
  // (G4.35) Lv 20 มี 69 แต้ม ราคาขึ้นทุก 10: ลงค่าเดียวหมดหน้าตักได้ราว 30 แต้ม · ตรวจเผื่อถึง 40
  for (const job of JOBS) for (const id of STAT_IDS) for (let n = 0; n <= 40; n++) {
    const src = windowOf(job, 20, { [id]: n });
    assert.ok(statPreview(src, { [id]: 1 }).some((l) => !l.pending && !l.unused && l.delta > 0), `${job} ${id} แต้มที่ ${n + 1}`);
  }
});

test("G4.32 Archer: STR ช่วยพลังโจมตีครึ่งแต้มเหนือ 5 · DEX เต็มแต้มและเจาะเกราะ จึงยังเป็นค่าหลัก · อาชีพอื่นไม่เปลี่ยน", () => {
  const atk = (job: NoviceClass, a: Partial<Record<StatId, number>>) => noviceCombat(20, job, a).atk;
  assert.equal(noviceStats({}, "archer").str, 5);
  assert.deepEqual([1, 2, 10].map((n) => atk("archer", { str: n }) - atk("archer", {})), [0.5, 1, 5]);
  assert.equal(atk("archer", { dex: 10 }) - atk("archer", {}), 10);
  for (const job of ["novice", "warrior"] as const) assert.equal(atk(job, { str: 10 }) - atk(job, {}), 10);
  assert.equal(NOVICE.archerAtkPerStr, 0.5);
  assert.match(previewText("str", statPreview(windowOf("archer", 12, {}), { str: 1 })), /^STR \+1 → พลังโจมตี \+0\.5 · น้ำหนักที่แบกได้ \+50 WT$/);
});

test("G4.32 เรียน \"ร่างกายแข็งแรง\" แล้วยังเห็นผลก่อนกด (เดิมหน้าต่างไม่แสดงอะไรเลย)", () => {
  for (const rank of [1, 2, 3]) {
    const src = windowOf("novice", 9, { vit: 4 }, { "novice.body": rank });
    assert.ok(previewInSync(src), `ระดับ ${rank}`);
    const hp = statPreview(src, { vit: 1 }).find((l) => l.key === "maxHp")!;
    assert.equal(src.combat.maxHp + hp.delta, windowOf("novice", 9, { vit: 5 }, { "novice.body": rank }).combat.maxHp);
  }
});
