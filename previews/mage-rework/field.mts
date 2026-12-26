// Local Mage animation review. This process has no persistent player database.
import {createServer} from "../../packages/server/src/app.ts";
import {createDurableServices} from "../../packages/server/src/persistence/index.ts";
import {setPlaytest} from "../../packages/server/src/playtest.ts";
import {NOVICE} from "../../packages/shared/src/data/novice.ts";
import {decideLearn} from "../../packages/shared/src/rules/growth.ts";
import {MAGE_SKILL_BOOK} from "../../packages/shared/src/data/mage-skills.ts";
import {SLIME_LEAF} from "../../packages/shared/src/data/slime.ts";
import {configureFieldRoom,currentFieldRoomConfig} from "../../packages/server/src/rooms/config.ts";
import {layoutSpawns} from "../../packages/server/src/rooms/monsters.ts";
import {withoutTutorial} from "../../packages/server/src/tutorial/tutorial-switch.ts";
import {applyServerSwitches,serverSwitchesFromEnv} from "../../packages/server/src/server-switches.ts";
import {Encoder} from "@colyseus/schema";

Encoder.BUFFER_SIZE=Math.max(Encoder.BUFFER_SIZE,64*1024);
applyServerSwitches(serverSwitchesFromEnv({}));
const services=createDurableServices(":memory:");
setPlaytest(true);
const review=process.env.FIRE_REVIEW;
const compare=review==="pillar";
const showcase=process.env.MAGE_SHOWCASE==="1";
const board=showcase || process.env.BOARD_REVIEW==="1";
const earth=process.env.EARTH_REVIEW==="1";
const elements=process.env.ELEMENT_REVIEW==="1";
if(showcase || elements) process.env.UPCLASS_MAGE_TEST_POINTS="1";
const load=services.save.loadOrCreatePlayer.bind(services.save);
services.save.loadOrCreatePlayer=async(key,name)=>{
  const player=await load(key,name);
  if(!key.startsWith("mage:") || player.level>=NOVICE.changeLevel) return player;
  const {playerId}=player;
  if (!services.save.changeFirstClass) throw new Error("Mage preview requires class change support");
  await services.save.applyKillReward({playerId,rewardId:"review-"+playerId,expGained:0,newLevel:NOVICE.changeLevel,newExp:0});
  const changed=await services.save.changeFirstClass({playerId,jobId:"mage",level:NOVICE.changeLevel});
  if(!changed.ok) throw new Error(changed.reason);
  if(review==="1" || compare || elements || earth || board){
    const job=board ? 10 : earth ? 5 : elements ? 10 : compare ? 4 : 1;
    if(compare || elements || earth || board) await services.save.applyKillReward({playerId,rewardId:"review-job-"+playerId,
      expGained:0,newLevel:NOVICE.changeLevel,newExp:0,newJobLevel:job,newJobExp:0});
    const ranks:Record<string,number>=showcase ? Object.fromEntries([...MAGE_SKILL_BOOK.values()].map(s=>[s.id,s.maxRank])) : earth ? {"mage541.earth.1":5,"mage541.earth.2":4} : elements ? {"mage541.ice.1":5,"mage541.ice.2":3,"mage541.lightning.1":5,"mage541.lightning.2":3} : compare ? {"mage541.fire.1":5,"mage541.fire.2":3} : {"mage541.fire.1":5};
    const learned=await services.save.commitSkills({playerId,requestId:"review-fire-"+playerId,
      decide:cur=>decideLearn(job,cur.skillsLearned,ranks,MAGE_SKILL_BOOK,showcase ? Object.values(ranks).reduce((n,r)=>n+r,0) : elements ? 7 : 5)});
    if (!learned.repeated && !learned.decision.ok) throw new Error(learned.decision.reason);
  }
  return load(key,name);
};
const port=showcase?2687:board?2686:earth?2685:elements?2684:compare?2683:review==="1"?2681:2678;
if (board || earth || elements || compare || review==="1") {
  // Only this in-memory preview starts with a small pack within the 72-unit blast.
  const cfg=currentFieldRoomConfig(), {x,y}=cfg.playerSpawn;
  const homes=layoutSpawns(cfg.slimeCount,cfg.random,cfg.collision,SLIME_LEAF);
  // Local process only: keep idle slimes close while the browser loads the field.
  // Attacking, chasing and returning to their homes still use the real monster AI.
  SLIME_LEAF.wanderRadius=6;
  configureFieldRoom({playerSpawnJitter:0,slimeSpawns:[
    ...(showcase ? [{x:x+262,y},{x:x+337,y:y-44},{x:x+345,y:y+51}] : elements ? [{x:x+125,y},{x:x+224,y},{x:x+322,y},{x:x+149,y:y+89},{x:x+268,y:y+102}]
      : [{x:x+290,y},{x:x+334,y:y-26},{x:x+334,y:y+26}]),
    ...homes.slice(elements ? 5 : 3).filter(p=>Math.hypot(p.x-x,p.y-y)>400),
  ]});
}
await createServer(withoutTutorial(services)).listen(port,"127.0.0.1");
console.log(`Mage · http://127.0.0.1:5398/?mage=1&map=meadow-01&port=${port}${showcase?"&showcase=1":board?"&board=1":earth?"&earth=1":elements?"&elements=1":compare?"&fireReview=pillar":port===2681?"&fireReview=1":""}`);
