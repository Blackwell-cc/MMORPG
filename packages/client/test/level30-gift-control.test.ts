// (แชมป์ G10.84 · 31 ธ.ค. 2026) เควสของขวัญ Lv 30 บนกรอบขวา: ขึ้นทันทีที่ถึง Lv 30 ทุกอาชีพ นำทางไปหาพริม รับแล้วหาย
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { LEVEL30_GIFT, LEVEL30_GIFT_TEXT } from "@upclass/shared/data/level30-gift.ts";
import type { MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { Level30GiftControl, giftPoint } from "../src/logic/level30-gift-control.ts";
import { questGo } from "../src/logic/quest-key.ts";

const PRIM = NPC_BY_ID.get(LEVEL30_GIFT.npcId)!;
function make(level = 30) {
  const s = { level: level as number | undefined, mapId: "meadow-01", pos: { x: 100, y: 100 }, walking: false };
  const went: MainQuestPoint[] = [], talked: string[] = [];
  let stops = 0;
  const c = new Level30GiftControl({
    level: () => s.level, mapId: () => s.mapId, position: () => s.pos,
    navigate: (p) => went.push(p), walking: () => s.walking, stopNavigation: () => { stops++; }, talk: (id) => talked.push(id),
  });
  return { c, s, went, talked, stops: () => stops };
}
const show = (c: Level30GiftControl) => ({ line: c.line?.title, guide: c.guide?.label, entry: c.entry?.offer.title, mark: c.mark?.npcId, go: c.onward()?.label });
const NOTHING = { line: undefined, guide: undefined, entry: undefined, mark: undefined, go: undefined };

test("G10.84 the box waits for the server, appears the moment the level reaches 30, stays for higher levels and goes after the claim", () => {
  const { c, s } = make(30);
  assert.deepEqual(show(c), NOTHING, "ยังไม่รู้จากเซิร์ฟเวอร์");
  c.claimed = false;
  s.level = 29; assert.deepEqual(show(c), NOTHING);
  s.level = undefined; assert.deepEqual(show(c), NOTHING);
  for (const level of [30, 31, 50]) {
    s.level = level;
    assert.deepEqual(show(c), { line: LEVEL30_GIFT_TEXT.title, guide: "นำทาง", entry: LEVEL30_GIFT_TEXT.title, mark: PRIM.id, go: "ไปต่อ" });
  }
  c.claimed = true; assert.deepEqual(show(c), NOTHING);
});

test("G10.84 the button walks to Prim from any map, stops while walking, and talks beside Prim", () => {
  const { c, s, went, talked, stops } = make();
  c.claimed = false;
  c.guide!.onPress(); c.onward()!.onPress();
  assert.deepEqual(went, [giftPoint(), giftPoint()]);
  assert.deepEqual([giftPoint().mapId, giftPoint().x, giftPoint().y], [PRIM.mapId, PRIM.x, PRIM.y]);
  s.walking = true; assert.equal(c.guide!.label, "หยุดนำทาง"); c.guide!.onPress(); assert.equal(stops(), 1); s.walking = false;
  s.pos = { x: PRIM.x, y: PRIM.y + 60 };
  assert.equal(c.npcHere, undefined, "พิกัดเดียวกันแต่คนละแมพ");
  s.mapId = PRIM.mapId;
  assert.equal(c.npcHere, PRIM.id);
  assert.equal(c.guide!.label, "คุย");
  assert.equal(c.line!.objective, "กด E คุยกับพริม");
  assert.equal(c.onward(), undefined, "ใกล้แล้ว E คุยเลย ไม่พาไปที่อื่น");
  c.guide!.onPress(); assert.deepEqual(talked, [PRIM.id]);
});

test("G10.84 the E key goes to a finished main quest first, then Prim, then the next main quest", () => {
  const go = (label: string) => ({ label, onPress: () => {} });
  const base = { tutorial: false, intro: false, classOpen: false, giftOpen: true, giftGo: go("gift"), mainGo: go("main") };
  assert.equal(questGo({ ...base, main: "ready" })?.label, "main");
  assert.equal(questGo({ ...base, main: "active" })?.label, "gift");
  assert.equal(questGo({ ...base, main: "active", giftGo: undefined }), undefined, "ยืนข้างพริมแล้ว ไม่พาออกไป");
  assert.equal(questGo({ ...base, main: "active", giftOpen: false })?.label, "main");
});

test("G10.84 every text names the cards as the item list does", () => {
  for (const id of [ITEM.statResetCard, ITEM.skillResetTicket])
    for (const text of [LEVEL30_GIFT_TEXT.about, LEVEL30_GIFT_TEXT.given, LEVEL30_GIFT_TEXT.got]) assert.ok(text.includes(ITEM_TYPES[id]!.name), text);
});
