// (G17.56 แชมป์ 30 ธ.ค. 2026) หลังสำรองเซฟ ก่อนปิดเซิร์ฟเวอร์เดิม: ถาม /health อีกครั้งว่ายังปิดได้ไหม
// ไม่ได้คำตอบ = ถามซ้ำได้หนึ่งครั้ง · แยกข้อความ "ไม่ตอบ" "คนละรุ่น" และ "มีผู้เล่น" ออกจากกัน
export async function stillSafeToClose(ask, { version, playersOk = false, tries = 2 }) {
  let live = null;
  for (let i = 0; i < tries && !live; i++) live = await ask();
  let problem = "";
  if (!live) problem = `เซิร์ฟเวอร์เดิมไม่ตอบ /health หลังสำรอง (ถาม ${tries} ครั้ง) ไม่อัปเดต`;
  else if (live.version !== version) problem = `หลังสำรองเจอรุ่น ${live.version} ไม่ใช่ ${version} ไม่อัปเดต`;
  else if (live.players !== 0 && !playersOk) problem = `มีผู้เล่นเข้ามาระหว่างสำรอง (${live.players}) ไม่อัปเดต`;
  return { live, problem };
}
