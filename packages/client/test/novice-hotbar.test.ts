// (G2.12 แชมป์ 25 ธ.ค. เจ้าของสั่ง) แถบลัดของตัวละครใหม่และ Novice
// ผู้เล่นใหม่: ช่อง 1 = ฟันฉับ ช่อง 7 = ยาฟื้นพลังขวดเล็ก ช่อง 8 = ยาฟื้นมานาขวดเล็ก
// ผัง Novice: ดาบกวาดที่ค้างในช่อง → ฟันฉับ · ผัง Warrior กลับกัน · AUTO ของ Novice ใช้ฟันฉับ
// กดฟันฉับ/โล่ผลัก = ส่งและเล่นเป็นท่าเดิม (ดาบกวาด/กระแทกโล่) มานาตามตาราง Novice · พักหายใจลึกส่งทางแยก
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ITEM } from "@upclass/shared/data/items.ts";
import { DEFAULT_SKILL_ID, HOTBAR_LAYOUT_KEY, HOTBAR_STARTER_KEY, HOTBAR_TREE_KEY, HOTBAR_TREE_LAST_KEY, HotbarItems } from "../src/logic/hotbar-items.ts";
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

test("ผัง Warrior (และเซิร์ฟเวอร์เดิมที่ไม่ส่ง skillTree): (G5.92) สกิล Novice ทุกท่าออก ไม่มีสกิล Warrior ลงเอง ยาอยู่ต่อ", () => {
  // (G5.92 เจ้าของสั่ง 25 ธ.ค.) สกิลอาชีพเริ่ม 0: สกิล Novice ออกจากแถบ ไม่แปลงเป็นสกิล Warrior ผู้เล่นลงแต้มแล้วลากเอง · ยาอยู่ต่อ
  const fresh = new HotbarItems(memory());
  assert.equal(fresh.syncTree("warrior"), true);
  assert.deepEqual(fresh.entries(), { "7": item(HP), "8": item(MP) });
  const old = new HotbarItems(memory({ "1": skill("novice.slash"), "2": skill("novice.breath"), "3": skill("novice.push") }));
  assert.equal(old.syncTree(undefined), true, "ไม่มี skillTree = ผังเดิม Warrior");
  assert.deepEqual(old.entries(), {});
  const breathOnly = new HotbarItems(memory({ "2": skill("novice.breath") }));
  breathOnly.syncTree("warrior", { "warrior.skill1": 2 });
  assert.deepEqual(breathOnly.entries(), {}, "เรียนแล้วก็ไม่ลงเอง");
  assert.equal(breathOnly.placeSkill("2", "warrior.skill1", { "warrior.skill1": 2 }), true, "ลากเองได้");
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
  assert.equal(skillMpOf("novice.slash", undefined), 6);
  assert.equal(skillMpOf("novice.push", undefined), 8);
  assert.equal(skillMpOf("novice.breath", undefined), 10);
  assert.equal(skillMpOf("warrior.skill1", undefined), 8, "Warrior จ่ายมานาดาบกวาด");
  assert.equal(skillMpOf("warrior.skill1", undefined, true), 6, "ผัง Novice กดดาบกวาด = ฟันฉับ แบบเดียวกับเซิร์ฟเวอร์");
  assert.equal(skillMpOf("warrior.bash", undefined, true), 8);
  assert.equal(skillMpOf("warrior.thrust", undefined, true), 12, "สกิลที่ไม่มีคู่ Novice ใช้มานาเดิม");
});

