// (G15.35 แชมป์ 25 ธ.ค.) กรอบมอนบนกลางจอ: ที่วาง ไม่ทับกลุ่ม HUD · โชว์/หาย · บรรทัดผลธาตุ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hudLayout } from "../src/art/hud/v34-layout.ts";
import { ARCHER_SKILL_ELEMENT, ELEMENTS, ELEMENT_EDGE_MULTIPLIER, elementMultiplier } from "@upclass/shared/rules/elements.ts";
import { ARCHER_PATHS, archerElement } from "../src/logic/archer-skills.ts";
import { BOSS_PANEL_HOLD_MS, HERO_TOP_PX, NOTICE_ROWS_MAX, noticeRow, MONSTER_PANEL_IDLE_MS, MONSTER_PANEL_SIZE, MonsterPanelTracker, elementRow, elementTip, monsterPanelPlace, noticeTop, resistOf, type PanelMonster } from "../src/logic/monster-panel.ts";
import { LEVEL_GAP_BASE, LEVEL_GAP_STEPS, levelGapColor } from "../src/logic/level-color.ts";
import { monsterNameColor, setMonsterLabelLevel } from "../src/art/world/monster-mark.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { textWidth } from "./font-width.ts";
import { longName } from "../src/ui/monster-panel.ts";
import { FIELD_BOSSES } from "@upclass/shared/data/field-bosses.ts";
import { TH } from "../src/logic/text-th.ts";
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
  aim.hit({ targetId: "slime-1", targetKind: "monster" }, 0, true);
  aim.aim("slime-1", 4000);
  assert.ok(aim.view(8000, world(SLIME), ME, "archer"), "ตีโดนแล้วล็อกเป้าไว้ = ยังโชว์");
  aim.aim(undefined, 8000);
  assert.equal(aim.view(9500, world(SLIME), ME, "archer"), undefined);
});

