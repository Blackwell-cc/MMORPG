// (G9.90 แชมป์ ทีม H 25 ธ.ค. 2026 หัวหน้าสั่ง) คำตอบเข้าเกมบอกแมพที่ตัวละครจะได้เข้า
// เดิมหน้าเกมขอห้องทุ่งก่อนเสมอ ตัวละครที่อยู่แมพอื่น (รวมตัวละครใหม่ทุกตัวที่เริ่มในเมือง) จึงโดน 4310 wrong-map
// แล้วต่อใหม่อีกรอบผ่านอุโมงค์ทุกครั้งที่เข้าเกม · ตอนนี้ /account-api/ticket ที่ส่ง {slot} มาด้วย ตอบแมพของตัวละครในช่องนั้น
// หน้าเกมใช้ขอห้องแรก (client net/connection.ts entryHintRoom)
//
// เป็นแค่คำใบ้: ห้องยังตัดสินทุกครั้งด้วย admitToMap (world/entry.ts) และ 4310 ตามเดิม ไม่มีอะไรฝั่งเซิร์ฟเวอร์เชื่อคำใบ้นี้
// คิดแบบเดียวกับ admitToMap ตอนไม่มีตั๋ว: อยู่ในห้องหรือที่นั่งรอต่อใหม่ = แมพนั้น · ไม่งั้น entryMapFor(แมพล่าสุด)
// (ตัวละครใหม่ = แมพตัวละครใหม่ · แมพที่ปิดแล้ว = เมือง) · ช่องผิด ไม่มีตัวละคร หรืออ่านไม่ได้ = ไม่ตอบแมพ

import { entryMapFor } from "../world/entry.ts";
import { getPresence, type PresenceBoard } from "../world/presence.ts";
import { worldStore } from "../world/world-services.ts";
import type { Accounts } from "./accounts.ts";
import type { CharacterEntry } from "./character-entry.ts";

const SLOTS: readonly string[] = ["main", "extra", "third"];

export interface EntryHintDeps {
  /** ทะเบียนที่นั่ง (ค่าเริ่ม = ตัวกลางของเซิร์ฟเวอร์) */
  presence?: PresenceBoard;
  /** แมพล่าสุดที่บันทึกไว้ (ค่าเริ่ม = worldStore) */
  lastMap?: (playerId: string) => Promise<string | null>;
}

/** แมพที่ตัวละครในช่องนี้ของบัญชีจะได้เข้าเมื่อเปิดเกมโดยไม่มีตั๋วย้ายแมพ · undefined = ไม่ตอบ */
export async function entryMapHint(
  accounts: Pick<Accounts, "slotKey">,
  entry: Pick<CharacterEntry, "named">,
  accountId: string,
  slot: unknown,
  deps: EntryHintDeps = {},
): Promise<string | undefined> {
  if (typeof slot !== "string" || !SLOTS.includes(slot)) return undefined;
  try {
    // คีย์เดียวกับด่านบัญชีของห้อง (setup.ts onAuth: accounts.player(ticket, slot, "warrior"))
    const named = entry.named(accounts.slotKey(accountId, slot)) as { player_id: string } | undefined;
    if (!named) return undefined;
    const seat = (deps.presence ?? getPresence()).where(named.player_id);
    if (seat) return seat.mapId;
    const lastMap = deps.lastMap ?? ((playerId: string) => worldStore().getLastMap(playerId));
    return entryMapFor(await lastMap(named.player_id));
  } catch (err) {
    console.info("[entry] map hint unavailable", err);
    return undefined;
  }
}
