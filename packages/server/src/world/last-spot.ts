// (G1.30 25 ธ.ค. 2026 เจ้าของสั่ง) เข้าเกมใหม่ยืนที่เดิม: จดจุดยืนล่าสุดของผู้เล่นในห้อง · ใช้ทั้ง FieldRoom และ TownRoom
// จดเมื่อ: เข้าห้อง (รายการเดียวกับแมพล่าสุด) หลุด ออก ย้ายห้อง ปิดเซิร์ฟเวอร์ (ทุกคนผ่าน onLeave) และทุก SPOT_SAVE_MS เฉพาะคนที่ขยับ
//   ทั้งห้องเป็นรายการเดียว ไม่รอดิสก์ (saveSpots ใน persistence/sqlite-backend.ts)
// ไม่จดตอนล้ม (hp 0): กติกาล้มเดิมจดแมพล่าสุดเป็นเมืองและลืมจุดแล้ว · จุดของแมพที่ไม่ใช่แมพล่าสุดไม่ถูกเขียน

import type { MapLayout } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { clamp, type Point } from "@upclass/shared/rules/geometry.ts";
import { checkLinks } from "./links.ts";
import type { SavedVitals, SpotToSave } from "@upclass/shared";
import { noteSaveError, noteSaveOk } from "../persistence/save-health.ts";
import { recordArrival, worldStore } from "./world-services.ts";

/** จดคนที่ขยับทุกเท่านี้ (เซิร์ฟเวอร์ดับกะทันหัน = ย้อนไม่เกินเท่านี้) */
export const SPOT_SAVE_MS = 20_000;
/** (G4.67 เจ้าของสั่ง 2 ม.ค. 2027) จดแทน "เต็ม": ห้องที่เข้าตัดลงเหลือค่าสูงสุดจริงของตอนนั้นเอง จึงเต็ม 100% เสมอ */
export const FULL = 1_000_000;
/** ขยับน้อยกว่านี้ (พิกเซล) จากที่จดไว้ = ไม่จดซ้ำ */
export const SPOT_MOVED_PX = 4;

export interface SpotPlayer {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly hp: number;
  /** (G1.31 G4.62) ทุกห้องส่งมานามาด้วย: จดเลือดและมานาคู่กับจุดยืน */
  readonly mp?: number;
}

const toSave = (p: SpotPlayer): SpotToSave => (p.mp === undefined || !Number.isFinite(p.hp) || !Number.isFinite(p.mp) ? { x: p.x, y: p.y } : { x: p.x, y: p.y, hp: p.hp, mp: p.mp });

export class SpotKeeper {
  /** จุดที่จดล่าสุดของคนในห้อง */
  readonly #saved = new Map<string, SpotToSave>();
  #nextAt: number | null = null;

  /** (G17.43) onFail = ห้องเตือนผู้เล่นเมื่อบันทึกไม่ได้ (ไม่ส่ง = log อย่างเดียว) */
  constructor(private readonly mapId: string, private readonly room: string, private readonly onFail?: (err: unknown) => void) {}

  /** เข้าห้องใหม่ หรือลุกตรงที่ล้ม: แมพล่าสุดเป็นแมพนี้พร้อมจุดยืน (เขียนรายการเดียว) */
  arrive(p: SpotPlayer): Promise<void> {
    if (!known(p)) return recordArrival(p.id, this.mapId);
    this.#saved.set(p.id, toSave(p));
    return recordArrival(p.id, this.mapId, toSave(p));
  }

  /** ล้มลง: แมพล่าสุดเป็นเมือง · (G4.67) เกิดใหม่ในเมืองด้วยเลือดและมานาเต็ม ไม่ต้องรอฟื้น */
  async fall(p: SpotPlayer, townMapId: string): Promise<void> {
    // เขียนเรียงกันในจังหวะเดียว: เลือดก่อน แล้วแมพล่าสุด (ซึ่งลบจุดยืน)
    const saved = this.#write([{ id: p.id, x: p.x, y: p.y, hp: FULL, mp: FULL }]);
    await Promise.all([saved, recordArrival(p.id, townMapId)]);
  }

  /** จดตอนนี้ (หลุด) */
  save(p: SpotPlayer): Promise<void> {
    return this.#write([p]);
  }

