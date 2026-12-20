// Only the named browser-QA character may receive these removable test pieces.
import {createDurableServices} from "../packages/server/src/persistence/index.ts";
import {ITEM} from "../packages/shared/src/data/items.ts";
import {fileURLToPath} from "node:url";
const playerId=process.argv[2];
if(!playerId||process.env.UPCLASS_ENV==="production")throw Error("Local QA player required");
const services=createDurableServices(process.env.UPCLASS_NOVICE_SAVE||fileURLToPath(new URL("../packages/server/data/novice-lab.sqlite",import.meta.url)));
try{
 const name=await services.save.nameChoice!(playerId);
 if(!name.name.startsWith("ชุดบี"))throw Error("Not a Novice B QA character");
 for(const itemTypeId of [ITEM.travelerOutfit,ITEM.travelerPants,ITEM.travelerShield,ITEM.travelerSword]){
  if([...(await services.save.getInventory(playerId)),...(await services.save.getEquipped(playerId))].some(i=>i.itemTypeId===itemTypeId))continue;
  const [d]=services.loot.spawnDrops({monsterId:"novice-b-qa",x:0,y:0,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId,qty:1}]});
  const result=await services.loot.pickup({requestId:crypto.randomUUID(),playerId,playerX:0,playerY:0,dropId:d!.dropId,now:1});
  if(!result.ok)throw Error("QA item pickup failed");
 }
 console.log(JSON.stringify([...(await services.save.getInventory(playerId)),...(await services.save.getEquipped(playerId))]));
}finally{await services.save.close()}
