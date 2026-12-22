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
import { applyServerSwitches, serverSwitchesFromEnv } from "../packages/server/src/server-switches.ts";

if (process.env.UPCLASS_ENV === "production") throw Error("Local playtest only");
const mark = process.argv.includes("--mark");
const sight = process.argv.includes("--sight");
const trained = sight && process.argv.includes("--trained");
const roots = mark || sight || process.argv.includes("--roots");
const dew = roots || process.argv.includes("--dew");
const thorns = dew || process.argv.includes("--thorns");
const burst = thorns || process.argv.includes("--burst");
const qa = burst && process.argv.includes("--qa");
const ember = burst || process.argv.includes("--ember");
const downpour = ember || process.argv.includes("--downpour");
const rain = downpour || process.argv.includes("--rain");
const blast = rain || process.argv.includes("--blast");
const brand = blast || process.argv.includes("--brand");
const tempest = brand || process.argv.includes("--tempest");
const wing = tempest || process.argv.includes("--wing");
const stride = wing || process.argv.includes("--stride");
const wind = stride || process.argv.includes("--wind");
const pierce = wind || process.argv.includes("--pierce");
const line = pierce && process.argv.includes("--line");
const volley = process.argv.includes("--volley");
const host = "127.0.0.1";
const offset = pierce ? (mark ? (qa ? 72 : 70) : sight ? (qa ? 64 : 60) + Number(line && trained) : roots ? (qa ? 52 : 50) : dew ? (qa ? 42 : 40) : thorns ? (qa ? 32 : 30) : burst ? (qa ? 28 : 26) : ember ? 22 : downpour ? 20 : rain ? 18 : blast ? 16 : brand ? 14 : tempest ? 12 : wing ? 10 : stride ? 8 : wind ? 6 : 4) + Number(line) : volley ? 2 : 0;
const port = 2576 + offset;
const trial = mark ? (line ? "mark-line" : "mark-field") : sight ? (line ? (trained ? "sight-after" : "sight-before") : "sight-field") : roots ? (line ? "roots-line" : "roots") : dew ? (line ? "dew-line" : "dew") : thorns ? (line ? "thorns-line" : "thorns") : burst ? (line ? "burst-line" : "burst") : ember ? (line ? "ember-line" : "ember") : downpour ? (line ? "downpour-line" : "downpour") : rain ? (line ? "rain-line" : "rain") : blast ? (line ? "blast-line" : "blast") : brand ? (line ? "brand-line" : "brand") : tempest ? (line ? "tempest-line" : "tempest") : wing ? (line ? "wing-line" : "wing") : stride ? (line ? "stride-line" : "stride") : wind ? (line ? "wind-line" : "wind") : line ? "line" : pierce ? "pierce" : volley ? "volley" : "shared";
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
  ...process.env, UPCLASS_PLAYTEST_SAVE_FILE:path(`packages/server/data/archer-${trial}${qa ? "-qa" : ""}.sqlite`),
}, DEFAULT_SAVE_FILE);
const services = withPlaytestStart(createDurableServices(file));
// Optional, separate local process. Burst also stages low-HP slimes for an immediate finisher.
if (line) {
  configureFieldRoom({
    playerSpawn:{x:4000,y:2160}, playerSpawnJitter:0, youngleafSites:[],
    // Wing: even the closest lock is beyond 500. Rank 1 reaches 525 / 798 with pierce.
    // 3 targets in the 90-unit burst, 4 in the larger shower, two outside the cap.
    // First slime can reach the Archer and take a little HP before the fifth shot.
    // Four in reach on opposite sides and two controls beyond the roots.
    // Sight: a fixed 520-unit lock in both rooms, between base and trained reach.
    // Mark: two separate locks outside splash range, each survives several cycles.
    slimeSpawns:mark ? [{x:3640,y:2220},{x:4420,y:2200}] : sight ? [{x:3480,y:2160}] : roots ? [[175,28],[-175,28],[174,-128],[-174,-128],[345,58],[-345,58]]
      .map(([dx,dy])=>({x:4000+dx!,y:2160+dy!})) : dew ? [[125,0],[239,72],[238,-76],[430,132],[435,-132],[510,0]]
      .map(([dx,dy])=>({x:4000-dx!,y:2160+dy!})) : thorns ? [[340,0],[436,94],[408,-118],[314,158],[570,133],[565,-157]]
      .map(([dx,dy])=>({x:4000-dx!,y:2160+dy!})) : burst ? [[285,0],[365,102],[365,-102],[437,0],[500,110],[505,-125]].map(([dx,dy])=>({x:4000-dx!,y:2160+dy!})) : rain ? [[305,0],[343,62],[343,-62],[418,0],[448,88],[510,-75]].map(([dx,dy])=>({x:4000-dx!,y:2160+dy!})) : brand ? [[305,0],[355,100],[365,-100],[445,-10],[blast ? 468 : 530,-95],[blast ? 478 : 555,105]].map(([dx,dy])=>({x:4000-dx!,y:2160+dy!})) : tempest ? [[260,0],[330,-90],[375,45],[265,96],[410,-42],[225,-60]].map(([dx,dy]) => ({x:4000-dx!,y:2160+dy!})) : (wing ? [520,620,720,792] : [155,285,415,545]).map((d,i) => ({x:4000-d,y:2160+(wind ? [0,-68,68,0][i]! : 0)})),
  });
  // Keep the row while the skill window is open. Aggro, attacks, damage and respawn are normal.
  SLIME_LEAF.wanderSpeed = 0;
  if (thorns) {
    // Leave the group alive for a second combo and a comparison with plain thorns.
    SLIME_LEAF.maxHp = mark ? 480 : dew ? 240 : 100;
    delete SLIME_LEAF.shield;
  } else if (burst) {
    // One rank-3 Brand kills the lock. Three neighbours survive the blast.
    SLIME_LEAF.maxHp = 23;
    delete SLIME_LEAF.shield;
  }
}
const game = createServer(services);
const client = await vite({ root:path("packages/client"), server:{ host, port:5330+offset, strictPort:true } });
game.onShutdown(async () => { await client.close(); await services.save.close(); });
await game.listen(port,host);
await client.listen();
client.printUrls();
if (process.argv.includes("--open")) client.openBrowser();
