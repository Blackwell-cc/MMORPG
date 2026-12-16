# G6.33 · ตราธาตุทุ่งใบอ่อน

16 ธ.ค. 2026 · Codex · codex/meadow-element-marks · [บนหัวและแผนที่ย่อ](../previews/youngleaf-hunt/field.jpg) · [กด M](../previews/youngleaf-hunt/element-map.jpg) · [ขณะสตัน](../previews/youngleaf-hunt/break.jpg) · [ผังฟาร์ม](../data/Monster/meadow-levels/)

**เจ้าของกำหนด** มอนทุกตัวมีธาตุ หากไม่มีธาตุเฉพาะเป็นปกติ แสดงตราวงกลมข้างชื่อและบนแผนที่ **แบบทดลอง** วางก่อนเลเวล ช่วงสตันตราอยู่ข้างตัวเลขโบนัสใต้ตัวพร้อมหลอดเดิม เพื่อเว้นพื้นที่ให้ BREAK แผนที่ย่อแทนจุดมอนด้วยตรา ปุ่ม M มีคำอธิบายชื่อตามธาตุที่พบ ชี้หรือกด Tab ที่ตราเพื่อดูเลเวล ชื่อ และธาตุ

| ชนิด | ธาตุ | ไฟล์ต้นฉบับ |
|---|---|---|
| สไลม์ใบไม้ | น้ำ | [หยดน้ำ](../data/Monster/meadow-levels/elements/water.svg) |
| เห็ดปุ๊กปิ๊กและด้วงลูกโอ๊ก | พืช | [ใบไม้](../data/Monster/meadow-levels/elements/plant.svg) |
| กระต่ายใบอ่อน | ลม | [กระแสลม](../data/Monster/meadow-levels/elements/wind.svg) |
| ปูหินลำธาร | ดิน | [ภูเขา](../data/Monster/meadow-levels/elements/earth.svg) |
| กอบลินฝึกหัด | ปกติ | [สี่เหลี่ยมข้าวหลามตัด](../data/Monster/meadow-levels/elements/normal.svg) |

สำรอง [ไฟ](../data/Monster/meadow-levels/elements/fire.svg) ให้ครบตารางเดิม ทุ่งใช้ห้าธาตุ อ่าน design.element จาก JSON รายชนิด ใช้ [ตัวแปลง](../previews/youngleaf-hunt/elements.mjs) แสดงค่า ธรรมดา เป็น ปกติ (Normal) ตรวจค่าที่สะกดผิดแยกจากค่าว่าง ตรวจข้อมูล 18 ชนิดและ 6 แบบพักใช้ ไม่เปิดใช้ชุดป่า ไม่แก้ตัวคูณหรือความแรง

## ตรวจจาก root ด้วย Node 24

- `node --test previews/youngleaf-hunt/elements.test.mjs` ตรวจสมุดมอน ตราทั้งหก และค่าปกติ
- `node --import tsx previews/youngleaf-hunt/verify-bands.mjs` ตรวจธาตุหลังเกิดซ้ำ 32 จุดและผังที่สร้างจากข้อมูลเดียวกัน หากแก้ตารางให้เติม `--write` เพื่อสร้าง review.js ใหม่
- `node previews/youngleaf-hunt/serve.mjs` แล้วเปิดอีกหน้าต่าง ใช้ Chrome และ Playwright ตาม [คู่มือสนาม](../previews/youngleaf-hunt/) รัน `node previews/youngleaf-hunt/check-elements.mjs` ตรวจปุ่ม M สี่ขนาดจอและผัง 32 จุด จากนั้น `node previews/youngleaf-hunt/check.mjs` ตรวจการตี BREAK และเกิดใหม่

**งานต่อ G6.34** รอตรวจภาพและเชื่อมร่วมกับ G6.28 ในห้องจริง ใช้รหัสชนิดจากเซิร์ฟเวอร์และข้อมูลธาตุกลางร่วมกันผ่าน [ตราแผนที่](../previews/youngleaf-hunt/element-map.mjs) และ [ป้าย](../previews/youngleaf-hunt/paint.mjs) ตรวจสองหน้าต่างตอนเกิด ตาย เกิดใหม่ สตัน ซูม และเข้าเกมใหม่ ไม่เพิ่มข้อมูลถาวรหรือแก้สูตรต่อสู้ G3.5 ภาพฉากและป้ายสถานที่ในเกมทดลองอิงไคลเอนต์ปัจจุบัน ผังฟาร์มอิงตำแหน่งทางเข้าทิศใต้ตาม G9.29