  /** ออกจากห้องจริง: จดครั้งสุดท้ายแล้วลืม */
  leave(p: SpotPlayer): Promise<void> {
    const work = this.#write([p]);
    this.#saved.delete(p.id);
    return work;
  }

  /** ท้ายทุกรอบคำนวณ: ครบเวลาแล้วจดคนที่ขยับ หรือเลือดมานาเปลี่ยน ทั้งห้องในรายการเดียว */
  tick(now: number, players: Iterable<SpotPlayer>): void {
    this.#nextAt ??= now + SPOT_SAVE_MS;
    if (now < this.#nextAt) return;
    this.#nextAt = now + SPOT_SAVE_MS;
    void this.#write(players);
  }

  /** ไม่ล้ม: จดไม่ได้ = log แล้วลองใหม่รอบหน้า (ไม่ขวางการเล่นหรือการออก) */
  async #write(players: Iterable<SpotPlayer>): Promise<void> {
    const moved: ({ playerId: string } & SpotToSave)[] = [];
    for (const p of players) {
      if (p.hp <= 0 || !known(p)) continue;
      const last = this.#saved.get(p.id);
      const now = toSave(p);
      if (last && Math.hypot(p.x - last.x, p.y - last.y) < SPOT_MOVED_PX && last.hp === now.hp && last.mp === now.mp) continue;
      this.#saved.set(p.id, now);
      moved.push({ playerId: p.id, ...now });
    }
    if (moved.length === 0) return;
    try {
      await worldStore().saveSpots(this.mapId, moved);
      noteSaveOk();
    } catch (err) {
      for (const m of moved) this.#saved.delete(m.playerId);
      if (this.onFail) return this.onFail(err);
      noteSaveError("spot", err);
      console.error(`[${this.room}] จดจุดยืน ${moved.length} คนไม่สำเร็จ`, err);
    }
  }
}

function known(p: SpotPlayer): boolean {
  return Number.isFinite(p.x) && Number.isFinite(p.y);
}

/** จุดที่จดไว้ของแมพนี้ · null = ไม่มี เป็นของแมพอื่น หรืออ่านไม่ได้ → ใช้จุดเกิดของแมพ */
export async function loadLastSpot(playerId: string, mapId: string): Promise<Point | null> {
  try {
    const s = await worldStore().getLastSpot(playerId);
    return s && s.mapId === mapId && Number.isFinite(s.x) && Number.isFinite(s.y) ? { x: s.x, y: s.y } : null;
  } catch (err) {
    console.error(`[world] อ่านจุดยืนล่าสุดของ ${playerId} ไม่สำเร็จ`, err);
    return null;
  }
}

/**
 * (G1.31 · G4.62 เจ้าของสั่ง 2 ม.ค. 2027) เลือดและมานาล่าสุด ไม่ว่ามาจากแมพไหน: เปลี่ยนแมพไม่เติมให้เต็ม
 * null = ตัวละครใหม่ ยังไม่เคยจด หรืออ่านไม่ได้ → เข้าแบบเต็ม
 */
export async function loadLastVitals(playerId: string): Promise<SavedVitals | null> {
  try {
    const v = await worldStore().getLastVitals(playerId);
    return v && Number.isFinite(v.hp) && Number.isFinite(v.mp) ? v : null;
  } catch (err) {
    console.error(`[world] อ่านเลือดและมานาล่าสุดของ ${playerId} ไม่สำเร็จ`, err);
    return null;
  }
}

/**
 * ที่ยืนจริงตอนเข้า: จุดเดิมถ้าว่าง ไม่ว่าง (ผังแมพเปลี่ยน) = ที่ว่างที่ใกล้ที่สุดในแมพ
 * จดไว้ในวงประตูที่เปิดอยู่ (ออกตอนกำลังข้ามแมพแล้วไปไม่ถึง) = จุดที่โผล่หน้าประตูนั้น ไม่เกิดคาวงประตู
 */
export function standAt(world: CollisionWorld, spot: Point, layout: Pick<MapLayout, "links">, radius: number = PLAYER.bodyRadius): Point {
  const free = (p: Point) => nearestFree(world, clamp(p.x, radius, world.width - radius), clamp(p.y, radius, world.height - radius), radius);
  const p = free(spot);
  const gate = checkLinks(p, layout);
  return gate ? free(gate.arrive) : p;
}
