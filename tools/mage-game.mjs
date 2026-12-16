// Run from the repository root with node --import tsx tools/mage-game.mjs.
// Boots the game's own Colyseus rooms, SQLite services and Vite client.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer as vite } from "vite";
import { createServer } from "../packages/server/src/app.ts";
import { createDurableServices } from "../packages/server/src/persistence/index.ts";
import { setPlaytest } from "../packages/server/src/playtest.ts";

const host = "127.0.0.1";
const file = join(mkdtempSync(join(tmpdir(),"upclass-mage-")),"trial.sqlite");
process.env.UPCLASS_MAGE_GAME = "1";
setPlaytest(true);
// Start with the real level-one progression, without granting Warrior skills.
const services = createDurableServices(file);
const server = createServer(services);
const client = await vite({
  root:fileURLToPath(new URL("../packages/client/",import.meta.url)),
  server:{host,port:5318,strictPort:true,open:process.argv.includes("--open") ? "/?port=2568&mage=1" : false},
  plugins:[{name:"trial-icon",transformIndexHtml:()=>[
    {tag:"link",attrs:{rel:"icon",href:"data:,"},injectTo:"head"}
  ]}],
});
server.onShutdown(async()=>{
  await client.close();
  services.save.close();
});
await server.listen(2568,host);
await client.listen();
console.log("Mage trial http://127.0.0.1:5318/?port=2568&mage=1");
console.log("Temporary save",file);
