/**
 * (แชมป์ 1.2.8) นับการกดปุ่มจากเหตุการณ์ "กดลง" แทน JustDown
 *
 * Phaser 4.2.1 อ่านคิวปุ่มครั้งเดียวต่อเฟรม และ `Key.onUp` ล้างค่า "เพิ่งกด" (`_justDown`) ตอนปล่อย
 * ถ้าผู้เล่นแตะเร็วจนกดและปล่อยอยู่ในเฟรมเดียวกัน (เฟรมสะดุดนานกว่าการแตะ) JustDown จะไม่เห็นการกดนั้นเลย
 * แต่ `Key.onDown` ยังส่งเหตุการณ์ "down" ครั้งหนึ่งเสมอ ที่นี่จึงจำทุกการกดลงไว้ แล้วให้ฉากหยิบไปใช้ทีละเฟรม
 *
 * - ปุ่มค้างไม่นับซ้ำ: Phaser ส่ง "down" ครั้งเดียวจนกว่าจะปล่อย (ไม่ได้เปิด emitOnRepeat)
 * - ต้นเฟรมเรียก `beginFrame()` ครั้งเดียว: การกดตั้งแต่เฟรมก่อนกลายเป็นของเฟรมนี้
 *   การกดที่เฟรมก่อนไม่มีใครหยิบจะทิ้ง (ไม่ค้างไปทำงานทีหลัง)
 * - `take` หยิบได้ครั้งเดียวต่อการกด (เหมือน JustDown ที่คืน true ให้ผู้อ่านคนแรกเท่านั้น)
 */

/** ปุ่มที่ฟังได้: Phaser.Input.Keyboard.Key หรือของปลอมในเทสต์ */
export interface TapKey {
  on(event: string, fn: (key?: unknown, event?: { repeat?: boolean }) => void): unknown;
}

/** ชื่อเหตุการณ์กดลงของ Phaser (`Phaser.Input.Keyboard.Events.DOWN`) */
export const KEY_DOWN_EVENT = "down";

export class KeyTaps<K extends string> {
  private pending: K[] = [];
  private frame: K[] = [];

  /** ฟังการกดลงของปุ่มนี้ในชื่อ name · ปุ่มถูกทำลายพร้อมฉาก ตัวฟังหายไปด้วย */
  watch(name: K, key: TapKey, downEvent: string = KEY_DOWN_EVENT): void {
    // (G10.70) หน้าต่างที่กลืนการกดไว้ (การ์ดเควส) ปิดตอนยังกดค้าง: Phaser เพิ่งเห็นปุ่มนี้จากการกดซ้ำของคีย์บอร์ด ไม่นับเป็นการกดใหม่
    key.on(downEvent, (_key, event) => { if (!event?.repeat) this.pending.push(name); });
  }

  /** (G2.14) การกดที่ไม่ได้มาจากคีย์บอร์ด (คลิกช่องแถบลัดบน HUD) · เข้าคิวเดียวกับการกดปุ่ม */
  push(name: K): void {
    this.pending.push(name);
  }

  /** ต้นเฟรม: การกดที่รอไว้เป็นของเฟรมนี้ · ของเฟรมก่อนที่ไม่มีใครหยิบ ทิ้ง */
  beginFrame(): void {
    this.frame = this.pending;
    this.pending = [];
  }

  /** หยิบการกดปุ่มนี้หนึ่งครั้งในเฟรมนี้ · ไม่มี = false */
  take(name: K): boolean {
    const i = this.frame.indexOf(name);
    if (i < 0) return false;
    this.frame.splice(i, 1);
    return true;
  }

  /** หยิบทุกการกดของปุ่มในกลุ่มนี้ในเฟรมนี้ ตามลำดับที่กด (แถบลัด 1–8 และ Q) */
  takeAll(names: ReadonlySet<K>): K[] {
    const out: K[] = [];
    const rest: K[] = [];
    for (const k of this.frame) (names.has(k) ? out : rest).push(k);
    this.frame = rest;
    return out;
  }

  /** ล้างทั้งหมด (ฉากเริ่มใหม่) */
  clear(): void {
    this.pending = [];
    this.frame = [];
  }
}
