// Parallel local playtest for a checkout whose normal ports may be in use.
// Uses the standard server, rooms, persistence and Vite application.
import { fileURLToPath } from "node:url";
import { createServer as vite } from "vite";
import { createServer } from "../packages/server/src/app.ts";
import { createDurableServices } from "../packages/server/src/persistence/index.ts";
import { DEFAULT_SAVE_FILE } from "../packages/server/src/persistence/durable-services.ts";
import { resolvePlaytestSaveFile, setPlaytest, withPlaytestStart } from "../packages/server/src/playtest.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../packages/server/src/server-switches.ts";

import { MEADOW_DROPS } from "../packages/shared/src/data/youngleaf.ts";
import { ITEM } from "../packages/shared/src/data/items.ts";

if (process.env.UPCLASS_ENV === "production") throw Error("Local playtest only");
// Only this loopback process uses guaranteed outfit drops. Keep existing references
// held by the monster definitions, including the level variants.
for (const [species, id] of Object.entries({
  ...(process.argv.includes("--hands") ? { "pebble-crab": ITEM.travelerShield } : {}),
  "leaf-slime": ITEM.leatherCap, puffcap: ITEM.travelerPants, "sprout-bun": ITEM.travelerOutfit,
})) {
  const rows = MEADOW_DROPS[species];
  const gear = rows?.find(row => row.itemTypeId === id);
  if (!rows || !gear) throw Error("Missing drop: " + id);
  Array.prototype.splice.call(rows, 0, rows.length, { ...gear, chance: 1 });
}
const hands = process.argv.includes("--hands");
const host = "127.0.0.1", port = hands ? 2588 : 2586;
const path = (part: string) => fileURLToPath(new URL("../" + part, import.meta.url));
process.env.UPCLASS_PLAYTEST = "1";
process.env.UPCLASS_PLAYTEST_PORT = String(port);
setPlaytest(true);
// (G7.104 แชมป์ 22 ธ.ค.) สวิตช์เกมชุดเดียวกับ index.ts: ไม่ตั้ง UPCLASS_COMBAT_STATS = ผลอุปกรณ์เปิด · =0 = ปิดแบบออนไลน์
// playtest ไม่มีระบบบัญชี (และ index.ts ปิดโหมดทดลองเมื่อเปิด Novice) จึงไม่รับสวิตช์บัญชี/Novice
const switches = serverSwitchesFromEnv();
if (switches.accounts || switches.noviceEntry) throw Error("Playtest has no accounts or Novice entry: use tools/e2e/test-server.mts");
applyServerSwitches(switches);
const file = resolvePlaytestSaveFile({
  ...process.env, UPCLASS_PLAYTEST_SAVE_FILE:path(hands ? "packages/server/data/hand-classes.sqlite" : "packages/server/data/oak-outfit-03.sqlite"),
}, DEFAULT_SAVE_FILE);
const services = withPlaytestStart(createDurableServices(file));
const game = createServer(services);
const client = await vite({ root:path("packages/client"), server:{ host, port:hands ? 5358 : 5356, strictPort:true } });
game.onShutdown(async () => { await client.close(); await services.save.close(); });
await game.listen(port,host);
await client.listen();
client.printUrls();
if (process.argv.includes("--open")) client.openBrowser();
