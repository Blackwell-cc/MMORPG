import { KNIFE_BASIC_REACH, KNIFE_HOLD } from "@upclass/shared/data/assassin.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MAGE_RANGE } from "@upclass/shared/data/mage.ts";
import { ClickAttack } from "../src/logic/click-attack.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { bagLimit, setBagStrength } from "../src/logic/bag-room.ts";
import { ARCHER_HUNT_SKILLS, AUTO_DEFAULT, AUTO_SAVE_VERSION, autoChoice, autoLoad, canHunt, huntOrder, huntSupplies, huntingSkills, isHuntSkill } from "../src/logic/auto-hunt.ts";

const me = {x:0,y:0};
const mob = {id:"a",typeId:"slime.leaf",hp:100,maxHp:100,x:100,y:0};
// (G12.9) ค่าเริ่มต้นตีทุกชนิด · การทดสอบเดิมเลือกเฉพาะสไลม์เพื่อตรวจการข้ามชนิดที่ไม่ได้ติ๊ก
const base = {me,anchor:me,config:{...AUTO_DEFAULT,targets:["slime.leaf"]},mage:false,mobs:[mob],drops:[],ready:[],avoid:()=>false,clear:()=>true};

test("untrusted settings cannot activate a passive, add unknown species or bypass radius limits",()=>{
  const c = autoChoice({radius:700,hp:-1,mp:3,basic:"true",targets:["slime.leaf","no","slime.leaf","bun.sprout","puffcap.sleepy","crab.pebble","beetle.acorn"],
    skills:["warrior.heart","warrior.rally","warrior.rally","bad"]});
  assert.deepEqual(c.targets,["slime.leaf","puffcap.sleepy","bun.sprout","crab.pebble","beetle.acorn"]);
  assert.deepEqual(c.skills,["warrior.rally"]);
  assert.deepEqual([c.hp,c.mp,c.radius,c.basic],[55,30,15,true]);
  assert.ok(canHunt({...c,targets:[]},[]));
  assert.ok(canHunt({...c,basic:false},["warrior.guard","warrior.rally"]));
  assert.equal(canHunt({...c,basic:false},["warrior.skill1"]),undefined);
});

test("only learned active skills still on the real bar are eligible, in slot order",()=>{
  const c=autoChoice({skills:["warrior.thrust","warrior.skill1","warrior.guard","warrior.bash"]});
  const ids=huntingSkills(c,{"1":{kind:"skill",id:"warrior.skill1"},"2":{kind:"skill",id:"warrior.thrust"},
    "3":{kind:"item",id:ITEM.hpPotionS},"5":{kind:"skill",id:"warrior.guard"}},{"warrior.skill1":2,"warrior.thrust":1,"warrior.bash":1});
  assert.deepEqual(ids,["warrior.skill1","warrior.thrust"]);
  assert.equal(canHunt({...c,basic:false},ids),undefined);
  assert.equal(huntOrder({...base,config:{...c,basic:false}}).kind,"wait");
  const order=huntOrder({...base,ready:ids.map(id=>({id,reach:250}))});
  assert.equal(order.kind==="attack" && order.skill,ids[0]);
});

test("skip other fights, dead or out-of-area monsters, and finish our own target",()=>{
  for(const monster of [{...mob,hp:0},{...mob,hp:30},{...mob,shieldMax:90,shield:89},{...mob,x:2000},{...mob,typeId:"bun.sprout"}])
    assert.equal(huntOrder({...base,mobs:[monster]}).kind,"wait");
  assert.equal(huntOrder({...base,mobs:[{...mob,hp:30}],focus:"a"}).kind,"attack");
  assert.equal(huntOrder({...base,mobs:[{...mob,x:2000}],config:{...AUTO_DEFAULT,roam:true}}).kind,"approach");
  assert.equal(huntOrder({...base,me:{x:200,y:100},mobs:[]}).kind,"approach");
  assert.equal(huntOrder({...base,avoid:()=>true}).kind,"wait");
});

