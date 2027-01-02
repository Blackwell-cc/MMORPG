// (G18.16 แชมป์ ทีม F 16 ธ.ค. 2026) เซิร์ฟเวอร์สำหรับทดสอบโหลดเท่านั้น: โค้ดโหมดจริงตัวเดียวกับ npm run beta
// (betaServerSetup: รหัสเชิญ จำนวนผู้เล่นสูงสุด บันทึก JSON จับเวลารอบ) บนพอร์ตและไฟล์บันทึกทิ้งได้ของโปรเซสนี้
// ต่างจากของจริงอย่างเดียว: ตัวละครใหม่ที่ชื่อขึ้นต้น botT เริ่มในเมือง (ที่เหลือเริ่มทุ่งตามปกติ) ให้วัดสองแผนที่พร้อมกันได้
// ไม่เสิร์ฟหน้าเกม ไม่ตั้งเวลาสำรองข้อมูล · ห้ามใช้พอร์ต 2567 และ 5173
//
//   node --import tsx tools/load/load-server.mts --port 2902 --invite UPC-LOAD-TEST --save D:\tmp\load.sqlite [--max 0]
//        [--sync full|normal] [--commit-timing] [--meadow-crowd on|off]
// (G18.70 23 ธ.ค. แชมป์ ทีม H) --field-map ใส่ได้หลายแมพคั่นด้วยจุลภาค = วนบอทในทุ่งตามลำดับบอท (tools/load/start-maps.mts) · แมพเดียว = ทุกตัวแมพนั้น
//   --bot-level auto = ตัวละครใหม่ของบอทในทุ่งได้เลเวลที่เหมาะกับแมพเริ่ม (ทุ่ง 1 ป่าโพรงไม้ 12 บันไดป่า 18 ที่เหลือเพดาน MAX_LEVEL) · ตัวเลข = ทุกตัวเลเวลนั้น
//     ไม่ใส่ = เลเวล 1 แบบเดิม · ตั้งด้วย applyKillReward ครั้งเดียวตอนสร้างตัวละคร (เป็น COMMIT ในขั้นเข้าเกม ไม่ใช่ขั้นวัด)
//   --farm-crowd off = แมพฟาร์มใช้จุดเดิมของ Codex เกิดใหม่ 8 วินาที (ก่อน G6.78) ไว้เทียบ · ค่าเริ่ม on เหมือนเกมจริง
// (G6.76 23 ธ.ค.) --meadow-crowd off = ทุ่งใบอ่อนใช้ 32 จุดเควสหลักเดิม เกิดใหม่ 8 วินาที (ก่อน G6.76) ไว้เทียบโหลด · ค่าเริ่ม on เหมือนเกมจริง
// (G18.23 18 ธ.ค.) ตัวเลือกวัดผลบนไฟล์บันทึกทิ้งได้เท่านั้น ไม่เปลี่ยนค่าตั้งต้นของเกมจริง (npm run beta ไม่ผ่านไฟล์นี้ และรอดิสก์ FULL เสมอ):
// (G18.76 23 ธ.ค. แชมป์ ทีม H) ตัวกวาดผลเก็บของที่ล้มทำงานเหมือนเซิร์ฟเวอร์จริง (index.ts: เก็บ 10 นาที กวาดทุก 10 นาที)
//   --pickup-sweep-ms N = ทดสอบเท่านั้น: เก็บผลล้ม N ms และกวาดทุก N ms · พิมพ์ {"ev":"pickup-sweep"} ต่อรอบ
//   (ผลล้มก่อน/หลังกวาด ชุด เวลาชุดนานสุด) ให้ load-heavy.mts เทียบช่วงวัดที่มีการกวาดกับช่วงที่ไม่มี
//   --sync normal    SQLite ไม่รอดิสก์ทุก COMMIT (เทียบกับ full ที่เป็นค่าตั้งต้น)
//   --commit-timing  วัดเวลา COMMIT ต่อรายการ (G18.24 เหมือน UPCLASS_COMMIT_TIMING=1) /health มี commits และแต่ละช่วง 5 วินาทีมี commits ของช่วงนั้น
//                    เพิ่มราว 77 µs ต่อ COMMIT: รอบที่ไม่ได้วัด COMMIT ไม่ต้องเปิด
// (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) เปิดจาก cpu-rounds.mts (fork): ข้อความ {cmd:"cpu-start"} เริ่มเก็บ CPU profile
//   {cmd:"cpu-stop",file} หยุดแล้วเขียนไฟล์ · เก็บเฉพาะช่วงวัด ไม่ปนช่วงเปิดเซิร์ฟเวอร์และช่วงบอทเข้า
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import v8 from "node:v8";
import vm from "node:vm";
import { Session } from "node:inspector";
import { DatabaseSync } from "node:sqlite";
import type { WorldStore } from "@upclass/shared";
import { MAX_LEVEL } from "@upclass/shared/data/progression.ts";
import { MAP_ROOMS, TOWN_MAP_ID, roomForMap } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { readBetaConfig } from "../../packages/server/src/beta/config.ts";
import { configureFieldRoom } from "../../packages/server/src/rooms/config.ts";
import { compactState } from "../../packages/server/src/rooms/state.ts";
import { betaServerSetup } from "../../packages/server/src/beta/setup.ts";
import { serverStats } from "../../packages/server/src/beta/instrument.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { startPickupSweeper, type PickupPruner } from "../../packages/server/src/persistence/pickup-sweeper.ts";
import { CommitTiming, activeCommitTiming } from "../../packages/server/src/persistence/commit-timing.ts";
import { botIndex, botStartMap, mapSlot } from "./start-maps.mts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};
const port = Number(opt("port", "2902"));
if (port === 2567 || port === 5173) {
  console.error("พอร์ต 2567 และ 5173 เป็นของเครื่องพัฒนาของเจ้าของ ใช้พอร์ตอื่น");
  process.exit(2);
}
const saveFile = path.resolve(opt("save", path.join(os.tmpdir(), `upclass-load-${process.pid}.sqlite`)));
const invite = opt("invite", "UPC-LOAD-TEST");
const townPrefix = opt("town-prefix", "botT");
const sync = opt("sync", "full");
const sweepMs = opt("pickup-sweep-ms", "");
if (sweepMs !== "" && !(Number.isInteger(Number(sweepMs)) && Number(sweepMs) >= 1000)) {
  console.error("--pickup-sweep-ms ต้องเป็นจำนวนเต็มตั้งแต่ 1000");
  process.exit(2);
}
if (sync !== "full" && sync !== "normal") {
  console.error("--sync ต้องเป็น full หรือ normal");
  process.exit(2);
}

