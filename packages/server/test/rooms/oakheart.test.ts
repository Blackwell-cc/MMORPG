import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rollForestQuality } from "@upclass/shared/data/meadow-quality.ts";
import { OAK_GEAR, OAK_LOOT } from "@upclass/shared/data/oakheart.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { OakBrain, OakCalendar, clearings } from "../../src/rooms/oakheart.ts";
import type { MonsterHost } from "../../src/rooms/monsters.ts";
import { PlayerState } from "../../src/rooms/state.ts";
import { createDurableServices } from "../../src/persistence/index.ts";

test("Oakheart • one active minute per world, drought, warning, fight and cooldown",()=>{
  const world=new OakCalendar();
  for(let i=0;i<180;i++){
    assert.equal(world.defeat(i*60000,"a",()=>.01),false);
    assert.equal(world.defeat(i*60000+1,"b",()=>0),false);
  }
  const t=200*60000;
  assert.ok(world.defeat(t,"a",()=>.01));
  assert.equal(world.data.visit!.arrives,t+60000);
  assert.equal(world.data.visit!.ends,t+480000);
  world.engage(t+70000);
  world.engage(t+95000);
  assert.equal(world.data.visit!.ends,t+550000);
  assert.equal(world.defeat(t+120000,"b",()=>0),false);
  world.finish(t+550000);
  assert.equal(world.defeat(t+550000+3599999,"a",()=>0),false);
  assert.ok(world.defeat(t+550000+3600000,"a",()=>0));
});

test("Oakheart • meadow clearings, locked attacks, shield milestones, BREAK and retreat",()=>{
  const world=new OakCalendar();
  world.defeat(0,"x",()=>0);
  const p=new PlayerState();
  const moves:string[]=[], hits:string[]=[];
  const collision=compileCollision(MEADOW_01);
  for(const site of clearings)assert.ok(!isBlocked(collision,site.x,site.y,48),JSON.stringify(site));
  let present=true;
  const host:MonsterHost={
    now:60000,collision,rng:()=>.5,sessionOfPlayer:()=>"s",
    targetablePlayer:()=>p,targetablePlayers:()=>present?[["s",p]]:[],
    newActionId:randomUUID,broadcastAction:e=>moves.push(e.moveId),
    resolveMonsterAttack:(_,a)=>hits.push(a.move.moveId)
  };
  const b=new OakBrain(host,world,world.data.visit!);
  const step=(now:number)=>{Object.assign(host,{now});b.update(host,.05);};
  p.x=b.home.x+50;p.y=b.home.y;
  step(60100);assert.equal(moves.length,0);
  b.onDamaged("me","s",35);step(60200);
  assert.equal(moves[0],"oak.root-slam");
  b.state.shield=0;b.shieldBroke(64200);
  step(63300);assert.equal(hits.length,0);
  step(64201);assert.equal(moves[1],"oak.tidal-roll");
  p.y+=200;step(65401);step(65700);
  assert.equal(hits.length,1);
  assert.equal(b.state.shield,0);
  b.state.hp=105000;b.onDamaged("me","s",35);
  assert.equal(b.state.shield,25000);
  b.state.shield=0;b.onDamaged("me","s",35);assert.equal(b.state.shield,0);
  b.state.hp=60000;b.onDamaged("me","s",35);step(68000);
  assert.equal(b.state.shield,25000);
  assert.equal(moves.at(-1),"oak.heart-wave");
  const target=b.attack!.area!.y;p.y+=50;
  assert.equal(b.attack!.area!.y,target);
  step(69600);step(69650);assert.equal(hits.length,2);
  const end=b.visit.ends;
  present=false;step(70000);step(90001);
  assert.equal(b.state.hp,150000);assert.equal(b.damageBy.size,0);assert.equal(b.visit.ends,end);
});

