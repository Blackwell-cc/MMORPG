// G16.44 • Isolated loopback host, standard combat, skills and a separate save.
import { fileURLToPath } from "node:url";
import { createServer as vite } from "vite";
import { configureFieldRoom } from "../packages/server/src/rooms/config.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { createServer } from "../packages/server/src/app.ts";
import { createDurableServices } from "../packages/server/src/persistence/index.ts";
import { DEFAULT_SAVE_FILE } from "../packages/server/src/persistence/durable-services.ts";
import { resolvePlaytestSaveFile, setPlaytest, withPlaytestStart } from "../packages/server/src/playtest.ts";
import { combatStatsFromEnv, setCombatStats } from "../packages/server/src/growth/combat-stats.ts";

if (process.env.UPCLASS_ENV === "production") throw Error("Local playtest only");
const line = process.argv.includes("--line");
const port = line ? 2611 : 2610;
const path = (part: string) => fileURLToPath(new URL("../" + part, import.meta.url));
process.env.UPCLASS_PLAYTEST = "1";
process.env.UPCLASS_PLAYTEST_PORT = String(port);
setPlaytest(true);
setCombatStats(combatStatsFromEnv());
const file = resolvePlaytestSaveFile({
  ...process.env, UPCLASS_PLAYTEST_SAVE_FILE: path(line ? "packages/server/data/warrior-bash-line.sqlite" : "packages/server/data/warrior-ward.sqlite"),
}, DEFAULT_SAVE_FILE);
const services = withPlaytestStart(createDurableServices(file));
if(line) {
 configureFieldRoom({playerSpawn:{x:4000,y:2160},playerSpawnJitter:0,youngleafSites:[],
   slimeSpawns:process.argv.includes("--up") ? [{x:4000,y:1920},{x:4260,y:2160},{x:3740,y:2160},{x:4000,y:2420}] : [{x:4240,y:2160},{x:4000,y:2420},{x:3740,y:2160},{x:4000,y:1900}]});
 SLIME_LEAF.wanderSpeed=0;
}
const game = createServer(services);
const client = await vite({ root: path("packages/client"), server: { host: "127.0.0.1", port: line ? 5365 : 5364, strictPort: true } });
game.onShutdown(async () => { await client.close(); await services.save.close(); });
await game.listen(port, "127.0.0.1");
await client.listen();
client.printUrls();
