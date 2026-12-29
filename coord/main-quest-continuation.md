# G10.73/G10.55 · เส้นทางหลังรายงานตอน6

คำสั่งเจ้าของ: ทำเควสต่อไปล่ามอนในแมพถัดไป ยากขึ้นและผลตอบแทนสูงขึ้น ขอบเขตลงมือเริ่มเส้นหลักป่าโพรงไม้→บันไดป่า→หอคอย→ค่ายกระโจม→กังหันกลางผา→ป่ารากอำพัน ตอน7–42 ใช้มอนจริงLv10–42 เพดานปัจจุบัน50และตอน1–6คงเดิม เจ้าของตอบยืนยันแล้ว: ทำต่อเนื่องทุกแผนที่เปิดตามเลเวลเกมรองรับ จึงเพิ่มสายภูมิภาค14แมพที่มีมอนและสำรวจ4แมพที่ยังไม่มีฝูง ไม่บังคับย้อนล่าระดับต่ำในเส้นหลัก

branch codex/main-quest-continuation ฐาน893a3afd รวม origin/main c58a5358 สำหรับตรวจร่วมแล้ว ในC:/Users/Phanu/AppData/Local/Temp/codex-potion-shop-intro/MMORPG Rootถือ data/Quest/continuation, tools/main-quest-continuation.mts, coord/generate-main-quest-runtime.mjs, shared/main-quests, server/main-quest, client/quest-offer+quest-box และtestที่เกี่ยวข้อง ไม่แตะFieldRoom/TownRoomหรือเซฟจริง Rootใช้AI Team Leadershipแบ่งagent regional_catalogถือเฉพาะregions-design/regions.json+เครื่องมือสร้างregions ส่วนrootถือmain/service/client/board/tests ห้ามแก้ซ้อนและห้ามgitcommit/pushจากagent ไม่มีงานภาพหรือไอเทมใหม่ ไม่ดึงPR11เก่ามาทับmain

ใช้forest6ตอนที่ร่างไว้เป็นเนื้อเรื่องต้นทาง ปรับรางวัลจากmainQuestRewardตอน6ปัจจุบัน(1600Base/800Job/40เงิน) ไม่ใช้ตัวเลขเก่า250/125 รางวัลใหม่ตั้งจากขั้นEXPปัจจุบันและเพิ่มเงิน/ยาตามลำดับ ไม่แก้drop/ราคา/class/mapflags/เพดานเลเวล

หลักประกัน: sequential accept/hunt/inspect/submitจากserver, wrongtype/level/map/beforeacceptไม่นับ, คงตอนเดิมที่จบ/ยอดที่ค้าง, ไม่มีรางวัลย้อนหลัง, จ่ายพร้อมสถานะครั้งเดียวatomic/กระเป๋าเต็มไม่ทำของหาย, ไม่ส่งNPCข้ามแมพเอง ตัวเลขและเวลาหลังLv10เป็นสมดุลสำหรับลอง ไม่อ้างเป็นเวลาวัดจากbrowserครบทุกตัว

เพิ่มขอบเขตRoot: server/persistence/types+sqlite-backend สำหรับเลือกlaneแบบatomicในตารางquestเดิม, main-quest/room-main-quest, client/main-quest-control+quest-journal+ui/quest-offer และFieldSceneเฉพาะcallbackสมุด ไม่เพิ่มschemaหรือดึงbranchเก่าทับงานคนอื่น

## สิ่งที่พร้อมตรวจ

- เส้นหลักใหม่ 36 ตอน (7–42) + ภูมิภาค 42 งาน + สำรวจ 8 งาน รวมใหม่ 86 งาน/602 คิวบทพูด ครอบคลุม 26 แผนที่รวมเมืองกับทุ่งเดิม ดู [สารบัญข้อมูล](../data/Quest/continuation/INDEX.md), [ตารางตอนหลัก](../data/Quest/continuation/README.md), [ตารางภูมิภาค](../data/Quest/continuation/regions-README.md)
- เส้นหลักล่า 15–45 ตัว/ตอน รางวัล Base EXP 1,650→24,800, Job ครึ่งหนึ่ง เงิน 65→415 เหรียญ และยาเดิม 2HP/1MP เพิ่มเป็น 3HP/2MP เมื่อจบช่วง ขนาดยาอิงระดับ ตัวเลขพร้อมเล่นทดสอบตามคำสั่ง ไม่ใช่สมดุลที่วัดเวลาจริงแล้ว
- ภูมิภาคแต่ละสายล่า 20/25/30 ตัว เริ่มหลังจบตอน6และถึงเลเวลขั้นต่ำ เลือกสายผ่านสมุดได้ งานที่รับแล้วแต่ไม่ได้ติดตามยังนับการล่าที่ตรงเงื่อนไข ห้ามเลือกข้ามงานก่อนหน้าของสายนั้น สายสำรวจไม่มีเป้าฆ่าหรือมอนสมมติ
- เซิร์ฟเวอร์ตรวจ map flagเมื่อรับงานใหม่ และตรวจเลเวลขั้นต่ำของสายภูมิภาค/สำรวจ (เส้นหลักใช้ระดับแนะนำเดิม ไม่เพิ่มgateเลเวล) งานที่รับก่อนแมพปิดยังคงยอดและส่งรางวัลที่ทำครบได้ สมุดใช้ completedQuestIds จริง ไม่ทำเครื่องหมายสายอื่นสำเร็จเอง เซฟการเลือกใน quest_progress/quest_events เดิม ปิดเปิดใหม่แล้วยังจำ และ replay คำขอเก่าไม่เปลี่ยนสายล่าสุด
- ตอน1–6คงข้อมูลเดิม (SHA256 JSON `4b3b37f44965951d85531a0aed19b4f79c6eb6dd7b0ede0aa23a0614681a2f20`) ไม่แก้บทสอน/การเปลี่ยนอาชีพ/ตารางEXP/เพดาน50/ดรอป/ราคา/สวิตช์เปิดแมพ/เซฟผู้เล่นจริง

