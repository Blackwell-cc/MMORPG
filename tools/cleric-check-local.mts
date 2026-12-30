import { fileURLToPath } from "node:url";
import { createServer as vite } from "vite";
import { createServer } from "../packages/server/src/app.ts";
import { createDurableServices } from "../packages/server/src/persistence/index.ts";
import { setNoviceMode } from "../packages/server/src/growth/novice-mode.ts";
import { wrapNoviceLab } from "../packages/server/src/testing/novice-lab.ts";

if(process.env.UPCLASS_ENV==="production")throw Error("Separate local save required");
const path=(p:string)=>fileURLToPath(new URL("../"+p,import.meta.url));
setNoviceMode(true);
// (G7.104) noviceStarterKit removed: Codex G7.98 dropped the option from the server.
const services=createDurableServices(path("packages/server/data/cleric-real-check.sqlite"));
const {playerId}=await services.save.loadOrCreatePlayer("cleric-check-1230","Sunbeam");
await services.save.applyKillReward({rewardId:"cleric-l10",playerId,expGained:1,newLevel:10,newExp:0});
if(!(await services.save.changeFirstClass!({playerId,jobId:"cleric",level:10})).ok)throw Error("job change");
const server=createServer(services);
const client=await vite({root:path("packages/client"),server:{host:"127.0.0.1",port:5489,strictPort:true},});
server.onShutdown(async()=>{await client.close();await services.save.close();});
await server.listen(2709,"127.0.0.1");
await client.listen();
client.printUrls();
