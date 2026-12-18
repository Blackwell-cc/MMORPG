# ซากนครสุริยศิลา · G9.64–65

เจ้าของรับ [ภาพต้นแบบ](../art/final/sun-ruins/selected.png) และให้สร้างเขต w-02 ต่อกับเนินเหมยชายสนทางตะวันออกเท่านั้น ตรวจการเดินจริงด้วยเซิร์ฟเวอร์ทดสอบและเซฟแยก ไม่ได้เปิดในเบต้าสาธารณะ

- G9.64 [ไฟล์ต้นทาง](../art/final/sun-ruins/) และ [สคริปต์ประกอบ](../previews/sun-ruins/) รวมภาพที่เลือก แผ่นภาพโปร่งใส sanctuary.png และ relics.png ภาพแยกแปดชิ้น และชุดต้นไม้กับประตูที่ใช้ร่วมกับเนินเหมยและ six-fields
- G9.65 [โค้ดเกม 2be2c4cd](https://github.com/Blackwell-cc/MMORPG/commit/2be2c4cd8070bc7cd271fba5356e0434325d52ae) บน [codex/sun-ruins-game](https://github.com/Blackwell-cc/MMORPG/tree/codex/sun-ruins-game) รอหัวหน้า Claude ตรวจรวม ให้ใช้ปลายสาขาเพื่อรับผังต้นทางและผลตรวจล่าสุดด้วย
- แผนที่ขนาด 7104 × 3996 พื้นที่ประมาณ 81% ของเนินเหมยชายสนตามเส้นประเดิม พื้น 48 ชิ้นโหลดตามกล้อง ทางเดินแก้ได้ใน roads.mjs แล้วประกอบลงพื้น ของประกอบ 989 ตำแหน่ง ขอบชน 227 ชิ้น โมเสกแยกชั้น deck ไม่มีขอบชน ซุ้มสุริยันเป็นของเรียงลึกตามเท้า ชนเฉพาะฐานสองข้าง
- ห้อง sun-ruins ใช้ EmptyHuntingField และเซฟกับตั๋วย้ายห้องเดิม ไม่มีข้อความหรือฐานข้อมูลเพิ่ม ป้าย Lv.14–18 เป็นระดับแนะนำ ไม่มีเงื่อนไขบังคับ ยังไม่มีมอนสเตอร์ บอส หรือไอเทมดรอป
- เปิด UPCLASS_SUN_RUINS=1 พร้อม UPCLASS_PLUM_RIDGE=1, UPCLASS_BELL_PINES=1 และ UPCLASS_HOLLOWWOOD=1 ให้ตรงกันทั้งตอนสร้างไคลเอนต์และตอนเริ่มเซิร์ฟเวอร์ หากปิดให้สร้างไคลเอนต์และเริ่มเซิร์ฟเวอร์ใหม่ด้วยค่าเดียวกัน ปิดแล้วห้องจะไม่ลงทะเบียน ซุ้มตะวันตกของเนินเหมยกลับเป็นจุดปิด ผู้เล่นที่เซฟไว้ในซากนครกลับเข้าหมู่บ้านตามระบบเดิม

| แมป | ประตู | วงเข้า (x,y) | ข้ามกลับมายืน (x,y) |
|---|---|---|---|
| ซากนครสุริยศิลา | ตะวันออก plum-arch | 6275,1970 | 5999,1992 |
| เนินเหมยชายสน | ตะวันตก ruins | 823,2192 | 1016,2240 |

ทางเหนือ ตะวันตก และใต้ของซากนครไม่มีปลายทาง วงฝั่งตะวันตกขยับให้พ้นฐานรากไม้ตั้งแต่รอบตรวจขอบชน ไม่เปิดทางเข้าถ้ำผาหมอก

[ภาพรวม](../previews/sun-ruins/overview.jpg) · [แผนที่โลก](../previews/sun-ruins/atlas.jpg) · [แผนที่ย่อย](../previews/sun-ruins/local.jpg) · [ประตูฝั่งซากนคร](../previews/sun-ruins/east.jpg) · [ลานสุริยัน](../previews/sun-ruins/plaza.jpg) · [ลอดซุ้ม](../previews/sun-ruins/sanctuary.jpg) · [กลับเนินเหมย](../previews/sun-ruins/plum.jpg)

## ตรวจจากรากคลังบนสาขาเกม

```powershell
npm.cmd run typecheck
node --import tsx previews/sun-ruins/check.mjs
node --import tsx previews/sun-ruins/routes.mjs --locked
node --import tsx previews/sun-ruins/routes.mjs
$keys=@('HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS')
foreach($k in $keys){[Environment]::SetEnvironmentVariable(('UPCLASS_'+$k),'1','Process')}
node --import tsx --test --test-reporter=spec --test-concurrency=1 packages/shared/test/rules/town-01.test.ts packages/client/test/hollowwood-flag.test.ts packages/client/test/v71-art.test.ts packages/client/test/meadow-gate-art.test.ts packages/shared/test/rules/collision.test.ts packages/client/test/world-map.test.ts packages/client/test/bundle-locked-maps.test.ts packages/server/test/world/sun-ruins.test.ts packages/server/test/world/plum-ridge.test.ts packages/server/test/world/hollowwood.test.ts packages/server/test/world/west-fields.test.ts packages/server/test/world/bell-pines.test.ts packages/server/test/world/links.test.ts packages/server/test/beta/server.test.ts
npm.cmd run build
node previews/sun-ruins/play.mjs
node coord/check-task-board.mjs
```

ผลตรวจชุดงาน 70 ข้อทั้งปิดและเปิด ตรวจภาพ runtime 77 ไฟล์ ภาพแผนที่ย่อย และข้อมูล TypeScript ตรงต้นฉบับ ตารางเดินช่องละ 16 หน่วยใช้รัศมีผู้เล่นจริง จากจุดเกิดถึง 80.11% ของพื้นที่ทั้งหมด รวม 5 จุดสำคัญและทุกปากทาง ทดสอบ 132 คู่แบบนับทิศทางใน 12 แมป และจำลองเดินจากจุดรับตัวไปประตูออก 62 เส้นทาง

play.mjs ใช้ Playwright จาก previews/npc-motion-v71 หรือกำหนด PLAYWRIGHT_DIR และ CHROME_PATH ตามเครื่อง เปิดเซิร์ฟเวอร์ชั่วคราวที่ 127.0.0.1 พอร์ต 29870 รหัสและเซฟทดสอบแยก จากทุ่งใบอ่อนข้ามไปเนินเหมยผ่านหุบสน คลิกขวา w-02 เดินเข้าซากนคร กด M เดินไปกลางโมเสกและทะลุซุ้ม จากนั้นคลิกขวา n-04 กลับ ตรวจจุดยืนและข้อผิดพลาดหน้าเกม

ไม่ต้องสร้างรูปซ้ำตอนรวมสาขา หากแก้ต้นฉบับให้รัน node กับไฟล์ใน previews/sun-ruins ตามลำดับ sprites.mjs, terrain.mjs, compose.mjs และ install.mjs โดยมีไฟล์ต้นฉบับ art/final/six-fields, art/final/plum-ridge และชุดภาพเกมเดิมครบ
