# G9.83–84 สุสานเรือวิญญาณ B · S-04

20 ธ.ค. 2026 · Codex · codex/spirit-wreck · โค้ด c746f7a6 และ df0e4340 · รอ Claude Code ตรวจรวม ยังไม่เปิดเบต้า

เจ้าของเลือก [ภาพ B](../art/final/spirit-wreck/selected.png) โทนทะเลแห้งยามพลบค่ำ ผังนี้ต่อจากเหมืองเกลียวเหล็กทางตะวันตกและกังหันกลางผาทางเหนือ

[ภาพรวมจากเกม](../previews/spirit-wreck/overview.jpg) · [ชิ้นภาพ](../previews/spirit-wreck/pieces.png) · [แผนที่โลก](../previews/spirit-wreck/atlas.jpg) · [แผนที่ M](../previews/spirit-wreck/local.jpg)

### ผังและประตู

spirit-wreck-01 ขนาด 7,568 × 4,257 หน่วย เขต S-04 มีพื้นที่ประมาณ 99.45% ของ S-03 เลือกขนาดภาพ 16 ต่อ 9 ใกล้เคียงกัน แยกพื้น 48 แผ่น ภาพโปร่งใส 17 แบบ วาง 1,012 ชิ้นบนผังเดียวกันทั้งไคลเอนต์และเซิร์ฟเวอร์

| ฝั่งสุสาน | วงประตู → จุดมาถึงฝั่งเดียวกัน | คู่ประตู | วงประตู → จุดมาถึงฝั่งเดียวกัน |
|---|---|---|---|
| [เหนือ](../previews/spirit-wreck/north.jpg) wheat-road | (3784,317) → (3784,647) | [กังหันใต้](../previews/spirit-wreck/mill.jpg) wreck-south | (2568,2610) → (2568,2340) |
| [ตะวันตก](../previews/spirit-wreck/west.jpg) ore-road | (444,1945) → (765,1945) | [เหมืองตะวันออก](../previews/spirit-wreck/mine.jpg) wreck-east | (7260,1949) → (6990,1949) |

[ข้างเรือโคมวิญญาณ](../previews/spirit-wreck/ship.jpg) · [สุสานผ้าขาว](../previews/spirit-wreck/veil.jpg) · [ลานระฆัง](../previews/spirit-wreck/bells.jpg)

ศิลาผูกผ้ามีดวงวิญญาณลอย แสงโคมบนเรือสว่างเป็นจังหวะ ชายใบเรือพลิ้ว หมอกบางเคลื่อนเฉพาะจุด เปิด prefers-reduced-motion แล้วค้างไว้ที่ภาพนิ่ง เอฟเฟกต์ไม่มีดาเมจ ตัวเรือกั้นทางเฉพาะส่วนลำเรือ เสาและใบเรือโปร่งลงเมื่อผู้เล่นเดินอยู่ข้างหลัง

### ตรวจรวม

- สาขานี้เริ่มที่ main 4a8fc6c8 รวม codex/ironwhorl-quarry e3a3eb62 ที่ a8444f85 แล้ว มีที่ราบอัสนีบาตและแอ่งจันทร์สะท้อนอยู่ด้วย ถ้ามีผังเดิมแล้วให้ตรวจส่วนต่างก่อนรวม
- เปิด UPCLASS_HOLLOWWOOD, UPCLASS_WEST_FIELDS, UPCLASS_CARAVAN_CAMP, UPCLASS_THUNDER_PLATEAU, UPCLASS_IRONWHORL_QUARRY, UPCLASS_WINDMILL และ UPCLASS_SPIRIT_WRECK เป็น 1 ตรงกันทั้ง build ไคลเอนต์และเซิร์ฟเวอร์ เมื่อขาดตัวใดตัวหนึ่งจะไม่มีประตูเข้าสุสาน เซฟที่อยู่ในห้องนี้กลับเข้าเมืองตามกฎเดิม
- เสนอป้ายแนะนำ Lv.34–39 ธาตุหลักโกสต์ รอยืนยันระดับและธาตุรอง ยังไม่มีมอนสเตอร์ บอส หรือของดรอปในแผนที่นี้ ไม่มีการเปลี่ยนฐานข้อมูลหรือข้อความเครือข่าย
- G9.84 รอตรวจเล่นสองคนพร้อมกันและตรวจเซฟก่อนเปิดเบต้า

### ผลตรวจในเครื่อง

- ตรวจ TypeScript และ build ผ่าน ตรวจตรงกัน 67 ไฟล์รวมทั้งตรวจภาพแผนที่และผังที่สร้างจากต้นฉบับ พื้นที่เดินถึง 77.83% รวมจุดสำคัญทั้งหมด
- ชุดตรวจ 154 ข้อผ่านทั้งเปิดและปิดแมป ตรวจซ้ำหลังปรับทางเดิน 41 ข้อรวมการเดินหลังเสากระโดงและขอบชนตัวเรือ
- ตรวจเส้นทางแผนที่โลก 342 คู่ เดินจากจุดมาถึงไปประตูอื่น 124 เส้นทาง และ 56 เส้นทางภายในสุสาน
- Chrome เดินจากกังหันเข้าทางเหนือ คลิกขวาบน M ไปหน้าเรือ สุสานผ้าขาวและลานระฆัง ตรวจการวาดเอฟเฟกต์ ออกเหมือง ย้อนกลับสุสานแล้วออกกังหัน ตรวจซ้ำฝั่งกังหันด้วย --mill-only

### วิธีตรวจในเครื่อง

รันจากรากคลัง กำหนด PLAYWRIGHT_DIR เป็นโฟลเดอร์ที่มี Playwright และ CHROME_PATH เป็นไฟล์ Chrome สำหรับทดสอบเกมจริงในเครื่อง ใช้พอร์ต 29948 บน 127.0.0.1 และเซฟ SQLite ชั่วคราว

```powershell
npm.cmd run typecheck
node --import tsx previews/spirit-wreck/check.mjs
node --import tsx previews/spirit-wreck/routes.mjs --locked
node --import tsx previews/spirit-wreck/routes.mjs
$keys=@('HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS','WILDWOOD','POLLEN_BELLS','WIND_RISE','MOON_MIRROR','THUNDER_PLATEAU','IRONWHORL_QUARRY','SPIRIT_WRECK')
foreach($k in $keys){[Environment]::SetEnvironmentVariable(('UPCLASS_'+$k),'1','Process')};
node --import tsx --test packages/shared/test/rules/collision.test.ts packages/client/test/spirit-effects.test.ts packages/server/test/world/spirit-wreck.test.ts packages/server/test/world/windmill-bluff.test.ts packages/server/test/world/ironwhorl-quarry.test.ts
npm.cmd run build --workspace @upclass/client
node previews/spirit-wreck/play.mjs packages/client/dist
```

ต้นฉบับและ sources.json อยู่ใน art/final/spirit-wreck สร้างซ้ำจากรากคลังด้วย node เรียกไฟล์ใน previews/spirit-wreck ตามลำดับ sprites.mjs → terrain.mjs → compose.mjs → install.mjs แล้วตรวจ check.mjs ผ่าน tsx
