// (G2.12 แชมป์ 25 ธ.ค. เจ้าของสั่ง) แถบลัดของตัวละครใหม่และ Novice
// ผู้เล่นใหม่: ช่อง 1 = ฟันฉับ ช่อง 7 = ยาฟื้นพลังขวดเล็ก ช่อง 8 = ยาฟื้นมานาขวดเล็ก
// ผัง Novice: ดาบกวาดที่ค้างในช่อง → ฟันฉับ · ผัง Warrior กลับกัน · AUTO ของ Novice ใช้ฟันฉับ
// กดฟันฉับ/โล่ผลัก = ส่งและเล่นเป็นท่าเดิม (ดาบกวาด/กระแทกโล่) มานาตามตาราง Novice · พักหายใจลึกส่งทางแยก
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ITEM } from "@upclass/shared/data/items.ts";
import { DEFAULT_SKILL_ID, HOTBAR_LAYOUT_KEY, HOTBAR_STARTER_KEY, HotbarItems } from "../src/logic/hotbar-items.ts";
import { skillMoveOf, skillMpOf } from "../src/logic/novice-tree.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8");
const skill = (id: string) => ({ kind: "skill" as const, id });
const item = (id: string) => ({ kind: "item" as const, id });
const HP = ITEM.hpPotionS;
const MP = ITEM.mpPotionS;

