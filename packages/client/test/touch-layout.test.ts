// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026) จอสัมผัส: สวิตช์ ผัง HUD คำแนะนำ และความละเอียดภาพ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { touchWanted } from "../src/logic/touch-mode.ts";
import { ACTION_ZONE, fullSpot, menuPlace, noteBeside, NO_INSETS, STICK_ZONE as STICK_CORNER, TOUCH_BUTTON, TOUCH_LOOT, TOUCH_ROW, clearPlay, setTouchHud, touchHud, touchInsets, touchZones, type Insets } from "../src/logic/touch-hud.ts";
import { monsterPanelPlace } from "../src/logic/monster-panel.ts";
import { partyFramePlace } from "../src/logic/party.ts";
import { countsUnread, unreadText } from "../src/logic/chat-unread.ts";
import { phoneRuns, questSays } from "../src/logic/touch-notes.ts";
import type { ChatLine } from "../src/view/renderer.ts";
import { renderScaleOf, TOUCH_PIXELS } from "../src/logic/render-scale.ts";
import { tapWords, tapWordsOf } from "../src/logic/touch-text.ts";
import { TH } from "../src/logic/text-th.ts";
import { CLASS_READY_NOTICE, classPointsReady, classStatsReady } from "../src/logic/novice-choice.ts";
import { flowRows } from "../src/ui/touch-flow.ts";
import { STICK_BASE, STICK_ZONE, stickWidth, TOUCH_MIN, TOUCH_SPACE, touchLayout } from "../src/logic/touch-layout.ts";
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
  // (G15.56) มือถือเจ้าของ และจอเตี้ยเพราะแถบเบราว์เซอร์
  ["ตั้ง 393x676", 393, 676, NO_INSETS],
  ["ตั้ง 393x676 มีรอยบาก", 393, 676, NOTCH_TOP],
  ["ตั้ง 360x640", 360, 640, NO_INSETS],
  ["ตั้ง 360x640 มีรอยบาก", 360, 640, NOTCH_TOP],
  ["แท็บเล็ตตั้ง 768x1024 มีรอยบาก", 768, 1024, NOTCH_TOP],
  ["นอน 740x330", 740, 330, NO_INSETS],
  ["นอน 740x330 มีรอยบาก", 740, 330, NOTCH_SIDE],
  ["แท็บเล็ตนอน 1024x768 มีรอยบาก", 1024, 768, NOTCH_SIDE],
];

test("สวิตช์จอสัมผัส: ลิงก์สั่งได้ ไม่สั่ง = ดูว่านิ้วเป็นตัวชี้หลักไหม", () => {
  assert.equal(touchWanted("?touch=1", false, 5), true);
  assert.equal(touchWanted("?touch=0", true, 5), false);
  assert.equal(touchWanted("?map=meadow-01", true, 5), true);
  assert.equal(touchWanted("", false, 5), false);
});

/** ทุกจอ ทุกขนาด HUD มีและไม่มีปุ่มเต็มจอ (iPhone ไม่มี) */
function eachHud(run: (t: ReturnType<typeof touchHud>, at: string, w: number, h: number, inset: Insets, full: boolean) => void): void {
  for (const [name, w, h, inset] of SCREENS)
    for (const p of [50, 85, 110])
      for (const full of [true, false]) run(touchHud(w, h, p, inset, full), `${name} ${p}%${full ? "" : " ไม่มีปุ่มเต็มจอ"}`, w, h, inset, full);
}

