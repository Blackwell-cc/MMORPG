// รหัสคำขอและรายการคำขอที่รอคำตอบ
// ส่งซ้ำด้วยรหัสเดิมแล้วเซิร์ฟเวอร์ต้องไม่ทำซ้ำ ฝั่งเกมจึงเก็บรหัสไว้ใช้ส่งซ้ำหลังต่อใหม่

/** สร้างรหัสไม่ซ้ำ: ส่วนหน้าสุ่มต่อการเปิดหน้าเกม + เลขนับ สั้นกว่า UUID และไม่ซ้ำข้ามการต่อใหม่ */
export function createRequestIdFactory(prefix = randomPrefix()): () => string {
  let n = 0;
  return () => `${prefix}-${(++n).toString(36)}`;
}

function randomPrefix(): string {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

interface Entry<T> {
  data: T;
  sentAt: number;
}

/** คำขอที่ส่งไปแล้วและรอคำตอบ จับคู่ด้วย requestId */
export class PendingRequests<T> {
  private readonly items = new Map<string, Entry<T>>();

  add(requestId: string, data: T, now: number): void {
    this.items.set(requestId, { data, sentAt: now });
  }

  /** เอาออกและคืนข้อมูล ถ้าไม่มี (ตอบซ้ำหรือหมดอายุแล้ว) คืน undefined */
  take(requestId: string | undefined): T | undefined {
    if (requestId === undefined) return undefined;
    const e = this.items.get(requestId);
    if (!e) return undefined;
    this.items.delete(requestId);
    return e.data;
  }

  has(requestId: string): boolean {
    return this.items.has(requestId);
  }

  /** หาคำขอที่ยังรออยู่ตามเงื่อนไข เช่นกันขอเก็บซ้ำกับของชิ้นเดิม */
  find(pred: (data: T) => boolean): string | undefined {
    for (const [id, e] of this.items) if (pred(e.data)) return id;
    return undefined;
  }

  /** ลบคำขอที่เก่ากว่า timeoutMs แล้วคืนรายการที่ลบ */
  expire(now: number, timeoutMs: number): Array<{ requestId: string; data: T }> {
    const out: Array<{ requestId: string; data: T }> = [];
    for (const [id, e] of this.items) {
      if (now - e.sentAt > timeoutMs) {
        this.items.delete(id);
        out.push({ requestId: id, data: e.data });
      }
    }
    return out;
  }

  /** ทุกคำขอที่ยังรอ ใช้ส่งซ้ำหลังต่อใหม่ (รีเซ็ตเวลาส่งเป็นตอนนี้) */
  resendAll(now: number): Array<{ requestId: string; data: T }> {
    const out: Array<{ requestId: string; data: T }> = [];
    for (const [id, e] of this.items) {
      e.sentAt = now;
      out.push({ requestId: id, data: e.data });
    }
    return out;
  }

  clear(): void {
    this.items.clear();
  }

  get size(): number {
    return this.items.size;
  }
}
