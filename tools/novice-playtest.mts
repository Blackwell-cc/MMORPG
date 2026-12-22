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
const services=createDurableServices(process.env.UPCLASS_NOVICE_SAVE || path("packages/server/data/novice-lab.sqlite"));
const server=createServer(services,{wrapRoom:wrapNoviceLab});
const client=await vite({root:path("packages/client"),server:{host:"127.0.0.1",port:5374,strictPort:true},plugins:[{
  name:"novice-start-page",configureServer(v){v.middlewares.use((req,_res,next)=>{if(req.url==="/")req.url="/novice.html";next();});},
}]});
server.onShutdown(async()=>{await client.close();await services.save.close();});
await server.listen(2620,"127.0.0.1");
await client.listen();
client.printUrls();