test("ฉาก: แถบส่งท่าเดิม พักหายใจลึกส่งทางแยก ผังจาก growth มานาตามผัง · AUTO ใช้ท่าเดิมและมานา Novice", () => {
  const scene = read("src/scenes/FieldScene.ts");
  assert.match(scene, /return skill === undefined \? undefined : skillMoveOf\(skill\);/);
  assert.match(scene, /if \(skill === NOVICE_BREATH\) \{\s+this\.castBreath\(\);/);
  assert.match(scene, /kind: "skill", skillId: NOVICE_BREATH/);
  assert.match(scene, /this\.potions\.slots\.syncTree\(g\.skillTree, this\.knownSkillRanks\);/);
  assert.match(scene, /this\.knownMp < skillMpOf\(skillId, this\.knownSkillRanks, this\.skillTree === "novice"\)/);
  assert.match(scene, /if \(e\.moveId === NOVICE_BREATH\) \{[\s\S]{0,400}?this\.breathReadyAt = e\.startedAt/);
  assert.match(scene, /TH\.hotbar\.breathHealed\(e\.healed \?\? 0\)/);
  const auto = read("src/scenes/auto-control.ts");
  assert.match(auto, /const moveId = skillMoveOf\(id\);/);
  assert.match(auto, /mp >= skillMpOf\(id, ranks\) \? \[\{id:moveId,reach:skillReach\(move\)\}\]/);
});

test("ยาเริ่มต้นจากเซิร์ฟเวอร์ ลงช่อง 7 8 ที่ว่างของแถบที่บันทึกไว้แล้ว · ไม่แทนของผู้เล่น · ชนิดละครั้ง", () => {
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

// ---- (G2.13 แชมป์ 25 ธ.ค. 2026 หัวหน้าสั่ง) แถบเก็บต่อเบราว์เซอร์: Warrior กับ Novice ในเบราว์เซอร์เดียวไม่ลบสกิลของกัน ----

const WARRIOR_FIVE = {
  "1": skill("warrior.skill1"),
  "2": skill("warrior.thrust"),
  "3": skill("warrior.bash"),
  "4": skill("warrior.cleave"),
  "6": skill("warrior.guard"),
  "7": item(HP),
  "8": item(MP),
};
const WARRIOR_RANKS = { "warrior.skill1": 1, "warrior.thrust": 1, "warrior.bash": 1, "warrior.cleave": 1, "warrior.guard": 1 };
const NOVICE_RANKS = { "novice.slash": 1, "novice.push": 1, "novice.breath": 1 };

test("G2.13 Warrior จัด 5 สกิล → เข้าตัว Novice → กลับ Warrior: ได้ 5 สกิลช่องเดิม ยาไม่ถูกแตะ", () => {
  const store = memory(WARRIOR_FIVE);
  const h = new HotbarItems(store);
  assert.equal(h.syncTree("novice", NOVICE_RANKS), true);
  assert.deepEqual(h.entries(), { "1": skill("novice.slash"), "3": skill("novice.push"), "7": item(HP), "8": item(MP) });
  assert.deepEqual(JSON.parse(store.data.get(HOTBAR_TREE_KEY("warrior"))!), {
    "1": "warrior.skill1", "2": "warrior.thrust", "3": "warrior.bash", "4": "warrior.cleave", "6": "warrior.guard",
  });
  assert.equal(h.syncTree("warrior", WARRIOR_RANKS), true);
  assert.deepEqual(h.entries(), WARRIOR_FIVE);
  assert.deepEqual(JSON.parse(store.data.get(HOTBAR_LAYOUT_KEY)!), WARRIOR_FIVE);
  assert.equal(h.syncTree("warrior", WARRIOR_RANKS), false, "ครั้งที่สองไม่เปลี่ยน");
  // หน้าใหม่ (เปิดเกมใหม่ด้วยตัว Novice อีกครั้ง) ก็สลับไปมาได้ครบเหมือนกัน
  const again = new HotbarItems(store);
  assert.equal(again.syncTree("novice", NOVICE_RANKS), true);
  assert.equal(new HotbarItems(store).syncTree("warrior", WARRIOR_RANKS), true);
  assert.deepEqual(new HotbarItems(store).entries(), WARRIOR_FIVE);
});

test("G2.13 คืนเฉพาะช่องที่ว่าง: ของที่ผู้เล่นวางใหม่ในผังอื่นไม่ถูกทับ · ผัง Novice ได้ช่องของตัวเองคืนเหมือนกัน", () => {
  const store = memory(WARRIOR_FIVE);
  const h = new HotbarItems(store);
  h.syncTree("novice", NOVICE_RANKS);
  // ตอนเป็น Novice: วางยา HP ขวดกลางที่ช่อง 2 (เดิมแทงหอก) และพักหายใจลึกที่ช่อง 4 (เดิมฟันกวาด)
  const HPM = ITEM.hpPotionM;
  assert.equal(h.assign("2", HPM), true);
  assert.equal(h.placeSkill("4", "novice.breath", NOVICE_RANKS), true);
  assert.equal(h.syncTree("warrior", WARRIOR_RANKS), true);
  assert.deepEqual(h.entries(), {
    "1": skill("warrior.skill1"), "2": item(HPM), "3": skill("warrior.bash"), "4": skill("warrior.cleave"),
    "6": skill("warrior.guard"), "7": item(HP), "8": item(MP),
  });
  assert.equal(h.syncTree("novice", NOVICE_RANKS), true);
  assert.deepEqual(h.entries(), {
    "1": skill("novice.slash"), "2": item(HPM), "3": skill("novice.push"), "4": skill("novice.breath"), "7": item(HP), "8": item(MP),
  });
});

test("G2.13 คืนเฉพาะสกิลที่เรียนแล้ว · สกิล Warrior ที่หลงมาบนแถบ Novice เติมลงที่จำ ไม่ทับที่จำเดิม", () => {
  const store = memory(WARRIOR_FIVE);
  const h = new HotbarItems(store);
  h.syncTree("novice", NOVICE_RANKS);
  // สกิล Warrior หลงมาที่ช่อง 5 ตอนเป็น Novice (ทางใดก็ตาม): ผังเดิม = เอาออก และเติมช่อง 5 ลงที่จำของ Warrior
  assert.equal(h.placeSkill("5", "warrior.thrust"), true);
  assert.equal(h.syncTree("novice", NOVICE_RANKS), true);
  assert.equal(h.entries()["5"], undefined);
  assert.deepEqual(JSON.parse(store.data.get(HOTBAR_TREE_KEY("warrior"))!), {
    "1": "warrior.skill1", "3": "warrior.bash", "4": "warrior.cleave", "5": "warrior.thrust", "6": "warrior.guard",
  }, "แทงหอกย้ายจากช่อง 2 ไปช่อง 5 (ช่องล่าสุด) ไม่ซ้ำสองช่อง");
  // ยังไม่ได้เรียนโล่ป้องกัน = ไม่คืน
  const { "warrior.guard": _guard, ...noGuard } = WARRIOR_RANKS;
  assert.equal(h.syncTree("warrior", noGuard), true);
  assert.deepEqual(h.entries(), {
    "1": skill("warrior.skill1"), "3": skill("warrior.bash"), "4": skill("warrior.cleave"), "5": skill("warrior.thrust"),
    "7": item(HP), "8": item(MP),
  });
});

test("G2.13 ตัว Novice ล้างแถบสกิลจนว่าง แล้วตัว Warrior กลับเข้ามา: ยังได้ช่องเดิมคืน (จำผังล่าสุดไว้)", () => {
  const store = memory(WARRIOR_FIVE);
  const h = new HotbarItems(store);
  h.syncTree("novice", NOVICE_RANKS);
  assert.equal(store.data.get(HOTBAR_TREE_LAST_KEY), "novice");
  // ผู้เล่นลากสกิลออก
  assert.equal(h.clear("1"), true);
  assert.equal(h.clear("3"), true);
  assert.deepEqual(h.entries(), { "7": item(HP), "8": item(MP) });
  assert.equal(h.syncTree("warrior", WARRIOR_RANKS), true, "ไม่มีสกิล Novice บนแถบ แต่ผังล่าสุดคือ Novice = สลับผัง");
  assert.deepEqual(h.entries(), WARRIOR_FIVE);
  assert.equal(store.data.get(HOTBAR_TREE_LAST_KEY), "warrior");
  // ผู้เล่นเอาสกิลออกเองในผังเดียวกัน: ไม่กลับมาเอง
  assert.equal(h.clear("4"), true);
  assert.equal(h.syncTree("warrior", WARRIOR_RANKS), false);
  assert.equal(h.entries()["4"], undefined);
});

test("G2.20 ทุกอาชีพ: ลากสกิลออกแล้ว รับข้อมูลเติบโตซ้ำ เปิดเกมใหม่ หรือสลับตัวละคร ไม่กลับมาเอง", () => {
  // Novice ลากฟันฉับออก
  const store = memory();
  const novice = new HotbarItems(store);
  novice.syncTree("novice", NOVICE_RANKS);
  assert.equal(novice.clear("1"), true);
  for (const h of [novice, new HotbarItems(store)]) {
    h.syncTree("novice", NOVICE_RANKS);
    assert.deepEqual(h.entries(), { "7": item(HP), "8": item(MP) });
  }
  // ไปเล่นตัว Warrior ที่มีดาบกวาด แล้วกลับมาตัว Novice: ไม่ได้ฟันฉับคืน
  const w = new HotbarItems(store);
  w.syncTree("warrior", WARRIOR_RANKS);
  assert.equal(w.placeSkill("1", "warrior.skill1", WARRIOR_RANKS), true);
  assert.equal(w.placeSkill("2", "warrior.thrust", WARRIOR_RANKS), true);
  assert.equal(w.clear("2"), true);
  const w2 = new HotbarItems(store);
  w2.syncTree("warrior", WARRIOR_RANKS);
  assert.deepEqual(w2.entries(), { "1": skill("warrior.skill1"), "7": item(HP), "8": item(MP) });
  const back = new HotbarItems(store);
  back.syncTree("novice", NOVICE_RANKS);
  assert.deepEqual(back.entries(), { "7": item(HP), "8": item(MP) });
  // Archer และ Mage ที่เปลี่ยนอาชีพแล้ว
  for (const [job, id] of [["archer", "archer.volley"], ["mage", "mage541.fire.1"]] as const) {
    const s = memory();
    const h = new HotbarItems(s);
    h.setJob(job);
    const ranks = { [id]: 1 };
    assert.equal(h.placeSkill("3", id, ranks), true, id);
    assert.equal(h.clear("3"), true, id);
    const again = new HotbarItems(s);
    again.setJob(job);
    for (const x of [h, again]) {
      x.syncArcher(ranks); x.syncMage(ranks); x.syncTree(job, ranks);
      assert.equal(x.keyOfSkill(id), undefined, id);
    }
  }
});

test("G2.13 G5.92 เปลี่ยนอาชีพจริง Novice → Warrior ครั้งแรก (ไม่มีที่จำ): สกิล Novice ออก ช่องว่างให้ลากเอง จำผัง Novice ไว้", () => {
  const store = memory({ "1": skill("novice.slash"), "2": skill("novice.breath"), "3": skill("novice.push"), "7": item(HP), "8": item(MP) });
  const h = new HotbarItems(store);
  assert.equal(store.data.has(HOTBAR_TREE_KEY("warrior")), false);
  assert.equal(h.syncTree("warrior", { "warrior.skill1": 1, "warrior.bash": 1 }), true);
  assert.deepEqual(h.entries(), { "7": item(HP), "8": item(MP) }, "(G5.92) สกิล Novice ออก ยาอยู่ต่อ ไม่มีสกิล Warrior ลงเอง");
  // ผัง Novice ถูกจำไว้ (ตัว Novice อีกตัวในเบราว์เซอร์นี้เข้ามาก็ได้แถบเดิม)
  assert.deepEqual(JSON.parse(store.data.get(HOTBAR_TREE_KEY("novice"))!), { "1": "novice.slash", "2": "novice.breath", "3": "novice.push" });
  assert.deepEqual(JSON.parse(store.data.get(HOTBAR_TREE_KEY("warrior"))!), {}, "ที่จำของผังที่เข้ามาใช้แล้วล้าง");
});

test("G2.13 ที่เก็บเสีย อ่านไม่ได้ หรือเต็ม: แถบยังสลับผังได้แบบเดิม ไม่พัง", () => {
  // ค่าที่จำเสีย/ผิดรูป
  for (const bad of ["not json", "[1,2]", JSON.stringify({ "11": "warrior.thrust", "2": 5, "3": "nope.skill", "4": "novice.slash" })]) {
    const store = memory({ "1": skill("novice.slash"), "7": item(HP) });
    store.data.set(HOTBAR_TREE_KEY("warrior"), bad);
    const h = new HotbarItems(store);
    assert.equal(h.syncTree("warrior", WARRIOR_RANKS), true);
    assert.deepEqual(h.entries(), { "7": item(HP) }, bad);
  }
  // พื้นที่เต็ม (setItem โยน) และอ่านไม่ได้ (getItem โยนเฉพาะที่จำ)
  const data = new Map<string, string>([[HOTBAR_LAYOUT_KEY, JSON.stringify(WARRIOR_FIVE)]]);
  const full = {
    getItem: (k: string) => {
      if (k.startsWith("upclass.hotbar.tree.")) throw new Error("denied");
      return data.get(k) ?? null;
    },
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
  };
  const h = new HotbarItems(full);
  assert.equal(h.syncTree("novice", NOVICE_RANKS), true);
  assert.deepEqual(h.entries(), { "1": skill("novice.slash"), "3": skill("novice.push"), "7": item(HP), "8": item(MP) });
  assert.equal(h.syncTree("warrior", WARRIOR_RANKS), true);
  assert.deepEqual(h.entries(), { "7": item(HP), "8": item(MP) }, "ไม่ได้จำ = แบบครั้งแรก (G5.92: สกิล Novice ออก ไม่มีสกิล Warrior ลงเอง)");
});
