# โล่หมุนระหว่างบัฟ Warrior

20 ธันวาคม 2026 · Codex · codex/warrior-shield-orbit จาก main c310ba54

## เจ้าของยืนยัน

G16-c20 → G16.44 ให้บัฟของ Warrior มีโล่หมุนรอบตัวแบบเดียวกับไฟของ Archer ใช้กับตั้งโล่ warrior.guard ซึ่งเป็นบัฟป้องกันที่มีอยู่แล้ว

## ขอบเขตและการจอง

จอง client/src/art/world/warrior-rig.ts กับ warrior-shield-orbit.ts ใหม่, ชุดตรวจที่เกี่ยวข้อง, tools/warrior-ward-playtest.mts และ previews/warrior-shield-orbit ไม่แตะไฟล์ภาพคัดจาก V108 ใช้ guardUntil และระดับภาพจาก guardDefPct ทั้งตัวเราและผู้เล่นอื่น ค่า DEF เวลา MP และคูลดาวน์เดิม ไม่มีเซฟ ข้อความ NPC หรือไอเทมใหม่

## เสนอเพื่อทดลอง

โล่พลังงาน 3 อัน สีฟ้าขอบทอง โคจรผ่านหน้าและหลังช่วงลำตัวส่วนล่าง มีหางแสงและประกายเมื่อกันการโจมตี ยึดกับจุดเท้าในโลก เดินหันฟันได้โดยโล่หมุนต่อ ไม่มีการเริ่มร่ายซ้ำเมื่อเดินหรือเปลี่ยนชุด โหมดลดการเคลื่อนไหวแสดงโล่ประจำตำแหน่ง

## สถานะ

โค้ด d5ffe357 ทดสอบในเครื่องแล้ว รอเจ้าของลองและ Claude ตรวจรวม ไม่มีการเปิดบนระบบผู้เล่นจริง

## ทดลองเล่น

เปิดด้วย node --import tsx tools/warrior-ward-playtest.mts แล้วเข้า [ทุ่งใบอ่อน](http://127.0.0.1:5364/?port=2610&slot=ward-owner) เซฟแยก warrior-ward.sqlite เฉพาะ loopback พอร์ต 2610/5364 ใช้มอนและระบบเกมปกติ

กด K เลือกตั้งโล่ ลงแต้มแล้วยืนยัน จากนั้นปิดผังและกด B ถ้าอยากให้ภาพอยู่นานพอทดลองเดินให้เรียน Lv.5 ซึ่งบัฟเดิมอยู่ 10 วินาที ตัวเลขสกิลไม่ได้แก้ในรอบนี้ เดิน WASD คลิกซ้ายฟัน Shift พุ่ง

- [ภาพขณะบัฟ](../previews/warrior-shield-orbit/orbit.png)
- [คลิปหมุนและหมดบัฟ](../previews/warrior-shield-orbit/orbit.mp4)
- [มุมผู้เล่นอีกคน](../previews/warrior-shield-orbit/observer.png)
- [หลังบัฟหมด](../previews/warrior-shield-orbit/expired.png)

## ผลตรวจ

- npm run typecheck และ npm run build ผ่าน
- node --import tsx --test --test-concurrency=1 packages/server/test/rooms/guard-buff-qa.test.ts packages/client/test/warrior-rig.test.ts packages/client/test/warrior-strikes.test.ts ผ่าน 21 ข้อ รวมเวลาเปิดบัฟ การหัก MP ป้องกันดาเมจและไม่ล้างบัฟด้วยท่าอื่น
- node tools/check-warrior-ward.cjs และเพิ่ม --calm ผ่าน Chrome 1280×800 ทั้งสองแบบ เรียน Lv.5 ผ่านผังจริง โหลดใหม่ยังจำแต้ม ผู้เล่น 2 ตัวเห็น DEF +30% ตรงกัน ตรวจยืน เดิน ฟัน พุ่ง และหมดเวลา โดยไม่ฉีดสถานะบัฟหรือ HP จากตัวตรวจ
- ไม่พบข้อผิดพลาด JavaScript ระหว่างสองรอบ ตรวจภาพแล้วรูปโล่ตามเท้า ไม่หมุนกลับทิศเมื่อหันซ้ายขวา ชั้นหน้าและหลังประกอบกับร่างเดิม โหมดลดการเคลื่อนไหวหยุดวงโล่

## งานต่อ

G16.44 → G5.19 ให้หัวหน้า Claude ตรวจรวมตัววาดและทดสอบในชุดเบต้าที่ใช้งานจริง ไม่มีงานเปลี่ยนข้อมูลเซฟ เซิร์ฟเวอร์ หรือสูตรค่าพลัง เพราะใช้ guardUntil/guardDefPct เดิม


ปรับเลขงานเดิมเป็น G16.44 เพราะ main ใช้ G16.43 กับงานเสียงรอบ 8 แล้ว อ้างอิงโค้ด d5ffe357 ตามเดิม
