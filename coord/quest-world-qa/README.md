# G10.96 · ผู้ดูแลพื้นที่และป้ายภารกิจ

เจ้าของสั่งเพิ่ม NPC และสิ่งที่สำรวจที่มีตัวตน พร้อมเครื่องหมายรับ/ส่งบนฉากและแผนที่

## ขอบเขต

เพิ่ม NPC ชื่อใหม่ 18 คนเป็นผู้รับ/ส่งหลักของ 42 เควสภูมิภาคและ 8 เควสสำรวจ ใช้ภาพตัวประกอบ UPCLASS เดิม v69 และภาพหน้าที่เกมใช้เดิม มีตัวจริง ป้ายชื่อ กดคุย และตำแหน่งเท้าบนผังโลก เควสหลักยังใช้มีนา ไค ลูน่า และคนในเนื้อเรื่องเดิม บทพูดเควสเสริมแสดงชื่อผู้ดูแลท้องถิ่นตรงกับหน้ารับ/ส่ง ตัวติดตาม และแผนที่ เซิร์ฟเวอร์ตรวจแมพ/ระยะจากจุดเดียวกับไคลเอนต์ รักษาเครดิตเก่าและให้ส่งที่คนเดิมได้สำหรับผู้เล่นที่เดินกลับเมืองก่อนแพตช์ ไม่มี schema ใหม่

รายชื่อ ริน, มิลลี่, เฟย์, สน, มูน่า, เหมย, โซล, ใบชา, เรย์, เพลิน, โบลต์, นาวา, สโนว์, นิล, วิน, ฟ้า, หยก และไอวี่ ขึ้นในพื้นที่ตามสถานะเปิดแมพ ตำแหน่งและหน้าที่ทั้งหมดอยู่ใน `packages/shared/src/data/regional-quest-npcs.ts` ตรวจขอบชน ไม่บังประตูหรือจุดสำรวจ 14 จุดแรกอยู่ในเขตเกิดเดิมโดยไม่สร้างเขตพักเพิ่ม

## ภาพและสถานะ

- ! ทอง สำหรับรับเควส และ ? เขียวสำหรับคุย/ส่ง เหนือป้าย NPC
- แว่นขยายเหนือวัตถุจริง กดวัตถุหรือไอคอนเพื่อเริ่มสำรวจ 4 วินาที ใช้จุดสำรวจที่เซิร์ฟเวอร์ยืนยัน
- แผนที่ย่อและแผนที่ใหญ่แสดงจุดตามสถานะ กดไอคอนบนแผนที่ใหญ่เพื่อนำทางได้
- ตรวจ 89 จุดสำรวจใน 24 แมพ ใช้ป้าย หิน โคม ผลึก เสา ตอไม้ และของประกอบฉากเดิม วางใกล้จุดจริง มีภาพหลักหินสำรองเมื่อแมพไม่ได้กำหนดภาพเฉพาะ
- G10.95 ย้ายจุดสำรวจออกจากฝูงมอนและทำเขตพักแล้วใน main 0a2a5417d งานนี้อ่านพิกัดกลางเดียวกันและจัดตำแหน่ง NPC เรย์ในที่ราบพายุสายฟ้าให้ห่างจุดสำรวจที่ย้ายใหม่ 227 px ส่วน G10-c24 ยังเป็นรายการภาพเฉพาะแมพใหม่ของทีม

## หลักฐานจริง

Chrome 1366×768 สนามทดสอบถ้ำผลึก ผู้เล่น Lv12 กด ! เหนือตัว NPC เพื่อรับเควส กดไอคอนประกอบวัตถุเพื่อสำรวจ 4.167 วินาที หลังสำรวจไอคอนเปลี่ยนเป็น ? แล้วเดินกลับกดส่งกับรินสำเร็จ ไม่มี pageerror รางวัลกันซ้ำและการตรวจระยะตรวจในเซิร์ฟเวอร์ด้วย รอบสำรวจตั้งตัวละครไว้หลังล่าครบ 20 ตัวในเซฟทดสอบ จึงวัดการกดสำรวจ เดินกลับ และส่งจริงโดยตรง

[ฉาก NPC](evidence/offer-world.png) · [แผนที่รับ](evidence/offer-map.png) · [ฉากวัตถุ](evidence/survey-world.png) · [แผนที่สำรวจ](evidence/survey-map.png) · [แผนที่พร้อมส่ง](evidence/survey-ready-map.png) · [ฉากพร้อมส่ง](evidence/ready-world.png) · [ส่งสำเร็จ](evidence/completed-world.png) · [รายงาน](evidence/report.json)

ทดสอบซ้ำหลังรวม main 0a2a5417d (G10.95) ภาพจุดสำรวจเป็นโคมที่อยู่ข้างกลุ่มผลึกและห่างฝูงมอนมากขึ้น รอบล่าสุดส่งสำเร็จ มีคำเตือนขนาด snapshot Colyseus ในห้องทดสอบที่ติดตามอยู่ใน G18.151

ตรวจชุดเควสและ UI 87/87, จุดสำรวจและเขตพัก 25/25 หลังรวม G10.95, typecheck ทั้งสาม workspace, Vite bundle และกระดาน 1507 งานผ่าน การตรวจภาพถนนซ้ำผ่านหลัง materialize ภาพเดิมจาก Git ใน sparse checkout

[PR #71](https://github.com/Blackwell-cc/MMORPG/pull/71) ส่งหัวหน้า Claude ตรวจรวมและจัดคิวอัปเดตพร้อมทีม ยังไม่ได้อัปเดตออนไลน์

## วิธีตรวจ

`node --import tsx --test packages/client/test/quest-world-markers.test.ts packages/client/test/survey.test.ts packages/client/test/main-quest-marker.test.ts packages/client/test/main-quest-points.test.ts packages/client/test/town-map-npcs.test.ts packages/client/test/town-markers.test.ts packages/client/test/world-map.test.ts packages/client/test/quest-boxes.test.ts packages/client/test/quest-continuation.test.ts packages/server/test/main-quest/continuation.test.ts`

`npm run typecheck` · `node coord/check-task-board.mjs`

สนามจริงในเครื่อง: `node --import tsx tools/e2e/quest-world-local.mts` รอ QUEST_WORLD_READY แล้วรัน `node tools/e2e/quest-world-browser.mjs` ในอีกหน้าต่าง ใช้เซฟใหม่ที่ coord/quest-world-qa/local/ พอร์ต 2762/5206 ระบุ UPCLASS_QA_PUBLIC เมื่อใช้ภาพใน checkout ทีมแบบอ่านอย่างเดียว ส่วน Playwright และ Chrome สามารถกำหนด UPCLASS_QA_PLAYWRIGHT/UPCLASS_QA_CHROME ได้
