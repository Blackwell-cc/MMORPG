# G6.203 · บอสรองค่ายกระโจม

Codex · codex/caravan-mini-concepts จาก main 9250b8293 · รับผิดชอบ previews/caravan-mini/ และบันทึกนี้ · ต่อ G6.163 และ G6.200 (PR #76) เฉพาะตัวเลือกภาพ ไม่จองรหัสเกมหรือเปลี่ยนเซฟ

[ภาพ A B C และแนวคิดสองท่าต่อตัว](../previews/caravan-mini/README.md) · เจ้าของเลือก C แล้ว พัฒนาต่อใน G6.204

## G6.204 · codex/caravan-bell-c ต่อ #76

รับ C · Codex รับผิดชอบ camp-bell กับ bell.* ใน shared/data, server/rooms, persistence JSON เดิม, client/art/world, tools/meadow-mini และ tests ใช้ข้อความและไอเทมเดิม

### ห้องฝึก

รัน `node --import tsx tools/caravan-mini/server.mts` จากรากเกมแล้วเปิด [ห้องส่วนตัว](http://127.0.0.1:5407/) ใช้พอร์ต 2707 และ 5407 เฉพาะเครื่องนี้บน caravan-camp-01 ด้วยตัวละครฝึก Warrior Lv.32 เซฟในหน่วยความจำ เริ่มที่ทุ่งชายผา คลิกกระทิงด้านซ้าย ใช้ WASD เดิน Shift พุ่ง ปุ่มเริ่มใหม่ข้ามรอบรอได้เฉพาะห้องนี้

[ยืนเทียบ Warrior](../previews/caravan-mini/arrival.jpg) · [เตือนครึ่งวง](../previews/caravan-mini/sweep.jpg) · [แนวหิน](../previews/caravan-mini/rift.jpg) · สี่ขาเคลื่อนตามระยะเดิน แยกหัว ลำตัว หางและระฆัง เสียงระฆังตอนกระทืบผ่านระดับเสียงต่อสู้

### ค่าที่ใช้ในโค้ด

กระทิงธาตุดิน Lv.32 · HP 64,800 · โล่ 8,200 · DEF 47 · ความเร็ว 188 · HP กับโล่เพิ่มคนละ 15% สำหรับผู้ร่วมสู้เพิ่มช่วง 12 วินาทีแรก รวมสูงสุด 5 คน ฟื้นโล่ที่ครึ่งหลอดครั้งเดียว ใช้ระบบต้านสถานะ V4 โล่แตก 3 วินาที ดาเมจเพิ่ม 30% ตามบอสรองหอคอย

| ท่า | ก่อนหักเกราะ รวมตัวคูณบอสแล้ว | ระยะ | เวลาเตือน | วิธีหลบ |
|---|---:|---|---:|---|
| โขกหน้าผา | 118 | 195 | 0.93 วิ | ออกด้านข้าง |
| เขากวาดผาแดง | 364 | รัศมี 364 ครึ่งวง | 1.65 วิ | ถอยหรือเดินผ่านไปข้างหลัง |
| กระทืบศิลาสามสาย | 452 | 728 × 156 ต่อแนว | 1.86 วิ | ถอยหลังบอสเมื่ออยู่ชิด หรือหลบระหว่างแนวหินที่ระยะไกล |

ล็อกทิศเมื่อเริ่มง้าง เซิร์ฟเวอร์เช็กทางหลบร่วมทุกแนว นับหนึ่งฮิตแม้แนวซ้อนกัน ไม่ตีผู้สัญจร สุ่ม 5 ลานเมื่อห้องเปิดครั้งแรก เลี่ยงจุดเดิมและให้ความสำคัญกับลานที่ไม่มีคนใกล้ เมื่อปราบเริ่มนับ 60 นาที บันทึกใน oakheart_world.bell แยกจากบอสตัวอื่น

EXP 2,250 / Job 1,125 ก่อนผลต่างเลเวล ใช้เกณฑ์สิทธิ์รางวัลเดิม 3% รวมฮีล จำกัดหนึ่งตัวละครต่อบัญชี อุปกรณ์ถือมือเดิมของค่ายสุ่มรวม 24% ไม่เกิน 1 ชิ้น (4 มือหลักอย่างละ 4% และ 4 มือรองอย่างละ 2%) แยกเสื้อ 0.5% สมบัติ 12% ของสะสม 30% ของขาย 65% และวัตถุดิบ 3 ชิ้น 100% ตามกระทิงผาแดงก่อนปรับผลต่างเลเวล ใช้ระบบสุ่มเกรดเดิม

### ตรวจรวม G6.205 → G17.3

ตั้ง UPCLASS_HOLLOWWOOD, UPCLASS_WEST_FIELDS, UPCLASS_CARAVAN_CAMP เป็น 1 ทั้งสองฝั่ง โดย UPCLASS_CAMP_MINI=0 ปิดบอสรองได้ ห้ามตั้ง UPCLASS_BELL_TRIAL ในเบต้า ทดสอบด้วยคำสั่งด้านล่างพร้อมเปิด UPCLASS_FOREST_QUEEN และ UPCLASS_WINDMILL สำหรับแมพข้างเคียง

```sh
npm run typecheck
node --import tsx --test --test-concurrency=2 packages/server/test/rooms/bastion.test.ts packages/server/test/rooms/hidden-boss.test.ts packages/server/test/rooms/boss-healer.test.ts packages/server/test/rooms/survey-places.test.ts packages/client/test/auto-boss.test.ts packages/client/test/item-source-text.test.ts packages/client/test/monster-panel.test.ts packages/client/test/soft-target.test.ts packages/server/test/rooms/boss-control.test.ts packages/server/test/rooms/bell-bison.test.ts
node --import tsx --test --test-name-pattern="camp-bell|locks the bell|ทุกแมพที่เปิด" packages/server/test/rooms/boss-stun.test.ts packages/server/test/rooms/boss-auto.test.ts packages/server/test/rooms/boss-stray.test.ts
```

ตรวจ Chrome ที่ 1440×850 แล้ว Warrior ทดสอบ HP 420 รับกวาดเหลือ 154 อีกรอบถอยพ้นกวาดก่อนโดนหินเหลือ 90 ระบบ AUTO และฮีลตรวจด้วยห้องเซิร์ฟเวอร์ทดสอบ ยังไม่ได้ทดสอบปาร์ตี้คนจริงหรือเปิดออนไลน์ รอรวมหลัง #73 และ #76
