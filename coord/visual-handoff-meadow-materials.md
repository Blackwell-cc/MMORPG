# G7.70 · วัตถุดิบทุ่งใบอ่อน

19 ธ.ค. 2026 เจ้าของรับภาพเศษกระดองหิน เปลือกลูกโอ๊ก เศษผ้าเก่า ทั้งสามชิ้นจาก G7.43 และ G7.69

Codex จอง codex/meadow-material-art สำหรับ art/final/meadow-materials/ จากต้นฉบับ art/proposals/meadow-materials/ ฐาน 39e0e462 และ codex/meadow-material-icons สำหรับ tools/sync-visual-youngleaf.mjs ตารางภาพและไฟล์ PNG ของไคลเอนต์ youngleaf การทดสอบ youngleaf-icons และ previews/meadow-drop-audit/ ตาม G7-c14 ไม่มีรหัสใหม่ พอร์ตถาวร หรือฐานข้อมูลรุ่นใหม่

## ผลส่งตรวจทีมเกม

ต้นฉบับที่รับและ [ไฟล์เกม 256 × 256](../art/final/meadow-materials/manifest.json) ใน 03f39666 รวม main แล้วที่ a6ec9a6b โค้ดไคลเอนต์ cd9cbcae อยู่ใน codex/meadow-material-icons รอหัวหน้า Claude ตรวจและรวมตามขั้นตอนทีม ยังไม่ได้เผยแพร่เบต้า

- เศษกระดองหิน ใช้ shell-shard.png จากปูหินลำธาร
- เปลือกลูกโอ๊ก ใช้ acorn-husk.png จากด้วงลูกโอ๊ก
- เศษผ้าเก่า ใช้ old-cloth.png จากกอบลินฝึกหัด

อัปเดตเครื่องมือคัดภาพและ SOURCE.json ถอดป้าย SVG ออกจากชุดเกม ตรวจไฟล์เกมตรงกับภาพที่รับทั้งสามชิ้น การสลับภาพไม่มีผลต่อรหัส ไอเทมในกระเป๋าเดิม ราคา หรือโอกาสดรอป

[ภาพตรวจ](../previews/meadow-drop-audit/review.png) ใช้ไฟล์จากตัวเลือกภาพของเกมสำหรับพื้น กระเป๋า และร้านที่ขนาดสาธิต ไม่ใช่ภาพจับจากห้องออนไลน์ ตอนนี้ 33 รหัสที่มีจริงในเกมมี PNG ครบ คทา ตำรา และธนูในชุดทดลองยังรอ G7.65 ตามเดิม

## วิธีตรวจ

ใช้ Node หลัง npm ci ตั้ง UPCLASS_PLAYWRIGHT ถ้า Playwright ติดตั้งนอกโปรเจกต์

```sh
node tools/sync-visual-youngleaf.mjs --check
node --import tsx --test packages/client/test/youngleaf-icons.test.ts packages/client/test/equipment-icons.test.ts
node --import tsx previews/meadow-drop-audit/audit.mts
node previews/meadow-drop-audit/check.mjs
npm run typecheck -w @upclass/client
npm run build -w @upclass/client
node coord/check-task-board.mjs
```

ผ่าน 7 เทสต์ ภาพหน้าเทียบใน Chrome ที่ 1160, 810 และ 390 พิกเซล ตรวจไฟล์ PNG ในผล build ตรงกับ art/final ทั้งสามไฟล์ หลังรวมสาขาให้ตรวจซ้ำในเกม G7.11 เดินเก็บของจากปู ด้วง และกอบลิน ดูไอคอนบนพื้น ช่องกระเป๋าและหน้าขายที่ร้านรับซื้อ แล้วปิด G7-c14 และ G7.70
