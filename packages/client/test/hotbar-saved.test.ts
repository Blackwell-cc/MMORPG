// (G2.26 G5.121 เจ้าของสั่ง 29 ธ.ค. 2026) แถบลัดอยู่ค่าล่าสุดเสมอ (เซิร์ฟเวอร์จำให้ทีละตัวละคร) · เรียนสกิลแล้วลงแถบเอง
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import { BAR_KEYS, barKeyOf, barPageOf, barSlot, cleanHotbar, HOTBAR_SLOTS, type HotbarSave } from "@upclass/shared/hotbar.ts";
import { HOTBAR_KEYS, HOTBAR_PAGE_KEY, HotbarItems, slotText } from "../src/logic/hotbar-items.ts";

const store = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};
const item = (id: string) => ({ kind: "item" as const, id });
const skill = (id: string) => ({ kind: "skill" as const, id });

/** หน้าเกมหนึ่งครั้ง: สร้างแถบ → รู้อาชีพ → เซิร์ฟเวอร์ตอบ */
function enter(server: { saved?: HotbarSave | undefined }, storage = store(), job?: "assassin" | "mage") {
  const bar = new HotbarItems(storage);
  bar.connect((layout) => { server.saved = cleanHotbar(JSON.parse(JSON.stringify(layout))); });
  bar.setJob(job);
  bar.jobKnown();
  bar.fromServer(server.saved ? { layout: server.saved } : {});
  return bar;
}

test("the potion size set earlier comes back in a browser that remembers nothing", () => {
  const server: { saved?: HotbarSave } = {};
  const first = enter(server);
  assert.deepEqual(first.entries()["7"], item(ITEM.hpPotionS));
  first.assign("7", ITEM.hpPotionM);
  first.assign("8", ITEM.mpPotionM);
  const again = enter(server);
  assert.deepEqual([again.entries()["7"], again.entries()["8"]], [item(ITEM.hpPotionM), item(ITEM.mpPotionM)]);
  // เอายาออกเอง: เครื่องใหม่ก็ไม่เติมขวดเล็กกลับ
  again.clear("8");
  const third = enter(server);
  assert.equal(third.entries()["8"], undefined);
});

test("every class keeps its own bar; a bar saved for another job is not used", () => {
  const server: { saved?: HotbarSave } = {};
  const knife = enter(server, store(), "assassin");
  knife.assign("7", ITEM.hpPotionM);
  assert.equal(server.saved?.job, "assassin");
  assert.deepEqual(enter(server, store(), "assassin").entries()["7"], item(ITEM.hpPotionM));
  const mage = enter(server, store(), "mage");
  assert.deepEqual(mage.entries()["7"], item(ITEM.hpPotionS));
  assert.equal(server.saved?.job, "mage", "เปลี่ยนอาชีพแล้ว = จำแถบของอาชีพใหม่");
});

test("changes made before the answer win, nothing is sent before the answer, and a reconnect keeps the page's bar", () => {
  const sent: HotbarSave[] = [];
  const bar = new HotbarItems(store());
  bar.connect((l) => sent.push(l));
  bar.assign("7", ITEM.hpPotionM);
  assert.equal(sent.length, 0);
  bar.jobKnown();
  assert.equal(bar.fromServer({ layout: { job: "base", slots: { "7": item(ITEM.hpPotionS) } } }), false);
  assert.deepEqual(bar.entries()["7"], item(ITEM.hpPotionM));
  assert.deepEqual(sent.at(-1)?.slots["7"], item(ITEM.hpPotionM));
  bar.fromServer({ layout: { job: "base", slots: {} } });
  assert.deepEqual(bar.entries()["7"], item(ITEM.hpPotionM));
});

