# ป่าพฤกษาบรรพกาล · G9.66 และ G9.67

เจ้าของรับ [ภาพต้นแบบ](../art/final/wildwood/selected.png) ของเขต w-01 และให้เชื่อมประตูขวากับซากนครสุริยศิลา w-02 เปิดเพียงคู่นี้ เหนือเป็นช่องเขาคบไฟคู่ ใต้เป็นเสาศิลาเถาวัลย์ ทั้งสองยังไม่มีปลายทาง ตะวันตกเป็นขอบทวีป

- G9.66 [ชุดภาพต้นทาง](../art/final/wildwood/) และ [สคริปต์ประกอบ](../previews/wildwood/) เก็บภาพที่เลือกไว้ใน selected.png ต้นพฤกษาใน elder.png น้ำตก กวางศิลา ขอนไม้เห็ดแดง และเสาหินใน relics.png แยกเป็น WebP โปร่งใส 5 ชิ้น ใช้ซุ้มรากไม้ร่วมกับซากนครและใช้กลุ่มต้นไม้จากเนินเหมยและ six-fields
- ขนาด 10,080 × 5,670 หน่วย วัดพื้นที่ในเส้นเขต w-01 ได้ประมาณ 2.01 เท่าของ w-02 ใช้ขนาดตัวละครและกล้องเดิม ทางเดินแก้แยกใน roads.mjs แล้วประกอบลงพื้น 88 ชิ้น โหลดตามกล้อง วัตถุ 1,643 ตำแหน่ง 113 แบบตามขนาดและหน้าที่ ขอบชน 297 ชิ้น พุ่มต้นพฤกษาจางเหลือความทึบ 28% ขณะบังผู้เล่น เดินผ่านใต้พุ่มและดอกไม้ได้
- G9.67 [โค้ดเกม 72558074](https://github.com/Blackwell-cc/MMORPG/commit/725580745e5db60e133f074d72ba94d11a350729) และ [ปรับความทึบ fc85bc41](https://github.com/Blackwell-cc/MMORPG/commit/fc85bc4122f96e7195888004b8e1e3cb6749e99f) ใน [codex/wildwood-game](https://github.com/Blackwell-cc/MMORPG/tree/codex/wildwood-game) รอหัวหน้า Claude ตรวจรวม ใช้ปลายสาขาเพื่อรับผลตรวจด้วย สาขานี้รวม [ซากนคร G9.65](sun-ruins.md) ที่เป็นฐานของประตูคู่นี้ไว้แล้ว หากยังไม่รวม G9.65 ให้ตรวจทั้งสองงานด้วยกัน รวมการตรวจ MAP_ROOMS ของ G17.23 ไว้ด้วย
- ห้อง wildwood ใช้ EmptyHuntingField และระบบตั๋วกับเซฟเดิม ไม่มีข้อความหรือฐานข้อมูลใหม่ Lv.16–20 เป็นระดับแนะนำ ยังไม่มีมอนสเตอร์ บอส หรือไอเทมดรอป
- ต้องใช้ค่า UPCLASS_WILDWOOD=1, UPCLASS_SUN_RUINS=1, UPCLASS_PLUM_RIDGE=1, UPCLASS_BELL_PINES=1 และ UPCLASS_HOLLOWWOOD=1 ตรงกันเมื่อสร้างหน้าเกมและเริ่มเซิร์ฟเวอร์ ปิดสวิตช์ป่าแล้วสร้างหน้าเกมและเริ่มเซิร์ฟเวอร์ด้วยค่าใหม่ ประตูตะวันตกของซากนครกลับเป็นจุดปิด เซฟที่อยู่ในป่ากลับเข้าหมู่บ้านตามระบบเดิม ยังไม่เปิดเบต้าสาธารณะ

| แมป | ประตู | วงเข้า (x,y) | ข้ามกลับมายืน (x,y) |
|---|---|---|---|
| ป่าพฤกษาบรรพกาล | ตะวันออก sun-arch | 8772,2892 | 8470,2922 |
| ซากนครสุริยศิลา | ตะวันตก wildwood | 918,2038 | 1151,2038 |

[ภาพรวม](../previews/wildwood/overview.jpg) · [แผนที่โลก](../previews/wildwood/atlas.jpg) · [แผนที่ย่อย](../previews/wildwood/local.jpg) · [ประตูขวา](../previews/wildwood/east.jpg) · [ลานพฤกษา](../previews/wildwood/heart.jpg) · [ใต้พุ่ม](../previews/wildwood/canopy.jpg) · [กลับซากนคร](../previews/wildwood/sun.jpg)

## ตรวจจากรากคลังบนสาขาเกม

```powershell
npm.cmd run typecheck
node --import tsx previews/wildwood/check.mjs
node --import tsx previews/wildwood/routes.mjs --locked
node --import tsx previews/wildwood/routes.mjs
$keys=@('HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS','WILDWOOD')
foreach($k in $keys){[Environment]::SetEnvironmentVariable(('UPCLASS_'+$k),'1','Process')}
node --import tsx --test --test-reporter=spec --test-concurrency=1 packages/shared/test/rules/town-01.test.ts packages/client/test/hollowwood-flag.test.ts packages/client/test/v71-art.test.ts packages/client/test/meadow-gate-art.test.ts packages/shared/test/rules/collision.test.ts packages/client/test/world-map.test.ts packages/client/test/minimap-frame.test.ts packages/client/test/click-move.test.ts packages/client/test/bundle-locked-maps.test.ts packages/server/test/beta/client-build.test.ts packages/server/test/world/wildwood.test.ts packages/server/test/world/sun-ruins.test.ts packages/server/test/world/plum-ridge.test.ts packages/server/test/world/hollowwood.test.ts packages/server/test/world/west-fields.test.ts packages/server/test/world/bell-pines.test.ts packages/server/test/world/links.test.ts packages/server/test/beta/server.test.ts
npm.cmd run build
node previews/wildwood/play.mjs
node coord/check-task-board.mjs
```

ผลตรวจ 102 ข้อทั้งชุดปิดและชุดเปิด ตรวจไฟล์เกม 112 ไฟล์ ภาพแผนที่ย่อย และผัง TypeScript ตรงต้นฉบับ ตรวจตารางเดินช่องละ 16 หน่วยด้วยรัศมีตัวละครจริง เข้าถึง 82.21% ของพื้นที่ทั้งหมด รวม 5 จุดสำคัญและทุกปากทาง ตรวจเส้นทางข้าม 13 แมป 156 คู่เมื่อนับทิศทาง จำลองเดินจากจุดรับตัวสู่ประตูถัดไป 64 เส้นทาง และเดินระหว่างจุดรับตัว จุดสำคัญกับใต้พุ่ม 42 เส้นทาง

play.mjs ใช้ Playwright จาก previews/npc-motion-v71 หรือกำหนด PLAYWRIGHT_DIR และ CHROME_PATH ตามเครื่อง เปิดเซิร์ฟเวอร์ทดสอบที่ 127.0.0.1 พอร์ต 29870 ใช้เซฟชั่วคราว จากทุ่งใบอ่อนผ่านหุบสนไปเนินเหมย คลิกขวาเขต w-01 บนแผนที่โลกเพื่อเดินผ่านซากนครเข้าป่า กด M คลิกขวาไปลานพฤกษาและใต้พุ่ม แล้วคลิกขวา w-02 กลับ ตรวจจุดยืนและข้อผิดพลาดหน้าเกม

สาขาเกมมีไฟล์พร้อมใช้อยู่แล้ว หากเปลี่ยนต้นฉบับให้รัน node กับไฟล์ใน previews/wildwood ตามลำดับ sprites.mjs, terrain.mjs, compose.mjs และ install.mjs โดยมี art/final/six-fields, art/final/plum-ridge และชุดภาพเกมเดิมครบ