const crowd = opt("meadow-crowd", "on");
if (crowd !== "on" && crowd !== "off") {
  console.error("--meadow-crowd ต้องเป็น on หรือ off");
  process.exit(2);
}
// (G18.73) ส่ง x y facing เป็น float32: ตั้ง UPCLASS_COMPACT_STATE=1 ก่อนเปิด (อ่านตอนโหลดโมดูล บรรทัดเริ่มบอก compact)
// (G18.69 แชมป์ E 23 ธ.ค.) --near on|off = สวิตช์ส่งเฉพาะมอนใกล้ตัว (ไม่ใส่ = ตาม UPCLASS_NEAR_MONSTERS)
const near = opt("near", "");
// (G18.73 step 2 แชมป์ E 23 ธ.ค.) --area on|off = เหตุการณ์ต่อสู้ส่งเฉพาะคนใกล้ (ไม่ใส่ = ตาม UPCLASS_AREA_EVENTS)
//   โค้ดที่ยังไม่มีสวิตช์นี้ (ก่อน claude/near-players 7a91c8f7) ไม่รู้จักค่านี้ ห้องจึงส่งทุกคนเหมือนเดิม
const area = opt("area", "");
if (area !== "" && area !== "on" && area !== "off") {
  console.error("--area ต้องเป็น on หรือ off");
  process.exit(2);
}
if (near !== "" && near !== "on" && near !== "off") {
  console.error("--near ต้องเป็น on หรือ off");
  process.exit(2);
}
// --field-map <mapId> = บอทตัวละครใหม่ที่ไม่ได้เริ่มเมือง เริ่มที่แมพนี้ (แมพที่ปิดอยู่ต้องตั้งสวิตช์แมพก่อน เช่น Caravan Camp:
//   UPCLASS_HOLLOWWOOD=1 UPCLASS_WEST_FIELDS=1 UPCLASS_CARAVAN_CAMP=1)
const fieldMap = opt("field-map", "");
const fieldMaps = fieldMap ? fieldMap.split(",") : [];
for (const m of fieldMaps) {
  if (!roomForMap(m)) {
    console.error(`--field-map ${m}: แมพนี้ไม่เปิดในเซิร์ฟเวอร์นี้ (ตั้งสวิตช์แมพก่อน)`);
    process.exit(2);
  }
}
const farmCrowd = opt("farm-crowd", "on");
if (farmCrowd !== "on" && farmCrowd !== "off") {
  console.error("--farm-crowd ต้องเป็น on หรือ off");
  process.exit(2);
}
/** (G18.70) --bot-level auto: เลเวลบอทตามแมพเริ่ม (ราวเลเวลล่างสุดของมอนในแมพ ไม่เกินเพดาน) · ไม่มีในตาราง = เพดาน */
// (G18.70 แชมป์ ทีม H 25 ธ.ค.) ถ้ำคริสตัล = แมพป่าแมพเดียวที่มอน (Lv 8–10) อยู่ใต้เพดานเลเวล 20
const AUTO_LEVEL: Readonly<Record<string, number>> = { "meadow-01": 1, "hollowwood-01": 12, "forest-stairs-01": 18, "crystal-cavern-01": 10 };
const botLevel = opt("bot-level", "");
if (botLevel !== "" && botLevel !== "auto" && !(Number.isInteger(Number(botLevel)) && Number(botLevel) >= 1)) {
  console.error("--bot-level ต้องเป็น auto หรือเลเวลเป็นตัวเลข");
  process.exit(2);
}
// configureFieldRoom แทนที่ค่าเดิมทั้งชุด จึงตั้งทุกค่าในครั้งเดียว
const roomCfg = {
  ...(crowd === "off" ? { meadowCrowd: false } : {}),
  ...(farmCrowd === "off" ? { farmCrowd: false } : {}),
  ...(near ? { nearMonsters: near === "on" } : {}),
  ...(area ? { areaEvents: area === "on" } : {}),
};
if (Object.keys(roomCfg).length) configureFieldRoom(roomCfg);

