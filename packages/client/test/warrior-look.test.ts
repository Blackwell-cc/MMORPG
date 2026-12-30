import {PAIRS} from "@upclass/shared/data/assassin-pairs.ts";
// ชุดบนตัว Warrior V99g (G16.8 · แชมป์ 15 ธ.ค. 2026): ของที่สวม → บิตชิ้นของชุด · ของคนอื่นจาก PlayerState.gear
import { test } from "node:test";
import assert from "node:assert/strict";
import { FOREST_GEAR } from "@upclass/shared/data/field-catalog.ts";
import { hasNovicePiece } from "../src/art/world/novice-equipment-flags.mjs";
import { ITEM } from "@upclass/shared/data/items.ts";
import { stockOn, stockBody, stockLegs, stockMain, stockOff, hasMain, hasOff, gearOfEquipped, gearOfRemote, lookBits, fieldCodes, trainingCapOn, trainingOn, TRAINING_CAP, TRACKER, LOOK_BIT } from "../src/logic/warrior-look.ts";

test("ไม่ได้สวม / ไม่รู้ = ชุดเริ่มต้นทุกช่อง", () => {
  assert.equal(lookBits(undefined), 0);
  assert.equal(lookBits({}), 0);
});

test("ชุดหมาป่าครามครบ 4 ช่อง = บิต 15 (เสื้อ 1 กางเกง 2 มือขวา 4 มือซ้าย 8)", () => {
  const gear = { body: ITEM.azureWolfOutfit, legs: ITEM.azureWolfPants, "right-hand": ITEM.azureWolfSword, "left-hand": ITEM.azureWolfShield } as const;
  assert.equal(lookBits(gear), 15);
  assert.equal(LOOK_BIT.body | LOOK_BIT.legs | LOOK_BIT["right-hand"] | LOOK_BIT["left-hand"], 15);
});

test("ชิ้นเดียวของหมาป่าคราม = บิตของช่องนั้นเท่านั้น", () => {
  assert.equal(lookBits({ "right-hand": ITEM.azureWolfSword }), 4);
  assert.equal(lookBits({ "left-hand": ITEM.azureWolfShield }), 8);
  assert.equal(lookBits({ body: ITEM.azureWolfOutfit }), 1);
  assert.equal(lookBits({ legs: ITEM.azureWolfPants }), 2);
});

test("ชุด 03 ใช้บิตใหม่และไม่เปลี่ยนชิ้นอื่น", () => {
  assert.equal(lookBits({ body: ITEM.travelerOutfit, legs: ITEM.trackerPants, "right-hand": ITEM.moonAlphaSword, "left-hand": ITEM.moonAlphaShield, head: ITEM.leatherCap }), 48+stockMain+stockOff+stockLegs);
  assert.equal(lookBits({ body: ITEM.moonAlphaOutfit, "right-hand": ITEM.azureWolfSword }), 4 + stockBody);
});

test("รหัสที่ไม่ใช่ของช่องนั้นไม่นับ (ข้อมูลเพี้ยนไม่ทำให้ภาพผิดช่อง)", () => {
  assert.equal(lookBits({ body: ITEM.azureWolfSword, "right-hand": ITEM.azureWolfOutfit }), 0);
  assert.equal(lookBits({ body: "unknown.item" }), 0);
});

test("ของที่เราสวม (InventorySnapshot.equipped) → ช่อง → รหัส", () => {
  const gear = gearOfEquipped([
    { slot: "right-hand", itemTypeId: ITEM.azureWolfSword },
    { slot: "body", itemTypeId: ITEM.travelerOutfit },
    { slot: "nope", itemTypeId: ITEM.azureWolfPants },
  ]);
  assert.deepEqual(gear, { "right-hand": ITEM.azureWolfSword, body: ITEM.travelerOutfit });
  assert.equal(lookBits(gear), 36);
});

test("ของคนอื่นจาก PlayerState.gear (MapSchema) อ่านแบบกันพัง: ยังไม่มีฟิลด์ = undefined", () => {
  assert.equal(gearOfRemote({}), undefined);
  assert.equal(gearOfRemote(null), undefined);
  // ข้อมูลเพี้ยนจากเครือข่าย (ไม่ตรงชนิด GearView) ก็ไม่พัง
  assert.equal(gearOfRemote({ gear: "x" } as never), undefined);
  assert.equal(gearOfRemote({ gear: {} } as never), undefined);
  const gear = new Map<string, string>([
    ["legs", ITEM.azureWolfPants],
    ["left-hand", ITEM.azureWolfShield],
    ["bogus", ITEM.azureWolfOutfit],
  ]);
  const read = gearOfRemote({ gear });
  assert.deepEqual(read, { legs: ITEM.azureWolfPants, "left-hand": ITEM.azureWolfShield });
  assert.equal(lookBits(read), 10);
});