function memory(layout?: Record<string, unknown>) {
  const data = new Map<string, string>();
  if (layout) data.set(HOTBAR_LAYOUT_KEY, JSON.stringify(layout));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

test("ผู้เล่นใหม่: ช่อง 1 ฟันฉับ · ช่อง 7 ยาฟื้นพลังขวดเล็ก · ช่อง 8 ยาฟื้นมานาขวดเล็ก", () => {
  assert.equal(DEFAULT_SKILL_ID, "novice.slash");
  const h = new HotbarItems(memory());
  assert.deepEqual(h.entries(), { "1": skill("novice.slash"), "7": item(HP), "8": item(MP) });
  // ยาหมด = ช่องยังจำไว้แต่จาง
  assert.deepEqual(h.faces([], 0, 0).map((f) => [f.key, f.dim]), [["7", true], ["8", true]]);
});

test("ผัง Novice: ดาบกวาด → ฟันฉับ กระแทกโล่ → โล่ผลัก ช่องเดิม · สกิล Warrior อื่นออก · ยาไม่แตะ · บันทึก", () => {
  const store = memory({ "1": skill("warrior.skill1"), "2": skill("warrior.thrust"), "3": skill("warrior.bash"), "5": item(HP) });
  const h = new HotbarItems(store);
  assert.equal(h.syncTree("novice"), true);
  assert.deepEqual(h.entries(), { "1": skill("novice.slash"), "3": skill("novice.push"), "5": item(HP) });
  assert.deepEqual(JSON.parse(store.data.get(HOTBAR_LAYOUT_KEY)!), { "1": skill("novice.slash"), "3": skill("novice.push"), "5": item(HP) });
  assert.equal(h.syncTree("novice"), false, "ครั้งที่สองไม่เปลี่ยน");
  assert.equal(h.keepSkills, true, "ไม่ดู keepSkills: เกมเปลี่ยนให้");
});

test("Novice เก่าที่สกิล Warrior ค้างในช่อง (ไม่มีดาบกวาด) ได้ฟันฉับในช่องนั้นแทน", () => {
  const h = new HotbarItems(memory({ "4": skill("warrior.thrust"), "6": skill("warrior.cleave"), "7": item(HP) }));
  assert.equal(h.syncTree("novice"), true);
  assert.deepEqual(h.entries(), { "4": skill("novice.slash"), "7": item(HP) });
  // มีฟันฉับอยู่แล้ว: ดาบกวาดซ้ำเอาออก ไม่ลงสองช่อง
  const twice = new HotbarItems(memory({ "1": skill("novice.slash"), "2": skill("warrior.skill1") }));
  assert.equal(twice.syncTree("novice"), true);
  assert.deepEqual(twice.entries(), { "1": skill("novice.slash") });
});

test("ผัง Warrior (และเซิร์ฟเวอร์เดิมที่ไม่ส่ง skillTree): ฟันฉับ → ดาบกวาด โล่ผลัก → กระแทกโล่ พักหายใจลึกออก", () => {
  const fresh = new HotbarItems(memory());
  assert.equal(fresh.syncTree("warrior"), true);
  assert.deepEqual(fresh.entries(), { "1": skill("warrior.skill1"), "7": item(HP), "8": item(MP) });
  const old = new HotbarItems(memory({ "1": skill("novice.slash"), "2": skill("novice.breath"), "3": skill("novice.push") }));
  assert.equal(old.syncTree(undefined), true, "ไม่มี skillTree = ผังเดิม Warrior");
  assert.deepEqual(old.entries(), { "1": skill("warrior.skill1"), "3": skill("warrior.bash") });
  const breathOnly = new HotbarItems(memory({ "2": skill("novice.breath") }));
  breathOnly.syncTree("warrior");
  assert.deepEqual(breathOnly.entries(), { "2": skill("warrior.skill1") }, "ไม่มีดาบกวาด = ลงช่องที่เพิ่งว่าง");
  const warrior = new HotbarItems(memory({ "1": skill("warrior.skill1"), "4": item(HP) }));
  assert.equal(warrior.syncTree("warrior"), false, "แถบ Warrior เดิมไม่เปลี่ยน");
});

test("แถบอาชีพ Archer/Mage ตัวลองชุด และผัง archer/mage ไม่เปลี่ยน", () => {
  const bar = { "1": skill("warrior.skill1"), "2": skill("novice.slash") };
  const archerSlot = new HotbarItems(memory(), "archer.test");
  assert.equal(archerSlot.syncTree("novice"), false);
  const mageSlot = new HotbarItems(memory(), "mage.test");
  assert.equal(mageSlot.syncTree("warrior"), false);
  const job = new HotbarItems(memory(bar));
  job.setJob("mage");
  assert.equal(job.syncTree("novice"), false, "เปลี่ยนอาชีพเป็น Mage แล้วใช้แถบ Mage");
  const other = new HotbarItems(memory(bar));
  assert.equal(other.syncTree("archer"), false);
  assert.equal(other.syncTree("mage"), false);
  assert.deepEqual(other.entries(), bar);
});

test("กดสกิล Novice: ส่งและเล่นเป็นท่าเดิม · มานาตามตาราง Novice (ฟันฉับ 6 ไม่ใช่ 8)", () => {
  assert.equal(skillMoveOf("novice.slash"), "warrior.skill1");
  assert.equal(skillMoveOf("novice.push"), "warrior.bash");
  assert.equal(skillMoveOf("novice.breath"), "novice.breath", "ไม่มีท่า ฉากส่งทางแยก");
  assert.equal(skillMoveOf("warrior.thrust"), "warrior.thrust");
  assert.equal(skillMpOf("novice.slash"), 6);
  assert.equal(skillMpOf("novice.push"), 8);
  assert.equal(skillMpOf("novice.breath"), 10);
  assert.equal(skillMpOf("warrior.skill1"), 8, "Warrior จ่ายมานาดาบกวาด");
  assert.equal(skillMpOf("warrior.skill1", true), 6, "ผัง Novice กดดาบกวาด = ฟันฉับ แบบเดียวกับเซิร์ฟเวอร์");
  assert.equal(skillMpOf("warrior.bash", true), 8);
  assert.equal(skillMpOf("warrior.thrust", true), 12, "สกิลที่ไม่มีคู่ Novice ใช้มานาเดิม");
});

test("ฉาก: แถบส่งท่าเดิม พักหายใจลึกส่งทางแยก ผังจาก growth มานาตามผัง · AUTO ใช้ท่าเดิมและมานา Novice", () => {
  const scene = read("src/scenes/FieldScene.ts");
  assert.match(scene, /return skill === undefined \? undefined : skillMoveOf\(skill\);/);
  assert.match(scene, /if \(skill === NOVICE_BREATH\) \{\s+this\.castBreath\(\);/);
  assert.match(scene, /kind: "skill", skillId: NOVICE_BREATH/);
  assert.match(scene, /this\.potions\.slots\.syncTree\(g\.skillTree\);/);
  assert.match(scene, /this\.knownMp < skillMpOf\(skillId, this\.skillTree === "novice"\)/);
  assert.match(scene, /if \(e\.moveId === NOVICE_BREATH\) \{[\s\S]{0,400}?this\.breathReadyAt = e\.startedAt/);
  assert.match(scene, /TH\.hotbar\.breathHealed\(e\.healed \?\? 0\)/);
  const auto = read("src/scenes/auto-control.ts");
  assert.match(auto, /const moveId = skillMoveOf\(id\);/);
  assert.match(auto, /mp >= skillMpOf\(id\) \? \[\{id:moveId,reach:skillReach\(move\)\}\]/);
});

test("ยาเริ่มต้นจากเซิร์ฟเวอร์ (main: HP 5 MP 5) ลงช่อง 7 8 ที่ว่างของแถบที่บันทึกไว้แล้ว · ไม่แทนของผู้เล่น · ชนิดละครั้ง", () => {
  const bag = (...ids: string[]) => ids.map((itemTypeId) => ({ itemTypeId, qty: 5 }));
  const store = memory({ "1": skill("warrior.skill1"), "3": item(ITEM.hpPotionM) });
  const h = new HotbarItems(store);
  assert.equal(h.fillStarterPotions([]), false, "ยังไม่มียาในกระเป๋า = รอ");
  assert.equal(store.data.has(HOTBAR_STARTER_KEY), false);
  assert.equal(h.fillStarterPotions(bag(HP)), true, "HP มาก่อน");
  assert.deepEqual(h.entries(), { "1": skill("warrior.skill1"), "3": item(ITEM.hpPotionM), "7": item(HP) });
  assert.equal(h.fillStarterPotions(bag(HP, MP)), true, "MP มาทีหลังก็ได้");
  assert.deepEqual(h.entries(), { "1": skill("warrior.skill1"), "3": item(ITEM.hpPotionM), "7": item(HP), "8": item(MP) });
  assert.deepEqual(JSON.parse(store.data.get(HOTBAR_LAYOUT_KEY)!), h.entries(), "บันทึกแล้ว");
  // ผู้เล่นเอาออกแล้วไม่กลับมาเอง ทั้งหน้านี้และหลังรีโหลด
  h.clear("7");
  assert.equal(h.fillStarterPotions(bag(HP, MP)), false);
  assert.equal(new HotbarItems(store).fillStarterPotions(bag(HP, MP)), false);
  assert.equal(new HotbarItems(store).entry("7"), undefined);

  // ช่องไม่ว่าง หรือยาชนิดนั้นอยู่ช่องอื่นแล้ว = ไม่วางซ้ำ ไม่แทน
  const busy = new HotbarItems(memory({ "2": item(HP), "7": skill("warrior.skill1"), "8": item(ITEM.mpPotionM) }));
  assert.equal(busy.fillStarterPotions(bag(HP, MP)), false);
  assert.deepEqual(busy.entries(), { "2": item(HP), "7": skill("warrior.skill1"), "8": item(ITEM.mpPotionM) });

  // ผู้เล่นใหม่ (ค่าเริ่มต้นมียาแล้ว) ไม่เปลี่ยน · แถบตัวลองชุดไม่เติม
  const fresh = new HotbarItems(memory());
  assert.equal(fresh.fillStarterPotions(bag(HP, MP)), false);
  assert.deepEqual(fresh.all(), { "7": HP, "8": MP });
  const trial = new HotbarItems(memory(), "archer.main.default");
  assert.equal(trial.fillStarterPotions(bag(HP, MP)), false);
  assert.deepEqual(trial.all(), {});
  // ที่เก็บอ่านไม่ได้ = ใช้ได้ในหน้านี้
  const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } } as unknown as Storage;
  const b = new HotbarItems(broken);
  b.clear("7");
  assert.equal(b.fillStarterPotions(bag(HP)), true);
  assert.equal(b.fillStarterPotions(bag(HP)), false);
});

test("ฉาก: แถบยาเติมยาเริ่มต้นจากกระเป๋าทุกเฟรมก่อนวาดหน้าช่อง", () => {
  assert.match(read("src/scenes/potion-control.ts"), /this\.slots\.fillStarterPotions\(bag\);\s+this\.host\.hud\.setItemSlots\?\.\(this\.slots\.faces\(bag,/);
});
