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

## ตรวจเล่นจริงและเปิดเบต้า 21 ธ.ค. 2026

ทดสอบ Chrome บนเซฟแยก เดินจากทุ่งใบอ่อนผ่าน 6 ประตูถึงศาลาม่านเงา เดินไปศาลา กระจก ซากศาลา ตรวจละอองพลังมืดหลายเฟรม และย้อนผ่านแอ่งเกลือเหมันต์แล้วกลับได้ทั้งสองฝั่ง พิกัดและชื่อแมปตรง ไม่มี client error

[World Map](../previews/shadowveil-pavilion/atlas.jpg) · [ทางใต้](../previews/shadowveil-pavilion/south.jpg) · [ศาลา](../previews/shadowveil-pavilion/pavilion.jpg) · [กระจก](../previews/shadowveil-pavilion/mirror.jpg) · [ซากศาลา](../previews/shadowveil-pavilion/ruins.jpg) · [ประตูฝั่งแอ่งเกลือ](../previews/shadowveil-pavilion/frost.jpg) · [กลับเข้าศาลา](../previews/shadowveil-pavilion/return.jpg)

รุ่นออนไลน์ [8cffdabf](https://github.com/Blackwell-cc/MMORPG/commit/8cffdabf) บน codex/shadowveil-live จากเบต้า 66bc7db5 ใช้เฉพาะงานแมปจาก [c0efd070](https://github.com/Blackwell-cc/MMORPG/commit/c0efd070) รักษาแผนที่และคุณสมบัติรุ่นเดิมรวมเพดานเลเวล

- ซ้อมรุ่นใหม่และ rollback ด้วยสำเนาเซฟ v13 ผ่าน โหลด 13 ตัวละครทั้งสองรุ่น
- สำรองก่อนสลับจริง D:/upclass-beta/gear-786/backups/beta-20261221-143051.sqlite
- เปิด 15 แมป หน้าเข้าเกม smoke 9/9 เซฟจริง v13 โหลดครบ 13 ตัวละคร
- จากลิงก์เบต้าเดิม /health ตอบรุ่น 8cffdabf พร้อมชื่อศาลาม่านเงา ตรวจ HTTP 200 สำหรับ World Map V6, ไฟล์ศาลาและถนนประตูฝั่งแอ่งเกลือ ขนาดไฟล์ตรงกับ build
- ทดสอบการเดินและเอฟเฟกต์ใช้เซฟแยก การลองสองผู้เล่นในศาลาม่านเงาบนเบต้าจริงรอเจ้าของกับเพื่อน

prototypePlayable=true, onlineVerified=true, deployed=true สำหรับรุ่นเบต้า 8cffdabf · รอ Claude Code ตรวจรวม main
