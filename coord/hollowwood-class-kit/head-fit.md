# ปรับหมวกป่าโพรงไม้ Lv.15 · G7-c34 และ G7-c35

Codex · codex/hollowwood-head-792 ต่อจาก 79b3786a ใน packages/client/src/art/world/{hollowwood-fit,outfit-layers,character-look,headwear}.ts เฉพาะภาพสวมสามใบ ไม่แก้ข้อมูลและสเตตัส · codex/hollowwood-head-report-792 เฉพาะภาพ รายงาน กระดานงาน

![ก่อนและหลัง จากหน้าต่างตัวละคร](head-fit/compare.png)

[โค้ดเกม 49eb18b5](https://github.com/Blackwell-cc/MMORPG/commit/49eb18b55044370d8087ce9bb744a7a84ee25163) · ทดสอบในเครื่อง รอตรวจรวมและเผยแพร่เบต้า

| ชิ้น | การแก้ | ภาพจากเกม |
|---|---|---|
| หมวกเวทหยดเมเปิล | วาดซับในหลังศีรษะ ตัดขอบทองด้านหน้าให้รับผม | [Mage](head-fit/mage-hw-maple-book.jpg) |
| หมวกเวทเกล็ดศิลา | แยกปีกหน้าและหลังตามองศาของหมวกใบนี้ | [Mage](head-fit/mage-hw-slate-book.jpg) |
| หมวกเกราะเกล็ดผา | ย่อความสูงราว 16% ปรับแก้มด้านใกล้อิสระให้เห็นตาสองข้าง | [Warrior](head-fit/warrior-hw-shale-wall.jpg) |

ใช้ภาพไอคอนเดิมและจุดยึดคอเดิม ตรวจด้วย npm run typecheck และ node --import tsx --test packages/client/test/*look*.test.ts packages/client/test/outfit03-lazy.test.ts packages/client/test/equipment-icons.test.ts ผ่าน 33 ข้อ

ตรวจใน Edge 1512×884 ใช้สำเนาเซฟจาก [รอบล่า](hunt.md) แยกจากผู้เล่น เปิดป่าโพรงไม้ ถอดหมวกและสวมทีละชิ้นจากกระเป๋าครบสิบชิ้นต่ออาชีพ เช็กชุดเมเปิลชาด เปลี่ยนเป็นเกล็ดศิลา ดูในฉากและหน้าตัวละครเทียบที่สเกลเดียวกัน ตรวจช่องเปิดหน้าเพิ่มบนหัว M08 M01 และ F05 ไม่ได้ทดสอบแอนิเมชัน

ส่งต่อ G7.11 และ G6.39 รวมโค้ดไคลเอนต์ตามลำดับต่อจาก G7-c33 ไม่มีการแก้เซฟ เซิร์ฟเวอร์ หรือไอเทมบนเบต้า

เจ้าของรับหมวกสามใบแล้ว · G7-c36 · Codex เปิดเบต้า 8096 และตรวจของเดิมในบันไดป่า ส่วนเอกสารใน codex/hollowwood-beta-heads
