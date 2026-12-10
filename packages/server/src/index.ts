// เปิดเซิร์ฟเวอร์ในเครื่อง เจ้าของไฟล์: หัวหน้า
// ตอนนี้ใช้ตัวจำลองในหน่วยความจำ หัวหน้าจะเปลี่ยนเป็นระบบบันทึกจริงของลูกทีม ข ตอนรวมงาน
import { GAME_PORT } from "@upclass/shared";
import { createServer } from "./app.ts";

const server = createServer();
await server.listen(GAME_PORT);
console.log(`UPCLASS server: ws://localhost:${GAME_PORT}`);
