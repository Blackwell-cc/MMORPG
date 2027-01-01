// (G12.24 แชมป์ ทีม G 26 ธ.ค. 2026) เจ้าของสั่ง: เปลี่ยนแมพแล้วสกิล AUTO ต้องอยู่แบบเดิม
// ค่าตั้ง AUTO ของตัวละครมีชุดเดียว ใช้ทุกแมพ (สกิล ยา ระยะ เก็บของ ปาร์ตี้) · แยกตามแมพเฉพาะรายชื่อมอนที่ติ๊ก
// เดิม (v1) บันทึกทั้งชุดแยกตามแมพ: เข้าแมพใหม่จึงได้ค่าเริ่มต้น · ค่าเดิมยังอ่านได้และไม่ถูกลบ
import { autoLoad, autoSaved, type AutoChoice } from "./auto-hunt.ts";
import { isFieldBoss } from "./auto-boss.ts";
import { AUTO_KEY_PREFIX } from "./player-storage.ts";

/** (G15.70) เกมส่ง playerStorage มา: ค่าอยู่กับตัวละครบนเซิร์ฟเวอร์ สำเนาในเครื่อง · ส่วนของ localStorage ที่ใช้ (ทดสอบด้วย Map ได้) */
export interface AutoStore {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const V1 = "upclass.auto.v1.";
const V2 = AUTO_KEY_PREFIX;
/** ค่าทุกแมพของตัวละครช่องนี้ */
export const autoKey = (slot: string) => V2 + slot;
/** ค่าแบบเดิม แยกตามแมพ (อ่านอย่างเดียว) */
export const autoOldKey = (mapId: string, slot: string) => V1 + mapId + "." + slot;

type Saved = Record<string, unknown> & { targets?: unknown; off?: unknown };
function read(store: AutoStore, key: string): Saved | undefined {
  try {
    const value: unknown = JSON.parse(store.getItem(key) ?? "null");
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Saved) : undefined;
  } catch {
    return undefined;
  }
}
/** รายชื่อมอนต่อแมพในค่าชุดใหม่ */
const targetsOf = (shared: Saved | undefined) => perMap(shared?.targets);
/** (G12.35) มอนที่ผู้เล่นเอาติ๊กออกเอง ต่อแมพ · ชนิดที่ไม่อยู่ในนี้ (มอนหรือบอสที่เพิ่งเพิ่มเข้าเกม) = ติ๊กให้ */
const offOf = (shared: Saved | undefined) => perMap(shared?.off);
function perMap(t: unknown): Record<string, unknown> {
  return t && typeof t === "object" && !Array.isArray(t) ? (t as Record<string, unknown>) : {};
}
/** ค่าเดิมของแมพอื่นในช่องเดียวกัน (เรียงชื่อแมพ ผลจึงเหมือนกันทุกครั้ง) */
function anyOld(store: AutoStore, slot: string): Saved | undefined {
  const keys: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    // รหัสแมพไม่มีจุด: หลังรหัสแมพต้องเป็นช่องนี้พอดี (ช่อง "mage.x" ไม่ปนกับช่อง "x")
    if (key?.startsWith(V1) && key.slice(key.indexOf(".", V1.length) + 1) === slot) keys.push(key);
  }
  for (const key of keys.sort()) {
    const saved = read(store, key);
    if (saved) return saved;
  }
  return undefined;
}

/** รายชื่อมอนที่บันทึกของแมพนี้ (ชุดใหม่ก่อน ไม่มีจึงอ่านของเดิม) · ใช้ตอนยังไม่รู้ชนิดมอนครบ */
export function savedTargets(store: AutoStore, slot: string, mapId: string): { targets?: unknown } | undefined {
  const own = targetsOf(read(store, autoKey(slot)))[mapId];
  return own === undefined ? read(store, autoOldKey(mapId, slot)) : { targets: own };
}

/**
 * ค่าตั้งสำหรับแมพนี้ · types = ชนิดมอนที่เลือกได้ในแมพ
 * ยังไม่มีชุดใหม่: เริ่มจากค่าเดิมของแมพนี้ ไม่มีใช้ของแมพแรก ไม่มีอีกใช้ของแมพอื่นที่เคยตั้งไว้ (ไม่มีใครเสียค่าที่ตั้งไว้)
 * fresh = ยังไม่มีชุดใหม่ในเครื่อง (ผู้เรียกควรบันทึก เพื่อให้แมพถัดไปได้ชุดเดียวกัน)
 */
export function loadAuto(store: AutoStore, slot: string, mapId: string, types: readonly string[], firstMapId: string): { config: AutoChoice; fresh: boolean } {
  const shared = read(store, autoKey(slot));
  const old = read(store, autoOldKey(mapId, slot));
  const base = shared ?? old ?? read(store, autoOldKey(firstMapId, slot)) ?? anyOld(store, slot);
  const config = autoLoad(base && { ...base, targets: undefined }, types);
  const own = targetsOf(shared)[mapId];
  // รายชื่อมอนผ่านตัวแปลงรุ่นเดิมด้วย (ค่าเริ่มต้นเก่า 2 ชนิด = ทุกตัว)
  config.targets = autoLoad(own === undefined ? old : { v: shared?.v, targets: own }, types).targets;
  // (G12.35 เจ้าของสั่ง 31 ธ.ค. 2026) มอนใหม่ AUTO ต้องตามเอง: ติ๊กทุกชนิดที่ผู้เล่นไม่ได้เอาออก
  // ค่าที่บันทึกก่อนมี off: รู้แค่ชนิดที่ติ๊ก จึงเติมเฉพาะบอส (เดิม AUTO ไม่เคยตีบอส ไม่มีใครเลือกไว้)
  const off = offOf(shared)[mapId];
  const keep = Array.isArray(off) ? types.filter((id) => !off.includes(id)) : types.filter((id) => config.targets.includes(id) || isFieldBoss(id));
  if (keep.length) config.targets = keep;
  return { config, fresh: !shared };
}

/** types (G12.35) = มอนทุกชนิดของแมพนี้เมื่อรู้ครบแล้ว: จำชนิดที่เอาติ๊กออก (ยังไม่รู้ครบ = ไม่แตะที่จำไว้)
 * บันทึกค่าชุดเดียวของตัวละคร · มอนที่ติ๊กเขียนเฉพาะแมพนี้ แมพอื่นอยู่ตามเดิม · เขียนไม่ได้ = throw (ผู้เรียกบอกผู้เล่น) */
export function saveAuto(store: AutoStore, slot: string, mapId: string, config: AutoChoice, types?: readonly string[]): void {
  const shared = read(store, autoKey(slot));
  // (G15.70) แมพที่เพิ่งแก้อยู่ท้าย: ก้อนใหญ่เกินที่เซิร์ฟเวอร์เก็บ ตัดแมพที่แก้นานสุดก่อน
  const last = (all: Record<string, unknown>, list: string[]) => { const { [mapId]: _was, ...rest } = all; return { ...rest, [mapId]: list }; };
  const targets = last(targetsOf(shared), [...config.targets]);
  const off = types ? last(offOf(shared), types.filter((id) => !config.targets.includes(id))) : offOf(shared);
  store.setItem(autoKey(slot), JSON.stringify({ ...autoSaved(config), targets, off }));
}
