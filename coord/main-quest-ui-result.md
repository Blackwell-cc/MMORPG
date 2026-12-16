# G10.31 — Main quest client handoff

วันที่ 17 ธันวาคม 2026 · branch `codex/main-quest-ui`

รวมฐานเกม `5edee72`, main `395c49df` (รวม Warrior 16 skills) และ backend final `a0fe5396` แล้ว โค้ดเกมรอ Claude review และรวม main ตามขั้นตอนทีม ไม่มี deploy หรือแตะเซฟผู้เล่นจริง

## สิ่งที่ต่อแล้ว

- ตอน 1 ใช้บทสอนเดิม; ตอน 2–6 รับ `mainQuest`/`mainQuestResult` และส่ง `mainQuestAction` ผ่าน GameLink เดิม
- ใช้ตัวติดตาม กระดานภารกิจ กล่องคุย และระบบเดินเดิม แสดงชื่อมอน ระดับ จำนวน และความคืบหน้าจากเซิร์ฟเวอร์ ไม่มี client advance หรือปุ่มข้ามในเกมปกติ
- รับ/ตรวจ/ส่งต้องยืนยันในบรรทัดสุดท้าย การเดินถึงเป้าหรือรับ kill snapshot ไม่เปิดบทพูดและไม่ทำรายการเอง
- เก็บ requestId และ objectiveKey เดิมตอน retry; บทตรวจเก่าไม่สามารถยืนยันขั้นใหม่ได้; ผลส่งสำเร็จเปิด completedDialogue ของเซิร์ฟเวอร์ คงข้อความไว้เมื่อ snapshot ตอนถัดไปมาถึง และไม่เปิดซ้ำจากผลเดิม
- นำทางข้ามเมือง–ทุ่งแล้วต่อไปยังจุดเป้าได้ ยกเลิกด้วย WASD คลิกพื้น โจมตี สกิล พุ่ง เก็บของ หรือปุ่มหยุด รวมเจตนากดระหว่างรอ transfer แล้วล้างเป้าค้าง
- แสดงระดับมอนแต่ละตัวจาก `MonsterView.level` เมื่อเลือกเป้า รองรับห้องเก่าที่ไม่มี level
- แก้ syntax ที่หลุดจาก merge ฐานใน connection/link และต่อ AutoWalk ให้ TutorialControl ตามโครงเดิม

## ผลตรวจและขอบเขตหลักฐาน

หลักฐานและสคริปต์อยู่ `coord/main-quest-ui-evidence/` ทุก browser เปิด Chromium ด้วย `--mute-audio` และหน้าเกม `mute=1` ไม่มีการเปลี่ยนเสียงระบบ

| ชุดตรวจ | สิ่งที่พิสูจน์ |
|---|---|
| `check-browser.cjs` | 15 presentation fixtures ตอน 2–6 ที่ 1366×900, 1920×900, 390×844: HUD, บทคุย, ปุ่มยืนยัน, ไม่ complete เอง, ไม่มี page error |
| `check-real-room.cjs` | 5/5 ตอน 2–6 ผ่าน Colyseus + SQLite `:memory:`: เดินเข้าระยะ รับจริง reload กลับมา ready ส่งจริง ปลดตอนถัดไป และคงบทหลังส่ง |
| `check-combat.cjs` | server มอน `band-m2` เห็ด Lv2 จริง; seed hunt 4/5 และ HP1 เฉพาะ fixture แล้วส่ง basic attack ผ่าน GameLink/SDK จริง → kill credit เปลี่ยน HUD เป็น hear-return-route ไม่มีบทเปิดเอง; seed survey แล้วเดินจริงจาก 4276,3090 เข้าระยะจุด 4276,2922 ยืนยันตรวจผ่านปุ่ม → ready |
| `check-first.cjs` | seed ยอดหลังซื้อยา/ล่า 3/เก็บเยลลี่/ขาย แล้วกดส่งเควสบทสอนจริง → done ปลดตอน 2 และ reload ยัง done |
| `check-navigation.cjs` | เดินจริงจากเมืองข้ามไปทุ่งถึงเป้าล่าโดย progress ไม่เพิ่ม; WASD และ HUD หยุดล้าง queue; แยก fixture สถานะ transfer แล้วกดคีย์จริง ยืนยันเป้าเก่าไม่กลับมาเดินเอง |

