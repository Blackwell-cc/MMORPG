// (G9.106) การ์ดจอสะดุดแล้วหัว รูปหน้า และชุดหายไป: ภาพที่วาดเตรียมไว้ต้องไม่อยู่ในการ์ดจอที่เดียว
//
// ที่มา: ผู้เล่นเบต้าส่งภาพ 26 ธ.ค. จอขาวแวบหนึ่ง แล้วตัวละครไม่มีหัวและรูปหน้ามุมซ้ายว่าง จนกว่าจะรีเฟรช
// เหตุ: เบราว์เซอร์เก็บผืนผ้าใบ 2D ไว้ในการ์ดจอ เมื่อโปรเซสการ์ดจอล้ม (หน่วยความจำเต็ม ไดรเวอร์ค้าง) ผืนทุกผืนว่างเปล่า
//   โลกและแผงที่วาดใหม่ทุกเฟรมกลับมาเอง แต่ภาพที่วาดครั้งเดียวแล้วเก็บไว้ (หัว ผม หมวก ชุด แสง) ว่างตลอดไป
// ทางแก้: ผืนที่ไม่ได้บอกอะไรเก็บในหน่วยความจำเครื่อง (willReadFrequently) เบราว์เซอร์ส่งขึ้นการ์ดจอให้เองตอนใช้
//   ผืนที่วาดใหม่ตลอด (โลก แผง HUD ตัวอุ่นการ์ดจอ) ขอการ์ดจอชัดเจนด้วย ON_GPU และต้องวาดใหม่เองหลัง contextrestored
// ตั้งที่เดียวเพราะภาพเตรียมไว้มีราว 200 ผืนจากกว่า 30 ไฟล์ รวมไฟล์ของ Codex ที่เราไม่แก้

/** ผืนที่วาดใหม่ตลอด: อยู่ในการ์ดจอ · ผู้ใช้ต้องวาดใหม่เองเมื่อการ์ดจอกลับมา */
export const ON_GPU: CanvasRenderingContext2DSettings = { willReadFrequently: false };

type GetContext = (this: HTMLCanvasElement, type: string, options?: CanvasRenderingContext2DSettings) => RenderingContext | null;
const DONE = Symbol.for("upclass.steadyCanvas");

/** ตั้งค่าเริ่มต้นของผืน 2D ให้อยู่ในหน่วยความจำเครื่อง · เรียกซ้ำได้ */
export function installSteadyCanvas(proto: object | undefined = globalThis.HTMLCanvasElement?.prototype): void {
  const target = proto as ({ getContext: GetContext } & Record<symbol, unknown>) | undefined;
  if (!target || target[DONE]) return;
  target[DONE] = true;
  const original = target.getContext;
  target.getContext = function (type, options) {
    if (type !== "2d" || options?.willReadFrequently !== undefined) return original.call(this, type, options);
    return original.call(this, type, { ...options, willReadFrequently: true });
  };
}

installSteadyCanvas();
