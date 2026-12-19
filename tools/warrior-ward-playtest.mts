// G16.44 • Isolated loopback host, standard combat, skills and a separate save.
import { fileURLToPath } from "node:url";
import { createServer as vite } from "vite";
import { createServer } from "../packages/server/src/app.ts";
import { createDurableServices } from "../packages/server/src/persistence/index.ts";
import { DEFAULT_SAVE_FILE } from "../packages/server/src/persistence/durable-services.ts";
import { resolvePlaytestSaveFile, setPlaytest, withPlaytestStart } from "../packages/server/src/playtest.ts";
import { combatStatsFromEnv, setCombatStats } from "../packages/server/src/growth/combat-stats.ts";

if (process.env.UPCLASS_ENV === "production") throw Error("Local playtest only");
const path = (part: string) => fileURLToPath(new URL("../" + part, import.meta.url));
process.env.UPCLASS_PLAYTEST = "1";
process.env.UPCLASS_PLAYTEST_PORT = "2610";
setPlaytest(true);
setCombatStats(combatStatsFromEnv());
const file = resolvePlaytestSaveFile({
  ...process.env, UPCLASS_PLAYTEST_SAVE_FILE: path("packages/server/data/warrior-ward.sqlite"),
}, DEFAULT_SAVE_FILE);
const services = withPlaytestStart(createDurableServices(file));
const game = createServer(services);
const client = await vite({ root: path("packages/client"), server: { host: "127.0.0.1", port: 5364, strictPort: true } });
game.onShutdown(async () => { await client.close(); await services.save.close(); });
await game.listen(2610, "127.0.0.1");
await client.listen();
client.printUrls();
