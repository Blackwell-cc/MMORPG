// (G14.10 แชมป์ ทีม H 31 ธ.ค. 2026) เปลี่ยนตัวกรองตลาดเร็วกว่าคำตอบกลับ: หน้าต่างตลาดเอาตัวกรองจากคำตอบมาใช้ต่อ คำตอบเก่าที่มาช้าจึงทับตัวเลือกใหม่
// ตัวเลือกหายและช่องดีดกลับ · ตรงนี้กันคำตอบที่ไม่ใช่ของตัวกรองล่าสุดไว้ก่อน หน้าต่าง (ui/market-window.ts ของ Codex) ได้เฉพาะคำตอบล่าสุด
import { normalizeMarketFilter, type MarketAction, type MarketFilter, type MarketState } from "@upclass/shared/market.ts";

/** คำตอบล่าสุดไม่มาในเวลานี้ (หลุด เปลี่ยนห้อง) = แสดงคำตอบที่กันไว้ หน้าต่างไม่ค้างที่ของเก่า */
export const MARKET_LATEST_WAIT_MS = 1500;

/** หน้าไม่นับ: เซิร์ฟเวอร์ลดเลขหน้าลงเองเมื่อรายการน้อยลง */
const keyOf = (filter: MarketFilter): string => JSON.stringify({ ...normalizeMarketFilter(filter), page: 1 });

export class MarketLatest {
  private wanted?: MarketFilter;
  private held?: MarketState;
  private timer?: ReturnType<typeof setTimeout>;
  constructor(private readonly show: (state: MarketState) => void) {}

  /** เรียกหลังส่งคำขอออกไปได้แล้ว */
  sent(action: MarketAction): void {
    if (action.action !== "list") return;
    this.clear();
    this.wanted = action.filter;
    this.timer = setTimeout(() => { const old = this.held; this.clear(); if (old) this.show(old); }, MARKET_LATEST_WAIT_MS);
  }

  receive(state: MarketState): void {
    const wanted = this.wanted;
    if (!wanted) this.show(state);
    // ยังกันต่อจนหมดเวลา: เลือก A → B → A คำตอบแรกของ A มาก่อนคำตอบของ B
    else if (keyOf(state.filter) === keyOf(wanted)) { this.held = undefined; this.show(state); }
    // ผลลงขาย ซื้อ ยกเลิก ต้องถึงหน้าต่างเสมอ แต่ไม่ทับตัวกรองที่เพิ่งเลือก
    else if (state.result) this.show({ ...state, filter: wanted });
    else this.held = state;
  }

  clear(): void {
    clearTimeout(this.timer);
    this.wanted = this.held = undefined;
  }
}
