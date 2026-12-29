// (G2.26 G5.121 เจ้าของสั่ง 29 ธ.ค. 2026) แถบลัดอยู่ค่าล่าสุดเสมอ (เซิร์ฟเวอร์จำให้ทีละตัวละคร) · เรียนสกิลแล้วลงแถบเอง
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import { cleanHotbar, type HotbarSave } from "@upclass/shared/hotbar.ts";
import { HOTBAR_KEYS, HotbarItems } from "../src/logic/hotbar-items.ts";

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
  assert.deepEqual(cleanHotbar({ job: "base", slots: { "1": { kind: "item", id: "a b" }, "2": { kind: "gold", id: "x" }, "3": skill("warrior.skill1"), "9": item("x") }, starter: ["x", 5, "x"], more: 1 }),
    { job: "base", slots: { "3": skill("warrior.skill1") }, starter: ["x"] });
});
