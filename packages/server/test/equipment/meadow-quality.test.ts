import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MEADOW_ATTRIBUTES as MEADOW_GEAR_STATS } from "@upclass/shared/data/training.ts";
import { mainWeapon, meadowLevel, rollMeadowQuality } from "@upclass/shared/data/meadow-quality.ts";
import { activeGearTotals, emptyGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { rollPlayerDamage } from "@upclass/shared/rules/combat.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { GearFractions, meadowAttackFactor, setGearEffects } from "../../src/growth/combat-stats.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";

test("G7.83 thirteen items, exact conditional grade bands, distinct options and equal weapon budget", () => {
  const items = Object.keys(MEADOW_GEAR_STATS);
  assert.equal(items.length, 13);
  assert.equal(rollMeadowQuality(ITEM.coin,"coin",()=>0), undefined);
  for (const id of items) {
    const counts: Record<string,number> = { common:0, uncommon:0, rare:0 };
    for (let i=0;i<100;i++) {
      const q = rollMeadowQuality(id,String(i),()=>(i+0.5)/100)!;
      counts[q.grade]!++;
      assert.equal(new Set(q.options.map(o=>o.id)).size, q.options.length);
      assert.equal(q.options.length, ["common","uncommon","rare"].indexOf(q.grade));
    }
    assert.deepEqual(Object.values(counts), mainWeapon(id) ? [55,25,20] : [65,25,10]);
  }
  const damage = (factor:number) => rollPlayerDamage({level:10, rng:()=>0.9, baseDamage:50,
    criticalChance:0.1, criticalMultiplier:1.5, attackFactor:factor}).damage;
  const base = damage(meadowAttackFactor(10,false));
  for (const [role,slot,itemTypeId] of [["mage","right-hand",ITEM.leafStaff],["warrior","right-hand",ITEM.trackerSword],["archer","right-hand",ITEM.acornBow]] as const) {
    const q = rollMeadowQuality(itemTypeId,role,()=>.99)!;
    assert.deepEqual(q.options.map(o=>o.id),["mp","break"]);
    const gear = activeGearTotals([{slot,itemTypeId,quality:q}],role);
    assert.equal(damage(meadowAttackFactor(10,role==="mage",gear)),base+7);
    assert.equal(gear.mp,6);
    assert.equal(gear.bonus?.break,150);
  }
  const f = new GearFractions();
  for (const key of ["guard","damage","break"] as const) {
    let extra = 0;
    for (let i=0;i<1000;i++) extra += f.take(key,10,35);
    assert.equal(extra,35);
  }
});

test("G7.83 SQLite • duplicate copies, levels, class, relog, swap, warehouse and buyback preserve exact rolls", async () => {
  const dir = mkdtempSync(join(tmpdir(),"meadow-test-"));
  const open = () => createDurableServices(join(dir,"local.sqlite"),{sqlite:{checkpointWorker:false}});
  let s = open();
  const previous = setGearEffects(true);
  try {
    const {playerId} = await s.save.loadOrCreatePlayer("local-test","Mage");
    const pick = async (id:string, roll:number) => {
      const quality = rollMeadowQuality(id,randomUUID(),()=>roll)!;
      const [ground] = s.loot.spawnDrops({monsterId:randomUUID(),x:12,y:12,topDamagePlayerId:playerId,now:0,
        drops:[{itemTypeId:id,qty:1,x:12,y:12,quality}]});
      const request = {requestId:randomUUID(),playerId,playerX:12,playerY:12,dropId:ground!.dropId,now:1};
      const got = await s.loot.pickup(request);
      assert.ok(got.ok && got.stack);
      assert.deepEqual(got.stack.quality, quality);
      assert.deepEqual(await s.loot.pickup(request),got);
      return got.stack;
    };
    const a = await pick(ITEM.puffcapBook,.99);
    const b = await pick(ITEM.puffcapBook,.001);
    const hat = await pick(ITEM.leatherCap,.95);
    const equip = (stackId:string, level=10, role:"mage"|"archer"="mage") =>
      s.equipment.answer({playerId,requestId:randomUUID(),kind:"equip",level,role,dead:false,stackId});
    assert.equal(meadowLevel(hat.itemTypeId),5);
    assert.equal((await equip(hat.stackId,4)).ok,false);
    assert.ok((await equip(hat.stackId,5)).ok);
    assert.equal((await equip(a.stackId,9)).ok,false);
    assert.equal((await equip(a.stackId,10,"archer")).ok,false);
    assert.ok((await equip(a.stackId)).ok);
    await s.save.close();
    s = open();
    const worn = await s.equipment.getEquipped(playerId);
    assert.deepEqual(worn.find(x=>x.slot==="left-hand")?.quality,a.quality);
    const seat = new GrowthSeat(await s.save.loadGrowth(playerId),10);
    const max = seat.maxMp;
    const gear = activeGearTotals(worn,"mage");
    seat.setGear(gear);
    assert.equal(seat.maxMp,max+18);
    assert.equal(seat.mp,max);
    seat.mp = seat.maxMp;
    seat.setGear(gear);
    assert.equal(seat.maxMp,max+18);
    seat.setGear(emptyGearTotals());
    assert.equal(seat.mp,max);
    assert.equal(seat.maxMp,max);
    assert.ok((await equip(b.stackId)).ok);
    const inBag = async () => (await s.save.getInventory(playerId)).find(x=>x.itemTypeId===a.itemTypeId)!;
    assert.deepEqual((await inBag()).quality,a.quality);
    assert.ok((await s.storage.answer({playerId,requestId:randomUUID(),kind:"deposit",stackId:a.stackId,qty:1,place:null})).ok);
    const [stored] = await s.save.getStorage(playerId);
    assert.deepEqual(stored?.quality,a.quality);
    assert.ok((await s.storage.answer({playerId,requestId:randomUUID(),kind:"withdraw",slot:stored!.slot,qty:1,place:null})).ok);
    const stack = await inBag();
    assert.deepEqual(stack.quality,a.quality);
    const npcId = "town-buyer";
    const sold = await s.shop.sellCart({requestId:randomUUID(),playerId,npcId,lines:[{stackId:stack.stackId,qty:1}]});
    assert.equal(typeof sold,"object",String(sold));
    const [entry] = await s.shop.listBuyback(playerId);
    assert.deepEqual(entry?.quality,a.quality);
    await s.shop.buyback({requestId:randomUUID(),playerId,npcId,lines:[{entryId:entry!.entryId,qty:1}]});
    assert.deepEqual((await inBag()).quality,a.quality);
  } finally {
    setGearEffects(previous);
    await s.save.close();
    rmSync(dir,{recursive:true,force:true});
  }
});
