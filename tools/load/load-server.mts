// (G18.16 แชมป์ ทีม F 16 ธ.ค. 2026) เซิร์ฟเวอร์สำหรับทดสอบโหลดเท่านั้น: โค้ดโหมดจริงตัวเดียวกับ npm run beta
// (betaServerSetup: รหัสเชิญ จำนวนผู้เล่นสูงสุด บันทึก JSON จับเวลารอบ) บนพอร์ตและไฟล์บันทึกทิ้งได้ของโปรเซสนี้
// ต่างจากของจริงอย่างเดียว: ตัวละครใหม่ที่ชื่อขึ้นต้น botT เริ่มในเมือง (ที่เหลือเริ่มทุ่งตามปกติ) ให้วัดสองแผนที่พร้อมกันได้
// ไม่เสิร์ฟหน้าเกม ไม่ตั้งเวลาสำรองข้อมูล · ห้ามใช้พอร์ต 2567 และ 5173
//
//   node --import tsx tools/load/load-server.mts --port 2902 --invite UPC-LOAD-TEST --save D:\tmp\load.sqlite [--max 0]
//        [--sync full|normal] [--commit-timing] [--meadow-crowd on|off]
// (G18.70 23 ธ.ค. แชมป์ ทีม H) บอทในทุ่ง (ชื่อไม่ขึ้นต้น botT) เริ่มแมพไหน เลเวลเท่าไร · แมพนอกทุ่งต้องเปิดสวิตช์แมพใน env (compare.mts ใส่ชุดของเกมออนไลน์ให้)
//   --start meadow (ค่าตั้งต้น แบบเดิม) | camp (ค่ายกระโจมทุกตัว) | spread (วนตามลำดับบอทใน 7 แมพที่มีมอน SPREAD_MAPS)
//   --bot-level auto = เลเวลที่เหมาะกับแมพเริ่ม (ทุ่ง 1 ป่าโพรงไม้ 12 บันไดป่า 18 ที่เหลือเพดาน MAX_LEVEL) · ตัวเลข = ทุกบอทเลเวลนั้น · ไม่ใส่ = เลเวล 1 แบบเดิม
//     ตั้งเลเวลด้วย applyKillReward ครั้งเดียวตอนสร้างตัวละคร (นับเป็น COMMIT ในขั้นเข้าเกม ไม่ใช่ขั้นวัด)
//   --farm-crowd off = แมพฟาร์มใช้จุดเดิมของ Codex เกิดใหม่ 8 วินาที (ก่อน G6.78) · UPCLASS_NEAR_MONSTERS=1 ใน env = ส่งเฉพาะมอนใกล้ (G18.69 ของทีม E)
// (G6.76 23 ธ.ค.) --meadow-crowd off = ทุ่งใบอ่อนใช้ 32 จุดเควสหลักเดิม เกิดใหม่ 8 วินาที (ก่อน G6.76) ไว้เทียบโหลด · ค่าเริ่ม on เหมือนเกมจริง
// (G18.23 18 ธ.ค.) ตัวเลือกวัดผลบนไฟล์บันทึกทิ้งได้เท่านั้น ไม่เปลี่ยนค่าตั้งต้นของเกมจริง (npm run beta ไม่ผ่านไฟล์นี้ และรอดิสก์ FULL เสมอ):
//   --sync normal    SQLite ไม่รอดิสก์ทุก COMMIT (เทียบกับ full ที่เป็นค่าตั้งต้น)
//   --commit-timing  วัดเวลา COMMIT ต่อรายการ (G18.24 เหมือน UPCLASS_COMMIT_TIMING=1) /health มี commits และแต่ละช่วง 5 วินาทีมี commits ของช่วงนั้น
//                    เพิ่มราว 77 µs ต่อ COMMIT: รอบที่ไม่ได้วัด COMMIT ไม่ต้องเปิด
import os from "node:os";
import path from "node:path";
import type { WorldStore } from "@upclass/shared";
import { CARAVAN_CAMP } from "@upclass/shared/data/maps.ts";
import { MAX_LEVEL } from "@upclass/shared/data/progression.ts";
import { MAP_ROOMS, TOWN_MAP_ID, roomForMap } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { readBetaConfig } from "../../packages/server/src/beta/config.ts";
import { configureFieldRoom } from "../../packages/server/src/rooms/config.ts";
import { betaServerSetup } from "../../packages/server/src/beta/setup.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { CommitTiming, activeCommitTiming } from "../../packages/server/src/persistence/commit-timing.ts";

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
if (sync !== "full" && sync !== "normal") {
  console.error("--sync ต้องเป็น full หรือ normal");
  process.exit(2);
}

