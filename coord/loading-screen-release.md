# S24 · ภาพหน้าโหลดและโลโก้ที่เจ้าของอนุมัติ

27 ธ.ค. 2026 · เจ้าของรับโลโก้ R3 และ 02/03/04/05/06 ให้ลองใช้ ตัด 01 ที่ไม่ผ่าน · รอตรวจรวมโค้ดเข้า main โดย Claude Code

- โค้ด `06b3812a` ในสาขา `codex/approved-loading-screens` · [Logo Poster Match R3](../art/proposals/logo-reference-r3/README.md) · [Loading Screen รอบ 2](../art/proposals/loading-screens-round2/README.md) · เปลี่ยนไฟล์โลโก้ canonical เป็นไบต์เดียวกับ WebP ที่รับและแก้ intrinsic width/height (1837 × 856); หน้า login/register, เลือกตัวละคร, สร้างตัวละคร, เข้าเกม, เปลี่ยนแมพ และหน้าตัวอย่างตัวละครใช้ไฟล์เดียวกัน ยกเลิก shadow เพิ่มเฉพาะโลโก้ตามผลตรวจ R3
- `LoadingPicture` ขอ WebP เมื่อทราบ mapId เท่านั้น (low priority, ไม่ preload ทั้งชุด) และวางภาพพร้อมตำแหน่ง UI เมื่อโหลดภาพเสร็จ ระหว่างรอ/ไฟล์เสีย/แมพที่ยังไม่มีภาพใช้ Loading A ภาพหมู่บ้านเดิมที่รับก่อนหน้า ป้องกันผลช้าจากแมพเก่าสลับภาพเมื่อเปลี่ยนปลายทาง ไม่มีการนำภาพ 01 รอบใหม่เข้ามา
- รักษากฎนับเปอร์เซ็นต์และการเปิดแมพของ G9.77/G9.97/G18.98 เดิม ไม่มีการรอภาพประกอบเพื่อเปิด gameplay และ resource observer ไม่รีเซ็ต stall timer เมื่อภาพประกอบโหลดสำเร็จ; ไม่แก้ข้อมูลเซิร์ฟเวอร์หรือเซฟ

| Map ID | ต้นฉบับที่รับ | WebP runtime | ขนาด (B) | Q / SSIM |
|---|---|---|---:|---:|
| meadow-01 | [02](../art/proposals/loading-screens-round1/02-youngleaf.png) | youngleaf.webp | 358468 | 79 / 0.968871 |
| hollowwood-01 | [03 v2](../art/proposals/loading-screens-round2/03-hollowwood-v2.png) | hollowwood.webp | 331268 | 83 / 0.976616 |
| crystal-cavern-01 | [04](../art/proposals/loading-screens-round1/04-crystal-cavern.png) | crystal-cavern.webp | 335846 | 83 / 0.977095 |
| caravan-camp-01 | [05](../art/proposals/loading-screens-round1/05-caravan-camp.png) | caravan-camp.webp | 353816 | 80 / 0.969048 |
| thunder-plateau-01 | [06 v2](../art/proposals/loading-screens-round2/06-thunder-plateau-v2.png) | thunder-plateau.webp | 322912 | 83 / 0.977239 |

ทุกภาพ 1672 × 941 พิกเซล ตรวจ decode และเทียบต้นฉบับโดยทีมภาพแล้ว รวม 1,702,310 B ใน build โหลดทีละไฟล์ปลายทางเท่านั้น

## ผลทดสอบ ณ จุดส่งทีม

- `npm run typecheck` ผ่านสาม workspaces
- `node --import tsx --test --test-concurrency=1 packages/client/test/map-loading.test.ts packages/client/test/loading.test.ts packages/client/test/arrival-guard.test.ts` ผ่าน 61/61 ข้อ รวมตรวจ fallback, map redirect, โหลดล้มเหลว, เลือกครบ 5 ฉาก และไม่โหลดภาพที่ไม่ผ่าน
- [ภาพตรวจ UI จริง](loading-screen-s24-ui.jpg) จาก Chrome CDP + Vite แยกที่ 1672 × 941 ใช้ `MapLoadingScreen` / CSS / WebP runtime จริง ตรวจครบ 5 แมพและ fallback โลโก้ 1837 × 856 decoded, ตำแหน่ง UI อ่านได้ครบและอยู่ในกรอบ · ป้ายแมพ Hollowwood ทดสอบซ้ำโหลดได้ 627 × 627
- รอผล build และซ้อมสลับรุ่นก่อนปล่อย beta G17.23 และยืนยันสาธารณะ G17.3; ต้องให้ Claude Code ตรวจรวมโค้ดผ่าน GitHub