## หลักฐานและวิธีทดสอบ

1. `npm run typecheck` ผ่าน shared/server/client
2. `node --import tsx --test packages/server/test/main-quest/*.test.ts packages/server/test/persistence/*.test.ts packages/server/test/tutorial/*.test.ts packages/client/test/main-quest.test.ts packages/client/test/quest*.test.ts packages/client/test/potion-shop-intro.test.ts` ผ่าน 180/180 ข้อ: ทั้ง86งานทำจนส่งครบ, เปิดSQLiteใหม่ทุกงาน, ส่งพร้อมกัน/replayไม่เพิ่มของซ้ำ, กระเป๋าเต็มและบังคับinsertล้มเหลวrollbackทั้งชุด, map/type/level/prerequisite, เครดิตสายที่ไม่ติดตาม, trackซ้ำข้ามrestart และSDKเข้าห้องจริง/ออกเข้าใหม่
3. `node --import tsx tools/main-quest-continuation.mts --check`, `node --import tsx tools/main-quest-regions.mts --check`, `node --import tsx tools/quest-continuation-balance.mts --check` ผ่าน เส้นทางจุดตรวจ86และทางข้ามประตู32เดินไม่ชนตามผังปัจจุบัน จำลองBaseEXPเส้นหลักเริ่ม10จบ42และอยู่ในช่วงเป้า±1 ไม่ใช่การจับเวลาหรือจำลองอุปกรณ์/ปาร์ตี้
4. [QA หน้าจอจริง](quest-continuation-qa/README.md) ใช้ QuestBoard/openQuestOffer/MainQuestControl จริงกับ snapshotจำลอง ตรวจจอ1366/1920/390/320 ปุ่มคลิกและEส่งtrackเท่านั้น ไม่มีacceptหรือรางวัลในclient ผ่าน6รายการ ไม่มีpage errorหรือHTTP error
5. Vite client bundle build ผ่านแบบ `copyPublicDir:false` และอ่านpublicเดิมผ่านทางread-only ไม่มีการคัดลอกชุดภาพ2GBหรือเปลี่ยนไฟล์ต้นฉบับ sparse checkoutมีคำเตือนURLภาพที่ไม่ได้materializeและchunkเดิม จึงไม่ใช่แพ็กเกจdeployครบหรือหลักฐานออนไลน์
6. `node coord/check-task-board.mjs` และ `git diff --check`

## ส่งต่อและข้อจำกัด

สถานะ: โค้ดพร้อมให้หัวหน้า Claude ตรวจรวมใน main ตาม AGENTS.md งานเกมไม่รวมเอง ไม่ deploy และไม่อ้างว่าเล่นออนไลน์แล้ว หัวหน้าตรวจ flags ของรุ่นรวมก่อนเปิดเควส ทั้งเซิร์ฟเวอร์และclientต้องใช้ชุดแมพตรงกัน

G10.73/G10.55/G10.74 ยังไม่ปิดจนรวม main งานต่อ G18.7 วัดเวลาจริง/ต้นทุนยา/ปาร์ตี้/ความหนาแน่นและปรับรางวัลจากหลักฐาน; G17.3 ทดลองข้ามเครื่องหลังรวม; G6.79/G6.80 เป็นเจ้าของมอนของ4แมพสำรวจและงานปรับระดับวงสอง เมื่อ runtime เปลี่ยนให้สร้าง catalogue/routes ใหม่และทบทวนสมดุลก่อนใช้ ไม่เร่งเพดาน50ตามข้อเสนอระดับ35–75ที่ยังเป็นคนละงาน

PR11 เก่ามี class/pacing และบทป่ารุ่นก่อน ยังไม่รวมทั้งก้อนหรือปิดแทนงานนั้น PRรอบนี้แทนส่วน continuation เท่านั้น ไม่แตะรางวัลครั้งแรก10HP/10MP/60และเยลลี่รับประกันใน3สไลม์แรก

ส่งตรวจแล้ว: [Draft PR #33](https://github.com/Blackwell-cc/MMORPG/pull/33) · source2fe9a40d / รวมmain694ccd1d (c58a5358) / หลักฐาน745d7bdb · สาขาcodex/main-quest-continuation อัปGitHubแล้ว รอClaudeตรวจรวมและทดสอบรุ่นรวม ไม่เปิดเบต้าซ้อนทีม
