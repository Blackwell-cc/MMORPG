import { LOTUS_LOOT,LOTUS_ID,LOTUS_OPEN } from "@upclass/shared/data/pollen-lotus.ts";
import { GEODE_LOOT,GEODE_ID,GEODE_OPEN } from "@upclass/shared/data/crystal-geode.ts";
import { COBRA_LOOT,COBRA_ID,COBRA_OPEN } from "@upclass/shared/data/amber-cobra.ts";
import { MARSHAL_LOOT,MARSHAL_ID,MARSHAL_OPEN } from "@upclass/shared/data/mill-marshal.ts";
import { BELL_LOOT,BELL_ID,BELL_OPEN } from "@upclass/shared/data/bell-bison.ts";
import { QUEEN_OPEN } from "@upclass/shared/data/west-access.ts";
import {BOAR_NAME} from "@upclass/shared/data/furnace-boar.ts";
import {FURNACE_LOOT} from "@upclass/shared/data/furnace-gear.ts";
import {QUEEN_LOOT,QUEEN_NAME} from "@upclass/shared/data/queen.ts";
import {GUARDIAN_LOOT,GUARDIAN_NAME} from "@upclass/shared/data/guardian.ts";
import { BLADE_HUNTS,fieldDrops } from "@upclass/shared/rules/assassin-drops.ts";
import { OAK_LOOT, OAK_NAME } from "@upclass/shared/data/oakheart.ts";
// (G7.30 แชมป์ 22 ธ.ค. 2026) แผงไอเทม "ได้จาก" ต้องตรงกับทางที่เซิร์ฟเวอร์ให้ของจริงทุกชิ้น
// ค่าที่คาดคิดใหม่ในเทสต์จากฟังก์ชันและตารางที่ฝั่งเซิร์ฟเวอร์เรียกเอง ไม่ใช่จาก itemOrigins:
// ร้าน buyPriceOf (item-service buy) · โต๊ะทำของ WORKSHOP + WORKSHOP_NPC (runBrew) · ดาบโล่เริ่มต้น STARTER_ARMS (#starterArms)
// รายงานตัวกิลด์ TUTORIAL_COMPLETION_REWARD · เควสหลัก MAIN_QUEST_DATA reward.items · มอน MONSTER_TYPES drops
// เดิมดาบนักเดินทางขึ้น "ยังไม่มีคำอธิบาย" และแถวงานบอก "ซื้อที่ช่างตีเหล็ก" ทั้งที่ร้านเลิกขายตั้งแต่ G8.33 และรางวัลสมัครกิลด์ถูกถอดแล้ว
// วันนี้ดาบนักเดินทางไม่มีทางได้ในเกม: ดรอปสไลม์ใบไม้อยู่ใน PROPOSED_GEAR_DROPS (ข้อเสนอ รอเจ้าของ) และชุด playtest เป็นของเครื่องทดสอบ
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_ARMS, CLASS_KIT_HATS, CLASS_KITS, ITEM, ITEM_TYPES, STARTER_ARMS, STARTER_POTIONS, STARTER_SCROLLS } from "@upclass/shared/data/items.ts";
import { SHOP_STOCK, buyPriceOf } from "@upclass/shared/data/shop.ts";
import { WORKSHOP, WORKSHOP_NPC } from "@upclass/shared/data/workshop.ts";
import { TUTORIAL_COMPLETION_REWARD } from "@upclass/shared/data/tutorial.ts";
import { MAIN_QUEST_DATA } from "@upclass/shared/data/main-quests.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { FOREST_ITEMS } from "@upclass/shared/data/field-catalog.ts";
import { PROPOSED_GEAR_DROPS } from "@upclass/shared/data/youngleaf.ts";
import { trainingOf } from "@upclass/shared/data/training.ts";
import { BASTION_LOOT,BASTION_ID,BASTION_OPEN } from "@upclass/shared/data/bastion.ts";
import { PINE_LOOT,PINE_NAME,PINE_OPEN } from "@upclass/shared/data/twinpine.ts";
import { WASP_LOOT, WASP_OPEN, WASP_ID } from "@upclass/shared/data/glasswing.ts";
import { DEW_LOOT, DEW_NAME, DEW_OPEN } from "@upclass/shared/data/dewdrop.ts";
import { npcInSentence, npcLabel } from "@upclass/shared/data/npc-names.ts";
import { itemFromLines } from "../src/logic/bag-v88.ts";
import { TH } from "../src/logic/text-th.ts";
import { LORE } from "../src/ui/gear-quality.ts";
import { accessoryOf } from "@upclass/shared/data/accessories.ts";
import { ACCESSORY_DROP_GROUPS } from "@upclass/shared/data/accessories.generated.ts";

