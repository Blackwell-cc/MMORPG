# G10.30 · ผลส่งต่อ server/shared เควสหลักหกตอน

17 ธันวาคม 2026 · branch codex/main-quest-sequence · worktree C:/Users/Phanu/.codex/worktrees/main-quest-sequence/MMORPG · remote Blackwell-cc/MMORPG. ส่งเป็น feature branch ให้หัวหน้า Claude ตรวจโค้ดก่อนรวม main ไม่ deploy และไม่แตะ task-board โดยตรง (root ถือ G10.29–31)

ฐาน: รวม d16261c ตอนแรก, bfae245 tutorial screen, dcba3a12 autowalk และ main 395c49df/G4.15 ด้วย merge รักษา party/naming/growth/skill dispatch ของ main. UI branch แยกจาก BASE5edee72; ไม่แก้ client หลังแยก BASE ยกเว้นการ merge main ตามคำสั่ง root.

ของที่ทำ

- ตอนแรกใช้ TutorialService/ledger เดิมและรางวัลที่รับแล้ว; ตอน2–6 ใช้ MainQuestService, server handlers ใน TownRoom/FieldRoom, snapshot เมื่อเข้า/กลับเข้า/คำสั่ง/kill ที่ได้เครดิต
- ผู้เล่นกดรับแต่ละตอนเอง แล้วล่าเฉพาะชนิด ช่วงเลเวล และแมพที่เซิร์ฟเวอร์ตรวจ หลังล่ามีขั้นคุยไค/ตรวจป้าย/สำรวจ/เทียบรายงานตาม JSON ต้องกดยืนยันแต่ละจุด
- interact ส่ง objectiveKey กัน delayed retry ข้ามไปปลดจุดถัดไป; accept/submit ใช้ NPC point ของขั้นนั้น ระยะ <=140
- รางวัล atomic และจ่ายครั้งเดียวต่อตัวละคร ใช้ quest_progress/events, commitQuestStep และ pickup_requests เดิม ไม่เปลี่ยน SQLite schema รางวัลทุก6ตอนคง800 Base /400 Job /128เหรียญ /ยา12 (ตอน2–6:770/385/120/10)
- Live meadow ใช้32sitesและ levelProfiles ล่าสุดจาก data/Monster; HP/shield/damage/EXP ต่างตามระดับจริง ส่ง MonsterState.level ให้ client
- รักษา party XP/drop rights ของ main: natural ส่วนตัวแปลงเป็นสิทธิ์เฉพาะเจ้าของได้; shared natural ไม่ถูกลบไปเป็นของส่วนตัว คนเก็บ natural ก่อนตัวที่3ไม่รับชดเชยซ้ำ ส่วนคนยังไม่ได้มีสิทธิ์ของตน
- successful jelly pickup หลังสมัครบันทึก guild-journey.jelly-received atomic; missed room callback ซ่อม picked counter เมื่ออ่านบทสอนอีกครั้ง คำสั่งเควสเข้า save queue และ catch เพื่อคิวไม่ตายเมื่อบันทึกล้ม
- จุด prototype และ wire อยู่ coord/main-quest-wire-contract.md; survey ย้ายเป็น4276,2922เพราะจุดเดิมอยู่ในน้ำ ยังใช้ marker/ภาพเดิม ไม่สร้างภาพคนใหม่

การตรวจที่ทำ

- npm run typecheck -w @upclass/server และ -w @upclass/shared: ผ่าน
- node --import tsx --test --test-concurrency=1 "packages/shared/test/**/*.test.ts": 99/99 ผ่าน
- node --import tsx --test --test-concurrency=1 "packages/server/test/main-quest/*.test.ts": 12/12 ผ่าน (canonical catalogue/cues/goals/sites/profiles, real room32sites/default live room, collisionที่รัศมีตัวจริง, sequential SQLite, wrong facts, duplicate/racing submit, full bag, trigger rollback, delayed inspect retry, restartทุกkill/inspection/submit)
- actual party room + tutorial approved: 14/14 ผ่านในรอบfullserverสุดท้าย รวม shared natural ก่อนthird killและไม่ได้รับ room callback, personal/sharedสิทธิ์ชดเชยแยก2คน
- node --import tsx --test --test-concurrency=1 "packages/server/test/**/*.test.ts": 472 tests /470 pass /0 fail /2 TODOเดิม (collision experiments) ใช้เวลา150.49วินาที บน78dc9c87ที่รวมmain395c49df/G4.15; หลังเริ่มfullsuiteเพิ่มเฉพาะtest default32อีก1และตรวจbodyradiusจริง แล้วรัน targeted12/12ผ่าน ไม่มีแก้production codeภายหลัง
- node coord/check-task-board.mjs: ยอดตรง351งานย่อย18หมวด6เฟส ณmainฐานที่รวม rootอัปเดตกระดานต่อ

การ reconcile ที่ตั้งใจ

ฐาน youngleaf เดิมมี HP/shield/EXP และเลเวลของหลายชนิดไม่ตรง design/levelProfiles ใหม่ จึงปรับ shared youngleaf base ให้ตรง accepted JSON โดยคง data equality test; goblin period1300ตามJSON. room testโล่ปูปรับ110เป็น96ตามprofile Lv4 (พฤติกรรม break ยังตรวจครบ). Legacy lifecycle fixtureระบุ questLevelBands:false ชัดเจนและมีtest live default32ต่างหาก ไม่ใช้เทสต์legacyอ้างว่าruntime32ผ่าน.

ข้อจำกัด/ส่งต่อ

- backendผลนี้แยกจาก browser end-to-end ของ G10.31; ไม่มีการอ้างว่า ownerได้เล่น, onlineVerified หรือ deployed
- sceneจุดคน/รายงานเป็น prototype text/marker; Zen/Nadia และฉากเสริมไม่ใช่เงื่อนไขจบที่เพิ่มเอง
- ตำแหน่งผ่านcollisionendpointและบ้านมอนผ่านbodyradius; หลักฐานเดินถึงจริงและการแสดงlevel/completedDialogueให้รวมกับผลของ UI agent
- ข้อมูลforest/classes/capsและภาพที่รออนุมัติไม่เปิดจากงานนี้ ไม่ติดตั้งบริการ/แพ็กเกจเพิ่ม
- ทดสอบใช้ SQLiteชั่วคราว/ห้องทดสอบ ไม่มีข้อมูลผู้เล่นจริง

สร้าง catalogue ใหม่: node coord/generate-main-quest-runtime.mjs แล้วรัน canonical.test.ts; runtimeใช้ shared TS ที่browser importได้ ไม่ผูก pathข้ามworktreeหรือ Node fsเข้าclient.

งานต่อ: G10.31 รวมหลักฐาน browser/client; G10.30 ให้หัวหน้า Claude ตรวจและรวมโค้ดเกม RootดูแลPRกับtask-boardต่อ ไม่มีการเปิดงานซ้ำหรือส่งให้บริการภายนอกในงานนี้.