test("mage keeps distance, both classes walk around blocked shots",()=>{
  const scene={...base,mobs:[{...mob,x:300}]};
  assert.equal(huntOrder(scene).kind,"approach");
  assert.equal(huntOrder({...scene,mage:true}).kind,"attack");
  for(const mage of [true,false]) assert.equal(huntOrder({...base,clear:()=>false,mage}).kind,"approach");
});

test("apply item and equipment filters separately and respect the radius",()=>{
  const drops=[{id:"herb",x:32,y:0,gear:false},{id:"helm",x:10,y:0,gear:true}];
  assert.deepEqual(huntOrder({...base,drops,config:{...AUTO_DEFAULT,gear:false}}),{kind:"pickup",id:"herb"});
  assert.deepEqual(huntOrder({...base,drops,config:{...AUTO_DEFAULT,loot:false}}),{kind:"pickup",id:"helm"});
  assert.equal(huntOrder({...base,drops:[{...drops[0]!,x:65}]}).kind,"approach");
  assert.equal(huntOrder({...base,drops:[{...drops[0]!,x:1800}]}).kind,"attack");
});

test("G7.3 stop at 90% of the bag weight, exclude wallet and handle both potion types",()=>{
  const p={hp:54,maxHp:100};
  const coins={itemTypeId:ITEM.coin,qty:30000}, hp={itemTypeId:ITEM.hpPotionS,qty:1}, mp={itemTypeId:ITEM.mpPotionM,qty:1};
  assert.equal(bagLimit(),5250);
  const jelly=(qty:number)=>({itemTypeId:ITEM.slimeJelly,qty});
  assert.ok(huntSupplies(AUTO_DEFAULT,p,10,100,[hp,jelly(4721)]).stop);
  assert.equal(huntSupplies(AUTO_DEFAULT,p,10,100,[coins,hp,jelly(4720)]).use,hp.itemTypeId);
  assert.equal(setBagStrength(25),true);
  assert.equal(huntSupplies(AUTO_DEFAULT,p,10,100,[hp,jelly(4721)]).stop,undefined,"more STR, more room");
  assert.equal(setBagStrength(5),true);
  assert.equal(setBagStrength(5),false);
  assert.equal(huntSupplies(AUTO_DEFAULT,{...p,hp:55},29,100,[mp]).use,mp.itemTypeId);
  assert.equal(huntSupplies(AUTO_DEFAULT,{...p,hp:55},29,100,[mp,{itemTypeId:ITEM.mpPotionS,qty:1}]).use,ITEM.mpPotionS);
  // (21 ธ.ค.) HP ต่ำและไม่มียา HP ไม่หยุดแล้ว (ใช้ยามานาตามปกติเมื่อมานาต่ำ)
  assert.deepEqual(huntSupplies(AUTO_DEFAULT,p,100,100,[mp]),{});
  assert.deepEqual(huntSupplies(AUTO_DEFAULT,{...p,hp:100},10,100,[hp]),{});
  assert.deepEqual(huntSupplies({...AUTO_DEFAULT,hp:0,mp:0},p,0,100,[]),{});
});

test("G12.14 Archer hunts with every ticked, learned attack on its bar: cooldown skills first (Volley too since G5.109), Seed last",()=>{
  const c=autoChoice(null);
  assert.deepEqual(ARCHER_HUNT_SKILLS,["archer.tempest","archer.thorns","archer.brand","archer.rain","archer.pierce","archer.volley","archer.seed"]);
  const bar={"1":{kind:"skill",id:"archer.volley"},"2":{kind:"skill",id:"archer.pierce"},"3":{kind:"skill",id:"archer.wing"},
    "5":{kind:"skill",id:"archer.brand"},"8":{kind:"skill",id:"archer.seed"}} as const;
  // (G5.92) every Archer skill starts at 0: only ranks from the server hunt (basic shots still do); the wing buff never hunts
  assert.deepEqual(huntingSkills(c,bar,{},true),[]);
  const L={"archer.volley":1,"archer.brand":1,"archer.seed":1};
  assert.deepEqual(huntingSkills(c,bar,L,true),["archer.brand","archer.volley","archer.seed"]);
  assert.deepEqual(huntingSkills(c,bar,{...L,"archer.pierce":2,"archer.wing":1},true),["archer.brand","archer.pierce","archer.volley","archer.seed"]);
  assert.deepEqual(huntingSkills(c,bar,L,true,"archer.seed"),["archer.brand","archer.volley","archer.seed"], "Seed is the only shot without a cooldown: always last");
  assert.deepEqual(huntingSkills(c,bar,L,true,"archer.brand"),["archer.brand","archer.volley","archer.seed"], "cooldown skills keep their order");
  assert.deepEqual(huntingSkills({...c,skills:["archer.volley"]},bar,{...L,"archer.pierce":2},true),["archer.volley"], "unticked = not used");
  assert.deepEqual(huntingSkills(c,{},{"archer.pierce":2},true),[], "not on the bar = not used, like Warrior and Mage");
  assert.equal(canHunt({...c,basic:false},["archer.volley"]),undefined);
});

