// (G18.172 แชมป์ 2 ม.ค. 2027) บอกห้องที่เพิ่งเข้าให้ภาพของอาชีพที่ฟังข้อความเอง (Soul Binder)
// แยกจาก connection.ts เพื่อไม่ให้การเชื่อมต่อดึงภาพและสไตล์ของอาชีพมาด้วย
import type { Room } from "@colyseus/sdk";

type Listener = (room: Room) => void;
const listeners = new Set<Listener>();
let latest: Room | undefined;

export function handRoom(room: Room): void {
  latest = room;
  for (const f of listeners) f(room);
}

/** ฟังทุกห้องที่เข้าต่อจากนี้ และห้องที่อยู่ตอนนี้ถ้ามี */
export function onRoom(f: Listener): void {
  listeners.add(f);
  if (latest) f(latest);
}
