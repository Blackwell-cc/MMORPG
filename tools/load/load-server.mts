// (G18.16 แชมป์ ทีม F 16 ธ.ค. 2026) เซิร์ฟเวอร์สำหรับทดสอบโหลดเท่านั้น: โค้ดโหมดจริงตัวเดียวกับ npm run beta
// (betaServerSetup: รหัสเชิญ จำนวนผู้เล่นสูงสุด บันทึก JSON จับเวลารอบ) บนพอร์ตและไฟล์บันทึกทิ้งได้ของโปรเซสนี้
// ต่างจากของจริงอย่างเดียว: ตัวละครใหม่ที่ชื่อขึ้นต้น botT เริ่มในเมือง (ที่เหลือเริ่มทุ่งตามปกติ) ให้วัดสองแผนที่พร้อมกันได้
// ไม่เสิร์ฟหน้าเกม ไม่ตั้งเวลาสำรองข้อมูล · ห้ามใช้พอร์ต 2567 และ 5173
//
//   node --import tsx tools/load/load-server.mts --port 2902 --invite UPC-LOAD-TEST --save D:\tmp\load.sqlite [--max 0]
//        [--sync full|normal] [--commit-timing] [--meadow-crowd on|off]
// (G6.76 23 ธ.ค.) --meadow-crowd off = ทุ่งใบอ่อนใช้ 32 จุดเควสหลักเดิม เกิดใหม่ 8 วินาที (ก่อน G6.76) ไว้เทียบโหลด · ค่าเริ่ม on เหมือนเกมจริง
// (G18.23 18 ธ.ค.) ตัวเลือกวัดผลบนไฟล์บันทึกทิ้งได้เท่านั้น ไม่เปลี่ยนค่าตั้งต้นของเกมจริง (npm run beta ไม่ผ่านไฟล์นี้ และรอดิสก์ FULL เสมอ):
//   --sync normal    SQLite ไม่รอดิสก์ทุก COMMIT (เทียบกับ full ที่เป็นค่าตั้งต้น)
//   --commit-timing  วัดเวลา COMMIT ต่อรายการ (G18.24 เหมือน UPCLASS_COMMIT_TIMING=1) /health มี commits และแต่ละช่วง 5 วินาทีมี commits ของช่วงนั้น
//                    เพิ่มราว 77 µs ต่อ COMMIT: รอบที่ไม่ได้วัด COMMIT ไม่ต้องเปิด
import os from "node:os";
import path from "node:path";
import type { WorldStore } from "@upclass/shared";
import { TOWN_MAP_ID, roomForMap } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { readBetaConfig } from "../../packages/server/src/beta/config.ts";
import { configureFieldRoom } from "../../packages/server/src/rooms/config.ts";
import { compactState } from "../../packages/server/src/rooms/state.ts";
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
// (G18.73) ส่ง x y facing เป็น float32: ตั้ง UPCLASS_COMPACT_STATE=1 ก่อนเปิด (อ่านตอนโหลดโมดูล บรรทัดเริ่มบอก compact)
// (G18.69 แชมป์ E 23 ธ.ค.) --near on|off = สวิตช์ส่งเฉพาะมอนใกล้ตัว (ไม่ใส่ = ตาม UPCLASS_NEAR_MONSTERS)
const near = opt("near", "");
if (near !== "" && near !== "on" && near !== "off") {
  console.error("--near ต้องเป็น on หรือ off");
  process.exit(2);
}
// --field-map <mapId> = บอทตัวละครใหม่ที่ไม่ได้เริ่มเมือง เริ่มที่แมพนี้ (แมพที่ปิดอยู่ต้องตั้งสวิตช์แมพก่อน เช่น Caravan Camp:
//   UPCLASS_HOLLOWWOOD=1 UPCLASS_WEST_FIELDS=1 UPCLASS_CARAVAN_CAMP=1)
const fieldMap = opt("field-map", "");
if (fieldMap && !roomForMap(fieldMap)) {
  console.error(`--field-map ${fieldMap}: แมพนี้ไม่เปิดในเซิร์ฟเวอร์นี้ (ตั้งสวิตช์แมพก่อน)`);
  process.exit(2);
}
const roomCfg = { ...(crowd === "off" ? { meadowCrowd: false } : {}), ...(near ? { nearMonsters: near === "on" } : {}) };
if (Object.keys(roomCfg).length) configureFieldRoom(roomCfg);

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
const loadOrCreate = durable.save.loadOrCreatePlayer.bind(durable.save);
durable.save.loadOrCreatePlayer = async (playerKey, name) => {
  const p = await loadOrCreate(playerKey, name);
  names.set(p.playerId, name);
  return p;
};
const base = durable.world;
const world: WorldStore = {
  setLastMap: (playerId, m) => base.setLastMap(playerId, m),
  getLastMap: async (playerId) => (await base.getLastMap(playerId)) ?? (names.get(playerId)?.startsWith(townPrefix) ? TOWN_MAP_ID : fieldMap || null),
  getQuests: (playerId) => base.getQuests(playerId),
  advanceQuest: (input) => base.advanceQuest(input),
};
const server = createServer({ ...durable, world }, betaServerSetup(cfg));
server.onShutdown(() => durable.save.close());
await server.listen(port, "127.0.0.1");
console.log(JSON.stringify({ ev: "load-server", port, saveFile, townPrefix, sync, commitTiming: activeCommitTiming() !== undefined, meadowCrowd: crowd, near: near || (process.env.UPCLASS_NEAR_MONSTERS === "1" ? "on (env)" : "off"), fieldMap: fieldMap || "default", compact: compactState ? "on (env)" : "off" }));
