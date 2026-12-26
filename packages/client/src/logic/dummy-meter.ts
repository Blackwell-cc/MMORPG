// (G3.12 แชมป์ ทีม E 26 ธ.ค. 2026) กรอบผลหุ่นวัดดาเมจ: ข้อความและกติกาการคลิก (ไม่มีการวาด)
// ตัวเลขทั้งหมดมาจากห้อง (S2C.dummyMeter) · หน้าจอไม่บวกดาเมจเอง
import { dummyDps, dummyRoundOver, TOWN_DUMMY, type DummyRound } from "@upclass/shared/data/town-dummy.ts";

export interface DummyMeterView {
  total: string;
  dps: string;
  best: string;
  note: string;
  over: boolean;
}

const num = (n: number): string => Math.round(n).toLocaleString("en-US");

export function dummyMeterView(r: DummyRound | undefined, serverNow: number): DummyMeterView | undefined {
  if (!r) return undefined;
  const over = dummyRoundOver(r, serverNow);
  return {
    total: num(r.total),
    dps: num(dummyDps(r)),
    best: num(r.best),
    note: over ? "จบรอบ · ตีอีกครั้งเพื่อเริ่มใหม่" : `โดน ${num(r.hits)} ครั้ง`,
    over,
  };
}

interface XY {
  x: number;
  y: number;
}
/** เมาส์อยู่บนตัวหุ่น (วัดจากกลางตัว ไม่ใช่เท้า) */
const ON_DUMMY = 90;
/** ยืนชิดหุ่น: คลิกตรงไหนก็ฟัน เหมือนสู้ในทุ่ง */
const BESIDE = 140;

/** คลิกนี้ตั้งใจตีหุ่นไหม · คลิกที่อื่นในเมืองไม่ฟันลม · me ใส่เฉพาะสายประชิด (ธนูและเวทต้องคลิกที่ตัวหุ่น) */
export function dummyClickCounts(mouse: XY, me?: XY, dummy: XY = TOWN_DUMMY): boolean {
  return Math.hypot(mouse.x - dummy.x, mouse.y - (dummy.y - 50)) <= ON_DUMMY || (!!me && Math.hypot(me.x - dummy.x, me.y - dummy.y) <= BESIDE);
}
