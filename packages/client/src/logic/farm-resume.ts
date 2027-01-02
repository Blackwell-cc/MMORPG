// (G12.49 แชมป์ 3 ม.ค. 2027 เจ้าของสั่ง) เปิด AUTO ทิ้งไว้แล้วมีอัปเดตกลางคัน: รีเฟรชแล้วกลับไปฟาร์มที่เดิมต่อเอง
// หน้าเก่าจดลงแท็บตอนขึ้นแผงขอรีเฟรช หน้าใหม่อ่านเมื่อเข้าเกมได้แล้ว และลบทันทีที่ล่าต่อหรือผู้เล่นมาเล่นเอง

/** ไม่มีใครกดรีเฟรชภายในเวลานี้ = เกมรีเฟรชให้เอง */
export const REFRESH_AFTER_MS = 3 * 60_000;
/** จดไว้นานกว่านี้แล้วยังไม่ได้กลับเข้าเกม = ไม่ล่าต่อเอง */
export const FARM_KEEP_MS = 60 * 60_000;
/** หลุดจากเซิร์ฟเวอร์ตอนปิดอัปเดตจน AUTO หยุดไปแล้ว: ยังนับว่าฟาร์มอยู่ภายในเวลานี้ */
export const FARM_LOST_MS = 15 * 60_000;
/** ต่อเกมได้แล้วไม่มีแผงขอรีเฟรชภายในเวลานี้ = ไม่ใช่การอัปเดต ผู้เล่นเล่นต่อเอง */
export const FARM_BACK_MS = 30_000;

export interface Farm {
  /** ชื่อตัวละคร: รีเฟรชแล้วเลือกตัวอื่น = ไม่ล่าต่อ */
  name: string;
  map: string;
  /** จุดกลางของวงล่า ไม่ใช่จุดที่ยืน */
  x: number;
  y: number;
  /** กำลังล่าให้เควสหลัก */
  quest?: true;
  /** กำลังล่าตามสมาชิกคนนี้ */
  friend?: string;
}

const KEY = "upclass.update.farm";
type Store = Pick<Storage, "getItem" | "setItem">;
const tab = (): Store | undefined => {
  try {
    return globalThis.sessionStorage ?? undefined;
  } catch {
    return undefined;
  }
};

let source: () => Farm | undefined = () => undefined;
/** ฉากเกมบอกว่าตอนนี้ฟาร์มอยู่ที่ไหน */
export const setFarmSource = (from: () => Farm | undefined): void => void (source = from);

/** กำลังขอให้รีเฟรช: จดที่ฟาร์ม · คืน true = รีเฟรชแล้วจะล่าต่อให้ · ของเดิมที่ยังไม่ได้ล่าต่อไม่ถูกลบ */
export function rememberFarm(store: Store | undefined = tab(), now = Date.now()): boolean {
  const farm = source();
  if (!farm) return farmAfter(store, now) !== undefined;
  try {
    store?.setItem(KEY, JSON.stringify({ ...farm, at: now }));
  } catch {
    /* จำไม่ได้ = ยืนพักจนกดอ่านเหมือนเดิม */
  }
  return farmAfter(store, now) !== undefined;
}

/** ที่ฟาร์มก่อนรีเฟรช ถ้ายังไม่ได้ล่าต่อ */
export function farmAfter(store: Store | undefined = tab(), now = Date.now()): Farm | undefined {
  try {
    const v = JSON.parse(store?.getItem(KEY) || "null") as (Partial<Farm> & { at?: unknown }) | null;
    if (!v || typeof v.at !== "number" || now - v.at > FARM_KEEP_MS || now < v.at - 60_000) return undefined;
    if (typeof v.name !== "string" || typeof v.map !== "string" || !Number.isFinite(v.x) || !Number.isFinite(v.y)) return undefined;
    return { name: v.name, map: v.map, x: v.x!, y: v.y!, ...(v.quest === true ? { quest: true as const } : {}), ...(typeof v.friend === "string" ? { friend: v.friend } : {}) };
  } catch {
    return undefined;
  }
}

export function forgetFarm(store: Store | undefined = tab()): void {
  try {
    store?.setItem(KEY, "");
  } catch {
    /* ไม่มีอะไรให้ลบ */
  }
}

/** ลองล่าต่อวินาทีละครั้ง · ช่วงแรกยังไม่ขึ้นแผง (ค่าพลัง กระเป๋า และปาร์ตี้ทยอยมา) */
const TRY_MS = 1000;
const QUIET_MS = 6000;

/** หน้าใหม่หลังอัปเดต: ลองล่าต่อที่เดิมจนได้ หรือจนผู้เล่นมากดเล่นเอง */
export class FarmBack {
  private readonly farm: Farm | undefined;
  private done = false;
  private since: number | undefined;
  private at = -Infinity;

  constructor(private readonly store: Store | undefined = tab(), now = Date.now()) {
    this.farm = farmAfter(store, now);
    this.done = !this.farm;
  }

  /** here = อยู่ในแมพแล้ว · start = เริ่มล่า คืน true เมื่อล่าแล้ว · "wait" = ยังไม่ต้องขึ้นแผง */
  frame(here: { name: string; map: string } | undefined, now: number, start: (farm: Farm, first: boolean) => boolean): "on" | "wait" | undefined {
    const farm = this.farm;
    if (this.done || !farm || !here) return undefined;
    if (here.name !== farm.name || here.map !== farm.map) return this.stop();
    this.since ??= now;
    if (now - this.at >= TRY_MS) {
      const first = now - this.since < QUIET_MS - TRY_MS;
      this.at = now;
      if (start(farm, first)) {
        this.stop();
        return "on";
      }
    }
    return now - this.since < QUIET_MS ? "wait" : undefined;
  }

  /** ผู้เล่นมาเล่นเองแล้ว หรือไม่ใช่ที่เดิม */
  stop(): undefined {
    if (this.done) return;
    this.done = true;
    forgetFarm(this.store);
  }
}
