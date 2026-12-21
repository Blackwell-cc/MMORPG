# G9.81–82 เหมืองเกลียวเหล็ก A · S-03

20 ธ.ค. 2026 · Codex · codex/ironwhorl-quarry · โค้ด 4565fb38 · รอ Claude Code ตรวจรวม ยังไม่เปิดเบต้า

เจ้าของเลือก [แบบ A](../art/final/ironwhorl-quarry/selected.png) ให้สร้างแมปเดินได้ เชื่อมค่ายกระโจมและที่ราบอัสนีบาต และเพิ่มเอฟเฟกต์รถแร่กับประกายไฟ

[ภาพรวมจากผังเกม](../previews/ironwhorl-quarry/overview.jpg) · [ชิ้นภาพ](../previews/ironwhorl-quarry/pieces.png) · [แผนที่โลก](../previews/ironwhorl-quarry/atlas.jpg) · [แผนที่ M](../previews/ironwhorl-quarry/local.jpg)

### ผังและประตู

ironwhorl-quarry-01 ขนาด 7,584 × 4,266 หน่วย ตามสัดส่วนเขต S-03 บนแผนที่โลก ประมาณ 113% ของ S-02 และ 85% ของค่ายกระโจม แยกพื้น 48 แผ่น ภาพโปร่งใส 19 แบบ วาง 1,230 ชิ้น ใช้ผังชนร่วมกันระหว่างเกมและเซิร์ฟเวอร์

| ฝั่งเหมือง | วงประตู → จุดมาถึงฝั่งเดียวกัน | คู่ประตู | วงประตู → จุดมาถึงฝั่งเดียวกัน |
|---|---|---|---|
| [เหนือ](../previews/ironwhorl-quarry/north.jpg) camp-road | (3792,317) → (3792,648) | [ค่ายใต้](../previews/ironwhorl-quarry/camp.jpg) mine-descent | (4104,4317) → (4104,4050) |
| [ตะวันตก](../previews/ironwhorl-quarry/west.jpg) storm-road | (445,1949) → (767,1949) | [ที่ราบตะวันออก](../previews/ironwhorl-quarry/storm.jpg) mine-east | (6850,1834) → (6590,1834) |

[ลานเกลียวเหล็ก](../previews/ironwhorl-quarry/spiral.jpg) · [ปั้นจั่น](../previews/ironwhorl-quarry/crane.jpg) · [โรงตีเหล็ก](../previews/ironwhorl-quarry/forge.jpg) · [รถแร่และประกายไฟ](../previews/ironwhorl-quarry/smith.jpg)

รถแร่เคลื่อนกลับไปมาตามรางและเรียงลำดับภาพกับผู้เล่นตามตำแหน่งล้อ ข้ามรางได้ ประกายไฟออกสองจังหวะบนทั่ง ทั้งสองอย่างหยุดเมื่อเปิด prefers-reduced-motion ไม่มีดาเมจ

### สิ่งที่ต้องตรวจรวม

- สาขานี้ต่อจาก codex/thunder-plateau 4cd39a6f ซึ่งมีแอ่งจันทร์สะท้อน และรวม main 487c1691 แล้ว เลี่ยงการนำผังเก่ามาลงซ้ำ ตรวจสวิตช์ทั้ง build ไคลเอนต์และเซิร์ฟเวอร์ให้ตรงกัน
- เปิด UPCLASS_HOLLOWWOOD, UPCLASS_WEST_FIELDS, UPCLASS_CARAVAN_CAMP, UPCLASS_THUNDER_PLATEAU และ UPCLASS_IRONWHORL_QUARRY เป็น 1 ถ้าขาดตัวใดตัวหนึ่งเหมืองจะปิด ไม่มีประตูฝั่งค่ายและที่ราบเข้าหาเหมือง ผู้เล่นที่เซฟในเหมืองกลับเข้าเมืองตามกฎเดิม
- เสนอป้ายแนะนำ Lv.32–37 ธาตุเหล็กและดิน รอเจ้าของยืนยัน ยังไม่มีมอนสเตอร์ บอส หรือของดรอป ไม่เพิ่มตารางฐานข้อมูลหรือข้อความเครือข่าย
- G9.82 รอตรวจเล่นสองคนพร้อมกัน สลับห้องและตรวจเซฟก่อนเปิดเบต้า

### ผลตรวจในเครื่อง

TypeScript และ build ผ่าน ชุดตรวจ 140 ข้อผ่านทั้งเปิดและปิด ตรวจ 69 ไฟล์พร้อมภาพแผนที่และผัง สัดส่วนพื้นที่เดินถึง 75.09% รวมจุดสำคัญ 6 จุด ตรวจ 306 คู่เส้นทางโลก เดินจากจุดมาถึงไปทางออก 114 เส้นทาง และ 56 เส้นทางภายในเหมือง

ทดสอบกับ Chrome และเซิร์ฟเวอร์ชั่วคราวบน 127.0.0.1 ด้วย SQLite แยก เริ่มทุ่งใบอ่อน ผ่านหมู่บ้านและค่ายเข้าเหมือง คลิกเดินในแผนที่ M ตรวจรถเคลื่อนและประกายไฟ ข้ามไปที่ราบ ย้อนกลับเหมืองแล้วออกค่าย ตรวจซ้ำฝั่งค่ายด้วย --camp

### วิธีทดสอบ

รันจากรากคลัง กำหนด PLAYWRIGHT_DIR ให้ชี้ไปยังโฟลเดอร์ที่มี Playwright และ CHROME_PATH ที่ไฟล์ Chrome สำหรับตรวจผ่านเกม

```powershell
npm.cmd run typecheck
node --import tsx previews/ironwhorl-quarry/check.mjs
node --import tsx previews/ironwhorl-quarry/routes.mjs --locked
node --import tsx previews/ironwhorl-quarry/routes.mjs
$keys=@('HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS','WILDWOOD','POLLEN_BELLS','WIND_RISE','MOON_MIRROR','THUNDER_PLATEAU','IRONWHORL_QUARRY')
foreach($k in $keys){[Environment]::SetEnvironmentVariable(('UPCLASS_'+$k),'1','Process')};
node --import tsx --test packages/shared/test/rules/collision.test.ts packages/client/test/iron-effects.test.ts packages/server/test/world/ironwhorl-quarry.test.ts packages/server/test/world/caravan-camp.test.ts packages/server/test/world/thunder-plateau.test.ts
npm.cmd run build --workspace @upclass/client
node previews/ironwhorl-quarry/play.mjs packages/client/dist
```

ต้นฉบับพร้อม sources.json อยู่ใน art/final/ironwhorl-quarry สร้างซ้ำด้วย node จาก previews/ironwhorl-quarry ตามลำดับ sprites.mjs → terrain.mjs → compose.mjs → install.mjs แล้วตรวจ check.mjs ผ่าน tsx
