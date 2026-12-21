// (G10.44 · แชมป์ ทีม G 19 ธ.ค. 2026) สวิตช์บทสอนล่าครั้งแรกของมีนา (G10.2 G10.27 G10.39 G10.43) บนเซิร์ฟเวอร์
// G10.55 ค่าเริ่มต้นเปิด tutorial และ mainQuest · ตัวละครใหม่เริ่มในเมือง
// explicit UPCLASS_TUTORIAL=0 คงภารกิจ first-steps และเซฟเดิมเหมือนก่อนรวมบทสอน
// เปิดด้วย UPCLASS_TUTORIAL=1 (หรือ true) ตอนเปิดเซิร์ฟเวอร์: ใส่บริการบทสอนและเควสหลัก และตัวละครใหม่เริ่มในเมืองหน้ากิลด์
// ห้องทั้งหมดอ่านจาก getServices().tutorial / mainQuest: ไม่มีบริการ = ไม่นับ ไม่ส่งข้อความบทสอน และไม่ซ่อน first-steps

/** ค่าไม่ตั้ง/1/true = เปิด · explicit0/false = ปิดเพื่อlegacy */
export function tutorialFromEnv(env: NodeJS.ProcessEnv = process.env): boolean {
  const v = env.UPCLASS_TUTORIAL?.trim().toLowerCase();
  return v === undefined || v === "" || v === "1" || v === "true";
}

/** สวิตช์ปิด: ถอดบริการบทสอนและเควสหลักออก ที่เหลือเหมือนเดิมทุกอย่าง (บันทึกไฟล์เดียวกัน) */
export function withoutTutorial<S extends { tutorial?: unknown; mainQuest?: unknown }>(services: S): Omit<S, "tutorial" | "mainQuest"> {
  const { tutorial: _tutorial, mainQuest: _mainQuest, ...rest } = services;
  return rest;
}

/** เปิด = บริการครบตามที่สร้าง · ปิด = withoutTutorial */
export function tutorialServices<S extends { tutorial?: unknown; mainQuest?: unknown }>(services: S, on: boolean): S | Omit<S, "tutorial" | "mainQuest"> {
  return on ? services : withoutTutorial(services);
}
