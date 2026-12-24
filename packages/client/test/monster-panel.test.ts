// (G15.35 แชมป์ 25 ธ.ค.) กรอบมอนบนกลางจอ: ที่วาง ไม่ทับกลุ่ม HUD · โชว์/หาย · บรรทัดผลธาตุ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARCHER_SKILL_ELEMENT, ELEMENTS } from "@upclass/shared/rules/elements.ts";
import { ARCHER_PATHS, archerElement } from "../src/logic/archer-skills.ts";
import { MONSTER_PANEL_IDLE_MS, MonsterPanelTracker, edgeLine, monsterPanelPlace, type PanelMonster } from "../src/logic/monster-panel.ts";
import { blockRects, overlaps } from "../src/art/hud/v34-layout.ts";
import { HUD_PERCENT } from "../src/art/hud/hud-math.ts";

const SCREENS: [number, number][] = [[1366, 768], [1920, 1080]];
const PERCENTS = Array.from({ length: (HUD_PERCENT.max - HUD_PERCENT.min) / HUD_PERCENT.step + 1 }, (_, i) => HUD_PERCENT.min + i * HUD_PERCENT.step);

test("ที่วาง: ใต้แถวปุ่มลัดบน ไม่ทับกรอบตัวละคร แผนที่ย่อ ปุ่มลัด และแถวล่าง ทั้ง 1366×768 และ 1920×1080 HUD 50–110%", () => {
  for (const [w, h] of SCREENS)
    for (const pc of PERCENTS) {
      const { box, scale } = monsterPanelPlace(w, h, pc);
      const b = blockRects(w, h, pc);
      const at = `${w}×${h} @${pc}%`;
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= w && box.y + box.h <= h, `${at} อยู่ในจอ`);
      assert.ok(box.y >= b.shortcuts.y + b.shortcuts.h, `${at} ใต้แถวปุ่มลัด`);
      for (const k of ["status", "shortcuts", "minimap", "chat", "hotbar", "menu"] as const) assert.ok(!overlaps(box, b[k]), `${at} ไม่ทับ ${k}`);
      assert.ok(box.y + box.h < h / 3, `${at} อยู่ส่วนบนของจอ`);
      assert.ok(scale > 0.3, `${at} ไม่เล็กจนอ่านไม่ได้ (${scale.toFixed(2)})`);
    }
  // 1920 มีที่พอ = กึ่งกลางจอพอดี
  const { box } = monsterPanelPlace(1920, 1080, 85);
  assert.ok(Math.abs(box.x + box.w / 2 - 960) <= 1);
});

const SLIME: PanelMonster = { id: "slime-1", typeId: "slime.leaf", hp: 80, maxHp: 120, mode: "chase", x: 100, y: 100 };
const GOBLIN: PanelMonster = { id: "g-1", typeId: "goblin.rookie", hp: 281, maxHp: 281, mode: "idle", x: 150, y: 100, shield: 30, shieldMax: 60 };
const ME = { x: 0, y: 0 };
const world = (...ms: PanelMonster[]) => (id: string) => ms.find((m) => m.id === id);

test("โชว์เมื่อการตีของเราโดนมอน · ฮิตของคนอื่นไม่เปิดกรอบ", () => {
  const t = new MonsterPanelTracker();
  t.hit({ targetId: "slime-1", targetKind: "monster" }, 0, false);
  assert.equal(t.view(10, world(SLIME), ME, "novice"), undefined);
  t.hit({ targetId: "slime-1", targetKind: "monster" }, 0, true);
  const v = t.view(10, world(SLIME), ME, "novice")!;
  assert.equal(v.name, "สไลม์ใบไม้");
  assert.equal(v.element, "water");
  assert.equal(v.hp, 80);
  assert.equal(v.maxHp, 120);
  assert.ok(Math.abs(v.hpPct - 80 / 120) < 1e-9);
  assert.equal(v.shield, undefined);
  // ตีผู้เล่น (ไม่ใช่มอน) ไม่นับ
  const p = new MonsterPanelTracker();
  p.hit({ targetId: "player-2", targetKind: "player" }, 0, true);
  assert.equal(p.view(1, world(SLIME), ME, "novice"), undefined);
});

test("หายเมื่อมอนตาย เดินห่าง หรือไม่สู้ 5 วินาที · เล็งอยู่ = ยังสู้", () => {
  const dead = new MonsterPanelTracker();
  dead.hit({ targetId: "slime-1", targetKind: "monster" }, 0, true);
  assert.equal(dead.view(1, world({ ...SLIME, mode: "dead" }), ME, "novice"), undefined);
  assert.equal(dead.view(2, world(SLIME), ME, "novice"), undefined, "ตายแล้วไม่กลับมาเอง");
  const gone = new MonsterPanelTracker();
  gone.hit({ targetId: "slime-1", targetKind: "monster" }, 0, true);
  assert.equal(gone.view(1, world(), ME, "novice"), undefined);
  const far = new MonsterPanelTracker();
  far.hit({ targetId: "slime-1", targetKind: "monster" }, 0, true);
  assert.equal(far.view(1, world(SLIME), { x: 2000, y: 100 }, "novice"), undefined);
  const idle = new MonsterPanelTracker();
  idle.hit({ targetId: "slime-1", targetKind: "monster" }, 0, true);
  assert.ok(idle.view(MONSTER_PANEL_IDLE_MS, world(SLIME), ME, "novice"));
  assert.equal(idle.view(MONSTER_PANEL_IDLE_MS + 1, world(SLIME), ME, "novice"), undefined);
  const aim = new MonsterPanelTracker();
  aim.aim("slime-1", 0);
  aim.aim("slime-1", 4000);
  assert.ok(aim.view(8000, world(SLIME), ME, "archer"), "ล็อกเป้าไว้ = ยังโชว์");
  aim.aim(undefined, 8000);
  assert.equal(aim.view(9500, world(SLIME), ME, "archer"), undefined);
});

