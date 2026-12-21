import { fileURLToPath } from "node:url";
import path from "node:path";
import { mkdirSync } from "node:fs";
if (process.env.UPCLASS_ENV === "production") throw new Error("Use the normal release workflow for production; this launcher uses a separate local save.");
// Set map flags before importing the shared map registry on both client and server.
process.env.UPCLASS_TUTORIAL = "1";
process.env.UPCLASS_HOLLOWWOOD = "1";
process.env.UPCLASS_TRIAL_CLASSES = "0";
process.env.UPCLASS_PLAYTEST = "0";
const root = fileURLToPath(new URL("../", import.meta.url));
const saveFile = process.env.UPCLASS_QUEST_PLAYTEST_SAVE || path.join(root, "packages/server/data/quest-playtest-v2.sqlite");
const port = Number(process.env.UPCLASS_QUEST_SERVER_PORT || 2791);
const clientPort = Number(process.env.UPCLASS_QUEST_CLIENT_PORT || 5191);
for (const value of [port, clientPort]) if (!Number.isInteger(value) || value < 1024 || value > 65535) throw new Error("Invalid local playtest port");
const [{ createServer }, { createDurableServices }, { acquireSaveLock }, { configureEntry, GAME_NEW_CHARACTER_MAP }, { tutorialServices }, { combatStatsFromEnv, setCombatStats, setGearEffects, setClassTrial }, { createServer: vite }] = await Promise.all([
  import("../packages/server/src/app.ts"),
  import("../packages/server/src/persistence/index.ts"),
  import("../packages/server/src/persistence/save-lock.ts"),
  import("../packages/server/src/world/entry.ts"),
  import("../packages/server/src/tutorial/tutorial-switch.ts"),
  import("../packages/server/src/growth/combat-stats.ts"),
  import("vite"),
]);
configureEntry({ newCharacterMap: GAME_NEW_CHARACTER_MAP });
// Match normal entry-point equipment/stat rules; this is not the progression lab.
const combatStats = combatStatsFromEnv();
setCombatStats(combatStats);
setClassTrial(process.env.UPCLASS_CLASS_BALANCE === "1");
setGearEffects(process.env.UPCLASS_COMBAT_STATS === undefined || combatStats);
mkdirSync(path.dirname(saveFile), { recursive: true });
const lease = acquireSaveLock(saveFile);
process.once("exit", () => lease.release());
const durable = createDurableServices(saveFile, { sqlite: { noviceStarterKit: true, newNoviceProfile: true } });
const server = createServer(tutorialServices(durable, true));
let client: Awaited<ReturnType<typeof vite>> | undefined;
let stopping = false;
server.onShutdown(async () => {
  try { await client?.close(); await durable.save.close(); } finally { lease.release(); }
});
const stop = () => {
  if (stopping) return;
  stopping = true;
  void server.gracefullyShutdown(false).finally(() => process.exit(0));
};
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
try {
  client = await vite({ root: path.join(root, "packages/client"), server: { host: "127.0.0.1", port: clientPort, strictPort: true } });
  await server.listen(port, "127.0.0.1");
  await client.listen();
  console.log("UPCLASS quest playtest: http://127.0.0.1:" + clientPort + "/?port=" + port);
  console.log("Separate local save: " + saveFile);
  console.log("Normal quests and class trials; no XP/level cheat buttons or lab endpoints. Ctrl+C stops this launcher.");
} catch (error) {
  console.error(error);
  await server.gracefullyShutdown(false).catch(() => {});
  lease.release();
  process.exitCode = 1;
}
