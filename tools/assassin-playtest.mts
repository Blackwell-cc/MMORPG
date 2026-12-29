// Parallel local playtest for a checkout whose normal ports may be in use.
// Uses the standard server, rooms, persistence and Vite application.
import { fileURLToPath } from "node:url";
import { createServer as vite } from "vite";
import { createServer } from "../packages/server/src/app.ts";
import { createDurableServices } from "../packages/server/src/persistence/index.ts";
import { DEFAULT_SAVE_FILE } from "../packages/server/src/persistence/durable-services.ts";
import { resolvePlaytestSaveFile, setPlaytest, withPlaytestStart } from "../packages/server/src/playtest.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../packages/server/src/server-switches.ts";

if (process.env.UPCLASS_ENV === "production") throw Error("Local playtest only");
const host = "127.0.0.1";
const qa = process.argv.includes("--qa");
const port = qa ? 2689 : 2688;
const path = (part: string) => fileURLToPath(new URL("../" + part, import.meta.url));
process.env.UPCLASS_PLAYTEST = "1";
process.env.VITE_UPCLASS_ASSASSIN = "1";
process.env.UPCLASS_PLAYTEST_PORT = String(port);
setPlaytest(true);
// (G7.104 แชมป์ 22 ธ.ค.) สวิตช์เกมชุดเดียวกับ index.ts: ไม่ตั้ง UPCLASS_COMBAT_STATS = ผลอุปกรณ์เปิด · =0 = ปิดแบบออนไลน์
// playtest ไม่มีระบบบัญชี (และ index.ts ปิดโหมดทดลองเมื่อเปิด Novice) จึงไม่รับสวิตช์บัญชี/Novice
const switches = serverSwitchesFromEnv();
if (switches.accounts || switches.noviceEntry) throw Error("Playtest has no accounts or Novice entry: use tools/e2e/test-server.mts");
applyServerSwitches(switches);
const file = resolvePlaytestSaveFile({
  ...process.env, UPCLASS_PLAYTEST_SAVE_FILE:path(`packages/server/data/assassin-shared${qa ? "-qa" : ""}.sqlite`),
}, DEFAULT_SAVE_FILE);
const services = withPlaytestStart(createDurableServices(file));
const game = createServer(services);
const client = await vite({ root:path("packages/client"), server:{ host, port:qa ? 5469 : 5468, strictPort:true } });
game.onShutdown(async () => { await client.close(); await services.save.close(); });
await game.listen(port,host);
await client.listen();
client.printUrls();
if (process.argv.includes("--open")) client.openBrowser();
