import {FURNACE_GEAR} from "@upclass/shared/data/furnace-gear.ts";
import {activeEquipment,type EquipmentClass} from "@upclass/shared/data/equipment.ts";
import {rollForestQuality} from "@upclass/shared/data/meadow-quality.ts";
// G6.137. Separate in-memory world. This adapter is never loaded by the public server.
import {randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {createServer as vite} from "vite";
import {Client} from "@colyseus/sdk";
import {C2S,ROOM_FIELD} from "@upclass/shared";
import {BOAR_ID,BOAR_NAME,BOAR_HOME,BOAR_COMBAT} from "@upclass/shared/data/furnace-boar.ts";
import {ROOM_WATCHTOWER,ROOM_HOLLOWWOOD} from "@upclass/shared/data/world.ts";
import {GUARDIAN_ID,GUARDIAN_HOME} from "@upclass/shared/data/guardian.ts";
import {OAK_ID} from "@upclass/shared/data/oakheart.ts";
import {ITEM} from "@upclass/shared/data/items.ts";
import {novicePlanCost,novicePointsEarned} from "@upclass/shared/rules/novice.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {isInArea} from "@upclass/shared/rules/geometry.ts";
import {isBlocked,nearestFree} from "@upclass/shared/rules/collision.ts";
import {createServer} from "../../packages/server/src/app.ts";
import {createDurableServices} from "../../packages/server/src/persistence/index.ts";
import {loadEntryGrowth} from "../../packages/server/src/growth/room-growth.ts";
import {setNoviceMode} from "../../packages/server/src/growth/novice-mode.ts";
import {configureFieldRoom} from "../../packages/server/src/rooms/config.ts";
import {applyServerSwitches,serverSwitchesFromEnv} from "../../packages/server/src/server-switches.ts";
import {OakCalendar,calendarFor,clearings} from "../../packages/server/src/rooms/oakheart.ts";

if(process.env.UPCLASS_ENV==="production"||process.env.UPCLASS_ACCOUNTS==="1")throw Error("Local practice only");
const boar=process.env.PRACTICE_BOSS==="boar";
if(boar&&(process.env.UPCLASS_HOLLOWWOOD!=="1"||process.env.UPCLASS_WEST_FIELDS!=="1"))throw Error("Enable the west fields and Hollowwood for practice");
const guardian=process.env.PRACTICE_BOSS==="guardian";
if(guardian && process.env.UPCLASS_HOLLOWWOOD!=="1")throw Error("Enable UPCLASS_HOLLOWWOOD=1 for practice");
const fitting=boar && process.env.FURNACE_FIT==="1";
const bossId=boar?BOAR_ID:guardian?GUARDIAN_ID:OAK_ID, level=fitting?35:boar?BOAR_COMBAT.level:guardian?17:12;
const host="127.0.0.1",port=Number(process.env.OAK_PORT||(boar?2696:guardian?2695:2694)),web=port+2700;
const addr="http://"+host+":"+web;
const base=fileURLToPath(new URL("../../packages/client",import.meta.url));
const home=boar?BOAR_HOME:guardian?GUARDIAN_HOME:clearings[2]!,origin=fitting?{x:742,y:2360}:{x:home.x-(boar?254:guardian?284:260),y:home.y+(boar?-40:guardian?-54:14)};
const jobs=fitting?["mage","archer","assassin","cleric","warrior","archer","mage","assassin","cleric"]:["warrior","archer","mage","assassin","warrior","archer","mage","assassin","warrior"];
const names=fitting?jobs.map((v,i)=>v[0]!.toUpperCase()+v.slice(1)+(i>=4?i:"")):["ต้นกล้า","สายลม","ลูน่า","เงาไม้","ศิลา","ปลายฝน","อรุณ","ราตรี","ภูผา"];
let size=5,phase=1,field:any,owner="",round=0,starting=false;
const bots=new Map<string,{i:number,key:string}>();
const {mainQuest,tutorial,...saveWorld}=createDurableServices(":memory:",{sqlite:{checkpointWorker:false}});
const save=saveWorld.save,growth=saveWorld.growth;
const calendar=boar?new OakCalendar(undefined,false,false,true):calendarFor(saveWorld,guardian);
const create=save.loadOrCreatePlayer.bind(save);
const setup=new Map<string,Promise<void>>();
save.loadOrCreatePlayer=async(key,name)=>{
  const p=await create(key,name),playerId=p.playerId;
  if(!setup.has(playerId))setup.set(playerId,(async()=>{
    const bot=bots.get(key),job=bot?jobs[bot.i]!:"warrior";
    await saveWorld.world.setLastMap(playerId,boar?"watchtower-01":guardian?"hollowwood-01":"meadow-01");
    await save.applyKillReward({rewardId:randomUUID(),playerId,expGained:0,newLevel:level,newExp:0});
    const promoted=await growth.changeFirstClass!({playerId,jobId:job,level,requestId:randomUUID()});
    if(!promoted.ok)throw Error("Practice class: "+promoted.reason);
    await save.applyKillReward({rewardId:randomUUID(),playerId,expGained:0,newLevel:level,newExp:0,jobExpGained:0,newJobLevel:level,newJobExp:0});
    // Complete the normal one-time skill-tree migration before assigning the practice build.
    await loadEntryGrowth(playerId,level,"OakPractice");
    if(fitting){
      const role=job as EquipmentClass;
      const items=FURNACE_GEAR.filter(i=>activeEquipment(i.slot,i.id,role));
      if(items.length!==6)throw Error("Expected six pieces for "+job);
      for(const i of items){
        const quality=rollForestQuality(i.id,randomUUID(),()=>0);
        const [drop]=saveWorld.loot.spawnDrops({monsterId:BOAR_ID,topDamagePlayerId:playerId,x:1,y:1,now:1,
          drops:[{itemTypeId:i.id,qty:1,exclusive:true,quality}]});
        const pickup=await saveWorld.loot.pickup({playerId,playerX:1,playerY:1,requestId:randomUUID(),dropId:drop!.dropId,now:2});
        if(!pickup.ok||!pickup.stack)throw Error("Trial pickup: "+i.id);
        const equipped=await saveWorld.equipment.answer({requestId:randomUUID(),playerId,kind:"equip",
          level,role,stackId:pickup.stack.stackId,dead:false});
        if(!equipped.ok)throw Error("Trial equip: "+i.id+" "+equipped.reason);
      }
      console.log("Equipped",job,items.map(i=>i.id).join(","));
    }
    const statsAdded={str:0,vit:boar?15:guardian?9:5,dex:0,int:0,agi:0,luk:0,[(job==="mage"||job==="cleric")?"int":job==="archer"?"dex":job==="assassin"?"agi":"str"]:boar?33:guardian?25:18};
    const main=(job==="mage"||job==="cleric")?"int":job==="archer"?"dex":job==="assassin"?"agi":"str";
    while(novicePlanCost(statsAdded)>novicePointsEarned(level))statsAdded[main]--;
    await growth.commitStats({playerId,requestId:randomUUID(),decide:()=>({ok:true,statsAdded,added:statsAdded,spent:novicePlanCost(statsAdded)})});
    if(job==="warrior"){
      const skillsLearned={"warrior.thrust":5,"warrior.skill1":1,"warrior.bash":2};
      await growth.commitSkills({playerId,requestId:randomUUID(),decide:()=>({ok:true,skillsLearned,ranks:skillsLearned,spent:8})});
    }
    if(!bot){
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
configureFieldRoom({playerSpawn:origin,playerSpawnJitter:0,slimeSpawns:[],youngleafSites:[],monsterBreak:true,arrivalGuardMs:0,monsterPack:null});

function spawn(){
  const now=Date.now();
  calendar.owner=field.roomId;
  calendar.data={next:0,rolls:0,visit:{id:randomUUID(),site:guardian||boar?0:2,arrives:now,ends:now+420000,engaged:false}};
}
const game=createServer(saveWorld,{wrapRoom(Base,roomName){
  if(roomName!==(boar?ROOM_WATCHTOWER:guardian?ROOM_HOLLOWWOOD:ROOM_FIELD))return Base;
  return class extends Base{
    fieldConfig(){
      const cfg=super.fieldConfig();
      return guardian||boar?{...cfg,watchtowerCalendar:boar?calendar:undefined,farmCrowd:false,playerSpawn:nearestFree(cfg.collision,origin.x,origin.y,PLAYER.bodyRadius),youngleafSites:[]}:cfg;
    }
    async onCreate(options:any){
      await Base.prototype.onCreate.call(this,options);
      field=this;spawn();
    }
    async onJoin(c:any){
      await Base.prototype.onJoin.call(this,c);
      const rt=field.runtimes.get(c.sessionId);
      const i=rt.state.name.startsWith("AI ")?names.indexOf(rt.state.name.slice(3)):-1;
      if(i<0){
        owner=c.sessionId;
        console.log("Warrior joined",rt.state.level,rt.state.maxHp,rt.growth.jobId);
        void startTeam().catch(console.error);
      }else{
        const a=i*2.4+Math.PI/2;
        const pt=fitting&&i<4?nearestFree(field.cfg.collision,origin.x+165*(i+1),origin.y,PLAYER.bodyRadius):nearestFree(field.cfg.collision,home.x+Math.cos(a)*228,home.y+Math.sin(a)*210,PLAYER.bodyRadius);
        Object.assign(rt.state,pt);
      }
    }
  } as typeof Base;
}});
const team:any[]=[];
async function startTeam(){
  if(starting||team.length)return;
  starting=true;
  const stamp=round;
  try{
    for(let i=0;i<size-1&&stamp===round;i++){
      const key=randomUUID();
      bots.set(key,{i,key});
      const c=new Client("http://"+host+":"+port);
      const room=await c.joinById(field.roomId,{playerKey:key,name:"AI "+names[i]});
      room.onMessage("*",()=>{});
      if(stamp!==round){await room.leave();return}
      team.push({i,room,seq:0,attack:0,heal:0,evade:0});
    }
    console.log("Party ready",team.length+1);
  }finally{starting=false}
}
function step(bot:any,b:any,now:number){
  const {i,room}=bot,rt=field.runtimes.get(room.sessionId);
  if(!rt||rt.state.disconnected)return;
  const p=rt.state,m=b.state;
  const send=(key:string,data:any)=>room.send(key,data);
  if(p.hp<=0){
    bot.dead??=now;
    if(now-bot.dead>4200 && now>=bot.heal){
      send(C2S.revive,{requestId:randomUUID(),mode:"here"});bot.heal=now+4000;
    }
    return;
  }
  delete bot.dead;
  if(now>=bot.heal && p.hp<p.maxHp*.66){
    send(C2S.useItem,{requestId:randomUUID(),itemTypeId:ITEM.hpPotionM});bot.heal=now+2600;
  }
  const dx=m.x-p.x,dy=m.y-p.y,d=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
  const ranged=jobs[i]==="cleric"||jobs[i]==="archer"||jobs[i]==="mage";
  const ideal=ranged?245:96;
  const a=b.attack;
  if(a?.area && now>=a.startedAt+280+55*(i%4) && now<a.resolvesAt &&
     isInArea(a.area,p.x,p.y,PLAYER.bodyRadius) && bot.avoiding!==a.actionId){
    let best=Infinity;
    const world=field.cfg.collision;
    for(let k=0;k<24;k++){
      const t=k*Math.PI/12,x=Math.cos(t),y=Math.sin(t);
      for(let l=8;l<320;l+=8){
        const qx=p.x+l*x,qy=p.y+l*y;
        if(isBlocked(world,qx,qy,PLAYER.bodyRadius))break;
        if(isInArea(a.area,qx,qy,PLAYER.bodyRadius+15))continue;
        const cost=l+Math.abs(Math.hypot(m.x-qx,m.y-qy)-ideal)*.16;
        if(cost<best){best=cost;bot.escape={x,y,len:l};}
        break;
      }
    }
    if(Number.isFinite(best)){
      bot.avoiding=a.actionId;bot.evade=a.resolvesAt+100+(boar&&a.area.shape==="rect"?BOAR_COMBAT.dashMs+BOAR_COMBAT.afterburnMs:0);
      if(bot.escape.len>105)send(C2S.dash,{seq:++bot.seq,dirX:bot.escape.x,dirY:bot.escape.y});
    }
  }
  const evading=bot.evade>now&&a?.actionId===bot.avoiding;
  const run=evading && isInArea(a.area,p.x,p.y,PLAYER.bodyRadius+12);
  const speed=d>ideal+24?1:d<ideal-42?-1:0;
  const vx=evading?(run?bot.escape.x:0):Math.cos(angle)*speed,vy=evading?(run?bot.escape.y:0):Math.sin(angle)*speed;
  send(C2S.input,{seq:++bot.seq,moveX:vx,moveY:vy});
  if(!evading && d<(ranged?355:162) && now>=bot.attack){
    send(C2S.attack,{requestId:randomUUID(),kind:"basic",aimX:Math.round(m.x),aimY:Math.round(m.y),targetId:bossId});
    bot.attack=now+200;
  }
}
function status(){
  const b=field?.monster(bossId),p=field?.state.players.get(owner);
  return {size,phase,ready:team.length,hp:b?.state.hp,max:b?.state.maxHp,shield:b?.state.shield,shieldMax:b?.state.shieldMax,
    engaged:b?.damageBy.size??0,left:Math.ceil(((calendar.data.visit?.ends??Date.now())-Date.now())/1000),
    player:p&&{hp:p.hp,max:p.maxHp,x:p.x,y:p.y},actors:field?[...field.state.players.values()].map((v:any)=>[v.name,v.hp,Math.round(v.x),Math.round(v.y),b?.damageBy.get(v.id)||0]):[]};
}
setInterval(()=>{
 if(!field||!owner)return;
 const b=field.monster(bossId),p=field.state.players.get(owner);
 if(!b?.alive||!p||p.disconnected)return;
 const now=Date.now();
 if(!b.damageBy.size){
   if(calendar.data.visit && !calendar.data.visit.engaged)calendar.data.visit.ends=now+420000;
   if(phase!==1 && b.state.hp===b.state.maxHp)b.state.hp=Math.floor(b.state.maxHp*(phase===2 ? .69 : .39));
   for(const bot of team)if(bot.attack){bot.room.send(C2S.input,{seq:++bot.seq,moveX:0,moveY:0});bot.attack=0}
   return;
 }
 for(const bot of team)step(bot,b,now);
},100);
const html=readFileSync(new URL("./controls.html",import.meta.url),"utf8").replace("ราชันรากโอ๊ก",boar?BOAR_NAME:guardian?"อสูรโพรงไม้บรรพกาล":"ราชันรากโอ๊ก");
const app=await vite({root:base,cacheDir:base+"/../../node_modules/.vite-oak-private-"+port,
  server:{host,port:web,strictPort:true,hmr:false,watch:null,open:false},
  plugins:[{name:"oak-practice",transformIndexHtml(){return [{tag:"script",children:fitting?html.replace("top:35%;left:2%", "top:44%;right:2%").replace("left:0;top:38px","right:0;top:38px;max-height:48vh;overflow:auto"):html,injectTo:"body"}]},
    configureServer(s){
      s.middlewares.use(async(req,res,next)=>{
        if(req.headers.host!==host+":"+web){res.writeHead(403).end();return}
        const url=new URL(req.url!,addr);
        if(url.pathname==="/"&&!url.searchParams.has("play")){
          res.writeHead(302,{Location:"/?play=1&name=ผู้กล้า&port=".replace("ผู้กล้า",encodeURIComponent("ผู้กล้า"))+port+(boar?"&map=watchtower-01":guardian?"&map=hollowwood-01":"")+"&slot=oak"+randomUUID().slice(0,8)}).end();return;
        }
        if(url.pathname==="/oak-state"){res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"}).end(JSON.stringify(status()));return}
        if(url.pathname==="/oak-reset"&&req.method==="POST"&&req.headers.origin===addr&&req.headers["x-practice"]==="oak"){
          const n=Number(url.searchParams.get("size")),f=Number(url.searchParams.get("phase"));
          if(![1,3,5,10].includes(n)||![1,2,3].includes(f)||starting){res.writeHead(409).end();return}
          owner="";round++;size=n;phase=f;
          const old=field;field=undefined;team.length=0;bots.clear();
          if(old)await old.disconnect();
          res.writeHead(204).end();return;
        }
        next();
      })
    }}]});
await game.listen(port,host);
await app.listen();
console.log(bossId,"V4",addr);
