// (G10.44 · แชมป์ ทีม G 19 ธ.ค. 2026) สวิตช์บทสอนล่าครั้งแรกของมีนา (G10.2 G10.27 G10.39 G10.43) บนเซิร์ฟเวอร์
// ค่าเริ่มต้นปิด (เจ้าของตัดสินสำหรับเบต้า): ไม่มีบริการ tutorial และ mainQuest · ตัวละครใหม่เริ่มแมพเดิม
// ภารกิจ first-steps และการคุยกับเจ้าหน้าที่กิลด์เหมือน main ก่อนรวมบทสอน · เซฟเดิมอ่านได้เหมือนเดิม (ไม่แตะรหัส join-guild / guild-journey)
// เปิดด้วย UPCLASS_TUTORIAL=1 (หรือ true) ตอนเปิดเซิร์ฟเวอร์: ใส่บริการบทสอนและเควสหลัก และตัวละครใหม่เริ่มในเมืองหน้ากิลด์
// ห้องทั้งหมดอ่านจาก getServices().tutorial / mainQuest: ไม่มีบริการ = ไม่นับ ไม่ส่งข้อความบทสอน และไม่ซ่อน first-steps

/** UPCLASS_TUTORIAL=1 (หรือ true) = เปิด · ค่าอื่นทั้งหมด = ปิด */
export function tutorialFromEnv(env: NodeJS.ProcessEnv = process.env): boolean {
  const v = env.UPCLASS_TUTORIAL?.trim().toLowerCase();
  return v === "1" || v === "true";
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
