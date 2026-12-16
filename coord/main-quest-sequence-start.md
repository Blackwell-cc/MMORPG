# เริ่มเชื่อมเควสหกตอนตามลำดับมอนที่รับแล้ว · G10.29–31

17 ธันวาคม 2026 · เจ้าของยืนยันใช้ลำดับและจำนวน 3 สไลม์ → 5 เห็ด → 5 กระต่าย → 6 ปู → 5 ด้วง → 3 กอบลิน ให้ปรับข้อมูลกับบทและเริ่มเชื่อมทดสอบทีละตอน

| งาน | ผู้ทำและสาขา | ไฟล์ที่ถือ |
|---|---|---|
| G10.29 ข้อมูลและบท | มะลิ Codex · codex/approved-quest-progression | data/Quest/ และเอกสารส่งต่อ ไม่แตะ packages |
| G10.30 เซิร์ฟเวอร์และตารางร่วม | ทีม Codex · codex/main-quest-sequence | packages/server/ packages/shared/ · สิทธิ์แก้ protocol/data อยู่ทีมนี้ |
| G10.31 หน้าจอและเดินทาง | ทีม Codex · codex/main-quest-ui | packages/client/ · ใช้ contract ของ G10.30 ไม่แก้ shared/server |
| ตรวจรวมโค้ดเกม | หัวหน้า Claude | รับ Draft PR และผลทดสอบก่อนรวม main |

ฐานใช้ PR #4 ตอนแรกกับ tutorial-screen และ tutorial-autowalk ของทีมเดิม ถ้าต้องรวมฐานให้รักษางานตั้งชื่อและ UI ล่าสุดใน main ไม่รื้อเขียนบทสอนซ้ำ

เควสหลักครบ 6 ตอนใช้รางวัลที่รับแล้ว 800 Base / 400 Job / 128 เหรียญ / ยาเล็ก 12 ขวดรวม ของเริ่มต้นกับเยลลี่สามตัวแรกเหมือนเดิม ยังไม่เปิดอาชีพหรือเปลี่ยนเพดานเลเวลจากงานนี้

ช่วงเลเวลเป้าตอน 2–6 ต้องอ่านข้อมูลมอนที่เซิร์ฟเวอร์สร้างจริง ห้ามเชื่อชื่อหรือระดับจาก client และต้องทดสอบผิดชนิด ผิดระดับ ผิดแมพ เหตุล่าซ้ำและเข้าใหม่ ข้อมูลป่าต่อเป็นแผนช่วงหลัง ไม่จ่ายรางวัลเควสหลักซ้ำ

รหัสคนและจุดโต้ตอบที่ยังว่างให้ทีมเลือกจุดทดสอบที่เดินถึงได้ตามผังเดิม จองใน contract ก่อนแก้ นำตัวละครประกอบหรือรูปที่มีมาแสดงชั่วคราวได้โดยระบุในผลทดสอบว่าเป็น placeholder ไม่อ้างว่าเป็นภาพตัวละครใหม่ที่เจ้าของเลือก ไม่เพิ่มบริการเสียเงิน

ข้อมูลหลักใช้ quests.json รูปแบบ 3 กับ dialogue.json ที่เปลี่ยนข้อความ 26 คิวจริงแล้ว คิวบทเดิม 189 คิวครบ รางวัลและสิทธิ์เยลลี่เดิมไม่เปลี่ยน ทีมได้ฐานรวมบทสอนตอนแรก หน้าจอ และนำทางเดิมแล้ว

จุดลูน่ากับไคใช้หน้ากิลด์ใกล้มีนาที่ x-90 และ x+90 ตามลำดับ ป้ายหน้า/หลังในทุ่งใช้ 5050,3700 และทางอ้อม 4276,2922 เป็นจุดทดสอบที่ต้องตรวจเดินถึงจริง ภาพคนใหม่ยังไม่เลือก ใช้ป้ายข้อความกับ marker เดิมก่อน นาเดียกับฉากเสริมไม่เป็นเงื่อนไขจบหกตอน

## ผลส่งมอบ

