# ตรวจซ้ำหลังรวมฐานเบต้า · PR #5

17 ธันวาคม 2026 · สาขา codex/main-quest-ui รวม main b0ac9e06 หลัง code snapshot 6535ff51 และ docs merge f6a1744e ไม่มีการเปิดเบต้าหรือ deploy

จุดชนมีเฉพาะ packages/server/src/index.ts เก็บ import/config ของระบบเบต้าและ configureEntry หน้ากิลด์ร่วมกัน packages/client/src/net/connection.ts รวม beta กับช่องข้อความเควสอัตโนมัติแล้วตรวจซ้ำ

ผลหลัง merge

- Typecheck server/shared/client และ client build ผ่าน คำเตือน chunk เดิมเกิน 2000 kB
- Client full suite 527 รายการ ผ่าน526 ข้าม1 ล้ม0
- Server focused beta/main-quest/tutorial/party รวม78/78 ผ่าน ไม่ได้อ้างว่าเป็น fullserver รอบใหม่ ผล fullserverก่อนรวมเบต้า470ผ่าน2TODOเดิมยังอ้างตามรายงาน backend
- canonical runtime ตรง JSON รูปแบบ3 รวมพิกัดsurveyที่แก้แล้ว
- Browser real-roomรับ/reloadพร้อมส่ง/ส่งตอน2–6ครบ5/5 คงcompletedDialogue ไม่มีpageerror
- Browsernavigationเดินเมืองข้ามทุ่งถึงเป้า ไม่เพิ่มprogressเอง WASD/HUDstopและfixtureช่วงtransferกดคีย์ยกเลิกผ่าน
- กระดานบนฐานที่รวมนี้367งานย่อย ยอดตรงกัน

คำสั่ง server focused: node --import tsx --test --test-concurrency=1 "packages/server/test/beta/*.test.ts" "packages/server/test/main-quest/*.test.ts" "packages/server/test/tutorial/*.test.ts" "packages/server/test/party/*.test.ts"
Clientfull: node --import tsx --test --test-concurrency=1 "packages/client/test/**/*.test.ts"

หลักฐาน browser11ภาพใน main-quest-ui-evidence/ สร้างซ้ำบนworkingtreeหลังmergeนี้ JSONผลเท่าเดิม ไม่เพิ่มendpointหรือทดสอบรหัสเชิญproduction ใช้เซิร์ฟเวอร์devแยกกับseeded saveตามรายงาน UIเดิม ปิดChrome/Vite5179/fixture2779และ2780แล้ว

ข้อจำกัดเดิมยังอยู่ ต้องตรวจเล่นจากเริ่มใหม่โดยไม่seed ภาพคนใหม่ใช้marker/portraitว่าง HUD390มีส่วนซ้อนตามG15.21 โค้ดเกมให้Claudeตรวจรวม PR#5 เอกสารและข้อมูลเจ้าของรับแล้วอยู่main97127f98 ไม่อ้างว่าเกมออนไลน์หรือdeploy

## รวม Warrior G4.14 และปิด Heart regression

รวม main 2009e8f5 เพิ่มเติม จุดชน onMonsterKilled รักษาเครดิตเควส/สิทธิ์เยลลี่/คิวsave และรับ cast เพื่อคืนมานากับโบนัสล่าตาม G4.14 ครบ

พบ G10.37 ว่า quest/tutorial refreshMaxHP และเข้าเมืองใช้ค่า base จึงทำให้โบนัส Heart หาย ย้ายสูตรเดิมเป็น server/growth/warrior-hp.ts ใช้ร่วม Field/Town การเรียนสกิลปรับเฉพาะ delta max ตามกติกาเดิม การรับส่งหรือ retry ไม่ฟื้นเลือดฟรี ไม่เปลี่ยน balance

- Typecheck server/shared/client และ client build ผ่านหลังรวม
- Shared full103/103 ผ่าน Client full527รายการผ่าน526ข้าม1ล้ม0
- Focused99/99ผ่าน รวม tutorial/party/mainquest/growth-room/warrior-skills/sharedwarrior-bonuses หลังแก้Heart ไม่ได้rerunfullserverหลังG4.14
- Growth-room8/8รวมnetworktestใหม่2กรณี ตรวจlearn/re-entryในเมืองและtutorialสมัคร/รายงาน/mainquest2รับส่งซ้ำ/mainquest3ตรวจในทุ่งกลับส่งเมือง MaxHPตรงlevel+Heart hpไม่เกินmax และhp20ไม่เพิ่มจากคุยซ้ำ
- Browser check-combatหลังรวมG4.14 ฆ่าเห็ดLv2จริงผ่านSDKจากseedhunt4/HP1แล้วได้รับเครดิต ไม่มีบทเปิดเอง เดินสำรวจจริงพร้อมส่งผ่าน errors[] ปิดChrome/Vite5179/fixture2779/2780แล้ว
- บนฐานนี้กระดาน368งาน ยอดตรงกัน G10.37ทำบางส่วนรอClaudeรวม สถานะเปิดเกมจริงยังไม่เปลี่ยน

ข้อจำกัดและprovenanceของseededbrowser/SDKcombat/HUD390/portraitprototypeเหมือนรายงานเดิม รอการเล่นจากต้นโดยไม่seedและหัวหน้าClaudeตรวจรวม PR#5
