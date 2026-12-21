# G10.53 · เชื่อมรางวัลเควสแรกฝั่ง server/shared

20 ธันวาคม 2026 · codex/quest-starter-rewards-server · ฐาน main dcfb5881 · ไม่ deploy ไม่รวม main และไม่แตะเซฟผู้เล่นจริง

เปลี่ยน TUTORIAL_COMPLETION_REWARD เป็น HPเล็ก10 MPเล็ก10 เงิน60 EXPตัวละคร30 Job15 แทนชุดเดิมทั้งหมด ใช้ commitQuestStep และ event step:report-guild เดิม ไม่เพิ่มschemaหรือledger ไม่แจกตอนรับ ไม่เพิ่มผลย้อนหลังให้ผู้จบแล้ว ไม่เปลี่ยนตอน2–6

รวม canonical/data/docs ของ root ece860f แล้ว regenerate shared/data/main-quests.ts เพื่อให้ E1-21 แจ้งรางวัลสองชนิดตรงกัน 189คิวเดิม เพิ่ม parity test เทียบ canonical q1 กับ tutorial constant และตรวจ additionalGrant:false/authority เดิม

หลักฐานสำคัญ

- SQLite concurrent submit ได้หนึ่งครั้งพอดี10HP/10MP/60 พร้อม30/15EXP ปิดเปิดฐานแล้วส่งซ้ำไม่เพิ่ม
- fullbag2ช่องแต่ยังมีเยลลี่1ช่อง ไม่สามารถจ่ายชุดยาสองชนิดได้ ต้องไม่มีของหรือEXPครึ่งชุด ขายเยลลี่แล้วส่งได้ครั้งเดียว
- triggerล้มที่INSERTยาMPซึ่งเป็นไอเทมชนิดที่สอง rollbackยาHPที่มาก่อน เงิน EXP และcompletion แล้ว retryได้ครบครั้งเดียว
- legacycompleted fixtureจ่ายชุดเก่าด้วยledger/eventเดิม8coins+2HPก่อนปิดฐาน เปิดใหม่ด้วยrewardล่าสุดแล้วยังdone ส่งพร้อมกัน5ครั้งไม่topup/ไม่เพิ่มMP
- network Town/Field/SQLite รับ ล่า เก็บ ขาย ส่งจริง inventoryได้รับ10HP+10MP+60เหรียญ (เงินขายเยลลี่2แยกเป็น62ในfixture) requestเดิม/ใหม่และเข้าเมืองใหม่ส่งอีกไม่เปลี่ยนinventory ไม่ขึ้นธงซ้ำ
- ก่อนครบเป้าไม่มีรางวัล และการรับประกันเยลลี่/สิทธิ์ปาร์ตี้ยังผ่าน

ผลตรวจ

- npm run typecheck -w @upclass/server และ @upclass/shared ผ่านก่อนregen; serverผ่านซ้ำหลังregen
- node --import tsx --test --test-concurrency=1 "packages/server/test/tutorial/*.test.ts" "packages/server/test/party/*.test.ts" "packages/server/test/main-quest/*.test.ts" packages/server/test/youngleaf/youngleaf-data.test.ts: 67/67ผ่าน หลังcanonical+regen (รวมcanonical3/3)
- fullserverก่อนregen node --import tsx --test --test-concurrency=1 "packages/server/test/**/*.test.ts": 807รายการ ผ่าน796 fail2 skip7 TODO2 ใช้266.55วินาที ไม่อ้างว่าทั้งชุดผ่าน
- failหนึ่งเกิด sparse checkoutไม่ได้รวม art/final/youngleaf-icons-v1/manifest.json เติมเฉพาะmanifestแล้ว youngleaf-dataทั้ง4ข้อผ่านใน67รายการล่าสุด ไม่ใช่บั๊กเกม
- failอีกหนึ่งคือ slime-drops G6.46: hollow.mill-flour-mimic.31 no-drop14.3% คาด35.8% ตรวจ baselineโดย git switch --detach dcfb5881 ในworktreeตน รันเฉพาะslime-drops.test.ts ได้1pass/1failข้อความเดียวกัน แล้วกลับbranchเดิม ยืนยันเป็นปัญหาในฐาน ไม่แก้ตารางดรอปจากงานนี้
- ไม่ rerun fullserverทั้งหมดหลังแก้เฉพาะgeneratedcue/paritytestและเพิ่มmanifest เพราะไม่มีproductionlogicเปลี่ยนจากรอบfull

ไฟล์ที่แก้ packages/shared/src/data/tutorial.ts, packages/shared/src/data/main-quests.ts, packages/server/test/tutorial/tutorial-approved.test.ts tutorial-room.test.ts tutorial-service.test.ts และ packages/server/test/main-quest/canonical.test.ts

ข้อจำกัด: ผลnetworkใช้โปรแกรมทดสอบ Colyseus/SQLite ไม่ใช่browserเล่นใหม่ทั้งสาย ภาพหน้าจอ/บท/สมุดและpreviewที่รับแล้วให้ประกอบผลทีมUI สาขาไม่รวมmain รอหัวหน้าClaudeตรวจรวม Rootถือtask-boardและติดตามbaseline drop issue ไม่มีการเปิดบริการหรือใช้ข้อมูลผู้เล่นจริง

Localworktree D:/CodexData/.codex/worktrees/main-quest-sequence/MMORPG (sparseไม่คัดภาพหลายGB) ใช้node_modulesเดิม aliassharedตรวจแล้วชี้worktreeนี้ ไม่ติดตั้งแพ็กเกจใหม่ Logsทดสอบอยู่TEMPของเครื่อง ไม่เข้าGit
