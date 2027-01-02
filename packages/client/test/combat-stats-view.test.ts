import { test } from "node:test";
import assert from "node:assert/strict";
import { combatIcons } from "../src/art/ui/v109-art.ts";
import { noviceCombat } from "@upclass/shared/rules/novice.ts";
import { COMBAT_OFF_HINT, COMBAT_ROW_IDS, combatRows } from "../src/logic/combat-stats-view.ts";

const view = (live: boolean) => ({ atk: 1234, def: 13, matk: 10, mdef: 13, maxHp: 110, critPct: 5, live });
const byId = (rows: ReturnType<typeof combatRows>) => Object.fromEntries(rows.map((r) => [r.id, r]));

test("แถวพลังต่อสู้เรียงเดียวกับไอคอน V109 และมีชื่อไทยทุกแถว", () => {
  assert.deepEqual([...COMBAT_ROW_IDS], [...combatIcons]);
  for (const r of combatRows(undefined)) assert.ok(r.label.length > 0, r.id);
});

test("ยังไม่มีข้อมูลเติบโต = — ทุกแถว ยกเว้น HP สูงสุดจากแถบตัวละคร", () => {
  const rows = byId(combatRows(undefined, 100));
  for (const id of COMBAT_ROW_IDS) assert.equal(rows[id]!.value, id === "stat-maxhp" ? "100" : "—", id);
  assert.equal(byId(combatRows(undefined))["stat-maxhp"]!.value, "—");
});

test("มีค่าจากเซิร์ฟเวอร์: ตัวเลขขึ้น · คั่นหลักพัน · คริเป็น % · HIT ASPD ยังไม่มีระบบ", () => {
  const rows = byId(combatRows(view(true), 2500));
  assert.equal(rows["stat-atk"]!.value, "1,234");
  assert.equal(rows["stat-def"]!.value, "13");
  assert.equal(rows["stat-matk"]!.value, "10");
  assert.equal(rows["stat-crit"]!.value, "5%");
  assert.equal(rows["stat-hit"]!.value, "—");
  assert.equal(rows["stat-aspd"]!.value, "—");
  assert.equal(rows["stat-maxhp"]!.value, "2,500", "HP จากแถบตัวละครมาก่อน");
  assert.equal(byId(combatRows(view(true)))["stat-maxhp"]!.value, "110", "ไม่มีแถบ = ใช้ค่าจาก growth");
});

test("สวิตช์ปิด: คำอธิบายบอกว่าแต้มสเตตัสยังไม่มีผล · เปิด: บอกแต้มที่เพิ่มค่านั้น", () => {
  const off = byId(combatRows(view(false)));
  for (const id of ["stat-atk", "stat-def", "stat-matk", "stat-maxhp"] as const) assert.equal(off[id]!.hint, COMBAT_OFF_HINT, id);
  const on = byId(combatRows(view(true)));
  assert.match(on["stat-atk"]!.hint, /STR/);
  assert.match(on["stat-def"]!.hint, /VIT/);
  assert.match(on["stat-matk"]!.hint, /INT/);
  assert.match(on["stat-maxhp"]!.hint, /VIT/);
  assert.equal(byId(combatRows(undefined))["stat-atk"]!.hint, "");
});

test("(G4.32) เกมออนไลน์ (Novice): ช่องที่เคยว่างเป็นเจาะเกราะ · โจมตี Archer มีครึ่งแต้ม · คำอธิบายบอกพลังที่อาชีพใช้จริง", () => {
  const archer = byId(combatRows(noviceCombat(10, "archer", { str: 1, dex: 10 }), 100, "archer"));
  assert.deepEqual([archer["stat-hit"]!.label, archer["stat-hit"]!.value], ["เจาะเกราะ", `${noviceCombat(10, "archer", { dex: 10 }).penetrationPct}%`]);
  assert.match(archer["stat-atk"]!.value, /\.5$/);
  assert.match(archer["stat-atk"]!.hint, /DEX \+1 → \+1 · STR \+1 → \+0\.5/);
  assert.match(byId(combatRows(noviceCombat(10, "archer", { str: 2 }), 100, "archer"))["stat-atk"]!.value, /^\d+$/);
  const mage = byId(combatRows(noviceCombat(10, "mage", {}), 100, "mage"));
  assert.match(mage["stat-atk"]!.hint, /ใช้กับโจมตีปกติเท่านั้น.*สกิลใช้ MATK/); // (G4.59)
  assert.doesNotMatch(mage["stat-matk"]!.hint, /ไม่มีผล/);
  assert.match(byId(combatRows(noviceCombat(10, "warrior", {}), 100, "warrior"))["stat-matk"]!.hint, /ไม่มีผล/);
  // (G4.53) อาชีพเวทเห็นเจาะเกราะเวทในช่องเดียวกัน
  for (const job of ["mage", "cleric"] as const) {
    const c = noviceCombat(10, job, { int: 10, dex: 2 }), row = byId(combatRows(c, 100, job))["stat-hit"]!;
    assert.deepEqual([row.label, row.value], ["เจาะเกราะเวท", `${c.magicPenetrationPct}%`], job);
    assert.match(row.hint, /DEX \+1 → \+0\.5% · INT \+1 → \+0\.2% \(สูงสุด 50%\)/);
  }
  assert.equal(byId(combatRows(view(true)))["stat-hit"]!.label, "ความแม่นยำ", "โหมดเดิมไม่เปลี่ยน");
});
