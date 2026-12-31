// (G18.117 แชมป์ 31 ธ.ค. 2026) การเล่นครั้งก่อนจบอย่างไร · หน้าเกมจำไว้แล้วบอกเซิร์ฟเวอร์ตอนกลับเข้ามา · C2S.lastVisit
// เซิร์ฟเวอร์เห็นแค่ว่าสายขาด (1006) ไม่รู้ว่าผู้เล่นพับจอ เน็ตขาด หรือหน้าเกมล้ม · ไม่มีข้อมูลที่ระบุตัวคนหรือเครื่อง
// ห้องที่ไม่มีตัวรับตัดการเชื่อมต่อคนส่ง: หน้าเกมส่งเฉพาะเมื่อ S2C.updateNotice บอก visits: true

/**
 * closed = ปิด รีเฟรช หรือไปหน้าอื่น · hidden = พับจอหรือสลับแอป · net = สายขาดทั้งที่หน้าเกมยังอยู่บนจอ
 * gpu = การ์ดจอทิ้งภาพ (WebGL หรือผืน 2D) แล้วไม่คืน · gone = หน้าหายโดยไม่มีสัญญาณใด (น่าจะล้ม)
 */
export const VISIT_ENDS = ["closed", "hidden", "net", "gpu", "gone"] as const;
export type VisitEnd = (typeof VISIT_ENDS)[number];

export interface LastVisitMessage {
  how: VisitEnd;
  /** หน้าเดิมยังอยู่ แค่ต่อสายใหม่ · ไม่มี = เปิดหน้าใหม่ */
  same?: true;
  map?: string;
  /** วินาทีตั้งแต่เปิดหน้า (หน้าเดิม: ตั้งแต่ต่อได้) จนถึงสัญญาณสุดท้าย · สัญญาณห่างกันไม่เกิน 10 วินาที */
  secs: number;
  /** วินาทีจากสัญญาณสุดท้ายจนกลับมา */
  gap: number;
  /** เปิดหน้ากี่ครั้งแล้วจบไปก่อนได้บอก รวมครั้งนี้ · 1 = ไม่ส่ง */
  times?: number;
}

const whole = (v: unknown, max: number): number => (typeof v === "number" && v > 0 ? Math.min(max, Math.round(v)) : 0);

/** ผู้ส่งแต่งค่าได้ทั้งหมด: เหลือเฉพาะค่าที่รู้จัก · อ่านไม่ได้ = undefined · แมพให้คนเรียกตรวจกับรายชื่อแมพ */
export function readLastVisit(raw: unknown): LastVisitMessage | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const m = raw as Record<string, unknown>;
  const how = VISIT_ENDS.find((k) => k === m.how);
  if (!how) return undefined;
  const times = whole(m.times, 99);
  return {
    how,
    ...(m.same === true ? { same: true } : {}),
    ...(typeof m.map === "string" && m.map.length <= 48 ? { map: m.map } : {}),
    secs: whole(m.secs, 86_400),
    gap: whole(m.gap, 86_400),
    ...(times > 1 ? { times } : {}),
  };
}
