// (G5.129) ข้อความหน้าสถานะของ Cleric ตรงกับสูตรที่เซิร์ฟเวอร์ใช้ (rules/cleric-stats.ts)
import { test } from "node:test";
import assert from "node:assert/strict";
import { noviceCombat, noviceStats } from "@upclass/shared/rules/novice.ts";
import { byId } from "@upclass/shared/data/cleric-plan.ts";
import { CLERIC_STATS } from "@upclass/shared/rules/cleric-stats.ts";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { combatRows } from "../src/logic/combat-stats-view.ts";
import { previewShort, previewText, statPreview, type PreviewSource } from "../src/logic/stat-preview.ts";
import { emptyPlan } from "../src/logic/stat-plan.ts";
import { detailRows } from "../src/ui/combat-details.ts";

const source = (job: NoviceClass, added = {}): PreviewSource =>
  ({ level: 12, jobId: job, stats: noviceStats(added, job), skillRanks: {}, combat: noviceCombat(12, job, added) }) as PreviewSource;

test("ปุ่ม + ของ VIT บอกเพดานโล่เฉพาะ Cleric และหยุดบอกเมื่อถึงเพดาน", () => {
  const vit = (job: NoviceClass, added = {}) => statPreview(source(job, added), { vit: 1 });
  assert.match(previewText("vit", vit("cleric")), /HP สูงสุด \+4.*เพดานโล่ \+1%/);
  assert.match(previewShort(vit("cleric")), /โล่ \+1%/);
  assert.ok(!vit("mage").some((l) => l.key === "wardCap"));
  assert.ok(!vit("cleric", { vit: 40 }).some((l) => l.key === "wardCap"));
});

test("แถวพลังและกล่องรายละเอียดบอกว่า INT เพิ่มฮีล VIT เพิ่มโล่ DEX เร่งสกิลของ Cleric · Mage ไม่เปลี่ยน", () => {
  const src = source("cleric");
  const rows = Object.fromEntries(combatRows(src.combat, undefined, "cleric").map((r) => [r.id, r.hint]));
  assert.match(rows["stat-matk"]!, /INT \+1 → MATK \+1.*ฮีล/);
  assert.match(rows["stat-maxhp"]!, /เพดานโล่/);
  const by = (job: NoviceClass) => Object.fromEntries(detailRows(source(job), { ...emptyPlan(), vit: 1 }, "mage", 100).rows.map((r) => [r[0], r]));
  const c = by("cleric"), m = by("mage");
  assert.deepEqual(c["เพดานโล่ที่สร้าง"]!.slice(0, 3), ["เพดานโล่ที่สร้าง", "23%", "24%"]);
  assert.match(c["พลังโจมตีเวท"]![3]!, /ฮีล/);
  assert.match(c["ร่ายเวทไว"]![3]!, /ฮีล/);
  assert.equal(m["เพดานโล่ที่สร้าง"], undefined);
  assert.match(m["ร่ายเวทไว"]![3]!, /สกิลเมจ/);
});

test("คำอธิบายเกราะปฐพีบอกเลขเดียวกับสูตร", () => {
  const { wardCap, wardCapPerVit, wardCapMax } = CLERIC_STATS;
  assert.ok(byId.shield.effect.includes(`${wardCap}% ของ HP`) && byId.shield.effect.includes(`แต้มละ ${wardCapPerVit}% (สูงสุด ${wardCapMax}%)`));
});