test("G15.56 HUD จอสัมผัส: ไม่มีกลุ่มใดทับกัน ทับมุมปุ่ม ทับมุมแป้นเดิน หรือลงกลางจอ ทั้งตอนปกติและตอนสู้", () => {
  eachHud((t, at, w, h, inset, full) => {
    const always: Record<string, Box> = {
      status: t.status, minimap: t.minimap, buttons: t.buttons, toggle: t.toggle, chat: t.chat, party: t.party, buffs: t.buffs, loot: t.loot, beta: t.beta,
    };
    const fight: Record<string, Box> = { ...always, monster: t.monster, notes: t.notesFight };
    // จอเตี้ยมีรอยบาก: แถบมอนใช้ที่ของกล่องเควส (questsFight = 0)
    if (t.questsFight > 0) fight.quests = { ...t.quests, h: t.questsFight };
    const zones = touchZones(w, h, inset, full);
    const clear = clearPlay(w, h, inset);
    for (const [when, boxes] of [["ปกติ", { ...always, quests: t.quests, notes: t.notes }], ["สู้", fight]] as const) {
      const names = Object.keys(boxes);
      const box = boxes as Record<string, Box>;
      for (const n of names) {
        const b = box[n]!;
        // (G15.59) จอนอนเตี้ย: แผนที่ย่อและป้าย BETA หลบให้ปุ่มได้
        if (w > h && h <= 330 && (n === "minimap" || n === "beta") && !b.w) continue;
        assert.ok(b.w > 0 && b.h > 0, `${n} ไม่มีที่ ${at} ${when} ${JSON.stringify(b)}`);
        assert.ok(b.x >= inset.l && b.y >= inset.t && b.x + b.w <= w - inset.r + 0.5 && b.y + b.h <= h - inset.b + 0.5, `${n} ล้นจอหรือทับรอยบาก ${at} ${JSON.stringify(b)}`);
        for (const z of zones) assert.ok(!overlaps(b, z), `${n} ทับปุ่มเล่น ${at} ${JSON.stringify([b, z])}`);
        assert.ok(!overlaps(b, clear), `${n} ลงกลางจอ ${at} ${when} ${JSON.stringify([b, clear])}`);
      }
      for (let i = 0; i < names.length; i++)
        for (let j = i + 1; j < names.length; j++)
          assert.ok(!overlaps(box[names[i]!]!, box[names[j]!]!), `${names[i]} ทับ ${names[j]} ${at} ${when} ${JSON.stringify([box[names[i]!], box[names[j]!]])}`);
    }
  });
});

/** (G15.59) จอเตี้ยมีรอยบาก และจอเตี้ยเพราะแถบเบราว์เซอร์ */
function eachSmall(run: (t: ReturnType<typeof touchHud>, at: string, w: number, h: number, inset: Insets, full: boolean) => void): void {
  const tall = [360, 375, 393, 430].flatMap((w) => [480, 500, 520, 540, 553, 568, 580, 600, 620, 640].map((h) => [w, h] as const));
  const wide = [264, 272, 280, 290, 300, 310, 320, 331, 340, 350, 360, 375, 390].flatMap((h) => [640, 667, 740, 812, 844, 932].map((w) => [w, h] as const));
  for (const [w, h] of [...tall, ...wide])
    for (const inset of [NO_INSETS, w < h ? NOTCH_TOP : NOTCH_SIDE]) {
      // มือถือที่มีรอยบากกว้าง 812 ขึ้นไปในแนวนอน
      if (inset.l && w < 812) continue;
      for (const p of [50, 85, 110]) for (const full of [true, false]) run(touchHud(w, h, p, inset, full), `${w}x${h}${inset === NO_INSETS ? "" : " มีรอยบาก"} ${p}%${full ? "" : " ไม่มีปุ่มเต็มจอ"}`, w, h, inset, full);
    }
}
/** ชิ้นที่เห็นพร้อมกันในแต่ละช่วง (ชิ้นที่ซ่อนไม่นับ) */
function shown(t: ReturnType<typeof touchHud>, when: "ปกติ" | "สู้" | "ประลอง"): Record<string, Box> {
  const b: Record<string, Box> = { status: t.status, minimap: t.minimap, buttons: t.buttons, chat: t.chat, party: t.party, buffs: t.buffs, loot: t.loot, beta: t.beta };
  // จอตั้ง: ชุดบัฟเรียงลงขอบขวาเป็นของเดิม (G15.62) · เรียงขวา = ห้าไอคอน
  if (t.boosts && !t.boosts.down) b.boosts = { x: t.boosts.right - 173, y: t.boosts.y, w: 173, h: 38 };
  if (when === "ปกติ") Object.assign(b, { quests: t.quests, toggle: t.toggle, notes: t.notes });
  if (when === "สู้") Object.assign(b, { monster: t.monster, notes: t.notesFight, quests: { ...t.quests, h: t.questsFight } }, t.short ? {} : { toggle: t.toggle });
  if (when === "ประลอง") Object.assign(b, { spar: t.spar, notes: t.notesSpar }, t.partyRow ? { quests: t.quests, toggle: t.toggle } : {});
  return Object.fromEntries(Object.entries(b).filter(([, x]) => x.w > 0 && x.h > 0));
}

