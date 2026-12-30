import {test} from "node:test";
import assert from "node:assert/strict";
import {avatarOfPlayer,readAvatar} from "@upclass/shared/avatar.ts";
import {allowsEquipment,equipmentClassOf,EQUIPMENT} from "@upclass/shared/data/equipment.ts";
import {jobKeyOf} from "../src/logic/class-change.ts";
import {gearOfRemote,gearOfEquipped,lookBits,hasMain,hasOff} from "../src/logic/warrior-look.ts";

test("Cleric room, remote avatar and inventory use the job flag without changing appearance",()=>{
  for(const look of ["M01:3:0","F09:8:4"]){
    const player={appearance:look,clericTrial:true,mageTrial:true,gear:new Map([["body","hw-slate-body"],["left-hand","wr-atlas"]])};
    assert.equal(jobKeyOf(player),"cleric");
    assert.equal(equipmentClassOf(player),"cleric");
    assert.deepEqual(readAvatar(avatarOfPlayer(player)),{job:"cleric",look,gear:{"left-hand":"wr-atlas",body:"hw-slate-body"}});
    assert.equal(jobKeyOf({...player,clericTrial:false}),"mage");
  }
});

test("Cleric equipment slots map identically from inventory and room and have independent hands",()=>{
  const items=Object.values(EQUIPMENT).filter(i=>allowsEquipment(i,"cleric")&&!i.slot.startsWith("accessory"));
  for(const item of items){
    const {slot,itemTypeId}=item;
    const bits=lookBits(gearOfEquipped([{slot,itemTypeId}]));
    assert.equal(bits,lookBits(gearOfRemote({gear:new Map([[slot,itemTypeId]])})),itemTypeId);
    assert.ok(bits>0,itemTypeId);
    assert.equal(hasMain(bits),slot==="right-hand",itemTypeId);
    assert.equal(hasOff(bits),slot==="left-hand",itemTypeId);
  }
  for(const main of items.filter(i=>i.slot==="right-hand")){
    for(const off of items.filter(i=>i.slot==="left-hand")){
      const bits=lookBits({"right-hand":main.itemTypeId,"left-hand":off.itemTypeId});
      assert.ok(hasMain(bits)&&hasOff(bits));
    }
  }
});
