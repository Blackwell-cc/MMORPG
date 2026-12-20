# G6.59 · ค่ายกระโจมในเบต้า 20 ธ.ค. 2026

เจ้าของรับภาพ V2 ขนาด ค่าสู้ [ตารางดรอปและเซ็ตขบวนล้อทอง](../data/Monster/loot/caravan-camp-01/) และสั่งนำขึ้นออนไลน์โดยไม่จำลองภาพสวม

- เปิดจริงด้วย [930108e1](https://github.com/Blackwell-cc/MMORPG/commit/930108e1) ใน `codex/camp-live` ต่อจาก d4c207ca ตามรุ่นที่กำลังให้บริการก่อนสลับ เก็บสาขานี้ไว้ให้หัวหน้าตรวจรวมโค้ดกับ main การรวมเอกสารครั้งนี้ไม่ได้เปลี่ยนโค้ดเกมบน main
- จากหมู่บ้านออกด่านเกวียนข้างคอกม้าทางใต้ [หกชนิด](../data/Monster/caravan-camp-v1/levels.md) Lv.26–32 รวม 19 แบบตามเลเวล 38 จุดเกิด เพดาน Base Lv.32 เมื่อเปิดค่าย ต้องการ EXP ต่อขั้นตั้งแต่ Lv.27 เท่ากับ 4150 / 4450 / 4760 / 5080 / 5410
- 36 รายการรวมสมุนไพรเดิม 2 ชนิด 34 ไอคอนใหม่ 8 สูตรคราฟต์ที่พริม เซิร์ฟเวอร์สุ่มเมื่อได้อุปกรณ์ Lv.30 ทั้ง 9 แบบ เกรดเทา/เขียว/ฟ้า 60/25/15% มี 0/1/2 ออปชัน เซฟรายชิ้น โครงข้อมูล v12 เดิม
- หัว เสื้อและกางเกงเปลี่ยนได้แยกชิ้น ใช้ท่าถือเดิมตามอาชีพ อาวุธกับมือรองรวมเป็นหนึ่งส่วนสำหรับนับเซ็ต หัวพิเศษใช้แทนผ้าคาดได้ 2 ส่วน HP +15 MP +10 ครบ 3 ส่วนเพิ่มดาเมจและการลดเกราะโล่ฝ่ายตรงข้ามอย่างละ 1.5% ใช้เพดานออปชันรวมและกติกาเซ็ตเดียวเดิม

## วิธีตรวจ

ใช้ checkout แยกของ 930108e1 และ Node 24 ติดตั้งด้วย npm ci เปิด UPCLASS_HOLLOWWOOD, UPCLASS_WEST_FIELDS, UPCLASS_CARAVAN_CAMP เป็น 1 สำหรับทดสอบห้องแยก ไม่ใช้ที่อยู่เซฟจริงกับชุดทดสอบ

```powershell
npm run typecheck
node data/Monster/loot/caravan-camp-01/test.mjs
node --import tsx --test --test-concurrency=2 packages/client/test/camp-look.test.ts packages/client/test/equipment-icons.test.ts packages/client/test/hand-class.test.ts packages/shared/test/rules/equipment-data.test.ts packages/shared/test/rules/item-grades.test.ts packages/server/test/youngleaf/camp.test.ts packages/server/test/youngleaf/forest.test.ts packages/server/test/youngleaf/tower.test.ts packages/server/test/youngleaf/stairs.test.ts packages/server/test/potion/potion-room.test.ts packages/server/test/rooms/slime-drops.test.ts
```

ตรวจชนิดข้อมูลผ่าน ทดสอบเฉพาะส่วน 54/54 รวมเปิดสวิตช์คลาสและบทสอน ห้องแยกทดสอบฆ่า ทำลายโล่ เก็บ สวม เกิดใหม่ เซฟ SQLite และคราฟต์ การทดสอบรวมก่อนแก้จำนวนไอคอนและมือพบ 3 ข้อ ทั้งสองข้อเรื่องจำนวนผ่านเมื่อตรวจซ้ำ เหลือ G5.72 เดิม ระยะกระแทกโล่ใส่ด้วงพุ่งใน youngleaf-room.test.ts ไม่ได้แก้ในรอบนี้

## ส่งต่อเบต้า

ใช้ tools/beta-update.mjs build, check, rehearse, go พร้อมสำรองก่อนสลับเมื่อผู้เล่นเป็นศูนย์ ซ้อมทั้งเปิดและถอยรุ่นกับสำเนาแล้ว โฟลเดอร์ที่ให้บริการหลังสลับ D:/upclass-wt/camp-live พอร์ต 8096 คงสวิตช์จาก gear-786/class.env และ UPCLASS_TUTORIAL=1 เดิม รุ่นก่อนอยู่ D:/upclass-wt/warrior-shield-live ชุดสำรอง beta-20261220-003309.sqlite เซฟโหลดได้ครบ 6 รายการ ก่อนอัปเดตครั้งต่อไปตรวจรุ่นจริงอีกครั้ง ห้ามเปลี่ยน checkout ที่กำลังให้บริการ

ตรวจลิงก์ภายนอกด้วย beta:smoke --no-join หน้าเกมและ /health ตรงรุ่น เปิด 9 แผนที่ เทียบไฟล์สาธารณะตรงต้นฉบับ 37 ไฟล์ (ไอคอน 34 แผ่นภาพมอนสเตอร์ 1 และ JavaScript 2) ไม่ใช้รหัสเชิญหรือสร้างบัญชีทดสอบบนเซฟจริง

งานต่อ G9.40 และ G17.3 ให้ลองเดินจากหมู่บ้าน ฟาร์มข้ามเลเวล 29–30 เปลี่ยนชิ้นเดียวกับชุดก่อนหน้า ตรวจโบนัสและเซฟเมื่อเข้าใหม่ทั้งสามอาชีพบนเครื่องผู้เล่นจริง หลังรวมโค้ดครั้งถัดไปตรวจให้ครบอีกครั้ง
