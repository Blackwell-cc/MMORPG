# G7.194 · เชื่อมภาพเครื่องประดับเข้าทางเลือกไอคอนจริง

Codex · `codex/accessory-icons-live` · ฐาน main `86ad2f796` · ต่อ G7.193 ตาม [ใบส่งงานเจ้าของ](accessory-runtime-handoff.md)

## ผลงาน

- `packages/client/src/art/ui/accessory-icons.ts` ผูก URL ของภาพที่รับจริงครบ 26 ID `acc-*` ด้วย `new URL()` แบบ literal ให้ Vite สร้าง asset URL ตาม build พร้อมค่าความสูง alpha จากผลตรวจภาพจริง
- `packages/client/src/art/ui/item-art.ts` เรียก mapping ใหม่จาก `pickItemIcon` และ `itemWorldArt` ซึ่งเป็นทางเข้าของกระเป๋า ช่องสวม การ์ด และภาพของตก รวมถึง `wornIconUrls` ที่ใช้ preload ไม่ให้สร้าง fallback V93 สำหรับรหัสใหม่เมื่อทะเบียนเซิร์ฟเวอร์พร้อม
- รักษา mapping แหวนอำพันและเครื่องประดับบอสเดิมอีก 4 รหัส ตรวจว่าชื่อภาพเดิมตรงทุกชิ้น
- `packages/client/test/accessory-icons.test.ts` เทียบ ID ตาม catalogue, PNG RGBA 256×256 ตรงไบต์ใน repo, ค่าความสูงตาม alphaBounds, ขนาด render 32/40/48/64, preload ไม่ซ้ำ, world art และ fallback

## ผลตรวจในเครื่อง

- Client TypeScript ทั้ง workspace ผ่าน `tsc -p packages/client/tsconfig.json`
- `accessory-icons.test.ts` และ regression `item-art.test.ts` ผ่าน 7/7 ข้อ (Node 24 + tsx)
- Vite production build เฉพาะ module ภาพใน smoke page แยก: emit PNG 26 ไฟล์จริง Chrome headless โหลดภาพ 52 instances ที่ 40 และ 64 px ครบ ภาพต้นฉบับทุกไฟล์ขนาด 256×256 · ตรวจ viewport 1366×768 และ 393×676 · browser errors/HTTP failures = 0
- `git diff --check` ผ่าน · ไม่เปลี่ยนเซฟหรือ runtime server ในสาขานี้

## ขอให้หัวหน้ารวมและทดสอบต่อ

ให้ Claude รวมสาขานี้ร่วมกับ G7.193/G7.13 หลังตรวจโค้ดและนำ ID จาก catalogue V2 เข้า `ITEM_TYPES`/`EQUIPMENT_ITEM_IDS` แล้ว ต้องอัปเดต regression ที่นับจำนวนอุปกรณ์เดิมแบบตายตัวและ `equipment-icons.test.ts` ให้รองรับ ID ใหม่ด้วย mapping นี้ ตรวจสวม–ถอด ดรอป การ์ด/เกรด/เซ็ต/เซฟในเกมจริงบน Chrome ก่อนเปิดเบต้า G17.3/G17.23

**สถานะ:** ทางเลือกภาพของไคลเอนต์และ asset build ผ่านแล้ว รอหัวหน้า merge + G7.193 ระบบเซิร์ฟเวอร์และเกรดเพื่อทดสอบ end-to-end ยังไม่ได้เปลี่ยนเกมออนไลน์จากสาขานี้