`server-fixture.mjs` เป็นเซิร์ฟเวอร์ทดสอบแยก พอร์ต 2779 กับ HTTP ควบคุม fixture เฉพาะ localhost:2780 ใช้ฐานในหน่วยความจำ ไม่เพิ่ม endpoint หรือปุ่มทดสอบลงเกม การ seed objective ใช้สำหรับแยกทดสอบ UI จึงไม่ใช่การเล่นล่าครบทุกตัวทุกตอนผ่าน canvas; การตีจริงด้านบนส่งผ่าน SDK ไม่ใช่ mouse combat playthrough การรับประกันเยลลี่และ reward atomic/idempotent ตรวจฝั่ง backend ตาม `coord/main-quest-backend-result.md`

## วิธีตรวจซ้ำ

จาก root ของ worktree นี้ เปิดสอง process: `npm.cmd run dev -w @upclass/client -- --port 5179` และ `node --import tsx coord/main-quest-ui-evidence/server-fixture.mjs` จากนั้นรันสคริปต์ `check-*.cjs` ทีละตัว (ชุด real-room/first/combat ต้อง restart server-fixture ก่อนรันซ้ำ เพราะแต่ละชุดเปลี่ยนเซฟทดสอบ) ปิดทั้งสอง process หลังตรวจ

ตรวจโค้ดด้วย `npm.cmd run typecheck -w @upclass/client`, `npm.cmd run build -w @upclass/client` และ `node --import tsx --test --test-concurrency=1 "packages/client/test/**/*.test.ts"` client tests 519 รายการ: ผ่าน 518 ข้าม 1 ล้มเหลว 0 (รวม main-quest tests 9 รายการ) ผลละเอียดใน `unit-tests.log` และไฟล์ `*-checks.json` build ผ่าน มีคำเตือน chunk เดิมเกิน 2000 kB

## ข้อจำกัดและงานต่อ

ใช้ป้ายข้อความชั่วคราวสำหรับ Mina/Luna/Kai และจุดสำรวจ ตามพิกัด server ไม่มีภาพคนใหม่และไม่แก้ภาพผู้พูดเดิม ตำแหน่ง marker เป็น prototype และช่อง portrait ของ id ใหม่ว่างตามจริง การเดินจริงพิสูจน์เส้นเมือง→เป้าเห็ดและจุด survey; จุดอื่นตรวจ collision ฝั่ง backend ไม่อ้างว่าเดินครบทุกเส้นใน browser

ตอน 1 ไม่เปลี่ยนบทพูดหรือรูปเดิม บทเกริ่น optional ที่ server ยังไม่ส่งไม่เปิดเอง; ข้อมูลบทหลักอ่านจาก server catalogue ที่ generate จาก canonical เจ้าของรับแล้ว ขนาด 390 ตัวติดตามและการยืนยันกล่องคุยทำงาน แต่ HUD เดิมด้านบนกับ minimap มีส่วนซ้อนกันตามภาพ ยังต้องมีงาน responsive HUD แยก ไม่ใช่การรับรองการควบคุมมือถือทั้งเกม

งานต่อ G10.31: root รวม backend/UI เป็น Draft PR เดียวให้ Claude ตรวจ แล้วทดสอบผู้เล่นใหม่ตั้งแต่สร้างตัวจนจบตอน 6 โดยไม่ seed พร้อมตรวจภาพ NPC/บทเกริ่นในงานภาพที่รับผิดชอบแยก Root เป็นผู้ปรับ task-board กลาง ไม่มีการจองงานซ้ำในสาขานี้
