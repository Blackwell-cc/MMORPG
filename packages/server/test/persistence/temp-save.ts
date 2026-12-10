// ตัวช่วยทดสอบ: ไฟล์บันทึกชั่วคราวในโฟลเดอร์ temp ของเครื่อง ปิดและลบทิ้งเมื่อจบการทดสอบ เจ้าของไฟล์: ลูกทีม ข
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestContext } from "node:test";
import { createDurableServices, type DurableOptions, type DurableServices } from "../../src/persistence/index.ts";

export interface TempSaves {
  /** ไฟล์ .sqlite ในโฟลเดอร์ย่อยที่ยังไม่มี (ตรวจว่าระบบสร้างโฟลเดอร์เองได้) */
  file: string;
  /** เปิดระบบบันทึกจริงบนไฟล์นี้ เปิดซ้ำได้หลังปิด เพื่อจำลองปิดเปิดเซิร์ฟเวอร์ */
  open(options?: DurableOptions): DurableServices;
}

export function tempSaves(t: TestContext): TempSaves {
  const dir = mkdtempSync(join(tmpdir(), "upclass-save-"));
  const file = join(dir, "nested", "save.sqlite");
  const opened: DurableServices[] = [];
  t.after(async () => {
    for (const services of opened) await services.save.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return {
    file,
    open(options) {
      const services = createDurableServices(file, options);
      opened.push(services);
      return services;
    },
  };
}

/** ระบบบันทึกในหน่วยความจำ (SQLite ":memory:") ใช้กฎเดียวกับของจริงแต่ไม่เขียนไฟล์ */
export function memorySaves(t: TestContext, options?: DurableOptions): DurableServices {
  const services = createDurableServices(":memory:", options);
  t.after(() => services.save.close());
  return services;
}
