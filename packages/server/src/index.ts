// เปิดเซิร์ฟเวอร์ในเครื่อง เจ้าของไฟล์: หัวหน้า
// ใช้ระบบบันทึกจริงของลูกทีม ข (SQLite ไฟล์ packages/server/data/upclass.sqlite หรือ UPCLASS_SAVE_FILE)
import { GAME_PORT } from "@upclass/shared";
import { createServer } from "./app.ts";
import { createDurableServices, resolveSaveFile } from "./persistence/index.ts";
import { DEFAULT_SAVE_FILE } from "./persistence/durable-services.ts";
import { playtestFromEnv, resolvePlaytestSaveFile, setPlaytest, withPlaytestStart } from "./playtest.ts";
import { configureEntry, GAME_NEW_CHARACTER_MAP } from "./world/entry.ts";

// (G10.2 แชมป์ 16 ธ.ค. หัวหน้าตัดสิน) ตัวละครใหม่เริ่มในหมู่บ้านหน้ากิลด์ (บทสอนเริ่มที่สมัครกิลด์) · ตัวละครเดิมใช้แมพล่าสุดตามเดิม
configureEntry({ newCharacterMap: GAME_NEW_CHARACTER_MAP });

// (G18.10 แชมป์ 15 ธ.ค.) npm run playtest ตั้ง UPCLASS_PLAYTEST=1: เซฟแยกไฟล์ ตัวละครใหม่ได้ของตั้งต้น เปิดโล่ BREAK · โหมดปกติไม่เปลี่ยน
const playtest = playtestFromEnv();
setPlaytest(playtest);
const saveFile = playtest ? resolvePlaytestSaveFile(process.env, DEFAULT_SAVE_FILE) : resolveSaveFile();
const durable = createDurableServices(saveFile);
const services = playtest ? withPlaytestStart(durable) : durable;
const server = createServer(services);
// ปิดเซิร์ฟเวอร์ (Ctrl+C) แล้วปิดไฟล์บันทึกให้เรียบร้อย
server.onShutdown(() => services.save.close());
await server.listen(GAME_PORT);
console.log(`UPCLASS server: ws://localhost:${GAME_PORT}`);
console.log(`บันทึกข้อมูลที่: ${saveFile}`);
if (playtest) console.log("โหมดทดลองเล่น: เซฟแยก ตัวละครใหม่ได้ Job Lv สูงสุด ยาและเหรียญ เปิดโล่ BREAK (ค่าทดลอง)");
