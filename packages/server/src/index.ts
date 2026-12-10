// เปิดเซิร์ฟเวอร์ในเครื่อง เจ้าของไฟล์: หัวหน้า
// ใช้ระบบบันทึกจริงของลูกทีม ข (SQLite ไฟล์ packages/server/data/upclass.sqlite หรือ UPCLASS_SAVE_FILE)
import { GAME_PORT } from "@upclass/shared";
import { createServer } from "./app.ts";
import { createDurableServices, resolveSaveFile } from "./persistence/index.ts";

const saveFile = resolveSaveFile();
const services = createDurableServices(saveFile);
const server = createServer(services);
// ปิดเซิร์ฟเวอร์ (Ctrl+C) แล้วปิดไฟล์บันทึกให้เรียบร้อย
server.onShutdown(() => services.save.close());
await server.listen(GAME_PORT);
console.log(`UPCLASS server: ws://localhost:${GAME_PORT}`);
console.log(`บันทึกข้อมูลที่: ${saveFile}`);
