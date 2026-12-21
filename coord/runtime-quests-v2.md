# เควสจริง12ตอนและเปลี่ยนอาชีพ · G10.55/57/58/59

21 ธันวาคม 2026 · เจ้าของรับให้ต่อจากแผนเดิม ออกแบบเควสเปลี่ยนคลาสตามระดับ/อาชีพและรางวัลสมดุล เขียนโค้ดให้ทำงานและทดสอบก่อนรวมmainให้คนลอง

ฐานcodebranch codex/quest-runtime-v2 worktree D:/CodexData/.codex/worktrees/quest-runtime-v2/MMORPG เริ่มmain484407f3แล้วรวมPR10เป็นb7e72490 ไม่มีdeploymentจากขั้นเตรียมนี้ Node dependenciesreuseจากD:/MMORPGแต่@upclassชี้sourceในworktreeนี้ public/assetsครบ แนบworktreeกับแชตแล้ว

| ส่วน | ผู้ถือ | ไฟล์ |
|---|---|---|
| เควสหลัก1–12/ตัวติดตามห้อง | ทีมmain backend | server/main-quest, server/tutorial, rooms/FieldRoom, town/TownRoom, shared/data/main-quests/tutorial, generatorและdata/Quest/main-story +hollowwood-story +main-quest-dialogue |
| เควสอาชีพ/atomicchange/ครู | ทีมclass backend | newserver/class-quest, growth/change-job, persistence/types/sqlite/durable,memory-growth, shared/class-quest module,npcs/npc-names และservices adapters ไม่แก้Room/Scene/protocolเดียวกับทีมอื่น |
| หน้าจอ/นำทาง/ภาพหลักฐาน | ทีมclient | packages/clientทั้งหมดและtools/coordทดสอบของตน ไม่แก้shared/server/canonical |
| ประสาน ตรวจรวม เอกสาร/กระดาน | root | coord/runtime-quests-v2.md task-board.md รีวิวและรวมสาขา ทีมอื่นไม่แก้กระดาน |

ทุกคนใช้branch/worktreecodeเดียวนี้ แก้เฉพาะไฟล์ตน commitเฉพาะพาธของตนเมื่อพร้อม ไม่add-A ไม่switchbranch/mergeขณะทีมอื่นทำอยู่ Rootถือintegrationgit ส่งข้อความให้ทีมที่ถือไฟล์ก่อนขอpatchห้ามแก้ซ้อน ห้ามspawnทีมย่อยเพิ่ม

## สิ่งที่ใช้ต่อได้ทันที

จำนวนที่เจ้าของรับให้ลงเกมตามG10.56: ตอน1–6=5/10/10/15/15/20 ตอน7–12=10/15/20/10/10/10 ยอด150 เงื่อนไขรับเครดิตชนิด/ระดับ/แมพและafter-acceptมาจากserver จัดsnapshot/HUD/dialogue/สมุดให้ตรง

รางวัลแรก10HPเล็ก/10MPเล็ก/60เงิน/30Base/15Jobคงเดิม เยลลี่รับประกันใน3ตัวแรกแม้เป้าสไลม์5 ต้องไม่ชะลอไปตัวที่5 ตอน2–6คงเดิม บทป่าใช้ชุดเล็กในG10.54:เงิน12/14/16/18/20/24และยา0–1ต่อชนิดต่อเควส EXPตามที่ออกแบบให้เล่นทดสอบ ไม่เปลี่ยนราคา/dropตารางอื่นโดยพลการ MAX_LEVEL20ล่าสุดบนmainไม่เปลี่ยน Job cap10คงเดิม

main quest7–12ผูกtypeId/level/mapกับมอนhollowwoodจริง จุดตรวจเลือกทางที่เดินถึงและตรวจcollision/routeจากจุดเข้า ไม่ลงน้ำ/ข้ามกำแพง ไม่ย้ายNPCอัตโนมัติ ไม่เปิดแมพหรือgateอาชีพใหม่เพื่อให้ผ่านข้อมูล ต้องaccept/inspect/submitเอง ห้ามkill snapshotเปิดคุยหรือส่งเอง

ผู้จบแล้วคงจบ/ไม่จ่ายย้อนหลัง ผู้ค้างคงเครดิต/ขั้นที่ผ่าน ไม่ล้างหรือแปลงชนิดมอน เป้าที่เพิ่มใช้กับขั้นล่าที่ยังไม่ผ่านอย่างชัดเจน ถ้าต้องpatchpersistenceให้ทีมclassถือapplyตามคำขอทีมmain ไม่แก้ซ้อน

## เควสเปลี่ยนอาชีพ