test("the server's answer may arrive before the class is known", () => {
  const bar = new HotbarItems(store());
  assert.equal(bar.fromServer({ layout: { job: "base", slots: { "7": item(ITEM.hpPotionM) } } }), false);
  assert.deepEqual(bar.entries()["7"], item(ITEM.hpPotionS));
  assert.equal(bar.jobKnown(), true);
  assert.deepEqual(bar.entries()["7"], item(ITEM.hpPotionM));
});

test("(G5.121) a newly learned skill goes to the first free key, once; passives and upgrades do not", () => {
  const bar = enter({}, store(), "assassin");
  const free = HOTBAR_KEYS.find((k) => !bar.entries()[k])!;
  const r = bar.learned({}, { "assassin.gust": 1, "assassin.instinct": 1 });
  assert.deepEqual(r, { fresh: ["assassin.gust"], placed: [{ key: free, id: "assassin.gust" }], full: [] });
  bar.clear(free);
  assert.deepEqual(bar.learned({ "assassin.gust": 1 }, { "assassin.gust": 2 }).fresh, [], "เอาออกเองแล้วอัปต่อ ไม่กลับมา");
  assert.equal(bar.keyOfSkill("assassin.gust"), undefined);
});

test("(G5.121) a full bar is never overwritten: the name comes back so the page can say so", () => {
  const bar = enter({}, store(), "mage");
  // (G2.27) สองหน้า 20 ช่อง: เหลือว่างหน้าแรกเท่าเดิม (1–6) ด้วยการวางยาที่ 9 0 และหน้า 2 เต็ม
  const potions = [ITEM.hpPotionS, ITEM.hpPotionM, ITEM.hpPotionL, ITEM.mpPotionS, ITEM.mpPotionM, ITEM.mpPotionL];
  assert.ok(bar.assign("9", ITEM.hpPotionM) && bar.assign("0", ITEM.mpPotionM));
  const second = Object.fromEntries(BAR_KEYS.map((k, i) => [barSlot(1, k), i < 6 ? item(potions[i]!) : skill(`mage541.${["fire", "ice", "lightning", "earth"][i - 6]}.3`)]));
  Object.assign((bar as unknown as { slots: object }).slots, second);
  const spells = ["fire.1", "ice.1", "lightning.1", "earth.1", "fire.2", "ice.2", "lightning.2"].map((s) => "mage541." + s);
  const all = Object.fromEntries(spells.map((id) => [id, 1]));
  const r = bar.learned({}, all);
  assert.equal(r.placed.length, 6);
  assert.deepEqual(r.full, [spells[6]]);
  assert.deepEqual([bar.entries()["7"], bar.entries()["8"]], [item(ITEM.hpPotionS), item(ITEM.mpPotionS)]);
  assert.deepEqual(bar.entries()["1"], skill(spells[0]!));
});

test("the server keeps only well-formed layouts", () => {
  assert.equal(cleanHotbar(null), undefined);
  assert.equal(cleanHotbar({ job: "gm", slots: {} }), undefined);
  assert.equal(cleanHotbar({ job: "base", slots: [] }), undefined);
  assert.deepEqual(cleanHotbar({ job: "base", slots: { "1": { kind: "item", id: "a b" }, "2": { kind: "gold", id: "x" }, "3": skill("warrior.skill1"), "9": item("x"), b0: item("y"), c1: item("z") }, starter: ["x", 5, "x"], more: 1, page: 7 }),
    { job: "base", slots: { "3": skill("warrior.skill1"), "9": item("x"), b0: item("y") }, starter: ["x"] });
  assert.equal(cleanHotbar({ job: "base", slots: {}, page: 1 })?.page, 1);
});

// (G2.27 เจ้าของสั่ง 30 ธ.ค. 2026) เพิ่มช่อง 9 กับ 0 และแถบสองหน้า ปุ่มหน้า 1 / 2 ซ้ายสุด
test("(G2.27) two pages of ten: page 1 keeps the old slot names, page 2 has its own", () => {
  assert.deepEqual([...BAR_KEYS], [..."1234567890"]);
  assert.deepEqual([...HOTBAR_SLOTS], [...BAR_KEYS, ...BAR_KEYS.map((k) => `b${k}`)]);
  for (const page of [0, 1] as const) for (const key of BAR_KEYS) {
    const slot = barSlot(page, key);
    assert.equal(barKeyOf(slot), key);
    assert.equal(barPageOf(slot), page);
  }
  assert.equal(slotText("0"), "0");
  assert.match(slotText("b3"), /^3 .*2$/);
});