test("G15.59 จอเล็กมาก: ปุ่มเดิน ตี สกิล ยา AUTO กระเป๋า เมนู แชต ไม่มีชิ้นใดทับ ทั้งปกติ สู้ และประลอง · ชิ้นรองซ่อนเมื่อที่ไม่พอ", () => {
  eachSmall((t, at, w, h, inset, full) => {
    const zones = touchZones(w, h, inset, full);
    for (const when of ["ปกติ", "สู้", "ประลอง"] as const) {
      const box = shown(t, when);
      const names = Object.keys(box);
      for (const must of ["status", "buttons", "chat", "notes"]) assert.ok(box[must], `${must} หาย ${at} ${when}`);
      for (const [i, n] of names.entries()) {
        const b = box[n]!;
        assert.ok(b.x >= inset.l - 0.5 && b.y >= inset.t && b.x + b.w <= w - inset.r + 0.5 && b.y + b.h <= h - inset.b + 0.5, `${n} ล้นจอหรือทับรอยบาก ${at} ${JSON.stringify(b)}`);
        for (const z of zones) assert.ok(!overlaps(b, z), `${n} ทับปุ่มเล่น ${at} ${when} ${JSON.stringify([b, z])}`);
        for (const other of names.slice(i + 1)) {
          // ป้าย BETA (ไม่ใช่ปุ่ม) อยู่ชิดขอบบนของชุดบัฟมาแต่เดิม
          if (n === "beta" && other === "boosts") continue;
          assert.ok(!overlaps(b, box[other]!), `${n} ทับ ${other} ${at} ${when} ${JSON.stringify([b, box[other]])}`);
        }
      }
      // กลางจอโล่ง · ข้อความสองบรรทัดใต้แถบบนจอนอนเตี้ยล้ำได้ไม่เกิน 15 px
      const clear = clearPlay(w, h, inset);
      for (const n of names) if (n !== "notes") assert.ok(!overlaps(box[n]!, clear), `${n} ลงกลางจอ ${at} ${when} ${JSON.stringify([box[n], clear])}`);
      assert.ok(box.notes!.y + box.notes!.h <= clear.y + 15.5 || !overlaps(box.notes!, clear), `ข้อความลงกลางจอ ${at} ${when}`);
      assert.ok(box.notes!.h >= TOUCH_ROW.note2 && box.notes!.w >= 110, `ข้อความสองบรรทัดไม่พอ ${at} ${when} ${JSON.stringify(box.notes)}`);
    }
    const size = (t.buttons.w - TOUCH_BUTTON.gap) / TOUCH_BUTTON.count;
    assert.ok(size >= 46 && t.chat.w >= 44 && t.chat.h >= 44, `ปุ่มเล็กกว่าเกณฑ์ ${at}`);
    assert.ok(!t.toggle.w || t.toggle.w >= 44, `ปุ่มพับเควสเล็กไป ${at}`);
    assert.ok(t.monster.w >= 140, `แถบมอนแคบไป ${at} ${t.monster.w}`);
  });
});