// (G18.171) --live-rules = สวิตช์ของเกมและผัง Novice แบบเกมออนไลน์ (ผลอุปกรณ์ ค่าพลัง สกิลของอาชีพ) · ไม่ใส่ = แบบเดิมของเครื่องมือนี้
if (args.includes("--live-rules")) {
  applyServerSwitches(serverSwitchesFromEnv());
  setNoviceMode(true);
}
const cfg = readBetaConfig({
  UPCLASS_ENV: "production",
  UPCLASS_PORT: String(port),
  UPCLASS_INVITE_CODES: invite,
  UPCLASS_MAX_PLAYERS: opt("max", "0"),
  UPCLASS_SAVE_FILE: saveFile,
  UPCLASS_VERSION: "load-test",
});

const durable = createDurableServices(saveFile, {
  sqlite: { synchronous: sync, ...(args.includes("--commit-timing") ? { commitTiming: new CommitTiming() } : {}) },
});
/** บอทในทุ่ง (playerId) */
const fieldBots = new Set<string>();
// จำชื่อของแต่ละ playerId ตอนโหลดตัวละคร เพื่อเลือกแมพเริ่มของตัวละครใหม่
const names = new Map<string, string>();
/** (G18.70) แมพเริ่มของบอทในทุ่งเมื่อ --field-map มีหลายแมพ */
const starts = new Map<string, string>();
const loadOrCreate = durable.save.loadOrCreatePlayer.bind(durable.save);
durable.save.loadOrCreatePlayer = async (playerKey, name) => {
  let p = await loadOrCreate(playerKey, name);
  names.set(p.playerId, name);
  const index = botIndex(playerKey);
  if (index !== undefined && !name.startsWith(townPrefix)) {
    fieldBots.add(p.playerId);
    const map = fieldMaps.length ? fieldMaps[mapSlot(index, fieldMaps.length)]! : "meadow-01";
    if (fieldMaps.length > 1) starts.set(p.playerId, map);
    const want = botLevel === "auto" ? Math.min(MAX_LEVEL, AUTO_LEVEL[map] ?? MAX_LEVEL) : botLevel ? Number(botLevel) : 1;
    if (p.level < want) p = await durable.save.applyKillReward({ rewardId: `load-level-${p.playerId}`, playerId: p.playerId, expGained: 0, newLevel: want, newExp: 0 });
  }
  return p;
};
const base = durable.world;
const world: WorldStore = {
  setLastMap: (playerId, m, spot) => base.setLastMap(playerId, m, spot),
  saveSpots: (m, spots) => base.saveSpots(m, spots),
  getLastSpot: (playerId) => base.getLastSpot(playerId),
  visitedMaps: (playerId) => base.visitedMaps(playerId),
    getLastVitals: (playerId) => base.getLastVitals(playerId),
  getLastMap: async (playerId) => {
    const saved = await base.getLastMap(playerId);
    const start = starts.get(playerId) ?? fieldMaps[0] ?? null;
    if (fieldBots.has(playerId)) return botStartMap(saved, start, TOWN_MAP_ID);
    return saved ?? (names.get(playerId)?.startsWith(townPrefix) ? TOWN_MAP_ID : start);
  },
  getQuests: (playerId) => base.getQuests(playerId),
  advanceQuest: (input) => base.advanceQuest(input),
};
const server = createServer({ ...durable, world }, betaServerSetup(cfg));
/** ผลล้มในเซฟตอนนี้ (การเชื่อมต่ออ่านอย่างเดียวแยก · เฉพาะ --pickup-sweep-ms) */
function failedRows(): { n: number; ms: number } {
  const t = performance.now();
  const db = new DatabaseSync(saveFile, { readOnly: true });
  try {
    return { n: Number((db.prepare("SELECT COUNT(*) AS n FROM pickup_requests WHERE ok = 0").get() as { n: number }).n), ms: Math.round((performance.now() - t) * 100) / 100 };
  } finally {
    db.close();
  }
}
type SweepPass = { at: number; before: number; countMs: number; deleted: number; batches: number; batchMsTotal: number; batchMsMax: number };
let pass: SweepPass | undefined;
const watchedPruner: PickupPruner = {
  prunePickups(after, limit, before, claimedBefore, claimedLimit) {
    if (after === 0) {
      const c = failedRows();
      pass = { at: Date.now(), before: c.n, countMs: c.ms, deleted: 0, batches: 0, batchMsTotal: 0, batchMsMax: 0 };
    }
    const t = performance.now();
    const r = durable.save.prunePickups(after, limit, before, claimedBefore, claimedLimit);
    const ms = performance.now() - t;
    if (pass) {
      pass.deleted += r.deleted;
      pass.batches++;
      pass.batchMsTotal = Math.round((pass.batchMsTotal + ms) * 100) / 100;
      pass.batchMsMax = Math.max(pass.batchMsMax, Math.round(ms * 100) / 100);
      if (r.next === null) {
        const c = failedRows();
        console.log(JSON.stringify({ ev: "pickup-sweep", ...pass, after: c.n, endAt: Date.now() }));
        pass = undefined;
      }
    }
    return r;
  },
};
const pickupSweeper = sweepMs
  ? startPickupSweeper(watchedPruner, { keepMs: Number(sweepMs), everyMs: Number(sweepMs) })
  : startPickupSweeper(durable.save);
