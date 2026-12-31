// (G11.104 แชมป์ 31 ธ.ค. 2026) บอกระบบชวนเพื่อนว่าตัวละครเพิ่งเปลี่ยนอาชีพแรก (บันทึกลงเซฟแล้ว)
// คนฟังต้องทำซ้ำได้ · ไม่มีคนฟัง (เกมที่ไม่มีบัญชี) = ไม่ทำอะไร · คนฟังล้มก็ไม่กระทบการเปลี่ยนอาชีพ
let listener: ((playerId: string) => void) | undefined;

export function onFirstClassChanged(fn: ((playerId: string) => void) | undefined): void {
  listener = fn;
}

export function firstClassChanged(playerId: string): void {
  try {
    listener?.(playerId);
  } catch (err) {
    console.error("[redeem] class change listener failed", err);
  }
}