test("G12.14 AUTO save v5: old saves tick the new Archer attacks once; an Archer's own v4 pick stays; empty stays empty",()=>{
  const added=["archer.tempest","archer.thorns","archer.brand","archer.rain","archer.seed"];
  assert.ok(AUTO_SAVE_VERSION>=5);
  for (const id of ARCHER_HUNT_SKILLS) assert.ok(AUTO_DEFAULT.skills.includes(id),id);
  assert.ok(AUTO_DEFAULT.skills.length<=80,"autoChoice keeps at most 80");
  const archer=autoLoad({skills:["archer.volley"],v:4}).skills;
  assert.deepEqual(archer.filter(id=>id.startsWith("archer.")).sort(),[...added,"archer.volley"].sort(),"pierce unticked by the Archer stays unticked");
  const novice=autoLoad({skills:["warrior.skill1"],v:4}).skills;
  assert.ok(ARCHER_HUNT_SKILLS.every(id=>novice.includes(id)),"a Novice or Warrior window dropped every Archer skill: all ticked once");
  assert.ok(novice.includes("warrior.skill1"));
  assert.deepEqual(autoLoad({skills:[],v:4}).skills,[],"v4 empty = chosen by the player");
  assert.deepEqual(autoLoad({skills:["archer.volley"],v:5}).skills.filter(id=>id.startsWith("archer.")),["archer.volley"],"v5 = chosen with every Archer skill on show");
});

test("(G2.12) AUTO save v6: Novice ล่าด้วยฟันฉับ · เซฟเก่าติ๊กฟันฉับ โล่ผลักให้ครั้งเดียว · ว่าง = ว่าง · พักหายใจลึกไม่ใช่ท่าล่า",()=>{
  assert.equal(AUTO_SAVE_VERSION,9);
  assert.ok(AUTO_DEFAULT.skills.includes("novice.slash") && AUTO_DEFAULT.skills.includes("novice.push"));
  assert.ok(!AUTO_DEFAULT.skills.includes("novice.breath"));
  assert.ok(AUTO_DEFAULT.skills.length<=80,"autoChoice keeps at most 80");
  assert.equal(isHuntSkill("novice.slash"),true);
  assert.equal(isHuntSkill("novice.breath"),false,"ฟื้นเลือด ไม่ใช่ท่าตีมอน");
  const old=autoLoad({skills:["warrior.skill1"],v:5}).skills;
  assert.ok(old.includes("warrior.skill1") && old.includes("novice.slash") && old.includes("novice.push"),"Novice เก่าที่แถบเปลี่ยนเป็นฟันฉับใช้ AUTO ต่อได้");
  assert.deepEqual(autoLoad({skills:[],v:5}).skills,[],"ว่าง = ผู้เล่นเลือกเอง");
  assert.ok(!autoLoad({skills:["warrior.skill1"],v:6}).skills.includes("novice.slash"),"v6 = เลือกเองแล้ว ไม่เติม Novice");
  assert.deepEqual(autoLoad({skills:["warrior.skill1"],v:AUTO_SAVE_VERSION}).skills,["warrior.skill1"],"รุ่นล่าสุด = เลือกเองแล้ว ไม่เติม");
  assert.ok(autoChoice({skills:["novice.slash","novice.vigor"]}).skills.includes("novice.slash"),"อ่านกลับได้ · ติดตัวทิ้ง");
  assert.ok(!autoChoice({skills:["novice.vigor"]}).skills.includes("novice.vigor"));
  const c=autoChoice(null);
  const bar={"1":{kind:"skill",id:"novice.slash"},"2":{kind:"skill",id:"novice.breath"},"3":{kind:"skill",id:"novice.push"}} as const;
  assert.deepEqual(huntingSkills(c,bar,{"novice.slash":1,"novice.breath":1}),["novice.slash"],"โล่ผลักยังไม่เรียน · พักหายใจลึกไม่ใช่ท่าล่า");
  assert.deepEqual(huntingSkills(c,bar,undefined),["novice.slash"],"ยังไม่รู้ระดับ: ฟันฉับเริ่มที่ระดับ 1");
  assert.equal(canHunt({...c,basic:false},["novice.slash"]),undefined,"ปิดตีธรรมดา ฟันฉับพอให้ล่า");
  // (G12.32) เปลี่ยนเป็น Warrior แล้วฟันฉับค้างบนแถบ: เซิร์ฟเวอร์ปฏิเสธทุกครั้ง AUTO ต้องไม่ส่ง ใช้ตีธรรมดาหรือสกิล Warrior ที่เรียน
  assert.deepEqual(huntingSkills(c,bar,{"warrior.skill1":0,"warrior.thrust":0}),[],"Warrior: ฟันฉับที่ค้างบนแถบไม่นับว่าเรียนแล้ว");
  assert.deepEqual(huntingSkills(c,{...bar,"4":{kind:"skill",id:"warrior.skill1"}},{"warrior.skill1":3}),["warrior.skill1"]);
});

