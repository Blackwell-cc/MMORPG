// (G18.25 แชมป์ 22 ธ.ค. 2026) ใบรับรางวัลมอนใน applied_rewards: รูปแบบรหัส และห้องไหนยังเปิดอยู่
//
// FieldRoom ให้ EXP ต่อมอนต่อคนด้วยรหัส `${roomId}:${monsterId}:${life}:${playerId}` และบันทึกใบรับไว้กันนับซ้ำ
// รหัสห้อง Colyseus สุ่มใหม่ทุกห้อง (nanoid 9 ตัว ไม่ซ้ำ ไม่มี ":") ห้องที่ปิดแล้วจึงไม่ใช้ใบรับของตัวเองอีก
// แต่ตารางเพิ่มแถวทุกครั้งที่มอนตาย ไฟล์เซฟจึงโตไม่หยุด ตัวกวาด (reward-sweeper.ts) ลบเฉพาะใบรับมอนของห้องที่ปิดแล้ว
//
// ปลอดภัยไว้ก่อน: แถวที่รูปแบบไม่ตรง killRewardRoom ทุกข้อ ไม่ถูกลบเลย
// ใบรับครั้งเดียว (ชุดเริ่มต้น "starter-kit:novice-b:v1" "starter-kit:novice-arms:v1" ทดลองเล่น "playtest-start:<id>:job"
// ห้องทดลอง "novice-lab:<id>:<request>") มี 3 ส่วน จึงไม่ใช่ใบรับมอน · บทสอนและเควสหลักเก็บในตารางของตัวเอง ไม่ใช้ตารางนี้

/** รหัสห้อง Colyseus (nanoid: ตัวอักษร ตัวเลข _ -) */
const ROOM_ID = /^[A-Za-z0-9_-]+$/;
/** ลำดับชีวิตของมอน (spawnSeq) */
const LIFE = /^\d+$/;

/** รหัสรางวัลมอนของห้อง · FieldRoom ใช้ฟังก์ชันนี้ที่เดียว รูปแบบจึงตรงกับตัวกวาดเสมอ */
export function killRewardId(roomId: string, monsterId: string, life: number, playerId: string): string {
  return `${roomId}:${monsterId}:${life}:${playerId}`;
}

/**
 * รหัสห้องของใบรับมอน · ไม่ใช่ใบรับมอน (หรือไม่แน่ใจ) = undefined แถวนั้นไม่ถูกลบ
 * ต้องครบ 4 ส่วนพอดี ส่วนท้ายเป็นผู้เล่นเจ้าของแถว ส่วนที่ 3 เป็นตัวเลข และส่วนแรกเป็นรหัสห้องแบบ Colyseus
 */
export function killRewardRoom(rewardId: string, playerId: string): string | undefined {
  const parts = rewardId.split(":");
  if (parts.length !== 4) return undefined;
  const [roomId, monsterId, life, owner] = parts as [string, string, string, string];
  if (owner !== playerId || !monsterId || !LIFE.test(life) || !ROOM_ID.test(roomId)) return undefined;
  return roomId;
}

// ---------- ห้องที่ยังใช้ใบรับอยู่ (ในโปรเซสนี้) ----------

/** หลังห้องปิด รอเท่านี้ก่อนลบใบรับของห้อง (เผื่องานบันทึกที่ค้างตอนปิดห้อง) · ค่าเทคนิค ไม่ใช่ตัวเลขเกม */
export const ROOM_REWARD_GRACE_MS = 5 * 60_000;

const open = new Set<string>();
const closedAt = new Map<string, number>();
const closeListeners = new Set<(roomId: string) => void>();

/** FieldRoom.onCreate: ก่อนมีรางวัลใดในห้องนี้ */
export function roomOpened(roomId: string): void {
  open.add(roomId);
  closedAt.delete(roomId);
}

/** FieldRoom.onDispose: หลังงานบันทึกที่ค้างของห้องจบ (หรือหมดเวลารอ) */
export function roomClosed(roomId: string, now = Date.now(), graceMs = ROOM_REWARD_GRACE_MS): void {
  open.delete(roomId);
  closedAt.set(roomId, now);
  // ลืมห้องที่ปิดเกินเวลารอนานแล้ว รายการนี้จึงไม่โตตามจำนวนห้องที่เคยเปิด
  for (const [id, at] of closedAt) if (now - at >= graceMs) closedAt.delete(id);
  for (const listener of closeListeners) listener(roomId);
}

/**
 * ใบรับของห้องนี้ยังต้องเก็บไหม: ห้องเปิดอยู่ หรือเพิ่งปิดไม่ถึงเวลารอ
 * ห้องที่โปรเซสนี้ไม่รู้จัก = ห้องของรอบก่อนรีสตาร์ต (รหัสห้องไม่กลับมาอีก) ลบได้
 */
export function roomRewardsInUse(roomId: string, now = Date.now(), graceMs = ROOM_REWARD_GRACE_MS): boolean {
  if (open.has(roomId)) return true;
  const at = closedAt.get(roomId);
  return at !== undefined && now - at < graceMs;
}

/** ฟังเมื่อห้องปิด (ตัวกวาดนัดกวาดหลังเวลารอ) · คืนฟังก์ชันเลิกฟัง */
export function onRoomClosed(listener: (roomId: string) => void): () => void {
  closeListeners.add(listener);
  return () => closeListeners.delete(listener);
}
