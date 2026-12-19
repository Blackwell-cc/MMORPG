# G10.46 สมุดภารกิจและ G10.45 ป้ายชื่อในเมือง

19 ธ.ค. 2026 · Codex ดูแล `codex/phase1-dialogue` ต่อจาก 8fcd0113 ในสายรวม G10.27

เจ้าของรับหน้ารายละเอียด G10.44 แล้ว ให้ J และปุ่มภารกิจเลือกรายการและดูเป้าหมายกับรางวัลแบบเดียวกัน การรับและส่งอยู่ที่ NPC เท่านั้น ตรวจการกลับมาเล่นต่อและแก้ป้ายชื่อ NPC ซ้อนหลอดเลือดเมื่อเข้าใกล้

ขอบเขต packages/client/src/{scenes,ui,logic} เฉพาะการเชื่อมสมุดภารกิจ หน้ารายละเอียดและป้ายชื่อ NPC ในเมือง และ packages/client/test/quest-journal.test.ts ไม่มีการจองเลขฐานข้อมูล ข้อความเครือข่าย NPC หรือไอเทมใหม่ ใช้สถานะและรางวัลเดิมจากเซิร์ฟเวอร์

## ผลทดสอบในเกมบนเครื่อง

โค้ด [35474020](https://github.com/Blackwell-cc/MMORPG/commit/35474020224768e9f99f7e664984f3e3252d5760) รอหัวหน้าตรวจและรวม G10.27 ยังไม่ขึ้นเบต้าออนไลน์

- เปิดจาก J ปุ่มภารกิจ หรือแถวติดตาม เลือกชื่อเควสเพื่ออ่านรายละเอียด ใช้หน้ารายละเอียดและข้อมูลชุดเดียวกับ NPC ใน G10.44 กดกลับหรือ Esc เพื่อกลับรายการ กด J จากรายละเอียดเพื่อปิดสมุด E ในสมุดไม่ส่งคำขอ
- แสดงเควสสอนเล่นกับเนื้อเรื่องตอน 2–6 ที่ถึงแล้ว เรียงงานปัจจุบันก่อนตอนเก่า เฉพาะขั้นปัจจุบันมีตัวนับสด ใช้สถานะตามลำดับเควสที่เซิร์ฟเวอร์ส่ง ไม่เปิดตอนล่วงหน้า ถ้าเพิ่มเควสทางเลือกหรือข้ามตอนได้ในอนาคตต้องเปลี่ยนไปอ่านประวัติรายเควสจากเซิร์ฟเวอร์
- G10.45 เพิ่มกรอบป้าย NPC และเครื่องหมายเควสในพื้นที่หลบของหลอดเลือดและชื่อผู้เล่นที่ art/town/town-tags.ts, art/world/world.ts และ logic/nameplates.ts คงระยะคุยและพิกัดคลิกเดิม
- Chrome 1366×768 บนเซิร์ฟเวอร์ทดสอบในเครื่อง สร้างตัวใหม่ เปิดสมุดก่อนรับ ลอง E ปิดด้วย Esc ไปหามีนา เปิดรายละเอียดและรับด้วย E เปิดจาก HUD โหลดใหม่ เปิดตัวติดตาม นำทางออกเมือง เปิด J อีกครั้ง ตัวนับกำจัดสไลม์ 0/3 ตรงกัน ตรวจป้ายชิด NPC ด้วยภาพ
- ทดสอบคอมโพเนนต์ด้วยข้อมูลจำลอง 6 แถว เปิดทุกแถวและกลับได้ ตรวจความกว้างไม่ล้นที่ 1366×768, 844×390, 390×844 และ 320×540 ตรวจเปลี่ยนตัวนับระหว่างเปิด
- ผ่าน typecheck, build และ 75 tests รวมฝั่งเซิร์ฟเวอร์เรื่องการรับซ้ำ การส่งซ้ำและต่อใหม่ ไม่ได้ลองเล่นด้วยมือครบทุกตอน
- ตรวจต่อหลังรวม G18.5 ให้เพื่อน 3–5 คนเล่น 30 นาที ตรวจป้ายตอนยืนซ้อน การเก็บเยลลี่ ขาย ส่งเควส รางวัลครั้งเดียว และเปิดสมุดอีกครั้งหลังเข้าใหม่ พบ 404 เฉพาะ favicon.ico แยกไว้ G18.31

### ภาพจากไคลเอนต์ทดสอบ

[รายการก่อนรับ](screens-phase1-dialogue/journal-start.jpg) · [ป้ายมีนา](screens-phase1-dialogue/journal-mina.jpg) · [รายการหลังรับ](screens-phase1-dialogue/journal-list.jpg) · [รายละเอียดในเมือง](screens-phase1-dialogue/journal-detail.jpg) · [ตัวนับในทุ่ง](screens-phase1-dialogue/journal-field.jpg)

### วิธีตรวจซ้ำบนสาขาเกม

```sh
npm run typecheck
npm run build
node --import tsx --test --test-concurrency=3 "packages/server/test/tutorial/*.test.ts" "packages/server/test/main-quest/*.test.ts" packages/client/test/quest-dialogue.test.ts packages/client/test/tutorial.test.ts packages/client/test/main-quest.test.ts packages/client/test/key-taps.test.ts packages/client/test/quest-journal.test.ts
node --import tsx tools/e2e/test-server.mts --port 2785 --start-map town-01
# อีกเทอร์มินัล
npm exec --workspace @upclass/client -- vite --host 127.0.0.1 --port 5282 --strictPort
# http://127.0.0.1:5282/?port=2785&slot=journal
```
