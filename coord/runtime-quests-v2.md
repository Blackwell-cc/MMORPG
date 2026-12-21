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