ต่อG5.1ที่มีอยู่จริง server/growth/change-job กับledgerเดิม ใช้Novice BaseLv10ตามคำยืนยัน20ธ.ค. ไม่เพิ่มJobLv10gateจากร่างเก่า คุยกับนาเดียเพื่อเลือกสายแล้วรับสอบทั่วไปด้วงLv10ห้าตัว+กอบลินLv10ห้าตัว ใช้ความสามารถNoviceที่มีได้ ไม่บังคับสกิลที่ยังไม่มี ไม่จับเวลา ไม่ห้ามใช้ยา/กลับเมือง ไม่บังคับจบmain6ก่อนเปลี่ยนคลาส

เมื่อครบ ยืนยันอาชีพชัดเจนที่ครู เปลี่ยนjob+เสร็จเควส+โบนัสapproved8แต้ม/HPMPตามCLASS_PROFILESครั้งเดียวatomic ห้ามrawC2S.changeJobข้ามเควส/ระยะได้ในเกมปกติ คงlabเดิมเฉพาะโหมดlabที่serverเปิดจริง ไม่ใช้noviceModeเป็นเหตุskipในproduction ไม่เพิ่มschemaหากledgerเดิมรองรับ

ให้สามคลาสออกโจมตีจริงได้หลังเปลี่ยน ใช้starter/อาวุธฝึกที่มีในregistryและกติกามือG7.61 หากexistingclasschangeให้แล้วห้ามแจกซ้ำ ถ้าจำเป็นให้ของเพื่อให้เริ่มเล่นคลาสได้ ตรวจระดับ/คลาสถูกและatomicbagfull/ไม่หายของเดิม ไม่สร้างไอเทมหรือราคาใหม่

หลังเปลี่ยนมีเควสฝึกคลาสที่เลือกสั้น5ตัว ใช้basicattackที่คลาสนั้นมีจริง ไม่บังคับเรียนสกิลที่ยังไม่มีแต้ม Warriorฝึกใกล้ Mageฝึกเวทห่าง Archerฝึกยิงเคลื่อนที่ เป้ามอนที่มีจริงช่วง8–10ตามความเหมาะสม รางวัล100Base/50Job/12เงิน และยาHP1สำหรับWarrior MP1สำหรับMage/Archerครั้งเดียว ไม่แจกสกิล/แต้มตรงใหม่ นี่เป็นrewardplaytestขนาดเล็ก

ครูใช้NPC/รูปเดิมที่เหมาะเป็นstand-inตำแหน่งที่เดินถึง ไม่ทำภาพใหม่ ไม่เปิดcheatXP/level/labในUIปกติ ตัวเดิมที่จบ/มีอาชีพคงสถานะ ไม่resetหรือแปลงlegacyprofileเอง ไม่ล็อกmain/mapเพราะตัวเก่าไม่มีclassquesthistory

## Wireและตรวจจริง

ทีมclassกำหนดshared/data/class-quest.tsเป็นwirecontractและservicehooksให้main/Uiเร็วที่สุด ทีมmainถือRoom hooksทั้งหมด ทีมclassไม่แก้Roomไฟล์เอง
ต้องตรวจSQLite/networkซ้ำ/พร้อมกัน/restart/คำขอเก่ามาช้า/ผิดชนิดระดับแมพก่อนรับ/party/เต็มกระเป๋า/rollback/legacyครบMain12 และเลือก3คลาส/โบนัสไม่ซ้ำ/ข้ามสอบไม่ได้
UIตรวจactualcomponents+serverจริงในbrowserอย่างน้อยรับ/ล่า/ส่งตอนแรกและครู/เลือก3คลาส/ใช้อาชีพหลังเปลี่ยน/เปิดสมุด/เดินข้ามแมพ ใช้deterministicfixtureที่แยกserverทดสอบได้แต่รายงานprovenanceตรง ไม่อ้าง150killsnormalplaythroughจากseed
Chrome--mute-audioและmute=1 ไม่เปลี่ยนเสียงระบบ ปิดserver/browserของตนหลังเสร็จ ไม่แตะออนไลน์/เซฟจริง ไม่installpackageใหม่
Rootรวมcodeต่อเมื่อfeatureนิ่ง รันtypecheck/build/ชุดที่เหมาะสม และตามAGENTSให้หัวหน้าClaudeตรวจ/รวมก่อนmain ไม่อ้างว่าheadตอบรับหากไม่มีหลักฐาน

## ผลรวมสำหรับตรวจ main · 21 ธันวาคม 2026

โค้ดพร้อมตรวจบน codex/quest-runtime-v2 รวมฐาน PR10 ไว้แล้ว ไม่ต้องรวม PR10 แยกซ้ำ เปิดเล่นด้วย npm run quest:playtest ตาม docs/quest-playtest.md เกม/เซฟจริงในเครื่องแยกจากบริการออนไลน์ เปิดป่าโพรงไม้เฉพาะ launcher นี้และใช้การคำนวณอุปกรณ์เหมือน normal index ไม่มี lab/ปุ่มเพิ่มเลเวล

