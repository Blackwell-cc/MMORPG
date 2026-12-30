// (G4.22 ทีม G) ดูผลแต้มสเตตัสก่อนกด + · ใช้สูตรเดียวกับเซิร์ฟเวอร์ (ค่าปัจจุบันมาจาก growthSnapshot ตัวเดียวกับที่ห้องส่ง)
import assert from "node:assert/strict";
import { test } from "node:test";
import { growthSnapshot } from "@upclass/shared/rules/growth.ts";
import { progressionCombat, warriorCombatStats } from "@upclass/shared/rules/derived-stats.ts";
import { COMBAT_STATS } from "@upclass/shared/data/combat-stats.ts";
import type { StatBlock, StatId } from "@upclass/shared";
import { previewInSync, previewText, statPreview, type PreviewLine, type PreviewSource } from "../src/logic/stat-preview.ts";

const zero = (): StatBlock => ({ str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 });

/** ข้อมูลแบบที่เซิร์ฟเวอร์ส่ง (S2C.growth) + เลเวลจากแถบตัวละคร */
function source(level: number, opts: { jobId?: string; added?: Partial<StatBlock>; live?: boolean; heart?: number } = {}): PreviewSource {
  const g = growthSnapshot({
    level,
    jobId: opts.jobId ?? "hunter-trainee",
    jobLevel: 1,
    jobExp: 0,
    mp: 100,
    maxMp: 100,
    record: { statsAdded: { ...zero(), ...opts.added }, skillsLearned: opts.heart ? { "warrior.heart": opts.heart } : {} },
    combatLive: opts.live ?? true,
  });
  return { level, jobId: g.jobId, stats: g.stats, skillRanks: g.skillRanks, combat: g.combat! };
}

const asMap = (lines: PreviewLine[]) => Object.fromEntries(lines.map((l) => [l.key, l.delta]));

/** สิ่งที่หน้าต่างควรแสดง = ผลต่างของเลขที่ปัดแล้วจากสูตรของเซิร์ฟเวอร์ */
function expected(src: PreviewSource, add: Partial<Record<StatId, number>>): Record<string, number> {
  const calc = (s: StatBlock) => warriorCombatStats({ level: src.level, jobId: src.jobId, stats: s, skillRanks: src.skillRanks }, true);
  const after = { ...src.stats };
  for (const [id, n] of Object.entries(add)) after[id as StatId] += n ?? 0;
  const a = calc(src.stats);
  const b = calc(after);
  const out: Record<string, number> = {};
  for (const k of ["atk", "def", "matk", "mdef", "maxHp"] as const) if (b[k] !== a[k]) out[k] = b[k] - a[k];
  return out;
}

test("owner's example: Warrior STR +1 shows ATK +1 and nothing else", () => {
  for (const level of [1, 5, 10, 30]) {
    const src = source(level, { jobId: "warrior" });
    assert.ok(previewInSync(src), `level ${level}: client recomputation matches the server`);
    const lines = statPreview(src, { str: 1 });
    assert.deepEqual(asMap(lines), { atk: COMBAT_STATS.perStat.strAtk }, `level ${level}`);
    assert.equal(previewText("str", lines), "STR +1 → พลังโจมตี +1");
  }
});

test("STR, VIT and INT at several levels match the server formula after rounding (switch on)", () => {
  for (const level of [1, 4, 9, 10, 25]) {
    for (const jobId of ["hunter-trainee", "warrior", "blade"]) {
      for (const added of [{}, { vit: 1 }, { vit: 2, str: 3, int: 1 }]) {
        const src = source(level, { jobId, added });
        for (const add of [{ str: 1 }, { vit: 1 }, { int: 1 }, { vit: 2 }, { str: 2, vit: 1, int: 1 }]) {
          assert.deepEqual(asMap(statPreview(src, add)), expected(src, add), `Lv ${level} ${jobId} ${JSON.stringify(added)} + ${JSON.stringify(add)}`);
        }
      }
    }
  }
});