test("outfit 03: independent local and remote slots, mixed with wolf gear", () => {
  const ids = [ITEM.leatherCap, ITEM.travelerOutfit, ITEM.travelerPants];
  for (let mask = 0; mask < 8; mask++) {
    const items = ["head", "body", "legs"].flatMap((slot, i) => mask & (1 << i) ? [{slot, itemTypeId:ids[i]!}] : []);
    const local = gearOfEquipped(items);
    const remote = gearOfRemote({ gear: new Map(items.map(e => [e.slot,e.itemTypeId])) } as Parameters<typeof gearOfRemote>[0]);
    assert.equal(lookBits(local), mask << 4);
    assert.equal(lookBits(remote), mask << 4);
    assert.equal(lookBits({...local,"right-hand":ITEM.azureWolfSword,"left-hand":ITEM.azureWolfShield}), (mask << 4) | 12);
  }
  assert.equal(lookBits({ head: ITEM.travelerOutfit, body: ITEM.leatherCap }), 0);
  assert.equal(lookBits({ body: ITEM.azureWolfOutfit, legs: ITEM.travelerPants }), 65);
});

test("G7.61 โล่นักเดินทางใช้มือซ้ายของ Warrior แยกจากชุด 03", () => {
  assert.equal(lookBits({"left-hand": ITEM.travelerShield}), 128);
  assert.equal(lookBits({"right-hand": ITEM.travelerShield}), 0);
  assert.equal(lookBits({"left-hand": ITEM.travelerShield, body: ITEM.travelerOutfit, legs: ITEM.travelerPants, head: ITEM.leatherCap}), 240);
});

test("G7.72 tracker hands survive local/remote swaps independently of outfit or direction", () => {
  for (const [sword,r] of [[ITEM.trackerSword, TRACKER.sword], [ITEM.azureWolfSword,4], [ITEM.travelerSword,stockMain], [undefined,0]] as const) {
    for (const [shield,l] of [[ITEM.trackerShield, TRACKER.shield], [ITEM.azureWolfShield,8], [ITEM.travelerShield,128], [undefined,0]] as const) {
      const items = [
        ...(sword ? [{slot:"right-hand",itemTypeId:sword}] : []),
        ...(shield ? [{slot:"left-hand",itemTypeId:shield}] : []),
      ];
      const gear = gearOfEquipped(items);
      const remote = gearOfRemote({ gear: new Map(items.map(e => [e.slot,e.itemTypeId])) } as Parameters<typeof gearOfRemote>[0]);
      assert.equal(lookBits(gear),r+l);
      assert.equal(lookBits(remote),r+l);
      assert.equal(lookBits({...gear,head:ITEM.leatherCap,body:ITEM.travelerOutfit,legs:ITEM.travelerPants}),112+r+l);
    }
  }
  assert.equal(lookBits({"right-hand":ITEM.trackerShield,"left-hand":ITEM.trackerSword}),0);
});

test("G7.86 padded cap and forest gear survive swaps and remote slot decoding", () => {
  const heads = [undefined, ITEM.leatherCap, TRAINING_CAP, ...FOREST_GEAR.filter(g => g.slot === "head").map(g => g.id)];
  for (const item of FOREST_GEAR.filter(g => g.slot !== "head")) {
    const values = new Set<number>();
    for (const head of heads) {
      const equipped: { slot: string; itemTypeId: string }[] = [{ slot: item.slot, itemTypeId: item.id }];
      if (head) equipped.push({ slot: "head", itemTypeId: head });
      const bits = lookBits(gearOfEquipped(equipped));
      const gear = new Map(equipped.map(e => [e.slot, e.itemTypeId]));
      assert.equal(lookBits(gearOfRemote({ gear })), bits);
      assert.equal(trainingCapOn(bits), head === TRAINING_CAP);
      assert.deepEqual(FOREST_GEAR.filter((_, i) => fieldCodes[i]!.matches(bits)),
        FOREST_GEAR.filter(g => g.id === head || g.id === item.id));
      values.add(bits);
      gear.delete("head");
      assert.equal(lookBits(gearOfRemote({ gear })), lookBits({ [item.slot]: item.id }));
    }
    assert.equal(values.size, heads.length);
  }
});