test("G15.60 แถบประลองกับข้อความแจ้งไม่ทับกัน ปุ่มยอมแพ้ 44 px · จอของเจ้าของที่เหลือเท่าเดิม", () => {
  const tall = touchHud(393, 676, 85), wide = touchHud(844, 390, 85);
  for (const t of [tall, wide]) {
    assert.equal(t.spar.h, 44);
    assert.ok(t.spar.w >= 200 && !overlaps(t.spar, t.notesSpar) && t.notesSpar.h >= TOUCH_ROW.note2, JSON.stringify([t.spar, t.notesSpar]));
    assert.equal(t.short, false);
  }
  eachHud((t, at) => assert.ok(t.spar.w >= 159 && t.spar.h === 44 && t.notesSpar.h >= TOUCH_ROW.note2 && !overlaps(t.spar, t.notesSpar), `${at} ${JSON.stringify([t.spar, t.notesSpar])}`));
  // ค่าก่อน G15.59: มือถือเจ้าของไม่ขยับ
  assert.deepEqual([tall.minimap, tall.buttons, tall.notes].map((b) => [b.x, b.y, b.w, b.h].map(Math.round)), [[255, 3, 130, 103], [283, 109, 102, 48], [56, 169, 329, 47]]);
  assert.deepEqual([wide.minimap, wide.buttons, wide.notes].map((b) => [b.x, b.y, b.w, b.h].map(Math.round)), [[707, 3, 129, 102], [603, 3, 98, 46], [255, 3, 341, 94]]);
});

test("G15.59 เมนูที่กาง: เมนูและปุ่มเพิ่มห้าปุ่มอยู่ในจอครบ ไม่ทับกัน ทุกจอเล็ก", () => {
  eachSmall((t, at, w, h, inset) => {
    const { menu, extras } = menuPlace(w, h, inset, t, 351, 168);
    const rows = Math.ceil(5 / Math.min(5, Math.max(1, Math.floor((extras.w + 6) / 124))));
    const more: Box = { ...extras, h: rows * 52 - 6 };
    for (const b of [menu, more]) assert.ok(b.x >= inset.l - 0.5 && b.x + b.w <= w - inset.r + 0.5 && b.y + b.h <= h - inset.b + 0.5, `${at} ${JSON.stringify([menu, more])}`);
    assert.ok(!overlaps(menu, more), `${at} ${JSON.stringify([menu, more])}`);
  });
  const wide = touchHud(844, 390, 85), m = menuPlace(844, 390, NO_INSETS, wide, 351, 168);
  assert.ok(m.extras.y > m.menu.y + m.menu.h, "จอของเจ้าของ ปุ่มเพิ่มยังอยู่ใต้เมนู");
});

test("G15.68 ข้อความแจ้งไม่พาดปุ่มรับชุดบัฟหรือไอคอนบัฟ ทั้งปกติ สู้ ประลอง · ไม่มีชุดบัฟ = เต็มความกว้างเดิม", () => {
  const check = (t: ReturnType<typeof touchHud>, at: string) => {
    for (const box of [t.notes, t.notesFight, t.notesSpar]) {
      assert.deepEqual(noteBeside(t, box, 0), { w: box.w, lines: 2 }, at);
      // 106 = ปุ่มรับชุดบัฟ · 41 = ไอคอนบัฟหรือของขวัญ · 89 = ไอคอนที่หลบบัฟสกิลเข้ามา 48 px
      for (const strip of [106, 89, 41]) {
        const { w, lines } = noteBeside(t, box, strip);
        assert.ok(w >= 150 || w === box.w, `แคบไป ${at} ${strip} ${w}`);
        assert.ok(lines === 2 || box.h >= 46, `สามบรรทัดไม่พอ ${at}`);
        if (t.boosts?.down && t.boosts.y < box.y + box.h) assert.ok(box.x + w <= t.boosts.right - strip, `พาดชุดบัฟ ${at} ${strip}`);
      }
    }
  };
  eachSmall((t, at) => check(t, at));
  eachHud((t, at) => check(t, at));
  const own = touchHud(393, 676, 85);
  assert.deepEqual([noteBeside(own, own.notes, 106).lines, noteBeside(own, own.notesFight, 106).lines], [3, 3]);
  const wide = touchHud(844, 390, 85);
  assert.equal(noteBeside(wide, wide.notes, 141).w, wide.notes.w);
});

