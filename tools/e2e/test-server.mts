// เซิร์ฟเวอร์เกมสำหรับทดสอบ e2e เท่านั้น · เจ้าของไฟล์: ลูกทีม ค (เพิ่ม 12 ธันวาคม 2026)
// รันโค้ดเซิร์ฟเวอร์ตัวจริงของหัวหน้า/ทีม ข (packages/server/src/app.ts ไม่แก้) บนพอร์ตอื่น กับไฟล์บันทึกทิ้งได้
// ไม่ใช่เซิร์ฟเวอร์เกมจริง ไม่ deploy · ตัวเลือก --open-links เปิดจุดเชื่อมเฉพาะในโปรเซสนี้
// (ตั้งแต่ f75bfff ผังจริงเปิดประตูเมือง ↔ ลานกิลด์แล้ว ตัวเลือกนี้จึงไม่จำเป็นบนสาขานั้น เก็บไว้ใช้กับสาขาเก่า)
//
//   node --import tsx tools/e2e/test-server.mts --port 2667 --save <ไฟล์ทิ้งได้.sqlite> [--open-links] [--start-map town-01]
//
// --open-links: ประตูเมืองในทุ่ง (town-gate) → ลานกิลด์ และทางใต้ของลานกิลด์ (meadow) → ทุ่ง
//               ใช้ configureLinkLayouts แบบเดียวกับเทสต์ข้ามห้องของทีม ข (packages/server/test/world/cross-room.test.ts)
// --start-map <mapId>: ตัวละครที่ยังไม่เคยเข้าแมพไหน (แมพล่าสุด = ไม่มี) เริ่มที่แมพนี้แทนทุ่ง (12 ธ.ค. รอบ 2)
//               เฉพาะโปรเซสนี้ ใช้เทสต์ลานกิลด์: เปิดเกมแบบไม่มี ?map= แล้วเซิร์ฟเวอร์พาเข้าเมืองด้วย JOIN_REDIRECT_CODE
//               ตัวละครที่เคยเข้าแมพแล้วใช้แมพล่าสุดจริงตามกติกาของทีม ข (entry.ts ไม่แก้)
import os from "node:os";
import path from "node:path";
import { FIRST_MAP, type WorldStore } from "@upclass/shared";
import { MEADOW_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { TOWN_01 } from "@upclass/shared/data/town-01.ts";
import { TOWN_MAP_ID, roomForMap } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { configureLinkLayouts } from "../../packages/server/src/world/layouts.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1]!.startsWith("--") ? args[i + 1]! : fallback;
};
const port = Number(opt("port", "2667"));
const saveFile = path.resolve(opt("save", path.join(os.tmpdir(), `upclass-e2e-save-${process.pid}.sqlite`)));
if (port === 2567) {
  console.error("พอร์ต 2567 เป็นของเซิร์ฟเวอร์เกมปกติ ใช้พอร์ตอื่นสำหรับทดสอบ");
  process.exit(2);
}

function withLink(layout: MapLayout, id: string, to: string): MapLayout {
  if (!(layout.links ?? []).some((l) => l.id === id)) throw new Error(`ไม่มีจุดเชื่อม ${id} ในผัง ${layout.id}`);
  return { ...layout, links: (layout.links ?? []).map((l) => (l.id === id ? { ...l, to } : l)) };
}

if (args.includes("open-links") || args.includes("--open-links")) {
  configureLinkLayouts({
    [FIRST_MAP.id]: withLink(MEADOW_01, "town-gate", TOWN_MAP_ID),
    [TOWN_MAP_ID]: withLink(TOWN_01, "meadow", FIRST_MAP.id),
  });
  console.log("ทดสอบ: เปิดจุดเชื่อม ทุ่ง town-gate ↔ ลานกิลด์ meadow (เฉพาะโปรเซสนี้)");
}

const durable = createDurableServices(saveFile);
const startMap = opt("start-map", "");
if (startMap && !roomForMap(startMap)) {
  console.error(`ไม่มีห้องของแมพ ${startMap}`);
  process.exit(2);
}
/** ตัวละครใหม่เริ่มที่ startMap: อ่านแมพล่าสุดว่างเป็น startMap ที่เหลือส่งต่อของจริง */
function startingIn(base: WorldStore, mapId: string): WorldStore {
  return {
    setLastMap: (playerId, m) => base.setLastMap(playerId, m),
    getLastMap: async (playerId) => (await base.getLastMap(playerId)) ?? mapId,
    getQuests: (playerId) => base.getQuests(playerId),
    advanceQuest: (input) => base.advanceQuest(input),
  };
}
const services = startMap ? { ...durable, world: startingIn(durable.world, startMap) } : durable;
if (startMap) console.log(`ทดสอบ: ตัวละครใหม่เริ่มที่ ${startMap} (เฉพาะโปรเซสนี้)`);
const server = createServer(services);
server.onShutdown(() => durable.save.close());
await server.listen(port);
console.log(`เซิร์ฟเวอร์ทดสอบ ws://localhost:${port} · ไฟล์บันทึกทิ้งได้ ${saveFile}`);
