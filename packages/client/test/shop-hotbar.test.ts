import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import { HotbarItems } from "../src/logic/hotbar-items.ts";
import { HotbarDrag } from "../src/ui/hotbar-drag.ts";

function fixture() {
  const slots = new HotbarItems();
  const parent = {
    insertBefore(node: unknown, before: unknown) {
      assert.equal(node, bar);
      assert.equal(before, next);
      restored++;
    },
  } as unknown as HTMLElement;
  const next = { parentNode: parent };
  const bar = { nextSibling: next } as unknown as HTMLElement;
  let restored = 0;
  const overlay = {
    ownerDocument: new EventTarget(),
    append: (node: unknown) => assert.equal(node, bar),
  } as unknown as HTMLElement;
  const attempts: string[] = [];
  const drag = new HotbarDrag(parent, {
    slotAt: (x, y) => y === 50 && x >= 1 && x <= 8 ? String(x) : undefined,
    drop: (source, key) => {
      assert.equal(source.from, "bag");
      assert.ok(key);
      attempts.push(key);
      slots.assign(key, source.itemTypeId);
    },
  });
  return { begin: () => drag.showForShop(ITEM.hpPotionS, bar, overlay), slots, attempts, restored: () => restored };
}

test("D2 ส่งการวางช่อง 1–8 ให้กติกาเดิม ยาลงได้ทุกช่องที่ไม่มีสกิล (G2.12) และไม่ผ่านไปตะกร้า", () => {
  const { begin, slots, attempts, restored } = fixture();
  for (let i = 1; i <= 8; i++) {
    const session = begin();
    assert.equal(session.drop(i, 50), true);
    session.close();
    assert.equal(slots.get(String(i)), slots.entry(String(i))?.kind === "skill" ? undefined : ITEM.hpPotionS);
  }
  assert.deepEqual(attempts, ["1", "2", "3", "4", "5", "6", "7", "8"]);
  assert.equal(slots.entry("1")?.kind, "skill", "ช่อง 1 สกิลเริ่มต้นยังอยู่");
  assert.equal(slots.get("8"), ITEM.hpPotionS);
  assert.equal(restored(), 8);
});

test("D2 นอกช่องยังวางตะกร้าได้ และยกเลิกลากแล้วคืนแถบเดิมครั้งเดียว", () => {
  const { begin, attempts, restored } = fixture();
  const session = begin();
  assert.equal(session.drop(4, 20), false);
  session.close();
  session.close();
  assert.equal(session.drop(4, 50), false);
  assert.deepEqual(attempts, []);
  assert.equal(restored(), 1);
});
