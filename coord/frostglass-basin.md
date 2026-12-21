# G9.89–90 แอ่งเกลือเหมันต์ E-05

Codex · 20 ธ.ค. 2026 · codex/frostglass-basin · โค้ด 1c7f8b96 · รอ Claude Code ตรวจรวม ยังไม่เปิดเบต้า

เจ้าของเลือก [แบบ B](../art/final/frostglass-basin/selected.png) และ [ภาพคู่ World Map](../previews/e05-frost-concept/proposal.jpg) ในรอบต่อจาก 9f709d3d ให้สร้างแมปจริงตามขั้นตอนเดิม

[ภาพรวมจากผังเกม](../previews/frostglass-basin/overview.jpg) · [ชิ้นภาพ](../previews/frostglass-basin/pieces.png) · [World Map ในเกม](../previews/frostglass-basin/atlas.jpg)

## ผังและประตู

frostglass-basin-01 ขนาด 7,840 × 4,410 หน่วย ประมาณ 107.35% ของสุสานเรือวิญญาณ พื้น 63 แผ่น ภาพโปร่งใส 19 แบบ วาง 1,000 จุด มีจุดสำคัญ 6 จุด พื้นที่เดินถึง 82.41%

- แอ่งเกลือฝั่งตะวันตก seabed-lamps วงประตู (460,2432) มาถึง (792,2432) ↔ สุสานเรือฝั่งตะวันออก salt-east วงประตู (7240,2348) มาถึง (6970,2348)
- วางประตูที่ระดับแนวชายแอ่งเดียวกันประมาณ 55.15% ของความสูง ทางต่อเป็นทรายม่วงเทา โคมไม้และเปลือกหอย
- ทิศอื่นยังไม่มีประตูทางออก มีลานเดินวนและจุดอ้อมผาสั้นตามภาพที่รับ

## ภาพและเอฟเฟกต์

เริ่มด้วยทรายทะเลแห้งทางตะวันตก เพิ่มเกลือและน้ำแข็งบางไปทางตะวันออก มีระฆังผลึก ถังพักน้ำ ลานเกลือ รถเข็น คราด ไห และพืชน้ำค้างแข็ง ประกายผลึกและละอองเกลือเคลื่อนในกล้อง หยุดเมื่อเปิด prefers-reduced-motion ไม่มีดาเมจหรือระบบพื้นลื่นใหม่

World Map ใช้ packages/client/public/art/atlas/world-v3.webp จากภาพที่เจ้าของรับ ตรวจสอดคล้องกับระฆัง ลานเกลือและถังพักน้ำในฉาก ใน world-manifest.json ผูกครบ 20 ฉาก ระบบสีซีดและล็อกตามสถานะห้องยังใช้กลไกเดิม

## สิ่งที่ต้องตรวจรวม

- สาขานี้เริ่มจาก main 34738c6a รวม codex/e05-frost-concept 9f709d3d ที่ ded1f43a มีสุสานเรือ เหมือง ที่ราบอัสนีบาต แอ่งจันทร์ และ World Map ฉบับที่รับอยู่ด้วย
- ต้องเปิด UPCLASS_SPIRIT_WRECK และเงื่อนไขแมปข้างเคียงเดิมครบ รวม UPCLASS_FROSTGLASS_BASIN=1 ทั้งตอน build ไคลเอนต์และตอนรันเซิร์ฟเวอร์
- ถ้าปิดสวิตช์แอ่งเกลือ ห้องและประตูเข้าสุสานด้านนี้ไม่เปิด ผู้เล่นที่บันทึกไว้ในแอ่งเกลือเข้าเมืองตามกลไกเดิม
- เสนอป้ายแนะนำ Lv.36–41 ธาตุหลักน้ำแข็ง รอยืนยันเลเวลและมอนสเตอร์ ยังไม่เพิ่มมอน บอส ดรอป NPC ข้อความเครือข่ายหรือ DB
- G9.90 รอ Claude Code ตรวจรวม ทดสอบเล่นสองคนและตรวจเซฟก่อนเปิดเบต้า

## ผลตรวจ

TypeScript และ build ผ่าน ชุดทดสอบ 160 ข้อผ่านทั้งเปิดและปิดแมป ตรวจเส้นทางโลก 380 คู่ เดินจากจุดมาถึงไปประตูอื่น 128 เส้นทาง และตรวจ 42 เส้นทางระหว่างจุดสำคัญภายในแอ่งเกลือ ผ่านทั้งหมด

Chrome ทดสอบคลิกขวาบน World Map จากทุ่งใบอ่อนเดินผ่านห้องจริงไปแอ่งเกลือ คลิกขวาบนแผนที่ M เดินไป [ระฆัง](../previews/frostglass-basin/bell.jpg) [น้ำแข็งบาง](../previews/frostglass-basin/ice.jpg) [ลานเกลือ](../previews/frostglass-basin/pan.jpg) และ [สมอ](../previews/frostglass-basin/anchor.jpg) ย้อนออกสุสานและกลับเข้าแอ่งเกลือ ตรวจเอฟเฟกต์ประกายผลึกปรากฏหลายเฟรม

[ทางเข้าแอ่งเกลือ](../previews/frostglass-basin/west.jpg) · [ฝั่งสุสาน](../previews/frostglass-basin/wreck.jpg) · [ย้อนเข้าแอ่งเกลือ](../previews/frostglass-basin/return.jpg)

## วิธีตรวจ

รันจากรากคลัง ตั้ง PLAYWRIGHT_DIR เป็นโฟลเดอร์ที่มี Playwright และ CHROME_PATH เป็นไฟล์ Chrome สำหรับตรวจผ่านหน้าจอเกม เซิร์ฟเวอร์ทดสอบฟังเฉพาะ 127.0.0.1 พอร์ต 29956 ใช้เซฟ SQLite และรหัสสุ่มแยก

```powershell
npm.cmd run typecheck
node --import tsx previews/frostglass-basin/check.mjs
node --import tsx previews/frostglass-basin/routes.mjs --locked
node --import tsx previews/frostglass-basin/routes.mjs
$keys=@('HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS','WILDWOOD','POLLEN_BELLS','WIND_RISE','MOON_MIRROR','THUNDER_PLATEAU','IRONWHORL_QUARRY','SPIRIT_WRECK','FROSTGLASS_BASIN')
foreach($k in $keys){[Environment]::SetEnvironmentVariable(('UPCLASS_'+$k),'1','Process')};
node --import tsx --test packages/shared/test/rules/collision.test.ts packages/client/test/frost-effects.test.ts packages/server/test/world/frostglass-basin.test.ts packages/server/test/world/spirit-wreck.test.ts
npm.cmd run build --workspace @upclass/client
node previews/frostglass-basin/play.mjs packages/client/dist
```

สร้างภาพซ้ำจากรากคลังด้วยไฟล์ previews/frostglass-basin ตามลำดับ sprites.mjs → terrain.mjs → compose.mjs → install.mjs และ world.mjs แล้วตรวจ check.mjs ผ่าน tsx
