// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026) จอสัมผัส: สวิตช์ ผัง HUD คำแนะนำ และความละเอียดภาพ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { touchWanted } from "../src/logic/touch-mode.ts";
import { NO_INSETS, TOUCH_BUTTON, setTouchHud, touchHud, touchInsets, touchZones, type Insets } from "../src/logic/touch-hud.ts";
import { renderScaleOf, TOUCH_PIXELS } from "../src/logic/render-scale.ts";
import { tapWords, tapWordsOf } from "../src/logic/touch-text.ts";
import { TH } from "../src/logic/text-th.ts";
import { CLASS_READY_NOTICE, classPointsReady } from "../src/logic/novice-choice.ts";
import { flowRows } from "../src/ui/touch-flow.ts";
import { stickWidth, touchLayout } from "../src/logic/touch-layout.ts";
import { hudLayout, overlaps, type Box } from "../src/art/hud/v34-layout.ts";

const NOTCH_SIDE: Insets = { t: 0, r: 47, b: 21, l: 47 };
const NOTCH_TOP: Insets = { t: 47, r: 0, b: 34, l: 0 };
const SCREENS: readonly (readonly [string, number, number, Insets])[] = [
  ["นอน 844x390", 844, 390, NO_INSETS],
  ["นอน 844x390 มีรอยบาก", 844, 390, NOTCH_SIDE],
  ["นอน 800x360", 800, 360, NO_INSETS],
  ["นอน 932x430 มีรอยบาก", 932, 430, NOTCH_SIDE],
  ["ตั้ง 390x844", 390, 844, NO_INSETS],
  ["ตั้ง 390x844 มีรอยบาก", 390, 844, NOTCH_TOP],
  ["ตั้ง 360x800", 360, 800, NO_INSETS],
  ["แท็บเล็ตตั้ง 768x1024", 768, 1024, NO_INSETS],
  ["แท็บเล็ตนอน 1024x768", 1024, 768, NO_INSETS],
];

test("สวิตช์จอสัมผัส: ลิงก์สั่งได้ ไม่สั่ง = ดูว่านิ้วเป็นตัวชี้หลักไหม", () => {
  assert.equal(touchWanted("?touch=1", false, 5), true);
  assert.equal(touchWanted("?touch=0", true, 5), false);
  assert.equal(touchWanted("?map=meadow-01", true, 5), true);
  assert.equal(touchWanted("", false, 5), false);
});

test("HUD จอสัมผัส: ทุกกลุ่มอยู่ในจอ ไม่ทับกัน และไม่ลงมุมของแป้นเดินกับปุ่มสกิล", () => {
  for (const [name, w, h, inset] of SCREENS) {
    for (const p of [50, 85, 110]) {
      const t = touchHud(w, h, p, inset);
      const at = `${name} ${p}%`;
      const boxes: Record<string, Box> = { status: t.status, minimap: t.minimap, buttons: t.buttons, quests: t.quests, monster: t.monster, party: t.party, chat: t.chat };
      const zones = touchZones(w, h, inset);
      const names = Object.keys(boxes);
      for (const n of names) {
        const b = boxes[n]!;
        assert.ok(b.w > 0 && b.h >= 0, `${n} ขนาดติดลบ ${at}`);
        assert.ok(b.x >= inset.l && b.y >= inset.t && b.x + b.w <= w - inset.r + 0.5 && b.y + b.h <= h - inset.b + 0.5, `${n} ล้นจอหรือทับรอยบาก ${at} ${JSON.stringify(b)}`);
        for (const z of zones) assert.ok(!overlaps(b, z), `${n} ทับปุ่มเล่น ${at} ${JSON.stringify([b, z])}`);
      }
      for (let i = 0; i < names.length; i++)
        for (let j = i + 1; j < names.length; j++)
          assert.ok(!overlaps(boxes[names[i]!]!, boxes[names[j]!]!), `${names[i]} ทับ ${names[j]} ${at}`);
      const size = (t.buttons.w - (TOUCH_BUTTON.count - 1) * TOUCH_BUTTON.gap) / TOUCH_BUTTON.count;
      assert.ok(size >= 44, `ปุ่มแตะเล็กกว่า 44 px ${at}`);
    }
  }
});

test("ไม่ใช่จอสัมผัส: ผัง HUD จอคอมเท่าเดิม และเปิดแล้วปิดกลับมาค่าเดิม", () => {
  assert.equal(touchInsets(), undefined);
  const before = JSON.stringify(hudLayout(1366, 768, 85));
  setTouchHud(NOTCH_SIDE);
  assert.deepEqual(touchInsets(), NOTCH_SIDE);
  setTouchHud(undefined);
  assert.equal(JSON.stringify(hudLayout(1366, 768, 85)), before);
});

test("ความละเอียดภาพ: จอคอมเท่าเดิม · มือถือ 2 เท่า · แท็บเล็ตไม่เกินเพดาน", () => {
  assert.equal(renderScaleOf(1920, 1080, 1, false), 1);
  assert.equal(renderScaleOf(2560, 1440, 3, false), 2);
  assert.equal(renderScaleOf(844, 390, 3, true), 2);
  const tablet = renderScaleOf(1024, 1366, 2, true);
  assert.ok(tablet >= 1 && tablet < 2 && 1024 * 1366 * tablet * tablet <= TOUCH_PIXELS + 1);
  assert.equal(renderScaleOf(0, 0, 2, true), 2);
});