[Draft PR #5](https://github.com/Blackwell-cc/MMORPG/pull/5) รวมโค้ดทั้ง server/shared/client ที่ 6535ff516aaae11158cde81150db33e4cac9f72a โดยรวม backend a0fe5396 และฐานตอนแรก PR #4 แล้ว หัวหน้า Claude ตรวจและรวมโค้ดเกมต่อ ไม่ต้องรวม PR #4 ซ้ำเป็นอีกระบบ ข้อมูลและบท G10.29 เผยแพร่ใน main แล้ว โค้ดเกมยังอยู่สาขา ไม่ deploy

- ข้อมูล 6 ตอน คิว 189 และข้อความแก้ 26 คิวตรง canonical ตรวจยอดล่า 27 ตัว รางวัลเดิมและการอ้างอิงผ่าน
- Server full suite 472 รายการ ผ่าน 470 ล้ม 0 TODO เดิม 2 (collision experiments) บน production code 78dc9c87 ไม่มี production code เปลี่ยนหลังรัน เพิ่ม test ห้อง default32 อีกหนึ่งตัวภายหลังแล้วตรวจ main-quest targeted 12/12 ผ่าน
- Shared 99/99 ผ่าน Typecheck server/shared/client ผ่าน Client 519 รายการ ผ่าน 518 ข้าม 1 ล้ม 0 Build ผ่าน มีคำเตือน chunk เดิมเกิน 2000 kB
- Browser presentation 15 fixture cases ตอน 2–6 ที่ 1366×900 / 1920×900 / 390×844 ตรวจแสดงข้อมูลและยืนยันได้ ไม่มี page error ขนาด390ยังมีHUDเดิมซ้อนminimap เปิดงาน G15.21 ไม่ใช่การรับรองมือถือ
- Colyseus + SQLite seeded saves รับ/reloadพร้อมส่ง/ส่งตอน 2–6 ครบ 5/5 และคงบทหลังส่ง ตอนแรก seed หลังซื้อ/ล่า/เก็บ/ขายแล้วกดส่งจริงกับ reload ผ่าน การตรวจนี้ไม่พิสูจน์การดรอปเยลลี่ ใช้ backend regressions สำหรับสิทธิ์และรางวัล
- ส่ง basic attack จริงผ่าน GameLink/SDK กับเห็ด Lv2 จาก fixture hunt4/5 และ HP1 แล้ว HUD ไปขั้นคุยไคโดยไม่เปิดบทเอง เดินจริงจาก4276,3090เข้าระยะsurveyแล้วยืนยันพร้อมส่งได้ ไม่ใช่การทดสอบคลิกต่อสู้ผ่านcanvas
- เดินจริงจากเมืองข้ามทุ่งถึงเป้าเห็ดโดยไม่เพิ่มยอดอัตโนมัติ WASD/HUDstopล้างเป้าค้าง และ fixtureช่วงtransferกดคีย์จริงยกเลิกแล้วไม่เดินต่อ จุดอื่นตรวจcollision ไม่อ้างว่าเดินทุกเส้นในbrowser

[รายงานเซิร์ฟเวอร์และคำสั่ง](https://github.com/Blackwell-cc/MMORPG/blob/6535ff516aaae11158cde81150db33e4cac9f72a/coord/main-quest-backend-result.md) · [รายงานหน้าจอและวิธีตรวจซ้ำ](https://github.com/Blackwell-cc/MMORPG/blob/6535ff516aaae11158cde81150db33e4cac9f72a/coord/main-quest-ui-result.md) · [Wire contract](https://github.com/Blackwell-cc/MMORPG/blob/6535ff516aaae11158cde81150db33e4cac9f72a/coord/main-quest-wire-contract.md) · [ภาพและสคริปต์](https://github.com/Blackwell-cc/MMORPG/tree/6535ff516aaae11158cde81150db33e4cac9f72a/coord/main-quest-ui-evidence)

แก้บั๊กที่พบและตรวจแล้วในสาขา G10.32 จุดsurveyชนขอบ G10.33 delayedinteract G10.34 sharednaturaljellyซ้ำ G10.35 savequeue G10.36 ยกเลิกนำทางค้าง ใช้ledgerเดิม ไม่เพิ่มรุ่นSQLite ทุกแถวยังทำบางส่วนจนหัวหน้าClaudeรวม

## สิ่งที่ต้องทำต่อ

G10.2 G10.22 G10.30–36 ให้หัวหน้า Claude ตรวจรวมแล้วลองเล่นจากสร้างตัวจนจบตอน6โดยไม่seedร่วม G18.7 ตรวจผลจริงกับ G6.28 G6.35 ภาพคนใหม่และช่องportraitตาม G8.17 G8.21 และresponsive G15.21 ยังเปิด แผนป่า/คลาส/เพดานรอ G6.25 G5.2 G5.21 ไม่เปิดจากรอบนี้

ใช้marker/ข้อความprototypeของไคกับลูน่า ช่องportraitใหม่ว่าง ไม่สร้างภาพคนหรือแก้รูปผู้พูดเดิม บทเกริ่นoptionalที่serverยังไม่ส่งไม่ได้เปิดเอง ไม่อ้างว่ามีฉากเสริมทุกคิวแสดงในruntimeแล้ว การตรวจแบบseededไม่แทนการเล่นครบ27ตัวด้วยตัวละครใหม่ และยังไม่ใช่ onlineVerified/deployed

Worktreeข้อมูล C:/Users/Phanu/.codex/worktrees/town-script-review/MMORPG, backend C:/Users/Phanu/.codex/worktrees/main-quest-sequence/MMORPG, สาขารวม/UI C:/Users/Phanu/.codex/worktrees/main-quest-ui/MMORPG การแนบworktreeกับแชตผ่านเครื่องมือแอปไม่สำเร็จ (Transport closed) จึงแจ้งพาธตรงไว้

ปิดChrome/Vite5179/server2779และfixtureHTTP2780ที่เปิดเพื่อทดสอบแล้ว ไม่แตะserver2567ของงานอื่น เซฟทั้งหมดเป็นไฟล์ชั่วคราวหรือฐานในหน่วยความจำ ไม่แตะผู้เล่นจริง
## ตรวจรวมฐานล่าสุดก่อนส่งหัวหน้า

สาขารวม PR#5 ที่ e0dea173 รวม main2009e8f5 ซึ่งมีbetaและโบนัสWarrior G4.14 แล้ว แก้จุดชนโดยรักษาการเริ่มหน้ากิลด์ เครดิตเควส สิทธิ์เยลลี่ คิวsave และคืนมานาตามcastครบ

[ผลหลังรวมและคำสั่ง](https://github.com/Blackwell-cc/MMORPG/blob/e0dea173/coord/main-quest-postmerge-check.md) ระบุผลก่อน/หลังmergeแยกชัด Typecheckสามworkspaceและclientbuildผ่าน Sharedfull103/103 Clientfull527รายการผ่าน526ข้าม1ล้ม0 Focused99/99หลังแก้Heart รวมtutorial/party/mainquest/growth-room/warrior-skills/sharedwarrior-bonuses ไม่ได้อ้างว่าrerunfullserverหลังรวมG4.14 ผลfullserver470ผ่าน2TODOเดิมเป็นฐานก่อนmerge

Browserรับ/reload/ส่งตอน2–6และนำทางผ่านซ้ำหลังbeta และฆ่าเห็ดจริงผ่านSDKพร้อมเดินsurveyผ่านหลังG4.14 การทดสอบdevนี้ไม่ครอบคลุมinviteproductionflowและไม่ใช่เล่นทุกตอนจากต้นโดยไม่seed

พบและแก้ G10.37 / G10-c15 ใช้สูตรHeartเดิมร่วมField/Townเพื่อไม่ให้quest/tutorialrefreshและการเข้าเมืองลดMaxHP ตรวจnetworkจริง8/8 รวมlearn/re-entry/รับส่ง/กดซ้ำ โบนัสถูกตามระดับ hpไม่เกินmax และhp20ไม่เพิ่มจากการคุยซ้ำ งานยังทำบางส่วนรอClaudeตรวจรวม โค้ดเกมยังไม่อยู่main รายงานและกระดานเผยแพร่ก่อนเพื่อเชื่อมงานต่อเดิม ไม่มีงานเปิดอาชีพหรือปรับรางวัลเพิ่ม