server.onShutdown(() => {
  pickupSweeper.stop();
  return durable.save.close();
});
await server.listen(port, "127.0.0.1");
// (G18.69 แชมป์ E 23 ธ.ค.) --heap-log <ไฟล์> = ทุก --heap-every วินาที (ค่าตั้งต้น 30) เก็บขยะเต็มรอบก่อน แล้วจด heap ต่อบรรทัด (JSON)
//   rooms/players = ห้องและคนตอนจด (ทีม H: ห้องที่ว่างอาจปิดแล้วเปิดใหม่ เทียบ heap ที่จำนวนคนเท่ากัน)
//   ใช้แยก heap ที่โตจริงออกจากขยะที่ยังไม่เก็บ ในรอบวัดยาว · การเก็บขยะเต็มรอบหยุดเธรดเกมครู่หนึ่ง ไม่ใช้กับรอบวัดความลื่น
const heapLog = opt("heap-log", "");
if (heapLog) {
  const every = Number(opt("heap-every", "30"));
  v8.setFlagsFromString("--expose_gc");
  const gc = vm.runInNewContext("gc") as () => void;
  const t0 = Date.now();
  const mb = (n: number) => Math.round((n / 1048576) * 10) / 10;
  setInterval(() => {
    const t = performance.now();
    gc();
    const gcMs = Math.round((performance.now() - t) * 10) / 10;
    const m = process.memoryUsage();
    const st = serverStats();
    const line = { sec: Math.round((Date.now() - t0) / 1000), rooms: st.rooms, players: st.players, heapMB: mb(m.heapUsed), rssMB: mb(m.rss), externalMB: mb(m.external), arrayBuffersMB: mb(m.arrayBuffers), gcMs };
    fs.appendFileSync(heapLog, `${JSON.stringify(line)}\n`);
  }, every * 1000).unref();
}
if (process.send) {
  let session: Session | undefined;
  process.on("message", (m: { cmd?: string; file?: string }) => {
    if (m?.cmd === "cpu-start" && !session) {
      session = new Session();
      session.connect();
      session.post("Profiler.enable");
      session.post("Profiler.setSamplingInterval", { interval: 500 });
      session.post("Profiler.start", () => process.send!({ ev: "cpu-started" }));
    } else if (m?.cmd === "cpu-stop" && session && m.file) {
      const file = m.file;
      session.post("Profiler.stop", (err, r) => {
        if (!err) fs.writeFileSync(file, JSON.stringify(r.profile));
        session!.disconnect();
        session = undefined;
        process.send!({ ev: "cpu-stopped", ok: !err });
      });
    }
  });
}
console.log(JSON.stringify({ ev: "load-server", port, saveFile, townPrefix, sync, pickupSweepMs: sweepMs ? Number(sweepMs) : 600000, commitTiming: activeCommitTiming() !== undefined, meadowCrowd: crowd, area: area || (process.env.UPCLASS_AREA_EVENTS === "1" ? "on (env)" : "off"), near: near || (process.env.UPCLASS_NEAR_MONSTERS === "1" ? "on (env)" : "off"), fieldMap: fieldMap || "default", farmCrowd, botLevel: botLevel || "1", maps: Object.keys(MAP_ROOMS).length, compact: compactState ? "on (env)" : "off" }));
