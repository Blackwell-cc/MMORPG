# G6.54–55 · หอคอยในเบต้าออนไลน์

20 ธ.ค. 2026 · เจ้าของรับภาพ ขนาด ค่าสู้ ดรอป ราคาและชุดทั้งชุด ให้ใช้ระบบแยกช่องเดิม ข้ามภาพทดลองสวมใส่ เปิดเบต้ารุ่น [acc21468](https://github.com/Blackwell-cc/MMORPG/tree/acc21468) สาขา codex/tower-live ต่อจาก 4c596cd3 คง G16.43 และ G10.51 โค้ดเกมรอหัวหน้า Claude ตรวจรวม main ตามขั้นตอนทีม

- [มอนสเตอร์](../data/Monster/watchtower-v1/levels.md) · [สมุดดรอป](../data/Monster/loot/watchtower-01/) · [ชุดและค่าพื้นฐาน](../data/Monster/loot/watchtower-01/gear.jpg) · [วัตถุดิบ](../data/Monster/loot/watchtower-01/materials.jpg)
- เข้าแมพผ่านบันไดป่า ใช้ UPCLASS_HOLLOWWOOD=1 และ UPCLASS_WEST_FIELDS=1 ทั้งสองฝั่ง เพดาน Lv.27 มอนสเตอร์ 6 ชนิด 19 ระดับ 38 จุดต่อห้อง โอกาสดรอปสุดท้าย 0–1 ชิ้นต่อสิทธิ์ รวมสมุนไพรเดิมสองชนิดใน 36 รายการ อุปกรณ์ 9 ชิ้น Lv.25 ทุกชิ้นสุ่มเกรด 60/25/15 และ 0/1/2 ออปชัน
- สวมแยกศีรษะ ลำตัว ขาและมือ นับมือรวมหนึ่งส่วนในเซ็ตเดียวกัน รัดเกล้าแทนหมวกได้ ขั้น 2 เพิ่มการตีโล่ 2% ขั้น 3 เพิ่มดาเมจ 1.25% ลดดาเมจที่ได้รับ 0.75% ไม่ซ้อนอีกเซ็ต เลือกชุดระดับโบนัสสูงสุด หากเสมอเรียงตามเมเปิลชาด เกล็ดศิลา ยามปีกชาด ไม่มีปุ่มเลือกชุดเสมอในรุ่นนี้
- พริมในเมือง → คราฟต์ → เลื่อนต่อจากสูตรยา หรือค้นหาชื่อชิ้นส่วน 8 สูตรใช้วัตถุดิบปลดล็อกและค่าแรง ให้ของขาว 1 ชิ้น ไม่มีออปชัน มีรหัสรายชิ้น ไม่มีรัดเกล้าหรือระฆังในสูตร ใช้ข้อความ brewPotion และธุรกรรม SQLite เดิม v12 ตรวจระยะ NPC เลขคำขอและหักของกับเงินพร้อมกัน
- [ตัวสร้างข้อมูล](https://github.com/Blackwell-cc/MMORPG/blob/acc21468/tools/sync-tower.mjs) ใช้ต้นฉบับ atlas.png และไอคอนแยกในสมุด G6.55 เรียก node tools/sync-tower.mjs ด้วย pngjs หรือ UPCLASS_PLAYWRIGHT ตามคู่มือสมุด [ชุดทดสอบห้อง](https://github.com/Blackwell-cc/MMORPG/blob/acc21468/packages/server/test/youngleaf/tower.test.ts) และ [สูตรคราฟต์](https://github.com/Blackwell-cc/MMORPG/blob/acc21468/packages/server/test/potion/potion-room.test.ts)

## ตรวจรุ่น

1. Node 24 · npm run typecheck ผ่านทั้งสามแพ็กเกจ ชุดรวมระหว่างพัฒนาพบ 6 ข้อจากจำนวนไอเทมเดิมและทดสอบการโดนตี แก้แล้วทดสอบซ้ำชุดเกี่ยวข้อง 214 ผ่าน 4 ข้ามตอนปิดแมพ จากนั้นเปิดแมพทั้งสองสวิตช์ รัน node --import tsx --test packages/server/test/youngleaf/forest.test.ts packages/server/test/youngleaf/stairs.test.ts packages/server/test/youngleaf/tower.test.ts packages/server/test/potion/potion-room.test.ts ผ่าน 35/35 รวมสี่ข้อที่ข้าม
2. ทดสอบในห้องแยก ตี BREAK เก็บรัดเกล้า สวมใส่ เกิดใหม่ สุ่มเกรด อุปกรณ์ข้ามอาชีพ สูตรคราฟต์ครบแปดสูตร กดซ้ำและขาดของ ไม่สร้างผู้เล่นทดลองในเซฟจริง
3. beta-update build, check, rehearse และ go ผ่าน สลับขณะห้องว่าง สำรองก่อนสลับ beta-20261219-215644.sqlite เซฟโหลดครบ 5 ราย เปิด 9 แผนที่ หน้าเลือกอาชีพเปิดได้จาก HTTPS ตรวจ beta-smoke --no-join และเทียบไบต์ไอคอนใหม่ 34 ภาพพร้อมหน้าเลือกและไฟล์ JS อีก 4 ไฟล์ผ่าน รอ G17.3 สำหรับการเล่นข้ามเครื่อง
4. รอบถัดไปใช้ --old D:/upclass-wt/tower-live --env D:/upclass-beta/gear-786/class.env --set UPCLASS_TUTORIAL=1 --tunnel-metrics 127.0.0.1:20246 กับไดเรกทอรีใหม่ ตรวจ PID และจำนวนผู้เล่นก่อนสลับ เก็บโฟลเดอร์รุ่นออนไลน์และ D:/upclass-wt/beta-sfx8 สำหรับถอยกลับ ห้ามเปลี่ยน checkout ที่กำลังให้บริการ