test("(G5.121) AUTO knows every Assassin attack and the step buff; a save from before gets them once",()=>{
  const bar={"1":{kind:"skill",id:"assassin.gust"},"2":{kind:"skill",id:"assassin.lunge"},"3":{kind:"skill",id:"assassin.step"},"4":{kind:"skill",id:"assassin.venom"}} as const;
  const ranks={"assassin.gust":1,"assassin.lunge":2,"assassin.step":1,"assassin.venom":0};
  const old=autoLoad({skills:["warrior.skill1"],v:6});
  assert.deepEqual(huntingSkills(old,bar,ranks),["assassin.gust","assassin.lunge"]);
  for(const id of ["gust","spin","storm","venom","mist","maze","lunge","cross","night","step"]) assert.ok(old.skills.includes("assassin."+id),id);
  for(const id of ["deep","mark","instinct","critical","breath"]) assert.ok(!AUTO_DEFAULT.skills.includes("assassin."+id),id);
  assert.deepEqual(autoLoad({skills:[],v:6}).skills,[],"ว่าง = ผู้เล่นเลือกเอง");
});

test("(G5.120) an Assassin swings from inside the knives' real reach and casts each skill inside its own",()=>{
  const knife={...base,config:{...AUTO_DEFAULT,targets:["slime.leaf"],roam:true},melee:KNIFE_HOLD.auto};
  const at=(x:number)=>[{...mob,x}];
  assert.ok(KNIFE_HOLD.stop<KNIFE_HOLD.near && KNIFE_HOLD.near<KNIFE_HOLD.auto && KNIFE_HOLD.auto<KNIFE_HOLD.far && KNIFE_HOLD.far<KNIFE_BASIC_REACH);
  assert.equal(huntOrder({...knife,mobs:at(122)}).kind,"attack");
  assert.equal(huntOrder({...knife,mobs:at(123)}).kind,"approach");
  const cross=[{id:"assassin.cross",reach:119}];
  const far=huntOrder({...knife,mobs:at(115),ready:cross}), near=huntOrder({...knife,mobs:at(109),ready:cross});
  assert.ok(far.kind==="attack" && far.skill===undefined,"ท่าสั้นกว่าระยะยืน: ตีธรรมดาไปก่อน ไม่ร่ายลม");
  assert.ok(near.kind==="attack" && near.skill==="assassin.cross");
  const blink=huntOrder({...knife,mobs:at(300),ready:[{id:"assassin.lunge",reach:380}]});
  assert.ok(blink.kind==="attack" && blink.skill==="assassin.lunge");
});