test("Oakheart • exclusive drops, exchange, accessory, gear options and calendar survive SQLite restart",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"oak-"));
  const open=()=>createDurableServices(join(dir,"test.sqlite"),{sqlite:{checkpointWorker:false}});
  let s=open();
  try{
    const {playerId}=await s.save.loadOrCreatePlayer("account.demo.1","One");
    const other=await s.save.loadOrCreatePlayer("account.demo.2","Two");
    assert.equal(s.oak!.account(playerId),s.oak!.account(other.playerId));
    const world=new OakCalendar(s.oak);
    world.defeat(0,"r",()=>0);
    world.finish(300);
    assert.equal(OAK_LOOT.length,14);
    assert.equal(OAK_LOOT.filter(d=>d.id.startsWith("oakheart-dagger")).length,2);
    assert.equal(OAK_LOOT.at(-1)!.chancePct,.05);
    const take=async(id:string,qty:number)=>{
      const quality=rollForestQuality(id,randomUUID(),()=>.95);
      const [d]=s.loot.spawnDrops({monsterId:"oakheart-slime",topDamagePlayerId:playerId,x:1,y:1,now:1,
        drops:[{itemTypeId:id,qty,exclusive:true,...(quality&&{quality})}]});
      const claim=(pid:string)=>s.loot.pickup({playerId:pid,playerX:1,playerY:1,requestId:randomUUID(),dropId:d!.dropId,now:2});
      assert.equal((await claim(other.playerId)).ok,false);
      const res=await claim(playerId);
      assert.ok(res.ok && res.stack);
      assert.equal((await claim(playerId)).ok,false);
      return res.stack.stackId;
    };
    const equip=async(stackId:string,level:number)=>s.equipment.answer({requestId:randomUUID(),playerId,kind:"equip",level,role:"warrior",stackId,dead:false});
    for(const g of OAK_GEAR.filter(g=>!g.kind||g.kind==="sword")){
      const stack=await take(g.id,1);
      assert.equal((await equip(stack,19)).ok,false);
      assert.ok((await equip(stack,20)).ok);
    }
    await take("oakheart-fragment",6);
    await take("oakheart-berry",1);
    for(const itemTypeId of ["oakheart-breeches","oakheart-hp"]){
      const input={playerId,npcId:"potion-seller",requestId:randomUUID(),qty:1,itemTypeId};
      const result=await s.items.brew(input);
      assert.equal(typeof result,"object");
      assert.deepEqual(await s.items.brew(input),result);
    }
    await s.save.close();s=open();
    assert.equal(new OakCalendar(s.oak).data.next,3600300);
    const worn=await s.equipment.getEquipped(playerId);
    assert.equal(worn.length,5);
    assert.ok(worn.every(w=>w.quality?.options.length===2));
    const basic=worn.map(({itemTypeId,slot,quality})=>({itemTypeId,slot,quality:{...quality!,grade:"common" as const,options:[]}}));
    assert.deepEqual(activeGearTotals(basic,"warrior").bonus,{guard:100,damage:100,break:450});
    assert.equal(activeGearTotals(basic,"warrior").stats.vit,13);
    assert.ok((await s.equipment.answer({playerId,requestId:randomUUID(),kind:"unequip",slot:"accessory-1",level:20,role:"warrior",dead:false})).ok);
    const bag=await s.save.getInventory(playerId);
    assert.ok(bag.some(i=>i.itemTypeId==="potion.hp-m"));
    assert.ok(bag.some(i=>i.itemTypeId==="oakheart-breeches" && i.quality));
  }finally{await s.save.close();rmSync(dir,{recursive:true,force:true});}
});

test("Oakheart • the heart wave aims at fighters, never at a bigger group that is only hunting nearby",()=>{
  const world=new OakCalendar();
  world.defeat(0,"x",()=>0);
  const fighter=new PlayerState(), hunters=[new PlayerState(),new PlayerState(),new PlayerState()];
  const aimed:string[]=[];
  const host:MonsterHost={
    now:60000,collision:compileCollision(MEADOW_01),rng:()=>.5,sessionOfPlayer:id=>id==="me"?"s":undefined,
    targetablePlayer:()=>fighter,targetablePlayers:()=>[...hunters.map((h,i):[string,PlayerState]=>["h"+i,h]),["s",fighter]],
    newActionId:randomUUID,broadcastAction:e=>{if(e.moveId==="oak.heart-wave")aimed.push(e.targetId!);},resolveMonsterAttack:()=>{}
  };
  const b=new OakBrain(host,world,world.data.visit!);
  fighter.x=b.home.x+60;fighter.y=b.home.y;
  for(const h of hunters){h.x=b.home.x-400;h.y=b.home.y;}
  b.state.hp=60000;b.onDamaged("me","s",35);
  Object.assign(host,{now:60200});b.update(host,.05);
  assert.deepEqual(aimed,["s"]);
});