// (G15.37 เจ้าของสั่ง) เจ้าของยังไม่ได้ตีแต่กรอบขึ้น เพราะ aim() นับการเล็งเป็นการสู้
test("G15.37 กรอบขึ้นเฉพาะหลังการตีของเราโดนมอน: เล็งเฉย ๆ ไม่ขึ้น · มอนตีเราก่อนก็ไม่ขึ้นจนกว่าเราตี", () => {
  const t = new MonsterPanelTracker();
  t.aim("slime-1", 0);
  t.aim("slime-1", 100);
  assert.equal(t.view(200, world(SLIME), ME, "warrior"), undefined, "เล็งอย่างเดียว");
  // มอนตีเรา: เป้าเป็นผู้เล่น · ฮิตของคนอื่นใส่มอน: ไม่ใช่ของเรา
  t.hit({ targetId: "me", targetKind: "player" }, 300, false);
  t.hit({ targetId: "slime-1", targetKind: "monster" }, 300, false);
  assert.equal(t.view(400, world(SLIME), ME, "warrior"), undefined, "ยังไม่ได้ตี");
  t.hit({ targetId: "slime-1", targetKind: "monster" }, 500, true);
  assert.equal(t.view(600, world(SLIME), ME, "warrior")!.id, "slime-1", "ตีโดนแล้วขึ้น");
  // เล็งตัวอื่น (ยังไม่ได้ตี) ไม่เปลี่ยนกรอบ และไม่ยืดเวลาให้ตัวเดิม
  t.aim("g-1", 4000);
  assert.equal(t.view(4100, world(SLIME, GOBLIN), ME, "warrior")!.id, "slime-1");
  assert.equal(t.view(500 + MONSTER_PANEL_IDLE_MS + 1, world(SLIME, GOBLIN), ME, "warrior"), undefined);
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

test("G12.35 สู้บอสอยู่ มอนเล็กที่โดนลูกหลงไม่แย่งกรอบ · เลิกตีบอสหรือบอสล้มแล้วสลับได้ตามเดิม", () => {
  const boss: PanelMonster = { ...SLIME, id: "boss-1", typeId: FIELD_BOSSES[0]!.type.typeId, hp: 900, maxHp: 1000 };
  const t = new MonsterPanelTracker();
  t.hit({ targetId: "boss-1", targetKind: "monster" }, 0, true, true);
  t.hit({ targetId: "g-1", targetKind: "monster" }, 1, true);
  assert.equal(t.view(2, world(boss, GOBLIN), ME, "cleric")!.id, "boss-1");
  // ไม่ได้ตีบอสครบเวลา = กำลังสู้ตัวเล็กจริง
  t.hit({ targetId: "g-1", targetKind: "monster" }, BOSS_PANEL_HOLD_MS, true);
  assert.equal(t.view(BOSS_PANEL_HOLD_MS + 1, world(boss, GOBLIN), ME, "cleric")!.id, "g-1");
  // ตีบอสอีกครั้ง กรอบกลับมาที่บอสทันที
  t.hit({ targetId: "boss-1", targetKind: "monster" }, 5000, true, true);
  assert.equal(t.view(5001, world(boss, GOBLIN), ME, "cleric")!.id, "boss-1");
  // บอสล้ม: ตัวถัดไปขึ้นได้เลย
  assert.equal(t.view(5002, world({ ...boss, hp: 0, mode: "dead" }, GOBLIN), ME, "cleric"), undefined);
  t.hit({ targetId: "g-1", targetKind: "monster" }, 5003, true);
  assert.equal(t.view(5004, world(GOBLIN), ME, "cleric")!.id, "g-1");
});

test("G12.35 มือถือ: ตัวเลขเลือดบอสอยู่เหนือเส้นโล่ · ชื่อบอสทุกตัวใช้แถวลูกศร ชื่อจึงไม่ถูกตัด", () => {
  const css = readFileSync(new URL("../src/ui/mobile.css", import.meta.url), "utf8");
  const z = (cls: string) => Number(new RegExp(`\\.touch-ui \\.${cls}\\{[^}]*z-index:(\\d+)`).exec(css)?.[1] ?? 0);
  assert.ok(z("mp-num") > z("mp-sh"), `${z("mp-num")} > ${z("mp-sh")}`);
  // ชื่อสั้นพอดีแถว (ไม่นับสระบนล่างและวรรณยุกต์) ไม่ต้องใช้แถวลูกศร
  const width = (name: string) => [...name].filter((c) => !/\p{M}/u.test(c)).length;
  for (const b of FIELD_BOSSES) assert.ok(longName(b.type.name) || width(b.type.name) <= 12, b.type.name);
  assert.ok(FIELD_BOSSES.some((b) => longName(b.type.name)));
  assert.ok(!longName("กอบลินฝึกหัด"));
  assert.match(css, /\.mpanel\[data-long\] \.mp-w\{font-size:0\}/);
});

test("G15.37 แถวธาตุเป็นสัญลักษณ์: มอนแพ้/ต้านธาตุอะไร ตัวคูณจริงจาก ELEMENT_EDGE_MULTIPLIER · Novice/Warrior ก็เห็น", () => {
  for (const m of ELEMENTS) {
    const r = elementRow(m);
    assert.equal(r.monster, m);
    assert.deepEqual(r.weak, ELEMENTS.filter((a) => elementMultiplier(a, m) > 1), m);
    assert.deepEqual(r.resist, ELEMENTS.filter((a) => elementMultiplier(a, m) < 1), m);
    assert.equal(r.strongX, ELEMENT_EDGE_MULTIPLIER.strong);
    assert.equal(r.weakX, ELEMENT_EDGE_MULTIPLIER.weak);
    // ทุกตัวที่แพ้ตีได้ ×strong · ทุกตัวที่ต้านตีได้ ×weak (ตารางไม่มีค่าอื่น)
    for (const e of r.weak) assert.equal(elementMultiplier(e, m), r.strongX);
    for (const e of r.resist) assert.equal(elementMultiplier(e, m), r.weakX);
  }
  assert.deepEqual(elementRow("water").weak, ["plant"]);
  assert.deepEqual(resistOf("water"), ["fire", "water"]);
  assert.deepEqual(elementRow("normal"), { monster: "normal", weak: [], resist: [], strongX: 1.5, weakX: 0.75 });
  // ชี้เมาส์: คำอธิบายเต็ม
  assert.equal(elementTip("plain", "water"), "มอนธาตุน้ำ · แพ้ธาตุพืช ดาเมจ ×1.5 · ต้านธาตุไฟ น้ำ ดาเมจ ×0.75 · การตีของคุณไม่มีธาตุ ดาเมจปกติ");
  assert.equal(elementTip("element", "water", { edge: "weak", attack: "fire" }), "มอนธาตุน้ำ · แพ้ธาตุพืช ดาเมจ ×1.5 · ต้านธาตุไฟ น้ำ ดาเมจ ×0.75 · สกิลไฟของคุณเสียเปรียบ ดาเมจ ×0.75");
  assert.equal(elementTip("element", "water", { edge: "strong", attack: "plant" }).endsWith("สกิลพืชของคุณได้เปรียบ ดาเมจ ×1.5"), true);
  assert.equal(elementTip("element", "plant", { edge: "normal" }).endsWith("การตีของคุณได้ดาเมจปกติ"), true);
  assert.equal(elementTip("element", "earth"), "มอนธาตุดิน · แพ้ธาตุน้ำ พืช ดาเมจ ×1.5 · ต้านธาตุดิน ลม ดาเมจ ×0.75");
  assert.equal(elementTip("plain", "normal"), "มอนธาตุธรรมดา · ไม่แพ้และไม่ต้านธาตุใด · การตีของคุณไม่มีธาตุ ดาเมจปกติ");
  // ตัวเลขไม่ได้พิมพ์เอง: ทุกตัวคูณในโค้ดกรอบมาจากตาราง
  for (const file of ["../src/logic/monster-panel.ts", "../src/ui/monster-panel.ts"]) {
    // โค้ดจริง (ไม่นับหมายเหตุ)
    const src = readFileSync(new URL(file, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(src, /×\s*(1\.5|0\.75)|\b(1\.5|0\.75)\b/, file);
  }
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
  assert.match(v.tip, /ได้ดาเมจปกติ/);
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
  assert.match(scene, /this\.monsterTrack\.hit\(e, performance\.now\(\), this\.actionActors\.get\(e\.actionId\) === this\.link\.sessionId, isFieldBoss\(/);
  assert.match(scene, /this\.updateMonsterPanel\(now, state\)/);
  assert.match(scene, /this\.monsterPanel\?\.destroy\(\)/);
  const ui = readFileSync(new URL("../src/ui/monster-panel.ts", import.meta.url), "utf8");
  assert.match(ui, /\.mpanel\{position:absolute[^\n]*pointer-events:none/, "กรอบไม่กินคลิก");
  // (G15.37) แถวธาตุเท่านั้นรับเมาส์ (ชี้ดูคำอธิบาย) · กดแล้วไม่ไปถึงเกม
  assert.match(ui, /\.mp-row\{[^}]*pointer-events:auto;cursor:help/);
  assert.match(ui, /this\.row\.addEventListener\("mousedown", \(e\) => \{\r?\n      e\.preventDefault\(\);\r?\n      e\.stopPropagation\(\);/);
  assert.match(ui, /this\.row\.title = v\.tip;/);
  assert.match(ui, /img\.src = elementArt\[e\];/, "ไอคอนธาตุเดิมบนป้ายชื่อมอน");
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

test("G15.37 กรอบเล็กลง ~60% ของ 420×96 · ชื่อมอนยาวสุดและแถวธาตุยาวสุดไม่ถูกตัด (วัดจากฟอนต์ Prompt ของเกม)", () => {
  const area = (MONSTER_PANEL_SIZE.w * MONSTER_PANEL_SIZE.h) / (420 * 96);
  assert.ok(area >= 0.55 && area <= 0.65, area.toFixed(3));
  // ด้านในกว้าง: 300 − ขอบซ้ายขวา 10 × 2 − เส้นกรอบ 2 × 2 · เผื่อ 8 px สำหรับ kerning
  const room = MONSTER_PANEL_SIZE.w - 20 - 4 - 8;
  // แถว: [มอน 18 + 2] ช่อง 4 · กลุ่ม = คำ + ไอคอน 16 ห่าง 2 + ตัวคูณ (600) · ตัวคั่น · (12px)
  const group = (word: string, n: number, times: number) => textWidth(word, 12) + n * (16 + 2) + 2 + 1 + textWidth(`×${times}`, 12, "Prompt-SemiBold.ttf");
  for (const m of ELEMENTS) {
    const r = elementRow(m);
    let w = 20;
    if (r.weak.length) w += 4 + group("แพ้", r.weak.length, r.strongX);
    if (r.weak.length && r.resist.length) w += 4 + textWidth("·", 12);
    if (r.resist.length) w += 4 + group("ต้าน", r.resist.length, r.weakX);
    if (!r.weak.length && !r.resist.length) w += 4 + textWidth("ไม่แพ้ ไม่ต้านธาตุใด", 12);
    assert.ok(w <= room, `${m}: ${w.toFixed(0)} > ${room}`);
  }
  // หัว: ชื่อ (14px 600) ช่อง 6 "Lv 42" (12px 600)
  const lv = textWidth("Lv 42", 12, "Prompt-SemiBold.ttf");
  for (const d of Object.values(MONSTER_TYPES)) assert.ok(textWidth(d.name, 14, "Prompt-SemiBold.ttf") + 6 + lv <= room, d.name);
  // ความสูง: แถว 20 14 (โล่ 4) 20 ช่อง 3 × 3 + ขอบบนล่าง 4 + 5 + เส้นกรอบ 2 × 2 ≤ 80
  assert.ok(20 + 14 + 4 + 20 + 9 + 9 + 4 <= MONSTER_PANEL_SIZE.h);
  const ui = readFileSync(new URL("../src/ui/monster-panel.ts", import.meta.url), "utf8");
  assert.match(ui, /padding:4px 10px 5px;display:grid;grid-template-rows:20px 14px auto 20px;row-gap:3px/);
  // ตัววัดอ่านฟอนต์ได้จริง: ตัวอักษรมีความกว้าง สระบนไม่เพิ่มความกว้าง
  assert.ok(textWidth("ก", 13) > 5);
  assert.equal(textWidth("กิ", 13), textWidth("ก", 13));
});

test("G4.45 เลเวลห่างจนได้ไม่เต็ม: กรอบมอนบอก EXP และของ ตรงกับตารางเซิร์ฟเวอร์ · ได้เต็มไม่ขึ้น · ไม่ทับเลข HP", () => {
  const at = (mine: number | undefined, level: number) => {
    const t = new MonsterPanelTracker();
    t.hit({ targetId: "slime-1", targetKind: "monster" }, 0, true);
    return t.view(10, world({ ...SLIME, level }), ME, "novice", mine)?.gap;
  };
  assert.equal(at(10, 10), undefined);
  assert.equal(at(10, 6), undefined, "ต่ำกว่า 4 ยังเต็ม");
  assert.equal(at(undefined, 1), undefined, "ยังไม่รู้เลเวลเรา ไม่เดา");
  assert.deepEqual(at(20, 12), { exp: 40, drop: 100 });
  assert.deepEqual(at(30, 18), { exp: 10, drop: 70 });
  assert.deepEqual(at(30, 15), { exp: 0, drop: 50 });
  assert.deepEqual(at(50, 1), { exp: 0, drop: 30 });
  assert.deepEqual(at(5, 25), { exp: 10, drop: 100 });
  // แถบ HP กว้าง 300 − ขอบ 20 − เส้นกรอบ 4 − เส้นแถบ 2 · เลข HP ชิดซ้าย 6 เมื่อมีข้อความนี้ ข้อความชิดขวา 5
  const bar = MONSTER_PANEL_SIZE.w - 26;
  const wide = textWidth(TH.r8.gapExp(10) + TH.r8.gapDrop(50), 10, "Prompt-SemiBold.ttf");
  for (const hp of [138, 9_999, 210_000]) {
    const num = `${hp.toLocaleString("th-TH")} / ${hp.toLocaleString("th-TH")}`;
    assert.ok(bar - 6 - textWidth(num, 11, "Prompt-SemiBold.ttf") - 5 - wide >= 6, `${num} เหลือที่ไม่พอ`);
  }
});

/** ความต่างแสงแบบ WCAG ระหว่างสองสี #rrggbb */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}

// (G15.38 เจ้าของสั่ง) ถึง +2 ขาว · +3–4 เหลือง · +5–7 ส้ม · +8 ขึ้นไปแดง
test("G15.38 สีชื่อมอนตามเลเวลห่างจากเรา · เก็บที่เดียว · อ่านออกบนขอบป้ายและพื้นกรอบ · กรอบใช้ด้วย", () => {
  const at = (gap: number) => levelGapColor(10 + gap, 10);
  for (const g of [-20, -1, 0, 1, 2]) assert.equal(at(g), LEVEL_GAP_BASE, `+${g}`);
  for (const g of [3, 4]) assert.equal(at(g), "#ffe066", `+${g}`);
  for (const g of [5, 6, 7]) assert.equal(at(g), "#ff9a3c", `+${g}`);
  for (const g of [8, 9, 30]) assert.equal(at(g), "#ff5b4f", `+${g}`);
  assert.equal(levelGapColor(20, undefined), LEVEL_GAP_BASE, "ยังไม่รู้เลเวลเรา");
  assert.equal(levelGapColor(undefined, 5), LEVEL_GAP_BASE);
  assert.deepEqual(LEVEL_GAP_STEPS.map((s) => s.from), [8, 5, 3], "เรียงจากมากไปน้อย");
  for (const c of [LEVEL_GAP_BASE, ...LEVEL_GAP_STEPS.map((s) => s.color)])
    for (const bg of ["#302128", "#102b2d"]) assert.ok(contrast(c, bg) >= 4.5, `${c} บน ${bg}: ${contrast(c, bg).toFixed(2)}`);
  // กรอบ: เลเวลอัปแล้วสีเปลี่ยนทันที (view อ่านเลเวลเราทุกเฟรม)
  const t = new MonsterPanelTracker();
  t.hit({ targetId: "g-1", targetKind: "monster" }, 0, true);
  // ก๊อบลินฝึกหัด Lv 8: เรา Lv 0 ห่าง 8 แดง · Lv 3 ห่าง 5 ส้ม · Lv 5 ห่าง 3 เหลือง · Lv 6 ห่าง 2 ขาว
  assert.deepEqual([0, 3, 5, 6].map((lv) => t.view(1, world(GOBLIN), ME, "novice", lv)!.nameColor), ["#ff5b4f", "#ff9a3c", "#ffe066", LEVEL_GAP_BASE]);
  assert.equal(t.view(1, world(GOBLIN), ME, "novice")!.nameColor, LEVEL_GAP_BASE, "ไม่รู้เลเวลเรา = ขาว");
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /const myLevel = state\?\.players\?\.get\(this\.link\.sessionId\)\?\.level;\r?\n    setMonsterLabelLevel\(myLevel\);\r?\n    panel\.update\(state \? this\.monsterTrack\.view\(t, \(id\) => state\.monsters\.get\(id\), this\.selfPos\(\), this\.growthJob, myLevel\) : undefined\);/);
  const ui = readFileSync(new URL("../src/ui/monster-panel.ts", import.meta.url), "utf8");
  assert.match(ui, /this\.root\.style\.setProperty\("--mp-name", v\.nameColor\);/);
  assert.match(ui, /\.mp-head\{[^}]*color:var\(--mp-name,#fffaf0\)\}/, "ชื่อและเลเวลในกรอบใช้สีเดียวกัน");
  // ป้ายชื่อในโลก: สีจากที่เดียวกัน · เลเวลจริงของตัวนั้นก่อนเลเวลในตาราง (G6.77)
  setMonsterLabelLevel(0);
  assert.equal(monsterNameColor("goblin.rookie"), "#ff5b4f");
  assert.equal(monsterNameColor("goblin.rookie", 3), "#ffe066", "ตัวนี้ Lv 3 จริง");
  setMonsterLabelLevel(6);
  assert.equal(monsterNameColor("goblin.rookie"), LEVEL_GAP_BASE, "เลเวลอัปแล้วเปลี่ยนทันที");
  setMonsterLabelLevel(undefined);
  assert.equal(monsterNameColor("goblin.rookie"), LEVEL_GAP_BASE);
});

// (G15.38 หัวหน้าสั่ง) ขอบของแต่ละขั้นสี และป้ายชื่อในโลกใช้สีเดียวกัน
test("G15.38 ขอบขั้นสี: +2 ขาว/+3 เหลือง · +4 เหลือง/+5 ส้ม · +7 ส้ม/+8 แดง · มอนเลเวลต่ำกว่าเรา = ขาว", () => {
  const WHITE = LEVEL_GAP_BASE, YELLOW = "#ffe066", ORANGE = "#ff9a3c", RED = "#ff5b4f";
  const me = 20;
  const edges: [number, string][] = [[2, WHITE], [3, YELLOW], [4, YELLOW], [5, ORANGE], [7, ORANGE], [8, RED], [-1, WHITE], [-15, WHITE], [0, WHITE]];
  for (const [gap, color] of edges) assert.equal(levelGapColor(me + gap, me), color, `+${gap}`);
  // ป้ายในโลก: เลเวลเราจากฉาก · เลเวลอัปข้ามขอบ = สีเปลี่ยนทันที
  setMonsterLabelLevel(5);
  assert.equal(monsterNameColor("goblin.rookie", 13), RED, "+8");
  setMonsterLabelLevel(6);
  assert.equal(monsterNameColor("goblin.rookie", 13), ORANGE, "+7 หลังเลเวลอัป");
  setMonsterLabelLevel(undefined);
});

test("G15.38 world.ts ส่งสีเป็นอาร์กิวเมนต์ของ v34Text อย่างเดียว · ป้ายวาดสดทุกเฟรม (ไม่มีภาพแคช) จึงเปลี่ยนเฟรมถัดไปหลังเลเวลอัป", () => {
  const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(world, /import \{ drawElement, monsterCaption, monsterLevelCaption, monsterNameColor \} from "\.\/monster-mark\.ts";/);
  // (G15.40) ป้ายเต็มและป้ายสั้น "Lv. N" ใช้สีเดียวกันจาก monsterNameColor ส่งเป็นอาร์กิวเมนต์ของ v34Text
  assert.match(world, /const color = monsterNameColor\(m\.typeId, m\.level\);/);
  assert.match(world, /v34Text\(ctx, caption, m\.x \+ offset, at, size, \(selected \? 4 : 3\) \/ UNIT, color\);/);
  assert.match(world, /v34Text\(ctx, caption, m\.x, at, size, \(selected \? 4 : 3\) \/ UNIT, color\);/);
  // ป้ายวาดลงแคนวาสของเฟรมโดยตรงในลูปมอน (ไม่มีภาพป้ายเก็บไว้ที่ต้องใส่สีในคีย์ · แคชแค่ความกว้างข้อความ)
  assert.match(world, /for \(const \[id, m\] of shown\) \{\n        const place = this\.labelPlaces\.get\(id\);\n        if \(place\?\.mode !== "hidden"\) this\.drawMonsterLabel\(ctx, m, now, lowered\.has\(m\), place\?\.mode \?\? "full", place\?\.y\);/);
  assert.doesNotMatch(world, /labelCache|labelKey/);
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /import \{ setMonsterLabelLevel \} from "\.\.\/art\/world\/monster-mark\.ts";/);
});

// (ตรวจจอ 1366×768 แชมป์ 25 ธ.ค. 2026) ข้อความ 3 แถวที่ถูกดันลงใต้กรอบเคยทับตัวเราและการต่อสู้กลางจอ
test("G15.37 ข้อความแจ้งใต้กรอบแสดงเฉพาะแถวใหม่สุดที่ไม่ทับชื่อตัวเรา · จอเล็ก 1 แถว · กรอบหายแสดงครบ", () => {
  assert.equal(monsterPanelPlace(1366, 768, 85).noticeRows, 1);
  assert.equal(monsterPanelPlace(1920, 1080, 85).noticeRows, 4);
  assert.equal(monsterPanelPlace(2560, 1440, 85).noticeRows, NOTICE_ROWS_MAX);
  for (const [w, h] of [...SCREENS, [1366, 768], [1280, 720], [2560, 1440]] as const)
    for (const pc of PERCENTS) {
      const p = monsterPanelPlace(w, h, pc);
      assert.ok(p.noticeRows >= 1 && p.noticeRows <= NOTICE_ROWS_MAX, `${w}×${h} @${pc}%`);
      // แถวสุดท้ายที่แสดงจบเหนือชื่อตัวเรา (กลางจอ − HERO_TOP_PX) ยกเว้นจอที่ไม่พอแม้แถวเดียว
      const L = hudLayout(w, h, pc), row = noticeRow(L.css);
      const bottom = noticeTop(w, h, pc) + p.noticePush + p.noticeRows * row.h + (p.noticeRows - 1) * row.gap;
      if (p.noticeRows > 1) assert.ok(bottom <= h / 2 - HERO_TOP_PX + 0.01, `${w}×${h} @${pc}% ${bottom}`);
      if (p.noticeRows < NOTICE_ROWS_MAX) assert.ok(bottom + row.gap + row.h > h / 2 - HERO_TOP_PX, `${w}×${h} @${pc}% ใส่ได้อีกแถว`);
    }
  // ขนาดแถวตรงกับ CSS ของ HUD และจำนวนมากสุดเท่า MAX_NOTICES
  const assets = readFileSync(new URL("../src/art/hud/assets.ts", import.meta.url), "utf8");
  assert.match(assets, /\.ahud-notices\{[^}]*gap:calc\(7px\*var\(--t\)\)/);
  assert.match(assets, /\.ahud-notice\{padding:calc\(5px\*var\(--t\)\) [^;]*;[^}]*border:2px solid[^}]*font-size:calc\(17px\*var\(--t\)\);line-height:1\.5/);
  assert.match(readFileSync(new URL("../src/art/hud/art-hud.ts", import.meta.url), "utf8"), new RegExp(`const MAX_NOTICES = ${NOTICE_ROWS_MAX};`));
  // ซ่อนแถวเก่า (ใหม่สุดต่อท้าย) ขณะกรอบเปิด · กรอบหายหรือพอครบ = ไม่มีป้าย
  const ui = readFileSync(new URL("../src/ui/monster-panel.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(ui, /\[data-mp-rows="\$\{i \+ 1\}"\] \.ahud-notice:nth-last-child\(n\+\$\{i \+ 2\}\)\{display:none\}/);
  assert.match(ui, /const rows = this\.root\.hidden \|\| this\.rows >= NOTICE_ROWS_MAX \? "" : String\(this\.rows\);/);
  assert.match(ui, /if \(rows\) parent\?\.setAttribute\("data-mp-rows", rows\);\n    else parent\?\.removeAttribute\("data-mp-rows"\);/);
  assert.match(readFileSync(new URL("../src/art/hud/art-hud.ts", import.meta.url), "utf8"), /const node = el\("div", `ahud-notice \$\{tone\}`, this\.noticeBox\);/, "ข้อความใหม่ต่อท้ายกล่อง");
});
