# G9.58–59 หุบสนระฆังเก่า

เจ้าของเลือก [ภาพต้นแบบ](../art/final/bell-pines/selected.png) และให้เชื่อมประตูใต้กับด่านสำรองของทุ่งใบอ่อน งาน G9.58 เป็นภาพและข้อมูลต้นทาง งาน G9.59 บน [codex/bell-pines-game](https://github.com/Blackwell-cc/MMORPG/tree/codex/bell-pines-game) มี [โค้ดเกม aef71599](https://github.com/Blackwell-cc/MMORPG/commit/aef71599512da22b4623e5d9e58b19c6390dcf52) ต่อจาก G9.56–57 รอหัวหน้า Claude ตรวจรวมเข้า main ยังไม่ได้เปิดในเบต้าสาธารณะ

[ภาพรวม](../previews/bell-pines/overview.jpg) · [แผนที่โลก](../previews/bell-pines/atlas.jpg) · [ยืนหน้าหอคู่](../previews/bell-pines/south.jpg) · [แผนที่ย่อย](../previews/bell-pines/local.jpg) · [ซุ้มระฆัง](../previews/bell-pines/bell.jpg) · [กลับทุ่ง](../previews/bell-pines/return.jpg)

## ผังและภาพ

- แมป bell-pines-01 อยู่ในเขต n-05 เหนือทุ่งใบอ่อน ขนาด 7680 × 4320 ตรงกับทุ่ง ใช้เส้นแบ่งเขตเดิมและฉากหอคู่จาก v64
- [ต้นฉบับ](../art/final/bell-pines/) มีแผ่นภาพโปร่งใสและภาพแยกสี่ชิ้น ชุดต้นไม้และของประดับร่วมกับ six-fields ทางดินแก้เส้นได้ใน roads.mjs แล้วประกอบลงพื้น 48 ชิ้นที่โหลดตามกล้อง ส่วนวัตถุแยกจากพื้น 922 ตำแหน่ง 105 แบบ ขอบชน 245 ชิ้น ผูกกับฐานวัตถุ กิ่งไม้และดอกไม้ไม่กั้นทาง
- [ผัง](../art/final/bell-pines/layout.json) และ [manifest](../art/final/bell-pines/manifest.json) ใช้ประกอบภาพแผนที่ย่อย ผังร่วมฝั่งเซิร์ฟเวอร์และไคลเอนต์อยู่ที่ packages/shared/src/data/bell-pines.generated.ts
- ระดับแนะนำ 11–15 เป็นข้อเสนอเพื่อแสดงสีเตือนเท่านั้น ห้องใช้ EmptyHuntingField ยังไม่มีมอนสเตอร์ บอส ไอเทมดรอป หรือเงื่อนไขบังคับเลเวล

| แมป | ประตู | วงเข้า (x,y) | จุดยืนเมื่อเข้ามา (x,y) |
|---|---|---|---|
| ทุ่งใบอ่อน | เหนือ reserve-gate | 6620,650 | 6620,904 |
| หุบสนระฆังเก่า | ใต้ meadow-towers | 6114,3953 | 6114,3664 |

เหนือ ตะวันตก และตะวันออกของหุบสนยังไม่มีปลายทาง ถ้ำผาหมอกในทุ่งยังปิดเหมือนเดิม ใช้ระบบตั๋วข้ามห้องและบันทึกแผนที่เดิม ไม่มีข้อความหรือการย้ายฐานข้อมูลเพิ่ม

## ตรวจรวม G9.59

ตรวจบนสาขาเกมจากรากโปรเจกต์ เปิด UPCLASS_BELL_PINES=1 ทั้งตอนสร้างไคลเอนต์และตอนเริ่มเซิร์ฟเวอร์ คงสวิตช์อื่นตามชุดที่ทดสอบ หากปิดให้ปิดทั้งสองฝั่งพร้อมสร้างไคลเอนต์ใหม่ ด่านสำรองจะกลับไปใช้ภาพปิดเดิมและตัวละครที่เคยอยู่ในหุบสนกลับเข้าหมู่บ้านตามระบบเดิม

```powershell
npm.cmd run typecheck
$keys=@('HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES')
foreach($k in $keys){[Environment]::SetEnvironmentVariable(('UPCLASS_'+$k),'1','Process')}
node --import tsx --test --test-reporter=spec --test-concurrency=1 packages/shared/test/rules/town-01.test.ts packages/client/test/hollowwood-flag.test.ts packages/client/test/v71-art.test.ts packages/client/test/meadow-gate-art.test.ts packages/shared/test/rules/collision.test.ts packages/client/test/world-map.test.ts packages/client/test/bundle-locked-maps.test.ts packages/server/test/world/bell-pines.test.ts packages/server/test/world/links.test.ts packages/server/test/beta/server.test.ts
npm.cmd run build
node previews/bell-pines/play.mjs
node coord/check-task-board.mjs
```

ผลตรวจในเครื่อง 55 ข้อผ่านทั้งชุดค่าเริ่มต้นและชุดเปิดครบ วัดตาราง 16 หน่วยโดยใช้รัศมีตัวละครจริง เดินจากจุดเกิดถึง 81.68% ของพื้นที่ทั้งหมด ถึง 4 จุดสำคัญและทุกวงประตู สคริปต์ play.mjs ใช้ Playwright จาก previews/npc-motion-v71 หรือกำหนด PLAYWRIGHT_DIR และ CHROME_PATH ให้ตรงเครื่อง เปิดเซิร์ฟเวอร์ชั่วคราวพอร์ต 29866 และเซฟทดสอบแยก คลิกขวาบนแผนที่โลกจากทุ่งไปหุบสน คลิกขวาใน M ไปซุ้มระฆัง แล้วกลับทุ่ง ตรวจตำแหน่งและข้อผิดพลาดหน้าเกม

ไม่ต้องสร้างภาพใหม่ตอนรวมสาขา หากแก้ต้นฉบับ ให้รันไฟล์ใน [previews/bell-pines](../previews/bell-pines/) จากรากโปรเจกต์ตามลำดับ sprites.mjs, terrain.mjs, compose.mjs, meadow.mjs และ install.mjs ด้วย Node ใช้ `node --import tsx previews/bell-pines/meadow.mjs` สำหรับภาพทุ่งที่เปิดด่านแล้ว ต้องมีภาพต้นทาง art/final/six-fields และไคลเอนต์พร้อมใช้
