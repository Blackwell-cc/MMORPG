import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_KITS, ITEM } from "@upclass/shared/data/items.ts";
import { FOREST_GEAR } from "@upclass/shared/data/field-catalog.ts";
import { lookBits } from "../src/logic/warrior-look.ts";
import { mageSlots, mageAppearance } from "../src/art/world/mage-a-kit.ts";

const gear=Object.fromEntries(CLASS_KITS.mage!);
test("Mage A follows the starter gear one slot at a time",()=>{
  const base={robe:true,hat:false,staff:true,book:true};
  assert.deepEqual(mageSlots(lookBits(gear)),base);
  assert.deepEqual(mageSlots(lookBits({...gear,head:ITEM.sporeSage})),{...base,hat:true});
  assert.deepEqual(mageSlots(lookBits({...gear,body:ITEM.noviceShirt})),{...base,robe:false});
  assert.deepEqual(mageSlots(lookBits({...gear,["right-hand"]:undefined})),{...base,staff:false});
  assert.deepEqual(mageSlots(lookBits({...gear,["left-hand"]:undefined})),{...base,book:false});
  for(const item of FOREST_GEAR){
    if(item.kind!=="staff"&&item.kind!=="spellbook") continue;
    const slot=item.kind==="staff"?"staff":"book";
    assert.deepEqual(mageSlots(lookBits({...gear,[item.slot]:item.id})),{...base,[slot]:false},item.id);
  }
});
test("Mage A robe leaves personal faces intact without the class hat and never mutates the kit",()=>{
  const base=Object.freeze({}) as never;
  const identity={key:"player",front(){},back(){}};
  const look=mageAppearance({} as never,lookBits(gear),base,identity,{} as never);
  assert.equal(look.classHead,false);
  assert.notEqual(look.outfit03,base);
});
