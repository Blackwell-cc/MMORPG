// Parallel local playtest for a checkout whose normal ports may be in use.
// Uses the standard server, rooms, persistence and Vite application.
import { fileURLToPath } from "node:url";
import { createServer as vite } from "vite";
import { createServer } from "../packages/server/src/app.ts";
import { createDurableServices } from "../packages/server/src/persistence/index.ts";
import { DEFAULT_SAVE_FILE } from "../packages/server/src/persistence/durable-services.ts";
import { resolvePlaytestSaveFile, setPlaytest, withPlaytestStart } from "../packages/server/src/playtest.ts";
import { combatStatsFromEnv, setCombatStats } from "../packages/server/src/growth/combat-stats.ts";

if (process.env.UPCLASS_ENV === "production") throw Error("Local playtest only");
const volley = process.argv.includes("--volley");
const host = "127.0.0.1", port = volley ? 2578 : 2576;
const path = (part: string) => fileURLToPath(new URL("../" + part, import.meta.url));
process.env.UPCLASS_PLAYTEST = "1";
process.env.UPCLASS_PLAYTEST_PORT = String(port);
setPlaytest(true);
setCombatStats(combatStatsFromEnv());
const file = resolvePlaytestSaveFile({
  ...process.env, UPCLASS_PLAYTEST_SAVE_FILE:path(volley ? "packages/server/data/archer-volley.sqlite" : "packages/server/data/archer-shared.sqlite"),
}, DEFAULT_SAVE_FILE);
const services = withPlaytestStart(createDurableServices(file));
const game = createServer(services);
const client = await vite({ root:path("packages/client"), server:{ host, port:volley ? 5332 : 5330, strictPort:true } });
game.onShutdown(async () => { await client.close(); await services.save.close(); });
await game.listen(port,host);
await client.listen();
client.printUrls();
if (process.argv.includes("--open")) client.openBrowser();
