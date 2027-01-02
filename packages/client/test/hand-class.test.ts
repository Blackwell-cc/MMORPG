import { test } from "node:test";
import assert from "node:assert/strict";
import { activeEquipment, allowsEquipment, EQUIPMENT, HAND_RULES, type EquipmentClass, type HandKind } from "@upclass/shared/data/equipment.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { equipStateOf } from "../src/logic/equip.ts";

test("G7.61 outfit 03 and all current hand items obey the class matrix", () => {
  const roles: EquipmentClass[] = ["hunter-trainee", "warrior", "mage", "archer", "assassin"];
  for (const role of roles) {
    for (const id of [ITEM.leatherCap, ITEM.travelerOutfit, ITEM.travelerPants]) {
      assert.equal(equipStateOf(id, 1, role).kind, "ok");
    }
    const hands = Object.values(EQUIPMENT).filter(e => e.slot.endsWith("-hand"));
    assert.equal(hands.length, 249); // G6.168 +4 W-05 · G5.243 +26 เคียวและตะเกียง (ชุดเริ่มต้น 2) · G6.104 +4 ซากนครสุริยศิลา · G6.223 +2 · G6.105 +4 · G6.103 G6.104 +20 ผู้พิทักษ์คราสและผู้ผนึกอัสนี · (G6.147) +8 ราชันสี่เขี้ยวเตาเพลิง · (G6.131) +5 ราชินีเคียวตะวัน · (G6.104) เนินเหมยชายสน +10 · (G6.48) เนินรวงลม +8 · Guardian +4 · (G7.138) +มีดคู่ 21 แบบ 42 ชิ้น · (G5.107) +มีดคู่ Assassin 2 ชิ้น · (G7.105) +ดาบเริ่มต้น +โล่เริ่มต้น · (G6.103) +ชุดผู้พิทักษ์แกนผลึก 6 ชิ้น
    for (const def of hands) {
      const allowed = def.itemTypeId.startsWith("wc-") || def.itemTypeId.startsWith("sr-50-") || ["axe", "offAxe", "scythe", "lantern"].includes(def.hand!) ? false : def.hand === "bow" || def.hand === "quiver" ? role === "archer"
        : def.hand === "staff" || def.hand === "spellbook" ? role === "mage"
        : def.hand === "dagger" || def.hand === "offDagger" ? role === "assassin" && !def.itemTypeId.startsWith("sv-assassin-")
        : role === "warrior" || (role === "hunter-trainee" && def.hand === "sword" && def.itemTypeId !== "weapon.training-sword" && !def.itemTypeId.startsWith("fsq-") && !def.itemTypeId.startsWith("wtfb-") && !def.itemTypeId.startsWith("guardian-") && !def.itemTypeId.startsWith("bp-") && !def.itemTypeId.startsWith("pr-") && !def.itemTypeId.startsWith("wr-") && !def.itemTypeId.startsWith("oakheart-") && !def.itemTypeId.startsWith("hw-") && !def.itemTypeId.startsWith("fs-") && !def.itemTypeId.startsWith("wt-") && !def.itemTypeId.startsWith("cc-") && !def.itemTypeId.startsWith("wb-") && !def.itemTypeId.startsWith("cv-") && !def.itemTypeId.startsWith("pb-") && !/^(fg|iq|mm|tp)-/.test(def.itemTypeId));
      assert.equal(equipStateOf(def.itemTypeId, 99, role).kind, allowed ? "ok" : "restricted");
      assert.equal(activeEquipment(def.slot, def.itemTypeId, role), allowed);
    }
  }
  // (G7.214) scythe and lantern: Soul Binder only, and nothing from another class in those hands
  for (const def of Object.values(EQUIPMENT).filter(e => e.slot.endsWith("-hand"))) {
    const own = def.hand === "scythe" || def.hand === "lantern";
    assert.equal(equipStateOf(def.itemTypeId, 99, "soul-binder").kind, own ? "ok" : "restricted", def.itemTypeId);
    assert.equal(activeEquipment(def.slot, def.itemTypeId, "soul-binder"), own, def.itemTypeId);
  }
  assert.equal(equipStateOf(ITEM.trackerShield, 1, "warrior").kind, "low");
  assert.equal(equipStateOf(ITEM.trackerShield, 1, "archer").kind, "restricted");
  assert.equal(activeEquipment("right-hand", ITEM.travelerShield, "warrior"), false);
  assert.equal(activeEquipment("left-hand", "unknown", "warrior"), false);
});

test("G7.61 reserve staff, spellbook and bow for the right roles and hands", () => {
  for (const hand of ["staff", "spellbook", "bow", "quiver"] as HandKind[]) {
    const slot = hand === "staff" || hand === "bow" ? "right-hand" : "left-hand";
    assert.equal(HAND_RULES[hand].slot, slot);
    for (const role of ["hunter-trainee","mage","archer","warrior"] as EquipmentClass[]) {
      assert.equal(allowsEquipment({slot, hand},role), role === (hand === "bow" || hand === "quiver" ? "archer" : "mage"));
    }
  }
  assert.equal(allowsEquipment({slot:"left-hand"},"warrior"),false);
});