test("Novice shirt and legs never alias the training cap or field hats with high slot indices", () => {
  const last = (slot: string) => FOREST_GEAR.filter(g => g.slot === slot).at(-1)!.id;
  for (const head of [TRAINING_CAP, ITEM.leatherCap, ...FOREST_GEAR.filter(g => g.slot === "head").map(g=>g.id)]) {
    for (const body of [ITEM.noviceShirt, last("body")]) for (const legs of [ITEM.novicePants, last("legs")]) {
      const worn = { head, body, legs, "right-hand":last("right-hand"), "left-hand":last("left-hand") };
      const bits = lookBits(worn);
      assert.equal(trainingCapOn(bits),head === TRAINING_CAP);
      assert.equal(hasNovicePiece(bits,"body"),body === ITEM.noviceShirt);
      assert.equal(hasNovicePiece(bits,"legs"),legs === ITEM.novicePants);
      assert.deepEqual(FOREST_GEAR.filter((_,i)=>fieldCodes[i]!.matches(bits)), FOREST_GEAR.filter(g=>Object.values(worn).includes(g.id)));
    }
  }
});

test("training and field clothes remain independent of the off-hand and novice flags",()=>{
  const values=new Set<number>();
  const ids=(slot:string)=>FOREST_GEAR.filter(g=>g.slot===slot).map(g=>g.id);
  const bodyIds=[ITEM.noviceShirt,ITEM.travelerOutfit,"top.training-shirt",...ids("body")];
  const legIds=[ITEM.novicePants,ITEM.travelerPants,"bottom.training-pants",...ids("legs")];
  for(const body of bodyIds)for(const legs of legIds)for(const off of [ITEM.oakQuiver,...ids("left-hand")]){
    const worn={body,legs,"left-hand":off};
    const b=lookBits(worn);
    assert.ok(Number.isSafeInteger(b)&&!values.has(b));
    values.add(b);
    assert.equal(trainingOn(b,"body"),body==="top.training-shirt");
    assert.equal(trainingOn(b,"legs"),legs==="bottom.training-pants");
    assert.equal(hasNovicePiece(b,"body"),body===ITEM.noviceShirt);
    assert.equal(hasNovicePiece(b,"legs"),legs===ITEM.novicePants);
    assert.deepEqual(FOREST_GEAR.filter((_,i)=>fieldCodes[i]!.matches(b)),FOREST_GEAR.filter(g=>Object.values(worn).includes(g.id)));
  }
});

test("G7.98 empty hands stay independent of garments, legacy weapons and quivers",()=>{
  for(const head of [undefined, "ag-crest", "wb-diadem", TRAINING_CAP]){
    for (const main of [undefined,ITEM.travelerSword,"weapon.training-sword","weapon.training-bow","weapon.training-staff",ITEM.leafStaff,"wb-saber"]){
      for (const off of [undefined,ITEM.travelerShield,ITEM.moonAlphaShield,"fs-tide-wall",ITEM.puffcapBook,ITEM.oakQuiver]){
        const bits=lookBits({head,body:"top.training-shirt",legs:"bottom.training-pants","right-hand":main,"left-hand":off});
        assert.ok(Number.isSafeInteger(bits));
        assert.equal(hasMain(bits),!!main,main);
        assert.equal(hasOff(bits),!!off && off!==ITEM.oakQuiver,off);
        assert.ok(trainingOn(bits,"body")&&trainingOn(bits,"legs"));
      }
    }
  }
});

test("G7.138 Every independent pair of Assassin hands survives mixed wardrobe encoding",()=>{
  const digits=new Set<number>();
  for(const main of PAIRS)for(const off of PAIRS){
    const bits=lookBits({head:"ag-crest",body:"cc-coat",legs:"hw-maple-legs","right-hand":main.id,"left-hand":off.id+"-off"});
    assert.ok(Number.isSafeInteger(bits)&&hasMain(bits)&&hasOff(bits));
    const visible=FOREST_GEAR.filter((_,i)=>fieldCodes[i]!.matches(bits)).map(g=>g.id);
    assert.deepEqual(visible.sort(),["ag-crest","cc-coat","hw-maple-legs",main.id,off.id+"-off"].sort());
    digits.add(bits);
  }
  assert.equal(digits.size,PAIRS.length**2);
});

test("มีดราชินีทั้งสองมือไม่เปลี่ยนบิตของเกราะและกางเกง Assassin", () => {
  const pair = { "right-hand": "fsq-dagger", "left-hand": "fsq-dagger-off" };
  for (const clothes of [{}, { body: "fsq-cuirass", legs: "fsq-legs" }]) {
    const bits = lookBits({ ...clothes, ...pair });
    assert.ok(hasMain(bits) && hasOff(bits));
    for (const slot of ["body", "legs"] as const) assert.equal(stockOn(bits,slot),stockOn(lookBits(clothes),slot));
  }
});
