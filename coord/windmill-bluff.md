# กังหันกลางผา · G9.42 และ G9.44 → G9.43

เจ้าของรับ [ภาพกังหันกลางผา](../art/final/windmill-bluff/selected.png) ให้สร้างแมปจริงและเชื่อมสองฝั่งตาม [World Map](visual-handoff-world-gates.md) ทดสอบในเครื่องแล้ว รอหัวหน้า Claude Code ตรวจรวมเกมหลัง [ค่ายกระโจม G9.40](caravan-camp.md) สวิตช์ใหม่ปิดตามค่าเริ่มต้น

![แผนที่จากเกมทดสอบ](../previews/windmill-bluff/evidence/windmill-bluff-01-map.jpg)

[ทางแยก](../previews/windmill-bluff/evidence/crossroads.jpg) · [ลานหน้ากังหัน](../previews/windmill-bluff/evidence/mill.jpg) · [ปลายสะพาน](../previews/windmill-bluff/evidence/landing.jpg) · [แผนที่ป่าหลังปรับป้าย](../previews/windmill-bluff/evidence/amber-root-01-map.jpg) · [ลองปิดสะพาน](../previews/windmill-bluff/evidence/bridge-closed.jpg)

## จุดเชื่อม

พิกัดแต่ละช่องเรียงจากศูนย์วงไปยังจุดยืนเมื่อเดินจากอีกฝั่งกลับมา ทดสอบทั้งไปและกลับ ตัวเลขคู่ทางใช้ในเอกสารเท่านั้น

| คู่ทาง | ฝั่งกังหันกลางผา | ฝั่งตรงข้าม |
| --- | --- | --- |
| 12 ทางเลียบผา | [ตะวันตก](../previews/windmill-bluff/evidence/mill-west.jpg) 295,1455 → 581,1461 | [ตะวันออกของค่าย](../previews/windmill-bluff/evidence/camp-east.jpg) 7550,2291 → 7216,2286 |
| 11 สะพานแขวน | [เหนือ](../previews/windmill-bluff/evidence/mill-north.jpg) 2553,593 → 2460,872 | [ใต้ป่ารากอำพัน](../previews/windmill-bluff/evidence/forest-south.jpg) 3800,3840 → 3800,3580 |

- `windmill-bluff-01` ขนาด 5136 × 2889 หน่วย พื้นที่ประมาณ 39% ของค่าย ขอบชน 62 จุด เรือนยอด 15 จุด รูปทรงบัง 3 ชิ้น และจุดสำคัญ 5 แห่ง พื้นใช้ภาพที่รับแล้ว ใบพัดเป็นภาพนิ่ง รายละเอียดนุ่มเมื่อขยายระยะใกล้เช่นเดียวกับ G9.41
- `amber-root-01` ใช้ผังแยกชั้น [V103](visual-handoff-v103.md) เดิม 7680 × 4320 หน่วย นำของ 8 ชิ้นออกเฉพาะบริเวณทางลงในสำเนาเกม แล้วเพิ่ม [หัวสะพานโคมคู่](../art/final/windmill-bluff/south-bridge.png) เหลือ 1177 ตำแหน่ง คงต้นฉบับ V103 เดิม จุดเกิดในห้องนี้ย้ายจากถ้ำมาที่ลานรับใต้ป่า เปิดเฉพาะทางกลับกังหัน ไม่เชื่อมถ้ำหรือหมู่บ้าน
- ป้ายกังหันและป่าแนะนำ Lv.7–10 สำหรับทดลอง ค่าย Lv.6–9 ระดับไม่บังคับการเดินทาง ไม่มีมอนสเตอร์ใหม่หรือ NPC เพิ่มในรอบนี้ งานมอนป่าแยกตาม G6.19–21
- ไคลเอนต์ใช้แผนที่ย่อและแผนที่ M ชี้ตำแหน่งผู้เล่น ป้ายปลายทางและวงบนพื้นสะท้อนสถานะลิงก์ ห้องใช้ตั๋วและการบันทึกเดิม ไม่มี migration และไม่มีข้อความเครือข่ายใหม่

## รับโค้ดเกม

