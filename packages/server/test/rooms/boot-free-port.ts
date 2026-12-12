// เปิดเซิร์ฟเวอร์ทดสอบบนพอร์ตว่างที่ระบบเลือกให้ แทนพอร์ตตายตัว 2568 ของ @colyseus/testing · เจ้าของไฟล์: ลูกทีม ก
// หลายเซสชันหรือหลายโปรเซสรันเทสต์พร้อมกันได้ไม่ชนกัน (เดิมชนแล้วขึ้น EADDRINUSE และ npm test ค้างจนหมดเวลา)
//
// ทำไมแก้แค่ส่งพอร์ตให้ boot() ไม่ได้:
// - createServer() ของเราได้ Server สำเร็จรูป (defineServer) ซึ่ง boot() เปิดที่ 2568 เสมอ ไม่สนพอร์ตที่ส่ง
// - ตัวเชื่อมต่อในเทสต์ใช้เลขพอร์ตที่สั่งเปิด ส่ง 0 จะไปที่ 127.0.0.1:0 ใช้ไม่ได้
// จึงขอพอร์ตว่างจากระบบก่อน (เปิดที่พอร์ต 0 อ่านเลข แล้วปิด) แล้วเปิดเซิร์ฟเวอร์เกมบนเลขนั้นเอง แบบเดียวกับที่ boot() ทำข้างใน
// ช่วงระหว่างปิดกับเปิดสั้นมาก โอกาสโปรเซสอื่นแย่งพอร์ตเดียวกันพอดีต่ำมาก แต่ไม่ใช่ศูนย์
//
// ใช้แทน boot(...) ได้ทันที: `colyseus = await bootFreePort(createServer(services));`

import { createServer, type AddressInfo } from "node:net";
import { ColyseusTestServer } from "@colyseus/testing";
import type { Server } from "colyseus";

/** ขอเลขพอร์ตว่างจากระบบปฏิบัติการ */
export function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.unref();
    probe.once("error", reject);
    probe.listen(0, () => {
      const { port } = probe.address() as AddressInfo;
      probe.close(() => resolve(port));
    });
  });
}

/**
 * แทน boot(createServer(...)) ของ @colyseus/testing: เปิดเซิร์ฟเวอร์เกมบนพอร์ตว่าง แล้วต่อตัวเชื่อมต่อของเทสต์เข้าพอร์ตนั้น
 * (ทำแบบเดียวกับที่ boot() ทำกับ Server สำเร็จรูป ต่างแค่พอร์ต)
 */
export async function bootFreePort(gameServer: Server): Promise<ColyseusTestServer> {
  const port = await freePort();
  await gameServer.listen(port);
  return new ColyseusTestServer(gameServer);
}