const T = TH.v88.origin;

/** What the panel must say, rebuilt from the calls the server makes when it gives the item. */
function expected(id: string): string[] {
  const lines: string[] = [];
  if (STARTER_ARMS.some(([, arm]) => arm === id)) lines.push(T.starter);
  // (G7.120) ชุดอาชีพ CLASS_KITS (#giveClassKit) และหมวกในกระเป๋า CLASS_KIT_HATS ด้วย
  if ([...Object.values(CLASS_ARMS), ...Object.values(CLASS_KIT_HATS)].includes(id) || Object.values(CLASS_KITS).some((kit) => kit.some(([, piece]) => piece === id))) lines.push(T.classChange);
  for (const npc of Object.keys(SHOP_STOCK)) if (buyPriceOf(npc, id) !== undefined) lines.push(T.shop(npcLabel(npc as "smith")));
  if (WORKSHOP.find((r) => r.itemTypeId === id)) lines.push(T.workshop(npcLabel(WORKSHOP_NPC)));
  if ([...STARTER_POTIONS, ...STARTER_SCROLLS].some(([potion]) => potion === id)) lines.push(T.starter);
  if (TUTORIAL_COMPLETION_REWARD.items.some((it) => it.itemTypeId === id)) lines.push(T.guildReport(npcInSentence("guild-clerk")));
  const quests = (MAIN_QUEST_DATA as readonly { title: string; reward?: { items?: readonly { itemTypeId: string }[] } }[])
    .filter((q) => q.reward?.items?.some((it) => it.itemTypeId === id)).map((q) => q.title);
  if (quests.length === 1) lines.push(T.mainQuest(quests[0]!));
  if (quests.length > 1) lines.push(T.mainQuests(quests.length));
  // (G7.193) เครื่องประดับตกเฉพาะแมพของตัวเอง จึงถามตารางด้วยแมพที่มอนชนิดนั้นเกิดจริง
  const maps = accessoryOf(id) ? (m: { typeId: string }) => [ACCESSORY_DROP_GROUPS.find((g) => (g.typeIds as readonly string[]).includes(m.typeId))?.mapId ?? "meadow-01"] : () => Object.keys(BLADE_HUNTS);
  const monsters = Object.values(MONSTER_TYPES).filter((m) => maps(m).some(map=>fieldDrops(map,m).some(d=>d.itemTypeId===id))).map((m) => m.name);
  if(LOTUS_OPEN && LOTUS_LOOT.some(row=>row.id===id)) monsters.unshift(MONSTER_TYPES[LOTUS_ID]!.name);
  if(GEODE_OPEN && GEODE_LOOT.some(row=>row.id===id)) monsters.unshift(MONSTER_TYPES[GEODE_ID]!.name);
  if(COBRA_OPEN && COBRA_LOOT.some(row=>row.id===id)) monsters.unshift(MONSTER_TYPES[COBRA_ID]!.name);
  if(MARSHAL_OPEN && MARSHAL_LOOT.some(row=>row.id===id)) monsters.unshift(MONSTER_TYPES[MARSHAL_ID]!.name);
  if(BELL_OPEN && BELL_LOOT.some(row=>row.id===id)) monsters.unshift(MONSTER_TYPES[BELL_ID]!.name);
  if(BASTION_OPEN && BASTION_LOOT.some(row=>row.id===id)) monsters.unshift(MONSTER_TYPES[BASTION_ID]!.name);
  if(PINE_OPEN && PINE_LOOT.some(row=>row.id===id)) monsters.unshift(PINE_NAME);
  if(WASP_OPEN && WASP_LOOT.some(row=>row.id===id)) monsters.unshift(MONSTER_TYPES[WASP_ID]!.name);
  if(DEW_OPEN && DEW_LOOT.some(row=>row.id===id)) monsters.unshift(DEW_NAME);
  if(FURNACE_LOOT.some(row=>row.id===id)) monsters.unshift(BOAR_NAME);
  if(QUEEN_OPEN && QUEEN_LOOT.some(row=>row.id===id)) monsters.unshift(QUEEN_NAME);
  if(GUARDIAN_LOOT.some(row=>row.id===id)) monsters.unshift(GUARDIAN_NAME);
  if(OAK_LOOT.some(row=>row.id===id)) monsters.unshift(OAK_NAME);
  return [...lines, ...new Set(monsters)];
}

