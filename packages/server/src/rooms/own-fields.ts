// (G18.73 step 1b, แชมป์ E 23 ธ.ค. 2026) ช่องส่วนตัวของผู้เล่นส่งเฉพาะเจ้าของ · สวิตช์ UPCLASS_OWNER_FIELDS=1 (ค่าเริ่มปิด)
// ช่องที่ติด .view(OWN_FIELDS) ใน state.ts ไปถึงเฉพาะเครื่องที่มุมมอง (StateView) มีตัวละครนั้นพร้อมแท็กนี้
// เครื่องที่ไม่มีมุมมองไม่ได้ช่องเหล่านี้เลย แม้แต่ของตัวเอง ห้องจึงต้องให้ทุกเครื่องมีมุมมองที่ใส่ตัวเองไว้:
// เข้าห้อง (รวมเปิดหน้าใหม่แทนหน้าเก่า) · ต่อใหม่ (Client ใหม่ไม่มีมุมมองติดมา) · ย้ายแมพ = เข้าห้องใหม่
// สวิตช์ nearMonsters เปิด: ใช้มุมมองเดียวกับมอนใกล้ตัว (ห้องตั้ง client.view ก่อนเรียก show) · ปิด: ห้องนี้สร้างและทิ้งเอง
// เซิร์ฟเวอร์ยังถือทุกช่องครบ กติกาทุกข้ออ่านค่าเดิม เปลี่ยนแค่ว่าใครได้รับ
import { StateView } from "@colyseus/schema";
import type { Client } from "colyseus";
import { OWN_FIELDS, ownerFields, type PlayerState } from "./state.ts";

export class OwnFields {
  /** มุมมองที่ห้องสร้างเอง (สวิตช์ nearMonsters ปิด) ตามรหัสห้องของผู้เล่น */
  private readonly views = new Map<string, StateView>();

  /** หลังห้องตั้ง client.view (ถ้ามี): ให้เครื่องนี้ได้ช่องส่วนตัวของตัวเอง ก่อนห้องส่งสถานะแรก */
  show(client: Client, own: PlayerState): void {
    if (!ownerFields) return;
    let view = client.view;
    if (!view) {
      view = this.views.get(client.sessionId) ?? new StateView();
      this.views.set(client.sessionId, view);
      client.view = view;
    }
    view.add(own, OWN_FIELDS);
  }

  /** ออกจากห้อง (หรือหน้าเก่าที่ถูกแทน): ทิ้งมุมมองที่ห้องสร้างเอง ล้างบิตการมองเห็นทันที (ไม่รอเก็บขยะ) */
  leave(sessionId: string): void {
    this.views.get(sessionId)?.dispose();
    this.views.delete(sessionId);
  }

  /** ทดสอบ: จำนวนมุมมองที่ห้องถืออยู่ */
  get size(): number {
    return this.views.size;
  }
}
