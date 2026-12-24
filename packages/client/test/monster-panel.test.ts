// (G15.35 แชมป์ 25 ธ.ค.) กรอบมอนบนกลางจอ: ที่วาง ไม่ทับกลุ่ม HUD · โชว์/หาย · บรรทัดผลธาตุ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARCHER_SKILL_ELEMENT, ELEMENTS } from "@upclass/shared/rules/elements.ts";
import { ARCHER_PATHS, archerElement } from "../src/logic/archer-skills.ts";
import { MONSTER_PANEL_IDLE_MS, MONSTER_PANEL_SIZE, MonsterPanelTracker, edgeLine, monsterPanelPlace, noticeTop, type PanelMonster } from "../src/logic/monster-panel.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { elementEdge } from "@upclass/shared/rules/elements.ts";
import { textWidth } from "./font-width.ts";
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

test("ข้อความแจ้งกลางจอเลื่อนลงใต้กรอบเมื่อกรอบเปิด: ตัวแปร --mp-push ตัวเดียว ไม่แก้ art-hud.ts", () => {
  // สูตรขอบบนของแถวข้อความต้องตรงกับ ArtHud.layout
  const hud = readFileSync(new URL("../src/art/hud/art-hud.ts", import.meta.url), "utf8");
  assert.ok(hud.includes("const noticeTop = L.stacked ? L.topY + 340 * L.css : m + (V34.shortcuts.labelY + 14 - V34.shortcuts.anchor.y) * L.canvas;"), "สูตรใน art-hud.ts เปลี่ยน: แก้ noticeTop ใน logic/monster-panel.ts ตาม");
  assert.match(hud, /this\.noticeBox = el\("div", "ahud-notices", this\.noticeLayer\)/);
  assert.match(hud, /this\.noticeLayer = el\("div", "ahud ahud-top", this\.host\)/, "ชั้นข้อความอยู่ในกล่องเดียวกับกรอบ ตัวแปรจึงส่งต่อถึง");
  // HUD ตั้ง transform เอง ไม่ใช้ translate: คุณสมบัติสองตัวจึงไม่ชนกัน
  const assets = readFileSync(new URL("../src/art/hud/assets.ts", import.meta.url), "utf8");
  assert.doesNotMatch(assets, /\.ahud-notices\{[^}]*\btranslate:/);
  const ui = readFileSync(new URL("../src/ui/monster-panel.ts", import.meta.url), "utf8");
  assert.match(ui, /\.ahud-notices\{translate:0 var\(--mp-push,0px\);transition:translate \.2s ease-out\}/, "เลื่อนนุ่ม ไม่กระโดด");
  assert.match(ui, /this\.root\.hidden \? "0px"/, "กรอบหาย = กลับที่เดิม");
  for (const [w, h] of SCREENS)
    for (const pc of PERCENTS) {
      const p = monsterPanelPlace(w, h, pc);
      assert.ok(noticeTop(w, h, pc) + p.noticePush >= p.box.y + p.box.h, `${w}×${h} @${pc}% ข้อความอยู่ใต้กรอบ`);
      assert.ok(p.noticePush < h / 4, `${w}×${h} @${pc}% ไม่ดันลงไกลเกิน`);
    }
});

test("บรรทัดธาตุยาวสุดและชื่อมอนยาวสุด ไม่ถูกตัดในกรอบ 420 (วัดจากฟอนต์ Prompt ของเกม)", () => {
  // .mp-line 13px Prompt 500 · กว้างได้ 420 − ขอบซ้ายขวา 14 × 2 − เส้นกรอบ 2 × 2 = 388 · เผื่อ 16 px สำหรับ kerning
  const room = MONSTER_PANEL_SIZE.w - 28 - 4 - 16;
  const lines = new Set<string>();
  for (const m of ELEMENTS) {
    lines.add(edgeLine("plain", m)).add(edgeLine("element", m)).add(edgeLine("element", m, { edge: "normal" }));
    for (const a of ELEMENTS) { const e = elementEdge(a, m); if (e !== "normal") lines.add(edgeLine("element", m, { edge: e, attack: a })); }
  }
  for (const l of lines) assert.ok(textWidth(l, 13) <= room, `${textWidth(l, 13).toFixed(0)} px > ${room}: ${l}`);
  // หัว: ตรา 22 + ช่อง 7 × 2 + "Lv 42" (14px 600) + ชื่อ (16px 600)
  const lv = textWidth("Lv 42", 14, "Prompt-SemiBold.ttf");
  for (const d of Object.values(MONSTER_TYPES)) assert.ok(22 + 14 + lv + textWidth(d.name, 16, "Prompt-SemiBold.ttf") <= room, d.name);
  // ตัววัดอ่านฟอนต์ได้จริง: ตัวอักษรมีความกว้าง สระบนไม่เพิ่มความกว้าง
  assert.ok(textWidth("ก", 13) > 5);
  assert.equal(textWidth("กิ", 13), textWidth("ก", 13));
});
