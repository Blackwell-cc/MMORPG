import {LOTUS_ID,LOTUS_HOME,LOTUS_START,LOTUS_COMBAT} from "@upclass/shared/data/pollen-lotus.ts";
import {GEODE_ID,GEODE_HOME,GEODE_START,GEODE_COMBAT} from "@upclass/shared/data/crystal-geode.ts";
import {COBRA_ID,COBRA_HOME,COBRA_START,COBRA_COMBAT} from "@upclass/shared/data/amber-cobra.ts";
import {MARSHAL_ID,MARSHAL_HOME,MARSHAL_START,MARSHAL_COMBAT} from "@upclass/shared/data/mill-marshal.ts";
const LOTUS_TRIAL=process.env.UPCLASS_LOTUS_TRIAL==="1";
const GEODE_TRIAL=process.env.UPCLASS_GEODE_TRIAL==="1";
const COBRA_TRIAL=process.env.UPCLASS_COBRA_TRIAL==="1";
const MARSHAL_TRIAL=process.env.UPCLASS_MARSHAL_TRIAL==="1";
import {BELL_ID,BELL_HOME,BELL_START,BELL_COMBAT} from "@upclass/shared/data/bell-bison.ts";
const BELL_TRIAL=process.env.UPCLASS_BELL_TRIAL==="1";
// Local mini-boss playtests. The map, collision, skills, XP and drops use FieldRoom.
import "./local.mts";
import {randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {createServer as vite} from "vite";
import { ROOM_FIELD } from "@upclass/shared";
import { BASTION_TRIAL,BASTION_ID,BASTION_HOME,BASTION_START,BASTION_COMBAT } from "@upclass/shared/data/bastion.ts";
import { ROOM_POLLEN, ROOM_CRYSTAL, ROOM_AMBER, ROOM_MILL, ROOM_CAMP, ROOM_WATCHTOWER, ROOM_STAIRS, ROOM_HOLLOWWOOD } from "@upclass/shared/data/world.ts";
import { WASP_ID,WASP_TRIAL,WASP_COMBAT,WASP_HOME } from "@upclass/shared/data/glasswing.ts";
import { PINE_TRIAL,PINE_ID,PINE_START,PINE_HOME,PINE_COMBAT } from "@upclass/shared/data/twinpine.ts";
import { POLLEN, CRYSTAL_CAVERN, AMBER_ROOT, WINDMILL_BLUFF, CARAVAN_CAMP, WATCHTOWER, FOREST_STAIRS, HOLLOWWOOD_01, MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { DEW_ID, DEW_HOME, DEW_COMBAT } from "@upclass/shared/data/dewdrop.ts";
import {ITEM} from "@upclass/shared/data/items.ts";
import {novicePlanCost,novicePointsEarned} from "@upclass/shared/rules/novice.ts";
import {createServer} from "../../packages/server/src/app.ts";
import {createDurableServices} from "../../packages/server/src/persistence/index.ts";
import {loadEntryGrowth} from "../../packages/server/src/growth/room-growth.ts";
import {setNoviceMode} from "../../packages/server/src/growth/novice-mode.ts";
import {configureFieldRoom} from "../../packages/server/src/rooms/config.ts";
import {applyServerSwitches,serverSwitchesFromEnv} from "../../packages/server/src/server-switches.ts";
import {LotusPracticeCalendar,GeodePracticeCalendar,CobraPracticeCalendar,MarshalPracticeCalendar,BellPracticeCalendar,BastionPracticeCalendar,MiniPracticeCalendar,PinePracticeCalendar} from "../../packages/server/src/rooms/oakheart.ts";
const layout=LOTUS_TRIAL?POLLEN:GEODE_TRIAL?CRYSTAL_CAVERN:COBRA_TRIAL?AMBER_ROOT:MARSHAL_TRIAL?WINDMILL_BLUFF:BELL_TRIAL?CARAVAN_CAMP:BASTION_TRIAL?WATCHTOWER:PINE_TRIAL?FOREST_STAIRS:WASP_TRIAL?HOLLOWWOOD_01:MEADOW_01;
const bossId=LOTUS_TRIAL?LOTUS_ID:GEODE_TRIAL?GEODE_ID:COBRA_TRIAL?COBRA_ID:MARSHAL_TRIAL?MARSHAL_ID:BELL_TRIAL?BELL_ID:BASTION_TRIAL?BASTION_ID:PINE_TRIAL?PINE_ID:WASP_TRIAL?WASP_ID:DEW_ID;
const host="127.0.0.1",port=LOTUS_TRIAL?2714:GEODE_TRIAL?2713:COBRA_TRIAL?2712:MARSHAL_TRIAL?2710:BELL_TRIAL?2707:BASTION_TRIAL?2705:PINE_TRIAL?2703:WASP_TRIAL?2702:2701,web=port+2700,level=LOTUS_TRIAL?LOTUS_COMBAT.level:GEODE_TRIAL?GEODE_COMBAT.level:COBRA_TRIAL?COBRA_COMBAT.level:MARSHAL_TRIAL?MARSHAL_COMBAT.level:BELL_TRIAL?BELL_COMBAT.level:BASTION_TRIAL?BASTION_COMBAT.level:PINE_TRIAL?PINE_COMBAT.level:WASP_TRIAL?WASP_COMBAT.level:DEW_COMBAT.level;
const addr="http://"+host+":"+web;
const base=fileURLToPath(new URL("../../packages/client",import.meta.url));
const origin=LOTUS_TRIAL?LOTUS_START:GEODE_TRIAL?GEODE_START:COBRA_TRIAL?COBRA_START:MARSHAL_TRIAL?MARSHAL_START:BELL_TRIAL?BELL_START:BASTION_TRIAL?BASTION_START:PINE_TRIAL?PINE_START:layout.links!.find(v=>v.id===(WASP_TRIAL?"meadow-hollow":"town-gate"))!.arrive!;
let field:any;
const {mainQuest,tutorial,...saveWorld}=createDurableServices(":memory:",{sqlite:{checkpointWorker:false}});
const save=saveWorld.save,growth=saveWorld.growth;
const create=save.loadOrCreatePlayer.bind(save);
const setup=new Map<string,Promise<void>>();
save.loadOrCreatePlayer=async(key,name)=>{
  const p=await create(key,name),playerId=p.playerId;
  if(!setup.has(playerId))setup.set(playerId,(async()=>{
    const job="warrior";
    await saveWorld.world.setLastMap(playerId,layout.id);
    await save.applyKillReward({rewardId:randomUUID(),playerId,expGained:0,newLevel:level,newExp:0});
    const promoted=await growth.changeFirstClass!({playerId,jobId:job,level,requestId:randomUUID()});
    if(!promoted.ok)throw Error("Practice class: "+promoted.reason);
    await save.applyKillReward({rewardId:randomUUID(),playerId,expGained:0,newLevel:level,newExp:0,jobExpGained:0,newJobLevel:level,newJobExp:0});
    // Complete the normal one-time skill-tree migration before assigning the practice build.
    await loadEntryGrowth(playerId,level,"DewPractice");
    const statsAdded={str:LOTUS_TRIAL?18:GEODE_TRIAL?23:COBRA_TRIAL?56:MARSHAL_TRIAL?50:BELL_TRIAL?44:BASTION_TRIAL?34:PINE_TRIAL?28:WASP_TRIAL?23:18,vit:LOTUS_TRIAL?7:GEODE_TRIAL?12:COBRA_TRIAL?32:MARSHAL_TRIAL?27:BELL_TRIAL?23:BASTION_TRIAL?18:PINE_TRIAL?13:WASP_TRIAL?9:5,dex:0,int:0,agi:0,luk:0};
    while(novicePlanCost(statsAdded)>novicePointsEarned(level))statsAdded.str--;
    await growth.commitStats({playerId,requestId:randomUUID(),decide:()=>({ok:true,statsAdded,added:statsAdded,spent:novicePlanCost(statsAdded)})});
    if(job==="warrior"){
      const skillsLearned={"warrior.thrust":5,"warrior.skill1":1,"warrior.bash":2};
      await growth.commitSkills({playerId,requestId:randomUUID(),decide:()=>({ok:true,skillsLearned,ranks:skillsLearned,spent:8})});
    }
    {
      await save.saveHotbar(playerId,JSON.stringify({job:"base",page:0,slots:{
        "1":{kind:"skill",id:"warrior.skill1"},"2":{kind:"skill",id:"warrior.thrust"},"3":{kind:"skill",id:"warrior.bash"},
        "7":{kind:"item",id:ITEM.hpPotionM},"8":{kind:"item",id:ITEM.mpPotionM}
      }}));
    }
    for(const itemTypeId of [ITEM.hpPotionM,ITEM.mpPotionM,ITEM.dawnDrop]){
      await save.commitPickup({playerId,requestId:randomUUID(),dropId:randomUUID(),itemTypeId,qty:itemTypeId===ITEM.dawnDrop?5:80},
       {maxBagStacks:40,maxWeight:Infinity,stackable:true,maxStackQty:9999});
    }
  })());
  await setup.get(playerId);
  return create(key,name);
};
save.nameChoice=async playerId=>({name:"ผู้กล้า",chosen:true});
applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);

configureFieldRoom({playerSpawn:origin,playerSpawnJitter:0,monsterBreak:true,arrivalGuardMs:0});
const game=createServer(saveWorld,{wrapRoom(Base,roomName){
  if(roomName!==(LOTUS_TRIAL?ROOM_POLLEN:GEODE_TRIAL?ROOM_CRYSTAL:COBRA_TRIAL?ROOM_AMBER:MARSHAL_TRIAL?ROOM_MILL:BELL_TRIAL?ROOM_CAMP:BASTION_TRIAL?ROOM_WATCHTOWER:PINE_TRIAL?ROOM_STAIRS:WASP_TRIAL?ROOM_HOLLOWWOOD:ROOM_FIELD))return Base;
  return class extends Base{
    fieldConfig(){
      if(LOTUS_TRIAL || GEODE_TRIAL || COBRA_TRIAL || MARSHAL_TRIAL || BELL_TRIAL || BASTION_TRIAL || PINE_TRIAL){
        const config=super.fieldConfig();
        // Ordinary monster offsets are relative to the map spawn, not the practice player's position.
        // Keep the windmill damage trial isolated from roaming cats.
        const youngleafSites=LOTUS_TRIAL||GEODE_TRIAL||COBRA_TRIAL||MARSHAL_TRIAL?[]:config.youngleafSites.map(site=>({...site,
          dx:site.dx+layout.spawn.x-origin.x,dy:site.dy+layout.spawn.y-origin.y}));
        return {...config,youngleafSites,farmCrowd:false,youngleafMinDistance:630,playerSpawn:origin,playerSpawnJitter:0,...(LOTUS_TRIAL?{pollenMiniCalendar:new LotusPracticeCalendar()}:GEODE_TRIAL?{crystalMiniCalendar:new GeodePracticeCalendar()}:COBRA_TRIAL?{amberMiniCalendar:new CobraPracticeCalendar()}:MARSHAL_TRIAL?{millMiniCalendar:new MarshalPracticeCalendar()}:BELL_TRIAL?{campMiniCalendar:new BellPracticeCalendar()}:BASTION_TRIAL?{towerMiniCalendar:new BastionPracticeCalendar()}:{stairsMiniCalendar:new PinePracticeCalendar()})};
      }
      if(WASP_TRIAL)return {...super.fieldConfig(),playerSpawn:origin,playerSpawnJitter:0,
        hollowMiniCalendar:new MiniPracticeCalendar("hornet")};
      return {...super.fieldConfig(),meadowMiniCalendar:new MiniPracticeCalendar("dew")};
    }
    async onCreate(options:any){
      await Base.prototype.onCreate.call(this,options);
      field=this;
    }
  } as typeof Base;
}});
function status(){
  const b=field?.monster(bossId),p=field?.state.players.values().next().value;
  const boss=b?.state;
  return {map:field?.state.mapId,trial:bossId,home:LOTUS_TRIAL?LOTUS_HOME:GEODE_TRIAL?GEODE_HOME:COBRA_TRIAL?COBRA_HOME:MARSHAL_TRIAL?MARSHAL_HOME:BELL_TRIAL?BELL_HOME:BASTION_TRIAL?BASTION_HOME:PINE_TRIAL?PINE_HOME:WASP_TRIAL?WASP_HOME:DEW_HOME,player:p&&{hp:p.hp,x:p.x,y:p.y,level:p.level},
    boss:boss&&{hp:boss.hp,shield:boss.shield,x:boss.x,y:boss.y,mode:boss.mode,move:b.attack?.move.moveId},
    engaged:b?.damageBy.size??0,next:field?.mini?.data.next};
}

const html=readFileSync(new URL("./guide.js",import.meta.url),"utf8");
const app=await vite({root:base,cacheDir:base+"/../../node_modules/.vite-dew-private-"+port,
  server:{host,port:web,strictPort:true,hmr:false,watch:null,open:false},
  plugins:[{name:"dew-practice",transformIndexHtml(){return [{tag:"script",children:html,injectTo:"body"}]},
    configureServer(s){
      s.middlewares.use(async(req,res,next)=>{
        if(req.headers.host!==host+":"+web){res.writeHead(403).end();return}
        const url=new URL(req.url!,addr);
        if(url.pathname==="/"&&!url.searchParams.has("play")){
          res.writeHead(302,{Location:"/?play=1&name=ผู้กล้า&port=".replace("ผู้กล้า",encodeURIComponent("ผู้กล้า"))+port+(LOTUS_TRIAL?"&map=pollen-bells-01&slot=lotus":GEODE_TRIAL?"&map=crystal-cavern-01&slot=geode":COBRA_TRIAL?"&map=amber-root-01&slot=cobra":MARSHAL_TRIAL?"&map=windmill-bluff-01&slot=marshal":BELL_TRIAL?"&map=caravan-camp-01&slot=bell":BASTION_TRIAL?"&map=watchtower-01&slot=bastion":PINE_TRIAL?"&map=forest-stairs-01&slot=pine":WASP_TRIAL?"&map=hollowwood-01&slot=wasp":"&slot=dew")+randomUUID().slice(0,8)}).end();return;
        }
        if(url.pathname==="/dew-state"){res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"}).end(JSON.stringify(status()));return}
        if(url.pathname==="/dew-reset"&&req.method==="POST"&&req.headers.origin===addr&&req.headers["x-practice"]==="dew"){
          const old=field;field=undefined;
          if(old)await old.disconnect();
          res.writeHead(204).end();return;
        }
        next();
      })
    }}]});
await game.listen(port,host);
await app.listen();
console.log(bossId,addr);