- Main12/243คิว เป้า150ตัว ค่ารางวัลเดิมและเยลลี่ใน3ตัวแรกตรวจครบ จาก canonical ชุดเดียว; จุดป่าหกจุดตรวจ geometry จริงจากประตูป่าและมี browser เดินผ่านเมือง→ทุ่ง→ป่า
- Novice ใหม่เริ่ม80HP/30MP บันทึก job marker รายตัว; starter kit กับ newNoviceProfile แยก option กัน ตัวเก่า hunter-trainee คงเดิม ไม่รีเซ็ตประวัติ/รูปลักษณ์/แต้ม/กระเป๋า
- Base10 สอบด้วงLv10ห้า+กอบลินLv10ห้า เปลี่ยน Warrior/Mage/Archer ที่นาเดียพร้อมอาวุธฝึก/โบนัสเดิมแบบ atomic ฝึกต่อห้าตัว100Base/50Job/12เหรียญ/ยา1ตามสาย รับครั้งเดียว
- Network/SQLite ครอบคลุมพร้อมกัน/คำขอซ้ำ/รางวัลล้มกลางทาง/กระเป๋าเต็ม/restart/legacy/เก็บเครดิตค้าง/ข้ามสอบไม่ได้ เปิดหรือคุยซ้ำไม่ให้เลือดฟรี

หลักฐานเล่นจริง: coord/runtime-ui/REPORT.md ตอนแรกใช้ normal Novice ล่าสไลม์5ตัวด้วยเมาส์จริง ไม่ seed HP/EXP/kill ได้เยลลี่ตัวแรกในรอบนี้ ส่งได้ยา10+10/เงิน60 (+ขายเยลลี่2เป็น62) เข้าใหม่ยอดเดิม การรับประกันกรณีไม่ดรอปจนตัว3ตรวจแยกด้วย deterministic SQLite/network tests

หลักฐานสามอาชีพใช้ trusted service/SQLite seed Base10 และเครดิตสอบ5+5 จากนั้นยืนยันเปลี่ยน/รับฝึกผ่าน UI และโจมตีด้วยเมาส์จริง ไม่อ้างเป็นการเล่นใหม่จนBase10หรือเดินล่า150ตัวครบ ผลเวลาชั่วโมงแรก/เศรษฐกิจยา/ผู้เล่น3–5คนยังเป็น G18.7 และเล่นต่างเครื่อง G17.3

ผลตรวจล่าสุด: typecheck shared/server/client และ client production build ผ่าน (มีคำเตือน chunk ขนาดเดิม) focused integration รอบสุดท้าย113/113 ผ่านรวมข้อความ/สมุดหลังจบฝึก ตัวตรวจ canonical/export-dialogue/progression/forest/pacing และ task-board ผ่าน full suite ที่เริ่มบน b6f21c8a หลังแก้ NPC/Heart fixtures:1657รายการ ผ่าน1642 ล้ม6 ข้าม7 TODO2 ใช้387574ms; หกล้มเป็นbaselineที่ยืนยันด้านล่างทั้งหมด UI regressionใหม่3ข้อและข้อความหลังฝึกจบเพิ่มหลังfullเริ่ม แล้วตรวจอยู่ในfocused113/113 ไม่อ้างว่า full suite ไม่มีfailure

Baseline ที่ยืนยันด้วยการรัน read-only บน main checkout2a8c31a7 (D:/MMORPG ไม่มีการแก้ไฟล์): PNG loader ล้ม3ไฟล์ client; slime-drops อัตรา no-drop กองแป้งเลียนแบบ14.3%เทียบ35.8%; equipment-data ร้านช่าง wb-crest; item-grades ยอด36เทียบ30 ตรงผลสาขานี้ทั้งหมด แยกติดตาม G6.75/G18.49/G18.50/G18.51 ไม่เปลี่ยนราคา/เรท/เกรดเพื่อข้ามเทสต์

ตรวจทานโดยทีม Codex อีกสองส่วนแล้ว ไม่พบปัญหาร้ายแรงใหม่ และแก้สมุด/คำพูดหลังฝึกจบกับ gearEffects launcher ให้ตรง normal คงสถานะ awaiting-head-review ตาม AGENTS ห้ามอ้างว่า Claude ตรวจแล้ว/รวมmainแล้ว/onlineVerifiedหรือdeployedจากผลในเครื่อง ไม่มีการแก้เซฟผู้เล่นจริงหรือเปิดเบต้าในรอบนี้

งานตรวจรวมเผยแพร่ที่ [Draft PR #11](https://github.com/Blackwell-cc/MMORPG/pull/11) รอหัวหน้าตรวจตาม AGENTS เปิดด้วย npm run quest:playtest ได้จากสาขานี้ สร้าง/ปิดlocalserver/clientแล้ว พอร์ตทดสอบ2791/5191/2793/2794/5193/5195ไม่ค้าง ไม่มี deployment ใดจากงานนี้
