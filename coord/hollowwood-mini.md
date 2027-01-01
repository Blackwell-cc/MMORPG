# G6.174 · แตนหอกปีกแก้ว B

1 ม.ค. 2027 · codex/hollowwood-mini-b · เจ้าของรับแบบ B และทดลองเล่นผ่านแล้ว · เปิดในโค้ดเกมที่ส่งตรวจตาม G6.176 ด้านล่าง · ยังไม่สลับเซิร์ฟเวอร์ออนไลน์

[ต้นฉบับ](../previews/hollowwood-mini/options.png) · [ประตู](../previews/hollowwood-mini/field-gate.jpg) · [ปีกผ่าลม](../previews/hollowwood-mini/field-cross.jpg) · [พุ่งครั้งแรก](../previews/hollowwood-mini/field-lance.jpg) · [ย้อนศร](../previews/hollowwood-mini/field-return.jpg)

## วิธีลองห้องส่วนตัว

รัน `node --import tsx tools/hollowwood-mini/server.mts` ที่รากคลังหลังติดตั้ง dependency แล้วเข้า [ห้องฝึก](http://127.0.0.1:5402/) ตัวเกมใช้พอร์ต 2702 ผูกเฉพาะ 127.0.0.1 ใช้ FieldRoom ของป่าโพรงไม้ ชุดข้อมูลชั่วคราวพร้อม Warrior เลเวล 15 และยาปุ่ม 7–8 เริ่มที่ (7170,2160) บอสอยู่ทางซ้ายบน (6915,2095) คลิกตัวบอสเพื่อเริ่มโจมตี WASD เดิน Shift พุ่ง 1–3 ใช้สกิล กดเริ่มใหม่เพื่อรีเซ็ตตัวฝึกและบอส

## ค่าที่รับจากห้องทดลอง

- ธาตุลม Lv.15 HP 21,600 โล่ 2,450 DEF 22 คืนโล่หนึ่งครั้งตอนเลือด 50% สถานะ V4 เหมือนอัศวินใบบัว BREAK 3 วินาที รับดาเมจเพิ่ม 30% เกิดใหม่ 60 นาทีหลังปราบภายในห้องเดิม การเริ่มใหม่จะข้ามเวลานี้
- โจมตีปกติ 23 ปีกผ่าลม 92 เตือน 1.48 วินาที ใช้แนวตัดสองแนวร่วมกันทั้งตัวคำนวณและภาพ คิดครั้งเดียวตรงจุดตัด หอกลมเจาะ 66 และ 74 เตือน 1.26 และ 1.08 วินาที เล็งใหม่และตรวจขอบชนก่อนพุ่งแต่ละครั้ง หากไม่มีพื้นที่ให้หลบหรือไม่มีเป้าที่เข้าถึงได้ จะไม่บังคับพุ่ง
- ใช้ไอเทมเดิมของป่าโพรงไม้ในห้องฝึก สุ่มกลุ่มของถือมือหนึ่งครั้งสูงสุดหนึ่งชิ้น 24% ก่อนหักส่วนต่างเลเวล วัตถุดิบแยกต่างหาก ค่า EXP 780 และ Job 390 ก่อนปรับตามระดับ
- แยกปีกจากภาพ B ด้วยเส้นขอบและจุดหมุนใน glasswing-view.ts เฉพาะห้องฝึกใช้ UPCLASS_HORNET_TRIAL เพื่อแยกปฏิทินและจัดตัวฝึก ไม่มีการแก้เซฟจริง ไม่มีการแทนที่บอสใหญ่

## ตรวจงาน

`npm run typecheck` และ `node --import tsx --test --test-concurrency=2 packages/server/test/rooms/glasswing.test.ts packages/server/test/rooms/dewdrop.test.ts packages/server/test/rooms/boss-control.test.ts packages/client/test/auto-boss.test.ts`

ทดสอบ Chrome ในแมพจริง เห็นการโจมตีทั้งสองท่า โล่แตก สตัน และแพ้เมื่อยืนรับทุกท่า G6.175 ปรับพื้นที่ข้อมูลแรกเข้าเฉพาะห้องฝึกแล้ว ต่อ G6.176 และ G17.3

## G6.176 และ G6.177

Codex · codex/hollowwood-mini-b · เจ้าของรับ G6.174 แล้ว เปิด hollow-glasswing ใน FieldRoom ป่าโพรงไม้ ใช้รหัสเดิม ไม่มีข้อความเครือข่าย ไอเทม หรือตารางใหม่

- เปิดโดยปริยายเมื่อเล่นป่าโพรงไม้ (UPCLASS_HOLLOWWOOD=1) หากต้องปิดเฉพาะแตนใช้ UPCLASS_HOLLOWWOOD_MINI=0 ทั้งเซิร์ฟเวอร์และตอน build client ไม่เปิด UPCLASS_HORNET_TRIAL ในเบต้า
- เจ้าของห้องหนึ่งห้องต่อโลกเช่นอัศวินใบบัว เกิดเมื่อมีห้องใช้งานครั้งแรก เมื่อถูกปราบ เซิร์ฟเวอร์เก็บเวลาเกิดใหม่ถัดไปอีก 3,600,000 มิลลิวินาทีไว้ใน oakheart_world ช่อง glasswing แยกจาก hollowwood และ lotus เวลาผ่านระหว่างปิดเกมนับด้วย หากไม่มีห้องตอนครบกำหนดจะพบได้เมื่อเข้าแมพครั้งถัดไป การปิดห้องไม่เก็บความเสียหายระหว่างสู้
- ตรวจ SQLite เดิม สลับเขียนบอสต่างแมพ เปิดฐานใหม่ทั้งก่อนและหลังครบกำหนด ตรวจสู้ร่วมแมพกับอสูรโพรงไม้ ออโต้ทุกอาชีพ รางวัลผู้รักษา BREAK และสตัน รวมแหล่งดรอป G6.178
- วิธีตรวจ เปิด UPCLASS_HOLLOWWOOD, UPCLASS_WEST_FIELDS และ UPCLASS_FOREST_QUEEN เป็น 1 แล้วรัน npm run typecheck, npm run build --workspace=@upclass/client และ `node --import tsx --test --test-concurrency=4 packages/server/test/rooms/glasswing.test.ts packages/server/test/rooms/dewdrop.test.ts packages/server/test/rooms/boss*.test.ts packages/server/test/rooms/oakheart*.test.ts packages/client/test/auto-boss.test.ts packages/client/test/item-source-text.test.ts`
- ชุดทดสอบ 175 ข้อผ่านทั้งหมด และตรวจ AUTO กับรายชื่อดรอปอีก 15 ข้อผ่านเมื่อปิดเฉพาะบอสนี้
- G17.3 รอตรวจรวมและปล่อยในรอบทีม ไม่ได้รีสตาร์ตเกมของผู้เล่น · [G6.177 ภาพตัวเลือกบันไดป่า](../previews/forest-stairs-mini/) ยังรอเลือก
