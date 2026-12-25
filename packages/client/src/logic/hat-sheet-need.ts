// (G9.100 แชมป์ ทีม E · หัวหน้าสั่ง 25 ธ.ค. 2026) แผ่นหมวก 1.5 MB (หมวกฝึกของทุกอาชีพ: หมวกฝึก หมวกพ่อมด ฮู้ด) ในจอโหลด
// วัด route5 ของ G ที่ 5 Mbit: Novice ใหม่เข้าเมือง จอโหลดรอแผ่นนี้ (ขอที่วินาทีที่ 58 จอปิด 89.8) ทั้งที่ไม่มีใครสวม
// กติกา: มีคนในแมพสวมหมวกฝึก (บิตชุดที่ห้องส่ง รู้ตั้งแต่ข้อมูลมา ไม่รอหัวของเขาอบเสร็จ) = เริ่มแผ่นทันทีและจอโหลดรอจนมา
// คนที่เดินเข้าจอหลังจอปิดจึงสวมหมวกครบเหมือนเดิม · ไม่มีใครสวม = ไม่มีชิ้น แผ่นโหลดหลังจอปิด (board-picture afterCover)
import { trainingCapOn } from "./warrior-look.ts";

export interface SheetItems {
  done: number;
  total: number;
}

/**
 * ตัวเฝ้าแผ่นหมวกของโลก: เรียกทุกเฟรมและตอนจอโหลดนับของ · start = เริ่มแผ่นและรอจนมา (headwear.ts needSheet)
 * เริ่มครั้งเดียว · start พลาด = นับว่าจบ (จอโหลดไม่ค้าง หมวกใช้หัวไม่สวมแทนเหมือนแผ่นโหลดพลาด)
 */
export function hatSheetWatch(start: () => Promise<unknown>): <T>(players: Iterable<T>, bitsOf: (p: T) => number) => SheetItems {
  let want: { done: boolean } | undefined;
  return (players, bitsOf) => {
    if (want) return { done: want.done ? 1 : 0, total: 1 };
    for (const p of players) {
      if (!trainingCapOn(bitsOf(p))) continue;
      const w = { done: false };
      want = w;
      void Promise.resolve()
        .then(start)
        .catch(() => undefined)
        .then(() => {
          w.done = true;
        });
      return { done: 0, total: 1 };
    }
    return { done: 0, total: 0 };
  };
}
