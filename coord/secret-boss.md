# G6.192 · บอสรองบันไดป่าและรอบเกิด

Codex · codex/stairs-mini-a · ต่อ G6.179 · shared/data, server/rooms, sqlite-backend, client/vite และ tests ใช้ stairs-twinpine และข้อความเดิม เก็บเวลาบอสรองแยกใน JSON เดิม ไม่มีไอเทมใหม่

เจ้าของรับ [กระรอกสนเพลิงสองหางและห้องฝึก](stairs-mini.md) แล้ว ไฟล์ภาพและท่าบน client ใช้ต้นฉบับ A เดียวกัน ทดสอบ local แล้ว รอรวมและปล่อยพร้อมทีม G17.3

## กติกาเกม

- เปิดตามห้องบันไดป่า เมื่อต้องการปิดเฉพาะบอสรองให้ตั้ง `UPCLASS_STAIRS_MINI=0` ทั้งตอนสร้าง client และตอนเริ่ม server ห้ามเปิด `UPCLASS_TWINPINE_TRIAL` ในเบต้า
- ตัว x2 เป็นดาเมจจากบอสทุ่งทั้ง 7 ตัว รวมตีปกติและแต่ละจังหวะของสกิล เซิร์ฟเวอร์คูณครั้งเดียวเมื่อโจมตีโดน ก่อนหักการป้องกันและโล่ สถานะ หลบ และผู้ร่วมสู้ใช้กติกาเดิม กระรอกกรงเล็บ 64 สะบัดหาง 182/204 ระเบิดลูกสน 206/234 ระวังสายเลือดน้อยล้มในฮิตเดียวเมื่อยืนรับสกิลบอสใหญ่
- อัศวินใบบัว แตนหอกปีกแก้ว และกระรอกสนเพลิงสองหาง มีนาฬิกาของตัวเองและมีชีวิตครั้งละตัวต่อโลก เมื่อปราบครบ 3,600,000 ms จึงสุ่ม 1 จาก 5 จุดของแมพ ตัดจุดล่าสุดก่อนสุ่ม เลือกจุดห่างผู้เล่นในห้องเกิน 800 หน่วยก่อน ถ้าทุกจุดมีคนจะยังเกิด ไม่มีห้องเปิดให้ตรวจเมื่อเปิดห้องครั้งหน้า ไม่ย้ายตัวที่ยังมีชีวิต ไม่มีข้อความเฉลยทางเข้า
- SQLite บันทึก visit.site, lastSite และ next แยก lotus, glasswing, twinpine ใน oakheart_world เดิม คงเวลารอและตัวที่ยังอยู่ เซฟก่อนเปลี่ยนที่เก็บอยู่ที่ site 0 จะย้ายไปจุดซ่อนแรกของแมพเมื่อโหลด ห้ามสลับกลับ build เก่าที่อ่านได้เฉพาะ site 0 โดยไม่จัดการดัชนีจุดเกิดก่อน
- บอสใหญ่คงเงื่อนไขสุ่มและลานเดิม ราชินีใช้สวิตช์เดิม ของกระรอกใช้ตาราง PINE_LOOT และ rollMiniLoot สุ่มของถือมือจากชุดเดียวสูงสุด 1 ชิ้น ของอื่นแยกสุ่มตามส่วนต่างเลเวล จ่าย EXP และดรอปส่วนตัวตามการมีส่วนร่วม

## วิธีตรวจ

เปิด `UPCLASS_HOLLOWWOOD=1` และ `UPCLASS_WEST_FIELDS=1` และ `UPCLASS_FOREST_QUEEN=1` ในระบบทดสอบ แล้วรัน `npm run typecheck`, `npm run build --workspace=@upclass/client` และ

```sh
node --import tsx --test --test-concurrency=3 packages/server/test/rooms/twinpine.test.ts packages/server/test/rooms/glasswing.test.ts packages/server/test/rooms/dewdrop.test.ts packages/server/test/rooms/boss*.test.ts packages/server/test/rooms/oakheart*.test.ts packages/client/test/auto-boss.test.ts packages/client/test/item-source-text.test.ts packages/server/test/rooms/hidden-boss.test.ts packages/client/test/bag-v88.test.ts packages/server/test/rooms/survey-places.test.ts packages/client/test/monster-panel.test.ts packages/client/test/soft-target.test.ts
```

- G6.194 ตรวจ AUTO ในการต่อสู้จริงกับกลุ่มที่เจออสูรโพรงไม้ เริ่มผู้ทดสอบที่ HP 40% ให้มีจังหวะใช้ยาก่อนอาจล้มในครั้งเดียว ยังตรวจการโจมตีครบทุกท่า
- G6.195 ตรวจพื้นที่ต่อสู้ทั้ง 15 จุด ห่างประตู ลานบอสใหญ่ และจุดสำรวจเควส มีทางเดินถึงและไม่อยู่ใต้พุ่มไม้
- G6.196 ตรวจสตันด้วย Warrior 0/1/2 คนที่ใช้โล่กระแทกในแต่ละลานเดิม เปรียบเทียบเวลาติดสตันและจำนวนท่าที่ออกจริง
- G6.197 ทดสอบฮีลอัตโนมัติทั้ง 15 จุด เริ่มวัดเมื่อทั้งคู่โจมตีแล้วและยังเปิด AUTO เพื่อไม่ให้ห้องฝึกปิดการเปิด AUTO ซ้ำระหว่างชุบ
- G17.3 หลังรวมให้ตรวจคนละบัญชีในแมพเดียวกันและตรวจรอบเกิดหลังอัปเดตตามคิวทีม
- G6.193 [ตัวเลือกบอสรองหอคอย](../previews/watchtower-mini/) รอเลือก A B C ยังไม่เปิดในเกม