test("คำแนะนำของจอสัมผัส: ไม่พูดถึงคีย์บอร์ดและเมาส์ · จอคอมคำเดิม", () => {
  const said = [
    tapWordsOf("กด E คุยกับมีนาเพื่อรับเควส"),
    tapWordsOf("เดินเข้าวงแสงที่ประตูทิศเหนือไปทุ่งใบอ่อน แล้วคลิกซ้ายที่สไลม์เพื่อโจมตี"),
    tapWordsOf("คลิกซ้ายที่สไลม์เพื่อโจมตี"),
    tapWordsOf("กด E คุยกับครูบรอน"),
    tapWordsOf(CLASS_READY_NOTICE),
    tapWordsOf(classPointsReady(9)),
    tapWordsOf(TH.hotbar.skillCleared("2")),
  ];
  assert.deepEqual(said, [
    "แตะมีนาเพื่อคุยและรับเควส",
    "เดินเข้าวงแสงที่ประตูทิศเหนือไปทุ่งใบอ่อน แล้วแตะที่สไลม์เพื่อโจมตี",
    "แตะที่สไลม์เพื่อโจมตี",
    "แตะครูเพื่อคุย: บรอน",
    "ถึง Lv.10 แล้ว · ไปคุยกับครูนาเดียที่ลานฝึกในเมือง แล้วเลือกอาชีพแรก",
    "ได้คืน 9 แต้มสกิลแล้ว · แตะ เมนู แล้วเปิดหน้าสกิลเพื่อลงแต้ม",
    "เอาสกิลออกจากช่อง 2 · เปิดหน้าสกิลแล้วแตะวางกลับได้",
  ]);
  // (G15.53) ผังสกิล Archer หน้าต่างสู้อัตโนมัติ กล่องความเห็น
  assert.deepEqual([
    "ลากไอคอนที่เรียนแล้วไปวางช่อง 1–8 ได้", "ลากไอคอนไปช่อง 1–8 แล้วกดเลขช่อง", "ลากไอคอนไปช่อง 1–8 ได้", "พุ่งหลบด้วย Shift", "Shift", "Ctrl+Enter ส่ง · Esc ปิด", "กด K เปิดหน้าต่างสกิล",
  ].map(tapWordsOf), [
    "แตะไอคอน แล้วแตะช่อง 1–8 ได้", "แตะไอคอนแล้วแตะช่อง 1–8", "แตะไอคอนแล้วแตะช่อง 1–8 ได้", "พุ่งหลบด้วยปุ่มพุ่ง", "ปุ่มพุ่ง", "", "แตะ เมนู แล้วเปิดหน้าสกิล",
  ]);
  assert.equal(tapWords("คลิกซ้ายที่สไลม์"), "คลิกซ้ายที่สไลม์");
  assert.match(TH.v88.equipTip, /ดับเบิลคลิก/);
});

test("จัดแถวหน้าต่าง: ชิ้นระดับเดียวกันอยู่แถวเดียวกัน เรียงซ้ายไปขวา บนลงล่าง", () => {
  const rows = flowRows([
    { id: "b", x: 200, y: 12, w: 80, h: 40 },
    { id: "a", x: 10, y: 10, w: 80, h: 40 },
    { id: "c", x: 10, y: 80, w: 300, h: 40 },
  ]);
  assert.deepEqual(rows.map((r) => r.map((i) => i.id)), [["a", "b"], ["c"]]);
});

test("สไตล์มือถือทุกกฎอยู่ใต้คลาสจอสัมผัส จอคอมไม่ถูกแตะ", () => {
  for (const file of ["mobile.css", "touch-entry.css"]) {
    const css = readFileSync(new URL(`../src/ui/${file}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    // คลาสใหม่ที่มีเฉพาะจอสัมผัส (.tch-* .tf-* .touch-* .wmap-pan .chat-touch*) หรืออยู่ใต้ touch-ui/tp-*
    const ok = /^(html)?\.(touch-ui|tp-portrait|tp-landscape|tp-short|tp-narrow|win-open|fold-quests)\b|\.(touch|tch)-|^\.tf-|^\.wmap-pan|^@|^(from|to|\d+%)/;
    const loose: string[] = [];
    for (const m of css.matchAll(/(?:^|[{};])\s*([^{};]+)\{/g)) {
      const parts: string[] = [];
      let depth = 0, cur = "";
      for (const c of m[1]!.trim()) {
        if (c === "(") depth++;
        if (c === ")") depth--;
        if (c === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += c;
      }
      parts.push(cur);
      for (const s of parts) if (!ok.test(s.trim())) loose.push(s.trim());
    }
    assert.deepEqual(loose, [], file);
  }
});

test("ทุกปุ่มของ G2.21 อยู่ในกรอบที่ HUD เว้นไว้", () => {
  for (const [name, w, h, inset] of SCREENS) {
    const zones = touchZones(w, h, inset);
    for (const [id, s] of Object.entries(touchLayout(w, h))) {
      const b: Box = { x: w - inset.r - s.right - s.size / 2, y: h - inset.b - s.bottom - s.size / 2, w: s.size, h: s.size };
      const covered = zones.some((z) => b.x >= z.x - 1 && b.y >= z.y - 1 && b.x + b.w <= z.x + z.w + 1 && b.y + b.h <= z.y + z.h + 1);
      assert.ok(covered, `${id} อยู่นอกกรอบที่เว้น ${name} ${JSON.stringify(b)}`);
    }
    assert.ok(stickWidth(w) <= zones[0]!.w, name);
  }
});