test("Mage hunts with the attack spells on the bar, never the buffs or passives",()=>{
  const c=autoChoice(null);
  const bar={"1":{kind:"skill",id:"mage541.fire.1"},"2":{kind:"skill",id:"mage541.cooldown"},"3":{kind:"skill",id:"mage541.ice.1"},"4":{kind:"skill",id:"mage541.mana"}} as const;
  // (G5.92) fire I starts at 0 like the rest; the shield buff and mana passive are never hunting skills
  assert.deepEqual(huntingSkills(c,bar,{}),[]);
  assert.deepEqual(huntingSkills(c,bar,{"mage541.fire.1":1}),["mage541.fire.1"]);
  assert.deepEqual(huntingSkills(c,bar,{"mage541.fire.1":1,"mage541.ice.1":3,"mage541.cooldown":5,"mage541.mana":5}),["mage541.fire.1","mage541.ice.1"]);
  assert.equal(isHuntSkill("mage541.cooldown"),false);
  assert.equal(isHuntSkill("mage541.slow"),false);
  assert.equal(isHuntSkill("mage541.fire.advanced"),true);
  assert.equal(canHunt({...c,basic:false},["mage541.fire.1"]),undefined);
  assert.ok(canHunt({...c,basic:false},[]));
});

test("ranged classes cast a ready skill in basic-shot range, and walk closer when out of range",()=>{
  const ready=[{id:"archer.pierce",reach:Number.POSITIVE_INFINITY}];
  const near={...base,mobs:[{...mob,x:300}],ready};
  for(const kind of [{archer:true,mage:false},{archer:false,mage:true}]){
    const order=huntOrder({...near,...kind});
    assert.equal(order.kind==="attack" && order.skill,"archer.pierce");
    // no skill ready: the plain shot
    const plain=huntOrder({...near,...kind,ready:[]});
    assert.equal(plain.kind==="attack" && plain.skill,undefined);
    // out of shot range: walk, never cast
    assert.equal(huntOrder({...near,...kind,mobs:[{...mob,x:5000}],config:{...AUTO_DEFAULT,roam:true}}).kind,"approach");
    // blocked line of sight: walk around
    assert.equal(huntOrder({...near,...kind,clear:()=>false}).kind,"approach");
  }
});

test("G12.13 every Mage attack line and tier hunts once learned; unlearned ones and support spells never do",()=>{
  const c=autoChoice(null);
  const attacks=["fire","ice","lightning","earth"].flatMap(e=>["1","2","advanced"].map(t=>"mage541."+e+"."+t));
  for (const id of attacks) assert.equal(isHuntSkill(id),true,id);
  for (const id of ["mage541.cooldown","mage541.haste","mage541.fire.passive","mage541.slow","mage541.reveal","mage541.mana","mage541.mastery"]) assert.equal(isHuntSkill(id),false,id);
  const bar={"1":{kind:"skill",id:"mage541.ice.2"},"2":{kind:"skill",id:"mage541.lightning.2"},"3":{kind:"skill",id:"mage541.earth.advanced"},
    "4":{kind:"skill",id:"mage541.earth.1"},"5":{kind:"skill",id:"mage541.haste"},"6":{kind:"skill",id:"mage541.fire.advanced"}} as const;
  // what the server sends: every Mage skill with its rank, 0 = not learned
  const ranks={"mage541.ice.2":1,"mage541.lightning.2":1,"mage541.earth.advanced":3,"mage541.earth.1":0,"mage541.haste":4,"mage541.fire.advanced":0};
  assert.deepEqual(huntingSkills(c,bar,ranks),["mage541.ice.2","mage541.lightning.2","mage541.earth.advanced"]);
});

