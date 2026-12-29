# G6.4 · อสูรโพรงไม้บรรพกาล

G6.4 รับภาพ V2 แล้ว Codex จอง codex/guardian-runtime สำหรับ guardian-* ใน shared data/rules เซ็ต อุปกรณ์ ดรอป เวิร์กช็อป ฝั่ง client art/world, ui, logic สวมใส่และไอคอน ฝั่ง server rooms บอสป่าและรางวัล ตรวจร่วมกับโครง Cleric G5.122 ใน worktree แยก ไม่แก้สาขา Cleric ไม่เพิ่มข้อความหรือ NPC

Codex จอง codex/hollow-boss-fit-v2 เฉพาะภาพนิ่งแก้โล่ มีดคู่ และเพิ่ม Cleric ใน previews/hollowwood-guardian-fit/ บันทึกนี้และสถานะในกระดาน G6.4 ไม่แก้ไฟล์ทีม G5.122 หรือเกมจริง

เจ้าของรับไอคอน รางวัลและโบนัสแล้ว · Codex จอง codex/hollow-boss-fit-v1 ภาพนิ่งใน previews/hollowwood-guardian-fit/ บันทึกนี้และสถานะในเอกสารบอส รางวัล และกระดาน G6.4 ไม่แตะเกมหรือเซฟ

เจ้าของรับบอร์ด 8 ช่วงแล้ว · Codex จอง G6.4 สาขา codex/hollow-boss-loot-v1 เฉพาะข้อเสนอดรอปและภาพใน previews/hollowwood-loot/ บันทึกนี้กับ task-board.md ยังไม่จองรหัสจริง ไม่เปลี่ยนเซฟหรือเกมออนไลน์

เจ้าของรับแบบ A ขนาด 240% ค่าสู้ ท่า และกติกาเกิดในรอบแรกแล้ว · Codex จอง `codex/hollow-boss-board-v1` เฉพาะบอร์ดใน `previews/hollowwood-boss/` สถานะใน `data/Monster/bosses/hollowwood-01/` เอกสารนี้และแถว G6.4 ยังไม่เปิดบอสในเกม

30 ธ.ค. 2026 · Codex จอง `codex/hollow-boss-design-01` สำหรับข้อเสนอบาลานซ์ใน `data/Monster/bosses/hollowwood-01/` บันทึกนี้ และแถว G6.4 ในกระดานงาน ไม่เปลี่ยนข้อมูลเกม เซฟ หรือระบบออนไลน์

Codex · สาขา `codex/hollow-boss-size-a` · เฉพาะภาพนิ่งใน `data/Monster/bosses/hollowwood-01/` บันทึกนี้และกระดานงาน

เจ้าของเลือก [แบบ A](../data/Monster/bosses/hollowwood-01/approved-A.png) สำหรับป่าโพรงไม้ เก็บ [ภาพแยกพื้นหลังด้วย Image Gen](../data/Monster/bosses/hollowwood-01/boss.png) สำหรับเทียบขนาดแล้ว ยังรอเลือกสัดส่วน ไม่ได้เปิดบอสบนเซิร์ฟเวอร์

![ความสูง 160%, 200% และ 240% ของ Warrior](../data/Monster/bosses/hollowwood-01/compare.png)

### วิธีเทียบ

- ใช้แผนที่ HOLLOWWOOD_01 กับภาพจาก packages/client/public/art/hollowwood รุ่น b0546cbe วาดพื้น เงา และวัตถุตามลำดับความลึก ตอยักษ์ rings อยู่จุด (2500, 1910)
- วาง Warrior ที่ (2500, 2140) และบอสที่ (2780, 2140) ตรวจ isBlocked ผ่านที่รัศมี 22 และ 60 ตามลำดับ รัศมีนี้ใช้ตรวจตำแหน่งภาพเท่านั้น
- ใช้ RigState และ UNIT ของเกม ท่ายืนหันขวา ชุดประจำอาชีพ ดาบและโล่ เทียบกรอบพิกเซลทึบที่ alpha มากกว่า 64 โดยไม่นับเงา Warrior สูง 125.5 หน่วยโลก สัดส่วนบอสที่เสนอ 160%, 200%, 240% เท่ากับ 200.8, 251 และ 301.2 หน่วยโลก
- [ภาพเต็มที่เสนอ 200%](../data/Monster/bosses/hollowwood-01/scene-200.png) ใช้กรอบกล้อง (1840, 1280) ขนาด 1500 × 1000 หน่วย ภาพเทียบด้านบนขยายบริเวณเดียวกันทั้งสามช่อง

### บาลานซ์และบอร์ดท่าที่รับแล้ว

เจ้าของรับ [240% ในภาพ 03](../data/Monster/bosses/hollowwood-01/scene-240.png) และ [สเตตัส สกิล และการสุ่มเกิด](../data/Monster/bosses/hollowwood-01/README.md) แล้ว [บอร์ด 8 ช่วง](../previews/hollowwood-boss/README.md) ใช้จุดสู้ทางขวาของภาพ 160 หน่วยเพื่อให้มีพื้นที่หลบ เจ้าของรับภาพเคลื่อนไหวแล้ว รับ[รางวัล Lv.25](../previews/hollowwood-loot/README.md) แล้ว [ภาพสวมใส่ V2 แก้โล่ มีดคู่ และเพิ่ม Cleric รวม 5 อาชีพ](../previews/hollowwood-guardian-fit/README.md) รอตรวจ ยังไม่เชื่อมเกม
