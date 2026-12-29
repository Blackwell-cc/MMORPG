// แถบลัดเฟส 2 (ลูกทีม ง 14 ธันวาคม 2026): ช่อง 1–8 รับสกิล · (G2.12 เจ้าของสั่ง 25 ธ.ค.) ยาก็ทุกช่อง 1–8 · ย้ายที่เก็บเดิมมาให้ยาที่วางไว้อยู่ต่อ
import { test } from "node:test";
import assert from "node:assert/strict";
import { SKILLS } from "@upclass/shared/data/growth.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { cooldownFace } from "../src/art/hud/hud-math.ts";
import {
  DEFAULT_SKILL_ID,
  HOTBAR_ITEMS_KEY,
  HOTBAR_KEYS,
  HOTBAR_LAYOUT_KEY,
  HotbarItems,
  defaultHotbar,
  isPlaceableSkill,
  parseHotbar,
} from "../src/logic/hotbar-items.ts";
import { GAME_RULES } from "../src/config/tuning.ts";

const S = ITEM.hpPotionS;
const M = ITEM.hpPotionM;
/** ดาบกวาดของ Warrior (รหัสเดียวกับท่า) · (G2.12) ตัวละครใหม่ได้ฟันฉับ (DEFAULT_SKILL_ID) แทน */
const SWEEP = GAME_RULES.skillMoveId;
const SLASH = DEFAULT_SKILL_ID;
const skill = (id: string) => ({ kind: "skill" as const, id });
const item = (id: string) => ({ kind: "item" as const, id });
/** (G2.12) กติกาช่องทดสอบจากแถบ Warrior ที่บันทึกไว้ (ช่อง 1 = ดาบกวาด แบบค่าเริ่มต้นเดิม) · ค่าเริ่มต้นของผู้เล่นใหม่ใช้ memory({}) */
const WARRIOR_BAR = { [HOTBAR_LAYOUT_KEY]: JSON.stringify({ "1": skill(SWEEP) }) };

