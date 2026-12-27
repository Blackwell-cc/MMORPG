# G9.95–96 ศาลาม่านเงา E-03

เจ้าของรับภาพและสั่งสร้างจริง อัปเกมออนไลน์ · codex/shadowveil-pavilion จาก main c1748034 รวมงานลานผาอัคนีที่รับแล้ว

[ภาพที่เลือก](../art/final/shadowveil-pavilion/selected.png) · [ผังจากเกม](../previews/shadowveil-pavilion/overview.jpg) · [ชิ้นภาพ](../previews/shadowveil-pavilion/pieces.png) · [World Map V6](../art/final/shadowveil-pavilion/world.webp)

- ขนาด 8,960 × 5,040 หน่วย อ้างอิงพื้นที่ E-03 ใหญ่กว่า E-05 ประมาณ 31% · พื้น 70 แผ่น, 1,643 placements, 24 ชิ้นใช้ในผังจริงและ 1 ชิ้นทางเชื่อมแอ่งเกลือ
- ศาลา กระจกหินดำ เหมยเงาโบราณ ซากศาลา ธารน้ำ และผาผลึกเป็นชิ้นใหม่จาก Image Gen ผสมภาพสน หิน โคมและเหมยจากแมปเดิม
- ธาตุความมืด พื้นเปลี่ยนจากสีเย็นของแอ่งเกลือทางใต้สู่ดินม่วงเทา ป่าสนธยาและศาลาทางเหนือ ขอบชนแยกจากยอดไม้และวัตถุสูง
- คู่ประตู frost-south ของศาลาม่านเงา (4630,4874) ↔ shadow-north ของแอ่งเกลือ (4051,270) เส้นทางสัดส่วนแนว x ประมาณ 51.7% ของความกว้างทั้งคู่ ทางเหนือเดิมของแอ่งเกลือจะมีโคมสองต้นและทางเดินเมื่อเปิดทั้งสองแมป
- ถนนสำรองเหนือ ตะวันตก ตะวันออกของศาลาม่านเงาเดินได้ แต่ยังไม่มีปลายทาง ทั้งสามมีภาพทางเดินธรรมชาติ ไม่มีรั้วปิด
- หมอกสีม่วงบางเฉพาะพื้นที่แลนด์มาร์ค ละอองแสงและพลังมืดบริเวณกระจก ศาลา และผาผลึก หยุดเมื่อใช้การลดการเคลื่อนไหว ไม่มีระบบดาเมจพื้นใหม่ ข้อเสนอป้ายแนะนำ 39–44 ยังรอกำหนดมอนสเตอร์จริง
- World Map V6 ใช้ V5 เป็นฐาน เพิ่ม E-03 และรักษาขอบเขตเดิม ใช้ mask เก็บบริเวณรอยต่อ
- UPCLASS_SHADOWVEIL_PAVILION เปิดได้เมื่อ UPCLASS_FROSTGLASS_BASIN พร้อมทางเดิมครบ ไม่มี DB migration หรือรหัสมอน/ไอเทมใหม่

## ผลตรวจในเครื่อง

Typecheck, build และ 52 ข้อทดสอบผ่าน ตรวจไฟล์ runtime 97 ไฟล์ ชิ้นโปร่งใส 25 ชิ้นผ่าน asset_report พื้นที่เดินได้ 73.76% ตรวจ 462 เส้นทางบนแผนที่โลก 134 เส้นทางจากจุดมาถึงไปประตูอื่น และ 90 คู่ภายในศาลาม่านเงาผ่าน

```powershell
npm.cmd run typecheck
node --import tsx previews/shadowveil-pavilion/check.mjs
node --import tsx previews/shadowveil-pavilion/routes.mjs
node --import tsx previews/shadowveil-pavilion/routes.mjs --locked
```

สร้างชิ้นภาพซ้ำตาม sprites.py → terrain.mjs → compose.mjs → atlas.mjs → install.mjs กำหนด PLAYWRIGHT_DIR และ CHROME_PATH ตามเครื่อง มี play.mjs ทดสอบ Chrome บนเซฟแยก

## ปรับพื้น 27 ธ.ค. 2026
พื้นล่าสุดและขั้นสร้างซ้ำดู [G9.108](shadowveil-ground-detail.md) โดยใช้ terrain.mjs และ publish.mjs จาก previews/shadowveil-ground-detail หลังจากสร้างวัตถุเดิม