test("G15.59 ปุ่มเต็มจอ: ที่เดิมทุกจอ ยกเว้นจอนอนเตี้ยกว่า 272 ที่ลงไปแถวล่างข้างแป้นเดิน", () => {
  assert.deepEqual(fullSpot(844, 390), { left: 32, bottom: 186, low: false });
  assert.deepEqual(fullSpot(393, 480, NOTCH_TOP), { left: 32, bottom: 186, low: false });
  assert.deepEqual(fullSpot(844, 280, NOTCH_SIDE), { left: 180, bottom: 25, low: true });
});

test("G15.56 มุมที่เว้นตามข้อตกลง: ปุ่ม 212 × 212 แป้นเดิน 150 × 160 และกลางจอโล่ง", () => {
  assert.deepEqual([ACTION_ZONE, STICK_CORNER], [{ w: 212, h: 212 }, { w: 150, h: 160 }]);
  assert.deepEqual(touchZones(393, 676, NO_INSETS, false), [{ x: 0, y: 516, w: 150, h: 160 }, { x: 181, y: 464, w: 212, h: 212 }]);
  const tall = clearPlay(393, 676), wide = clearPlay(844, 390);
  assert.deepEqual([tall.x, Math.round(tall.y), tall.x + tall.w, Math.round(tall.y + tall.h)], [56, 216, 337, 464]);
  assert.deepEqual([wide.x, wide.y, wide.w, wide.h].map(Math.round), [253, 98, 338, 195]);
});

test("G15.56 ขนาดที่ใช้ได้จริง: ปุ่มแตะ 44 px กล่องเควสหนึ่งแถว แถบมอนบาง ข้อความแจ้งสองบรรทัด ของที่เก็บสามแถว", () => {
  eachHud((t, at, w, h) => {
    const size = (t.buttons.w - (TOUCH_BUTTON.count - 1) * TOUCH_BUTTON.gap) / TOUCH_BUTTON.count;
    assert.ok(size >= 44 && t.toggle.w >= 44 && t.toggle.h >= 44 && t.chat.w >= 44 && t.chat.h >= 44, `ปุ่มแตะเล็กกว่า 44 px ${at}`);
    assert.ok(t.quests.h >= TOUCH_ROW.quest && t.quests.w >= 110, `กล่องเควสไม่พอหนึ่งแถว ${at} ${JSON.stringify(t.quests)}`);
    assert.ok(t.monster.h <= 46 && t.monster.w <= 300 && (w >= 600 || t.monster.h <= 40), `แถบมอนหนาไป ${at}`);
    assert.ok(t.monster.w >= 160, `แถบมอนแคบไป ${at} ${t.monster.w}`);
    assert.ok(t.notes.h >= TOUCH_ROW.note2 && t.notesFight.h >= TOUCH_ROW.note2, `ข้อความแจ้งสองบรรทัดไม่พอ ${at} ${t.notes.h} ${t.notesFight.h}`);
    assert.equal(t.loot.h, TOUCH_LOOT.rows * TOUCH_LOOT.row);
    assert.ok(t.loot.w <= 130 && t.loot.w >= 70, `แถวเก็บของ ${at} ${t.loot.w}`);
    assert.ok(h > w || t.buffSize >= 24, `บัฟเล็กไป ${at} ${t.buffSize}`);
  });
  // มือถือเจ้าของ และจอตั้งเล็กสุด: ความคืบหน้าหนึ่งบรรทัด + คำแนะนำสองบรรทัด ขึ้นพร้อมแถบมอนได้
  const both = TOUCH_ROW.note1 + TOUCH_ROW.note2 + TOUCH_ROW.noteGap;
  for (const [w, h] of [[393, 676], [360, 640], [390, 844], [844, 390]] as const) assert.ok(touchHud(w, h, 85).notesFight.h >= both, `${w}x${h} ${touchHud(w, h, 85).notesFight.h}`);
  assert.ok(touchHud(393, 676, 85).monster.w >= 200);
});

