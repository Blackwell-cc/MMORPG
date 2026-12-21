import assert from "node:assert/strict";
import { test } from "node:test";
import { ITEM } from "@upclass/shared/data/items.ts";
import { FOREST_GEAR } from "@upclass/shared/data/field-catalog.ts";
import { fieldCodes, gearOfEquipped, gearOfRemote, lookBits, type WornGear } from "../src/logic/warrior-look.ts";
import { hasNovicePiece, hasNoviceOutfit } from "../src/art/world/novice-equipment-flags.mjs";
import { noviceLayers } from "../src/art/world/novice-outfit.mjs";
const decoded = (bits:number) => FOREST_GEAR.filter((_,i)=>fieldCodes[i]!.matches(bits)).map(i=>i.id);
const clothes: WornGear[] = [{},{body:ITEM.noviceShirt},{legs:ITEM.novicePants},{body:ITEM.noviceShirt,legs:ITEM.novicePants}];
test("G18.48 empty head stays empty with either or both Novice garments",()=>{
 for(const gear of clothes){const bits=lookBits(gear);assert.ok(Number.isSafeInteger(bits));assert.deepEqual(decoded(bits),[]);
 assert.equal(hasNovicePiece(bits,'body'),gear.body===ITEM.noviceShirt);assert.equal(hasNovicePiece(bits,'legs'),gear.legs===ITEM.novicePants);
 const layers=noviceLayers(undefined,bits);assert.ok(layers?.chest);assert.ok(layers?.legs);}
});
test("G18.48 all existing forest pieces decode to themselves without phantom Novice clothes",()=>{
 for(const item of FOREST_GEAR){const bits=lookBits({[item.slot]:item.id});assert.deepEqual(decoded(bits),[item.id],item.id);assert.equal(hasNoviceOutfit(bits),false,item.id);}
});
test("G18.48 real headwear and other forest slots survive Novice clothing combinations",()=>{
 for(const item of FOREST_GEAR)for(const base of clothes){const gear={...base,[item.slot]:item.id};const bits=lookBits(gear);
 assert.deepEqual(decoded(bits),[item.id],JSON.stringify(gear));assert.equal(hasNovicePiece(bits,'body'),gear.body===ITEM.noviceShirt);assert.equal(hasNovicePiece(bits,'legs'),gear.legs===ITEM.novicePants);}
});
test("G18.48 own inventory and remote gear produce the same head-free appearance, including after removing a hat",()=>{
 const actual=[{slot:'body',itemTypeId:ITEM.noviceShirt},{slot:'legs',itemTypeId:ITEM.novicePants}];
 const self=lookBits(gearOfEquipped(actual)),remote=lookBits(gearOfRemote({gear:new Map(actual.map(i=>[i.slot,i.itemTypeId]))} as never));
 assert.equal(self,remote);assert.deepEqual(decoded(self),[]);
 for(const hat of FOREST_GEAR.filter(i=>i.slot==='head')){const equipped=lookBits({...gearOfEquipped(actual),head:hat.id});assert.deepEqual(decoded(equipped),[hat.id]);assert.deepEqual(decoded(lookBits(gearOfEquipped(actual))),[]);}
});

test("G7.98 default slots draw B without a weapon or shield on both character profiles",()=>{
 for(const profile of [false,true]) {
  const layers=noviceLayers(undefined,0,profile)!;
  assert.ok(layers.chest && layers.legs && layers.arm && layers.hand);
  assert.equal(layers.sword,undefined);
  assert.equal(layers.shield,undefined);
  const top=()=>{};
  const mixed=noviceLayers({...layers,chest:top,legs:undefined},lookBits({body:ITEM.travelerOutfit}),profile)!;
  assert.equal(mixed.chest,top);
  assert.ok(mixed.legs);
 }
});
