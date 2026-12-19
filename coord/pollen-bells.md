# ทุ่งกระดิ่งเกสร · w-05

G9.70–71 · Codex · [codex/pollen-bells](https://github.com/Blackwell-cc/MMORPG/tree/codex/pollen-bells) · โค้ด bcd1ce74 รวม main 90f914e3 แล้วบนสาขาทีม รอหัวหน้า Claude ตรวจรวม ยังไม่เปิดเบต้า

เจ้าของรับแนวทุ่งแฟรี่และขอหมอกเพิ่ม ชื่อทุ่งกระดิ่งเกสรอิงดอกไม้ประจำพื้นที่ ใช้ขนาด 6,208 × 3,492 หน่วยเท่าบันไดป่า กล้องเดิม ทางตะวันออกเปิดคู่เดียว เหนือเนินรวงลมและใต้แอ่งกังหันน้ำเป็นทางสำรองที่ไม่มีปลายทาง ตะวันตกไม่มีประตู

| จุด | วงประตู | จุดรับตัว |
|---|---|---|
| บันไดป่า ตะวันตก pollen-path | 461,1596 | 861,1588 |
| ทุ่งกระดิ่งเกสร ตะวันออก stair-return | 5607,1596 | 5309,1663 |

- [ต้นฉบับ](../art/final/pollen-bells/) จาก Image Gen ตามภาพที่เจ้าของเลือก selected.png และ world-study.png ภาพแยก garden.png มีดอกกระดิ่ง บ่อบัว และกอดอกไม้สองแบบ ใช้วัตถุร่วมจาก six-fields และทางดินทุ่งใบอ่อน
- [ตัวประกอบภาพ](../previews/pollen-bells/) พื้น 35 ชิ้น โหลดตามกล้อง 2,255 ตำแหน่ง 112 แบบตามขนาดและหน้าที่ ขอบชน 198 ชิ้น พุ่มกระดิ่งจางเหลือ 24% เมื่อบังตัวละคร เดินผ่านดอกไม้ได้ บ่อบัวกันเฉพาะขอบน้ำและเรือ
- [หมอกและเกสร](../packages/client/src/art/world/paint-pollen.ts) ใช้เวลาและพิกัดโลก วาดใต้ตัวละครกับจุดคลิก เคลื่อนไหวน้อยลงตามการตั้งค่าระบบ ภาพโลกใหม่ใช้เฉพาะเมื่อเปิดห้อง ส่วนเขตที่ยังปิดคงกุญแจและลดสี
- ห้อง pollen-bells ใช้ EmptyHuntingField ระบบตั๋ว เซฟและการกลับเข้าเกมเดิม ไม่มีข้อความ เศรษฐกิจ หรือฐานข้อมูลใหม่ ปิดสวิตช์แล้วสร้างหน้าเกมและเปิดเซิร์ฟเวอร์ด้วยค่าเดียวกัน จะกลับใช้ผังบันไดป่าเดิมและเซฟในทุ่งกลับเข้าเมือง
- **ข้อเสนอ G6.47** ระดับแนะนำ 8–12 ยังไม่มีมอน ดรอป หรือบอสจริง เสนอภูตเกสรแถวม่านหมอก กบใบบัวริมบ่อ กระต่ายทุ่งลานรวงทองและด้วงเปลือกสนชายป่าฝั่งขวา เว้นระยะจากวงประตูและจุดรับตัว

[ภาพรวม](../previews/pollen-bells/overview.jpg) · [แผนที่โลก](../previews/pollen-bells/atlas.jpg) · [แผนที่ย่อย](../previews/pollen-bells/local.jpg) · [คลิปริมบ่อ](../previews/pollen-bells/pollen.mp4) · [หมอก](../previews/pollen-bells/mist.jpg) · [หลังดอกกระดิ่ง](../previews/pollen-bells/bells.jpg) · [ทางเข้า](../previews/pollen-bells/east.jpg) · [ทางกลับ](../previews/pollen-bells/stairs.jpg)

## วิธีตรวจจากรากคลัง

เปิดขั้นต่ำด้วย UPCLASS_HOLLOWWOOD=1, UPCLASS_WEST_FIELDS=1 และ UPCLASS_POLLEN_BELLS=1 ตอน build และตอนเริ่มเซิร์ฟเวอร์ กรณีตรวจเส้นทางครบ 14 ห้องใช้สวิตช์ทั้งหมดด้านล่าง ตั้ง PLAYWRIGHT_DIR ไปยังโฟลเดอร์ที่มี Playwright และ CHROME_PATH ไปยัง Chrome ถ้าเครื่องไม่ได้ติดตั้งในตำแหน่งปกติ

```powershell
npm.cmd run typecheck
node --import tsx previews/pollen-bells/check.mjs
node --import tsx previews/pollen-bells/routes.mjs --locked
node --import tsx previews/pollen-bells/routes.mjs
$keys=@('HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS','WILDWOOD','POLLEN_BELLS')
foreach($k in $keys){[Environment]::SetEnvironmentVariable(('UPCLASS_'+$k),'1','Process')};
node --import tsx --test --test-reporter=spec --test-concurrency=1 packages/shared/test/rules/town-01.test.ts packages/client/test/hollowwood-flag.test.ts packages/client/test/v71-art.test.ts packages/client/test/meadow-gate-art.test.ts packages/shared/test/rules/collision.test.ts packages/client/test/world-map.test.ts packages/client/test/minimap-frame.test.ts packages/client/test/click-move.test.ts packages/client/test/bundle-locked-maps.test.ts packages/server/test/beta/client-build.test.ts packages/server/test/world/pollen-bells.test.ts packages/server/test/world/wildwood.test.ts packages/server/test/world/sun-ruins.test.ts packages/server/test/world/plum-ridge.test.ts packages/server/test/world/hollowwood.test.ts packages/server/test/world/west-fields.test.ts packages/server/test/world/bell-pines.test.ts packages/server/test/world/links.test.ts packages/server/test/beta/server.test.ts
npm.cmd run build
node previews/pollen-bells/play.mjs
node coord/check-task-board.mjs
```

ผ่าน 107 ข้อต่อชุดเมื่อปิดทั้งหมดและเปิดทั้งหมด ตรวจภาพกับข้อมูลเกม 58 ไฟล์และมินิแมป พื้นที่เดินถึง 84.54% ที่รัศมีตัวละครจริง ตรวจ 182 คู่เรียงทิศ 70 เส้นทางจากจุดรับถึงทางออกและ 42 เส้นทางภายในทุ่ง Playwright เปิดเฉพาะ 127.0.0.1:29891 ด้วยเซฟชั่วคราว คลิกขวาจากทุ่งใบอ่อนผ่านหมู่บ้านและบันไดป่าไป w-05 ใช้ M เดินริมบ่อ ม่านหมอก ใต้ดอกกระดิ่ง และกลับบันไดป่าที่จุดรับ ตรวจข้อผิดพลาดและการโหลดภาพ

ไฟล์เกมประกอบไว้แล้ว หากแก้ต้นฉบับให้รัน node ตามลำดับ sprites.mjs, terrain.mjs, compose.mjs และ install.mjs ใน previews/pollen-bells โดยมี art/final/six-fields และภาพเดิมครบ หากต้องการบันทึกคลิป ตั้ง POLLEN_CLIP=1 สำหรับ play.mjs แล้วใช้ ffmpeg -framerate 10 -i test-results/pollen-clip/%03d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart -an test-results/pollen.mp4