test("INT +1 raises MATK and MDEF · VIT +2 raises HP and DEF · AGI changes nothing", () => {
  const src = source(10, { jobId: "warrior" });
  assert.deepEqual(asMap(statPreview(src, { int: 1 })), { matk: 2, mdef: 1 });
  const vit2 = asMap(statPreview(src, { vit: 2 }));
  assert.equal(vit2.maxHp, 4);
  assert.equal(vit2.def, 1, "two VIT = +1 DEF");
  assert.equal(vit2.mdef, 1, "two VIT = +1 MDEF");
  assert.deepEqual(statPreview(src, { agi: 1 }), [], "nothing changes = no lines");
  assert.equal(previewText("agi", statPreview(src, { agi: 1 })), "");
  assert.deepEqual(statPreview(src, {}), []);
});

test("DEF +0.5 per VIT: a point that does not change the shown number shows no DEF line", () => {
  const even = source(1, { jobId: "warrior" });
  const odd = source(1, { jobId: "warrior", added: { vit: 1 } });
  const a = asMap(statPreview(even, { vit: 1 }));
  const b = asMap(statPreview(odd, { vit: 1 }));
  // ทุกสองแต้ม DEF บนจอขึ้น 1 ครั้งเดียว: แต้มหนึ่งมีบรรทัด DEF อีกแต้มไม่มี
  assert.equal((a.def ?? 0) + (b.def ?? 0), 1);
  assert.ok(a.def === undefined || b.def === undefined);
  assert.ok(!Object.values(a).includes(0) && !Object.values(b).includes(0), "never shows +0");
});

test("planned points: the next + compares with what is already planned", () => {
  const src = source(10, { jobId: "warrior" });
  assert.deepEqual(asMap(statPreview(src, { str: 1 }, { str: 2 })), { atk: 1 });
  // VIT ที่จัดไว้ 1 แต้ม: แต้มถัดไปเห็นผลของแต้มที่สอง
  const second = asMap(statPreview(src, { vit: 1 }, { vit: 1 }));
  assert.deepEqual(second, expected({ ...src, stats: { ...src.stats, vit: src.stats.vit + 1 } }, { vit: 1 }));
});

test("Iron Heart rank multiplies the HP line the same way the server does", () => {
  const src = source(10, { jobId: "warrior", heart: 3 });
  assert.ok(previewInSync(src));
  assert.deepEqual(asMap(statPreview(src, { vit: 1 })).maxHp, expected(src, { vit: 1 }).maxHp);
});

test("switch off (UPCLASS_COMBAT_STATS off, or Mage/Archer trial): no preview", () => {
  for (const level of [1, 10]) {
    const off = source(level, { jobId: "warrior", live: false });
    assert.equal(off.combat.live, false);
    for (const add of [{ str: 1 }, { vit: 1 }, { int: 1 }]) assert.deepEqual(statPreview(off, add), [], `Lv ${level} ${JSON.stringify(add)}`);
  }
  assert.deepEqual(statPreview(undefined, { str: 1 }), []);
});

test("client numbers out of step with the server (e.g. level not updated yet): show nothing", () => {
  const src = source(10, { jobId: "warrior" });
  assert.deepEqual(statPreview({ ...src, level: 11 }, { str: 1 }), []);
  assert.deepEqual(statPreview({ ...src, combat: { ...src.combat, atk: src.combat.atk + 1 } }, { str: 1 }), []);
  assert.equal(previewInSync({ ...src, skillRanks: { "warrior.heart": 5 } }), false);
});


test("G7.86 all six attributes use the server's final numeric result, including gear and rounding", () => {
  for (const mode of ["level","full"] as const) {
    const s = source(10);
    s.stats = {...s.stats,int:s.stats.int+1,dex:s.stats.dex+1};
    s.gear = {matk:6,bonus:{crit:55}};
    s.combat = progressionCombat(s,mode);
    assert.ok(previewInSync(s));
    const plan = {str:1,agi:2,vit:2,int:2,dex:2,luk:1};
    const lines = asMap(statPreview(s,plan));
    const stats = {...s.stats};
    for(const id of Object.keys(plan) as StatId[]) stats[id] += plan[id];
    const after = progressionCombat({...s,stats},mode);
    assert.equal(lines.atk,3);
    assert.equal(lines.def,2);
    assert.equal(lines.matk,4);
    assert.equal(lines.maxHp,4);
    assert.equal(lines.critPct,0.1);
    for(const l of statPreview(s,plan)) if(l.key!=="carry" && l.key!=="wardCap") assert.ok(Math.abs((s.combat[l.key]??0)+l.delta-(after[l.key]??0))<1e-8);
  }
});