[คอมมิต 6da37fa](https://github.com/Blackwell-cc/MMORPG/commit/6da37faae3cf083d9afbb33f8449dc6b5f74f0a7) ใน `codex/windmill-bluff-game` มีเฉพาะ packages และ tools/e2e ทดสอบบนฐานที่รวม main 0490378 และชุดค่าย 5f73e7a พร้อมงานก่อนหน้าแล้ว ใช้สาขาตรวจรวมจาก main ที่มีงาน G9.30 → G9.33 → G9.36 → G9.40 หรือโค้ดเทียบเท่าครบก่อน หยิบเฉพาะคอมมิตนี้เพื่อหลีกเลี่ยงการรวมประวัติซ้ำ

```sh
git fetch origin main codex/windmill-bluff-game
git show --stat 6da37faae3cf083d9afbb33f8449dc6b5f74f0a7
git cherry-pick 6da37faae3cf083d9afbb33f8449dc6b5f74f0a7
npm run typecheck
npm run build
node coord/check-task-board.mjs
node --import tsx previews/windmill-bluff/check.mjs
node --import tsx --test --test-reporter=tap packages/server/test/world/windmill-bluff.test.ts packages/server/test/world/caravan-camp.test.ts packages/server/test/world/west-fields.test.ts packages/server/test/world/links.test.ts packages/shared/test/rules/town-01.test.ts packages/client/test/v71-art.test.ts
node --import tsx tools/e2e/meadow-gates.mjs --mill
node --import tsx tools/e2e/meadow-gates.mjs --mill --bridge-closed
node --import tsx --test --test-concurrency=5 --test-reporter=tap "packages/*/test/**/*.test.ts"
```

ชุดเดินใช้ Playwright จาก previews/npc-motion-v71 หรือตั้ง PLAYWRIGHT_DIR กับ CHROME_PATH ให้ตรงเครื่อง ใช้เซฟชั่วคราวแยกจากผู้เล่นจริง พอร์ต 29427 และ 29428 เปลี่ยนพอร์ตแรกด้วย MEADOW_TEST_PORT ได้ การเข้าเริ่มต้นอาจมี wrong-map ก่อนตามห้องที่เซิร์ฟเวอร์ระบุ สคริปต์ตั้งสวิตช์ให้เฉพาะการทดสอบแต่ละครั้ง

หากลองเอง ให้ตั้ง UPCLASS_HOLLOWWOOD=1, UPCLASS_WEST_FIELDS=1 และ UPCLASS_CARAVAN_CAMP=1 ตามชุดค่าย จากนั้นตั้ง UPCLASS_WINDMILL=1 ให้ผ่านช่องผา และ UPCLASS_AMBER_BRIDGE=1 ให้ข้ามสะพาน ตั้งเหมือนกันทั้งตอนเริ่มเซิร์ฟเวอร์และตอนเริ่ม Vite หรือ build ไคลเอนต์ ปิดสวิตช์ต้นทางแล้วห้องถัดไปไม่เปิด เซฟที่ค้างในห้องปิดกลับเข้าหมู่บ้าน

## ผลตรวจและงานต่อ

- ตรวจ 21 เส้นในเขตกังหัน 11 เส้นในป่า ทางตรงเข้า 5 จุด และวงใหม่ 3 จุด ผ่านทั้งหมด ตรวจภาพเกมกับต้นฉบับและ [ค่า SHA-256](../art/final/windmill-bluff/hashes.json) แล้ว
- ทดสอบเฉพาะ 33 รายการผ่านใน 8 ชุดสวิตช์ตามลำดับข้างต้น ได้แก่ 00000, 01111, 10111, 11011, 11100, 11101, 11110 และ 11111
- เดินจริงในเบราว์เซอร์ที่ 1366 × 768 ครบ 4 เที่ยว เปิดแผนที่ทั้งสองห้อง เข้าใหม่ที่จุดรับทั้งสองแห่ง ตรวจ G9.44 ให้ชื่อกังหันอยู่ข้างหมุดโดยไม่ทับลูกศร และแยกตรวจตอนปิดสะพานแล้วค่ายยังไปกลับได้
- typecheck กับ build ผ่าน ชุด JavaScript 2556 kB มีคำเตือนเดิม G9.38 ชุดรวม 1025 รายการ ผ่าน 1021 ข้าม 1 ค้าง TODO 2 ไม่ผ่าน 1 เรื่องเดิม G6.35 ค่า HP/EXP ของ bun.sprout เป็น 130/17 เทียบกับ 144/16 ในข้อมูลทดสอบ ไม่ได้แก้สมดุลมอน
- G9.43 ให้หัวหน้า Claude Code ตรวจรวมและตรวจสิทธิ์เปิดเขตกับ G9.12–13 ก่อนเปิดจริง ภาพและโค้ดพร้อมทดสอบในเครื่องเท่านั้น

[ต้นทางและพรอมป์ Image Gen](../previews/windmill-bluff/source.md) · [พิกัดและผัง](../previews/windmill-bluff/plan.mjs) · [สคริปต์ผลิต](../previews/windmill-bluff/build.mjs) หากปรับผัง ให้สร้างด้วย `node previews/windmill-bluff/build.mjs` แล้วรันซ้ำด้วย `--install` บนสาขาเกมเท่านั้น ไฟล์เกมในคอมมิตพร้อมใช้แล้ว