function memory(init: Record<string, string> = WARRIOR_BAR) {
  const data = new Map<string, string>(Object.entries(init));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

test("(G2.12) ค่าเริ่มต้นผู้เล่นใหม่: ช่อง 1 = ฟันฉับ · ช่อง 7 ยาฟื้นพลังขวดเล็ก · ช่อง 8 ยาฟื้นมานาขวดเล็ก · ปุ่ม 1–8", () => {
  assert.deepEqual(HOTBAR_KEYS.slice(0, 10), [..."1234567890"]);
  assert.equal(SLASH, "novice.slash");
  const h = new HotbarItems(memory({}));
  assert.deepEqual(h.entries(), { "1": skill(SLASH), "7": item(ITEM.hpPotionS), "8": item(ITEM.mpPotionS) });
  assert.equal(h.keyOfSkill(SLASH), "1");
  assert.equal(h.get("1"), undefined, "get() เดิมคืนเฉพาะยา");
  assert.deepEqual(h.all(), { "7": ITEM.hpPotionS, "8": ITEM.mpPotionS });
  // แถบ Warrior ที่บันทึกไว้แล้วไม่เปลี่ยน (ผู้เล่นเดิมไม่เสียช่อง)
  assert.deepEqual(new HotbarItems(memory()).entries(), { "1": skill(SWEEP) });
});

test("ย้ายที่เก็บเดิม: ยาที่วางไว้ (upclass.hotbarItems) อยู่ช่องเดิม + สกิลเริ่มต้นช่อง 1 (ไม่ได้ยาค่าเริ่มต้นเพิ่ม) · ไม่เขียนทับ/ลบที่เก็บเดิม · มีที่เก็บใหม่แล้วไม่อ่านที่เดิมอีก", () => {
  const old = JSON.stringify({ "3": S, "6": M, "1": M, Q: S });
  const store = memory({ [HOTBAR_ITEMS_KEY]: old });
  const h = new HotbarItems(store);
  assert.deepEqual(h.entries(), { "1": skill(SLASH), "3": item(S), "6": item(M) });
  assert.equal(store.data.has(HOTBAR_LAYOUT_KEY), false, "แค่อ่าน ยังไม่เขียน");
  assert.ok(h.move("1", "8"));
  assert.deepEqual(JSON.parse(store.data.get(HOTBAR_LAYOUT_KEY)!), { "8": skill(SLASH), "3": item(S), "6": item(M) });
  assert.equal(store.data.get(HOTBAR_ITEMS_KEY), old, "ที่เก็บเดิมไม่ถูกแตะ");
  // ที่เก็บเดิมเปลี่ยนภายหลัง (เช่นเปิดรุ่นเก่า) ไม่มีผล · รีโหลดได้ช่องเดิม
  store.data.set(HOTBAR_ITEMS_KEY, JSON.stringify({ "4": S }));
  assert.deepEqual(new HotbarItems(store).entries(), { "8": skill(SLASH), "3": item(S), "6": item(M) });
  assert.deepEqual(defaultHotbar(undefined), { "1": skill(SLASH), "7": item(ITEM.hpPotionS), "8": item(ITEM.mpPotionS) }, "ผู้เล่นใหม่จริง");
  assert.deepEqual(defaultHotbar("{"), { "1": skill(SLASH) }, "มีที่เก็บเดิม (แม้อ่านไม่ออก) = ผู้เล่นเดิม ไม่ได้ยาเพิ่ม");
});

test("สกิลที่วางได้: มีในเกม เป็นท่ากดใช้ (ไม่ใช่ติดตัว) และเรียนแล้วเมื่อรู้ระดับ", () => {
  assert.equal(isPlaceableSkill(SWEEP), true);
  assert.equal(isPlaceableSkill(SWEEP, { [SWEEP]: 2 }), true);
  assert.equal(isPlaceableSkill(SWEEP, { [SWEEP]: 0 }), false, "ยังไม่เรียน/รีเซ็ต");
  assert.equal(isPlaceableSkill(SWEEP, {}), false);
  // (G5.19) ท่ากดใช้ที่มีในเกมวางได้ (รวมตั้งโล่) · ติดตัวและที่ยังไม่มีในเกมวางไม่ได้
  for (const s of SKILLS.filter((x) => x.id !== SWEEP)) assert.equal(isPlaceableSkill(s.id, { [s.id]: 5 }), s.inGame && s.kind !== "passive", `${s.id} ${s.kind} inGame ${s.inGame}`);
  assert.equal(isPlaceableSkill("warrior.guard", { "warrior.guard": 1 }), true);
  assert.equal(isPlaceableSkill("warrior.guard", { "warrior.guard": 0 }), false, "ยังไม่เรียน");
  for (const id of ["warrior.steadfast", "nope", "", undefined]) assert.equal(isPlaceableSkill(id), false, String(id));
});

test("วางสกิล: ช่องไหนก็ได้ 1–8 · มีช่องเดียว (วางที่ใหม่ = ย้าย) · ทับยาได้ · ช่องผิด/สกิลวางไม่ได้ = ไม่เปลี่ยน", () => {
  const h = new HotbarItems(memory());
  h.assign("3", S);
  assert.equal(h.placeSkill("8", SWEEP), true);
  assert.deepEqual(h.entries(), { "8": skill(SWEEP), "3": item(S) });
  assert.equal(h.placeSkill("8", SWEEP), true, "วางซ้ำที่เดิม");
  assert.equal(h.placeSkill("3", SWEEP), true, "ทับยา");
  assert.deepEqual(h.entries(), { "3": skill(SWEEP) });
  for (const k of ["b", "c1", "Q", "Shift", ""]) assert.equal(h.placeSkill(k, SWEEP), false, k);
  assert.equal(h.placeSkill("2", "warrior.fly"), false, "ไม่มีสกิลนี้");
  assert.equal(h.placeSkill("2", "warrior.hunt"), false, "ติดตัว");
  assert.equal(h.placeSkill("2", SWEEP, { [SWEEP]: 0 }), false, "ยังไม่เรียน");
  assert.deepEqual(h.entries(), { "3": skill(SWEEP) });
});

test("(G2.12) · G2.20 ยา: ทุกช่อง 1–8 วางทับสกิลได้ · วางไม่ได้บอกเหตุผล", () => {
  const h = new HotbarItems(memory());
  assert.equal(h.assignBlock("1", S), undefined, "ช่อง 1 มีดาบกวาด วางทับได้");
  assert.equal(h.assignBlock("2", S), undefined);
  assert.equal(h.assignBlock("8", S), undefined);
  assert.equal(h.assignBlock("Q", S), "potion-keys");
  assert.equal(h.assignBlock("3", ITEM.slimeJelly), "not-usable");
  assert.equal(h.assignBlock("3", S), undefined);
  assert.ok(h.assign("2", S), "ยาลงช่อง 2 ได้");
  assert.ok(h.assign("8", M), "ยาลงช่อง 8 ได้");
  assert.ok(h.clear("2") && h.clear("8"));
  assert.ok(h.move("1", "5"));
  assert.deepEqual(h.entries(), { "5": skill(SWEEP) });
  assert.equal(h.assign("5", S), true, "ยาทับสกิล");
  assert.deepEqual(h.entries(), { "5": item(S) });
});

test("(G2.12) ลากช่องต่อช่อง: ย้าย/สลับได้ทุกช่อง 1–8 ทั้งยาและสกิล", () => {
  const h = new HotbarItems(memory());
  h.assign("3", S);
  h.assign("4", M);
  assert.equal(h.move("3", "3"), false);
  assert.equal(h.move("2", "5"), false, "ต้นทางว่าง");
  assert.equal(h.move("3", "Q"), false, "ช่องผิด");
  assert.ok(h.move("1", "3"), "สกิล↔ยา: ยาไปช่อง 1 ได้");
  assert.deepEqual(h.entries(), { "1": item(S), "3": skill(SWEEP), "4": item(M) });
  assert.ok(h.move("1", "8"), "ยาไปช่อง 8 ที่ว่าง");
  assert.ok(h.move("4", "2"), "ยาไปช่อง 2 ที่ว่าง");
  assert.deepEqual(h.entries(), { "2": item(M), "3": skill(SWEEP), "8": item(S) });
  assert.ok(h.move("3", "1") && h.move("2", "4") && h.move("8", "5"));
  assert.deepEqual(h.entries(), { "1": skill(SWEEP), "4": item(M), "5": item(S) });
  assert.ok(h.move("1", "5"), "สกิล↔ยา");
  assert.ok(h.move("5", "3"), "สกิลไปช่องว่าง");
  assert.deepEqual(h.entries(), { "1": item(S), "3": skill(SWEEP), "4": item(M) });
  assert.ok(h.move("1", "5"));
  assert.ok(h.move("3", "2"));
  assert.ok(h.move("4", "5"), "ยา↔ยา");
  assert.deepEqual(h.entries(), { "2": skill(SWEEP), "4": item(S), "5": item(M) });
});

test("(G2.20) ลากออก: ทั้งยาและสกิลออกได้ เปิดเกมใหม่แล้วไม่กลับมา · สกิลทับสกิลได้", () => {
  const store = memory();
  const h = new HotbarItems(store);
  h.assign("6", S);
  assert.equal(h.clear("6"), true);
  assert.equal(h.placeSkill("2", "warrior.thrust"), true);
  assert.equal(h.placeSkill("1", "warrior.thrust"), true, "ทับดาบกวาด");
  assert.deepEqual(h.entries(), { "1": skill("warrior.thrust") });
  assert.equal(h.clear("1"), true);
  assert.equal(h.clear("1"), false, "ช่องว่างแล้ว");
  assert.deepEqual(h.entries(), {});
  assert.deepEqual(new HotbarItems(store).entries(), {}, "แถบว่างจำไว้ ไม่ใช้ค่าเริ่มต้น");
  assert.equal(h.keyOfSkill(SWEEP), undefined);
});

test("อ่านที่เก็บใหม่: ช่องผิด สกิลวางไม่ได้ ของซ้ำ ทิ้งไป (G2.12 ยาช่องไหนก็ได้) · อ่านไม่ออก = ใช้ค่าเริ่มต้น · {} = ว่างจริง", () => {
  const raw = JSON.stringify({
    "1": skill(SWEEP),
    "2": item(S),
    "3": item(S),
    "4": item(S),
    "5": skill("warrior.hunt"),
    "6": { kind: "item", id: 7 },
    "7": "potion",
    "8": skill(SWEEP),
    "9": item(M),
    Q: skill(SWEEP),
  });
  assert.deepEqual(parseHotbar(raw), { "1": skill(SWEEP), "2": item(S), "9": item(M) }, "ยาซ้ำ เก็บช่องแรก");
  for (const bad of [null, undefined, "", "{", "[]", "null", "5"]) assert.equal(parseHotbar(bad), undefined, String(bad));
  assert.deepEqual(parseHotbar("{}"), {});
  assert.deepEqual(new HotbarItems(memory({ [HOTBAR_LAYOUT_KEY]: "{" })).entries(), { "1": skill(SLASH), "7": item(ITEM.hpPotionS), "8": item(ITEM.mpPotionS) });
  assert.deepEqual(new HotbarItems(memory({ [HOTBAR_LAYOUT_KEY]: "{}", [HOTBAR_ITEMS_KEY]: JSON.stringify({ "3": S }) })).entries(), {});
});

test("หน้าช่องสกิล: ชื่อไทย คูลดาวน์จากฉาก จางเมื่อยังไม่เรียน · หน้าช่องยาเดิมไม่รวมสกิล", () => {
  const h = new HotbarItems(memory());
  h.assign("3", S);
  const cd = cooldownFace(1500, 3000);
  const asked: string[] = [];
  const faces = h.skillFaces((id) => (asked.push(id), cd));
  assert.deepEqual(faces, [{ key: "1", skillId: SWEEP, name: "ดาบกวาด", dim: false, cooldown: cd }]);
  assert.deepEqual(asked, [SWEEP]);
  assert.equal(h.skillFaces(() => cd, { [SWEEP]: 0 })[0]?.dim, true);
  assert.deepEqual(h.faces([{ itemTypeId: S, qty: 2 }], 0, 0).map((f) => f.key), ["3"]);
});

test("Archer learns into free slots, keeps potions, swaps keys and remembers removals independently",()=>{
  const db=memory();
  const slot="archer.hunter";
  const ranks={"archer.volley":1,"archer.pierce":1,"archer.wing":1,"archer.tempest":1,"archer.brand":2,"archer.rain":1};
  const h=new HotbarItems(db,slot);
  const learned={...ranks,"archer.ember":3};
  h.syncArcher(learned);
  assert.equal(h.keyOfSkill("archer.ember"),undefined);
  assert.equal(h.placeSkill("7","archer.ember",learned),false);
  assert.deepEqual(HOTBAR_KEYS.slice(0,6).map(k=>h.entry(k)?.id),Object.keys(ranks));
  assert.ok(h.move("3","1"));
  assert.ok(h.clear("4"));
  h.syncArcher(ranks);
  const reload=new HotbarItems(db,slot);
  reload.syncArcher(ranks);
  assert.equal(reload.entry("1")?.id,"archer.wing");
  assert.equal(reload.entry("4"),undefined);
  assert.equal(reload.placeSkill("2","archer.tempest",{"archer.tempest":0}),false);
  assert.ok(reload.placeSkill("2","archer.tempest",ranks));
  assert.equal(reload.placeSkill("8",SWEEP),false);
  const warrior=new HotbarItems(db);
  assert.equal(warrior.entry("1")?.id,SWEEP);
  assert.equal(warrior.placeSkill("3","archer.brand",ranks),false);
  const fresh=new HotbarItems(db,"archer.other");
  fresh.assign("3",S);
  fresh.assign("5",M);
  fresh.syncArcher(ranks);
  assert.equal(fresh.get("3"),S);
  assert.equal(fresh.get("5"),M);
  assert.ok(fresh.keyOfSkill("archer.wing"));
  assert.ok(fresh.keyOfSkill("archer.brand"));
  assert.ok(fresh.keyOfSkill("archer.rain"));
  const potions=new HotbarItems(db,"archer.potions");
  potions.assign("6",S);
  potions.syncArcher(ranks);
  assert.equal(potions.get("6"),S);
  assert.equal(potions.keyOfSkill("archer.rain"),"8");
});

test("Burst learns in 7, respects a potion and persists a moved slot",()=>{
  const db=memory();
  const ranks={"archer.volley":1,"archer.brand":3,"archer.rain":1,"archer.ember":1,"archer.burst":1};
  const h=new HotbarItems(db,"archer.burst");
  h.syncArcher(ranks);
  assert.equal(h.keyOfSkill("archer.burst"),"7");
  assert.ok(h.move("7","4"));
  const reload=new HotbarItems(db,"archer.burst");
  reload.syncArcher(ranks);
  assert.equal(reload.keyOfSkill("archer.burst"),"4");
  const reserved=new HotbarItems(db,"archer.fire");
  reserved.assign("7",S);
  reserved.syncArcher(ranks);
  assert.equal(reserved.get("7"),S);
  assert.equal(reserved.keyOfSkill("archer.burst"),"8");
});

test("Seed starts in 8 and sync never overwrites an existing binding",()=>{
  const db=memory(), ranks={"archer.volley":1,"archer.brand":1,"archer.seed":1};
  const h=new HotbarItems(db,"archer.seed");
  h.syncArcher(ranks);
  assert.equal(h.keyOfSkill("archer.seed"),"8");
  assert.ok(h.move("8","3"));
  const again=new HotbarItems(db,"archer.seed");
  again.syncArcher(ranks);
  assert.equal(again.keyOfSkill("archer.seed"),"3");
  const moved=new HotbarItems(db,"archer.reserved");
  moved.syncArcher({"archer.volley":1,"archer.brand":1});
  assert.ok(moved.move("5","8"));
  moved.syncArcher(ranks);
  assert.equal(moved.keyOfSkill("archer.brand"),"8");
  assert.ok(moved.keyOfSkill("archer.seed"));
});

test("Thorns pairs with Seed without replacing Burst, a potion or a full bar",()=>{
  const db=memory();
  const ranks={"archer.volley":1,"archer.brand":1,"archer.seed":2,"archer.thorns":1};
  const h=new HotbarItems(db,"archer.thorns");
  h.syncArcher(ranks);
  assert.equal(h.keyOfSkill("archer.seed"),"8");
  assert.equal(h.keyOfSkill("archer.thorns"),"7");
  const reload=new HotbarItems(db,"archer.thorns");
  reload.syncArcher({...ranks,"archer.burst":1});
  assert.equal(reload.keyOfSkill("archer.thorns"),"7");
  assert.equal(reload.keyOfSkill("archer.burst"),"6");
  const reserved=new HotbarItems(db,"archer.forest");
  reserved.assign("7",S);
  reserved.syncArcher(ranks);
  assert.equal(reserved.keyOfSkill("archer.thorns"),"6");
  assert.equal(reserved.get("7"),S);
  const full=new HotbarItems(db,"archer.everything");
  full.syncArcher({...ranks,"archer.pierce":1,"archer.wing":1,"archer.tempest":1,"archer.rain":1,"archer.burst":1});
  assert.equal(full.keyOfSkill("archer.thorns"),"9","แปดช่องแรกเต็ม = ช่อง 9 (G2.27)");
  assert.equal(full.keyOfSkill("archer.burst"),"7");
  assert.equal(full.keyOfSkill("archer.seed"),"8");
});

test("Roots takes slot 6 beside Thorns and Seed without replacing assigned keys or potions",()=>{
  const db=memory(), ranks={"archer.volley":1,"archer.brand":1,"archer.seed":3,"archer.thorns":1,"archer.dew":1,"archer.roots":3};
  const h=new HotbarItems(db,"archer.roots");
  h.syncArcher(ranks);
  assert.equal(h.keyOfSkill("archer.roots"),"6");
  assert.equal(h.keyOfSkill("archer.dew"),undefined);
  assert.ok(h.move("6","2"));
  const again=new HotbarItems(db,"archer.roots");
  again.syncArcher(ranks);
  assert.equal(again.keyOfSkill("archer.roots"),"2");
  const reserved=new HotbarItems(db,"archer.leaves");
  reserved.assign("6",S);
  reserved.syncArcher(ranks);
  assert.equal(reserved.keyOfSkill("archer.roots"),"4");
  assert.equal(reserved.get("6"),S);
});

test("Assassin learns Gust in the first free slot and remembers moves separately from Warrior", () => {
  const db = memory();
  const ranks={"assassin.gust":1};
  const bar=new HotbarItems(db,"assassin.main.default");
  bar.syncTree("assassin",{});
  assert.equal(bar.entry("1"),undefined);
  assert.equal(bar.placeSkill("1","assassin.gust",{}),false);
  bar.syncTree("assassin",ranks);
  assert.deepEqual(bar.entry("1"),skill("assassin.gust"));
  assert.equal(bar.move("1","4"),true);
  const reopened=new HotbarItems(db,"assassin.main.default");
  reopened.syncTree("assassin",ranks);
  assert.deepEqual(reopened.entry("4"),skill("assassin.gust"));
  assert.equal(reopened.entry("1"),undefined);
  assert.deepEqual(new HotbarItems(db).entry("1"),skill(SWEEP));
});