test("G15.56 กรอบมอนและปาร์ตี้ของเกมใช้ผังเดียวกัน · ปาร์ตี้ไม่ล้นที่ที่เว้นไว้", () => {
  for (const [name, w, h, inset] of SCREENS) {
    setTouchHud(inset);
    try {
      const t = touchHud(w, h, 85, inset);
      const m = monsterPanelPlace(w, h, 85);
      assert.deepEqual([m.scale, m.noticePush, m.box], [1, 0, t.monster], name);
      for (let others = 1; others <= 4; others++) {
        const f = partyFramePlace(w, h, 85, others);
        assert.ok(f.bottom <= t.party.y + t.party.h + 0.5 && f.fit >= 0 && f.fit <= others, `${name} ${others} ${JSON.stringify(f)}`);
      }
    } finally { setTouchHud(undefined); }
  }
  setTouchHud(NO_INSETS);
  try {
    for (const [w, h] of [[393, 676], [360, 640], [844, 390]] as const) assert.equal(partyFramePlace(w, h, 85, 4).fit, 4, `${w}x${h} เห็นเพื่อนครบ`);
  } finally { setTouchHud(undefined); }
});

test("G15.55 ไอคอนแชต: นับข้อความคนอื่น ไม่นับของเรา ระบบ ของดรอป และคนที่บล็อก · เกิน 99 = 99+", () => {
  const say = (fromId: string): ChatLine => ({ kind: "chat", text: "", chat: { id: fromId, channel: "world", fromId, fromName: fromId, text: "ดี", at: 0 } });
  const no = () => false;
  assert.equal(countsUnread(say("friend"), "me", no), true);
  assert.equal(countsUnread(say("me"), "me", no), false);
  assert.equal(countsUnread(say("rude"), "me", (id) => id === "rude"), false);
  for (const kind of ["system", "loot", "combat", "trade"] as const) assert.equal(countsUnread({ kind, text: "x" }, "me", no), false, kind);
  assert.deepEqual([0, 1, 99, 100, 5000].map(unreadText), ["", "1", "99", "99+", "99+"]);
});

