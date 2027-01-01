# G6.103 G6.104 → G7.15 G7.86 G9.122 G17.3
Codex codex/moon-storm-live จาก 02615bf84 จองข้อมูลมอน mm-* tp-* passive ฝูง แผนที่สองแห่งและอุปกรณ์ mm-eclipse-* tp-stormseal-* ภาพสวมและไอคอนใน packages/{shared,server,client} และบันทึกอัปเดต ไม่มี schema หรือข้อความเครือข่ายใหม่ ที่ราบดรอป Archer กับ Assassin เท่านั้น แอ่งจันทร์ใช้ธนู C

G10.64 จองเฉพาะ regional-moon-mirror / regional-thunder-plateau ใน main-quests.ts และการ์ด atlas ให้ตรงกับจุดเกิดจริง ไม่มีการลบข้อมูลหรือเปลี่ยน ID เควส

## รายการที่เจ้าของรับ

| แผนที่ | เลเวล | จุดเกิด | เซ็ต Lv.45 | ของที่ดรอป |
|---|---|---|---|---|
| แอ่งจันทร์สะท้อน | 38–46 | 252 | ผู้พิทักษ์คราส · ธนูเขี้ยวมังกร C | 25 ชิ้น ครบ 5 อาชีพ |
| ที่ราบอัสนีบาต | 39–48 | 300 | ผู้ผนึกอัสนี | Archer และ Assassin อาชีพละ 5 ชิ้น |

แยกตารางตามมอนสเตอร์ ไม่จำกัดอาชีพคนที่ฆ่า อัสนีอีก 15 ชิ้นมีภาพสวมสำหรับตรวจในเครื่อง ไม่มีในตารางดรอป ชุดคราสไม่เพิ่มเซ็ต Lv.40 คทาและตำราคราสใช้ร่วมกันระหว่าง Mage กับ Cleric สองมือแยกชิ้นและนับเป็นกลุ่มมือเดียวตามมาตรฐานโบนัสเซ็ตเดิม

- ใช้ moon-storm.ts และ moon-storm-gear.ts ใน packages/shared/src/data กับ MonsterBrain และ FieldRoom ฝั่งเซิร์ฟเวอร์ 6 ชนิดต่อแมพ
- เปลี่ยนเป้าเควสเดิมแมพละ 3 จุดให้มีตัวล่าจริง คงจำนวนนับและรหัสเดิม
- เก็บรหัสชุดฝึกในช่องเสื้อและกางเกงเพื่อให้รหัสสวมยังเป็นจำนวนเต็มปลอดภัย ทดสอบซ้ำด้วย `node coord/moon-storm/verify.cjs` จากรากโปรเจกต์ ใช้ Playwright และ Chrome ดู [คราส](mm-eclipse.png) [อัสนี](tp-stormseal.png) [ผสม](mixed.png)
- ทดสอบ `node --import tsx --test packages/server/test/rooms/moon-storm.test.mjs packages/server/test/equipment/moon-storm-save.test.ts` รวมทั้งเก็บของและสวมบน SQLite ชั่วคราว ไม่มีการแจกของจริง
