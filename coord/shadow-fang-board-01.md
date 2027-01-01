# G5.220 · Shadow Fang ผังสกิลคลาส 2

Codex · codex/gale-dancer-07 · previews/shadow-fang-board-01/ · เจ้าของรับผังแล้ว

[ผัง](../previews/shadow-fang-board-01/board.png) · [รอยเขี้ยว](../previews/shadow-fang-board-01/scars.png) · [ตัวอย่างคอมโบ](../previews/shadow-fang-board-01/combo.png) · [แผน 30 แต้ม](../previews/shadow-fang-board-01/plan.png)

รับระบบรอยเขี้ยวและนำ 8 สกิล [G5.219](shadow-fang-skills-01.md) มาจัดผัง ใช้โครง UI จาก [Gale Dancer](https://github.com/Blackwell-cc/MMORPG/commit/cf2c5ee00) ร่วมกับกรอบและตราธาตุของเกม ภาพ Shadow Fang จากผังอาชีพเดิม ไอคอนคลาสสองสร้างใหม่ด้วย ImageGen ใน icons.png เรียง 4 คอลัมน์ × 2 แถวตามลำดับใน skills.js แสดงในช่องไอคอนของเกม ตราพิษซ้ายบน ตรามืดขวาบนเมื่อเป็นสกิลผสม

## วิธีเปิด

จากรากโครงการ ใช้ Node 24

    node previews/shadow-fang-board-01/build.cjs
    node previews/shadow-fang-board-01/serve.cjs

เปิด [ผังในเครื่อง](http://127.0.0.1:5577/) หรือเปิด dist/index.html โดยตรงหลังสร้างไฟล์ แผนเก็บในเบราว์เซอร์ตามที่อยู่ที่ใช้เปิด แยกจากข้อมูลตัวละคร

- เลือกสกิลเพื่อดูเงื่อนไขด้านขวา ปุ่ม Assassin คลาส 1 ทดลองปรับแต้มต้นทาง 58 แต้ม ปุ่มรอยเขี้ยวดูสัญลักษณ์และตารางดาเมจ 0–3 รอย
- ปุ่มดูคอมโบมีตัวอย่างเก็บฝูงและล่าบอสให้ลองจัด 30 แต้มจากเต็ม 50 เงื่อนไขท่าใหญ่ใช้วงกตพิษหรือราตรีไร้เสียง Lv.1 พร้อมพันธะงูดำ Lv.5 โลหิตอสรพิษ Lv.3 และลงท่าอื่นรวม 15 แต้ม
- ตรวจด้วย node previews/shadow-fang-board-01/check.cjs เมื่อมี Playwright และ Chrome ตรวจ 8 ท่า 8 เส้น สองธาตุ เงื่อนไขทั้งสองคลาส ปลดท่าใหญ่ การลดระดับและคืนแต้มสกิลลูก การบันทึก เปิดใหม่ และขอบหน้าต่างจอแนวนอนกับแนวตั้ง

**รับผังแล้ว** เริ่มทดลองสกิลแรกใน [G5.221](shadow-fang-twin-01.md) ตัวเลขยังเป็นค่าทดลอง