const describe = (id: string) =>
  FOREST_ITEMS.find((i) => i.id === id)?.description ?? LORE[id] ?? trainingOf(id)?.lore ?? TH.v88.describe[id] ?? TH.v88.describeNone;

test("G7.30 ทุกไอเทม: บรรทัด \"ได้จาก\" ตรงกับทางที่เซิร์ฟเวอร์ให้ของจริง (ร้าน โต๊ะทำของ ดาบโล่เริ่มต้น กิลด์ เควสหลัก มอน)", () => {
  const ids = Object.keys(ITEM_TYPES);
  assert.ok(ids.length > 300);
  for (const id of ids) assert.deepEqual(itemFromLines(id), expected(id), id);
  // Most items have at least one real source; the rest show noSource on purpose (for example coins, retired Novice clothes).
  const withSource = ids.filter((id) => itemFromLines(id).length > 0);
  assert.ok(withSource.length > 250, `${withSource.length}`);
});

test("G7.30 ดาบนักเดินทาง: ตอนนี้ไม่มีทางได้ (ไม่ใช่ร้านหรือรางวัลกิลด์) แผงจึงขึ้น noSource และมีคำอธิบาย", () => {
  assert.deepEqual(itemFromLines(ITEM.travelerSword), []);
  assert.equal(TH.v88.noSource, "ตอนนี้ยังไม่มีทางได้");
  assert.equal(buyPriceOf("smith", ITEM.travelerSword), undefined, "smith no longer sells it (G8.33)");
  assert.ok(!Object.values(MONSTER_TYPES).some((m) => m.drops?.some((d) => d.itemTypeId === ITEM.travelerSword)), "no live monster drops it");
  // When the owner opens the proposed leaf-slime row, it joins MONSTER_TYPES and the first test above lists it.
  assert.ok(PROPOSED_GEAR_DROPS["leaf-slime"]?.some((d) => d.itemTypeId === ITEM.travelerSword));
  assert.notEqual(describe(ITEM.travelerSword), TH.v88.describeNone);
});

test("G7.30 ดาบและโล่เริ่มต้น (G7.105): ได้จากการสร้างตัวละครทางเดียว และมีคำอธิบาย", () => {
  assert.deepEqual(STARTER_ARMS.map(([, id]) => id), [ITEM.starterSword, ITEM.starterShield]);
  for (const id of [ITEM.starterSword, ITEM.starterShield]) {
    assert.deepEqual(itemFromLines(id), [T.starter], id);
    assert.notEqual(describe(id), TH.v88.describeNone, id);
  }
});

test("G7.30 ของฝึกหัดของบรอนขึ้นชื่อร้าน (G7.120 และชุด Warrior ตอนเปลี่ยนอาชีพ) · ยา HP ขวดเล็กขึ้นทุกทาง", () => {
  assert.deepEqual(itemFromLines("weapon.training-sword"), [T.classChange, T.shop(npcLabel("smith"))]);
  assert.deepEqual(itemFromLines("weapon.training-bow"), [T.shop(npcLabel("smith"))]);
  const potion = itemFromLines(ITEM.hpPotionS);
  assert.equal(potion[0], T.shop(npcLabel("potion-seller")));
  assert.ok(potion.includes(T.workshop(npcLabel("potion-seller"))));
  assert.ok(potion.includes(T.guildReport(npcInSentence("guild-clerk"))));
  assert.ok(potion.some((l) => l.startsWith("รางวัลเควสหลัก")));
});