test("G15.56 ข้อความคืบหน้า: ซ้ำกับกล่องเควสบนจอ = ไม่ขึ้น · ขั้นที่เพิ่งครบยังบอก", () => {
  const note = "✓ เก็บเยลลี่สไลม์ 1 / 3 ชิ้น";
  assert.equal(questSays("ก้าวแรกเก็บเยลลี่สไลม์1 / 3", note), true);
  assert.equal(questSays("ก้าวแรกเก็บเยลลี่สไลม์11 / 3", note), false);
  assert.equal(questSays("ก้าวแรกขายเยลลี่0 / 3", note), false);
  assert.equal(questSays("อะไรก็ได้ 1 / 3", "กระเป๋าเต็ม"), false);
  // แถวแคบ: ชื่อและคำว่ากิลด์ไม่ถูกตัดกลาง ข้อความครบเดิม
  const line = "คุยกับมีนา เจ้าหน้าที่กิลด์";
  assert.equal(phoneRuns(line).map((r) => r.text).join(""), line);
  assert.deepEqual(phoneRuns(line).filter((r) => r.keep).map((r) => r.text), ["มีนา", "เจ้าหน้าที่กิลด์"]);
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
    tapWordsOf(classStatsReady("warrior", 20, 28)),
    tapWordsOf(TH.hotbar.skillCleared("2")),
  ];
  assert.deepEqual(said, [
    "แตะมีนาเพื่อคุยและรับเควส",
    "เดินเข้าวงแสงที่ประตูทิศเหนือไปทุ่งใบอ่อน แล้วแตะที่สไลม์เพื่อโจมตี",
    "แตะที่สไลม์เพื่อโจมตี",
    "แตะครูเพื่อคุย: บรอน",
    "ถึง Lv.10 แล้ว · ไปคุยกับครูนาเดียที่ลานฝึกในเมือง แล้วเลือกอาชีพแรก",
    "ได้คืน 9 แต้มสกิลแล้ว · แตะ เมนู แล้วเปิดหน้าสกิลเพื่อลงแต้ม",
    "คืนแต้มสเตตัส 20 แต้มแล้ว · Warrior อัป STR เพิ่มพลังโจมตี · แตะ เมนู แล้วเปิดหน้าตัวละครเพื่ออัปแต้ม",
    "เอาสกิลออกจากช่อง 2 · เปิดหน้าสกิลแล้วแตะวางกลับได้",
  ]);
  // (G15.53) ผังสกิล Archer หน้าต่างสู้อัตโนมัติ กล่องความเห็น
  assert.deepEqual([
    "ลากไอคอนที่เรียนแล้วไปวางช่องด้านล่างได้", "ลากไอคอนไปช่องด้านล่าง แล้วกดเลขช่อง", "ลากไอคอนไปช่องด้านล่างได้", "พุ่งหลบด้วย Shift", "Shift", "Ctrl+Enter ส่ง · Esc ปิด", "กด K เปิดหน้าต่างสกิล",
  ].map(tapWordsOf), [
    "แตะไอคอน แล้วแตะช่องที่ต้องการ", "แตะไอคอน แล้วแตะช่องที่ต้องการ", "แตะไอคอน แล้วแตะช่องที่ต้องการ", "พุ่งหลบด้วยปุ่มพุ่ง", "ปุ่มพุ่ง", "", "แตะ เมนู แล้วเปิดหน้าสกิล",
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
      if (m[1]!.trim().startsWith("@")) continue; // เงื่อนไขขนาดจอมีลูกน้ำได้ กฎข้างในตรวจเองทีละข้อ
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

test("G2.24 ปุ่มทั้งหมดอยู่ในมุมขวาล่าง 212 × 212 แนวตั้งกับแนวนอนวางเหมือนกัน แป้นเดินไม่เกิน 150 × 160", () => {
  assert.deepEqual(TOUCH_SPACE, { width: 212, height: 212 });
  assert.ok(STICK_ZONE.width <= 150 && STICK_ZONE.height <= 160);
  assert.ok(STICK_BASE.left + STICK_BASE.size / 2 <= STICK_ZONE.width && STICK_BASE.bottom + STICK_BASE.size / 2 <= STICK_ZONE.height, "ฐานแป้นอยู่ในกรอบ");
  assert.deepEqual(touchLayout(844, 390), touchLayout(393, 676));
  const spots = touchLayout(360, 640);
  for (const [id, s] of Object.entries(spots)) {
    const r = s.size / 2;
    assert.ok(s.size >= TOUCH_MIN && s.right - r >= 4 && s.bottom - r >= 4 && s.right + r <= TOUCH_SPACE.width && s.bottom + r <= TOUCH_SPACE.height, id);
    assert.ok(360 - s.right - r >= stickWidth(360), `${id} ชิดแป้นเดินที่จอ 360`);
  }
  // พุ่งและคุยใหญ่กว่าปุ่มรอบข้าง
  assert.ok(spots.dash.size > spots.potion1.size && spots.talk.size > spots.swap.size);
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
