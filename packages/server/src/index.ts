// เปิดเซิร์ฟเวอร์ในเครื่อง เจ้าของไฟล์: หัวหน้า
// ใช้ระบบบันทึกจริงของลูกทีม ข (SQLite ไฟล์ packages/server/data/upclass.sqlite หรือ UPCLASS_SAVE_FILE)
import { GAME_PORT } from "@upclass/shared";
import { createServer } from "./app.ts";
import { createDurableServices, resolveSaveFile } from "./persistence/index.ts";
import { DEFAULT_SAVE_FILE } from "./persistence/durable-services.ts";
import { playtestFromEnv, resolvePlaytestSaveFile, setPlaytest, withPlaytestStart } from "./playtest.ts";
import { configureEntry, GAME_NEW_CHARACTER_MAP } from "./world/entry.ts";
import { guardSaveOrExit, loadBetaConfigOrExit, startBetaRuntime } from "./beta/runtime.ts";
import { betaServerSetup } from "./beta/setup.ts";

// (G17.7 แชมป์ ทีม F 16 ธ.ค.) โหมดจริงเปิดด้วย UPCLASS_ENV=production (npm run beta) · ค่าตั้งผิดกติกา = ไม่เปิด
// ไม่ตั้ง = โหมดพัฒนาเหมือนเดิม (พอร์ต 2567 เซฟเดิม) ยกเว้นตั้งรหัสเชิญไว้: เปิดประตูรหัสเชิญให้ลองในเครื่องได้
const beta = loadBetaConfigOrExit();
const betaOn = beta.production || beta.inviteCodes.size > 0;

// (G10.2 แชมป์ 16 ธ.ค. หัวหน้าตัดสิน) ตัวละครใหม่เริ่มในหมู่บ้านหน้ากิลด์ (บทสอนเริ่มที่สมัครกิลด์) · ตัวละครเดิมใช้แมพล่าสุดตามเดิม
configureEntry({ newCharacterMap: GAME_NEW_CHARACTER_MAP });

// (G18.10 แชมป์ 15 ธ.ค.) npm run playtest ตั้ง UPCLASS_PLAYTEST=1: เซฟแยกไฟล์ ตัวละครใหม่ได้ของตั้งต้น เปิดโล่ BREAK · โหมดปกติไม่เปลี่ยน
// โหมดจริงไม่มีทางเปิดโหมดทดลอง (readBetaConfig ไม่ยอมตั้งแต่ต้น)
const playtest = !beta.production && playtestFromEnv();
setPlaytest(playtest);
const saveFile = beta.production ? beta.saveFile : playtest ? resolvePlaytestSaveFile(process.env, DEFAULT_SAVE_FILE) : resolveSaveFile();
// (G17.12 แชมป์ 17 ธ.ค.) โหมดจริง: เซฟหายแต่มีไฟล์ค้างจากการกู้คืน = ไม่เปิด (ไม่สร้างเซฟว่างทับ)
if (beta.production) guardSaveOrExit(saveFile);
const durable = createDurableServices(saveFile);
const services = playtest ? withPlaytestStart(durable) : durable;
const server = createServer(services, betaOn ? betaServerSetup(beta) : undefined);
const stopBeta = beta.production ? startBetaRuntime(beta, saveFile) : () => {};
// ปิดเซิร์ฟเวอร์ (Ctrl+C) แล้วปิดไฟล์บันทึกให้เรียบร้อย
server.onShutdown(() => {
  stopBeta();
  return services.save.close();
});
const port = beta.production ? beta.port : GAME_PORT;
await server.listen(port, beta.host);
console.log(`UPCLASS server: ws://${beta.host ?? "localhost"}:${port}`);
console.log(`บันทึกข้อมูลที่: ${saveFile}`);
if (playtest) console.log("โหมดทดลองเล่น: เซฟแยก ตัวละครใหม่ได้ Job Lv สูงสุด ยาและเหรียญ เปิดโล่ BREAK (ค่าทดลอง)");
if (beta.production) console.log(`โหมดจริง (เบต้า): เปิดเกมที่ http://localhost:${port}/ · รหัสเชิญ ${beta.inviteCodes.size} รหัส · สถานะ /health`);
else if (betaOn) console.log(`เปิดประตูรหัสเชิญ ${beta.inviteCodes.size} รหัส (โหมดพัฒนา) · เปิดหน้าเกมด้วย ?beta=1 เพื่อขึ้นหน้าใส่รหัส`);
