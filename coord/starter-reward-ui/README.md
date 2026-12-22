# G10.53 · หน้าจอรางวัลเควสแรก

20 ธันวาคม 2026 · codex/quest-starter-rewards-ui จาก main dcfb5881 · rootถือdata/Quest/board backendถือserver/shared ผลส่วนนี้เฉพาะclient ไม่deployหรือmerge main

- ชื่อเควสแรก “ชื่อแรกในสมุด” ใช้constเดิมร่วมตัวติดตาม/สมุด/รายละเอียด
- บทมีนาอ่านไอเทมทั้งหมดจากTUTORIAL_COMPLETION_REWARDและชื่อITEM_TYPES จึงกล่าวถึงHPเล็ก10และMPเล็ก10 พร้อม60เหรียญ EXP30/Job15
- หน้ารับและสมุดอ่านFIRST_HUNTที่อ้างrewardconstantเดียว หน้าส่งเปิดรายละเอียดเดิมก่อนยืนยัน มีจำนวน3/3กับ1/1 ปิดหรือยกเลิกไม่ส่งคำขอ Eค้างไม่ยืนยัน ยืนยันจึงผ่านTutorialControlเดิม ไม่มีclientจ่ายของ/advanceเอง
- หน้าต่างเดิมแสดง5รางวัลจัด3ช่องบน+2ช่องยา ลายภาพ/ไอคอน/ฟอนต์เดิม ไม่แก้ภาพ
- ผู้ส่งแล้วไม่มีข้อมูลreward-versionในsnapshot สมุดจึงระบุ “รางวัลของภารกิจ (ตามข้อมูลปัจจุบัน)” แทนการอ้างว่าผู้เล่นเก่าได้รับชุดใหม่นี้แล้ว ไม่มีปุ่มรับย้อนหลัง

ผลตรวจ
- clienttypecheckผ่าน
- focused38/38: quest-dialogue,quest-journal,tutorial,main-quest,key-taps
- clientsourcebuildผ่าน มีchunk warningเดิม >2000kB และwarningpublic URLบางภาพเพราะsparsecheckout ไม่ใช้buildชุดนี้เป็นdeploymentartifact
- browser12cases รับ/ส่ง/สมุดพร้อมส่ง/สมุดประวัติ ×1366/1920/390 ผ่าน ตัวเลข5ช่อง30/15/60/10/10 ไอคอนยา2ภาพ modalอยู่ในviewport ไม่มีpageerror เปิด/ปิดไม่ส่ง Eค้างไม่ส่ง explicitEส่งintentครั้งเดียว กดอีกครั้งไม่เพิ่ม
- ใช้actualTalkDialog/quest-offer/clerkDialogue/FIRST_HUNT ผ่านfixture ไม่ใช่การเชื่อมColyseusหรือจ่ายSQLiteจริง การกันgrantซ้ำเป็นผลจากbackendแยก

วิธีตรวจจากรากworktree
npm.cmd run typecheck -w @upclass/client
node --import tsx --test --test-concurrency=1 packages/client/test/quest-dialogue.test.ts packages/client/test/quest-journal.test.ts packages/client/test/tutorial.test.ts packages/client/test/main-quest.test.ts packages/client/test/key-taps.test.ts
npm.cmd run build -w @upclass/client
node node_modules/vite/bin/vite.js --config coord/starter-reward-ui/vite.config.mjs
ในอีกprocess node coord/starter-reward-ui/check.mjs

publicDirของfixtureอ่านD:/upclass-wt/first-quest-1051/packages/client/publicอย่างเดียว ตั้งUPCLASS_UI_ASSETSถ้าพาธต่าง Playwrightใช้createRequireของแพ็กเกจที่ติดตั้งเดิม Chrome--mute-audio/mute=1 ไม่แก้เสียงระบบ ภาพ4สถานะที่1366และchecks.jsonอยู่โฟลเดอร์นี้

Sparsecheckoutไม่copyภาพหลายGB restoreเฉพาะpublicportraits/crestและassetimport6ไฟล์ที่จำเป็นสำหรับunit/build ไฟล์restoreเป็นtrackedassetเดิม ไม่มีแก้byte ไม่ติดตั้งแพ็กเกจเพิ่ม

รวม backend ee1f376b กับ canonical ece860f แล้วที่ merge c61f0fdc (generated E1-21 และ189คิวตรงcanonical) clienttypecheckและfocused38/38ผ่านหลังรวม ไม่มีrendererเปลี่ยนหลังbrowser12cases ด้านบน ผลกันรับรางวัลซ้ำให้ดูreportbackendแยก ไม่อ้างว่าfixtureนี้ทดสอบจ่ายจริง ปิดChromeและVite5184แล้ว