test("G12.13 Archer: Pierce hunts only once learned; buffs and passives on the bar never do",()=>{
  const c=autoChoice(null);
  const bar={"1":{kind:"skill",id:"archer.pierce"},"2":{kind:"skill",id:"archer.tempest"},"3":{kind:"skill",id:"archer.roots"},
    "4":{kind:"skill",id:"archer.burst"},"5":{kind:"skill",id:"archer.sight"},"6":{kind:"skill",id:"archer.thorns"},"7":{kind:"skill",id:"archer.rain"}} as const;
  const fresh={"archer.pierce":0,"archer.tempest":0,"archer.roots":0,"archer.burst":0,"archer.sight":0,"archer.thorns":0,"archer.rain":0};
  assert.deepEqual(huntingSkills(c,bar,fresh,true),[], "a fresh Archer has none of these learned");
  const learned={"archer.pierce":1,"archer.tempest":1,"archer.roots":2,"archer.burst":1,"archer.sight":3,"archer.thorns":0,"archer.rain":2};
  assert.deepEqual(huntingSkills(c,bar,learned,true),["archer.tempest","archer.rain","archer.pierce"]);
});

test("G12.26 Archer: a new target from just inside the buffed range, the current one to its edge; loot follows; Mage and Warrior as before",()=>{
  const config={...AUTO_DEFAULT,targets:["slime.leaf"],roam:true};
  const at=(x:number)=>[{...mob,x}];
  const bow={...base,config,archer:true,archerReach:600};
  assert.equal(huntOrder({...bow,mobs:at(595)}).kind,"attack");
  const walk=huntOrder({...bow,mobs:at(596)});
  assert.ok(walk.kind==="approach" && walk.gap===592,"stops just inside the range, not at 78%");
  assert.equal(huntOrder({...bow,mobs:at(600),focus:"a"}).kind,"attack","a small step back does not cancel the shot");
  assert.equal(huntOrder({...bow,mobs:at(601),focus:"a"}).kind,"approach");
  assert.equal(huntOrder({...bow,archerReach:500,mobs:at(560),focus:"a"}).kind,"approach","buff ended: back to 500");
  // the room's copy of our position is late: the position on screen decides
  assert.equal(huntOrder({...bow,mobs:at(640),feet:{x:50,y:0}}).kind,"attack");
  // the nearest monster still comes first
  const two=huntOrder({...bow,mobs:[{...mob,id:"far",x:580},{...mob,id:"near",x:-300}]});
  assert.ok(two.kind==="attack" && two.target.id==="near");
  // loot of a monster killed at the longer range is not left behind
  const loot=(archerReach:number)=>huntOrder({...bow,archerReach,mobs:[],drops:[{id:"d",x:570,y:0,gear:false}]});
  assert.equal(loot(600).kind,"approach");
  assert.equal(loot(500).kind,"wait");
  const mage=huntOrder({...base,config,mage:true,mobs:at(900),feet:{x:600,y:0}});
  assert.ok(mage.kind==="approach" && Math.abs(mage.gap-(MAGE_RANGE-20)*.78)<1e-9);
  const sword=huntOrder({...base,config,mobs:at(200),feet:{x:150,y:0}});
  assert.ok(sword.kind==="approach" && Math.abs(sword.gap-132*.78)<1e-9);
});

test("G12.26 scene wiring: AUTO, the clicked monster, skill keys and the range readout use one number; a buff counts as cast only when sent",()=>{
  const src=(p:string)=>readFileSync(new URL("../src/"+p,import.meta.url),"utf8").replace(/\r\n/g,"\n");
  const scene=src("scenes/FieldScene.ts");
  assert.doesNotMatch(scene,/\barcherRange\(/);
  assert.equal(scene.match(/shotRange\((player|shooter), ?this\.serverNow\)/g)?.length,3); // (G2.21) ปุ่มตีบนจอมือถือใช้ระยะเดียวกัน
  assert.match(scene,/if \(real && !shotLands\(reach, this\.roomSelf\(\), real\)\) return;/);
  assert.match(scene,/return this\.queueArcher\(id, true\);/);
  assert.match(src("scenes/auto-control.ts"),/archerReach:shotRange\(me,serverNow\)/);
  assert.match(src("ui/archer-sight.ts"),/const range = shotRange\(player, serverNow\);/);
  const click=new ClickAttack();
  click.set("a");
  const v={now:0,range:600,inside:5,clear:true,walking:false};
  assert.equal(click.step({...v,distance:596}),"walk");
  assert.equal(click.step({...v,distance:595}),"attack");
  assert.equal(click.step({...v,distance:600}),"attack");
});
