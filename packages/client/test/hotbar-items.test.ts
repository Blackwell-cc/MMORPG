import { playerSlot } from "../src/logic/player-slot.ts";
// ร้านยารอบ 2: ช่องลัด 3–7 ใส่ยาที่ลากมาเอง · เพิ่มโดยหัวหน้า 14 ธันวาคม 2026
// (G2.12 เจ้าของสั่ง 25 ธ.ค.) รับยาทุกช่อง 1–8 (Shift / คลิก / Q ไม่รับ) · ย้าย สลับ ลากออก · จำนวนรวมทุกกอง หมดแล้วจาง · คูลดาวน์ร่วม · จำในเครื่องนี้
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONSUMABLES } from "@upclass/shared/data/consumables.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { canAssign, DEFAULT_SKILL_ID, HOTBAR_ITEMS_KEY, HOTBAR_LAYOUT_KEY, HotbarItems, ITEM_SLOT_KEYS, parseItemSlots } from "../src/logic/hotbar-items.ts";

const S = ITEM.hpPotionS;
const M = ITEM.hpPotionM;
const L = ITEM.hpPotionL;

/** initial = ที่เก็บเดิม (ร้านยารอบ 2) · ไม่ให้ = (G2.12) แถบที่บันทึกไว้แล้วมีแค่สกิลเริ่มต้นช่อง 1 (ไม่ได้ยาค่าเริ่มต้นช่อง 7 8 ของผู้เล่นใหม่) */
function memory(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(HOTBAR_ITEMS_KEY, initial);
  else data.set(HOTBAR_LAYOUT_KEY, JSON.stringify({ "1": { kind: "skill", id: DEFAULT_SKILL_ID } }));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

test("(G2.12) ช่องที่รับยา: ทุกช่องทั้งสองหน้า (G2.27) · ช่อง Shift / คลิก / Q ไม่รับ · ของที่ไม่ใช่ยา (เยลลี่ เหรียญ) ไม่รับ", () => {
  assert.deepEqual([...ITEM_SLOT_KEYS], [..."1234567890", ...[..."1234567890"].map((k) => `b${k}`)]);
  for (const key of ITEM_SLOT_KEYS) for (const t of [S, M, L]) assert.equal(canAssign(key, t), true, `${key} ${t}`);
  for (const key of ["Shift", "SHIFT", "คลิก", "Q", "", "b", "11", "c1", "dash", "basic", "skill1"]) assert.equal(canAssign(key, S), false, key);
  for (const t of [ITEM.slimeJelly, ITEM.coin, "potion.unknown", undefined]) assert.equal(canAssign("3", t), false, String(t));
  const h = new HotbarItems(memory());
  assert.equal(h.assign("Q", S), false);
  assert.equal(h.assign("3", ITEM.slimeJelly), false);
  assert.deepEqual(h.all(), {});
});

test("วาง ย้าย สลับ ลากออก · ยาชนิดเดียวกันวางช่องใหม่ = ย้ายจากช่องเดิม", () => {
  const h = new HotbarItems(memory());
  assert.equal(h.assign("3", S), true);
  assert.equal(h.assign("4", M), true);
  assert.equal(h.get("3"), S);
  assert.equal(h.assign("7", S), true);
  assert.deepEqual(h.all(), { "4": M, "7": S });
  assert.equal(h.move("4", "7"), true, "สลับ");
  assert.deepEqual(h.all(), { "4": S, "7": M });
  assert.equal(h.move("4", "5"), true, "ย้ายไปช่องว่าง");
  assert.deepEqual(h.all(), { "5": S, "7": M });
  assert.equal(h.move("3", "5"), false, "ช่องต้นทางว่าง");
  assert.equal(h.clear("5"), true);
  assert.equal(h.clear("5"), false);
  assert.deepEqual(h.all(), { "7": M });
});

test("หน้าช่อง: จำนวนรวมทุกกอง · หมด = จาง (ช่องยังจำ) · คูลดาวน์เดียวกันทุกช่อง (ร่วมทุกขนาด)", () => {
  const h = new HotbarItems(memory());
  h.assign("3", S);
  h.assign("5", L);
  const bag = [{ itemTypeId: S, qty: 4 }, { itemTypeId: S, qty: 3 }, { itemTypeId: M, qty: 9 }];
  const ready = h.faces(bag, 10_000, 9_000);
  assert.deepEqual(ready.map((f) => [f.key, f.itemTypeId, f.count, f.dim, f.cooldown.active]), [["3", S, 7, false, false], ["5", L, 0, true, false]]);
  const total = CONSUMABLES[S]!.cooldownMs;
  const cooling = h.faces(bag, 10_000, 10_000 + total / 2);
  for (const f of cooling) {
    assert.equal(f.cooldown.active, true, f.key);
    assert.equal(f.cooldown.fraction, 0.5, f.key);
  }
  assert.equal(h.get("5"), L, "ยาหมดแล้วช่องยังจำไว้");
});

test("จำไว้ในเครื่องนี้: เขียนทุกการเปลี่ยน อ่านกลับได้ · ค่าเสีย/ช่องผิด/ของที่ไม่ใช่ยา ทิ้งไป · ที่เก็บพัง = ใช้ได้แต่ไม่จำ", () => {
  const store = memory();
  const h = new HotbarItems(store);
  h.assign("3", S);
  h.assign("6", L);
  // (ลูกทีม ง เฟส 2) เขียนที่เก็บใหม่ทั้ง 8 ช่อง (ช่อง 1 = ดาบกวาดตามค่าเริ่มต้น) · ที่เก็บเดิมไม่ถูกเขียน
  assert.deepEqual(JSON.parse(store.data.get(HOTBAR_LAYOUT_KEY)!), { "1": { kind: "skill", id: DEFAULT_SKILL_ID }, "3": { kind: "item", id: S }, "6": { kind: "item", id: L } });
  assert.equal(store.data.has(HOTBAR_ITEMS_KEY), false);
  assert.deepEqual(new HotbarItems(store).all(), { "3": S, "6": L });

  // ที่เก็บเดิมมีแค่ 3–7: ของในช่องอื่นของที่เก็บเดิมเป็นค่าเสีย ทิ้งไป (ไม่ทับดาบกวาดช่อง 1)
  assert.deepEqual(parseItemSlots(JSON.stringify({ "3": S, Q: M, "1": L, "8": L, "4": ITEM.slimeJelly, "5": 42, "7": M })), { "3": S, "7": M });
  for (const raw of [null, undefined, "", "{", "[]", "null", "5"]) assert.deepEqual(parseItemSlots(raw), {}, String(raw));

  const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  const b = new HotbarItems(broken);
  assert.equal(b.assign("4", M), true);
  assert.equal(b.get("4"), M);
  // (G2.12) ไม่มีที่เก็บเลย = ผู้เล่นใหม่: ยาขวดเล็กช่อง 7 และ 8
  assert.deepEqual(new HotbarItems(undefined).all(), { "7": ITEM.hpPotionS, "8": ITEM.mpPotionS });
});

test("(ยา MP · ลูกทีม ข 14 ธ.ค.) ยา MP วางช่องลัดได้ · คูลดาวน์ตามกลุ่ม: ยา HP ติดคูลดาวน์ ช่องยา MP ไม่ติด (readyAt ต่อชนิด)", () => {
  const MP = ITEM.mpPotionM;
  for (const t of [ITEM.mpPotionS, MP, ITEM.mpPotionL]) assert.equal(canAssign("4", t), true, t);
  const h = new HotbarItems(memory());
  h.assign("3", S);
  h.assign("4", MP);
  const bag = [{ itemTypeId: S, qty: 2 }, { itemTypeId: MP, qty: 1 }];
  const total = CONSUMABLES[S]!.cooldownMs;
  const faces = h.faces(bag, 10_000, (id) => (CONSUMABLES[id]!.cooldownGroup === "hp" ? 10_000 + total / 2 : 0));
  assert.deepEqual(faces.map((f) => [f.key, f.cooldown.active]), [["3", true], ["4", false]]);
});

test("Mage and Warrior keep independent keys, potion slots and skill shortcuts", () => {
  const store = memory();
  const mage = playerSlot("?mage=1");
  const extra = playerSlot("?mage=1&slot=picker-extra");
  const warrior = playerSlot("?play=warrior");
  assert.equal(warrior, "");
  assert.equal(new Set([mage, extra, warrior, playerSlot("?slot=picker-extra"), playerSlot("?slot=mage.main.default")]).size, 5);
  const w = new HotbarItems(store, warrior);
  assert.equal(w.assign("3", S), true);
  const m = new HotbarItems(store, mage);
  assert.equal(m.entry("1"), undefined);
  assert.equal(m.get("3"), undefined);
  assert.equal(m.assign("3", M), true);
  assert.equal(new HotbarItems(store, warrior).get("3"), S);
  assert.equal(new HotbarItems(store, mage).get("3"), M);
  assert.equal(new HotbarItems(store, extra).get("3"), undefined);
});

test("G5.31 Archer and its secondary slot are separate from Mage and Warrior",()=>{
  const store=memory();
  const archer=playerSlot("?archer=1"), extra=playerSlot("?archer=1&slot=picker-extra");
  const others=["?mage=1","?play=warrior","?slot=archer.main.default","?mage=1&slot=picker-extra"].map(playerSlot);
  assert.equal(new Set([archer,extra,...others]).size,6);
  const bar=new HotbarItems(store,archer);
  assert.equal(bar.entry("1"),undefined);
  assert.equal(bar.assign("3",M),true);
  assert.equal(new HotbarItems(store,archer).get("3"),M);
  for(const slot of [extra,...others])assert.equal(new HotbarItems(store,slot).get("3"),undefined);
});
