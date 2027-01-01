> รุ่น V1 เก็บไว้เป็นประวัติ เจ้าของขอปรับใหม่ ดู [รุ่น V2 ที่ใช้จริง](../quest-signs-v2/README.md)

# G10.98 · เครื่องหมายเควสเรืองแสง UPCLASS Online

เจ้าของขอให้ใช้ ImageGen ผลิตเครื่องหมายภารกิจที่มองเห็นง่าย โดยเน้นเมืองหลัก และนำภาพเดียวกันไปใช้ทั้งแมพโลกที่เปิดอยู่

## ภาพและการใช้งาน

| สถานะ | ภาพ 128 × 128 โปร่งใส | ตำแหน่งในเกม |
|---|---|---|
| รับเควสได้ | [! สีทอง](../../packages/client/public/art/quest-signs-v1/accept.png) | เหนือ NPC, แผนที่ใหญ่, มินิแมป |
| ส่งเควสได้ | [? สีเขียว](../../packages/client/public/art/quest-signs-v1/report.png) | เหนือ NPC, แผนที่ใหญ่, มินิแมป |
| สำรวจ | [แว่นขยายสีฟ้า](../../packages/client/public/art/quest-signs-v1/survey.png) | เหนือวัตถุสำรวจ, ตัวจับเวลาสำรวจ, แผนที่ใหญ่, มินิแมป |

ภาพต้นฉบับจาก ImageGen [source-atlas.png](../../art/final/quest-signs-v1/source-atlas.png) (2172 × 724) · [manifest](../../art/final/quest-signs-v1/manifest.json) · [ผลตรวจภาพโปร่งใส](../../art/final/quest-signs-v1/asset-check.json)

ขนาดบนหน้าจอคือ 42px เหนือ NPC (พื้นที่กด 52px), 36px จุดสำรวจ, 28px แผนที่ใหญ่, 20px มินิแมป สีแสงเหนือหัวและบนพื้นตรงกับสถานะเควส แสงค่อย ๆ สว่างและหรี่ลงอย่างนุ่มนวล รองรับ reduced motion และมีสัญลักษณ์สำรองตอนกำลังโหลดภาพ ใช้ข้อมูลเควสจากระบบเดิมโดยตรง รวมทั้งการจัดวางชื่อ NPC ในเมืองให้หลบป้ายสถานที่

## ภาพจาก Chrome 1366 × 768

- [เมืองหลัก: พร้อมรับ](evidence/town-01-offer-world.jpg)
- [เมืองหลัก: พร้อมส่งและมินิแมป](evidence/town-01-ready-world.jpg)
- [เมืองหลัก: แผนที่ใหญ่พร้อมตำแหน่ง NPC](evidence/town-01-ready-map.jpg)
- [ถ้ำผลึก: จุดสำรวจ](evidence/crystal-cavern-01-survey-world.jpg)
- [ถ้ำผลึก: แผนที่ใหญ่](evidence/crystal-cavern-01-survey-map.jpg)

## วิธีตรวจ

`npm run typecheck` และใช้ชุดเทสต์ `main-quest-marker`, `quest-world-markers`, `quest-boxes`, `world-map`, `tutorial-flag-layout` ใน `packages/client/test` (38 เทสต์)

เปิด server QA ด้วย `node --import tsx tools/e2e/quest-world-open-maps.mts` แล้วรัน `node tools/e2e/quest-world-open-browser.mjs` เพื่อเปิด Chrome ผ่าน Playwright ตรวจภาพ PNG บนแผนที่ใหญ่ขนาด 128px ตำแหน่งพิกัดจริง, hitbox บนฉาก, ตำแหน่งบนมินิแมป, การคลิกรับ/ส่ง และเวลาสำรวจ 4 วินาที โหมด `--map=town-01` ใช้ตรวจเฉพาะเมืองได้ (ส่งให้ทั้งสองคำสั่ง) หากใช้ sparse checkout ให้ตั้ง `UPCLASS_QA_PUBLIC` เป็นพาธ public ของ checkout ที่มีภาพเกมเดิมครบถ้วน โดยตัว QA จะเลือกภาพใหม่ในสาขานี้ก่อน

อ้างอิงชุดแมพที่เปิด 16 แมพตาม release record 359ea456f และสถานะ G10.97 จาก main รอหัวหน้า Claude ตรวจรวมพร้อมทีม ก่อนตรวจรุ่นออนไลน์ G17.3/G17.23

## ผลทดสอบ

Chrome ผ่าน 25/25 ครอบคลุม 16 แมพ (รอบแรก 24/25 มี Vite รีโหลดหน้าตอนแก้คอมเมนต์ระหว่างตรวจ รันเฉพาะทุ่งใบอ่อนซ้ำผ่าน) · [รายงาน](evidence/browser-report.json) · [ทุ่งใบอ่อนตรวจซ้ำ](evidence/meadow-01-survey-map.jpg) · [เหมืองเกลียวเหล็กพร้อมส่ง](evidence/ironwhorl-quarry-01-survey-ready-map.jpg) · typecheck 3 workspace ผ่าน · เทสต์ย่อย 38/38 · Vite bundle ผ่าน · ตรวจ PNG ขนาด 128 × 128 โปร่งใส 3/3
