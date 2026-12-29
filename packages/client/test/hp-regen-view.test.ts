// (G4.35 · G4.36 แชมป์ ทีม H 27 ธ.ค. 2026) หน้าตัวละครบอกอัตราฟื้นเลือดตรงกับเซิร์ฟเวอร์ · ข้อความคืนแต้มรอจอโหลดปิดก่อน
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { noviceCombat, noviceHpRegen, noviceStats } from "@upclass/shared/rules/novice.ts";
import { zeroStats } from "@upclass/shared/rules/growth.ts";
import { combatRows, hpRegenText } from "../src/logic/combat-stats-view.ts";
import { emptyPlan } from "../src/logic/stat-plan.ts";
import { previewShort, previewText, statPreview, type PreviewSource } from "../src/logic/stat-preview.ts";
import { TH } from "../src/logic/text-th.ts";
import { detailRows } from "../src/ui/combat-details.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const warrior = (vit: number, level = 10): PreviewSource => {
  const added = { ...zeroStats(), vit };
  return { level, jobId: "warrior", stats: noviceStats(added, "warrior"), skillRanks: {}, combat: noviceCombat(level, "warrior", added) };
};

test("G4.36 details sheet: fighting and resting rates, the planned value, and what raises it", () => {
  const p = warrior(6);
  const row = (plan = emptyPlan()) => detailRows(p, plan, "warrior", 60).rows.find((r) => r[0] === "ฟื้นเลือด")!;
  assert.deepEqual(row(), ["ฟื้นเลือด", "1.06/วิ (ตอนพัก 3.18/วิ)", undefined, "ฟื้นระหว่างสู้ด้วย · VIT +1 → +0.04 · เลเวล +1 → +0.03 · พัก = ไม่ตีและไม่โดนตี 5 วินาที"]);
  assert.equal(row({ ...emptyPlan(), vit: 2 })[2], "1.14/วิ");
  assert.equal(row({ ...emptyPlan(), str: 2 })[2], undefined, "STR does not change it");
  // ตัวเลขที่แสดง = สูตรที่เซิร์ฟเวอร์ใช้
  assert.equal(hpRegenText(p.combat.hpRegen!), `${noviceHpRegen(10, 14, false).toFixed(2)}/วิ (ตอนพัก ${noviceHpRegen(10, 14, true).toFixed(2)}/วิ)`);
});

test("G4.36 the + on VIT says it before pressing; the short line stays short; older characters show nothing", () => {
  const lines = statPreview(warrior(6), { vit: 1 });
  assert.match(previewText("vit", lines), /ฟื้นเลือด \+0\.04\/วิ/);
  assert.doesNotMatch(previewShort(lines), /ฟื้น/);
  const hint = (c: Parameters<typeof combatRows>[0]) => combatRows(c).find((r) => r.id === "stat-maxhp")!.hint;
  assert.equal(hint(warrior(6).combat), "VIT +1 → HP สูงสุด +4 · เลเวลขึ้น HP +6 · ฟื้นเลือด 1.06/วิ (ตอนพัก 3.18/วิ)");
  assert.doesNotMatch(hint({ atk: 10, def: 1, matk: 1, mdef: 1, maxHp: 50, critPct: 5, live: true }), /ฟื้นเลือด/);
});

test("G4.35 the refund notice is simple Thai and waits for the loading cover", () => {
  assert.equal(TH.v88.statRefunded, "ปรับสมดุลสเตตัสใหม่ · คืนแต้มทั้งหมดให้ลงใหม่ที่หน้าตัวละคร");
  const hud = src("art/hud/art-hud.ts");
  assert.match(hud, /if \(g\.statsRefunded\) this\.afterLoading = g\.jobId === "assassin" \? TH\.v88\.statRefundedAssassin : TH\.v88\.statRefunded;/);
  assert.match(hud, /if \(this\.afterLoading && !document\.querySelector\(LOADING_COVERS\)\)/);
  assert.match(hud, /LOADING_COVERS = "#arrival, \.map-cover:not\(\[hidden\]\)"/);
  // ตัวเลือกต้องตรงกับจอโหลดจริงสองจอ
  assert.match(src("ui/loading.ts"), /"#arrival"/);
  assert.match(src("ui/map-loading.ts"), /node\("section", "map-cover"/);
});
