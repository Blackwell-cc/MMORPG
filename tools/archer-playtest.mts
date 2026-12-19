// Parallel local playtest for a checkout whose normal ports may be in use.
// Uses the standard server, rooms, persistence and Vite application.
import { fileURLToPath } from "node:url";
import { createServer as vite } from "vite";
import { createServer } from "../packages/server/src/app.ts";
import { configureFieldRoom } from "../packages/server/src/rooms/config.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { createDurableServices } from "../packages/server/src/persistence/index.ts";
import { DEFAULT_SAVE_FILE } from "../packages/server/src/persistence/durable-services.ts";
import { resolvePlaytestSaveFile, setPlaytest, withPlaytestStart } from "../packages/server/src/playtest.ts";
import { combatStatsFromEnv, setCombatStats } from "../packages/server/src/growth/combat-stats.ts";

if (process.env.UPCLASS_ENV === "production") throw Error("Local playtest only");
const pierce = process.argv.includes("--pierce");
const line = pierce && process.argv.includes("--line");
const volley = process.argv.includes("--volley");
const host = "127.0.0.1", port = line ? 2581 : pierce ? 2580 : volley ? 2578 : 2576;
const path = (part: string) => fileURLToPath(new URL("../" + part, import.meta.url));
process.env.UPCLASS_PLAYTEST = "1";
process.env.UPCLASS_PLAYTEST_PORT = String(port);
setPlaytest(true);
setCombatStats(combatStatsFromEnv());
const file = resolvePlaytestSaveFile({
  ...process.env, UPCLASS_PLAYTEST_SAVE_FILE:path(line ? "packages/server/data/archer-line.sqlite" : pierce ? "packages/server/data/archer-pierce.sqlite" : volley ? "packages/server/data/archer-volley.sqlite" : "packages/server/data/archer-shared.sqlite"),
}, DEFAULT_SAVE_FILE);
const services = withPlaytestStart(createDurableServices(file));
// Optional, separate local process. Only the initial approach is staged.
if (line) {
  configureFieldRoom({
    playerSpawn:{x:4000,y:2160}, playerSpawnJitter:0, youngleafSites:[],
    slimeSpawns:[155,285,415,545].map(d => ({x:4000-d,y:2160})),
  });
  // Keep the row while the skill window is open. Aggro, attacks, damage and respawn are normal.
  SLIME_LEAF.wanderSpeed = 0;
}
const game = createServer(services);
const client = await vite({ root:path("packages/client"), server:{ host, port:line ? 5335 : pierce ? 5334 : volley ? 5332 : 5330, strictPort:true } });
game.onShutdown(async () => { await client.close(); await services.save.close(); });
await game.listen(port,host);
await client.listen();
client.printUrls();
if (process.argv.includes("--open")) client.openBrowser();
