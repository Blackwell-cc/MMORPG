# G6.74 · เปิดป่ารากอำพันในเบต้า

20 ธ.ค. 2026 · [โค้ดเกม bb3292c7](https://github.com/Blackwell-cc/MMORPG/commit/bb3292c7b061d32098ada0e6581a68f94c6fb35b) บน codex/amber-root-live-674 สืบจากรุ่นออนไลน์ 81168883 · รอหัวหน้า Claude ตรวจรวมเข้า main · เอกสารและสถานะบน codex/amber-root-report-674

เจ้าของรับ [ภาพสวมทั้งหกแบบ](../data/Monster/loot/amber-root-01/fitting/) แล้ว ใช้ [มอนสเตอร์และค่าสู้](../data/Monster/amber-grove-v1/) กับ [ตารางดรอป](../data/Monster/loot/amber-root-01/) รุ่นที่รับแทนร่าง G6.19–20 ใน G6.22

## เล่นในเบต้า

- ลงพื้นที่ amber-root-01 เปิดแผนที่โลกดูมอน 6 ชนิด Lv.36–42 มี 38 จุดเกิด 19 ชุดค่าสู้ ท่าประจำตัวและ Shield Break ขยายเพดานจาก 37 เป็น 42 ใช้ 42,100 EXP สำหรับห้าขั้น
- ดรอป 36 ชนิดรวมสมุนไพรเดิม 2 ชนิด เกรดหลังสุ่มได้อุปกรณ์ ขาว 60% เขียว 25% ฟ้า 15% สุ่มออปชัน 0/1/2 แถวตามลำดับ เซิร์ฟเวอร์เป็นผู้ตัดสินและบันทึก หน้ากากกวางอำพัน 0.05% และใบชาดในอำพัน 0.01% ต่อการล่าแต่ละตัว
- ผู้เฝ้ารากแก้ว Lv.40 ฮู้ดหรือหน้ากากเลือกหนึ่งในช่องหัว เสื้อรวมเข็มขัด กางเกงแยก คงรองเท้าเดิม Warrior ใช้ดาบและโล่ Mage ใช้คทาและตำรา Archer ใช้ธนู นับมือรวมกลุ่มเดียว สวม 2 กลุ่มได้ HP +26 MP +15 ครบ 3 กลุ่มเพิ่มดาเมจ 2% และดาเมจต่อโล่ 1.5% ด้วย
- ตอนสวมใช้ชิ้นภาพจริงผูกกับโครงเดิม รายละเอียดต่างจากภาพแนวคิดตามทรงผมและท่ายืน ใช้การเคลื่อนไหวมาตรฐานของมอนภาคสนาม งานท่าเฉพาะตัว 9 ท่าแยกไว้ที่ G6.21

| ภาพจากไคลเอนต์ทดสอบ | Warrior | Mage | Archer |
|---|---|---|---|
| ฮู้ด | ![ฮู้ด warrior](amber-root-674/hood-warrior.png) | ![ฮู้ด mage](amber-root-674/hood-mage.png) | ![ฮู้ด archer](amber-root-674/hood-archer.png) |
| หน้ากาก | ![หน้ากาก warrior](amber-root-674/mask-warrior.png) | ![หน้ากาก mage](amber-root-674/mask-mage.png) | ![หน้ากาก archer](amber-root-674/mask-archer.png) |
| เฉพาะเสื้อกับอาวุธ | ![เฉพาะเสื้อกับอาวุธ warrior](amber-root-674/coat-only-warrior.png) | ![เฉพาะเสื้อกับอาวุธ mage](amber-root-674/coat-only-mage.png) | ![เฉพาะเสื้อกับอาวุธ archer](amber-root-674/coat-only-archer.png) |
| เฉพาะกางเกงกับอาวุธ | ![เฉพาะกางเกงกับอาวุธ warrior](amber-root-674/legs-only-warrior.png) | ![เฉพาะกางเกงกับอาวุธ mage](amber-root-674/legs-only-mage.png) | ![เฉพาะกางเกงกับอาวุธ archer](amber-root-674/legs-only-archer.png) |

## ตรวจซ้ำจากสาขาเกม

1. ใช้ Node 24 และ npm ci ในสำเนาแยก เปิดตัวแปรรายการต่อไปนี้เป็น 1 ทั้งเซิร์ฟเวอร์และหน้าเกม
```
UPCLASS_HOLLOWWOOD UPCLASS_WEST_FIELDS UPCLASS_CARAVAN_CAMP UPCLASS_WINDMILL UPCLASS_AMBER_BRIDGE UPCLASS_CRYSTAL_CAVERN
```
2. npm run typecheck ผ่าน จากนั้นรันคำสั่งด้านล่าง ผ่าน 208 ข้อ ข้าม 0 ข้อ รวมตรวจทางเดินจากประตู 3 ด้านถึง 38 จุด ทดสอบห้องจำลองด้วย SQLite แยก ตีแตกโล่ เก็บหน้ากาก สวม ขึ้น Lv.42 และเกิดใหม่ ตรวจเกรดและโบนัสทุกอาชีพ
```
node --import tsx --test --test-concurrency=4 packages/server/test/youngleaf/*windmill*test.ts packages/server/test/youngleaf/amber-grove.test.ts packages/server/test/world/windmill-bluff.test.ts packages/client/test/*look*.test.ts packages/server/test/equipment/*.test.ts packages/server/test/naming/name-room.test.ts packages/server/test/potion/*.test.ts packages/server/test/shop/*.test.ts
```
3. เปิด node --import tsx tools/amber-fixture.mts ที่พอร์ต 2674 และ npm run dev -w @upclass/client -- --host 127.0.0.1 --port 5197 --strictPort แยกหน้าต่าง แล้วรัน node tools/amber-qa.cjs ตามด้วยพาธโฟลเดอร์ผลนอก Git ใช้ Edge กับ Playwright หรือชี้ UPCLASS_PLAYWRIGHT ไปโฟลเดอร์โมดูล playwright ทั้งสามหน้าต่างเห็นตรงกันเมื่อสลับหัว เข้าใหม่ ถอดหัว และแยกเสื้อกับกางเกง สร้างตารางเกมซ้ำด้วย node tools/sync-amber.mjs เมื่อแก้ต้นฉบับ
4. ตรวจตารางด้วย node data/Monster/loot/amber-root-01/test.mjs บนสาขารายงานโดยตั้ง UPCLASS_GAME_ROOT ไปสำเนารุ่น bb3292c7 ผ่านครบ 600,000 ตำแหน่งสุ่ม

## เปิดใช้งานและงานต่อ

ซ้อมเปิดและถอยด้วยสำเนา จากนั้นสลับเมื่อ 0 ห้องและ 0 ผู้เล่น สำรอง beta-20261220-135538.sqlite ก่อนหยุดรุ่นเดิม เปิดแล้วโหลดครบ 9 ตัวละคร v12 หน้าเข้าเกมยังต้องมีรหัสเชิญ ตรวจ HTTPS แบบไม่เข้าบัญชีจริงผ่าน ทั้ง health, beta:smoke --no-join และเทียบเนื้อหา 40 ไฟล์ครบ (index, build-info, JS 3 ไฟล์, ไอคอน 34 และ atlas มอน) หน้าเกมและเซิร์ฟเวอร์ตรงกัน bb3292c7 เปิด 9 แผนที่

รอบถัดไปตรวจรุ่นจริงก่อนเสมอตาม [คู่มือเบต้า](../docs/beta-deploy.md) เก็บ worktree ที่ให้บริการไว้และใช้ค่าต่อไปนี้เมื่อยังเป็น bb3292c7
```
--old C:/upclass-release-cache/amber-674 --env D:/upclass-beta/gear-786/class.env --set UPCLASS_TUTORIAL=1 --set UPCLASS_NOVICE_STARTER_KIT=1 --tunnel-metrics 127.0.0.1:20246 --tmp C:/upclass-review/beta-temp786
```
รุ่นก่อนหน้า C:/upclass-review/headwear-live มีเพดาน 37 ให้ตรวจความเข้ากันได้ของเซฟกับของใหม่และเลเวลก่อนถอยหลังมีผู้เล่นกลับมาแล้ว G17.3 รอทดสอบคนละเครื่อง รวมแย่งเก็บชิ้นเดียวกัน ขายและเข้าใหม่ด้วยตัวทดสอบ
