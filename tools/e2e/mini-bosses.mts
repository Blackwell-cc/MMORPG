// (G6.200/G6.198 แชมป์) ลองเจอบอสรองทุกตัวในเกมจริงบนเครื่องนี้ เซฟทิ้ง เงียบเสมอ · เลือกบางตัวด้วย MINI_STAGES=mole,bison
//   เซิร์ฟเวอร์: node --import tsx tools/e2e/mini-bosses.mts        เบราว์เซอร์: node tools/e2e/mini-bosses-browser.cjs <โฟลเดอร์ภาพ>
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const root = process.cwd();
if (process.env.UPCLASS_ENV === "production") throw Error("Disposable local test only");
for (const key of ["TUTORIAL", "HOLLOWWOOD", "WEST_FIELDS", "CARAVAN_CAMP"]) process.env["UPCLASS_" + key] = "1";
Object.assign(process.env, { UPCLASS_COMBAT_STATS: "0", UPCLASS_CHECKPOINT_WORKER: "0" });
const [{ createDurableServices }, { createServer }, { applyServerSwitches, serverSwitchesFromEnv }, { EXP_TO_NEXT }, vite, { default: config }, cal] = await Promise.all([
  import("../../packages/server/src/persistence/index.ts"),
  import("../../packages/server/src/app.ts"),
  import("../../packages/server/src/server-switches.ts"),
  import("../../packages/shared/src/data/progression.ts"),
  import("vite"),
  import("../../packages/client/vite.config.ts"),
  import("../../packages/server/src/rooms/oakheart.ts"),
]);
applyServerSwitches(serverSwitchesFromEnv());
const out = path.join(os.tmpdir(), "upclass-mini-bosses");
fs.mkdirSync(out, { recursive: true });
const run = Date.now();
const services = createDurableServices(path.join(out, run + ".sqlite"));
const keys: unknown[] = [];
const level = Number(process.env.MINI_LEVEL ?? 30);
const only = process.env.MINI_STAGES?.split(",");
const stages = { dew: cal.dewdropFor, wasp: cal.glasswingFor, pine: cal.twinpineFor, mole: cal.bastionFor, bison: cal.bellFor, mill: cal.marshalFor, cobra: cal.cobraFor };
for (const [i, [stage, factory]] of Object.entries(stages).filter(([name]) => !only || only.includes(name)).entries()) {
  const world = factory(services);
  const site = (Number(process.env.MINI_SITE ?? 2) + i) % world.homes.length;
  world.tickHourly(Date.now(), () => (site + 0.5) / world.homes.length);
  const home = world.homes[site]!;
  const key = `mini-${run}-${stage}`;
  const id = (await services.save.loadOrCreatePlayer(key, "ทดลอง" + (i + 1))).playerId;
  await services.save.applyKillReward({ playerId: id, rewardId: "level", expGained: EXP_TO_NEXT.slice(0, level - 1).reduce((a, b) => a + b, 0), newLevel: level, newExp: 0 });
  await services.world.setLastMap(id, world.boss.mapId, { x: home.x - 260, y: home.y + 60 });
  keys.push({ stage, key, mapId: world.boss.mapId, boss: world.boss.type.typeId, site, home });
}
const server = createServer(services);
await server.listen(2903, "127.0.0.1");
const client = path.join(root, "packages/client");
const web = await vite.createServer({ ...config, configFile: false, root: client, cacheDir: path.join(out, "vite"), server: { host: "127.0.0.1", port: 5290, strictPort: true, fs: { allow: [root] } } });
await web.listen();
fs.writeFileSync(path.join(out, "active.json"), JSON.stringify({ url: "http://127.0.0.1:5290/?port=2903&play=warrior&mute=1", keys }));
console.log("MINI_BOSSES_READY");
