# ผู้พิทักษ์ชายสน Lv.45 · G6.104 / G7.15 / G7.86

เจ้าของเลือกครบห้าอาชีพและสั่งผลิตจริง ใช้ภาพต้นฉบับที่รับเป็นเรฟของสองแผ่นคอมโพเนนต์ใน `sources/` แยกไอคอน 25 ภาพ 256×256, ชิ้นส่วนยึดข้อ 40 ภาพ และ atlas ชุดสวม 10 แผ่น 512×512 ใน `packages/client/public/art/plum-ridge/worn/` โครงชายหญิงและจังหวะท่าเดิมของเกมใช้ร่วมกัน

![สวมจริง](worn-review.jpg)
![ไอคอน](items-review.jpg)

- ผลตรวจภาพจริง 380 ชุดใน [fit-checks.json](fit-checks.json) รวมสวมแยก ถอด และสลับระหว่างชุดทุกอาชีพทั้งชายหญิง
- สร้างซ้ำ `py coord/plum-ridge-monster-review/v3/production/equipment/pack-gear.py` จาก root
- ตรวจภาพ `node coord/plum-ridge-monster-review/v3/production/equipment/verify.cjs` โดยตั้ง UPCLASS_PLAYWRIGHT เป็นตำแหน่ง Playwright ในเครื่อง
- ตรวจเซิร์ฟเวอร์ `node --import tsx --test packages/server/test/equipment/plum-45.test.ts packages/server/test/rooms/plum-monsters.test.mjs`
- เจ้าของปรับ 31 ธ.ค. ให้ดรอป Warrior เท่านั้น โอกาสดรอปรวม 0.24% ต่อมอนในเนินเหมยชายสน (2 ชิ้นต่อชนิด ชิ้นละ 0.12%) แจกเกรดจากกติกาเดิม ไม่มี schema หรือ protocol ใหม่ ชุดสวมใช้ UID เดิมของระบบ
