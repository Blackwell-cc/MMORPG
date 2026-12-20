// Explicit administrative preparation of the owner's three new, isolated fitting characters.
// Dry-run by default. Run from the exact beta release whose item catalog is live.
import {DatabaseSync} from "node:sqlite";
import {existsSync,writeFileSync} from "node:fs";
import {parseArgs} from "node:util";
import {createDurableServices} from "../packages/server/src/persistence/index.ts";
import {FOREST_GEAR} from "../packages/shared/src/data/field-catalog.ts";
import {activeEquipment,equipmentOf} from "../packages/shared/src/data/equipment.ts";
import {ITEM,ITEM_TYPES} from "../packages/shared/src/data/items.ts";
import {meadowLevel,rollForestQuality,rollMeadowQuality} from "../packages/shared/src/data/meadow-quality.ts";
const {values}=parseArgs({options:{file:{type:"string"},backup:{type:"string"},report:{type:"string"},apply:{type:"boolean",default:false}}});
if(!values.file||!existsSync(values.file))throw Error("Existing save --file required");
const targets=[["ลองชุดWarrior","warrior"],["ลองชุดMage","mage"],["ลองชุดArcher","archer"]] as const;
const read=new DatabaseSync(values.file,{readOnly:true});
const players=targets.map(([name,role])=>{
 const p=read.prepare("SELECT player_id,name,level,job_id FROM players WHERE name=?").all(name);
 if(p.length!==1)throw Error("Exactly one isolated fitting character required: "+name);
 return {...p[0],name,role} as {player_id:string,name:string,level:number,job_id:string,role:typeof role};
});read.close();
const first=[ITEM.leatherCap,ITEM.travelerOutfit,ITEM.travelerPants,ITEM.travelerShield,ITEM.trackerSword,ITEM.trackerShield,ITEM.acornBow,ITEM.leafStaff,ITEM.puffcapBook,ITEM.oakGuard,ITEM.sporeSage,ITEM.rangerLeaf,ITEM.oakQuiver];
const plans=players.map(p=>({...p,ids:[...new Set([...first,...FOREST_GEAR.map(i=>i.id)])].filter(id=>{const e=equipmentOf(id);return e&&activeEquipment(e.slot,id,p.role)})}));
if(!values.apply){console.log(JSON.stringify(plans.map(p=>({name:p.name,role:p.role,items:p.ids.length,level:Math.max(30,...p.ids.map(meadowLevel))})),null,2));process.exit(0)}
if(!values.backup||!existsSync(values.backup))throw Error("Verified backup --backup required");
const health=await(await fetch("http://127.0.0.1:8096/health")).json() as {players:number,version:string};
if(health.players!==0)throw Error("Fitting characters must be offline; wait for zero online players");
const service=createDurableServices(values.file,{sqlite:{checkpointWorker:false}});
const report=[];
try{
 for(const p of plans){
  const level=Math.max(30,...p.ids.map(meadowLevel));
  const rewardId="wardrobe796-level-"+p.player_id;
  await service.save.applyKillReward({playerId:p.player_id,rewardId,expGained:0,newLevel:level,newExp:0});
  const changed=await service.save.changeFirstClass({playerId:p.player_id,jobId:p.role,level});
  if(!changed.ok)throw Error("Class preparation failed for "+p.name);
  for(const id of p.ids){
   const uid="wardrobe796-"+p.player_id+"-"+id;
   const quality=rollForestQuality(id,uid,()=>0)??rollMeadowQuality(id,uid,()=>0);
   if(!quality)throw Error("Missing quality "+id);
   const result=await service.save.commitPickup({requestId:uid,playerId:p.player_id,dropId:uid,itemTypeId:id,qty:1,quality},{maxBagStacks:200,maxStackQty:1,stackable:false});
   if(!result.ok)throw Error("Grant failed "+id+" "+JSON.stringify(result));
  }
  const bag=await service.save.getInventory(p.player_id);
  const head="cc-guard-"+(p.role==="warrior"?"helm":p.role==="mage"?"hat":"hood");
  const items=[head,"cc-coat","cc-legs",p.role==="warrior"?"cc-saber":p.role==="mage"?"cc-staff":"cc-bow",p.role==="warrior"?"cc-wall":p.role==="mage"?"cc-book":"cc-guard-quiver"];
  for(const id of items){
   const stack=bag.find(i=>i.itemTypeId===id);
   if(!stack)throw Error("Missing granted item "+id);
   const out=await service.equipment.answer({requestId:"wardrobe796-equip-"+p.player_id+"-"+id,playerId:p.player_id,kind:"equip",stackId:stack.stackId,level,role:p.role,dead:false});
   if(!out.ok)throw Error("Equip failed "+id+" "+JSON.stringify(out));
  }
  const worn=await service.equipment.getEquipped(p.player_id);
  if(!items.every(id=>worn.some(i=>i.itemTypeId===id)))throw Error("Equipped state mismatch");
  report.push({name:p.name,role:p.role,level,itemCount:p.ids.length,items:p.ids.map(id=>({id,name:ITEM_TYPES[id]?.name})),equipped:worn.map(w=>({slot:w.slot,id:w.itemTypeId,name:ITEM_TYPES[w.itemTypeId]?.name}))});
 }
 if(values.report)writeFileSync(values.report,JSON.stringify({version:health.version,at:new Date().toISOString(),grade:"common",report},null,2)+"\n");
 console.log(JSON.stringify(report.map(({items,...r})=>r),null,2));
}finally{await service.save.close()}
