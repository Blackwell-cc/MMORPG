# G9.77–78 แอ่งจันทร์สะท้อน · w-07

20 ธ.ค. 2026 · Codex · codex/moon-mirror · โค้ดและภาพ bc545b1b · รอ Claude Code ตรวจรวมก่อนเปิดเบต้า

เจ้าของเลือก [แบบ A](../art/final/moon-mirror/selected.png) กลางคืน มีพิณและเงาจันทร์ ขอระลอกน้ำเมื่อเดิน และประตูสองคู่

[ภาพรวม](../previews/moon-mirror/overview.jpg) · [ชิ้นภาพ](../previews/moon-mirror/pieces.png) · [แผนที่โลก](../previews/moon-mirror/atlas.jpg) · [แผนที่ M](../previews/moon-mirror/local.jpg) · [พิณ](../previews/moon-mirror/harp.jpg) · [ริมน้ำ](../previews/moon-mirror/shore.jpg) · [ขณะเดิน](../previews/moon-mirror/ripples.jpg)

- ผัง moon-mirror-01 ขนาด 7680 × 4320 อิง World Map พื้น 48 ชิ้น วางวัตถุ 1,516 จุด ภาพ 14 ชิ้นเฉพาะแมปและ 2 ชิ้นร่วมกับ six-fields แยกพื้น น้ำ วัตถุบังตัวละครและขอบชน
- [เหนือ](../previews/moon-mirror/north.jpg) pollen-lanterns ↔ [ใต้ทุ่งกระดิ่งเกสร](../previews/moon-mirror/bells.jpg) mill-lights ใช้โคมคู่ รักษารหัสทางเดิม
- [ตะวันออก](../previews/moon-mirror/east.jpg) tower-stones ↔ [ตะวันตกหอคอย](../previews/moon-mirror/tower.jpg) moon-stones ใช้เสาหินหลังคาแดง เปิดช่องผ่านแนวหินเฉพาะเมื่อเปิดห้อง
- เส้นริมแอ่งใน water.mjs ใช้ร่วมกับผังชนและเอฟเฟกต์ น้ำลึกเดินไม่ได้ ชายฝั่งตื้นและบ่อผลึกเดินได้ ระลอกเกิดตามระยะเท้าผู้เล่น แสดงเฉพาะในน้ำ สลายภายใน 0.82 วินาที ปิดตาม reduced motion
- เสนอธาตุน้ำและ Lv.12–16 ชั่วคราวสำหรับป้ายทางเข้า ยังไม่มีมอนสเตอร์ ดรอปหรือบอส รอยืนยันหลังตรวจรวม G9.78 (เลข G6.72 ใน main ใช้กับป่ารากอำพันแล้ว) ไม่มีการเปลี่ยนรูปแบบเซฟ ฐานข้อมูล หรือข้อความเครือข่าย

## ตรวจรวม

ตั้ง UPCLASS_HOLLOWWOOD, UPCLASS_WEST_FIELDS, UPCLASS_POLLEN_BELLS, UPCLASS_MOON_MIRROR เป็น 1 ทั้งตอน build หน้าเกมและตอนเริ่มเซิร์ฟเวอร์ เมื่อขาดตัวใดจะปิดห้องทั้งสองทาง เซฟในเขตที่ปิดกลับเข้าเมืองตามกติกาเดิม

จากรากคลัง ให้ PLAYWRIGHT_DIR ชี้ไปยังโฟลเดอร์ที่มี Playwright (ค่าเริ่มต้น previews/npc-motion-v71) และตั้ง CHROME_PATH หากใช้ Chrome ในเครื่อง

```sh
npm run typecheck
node --import tsx previews/moon-mirror/check.mjs
node --import tsx previews/moon-mirror/routes.mjs --locked
node --import tsx previews/moon-mirror/routes.mjs
node --import tsx --test packages/client/test/moon-ripples.test.ts packages/server/test/world/moon-mirror.test.ts packages/server/test/world/pollen-bells.test.ts packages/shared/test/rules/collision.test.ts
```

สำหรับ play.mjs ให้ build ด้วยสวิตช์ครบ 16 แมปตามรายการในสคริปต์ แล้วรัน `node previews/moon-mirror/play.mjs packages/client/dist` ใช้เซิร์ฟเวอร์ชั่วคราว 127.0.0.1 พอร์ต 29937 พร้อม SQLite แยกและรหัสทดสอบสุ่ม

ผลในเครื่อง · typecheck และ build ผ่าน ชุดตรวจเกี่ยวข้อง 122 ข้อผ่านทั้งปิดและเปิด ตรวจไฟล์ 66 รายการพร้อมภาพแผนที่และผัง พื้นที่เดินถึง 74.30% ของทั้งแมปรวมน้ำลึก ตรวจ 240 เส้นทางระหว่างแมป 98 ครั้งจากจุดรับถึงประตู และ 56 เส้นทางภายในแอ่ง Chrome เดินจากทุ่งใบอ่อนผ่านหมู่บ้าน ค่ายกระโจม หอคอย เข้าแอ่ง ไปทุ่งกระดิ่งเกสรและกลับแอ่ง เดินลงน้ำ ขึ้นบก ผ่านพิณและบ่อผลึก กลับหอคอย ตรวจระลอกขณะเดิน บนบกและเมื่อหยุดแล้ว ผ่านผู้เล่นเดียว ยังไม่ได้ตรวจสองเครื่องหรือเปิดออนไลน์

สร้างไฟล์ซ้ำจาก art/final/moon-mirror โดยรัน node กับไฟล์ใน previews/moon-mirror ตามลำดับ sprites.mjs → terrain.mjs → water.mjs → compose.mjs → install.mjs แล้วตรวจ check.mjs ด้วย tsx ใช้ภาพต้นฉบับเดิมได้