test("(G2.27) the number keys use the open page; the page comes back in another browser", () => {
  const server: { saved?: HotbarSave } = {};
  const data = store();
  const bar = enter(server, data);
  assert.equal(bar.page, 0);
  assert.equal(bar.slotOfKey("9"), "9");
  assert.equal(bar.setPage(0), false);
  assert.equal(bar.setPage(1), true);
  assert.equal(bar.slotOfKey("9"), "b9");
  assert.equal(bar.slotOfKey("0"), "b0");
  assert.equal(data.getItem(HOTBAR_PAGE_KEY), "1");
  assert.equal(server.saved?.page, 1);
  assert.equal(enter(server).page, 1, "เครื่องอื่นได้หน้าที่เปิดค้างไว้");
  bar.setPage(0);
  assert.equal(server.saved?.page, undefined, "หน้า 1 ไม่ต้องเก็บ รุ่นเก่าอ่านได้เหมือนเดิม");
  assert.equal(enter(server).page, 0);
});

test("(G2.27) a new character on the same browser starts on page 1, not on the page of the other character", () => {
  const data = store();
  const first: { saved?: HotbarSave } = {}, second: { saved?: HotbarSave } = {};
  enter(first, data).setPage(1);
  assert.equal(enter(second, data).page, 0, "ตัวใหม่");
  assert.equal(enter(first, data).page, 1, "ตัวเดิมยังได้หน้าของตัวเอง");
});

test("(G2.27) each page has its own set: the same skill and potion may be on both, once per page", () => {
  const server: { saved?: HotbarSave } = {};
  const bar = enter(server, store(), "assassin");
  const ranks = { "assassin.gust": 1 };
  assert.ok(bar.placeSkill("1", "assassin.gust", ranks));
  assert.ok(bar.placeSkill("b0", "assassin.gust", ranks));
  assert.ok(bar.assign("b1", ITEM.hpPotionS));
  assert.deepEqual([bar.entries()["1"], bar.entries().b0], [skill("assassin.gust"), skill("assassin.gust")]);
  assert.deepEqual([bar.entries()["7"], bar.entries().b1], [item(ITEM.hpPotionS), item(ITEM.hpPotionS)]);
  assert.ok(bar.placeSkill("b5", "assassin.gust", ranks), "ในหน้าเดียวกัน = ย้าย");
  assert.equal(bar.entries().b0, undefined);
  assert.equal(bar.keyOfSkill("assassin.gust", 1), "b5");
  assert.equal(bar.keyOfSkill("assassin.gust", 0), "1");
  const again = enter(server, store(), "assassin");
  assert.deepEqual(again.entries(), bar.entries(), "เข้าใหม่ได้ครบทั้งสองหน้า");
});

test("(G2.27) dragging from one page to the other moves it, and never leaves two on one page", () => {
  const bar = enter({}, store(), "assassin");
  const ranks = { "assassin.gust": 1 };
  bar.placeSkill("1", "assassin.gust", ranks);
  assert.ok(bar.move("1", "b3"));
  assert.deepEqual([bar.entries()["1"], bar.entries().b3], [undefined, skill("assassin.gust")]);
  bar.placeSkill("2", "assassin.gust", ranks);
  assert.ok(bar.move("2", "b4"));
  const second = Object.entries(bar.entries()).filter(([slot, e]) => barPageOf(slot) === 1 && e?.id === "assassin.gust");
  assert.deepEqual(second.map(([slot]) => slot), ["b4"]);
});
