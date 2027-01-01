// (G7.178) ป้าย NEW: ของที่ยังไม่เคยเห็นในกระเป๋า จำแยกตัวละคร
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { BAG_NEW_CHARACTERS, BAG_NEW_PREFIX, BagNews, type NewsStore } from "../src/logic/bag-new.ts";
import { PlayerStorage } from "../src/logic/player-storage.ts";

const GEAR = Object.keys(ITEM_TYPES).filter((id) => ITEM_TYPES[id]!.maxStack === 1);
const [SWORD, HAT] = [GEAR[0]!, GEAR[1]!];
const JELLY = ITEM.slimeJelly;
const of = (stackId: string, itemTypeId: string, locked = false) => ({ stackId, itemTypeId, qty: 1, locked });
const sword = of("11111111-1111-4111-8111-111111111111", SWORD), hat = of("22222222-2222-4222-8222-222222222222", HAT);

function disk(): NewsStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data, get length() { return data.size; }, key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null, put: (k, v) => void data.set(k, v), drop: (k) => void data.delete(k),
  };
}

test("everything owned at the first game after the update counts as seen", () => {
  const news = new BagNews(disk());
  news.update("a", [sword, of("j", JELLY)], [hat]);
  assert.deepEqual([sword, of("j", JELLY), hat].map((i) => news.isNew(i)), [false, false, false]);
});

test("a new piece and a new kind are new; a growing, split or second stack is not", () => {
  const news = new BagNews(disk());
  news.update("a", [], []);
  news.update("a", [sword, of("j1", JELLY)], []);
  assert.ok(news.isNew(sword) && news.isNew(of("j1", JELLY)));
  assert.equal(news.see([of("j1", JELLY), sword]), true);
  assert.equal(news.see([sword]), false, "เห็นแล้ว ไม่มีป้ายให้เอาออก");
  news.update("a", [sword, { ...of("j1", JELLY), qty: 99 }, of("j2", JELLY)], []);
  assert.ok(!news.isNew(of("j1", JELLY)) && !news.isNew(of("j2", JELLY)));
  const second = of("33333333-3333-4333-8333-333333333333", SWORD);
  news.update("a", [sword, second], []);
  assert.ok(news.isNew(second) && !news.isNew(sword), "อุปกรณ์แบบเดียวกันอีกชิ้นเป็นของใหม่");
});

test("a kind that ran out is new again when it comes back", () => {
  const news = new BagNews(disk());
  news.update("a", [of("j", JELLY)], []);
  news.update("a", [], []);
  news.update("a", [of("k", JELLY)], []);
  assert.ok(news.isNew(of("k", JELLY)));
});

test("taking off worn gear and taking things out of storage are not new", () => {
  const news = new BagNews(disk());
  news.update("a", [], [sword]);
  news.update("a", [sword], []);
  assert.ok(!news.isNew(sword));
  news.update("a", [sword, hat], [], HAT); // คลังให้รหัสกองใหม่ จึงบอกเป็นชนิด
  assert.ok(!news.isNew(hat));
  news.update("a", [sword, hat, of("j", JELLY)], [], HAT);
  assert.ok(news.isNew(of("j", JELLY)), "ของอื่นที่เข้ามาพร้อมกันยังเป็นของใหม่");
});

test("wearing a new piece counts as seeing it, and a locked piece carries no badge", () => {
  const news = new BagNews(disk());
  news.update("a", [], []);
  news.update("a", [sword, { ...hat, locked: true }], []);
  assert.ok(news.isNew(sword) && !news.isNew(hat));
  news.update("a", [hat], [sword]);
  news.update("a", [hat, sword], []);
  assert.ok(!news.isNew(sword) && !news.isNew(hat));
});

test("coins never get a badge", () => {
  const news = new BagNews(disk());
  news.update("a", [], []);
  news.update("a", [of("c", ITEM.coin)], []);
  assert.ok(!news.isNew(of("c", ITEM.coin)));
});

test("a refresh keeps new and seen, and each character has its own memory", () => {
  const store = disk();
  const before = new BagNews(store);
  before.update("a", [], []);
  before.update("a", [sword, hat], []);
  before.see([hat]);
  const after = new BagNews(store);
  after.update("a", [sword, hat], []);
  assert.ok(after.isNew(sword) && !after.isNew(hat));
  after.update("b", [hat], []);
  assert.ok(!after.isNew(hat));
  after.update("a", [sword, hat], []);
  assert.ok(after.isNew(sword));
});

test("something that arrived while the game was closed is new", () => {
  const store = disk();
  new BagNews(store).update("a", [sword], []);
  const news = new BagNews(store);
  news.update("a", [sword, hat], []);
  assert.ok(news.isNew(hat) && !news.isNew(sword));
});

test("memory stays small: only held items, and only the latest characters", () => {
  const store = disk();
  let now = 0;
  for (let i = 0; i < BAG_NEW_CHARACTERS + 5; i++) new BagNews(store, () => ++now).update("c" + i, [sword], []);
  assert.equal(store.data.size, BAG_NEW_CHARACTERS);
  assert.ok(store.data.has(BAG_NEW_PREFIX + "c" + (BAG_NEW_CHARACTERS + 4)) && !store.data.has(BAG_NEW_PREFIX + "c0"));
  const news = new BagNews(store, () => ++now);
  for (let i = 0; i < 500; i++) news.update("z", [of(String(i).padStart(8, "0") + "-1111-4111-8111-111111111111", SWORD)], []);
  assert.ok(store.data.get(BAG_NEW_PREFIX + "z")!.length < 100);
});

test("damaged memory and a device that cannot store never fill the bag with badges", () => {
  const store = disk();
  store.data.set(BAG_NEW_PREFIX + "a", "{broken");
  const news = new BagNews(store);
  news.update("a", [sword], []);
  assert.ok(!news.isNew(sword));
  const blocked = new BagNews(new PlayerStorage(() => { throw new Error("blocked"); }));
  blocked.update("a", [], []);
  blocked.update("a", [sword], []);
  assert.ok(blocked.isNew(sword));
});

test("the scene tells it on every bag change and the bag window clears badges when looked at", () => {
  const src = (f: string) => readFileSync(new URL("../src/" + f, import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /this\.bag\.set\(r\.stack\.stackId, r\.stack\);\n\s+this\.noteBag\(\);/);
  assert.match(scene, /this\.noteBag\(quietType\);\n\s+this\.refreshBag\(\);/);
  assert.match(scene, /if \(this\.bagUnnoted && myId\) \{\n\s+this\.noteBag\(\);/);
  assert.match(src("scenes/storage-control.ts"), /applyInventory\(r\.inventory, r\.kind === "withdraw" \? r\.itemTypeId : undefined\)/);
  const bag = src("ui/bag-v88.ts");
  assert.equal(bag.match(/this\.seeShown\(\);/g)?.length, 2, "ปิดหน้าต่างเดียวและปิดทั้งหมด");
  assert.match(bag, /slot\.contains\(topAt\(/, "ใต้จอโหลดไม่นับว่าเห็น (window-warm เปิดแล้วปิดกระเป๋าเอง)");
  assert.equal(bag.match(/this\.seeItem\(id\);/g)?.length, 2, "ชี้และกด");
});