const crowd = opt("meadow-crowd", "on");
if (crowd !== "on" && crowd !== "off") {
  console.error("--meadow-crowd ต้องเป็น on หรือ off");
  process.exit(2);
}
const farmCrowd = opt("farm-crowd", "on");
if (farmCrowd !== "on" && farmCrowd !== "off") {
  console.error("--farm-crowd ต้องเป็น on หรือ off");
  process.exit(2);
}
// configureFieldRoom แทนที่ค่าเดิมทั้งชุด จึงตั้งทั้งสองค่าในครั้งเดียว
configureFieldRoom({ ...(crowd === "off" ? { meadowCrowd: false } : {}), ...(farmCrowd === "off" ? { farmCrowd: false } : {}) });

/** (G18.70) แมพที่มีมอนบนเกมออนไลน์ ตามลำดับเลเวล · --start spread วนบอทในทุ่งตามนี้ */
const SPREAD_MAPS = ["meadow-01", "hollowwood-01", "forest-stairs-01", "watchtower-01", "caravan-camp-01", "windmill-bluff-01", "amber-root-01"] as const;
/** --bot-level auto: เลเวลบอทตามแมพเริ่ม (ราวเลเวลล่างสุดของมอนในแมพ +2 ไม่เกินเพดาน) · ไม่มีในตาราง = เพดาน */
const AUTO_LEVEL: Readonly<Record<string, number>> = { "meadow-01": 1, "hollowwood-01": 12, "forest-stairs-01": 18 };
const start = opt("start", "meadow");
if (start !== "meadow" && start !== "camp" && start !== "spread") {
  console.error("--start ต้องเป็น meadow camp หรือ spread");
  process.exit(2);
}
const botLevel = opt("bot-level", "");
if (botLevel !== "" && botLevel !== "auto" && !(Number.isInteger(Number(botLevel)) && Number(botLevel) >= 1)) {
  console.error("--bot-level ต้องเป็น auto หรือเลเวลเป็นตัวเลข");
  process.exit(2);
}
const startMaps: readonly string[] = start === "camp" ? [CARAVAN_CAMP.id] : start === "spread" ? SPREAD_MAPS : [];
for (const m of startMaps) {
  if (!roomForMap(m)) {
    console.error(`แมพ ${m} ปิดอยู่: ต้องเปิดสวิตช์แมพใน env ก่อน (compare.mts ใส่ชุดของเกมออนไลน์ให้)`);
    process.exit(2);
  }
}
/** ลำดับบอทจาก playerKey ของ bots.mts (load-<รอบ>-<ลำดับ>-<สุ่ม>) · ไม่ใช่บอท = undefined */
const botIndex = (playerKey: string): number | undefined => {
  const m = /^load-[0-9a-f]+-(\d+)-/.exec(playerKey);
  return m ? Number(m[1]) : undefined;
};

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
// จำชื่อของแต่ละ playerId ตอนโหลดตัวละคร เพื่อเลือกแมพเริ่มของตัวละครใหม่
const names = new Map<string, string>();
/** (G18.70) แมพเริ่มของบอทในทุ่ง เมื่อ --start ไม่ใช่ meadow */
const starts = new Map<string, string>();
const loadOrCreate = durable.save.loadOrCreatePlayer.bind(durable.save);
durable.save.loadOrCreatePlayer = async (playerKey, name) => {
  let p = await loadOrCreate(playerKey, name);
  names.set(p.playerId, name);
  const index = botIndex(playerKey);
  if (index !== undefined && !name.startsWith(townPrefix)) {
    const map = startMaps.length ? startMaps[(index - 1) % startMaps.length]! : "meadow-01";
    if (startMaps.length) starts.set(p.playerId, map);
    const want = botLevel === "auto" ? Math.min(MAX_LEVEL, AUTO_LEVEL[map] ?? MAX_LEVEL) : botLevel ? Number(botLevel) : 1;
    if (p.level < want) p = await durable.save.applyKillReward({ rewardId: `load-level-${p.playerId}`, playerId: p.playerId, expGained: 0, newLevel: want, newExp: 0 });
  }
  return p;
};
const base = durable.world;
const world: WorldStore = {
  setLastMap: (playerId, m) => base.setLastMap(playerId, m),
  getLastMap: async (playerId) => (await base.getLastMap(playerId)) ?? (names.get(playerId)?.startsWith(townPrefix) ? TOWN_MAP_ID : (starts.get(playerId) ?? null)),
  getQuests: (playerId) => base.getQuests(playerId),
  advanceQuest: (input) => base.advanceQuest(input),
};
const server = createServer({ ...durable, world }, betaServerSetup(cfg));
server.onShutdown(() => durable.save.close());
await server.listen(port, "127.0.0.1");
console.log(JSON.stringify({ ev: "load-server", port, saveFile, townPrefix, sync, commitTiming: activeCommitTiming() !== undefined, meadowCrowd: crowd, farmCrowd, start, botLevel: botLevel || "1", nearMonsters: process.env.UPCLASS_NEAR_MONSTERS === "1", maps: Object.keys(MAP_ROOMS).length }));
