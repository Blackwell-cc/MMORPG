# G7.97 · ปรับรอยต่อชุดผสม

เจ้าของรับแนวทางและให้ทำภาพทดลอง 2–3 ชุดก่อนลงเกม · codex/mixed-clothing-797 จาก main 2a8c31a7 และฐานอุปกรณ์เบต้า 08c4e705 · จองเฉพาะ outfit03.mjs, hollowwood-fit.ts, outfit-layers.ts, ไอคอน Novice และภาพตรวจใน coord/mixed-clothing-797/ · ไม่มีการเปลี่ยนเซฟหรือข้อมูลไอเทม

## ภาพทดลอง R1 รอตรวจ

![สามชุดผสม ก่อนและหลัง](comparison.png)

| ตัวอย่าง | เสื้อ | กางเกง | สิ่งที่แก้ |
|---|---|---|---|
| Warrior | cc-coat Lv.30 | fs-slate-legs Lv.20 | คอในผ้าพันและแขนต่อเนื่อง ลดความกว้างขา |
| Mage | wt-coat Lv.25 | hw-silk-knot Lv.15 | เติมคอในปก ให้แขนเสื้อยาวตามไอคอน ลดรอยต่อและขนาดต้นขา |
| Mage | wb-coat Lv.35 | bottom.traveler-pants Lv.5 | คอใต้ปกขนสัตว์ แขนและเอวเสื้อผสม |

| กางเกง Novice เดิม | ไอคอน R1 |
|---|---|
| ![ก่อน](icon-before.png) | ![หลัง](icon-after.png) |

ใช้ภาพ pelvis และ thigh ที่เจ้าของเคยรับ ประกอบไอคอนใหม่และตัดรองเท้าออกจากภาพอุปกรณ์ รหัส bottom.novice-b-pants เป็นของเริ่มต้นเดิม

รอบนี้ใช้โครงจริงจาก MageArt และ Warrior portrait ผ่าน Vite ในเครื่อง ภาพนิ่งเดียวกันทั้งก่อนและหลัง ภาพไม่ได้มาจาก Image Gen · ตรวจ TypeScript ฝั่ง client ผ่าน ผลภาพและการสวม 3 ตัวอย่างรอเจ้าของรับ งานที่เหลือคือทดสอบคู่เสื้อกางเกงอื่น ทุกอาชีพ สีผิว ทิศและการเคลื่อนไหวที่จำเป็น ก่อนเปิดออนไลน์ตามที่เจ้าของอนุมัติ

โค้ด [c6989dae](https://github.com/Blackwell-cc/MMORPG/commit/c6989dae8ce0b0f58cba2f10a8cc117a51967af6) สาขา codex/mixed-clothing-797 ใช้โค้ดจาก main และฐานอุปกรณ์ที่ขึ้นเบต้า · ไม่เปลี่ยนสเตตัส ไอเทมดรอป เซฟหรือออนไลน์ · รอตรวจรวมโดยหัวหน้า Claude · G7.15 G7.86 G7.11 G17.3

วิธีสร้างภาพ ใช้ Vite ของ client พอร์ต 18217 และ node tools/e2e/mixed-clothing-review.mjs <โฟลเดอร์ผล> after; ภาพไอคอนประกอบจาก assets ใน tools/e2e/novice-pants-icon-review.mjs
