# G10.98 V2 · เครื่องหมายเควสลอยไร้กรอบ

เจ้าของขอแก้จาก V1 ให้เห็นสัญลักษณ์เด่นขึ้น ไม่มีกรอบวงกลม มีแสงและเคลื่อนไหวเบา ๆ เฉพาะหน้าจอเดินเล่น ส่วนแผนที่ใหญ่และมินิแมปเป็นภาพนิ่ง

## รูปแบบที่นำเข้าเกม

- รับเควส: `!` สีทอง สว่างแยกจากฉากและป้าย NPC
- ส่งเควส: `?` สีเขียว แสงสีเดียวกับสัญลักษณ์
- สำรวจ: แว่นขยายสีฟ้า ใช้รูปแบบเดียวกับ NPC บนฉากเล่น
- บนหน้าจอเล่น สัญลักษณ์ลอยขึ้นลงรวม 8px ย่อขยายประมาณ ±4% และแสงหายใจตามจังหวะ 1.9 วินาที ตัวสัญลักษณ์มีขนาด 46px (สำรวจ 40px) พื้นที่กด NPC 60px
- แผนที่ใหญ่ใช้ตัวอักษรนิ่งขนาด 21px ในพื้นที่กด 22px มินิแมป 18px อ่านง่ายโดยมีเพียงเส้นขอบตัวอักษร ไม่มีพื้นหลังหรือกรอบไอคอน
- รองรับ reduced motion โดยตรึงตำแหน่ง ขนาดและระดับแสงไว้

ภาพใหม่จาก ImageGen ต้นฉบับ [source-atlas.png](../../art/final/quest-signs-v2/source-atlas.png) · [manifest](../../art/final/quest-signs-v2/manifest.json) · [ผลตรวจ PNG](../../art/final/quest-signs-v2/asset-check.json) · [runtime assets](../../packages/client/public/art/quest-signs-v2/)

## หลักฐานจากหน้าจอเกมจริง

- [ภาพเคลื่อนไหวในเมืองทั้งสองสถานะ](evidence/town-quest-motion.gif) รวม 14 เฟรมจริงจาก Chrome วัดตำแหน่งสีของสัญลักษณ์พบช่วงขยับ 7.58px (!) และ 8.30px (?)
- [เมืองหลัก พร้อมรับ](evidence/town-01-offer-world.jpg)
- [เมืองหลัก พร้อมส่งและมินิแมป](evidence/town-01-ready-world.jpg)
- [แผนที่ใหญ่ของเมือง](evidence/town-01-ready-map.jpg)

## วิธีตรวจ

`npm run typecheck` · `node --import tsx --test packages/client/test/main-quest-marker.test.ts packages/client/test/quest-world-markers.test.ts packages/client/test/quest-boxes.test.ts packages/client/test/world-map.test.ts packages/client/test/tutorial-flag-layout.test.ts packages/client/test/quest-sign-art.test.ts` · Vite bundle

เปิด server QA `node --import tsx tools/e2e/quest-world-open-maps.mts` แล้วรัน `node tools/e2e/quest-world-open-browser.mjs --motion` เพื่อตรวจ Chrome ทุกแมพที่เปิด ตรวจรูป V2 โหลดสำเร็จ ตำแหน่งบนฉากและมินิแมป แผนที่ใหญ่เป็นตัวอักษรนิ่งไม่มีพื้น/กรอบ รับและส่งเควส รวมถึงเวลาสำรวจ 4 วินาที ตัวเลือก `--map=town-01` ในทั้งสองคำสั่งใช้ตรวจเฉพาะเมืองได้

ใน sparse checkout ให้ตั้ง `UPCLASS_QA_PUBLIC` เป็นโฟลเดอร์ public ที่มีภาพเดิมครบก่อนเริ่ม QA ภาพ V2 ถูกเสิร์ฟจากสาขานี้ก่อน

PR74 รวมรุ่น V1 แล้วระหว่างตรวจ V2 จึงส่งรุ่น V2 แยกด้วยสาขา codex/quest-signs-v2 · รองรับงานต่อ G17.3/G17.23 หลังหัวหน้าตรวจรวมและอัปเดตออนไลน์พร้อมทีม

## ผลทดสอบ

Chrome 25/25 ผ่านครบ 16 แมพ · [ผลตรวจ](evidence/browser-report.json) · [ถ้ำผลึกในฉาก](evidence/crystal-cavern-01-survey-world.jpg) และ [แผนที่นิ่ง](evidence/crystal-cavern-01-survey-map.jpg) · typecheck ผ่าน 3 workspace · เทสต์ 40/40 รวม motion/reduced motion · Vite bundle ผ่าน · PNG โปร่งใส 128 × 128 ผ่าน 3/3
