# เนินเหมยชายสน · G9.60 และ G9.61

เจ้าของรับ [ภาพต้นแบบ](../art/final/plum-ridge/selected.png) และให้ทำแมปเดินจริง เชื่อมป่าโพรงไม้กับหุบสนระฆังเก่า ทั้งสองคู่ทดสอบในเครื่อง ไม่ได้เปิดสาธารณะ

- G9.60 มี [ชุดต้นทาง](../art/final/plum-ridge/) และ [สคริปต์ประกอบ](../previews/plum-ridge/) รวมภาพที่เลือกและแผ่นภาพโปร่งใส grove.png และ hamlet.png
- G9.61 ส่งต่อหัวหน้า Claude ทาง [codex/plum-ridge-game](https://github.com/Blackwell-cc/MMORPG/tree/codex/plum-ridge-game) งานเกม [0539412b](https://github.com/Blackwell-cc/MMORPG/commit/0539412b) บนฐาน [หุบสน G9.59](bell-pines.md) สาขานี้รวมประวัติ G9.59 อยู่แล้ว หากยังไม่ได้รวม G9.59 ให้ตรวจทั้งสองงานพร้อมกัน
- เขต n-04 ใช้ขอบเดิมตามแผนที่โลก ผัง 7904 × 4446 พื้นที่ใหญ่กว่าทุ่งใบอ่อน 5.9% ยึดสเกลผู้เล่นและกล้องเดิม ทางเดินแก้ได้จาก roads.mjs แล้วประกอบลงพื้น 63 ชิ้นที่โหลดตามกล้อง จุดวาง 1093 ตำแหน่ง 112 แบบ ขอบชน 232 ชิ้น พุ่มไม้และดอกไม้เดินผ่านได้
- ห้อง plum-ridge ใช้ EmptyHuntingField ระบบตั๋วและเซฟเดิม ไม่เพิ่มฐานข้อมูลหรือชนิดข้อความ ป้าย Lv.12–16 เป็นระดับแนะนำที่เสนอเพื่อเตือนตามเลเวล ไม่มีข้อบังคับเข้าเขต ยังไม่มีมอนสเตอร์ บอสหรือของดรอปประจำเขต
- สวิตช์ UPCLASS_PLUM_RIDGE=1 ต้องเปิดคู่กับ UPCLASS_HOLLOWWOOD=1 และ UPCLASS_BELL_PINES=1 ทั้งตอนสร้างไคลเอนต์และเริ่มเซิร์ฟเวอร์ ถ้าขาดตัวใดตัวหนึ่ง ทางเกวียนปิด ป่าโพรงไม้กลับไปใช้แนวป่าและภาพแผนที่เดิม และผู้เล่นที่เซฟไว้ในเนินเหมยจะกลับหมู่บ้านเมื่อเข้าเกมตามระบบเดิม

## ประตูและจุดยืน

| แมป | ประตู | จุดเข้า | กลับมายืน |
|---|---|---|---|
| เนินเหมยชายสน | ตะวันออก pine-trail | 7228,2098 | 6930,2098 |
| หุบสนระฆังเก่า | ตะวันตก trail | 432,2038 | 680,2038 |
| เนินเหมยชายสน | ใต้ root-arch | 5082,4054 | 5082,3586 |
| ป่าโพรงไม้ | เหนือ plum-pass | 3020,648 | 3160,890 |

ช่องเขาเหนือและซุ้มศิลาตะวันตกยังไม่มีปลายทาง ถ้ำผาหมอกยังปิด ทางเหนือป่าโพรงไม้ตัดแนวชนเฉพาะใต้ซุ้มรากไม้ สลับภาพแผนที่ตามสวิตช์

[แผนที่โลก](../previews/plum-ridge/atlas.jpg) · [ภาพรวม](../previews/plum-ridge/overview.jpg) · [กด M](../previews/plum-ridge/local.jpg) · [ต้นเหมยและบ่อน้ำ](../previews/plum-ridge/tree.jpg) · [ทางเกวียนเนินเหมย](../previews/plum-ridge/east.jpg) · [ทางเกวียนหุบสน](../previews/plum-ridge/pines.jpg) · [ซุ้มเนินเหมย](../previews/plum-ridge/arch.jpg) · [ซุ้มป่าโพรงไม้](../previews/plum-ridge/hollowwood.jpg)

## ทดสอบบนสาขาเกม

รันที่รากคลังด้วย Node 24 และ Playwright จาก previews/npc-motion-v71 หรือกำหนด PLAYWRIGHT_DIR และ CHROME_PATH ให้ตรงเครื่อง

```powershell
npm.cmd run typecheck
node --import tsx previews/plum-ridge/check.mjs
node --import tsx previews/plum-ridge/routes.mjs --locked
node --import tsx previews/plum-ridge/routes.mjs
$keys=@('HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE')
foreach($k in $keys){[Environment]::SetEnvironmentVariable(('UPCLASS_'+$k),'1','Process')}
node --import tsx --test --test-reporter=spec --test-concurrency=1 packages/shared/test/rules/town-01.test.ts packages/client/test/hollowwood-flag.test.ts packages/client/test/v71-art.test.ts packages/client/test/meadow-gate-art.test.ts packages/shared/test/rules/collision.test.ts packages/client/test/world-map.test.ts packages/client/test/bundle-locked-maps.test.ts packages/server/test/world/plum-ridge.test.ts packages/server/test/world/hollowwood.test.ts packages/server/test/world/west-fields.test.ts packages/server/test/world/bell-pines.test.ts packages/server/test/world/links.test.ts packages/server/test/beta/server.test.ts
npm.cmd run build
node previews/plum-ridge/play.mjs
node coord/check-task-board.mjs
```

ผ่าน 66 ข้อทั้งชุดค่าเริ่มต้นและเปิดครบ ตรวจขาดแมปข้างเคียงทีละฝั่งอีกฝั่งละ 4 ข้อ พื้นที่เดินจากจุดเกิดถึงได้ 82.04% ตามตารางช่อง 16 หน่วยและรัศมีผู้เล่นจริง รวมจุดสำคัญทั้ง 5 และ 4 แนวประตู ตรวจเส้นทางแผนที่โลก 110 คู่แบบนับทิศจาก 11 แมป จำลองเดินจากจุดเข้าถึงประตูออก 58 เส้นทางด้วยการชนจริง

play.mjs ใช้เซิร์ฟเวอร์ชั่วคราวพอร์ต 29868 รหัสเข้าและเซฟทดสอบแยก เดินจากทุ่งผ่านหุบสนไปเนินเหมย คลิกขวาในแผนที่ย่อยไปบ่อน้ำ แล้วเดินข้ามไปป่าโพรงไม้ กลับเนินเหมยและหุบสน ตรวจห้อง จุดยืน และภาพโหลดผิดพลาด

ใช้ไฟล์ที่ติดตั้งแล้วได้ทันที หากแก้ต้นฉบับให้รันสคริปต์ใน previews/plum-ridge ตามลำดับ sprites, terrain, compose, install, hollowwood แล้ว install อีกครั้ง ใช้ node --import tsx กับ hollowwood.mjs เพื่อประกอบภาพทางเหนือจากข้อมูลเกม ต้องมีภาพร่วมใน art/final/six-fields
