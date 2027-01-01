# G5.207 · Gale Dancer ขั้น 7 ในตัวเกม

1 ม.ค. 2027 · Codex · `codex/gale-dancer-07` จาก main e1fef2e3b · [โค้ดเกม e9ab2a44e](https://github.com/Blackwell-cc/MMORPG/commit/e9ab2a44e) · เจ้าของรับ [สนามขั้น 6](gale-dancer-field-06.md) แล้ว รอหัวหน้าตรวจรวมโค้ดเกม

![จังหวะปิดคอมโบในทุ่งใบอ่อน](../previews/gale-dancer-07/cross.png)

## เปิดเล่นในเครื่อง

ใช้ Node 24 และ npm ci จากรากโครงการ แล้วรัน `node --import tsx previews/gale-dancer-07/start.mts` เปิด [ทุ่งใบอ่อน](http://127.0.0.1:5567/?assassin=1&port=2767&slot=gale07) ตั้งชื่อแล้วกด Enter

- WASD หรือคลิกขวาเพื่อเคลื่อนที่ หันตามทิศเดิน กด V สลับเดินกับวิ่ง กด Shift พุ่ง
- คลิกซ้ายที่สไลม์เพื่อเข้าประชิดและฟันต่อเนื่อง กด O เทียบชุด Assassin โดยคงอุปกรณ์ในมือ
- [วิ่ง](../previews/gale-dancer-07/run.png) · [ฟัน](../previews/gale-dancer-07/cut.png) · [ปิดคอมโบ](../previews/gale-dancer-07/cross.png)

## สิ่งที่เข้าเกม

- ต้นแบบและภาพของ UPCLASS Online จาก [ผังนักฆ่า](assassin-career.md) และ [ภาพที่เจ้าของรับ](gale-dancer-sop-01.md) เก็บต้นทางขั้น 1–6 จาก b603d8f02 พร้อมการแบ่งฟังก์ชันใช้ร่วมกัน ไม่เพิ่มภาพภายนอกหรือสิทธิ์เผยแพร่แยก
- ใช้โครง Assassin เดิม ยึดพื้นระหว่างเท้า ขนาด ASSASSIN_SCALE = 0.228 × 1.23 ข้อไหล่ สะโพก มือและเท้าตาม [โครงขั้น 3](../previews/gale-dancer-rig-03/gale.js) ท่าพัก B เตรียมฟัน A [ท่าโจมตี](../previews/gale-dancer-attack-04/combo.js) และ [เอฟเฟกต์](../previews/gale-dancer-fx-05/wind.js) ใช้ข้อมูลอุปกรณ์ที่สวมแต่ละมือ
- สร้างโมดูลเกมซ้ำด้วย `node previews/gale-dancer-07/client.cjs` ตัวโหลดใน packages/client/src/art/world/assassin-art.ts วาดตัวเราและรูปประจำตัว ส่วน world.ts แสดงแสงเมื่อได้รับผลโจมตีของเซิร์ฟเวอร์ตรงกับเป้าหมายและรหัสการโจมตี
- packages/shared/src/data/gale-dancer.ts กำหนดจังหวะ 350 / 535 / 760 มิลลิวินาที จบที่ 1,140 มิลลิวินาที เฉพาะตัวเล่นทดสอบกับเซิร์ฟเวอร์ทดสอบที่เปิดคู่กัน คงระยะและการคำนวณดาเมจ Assassin
- เปิดเฉพาะโหมดพัฒนาด้วย VITE_UPCLASS_ASSASSIN_PATH=gale-dancer ในตัวเปิดขั้น 7 ใช้ไคลเอนต์เกมโดยตรง เซิร์ฟเวอร์ 127.0.0.1 พอร์ต 2767 เซฟแยก packages/server/data/gale-dancer-07.sqlite ตัวทดลอง Assassin เลเวล 10 สวมมีดคู่ ชื่อบน HUD ค่าสถานะและท่าสกิลคลาสแรกยังเป็น Assassin
- คลาส 2 ยังคงล็อกตาม G5.11 และ G5.122 ไม่มีการเพิ่มสกิล สิทธิ์ผู้เล่น ข้อความเครือข่าย หรือแก้โครงสร้างฐานข้อมูล ไม่มีการเปิดเบต้าในขั้นนี้

## ผลตรวจ

- `npm run typecheck -w @upclass/client` และ `npm run build` ผ่าน รวมถึง G18.166 หลังดึงไอคอนให้ครบ
- ชุดทดสอบโครง อาวุธ การบังคับ การล็อกคลาสและเซิร์ฟเวอร์ผ่าน 76/76 รวม G18.165 ตรวจมีดภาพเฉพาะชิ้น การถอดทีละมือ และท่าทั้งสองทิศที่ packages/client/test/gale-dancer.test.ts
- เปิดสนามแล้วรัน `node previews/gale-dancer-07/verify.cjs <โฟลเดอร์เก็บภาพ>` ด้วย Playwright และ Chrome ตรวจเดิน วิ่ง สลับชุด และคลิกสไลม์ เซิร์ฟเวอร์ส่งลำดับ 0 / 1 / 2 ครบสองคอมโบจน HP เหลือ 0 ไม่มีข้อผิดพลาดในหน้าเกม
- ตรวจยอดด้วย `node coord/check-task-board.mjs` เลขสนามเก่า G5.205 ย้ายเป็น G5.206 เพื่อรักษาแถว G5.205 ของ Archer ใน main
