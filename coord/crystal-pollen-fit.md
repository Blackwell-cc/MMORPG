# G7.128 · ชุดนักสำรวจผลึกและผู้เฝ้าทุ่งเกสร

Codex บน codex/crystal-pollen-fit จาก 3a2951a2 รับเฉพาะภาพสวมทั้งสามคลาส ทะเบียนอุปกรณ์ pb- ตามแบบเดิม ตัววาดและการทดสอบ ไม่เปลี่ยนดรอป มอนสเตอร์ เซฟหรือโปรโตคอล

## ผลตรวจโค้ด 5160f200 และห้องลองชุด 79004881

- [ภาพตัวละคร](crystal-pollen-fit/fit.png) เรียงชุดผลึก ชุดเกสร และสลับเสื้อกับกางเกงสองทาง แยกหมวกกับอาวุธทั้งสองมือได้
- [ภาพจากตัววาดบนแผนที่](crystal-pollen-fit/world.png) แต่ละช่องแสดงยืนหันสองด้าน เดิน และโจมตีปกติ เป็นการเรียกตัววาดฝั่งไคลเอนต์บนพื้นหลังเรียบ ไม่มีผู้เล่นออนไลน์ในภาพ
- [ทรงผม 18 ทรงกับหมวก 6 ใบ](crystal-pollen-fit/hair.png) แยกขอบหมวกกับซับในหน้าและหลัง ปรับช่องหน้าฮู้ด รอยต่อไหล่และเอวตาม G7.99
- ระดับของนักสำรวจผลึกตามข้อมูลเกมคือ Lv.10 และผู้เฝ้าทุ่งเกสรใช้ Lv.10 ตาม [ข้อเสนอเดิม](pollen-bells-review/catalog.json) คงค่าสู้ของชุดเดิม อุปกรณ์เกสรรับข้อมูลสำหรับลองสวม 11 ชิ้น ไม่มีดรอปใหม่ในเกม
- เปิดในเครื่องหลังติดตั้ง dependencies ด้วย node coord/crystal-pollen-fit/serve.mjs ที่รากคลัง เปิด URL ที่ได้สำหรับลองชุด หรือเปลี่ยนท้าย URL จาก try.html เป็น fit.html และ fit.html?world&hair=F05:2:2 เพื่อดูตัววาดทั้งสองแบบ
- ตรวจการเข้ารหัสชุด 3^5 × 3 อาชีพ ตรวจเก็บของจำลองใน SQLite แยก สวมก่อนระดับไม่ได้ สลับ ถอด โหลดใหม่ โบนัสเซ็ตและออปชัน
- ผ่าน npm run typecheck สาม workspace และ npm run build ทดสอบเฉพาะส่วน 89 ข้อด้วย node --import tsx --test "packages/client/test/*look.test.ts" packages/client/test/outfit03-lazy.test.ts packages/client/test/equipment-icons.test.ts packages/client/test/hand-class.test.ts packages/client/test/item-detail-fit.test.ts packages/client/test/item-lore.test.ts packages/shared/test/rules/crystal-cavern.test.ts packages/shared/test/rules/equipment-data.test.ts packages/server/test/equipment/crystal-pollen.test.ts packages/server/test/equipment/equip-ledger.test.ts packages/server/test/equipment/gear-public.test.ts
- รอตรวจงานสวมและตรวจรวม G7.128 ก่อนปรับเบต้า งานมอนและเรทดรอปเกสรยังอยู่ G6.47/G6.103
