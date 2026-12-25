// Local G5.93 animation review. This process has no persistent player database.
import {createServer} from "../../packages/server/src/app.ts";
import {createDurableServices} from "../../packages/server/src/persistence/index.ts";
import {setPlaytest} from "../../packages/server/src/playtest.ts";
import {NOVICE} from "../../packages/shared/src/data/novice.ts";
import {withoutTutorial} from "../../packages/server/src/tutorial/tutorial-switch.ts";
import {applyServerSwitches,serverSwitchesFromEnv} from "../../packages/server/src/server-switches.ts";
import {Encoder} from "@colyseus/schema";

Encoder.BUFFER_SIZE=Math.max(Encoder.BUFFER_SIZE,64*1024);
applyServerSwitches(serverSwitchesFromEnv({}));
const services=createDurableServices(":memory:");
setPlaytest(true);
const load=services.save.loadOrCreatePlayer.bind(services.save);
services.save.loadOrCreatePlayer=async(key,name)=>{
  const player=await load(key,name);
  if(!key.startsWith("mage:") || player.level>=NOVICE.changeLevel) return player;
  const {playerId}=player;
  if (!services.save.changeFirstClass) throw new Error("Mage preview requires class change support");
  await services.save.applyKillReward({playerId,rewardId:"review-"+playerId,expGained:0,newLevel:NOVICE.changeLevel,newExp:0});
  const changed=await services.save.changeFirstClass({playerId,jobId:"mage",level:NOVICE.changeLevel});
  if(!changed.ok) throw new Error(changed.reason);
  return load(key,name);
};
await createServer(withoutTutorial(services)).listen(2678,"127.0.0.1");
console.log("Mage G5.93 · http://127.0.0.1:5398/?mage=1&map=meadow-01&port=2678");