test("สลับเป้า: กรอบเปลี่ยนเป็นตัวใหม่ทันที ไม่มีช่วงหาย · โล่โชว์เมื่อมี", () => {
  const t = new MonsterPanelTracker();
  const w = world(SLIME, GOBLIN);
  t.hit({ targetId: "slime-1", targetKind: "monster" }, 0, true);
  assert.equal(t.view(1, w, ME, "warrior")!.id, "slime-1");
  t.hit({ targetId: "g-1", targetKind: "monster" }, 2, true);
  const v = t.view(3, w, ME, "warrior")!;
  assert.equal(v.id, "g-1");
  assert.equal(v.level, 8);
  assert.deepEqual(v.shield, { now: 30, max: 60, pct: 0.5 });
});

test("บรรทัดผลธาตุ: Novice/Warrior ไม่มีธาตุ · Archer/Mage ได้เปรียบ เสียเปรียบ ปกติ · บอกว่ามอนแพ้ธาตุอะไร", () => {
  assert.equal(edgeLine("plain", "water"), "ธาตุน้ำ · การตีของคุณไม่มีธาตุ ดาเมจปกติ · แพ้ธาตุพืช");
  assert.equal(edgeLine("element", "water", { edge: "weak", attack: "fire" }), "ธาตุน้ำ · สกิลไฟของคุณเสียเปรียบ ดาเมจ ×0.75 · แพ้ธาตุพืช");
  assert.equal(edgeLine("element", "water", { edge: "strong", attack: "plant" }), "ธาตุน้ำ · สกิลพืชของคุณได้เปรียบ ดาเมจ ×1.5 · แพ้ธาตุพืช");
  assert.equal(edgeLine("element", "plant", { edge: "normal" }), "ธาตุพืช · การตีของคุณได้ดาเมจปกติ · แพ้ธาตุไฟ ลม");
  assert.equal(edgeLine("element", "earth"), "ธาตุดิน · แพ้ธาตุน้ำ พืช");
  assert.equal(edgeLine("plain", "normal"), "ธาตุธรรมดา · การตีของคุณไม่มีธาตุ ดาเมจปกติ · ไม่แพ้ธาตุใด");
});

test("ผลธาตุของสกิลค้างไว้ ลูกธนูปกติที่ตามมาไม่ลบทันที · ผลใหม่ของสกิลแทนที่ได้", () => {
  const t = new MonsterPanelTracker();
  const w = world(SLIME);
  t.hit({ targetId: "slime-1", targetKind: "monster", element: { edge: "weak", attack: "fire" } }, 0, true);
  t.hit({ targetId: "slime-1", targetKind: "monster" }, 500, true);
  assert.equal(t.view(600, w, ME, "archer")!.edge, "weak");
  t.hit({ targetId: "slime-1", targetKind: "monster", element: { edge: "strong", attack: "plant" } }, 700, true);
  assert.equal(t.view(800, w, ME, "archer")!.edge, "strong");
  t.hit({ targetId: "slime-1", targetKind: "monster" }, 5000, true);
  const v = t.view(5001, w, ME, "archer")!;
  assert.equal(v.edge, "normal");
  assert.match(v.line, /ได้ดาเมจปกติ/);
  // Novice ไม่เคยได้ผลธาตุ (เซิร์ฟเวอร์ไม่ส่ง) และบรรทัดไม่ขึ้นกับฮิต
  assert.equal(t.view(5002, w, ME, "novice")!.edge, "normal");
});

test("ธาตุของ Archer ในเซิร์ฟเวอร์ตรงกับตราบนกระดานสกิล", () => {
  for (const path of ARCHER_PATHS) for (const id of path) assert.equal(ARCHER_SKILL_ELEMENT[`archer.${id}`], archerElement(id), id);
});

test("ตราธาตุเดิมของ Codex มีครบทุกธาตุ · ต่อสายใน FieldScene", () => {
  const mark = readFileSync(new URL("../src/art/world/monster-mark.ts", import.meta.url), "utf8");
  for (const e of ELEMENTS) assert.match(mark, new RegExp(`\\b${e}: new URL`), e);
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /this\.monsterTrack\.hit\(e, performance\.now\(\), this\.actionActors\.get\(e\.actionId\) === this\.link\.sessionId\)/);
  assert.match(scene, /this\.updateMonsterPanel\(now, state\)/);
  assert.match(scene, /this\.monsterPanel\?\.destroy\(\)/);
  const ui = readFileSync(new URL("../src/ui/monster-panel.ts", import.meta.url), "utf8");
  assert.match(ui, /pointer-events:none/, "ไม่กินคลิก");
});
