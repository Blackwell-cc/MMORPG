# เนินรวงลม · w-03

G9.72–73 · Codex · [codex/wind-rise](https://github.com/Blackwell-cc/MMORPG/tree/codex/wind-rise) · โค้ด 68cf1687 · รวม main a6ec9a6b เข้าสาขาแล้ว รอหัวหน้า Claude Code ตรวจรวม ยังไม่เปิดเบต้า

สาขานี้รวม [ทุ่งกระดิ่งเกสร G9.70–71](pollen-bells.md) ที่ 006cb0e9 สำหรับประตูใต้ด้วย ให้ตรวจทั้งสาขาเพื่อให้ได้ห้องที่เชื่อมครบ ประตูเหนือของทุ่งกระดิ่งเกสรจากเดิมที่จองไว้จะเปิดเมื่อเปิดเนินรวงลมเท่านั้น

[ภาพที่เจ้าของรับ](../art/final/wind-rise/selected.png) · [ภาพรวมจากผังเกม](../previews/wind-rise/overview.jpg) · [ชิ้นภาพใหม่](../previews/wind-rise/pieces.png) · [World Map](../previews/wind-rise/atlas.jpg) · [แผนที่ย่อย](../previews/wind-rise/local.jpg)

## ประตูและจุดรับตัว

คู่ประตูใช้ตำแหน่งตามสัดส่วนของขอบแมปต่างกันไม่ถึง 1% วงประตูรัศมี 60 หน่วย จุดรับอยู่ด้านใน เส้นทางเดินข้ามแมปใช้ประตูเปิดที่เชื่อมกลับได้ทั้งสองฝั่ง

| ทางออก | วงประตู → จุดรับในเนินรวงลม | วงประตู → จุดรับฝั่งตรงข้าม |
|---|---|---|
| [เหนือ ด่านธงสุริยัน](../previews/wind-rise/north.jpg) | 3846,297 → 3846,570 | [ใต้ ซากนครสุริยศิลา](../previews/wind-rise/ruins.jpg) 4185,3661 → 4058,3397 |
| [ตะวันออก เสาโคมคู่](../previews/wind-rise/east.jpg) | 5896,1776 → 5607,1776 | [ตะวันตก ป่าโพรงไม้](../previews/wind-rise/forest.jpg) 555,2090 → 840,2090 |
| [ใต้ ธงชายทุ่ง](../previews/wind-rise/south.jpg) | 3143,3403 → 3143,3122 | [เหนือ ทุ่งกระดิ่งเกสร](../previews/wind-rise/bells.jpg) 2989,271 → 2826,508 |

## ภาพและการเดิน

- ขนาด 6,528 × 3,672 หน่วย พื้นกับถนน 42 ชิ้น โหลดตามกล้อง วางวัตถุ 1,198 ตำแหน่ง 119 แบบตามขนาดและหน้าที่ มีขอบชน 189 ตำแหน่ง ทางออกขวาเป็นถนนแนวนอนผ่านเสาโคม เปิดแนวป่าฝั่งตรงข้ามเฉพาะช่องถนน
- [ศิลากระดิ่งลม](../previews/wind-rise/chimes.jpg) ความละเอียด 1,352 × 1,116 จางเหลือ 23% [เมื่อบังตัวละคร](../previews/wind-rise/canopy.jpg) ผ่านหญ้าและ [ลานเข็มทิศ](../previews/wind-rise/compass.jpg) ได้ [ต้นว่าว](../previews/wind-rise/kite.jpg) กันเฉพาะโคน เมล็ดหญ้าปลิวไปตะวันออกใต้วงประตูและตัวละคร ปิดเมื่อระบบขอลดการเคลื่อนไหว
- [ต้นฉบับและที่มา](../art/final/wind-rise/sources.json) เก็บต้นฉบับ Image Gen ภาพโปร่งใสและผังแยกจากไฟล์เกม ใช้วัตถุร่วมจาก six-fields กับทางผ่านของทุ่งใบอ่อน หากแก้ภาพ ให้รัน node ตามลำดับ sprites.mjs, terrain.mjs, compose.mjs และ install.mjs ใน [โฟลเดอร์ประกอบฉาก](../previews/wind-rise/) จากรากคลัง
- **ข้อเสนอ G6.48** ระดับแนะนำ 10–14 บนป้ายและการ์ด ห้อง wind-rise ใช้ EmptyHuntingField ยังไม่มีมอนสเตอร์ บอสหรือดรอป รอเลือกระดับและชนิดมอนสเตอร์ รวมถึงตัวที่รับมือธาตุที่ผู้เล่นนำมาแก้ทางลม

## เปิดและตรวจในเครื่อง

ตั้ง UPCLASS_HOLLOWWOOD, UPCLASS_WEST_FIELDS, UPCLASS_POLLEN_BELLS, UPCLASS_BELL_PINES, UPCLASS_PLUM_RIDGE, UPCLASS_SUN_RUINS และ UPCLASS_WIND_RISE เป็น 1 ทั้งตอน build และตอนเริ่มเซิร์ฟเวอร์ หากขาดตัวใดตัวหนึ่ง ห้องจะปิดทั้งสามฝั่งและเซฟในห้องนี้จะกลับเข้าเมืองเมื่อเข้าระบบ ไม่มีการย้ายฐานข้อมูลหรือเพิ่มข้อความเครือข่าย

คำสั่งด้านล่างตรวจครบ 15 ห้องในเครื่อง ใช้ Playwright เดิมจาก previews/npc-motion-v71 หรือตั้ง PLAYWRIGHT_DIR ให้ชี้ไปยังโฟลเดอร์ที่ติดตั้งไว้ และตั้ง CHROME_PATH หากใช้ Chrome ในเครื่อง

```powershell
npm.cmd run typecheck
node --import tsx previews/wind-rise/check.mjs
node --import tsx previews/wind-rise/routes.mjs --locked
node --import tsx previews/wind-rise/routes.mjs
$keys=@('HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS','WILDWOOD','POLLEN_BELLS','WIND_RISE')
foreach($k in $keys){[Environment]::SetEnvironmentVariable(('UPCLASS_'+$k),'1','Process')};
node --import tsx --test --test-reporter=spec --test-concurrency=1 packages/shared/test/rules/town-01.test.ts packages/client/test/hollowwood-flag.test.ts packages/client/test/v71-art.test.ts packages/client/test/meadow-gate-art.test.ts packages/shared/test/rules/collision.test.ts packages/client/test/world-map.test.ts packages/client/test/minimap-frame.test.ts packages/client/test/click-move.test.ts packages/client/test/bundle-locked-maps.test.ts packages/server/test/beta/client-build.test.ts packages/server/test/world/pollen-bells.test.ts packages/server/test/world/wildwood.test.ts packages/server/test/world/sun-ruins.test.ts packages/server/test/world/plum-ridge.test.ts packages/server/test/world/hollowwood.test.ts packages/server/test/world/west-fields.test.ts packages/server/test/world/bell-pines.test.ts packages/server/test/world/links.test.ts packages/server/test/beta/server.test.ts packages/server/test/world/wind-rise.test.ts
npm.cmd run build
node previews/wind-rise/play.mjs
node coord/check-task-board.mjs
```

ผลตรวจในเครื่องผ่าน 114 ข้อทั้งตอนเปิดและปิดทุกสวิตช์ ตรวจไฟล์เกม 63 ไฟล์ ภาพแผนที่ย่อยและข้อมูลผัง พื้นที่เดินถึง 88.73% ของกรอบแมปที่รัศมีตัวละครจริง ตรวจ 210 คู่เรียงทิศ 88 เส้นทางจากจุดรับไปประตูอื่น และ 72 เส้นทางภายในแมป

Playwright ใช้ 127.0.0.1 พอร์ต 29931 และเซฟชั่วคราว คลิกขวาจากทุ่งใบอ่อนผ่านป่าโพรงไม้ไปเนินรวงลม เดินไปกลับซากนครสุริยศิลาและทุ่งกระดิ่งเกสร แล้วกลับป่าโพรงไม้ ตรวจตำแหน่งรับตัวทุกครั้ง และคลิกขวาบนแผนที่ M ไปหน้าศิลา หลังศิลา ลานเข็มทิศและต้นว่าว ไม่พบหน้าเกมผิดพลาดหรือไฟล์โหลดไม่สำเร็จ การตรวจนี้ใช้ผู้เล่นหนึ่งคน
