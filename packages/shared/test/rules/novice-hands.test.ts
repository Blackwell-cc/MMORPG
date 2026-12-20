import {test} from "node:test";
import assert from "node:assert/strict";
import {allowsEquipment,equipmentClassOf,equipmentOf} from "../../src/data/equipment.ts";
import {ITEM} from "../../src/data/items.ts";
test("Novice can use swords and shields, without giving shields to ranged classes",()=>{
 assert.equal(equipmentClassOf({novice:true}),"novice");
 assert.equal(equipmentClassOf({novice:false}),"warrior");
 for(const id of [ITEM.travelerSword,ITEM.travelerShield])assert.equal(allowsEquipment(equipmentOf(id)!,"novice"),true);
 for(const role of ["mage","archer"] as const)assert.equal(allowsEquipment(equipmentOf(ITEM.travelerShield)!,role),false);
 for(const id of [ITEM.leafStaff,ITEM.acornBow,ITEM.puffcapBook])assert.equal(allowsEquipment(equipmentOf(id)!,"novice"),false);
});
