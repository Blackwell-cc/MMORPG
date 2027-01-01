# G10.89 · พลังแห่งอาชีพ กับครูนาเดีย

เจ้าของอนุมัติแบบ 1 ม.ค. 2027 รับได้ Lv10 หลังเปลี่ยนอาชีพครั้งแรก มีบทแยกครบ Warrior, Mage, Archer, Assassin และ Cleric ดู [บทพูดและเงื่อนไขทั้งห้าสาย](../../data/Quest/class-power/dialogue.md) และ [ข้อมูลเควส](../../data/Quest/class-power/quest.json) โค้ดใน `packages/shared/src/data/class-power-quest.ts` เป็นแหล่งข้อมูลที่เกมใช้จริง

เส้นเสริม `trainer-skill` เลือกติดตามเอง มีสัญญาณแจ้งเควสใหม่ รับและส่งกับนาเดีย ใช้ของจริงของผู้เล่น เรียนท่าโจมตีอย่างน้อย 1 ท่าและยืนยันกับครู (ท่าเดิมนับได้) โจมตีหุ่นให้โดนจริง แล้วล่ากอบลินฝึกหัด Lv8–10 ในทุ่งใบอ่อน 10 ตัว ก่อนส่งเควส รับ250 Base/200 Job/40เงิน/HPเล็ก2/MPเล็ก3 ครั้งเดียว ไม่บังคับลงสเตตัสตามคำแนะนำ

การนับหุ่นใช้ hit ที่เซิร์ฟเวอร์ยืนยันและตรวจว่าเป็นท่าโจมตีที่เรียนจริง Cleric ส่งชื่อสกิลต้นทางเมื่อใช้กติกาดาเมจคทาร่วมกับ Mage เป้านำทางกอบลินเดี่ยว/คู่มีอยู่จริงที่2160,2800 นับด้วยระบบรางวัลฆ่ามอนและรหัสเหตุการณ์เดิม เควสเซฟใน quest_progress เดิม ไม่มี field บันทึกหรือข้อความเน็ตใหม่

## หลักฐาน

- ห้องเกมจริง Colyseus/SQLite: 5 คลาสเริ่ม Lv10 เรียนท่าจากคำขอเกม ตรวจขั้นกับนาเดีย โจมตีปกติไม่ผ่านขั้นหุ่น โจมตีสกิลจริงผ่าน นับ 10 เหตุการณ์ล่าที่ถูกชนิด/ระดับ/แมพและกันนับซ้ำ ทดสอบส่งซ้ำด้วยคำขอเดิมและใหม่ เงิน ของ Base EXP และ Job EXP ไม่เพิ่มอีกครั้ง
- FieldRoom จริง: โจมตีกอบลินจากแผนเกิดจริง 10 ตัว ใช้ fixture ลด HP มอนเหลือ 1 เพื่อทดสอบเส้นทางตายและรางวัล จับยอดทีละตัวถึง 10 แล้ว ready
- Chrome1366×768 บน mainc39ce5777: Warrior Lv10 สกิลแทง5/กวาด3/กระแทก1 ลงแต้มปกติ AUTO5เมตร เริ่มที่นาเดีย ทดลองรับ–เรียน–หุ่น–เดิน–ล่า10–กลับ–ส่งครบด้วยเวลากำแพงจริง; ไม่ปรับมอนหรือเรท ไม่มีการเพิ่มของระหว่างเควส
- เวลารวม **94.11 วินาที (1:34)** ไม่ล้ม และ pageerror 0; รับ→ครบสิบตัว 68.724 วิ; เซฟมี progress 2 และ hunt 10 เงินจาก100เป็น140 รวมของหลังจบ HP32/MP31 (fixture มี HP/MP อย่างละ30 ประกอบจากชุดเดิม20 และยาเริ่ม10 ใช้ HP0/MP2 จากข้อเปลี่ยนยอดทั้งหมดหลังได้รางวัล) จำลองเริ่ม Lv10 ด้วยบริการเปลี่ยนอาชีพจริง ไม่ได้เล่นตั้งแต่เลเวล1
- เวลาเร็วกว่ากรอบ 5–8 นาที ผู้ทดสอบรู้ขั้นและใช้ AUTO ทันที ผู้เล่นใหม่อ่านบทและจัดสกิลเองอาจนานกว่า วัดเพิ่ม G18.150 ก่อนเสนอเพิ่มจำนวนหรือเปลี่ยนรางวัล เจ้าของรับจำนวน10ไว้จึงคงไว้ในรอบนี้

[ภาพรับเควส](evidence/01-offer.png) · [ภาพฝึกหุ่นสำเร็จ](evidence/02-dummy-confirmed.png) · [ภาพพร้อมส่ง](evidence/03-ready.png) · [ภาพส่งเสร็จ](evidence/04-completed.png) · [รายงานเวลา](evidence/report.json)

ตรวจรวมชุดกิลด์/คลังเรนล่าสุดที่ `c39ce5777` แล้ว เทสต์เฉพาะงาน/ถดถอยที่เกี่ยวข้อง 52/52, typecheck ทั้งสาม workspace, Vite build bundle และกระดาน 1454 งานผ่าน (build อ่าน public เดิมแบบ read-only, copyPublicDir:false จึงเป็นการตรวจ bundle ในเครื่อง) ส่ง [PR #65](https://github.com/Blackwell-cc/MMORPG/pull/65) ให้หัวหน้า Claude ตรวจและรวมโค้ดตาม AGENTS.md ก่อนเข้าคิวอัปเดตออนไลน์

## วิธีทดสอบ

`node --import tsx --test packages/server/test/main-quest/class-power-network.test.ts packages/server/test/town/dummy-bout.test.ts packages/client/test/class-power-quest.test.ts packages/client/test/forge-tutorial.test.ts packages/client/test/auto-quest-start.test.ts packages/client/test/quest-boxes.test.ts`

`npm run typecheck` · `node coord/check-task-board.mjs` · `git diff --check`

Chrome เล่นซ้ำ: `node --import tsx tools/e2e/class-power-local.mts` แล้วรอ `CLASS_POWER_READY` และรัน `node tools/e2e/class-power-browser.mjs` อีกหน้าต่าง ใช้เซฟแยกและพอร์ต2761/5205 อ่านภาพจาก D:/MMORPG แบบอ่านอย่างเดียว ใช้ Playwright และ Chrome ที่มีแล้ว เก็บเซฟ/metadata/ภาพชั่วคราวไว้ `coord/class-power-qa/local/` ซึ่งไม่เข้า Git รันแต่ละครั้งใช้ตัวละครและไฟล์ SQLite ใหม่
