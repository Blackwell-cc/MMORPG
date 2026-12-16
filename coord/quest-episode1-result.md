# G10.27 · ตอนแรกฝั่งเซิร์ฟเวอร์และการรับประกันเยลลี่

สาขา `codex/quest-episode1-integration` · สำเนางาน C:/Users/Phanu/.codex/worktrees/quest-episode1/MMORPG · ส่งหัวหน้า Claude ตรวจและรวมโค้ดเกม ไม่มีการรวมเข้า main โดย Codex

## ฐานและสิ่งที่ทำ

ใช้ tutorial-chain ของทีม Claude `1818462` รวมกับ main เป็นฐาน `70f9873` รักษาส่วนตั้งชื่อ G1.2 ของ main ขณะรวม ไม่เขียนระบบบทสอนใหม่อีกชุด

- ใช้เป้า 3 ตัว ซื้อยา 1 เก็บ 1 ขาย 1 ตามเดิม เพิ่มรางวัลส่ง 30 Base EXP / 15 Job EXP / 8 เหรียญ / ยาเล็ก 2 ในธุรกรรมเดียวกับขั้นส่ง เก็บดาบและเงิน 12 ตอนสมัครเพียงครั้งเดียว
- เก็บสิทธิ์เยลลี่แรกใน quest_progress / quest_events เดิม หลังสมัครเริ่มนับ unique kill ที่ตัวละครมีเครดิต ดรอปธรรมชาติในสามตัวแรกแปลงเป็นสิทธิ์เดิมที่มีเจ้าของและรหัสคงที่ หากตัวที่สามยังไม่มีจึงชดเชย 1
- ของตกยังต้องกดเก็บและขายเอง คืนสิทธิ์ที่ยังไม่ใช้เมื่อเข้าห้อง ต่อใหม่ หรือหมดอายุบนพื้น ใช้ pickup_requests claimed_drop_id เดิมป้องกันรับซ้ำข้ามการปิดเปิด SQLite ไม่เพิ่มเลขรุ่นฐานข้อมูล
- claim เข้ากระเป๋ากับบันทึกว่าเก็บแล้วอยู่รายการเดียวกัน กระเป๋าเต็มคงสิทธิ์ไว้ หากเก็บสำเร็จแต่ callback บทสอนหาย view รอบต่อไปซ่อมตัวนับจากหลักฐาน claim ที่บันทึกแล้ว
- หลังส่งใน TownRoom โหลด Base/Job ล่าสุดมาอัปเดตสถานะห้องและ growth ของเจ้าของ
- แยกงานของตกจากคิว EXP บันทึก เพื่อรักษาจังหวะเกิดของเดิมและไม่ทำของธรรมดาหรือของหายากหายเมื่อส่วนบทสอนล้มเหลว

## ผลตรวจ

- `npm run typecheck -w @upclass/server` ผ่าน
- `node --import tsx --test packages/server/test/tutorial/tutorial-approved.test.ts` ผ่าน 8/8
- `node --import tsx --test packages/server/test/tutorial/tutorial-room.test.ts` ผ่าน 6/6
- ชุด tutorial-service เดิมผ่าน 9 ข้อ ปรับ expectation เฉพาะผลส่งมีรางวัลและเงินเพิ่ม 8
- `node --import tsx --test --test-concurrency=1 "packages/server/test/**/*.test.ts"` จบ exit 0 · 434 tests · ผ่าน 432 · fail 0 · TODO เดิม 2 เคสข้ามลำธาร (ใน log มี assertion ของ TODO จึงไม่ถือว่าสองเคสนี้ผ่าน)
- `node --import tsx --test --test-concurrency=1 packages/server/test/tutorial/*.test.ts` ผ่าน 23/23 หลังแก้ล่าสุด
- เทียบค่าเป้า ของเริ่มต้นและรางวัลส่งของ runtime กับ quests.json ตอน 1 ตรงทุกค่า Runtime shared/data/tutorial.ts เป็นจุดจ่ายเดียว ไม่ให้ adapter main-return-01 จ่ายเพิ่ม

เคสใหม่ครอบคลุม no-natural drop ทั้งสามตัว / natural ตัวแรกและตัวสาม / credit ก่อนสวมและซื้อหลังสมัคร / duplicate kill / pickup หลังเปิด SQLite ใหม่ / กระเป๋าเต็ม / ผู้เล่นอื่นเก็บไม่ได้ / SQL trigger บังคับล้มกลางรางวัลแล้ว rollback / รายงานพร้อมกันและหลัง restart / ห้องจริงคืน drop ID เดิมเมื่อ reconnect / ห้องจริงส่งรางวัลแล้วสถานะ EXP ใหม่ / injected tutorial failure ยังมี normal และ rare loot

## ขอบเขตที่เหลือ

ยังไม่รวม client tutorial-screen หรือ tutorial-autowalk และยังไม่เล่นเบราว์เซอร์จริง ผลทั้งหมดเป็นฝั่งเซิร์ฟเวอร์และ Colyseus SDK/SQLite จึงไม่รับรองหน้าจอบทสอนหรือการเดินอัตโนมัติในเกมครบแล้ว ตอน 2–6 คงข้อมูลของ root ไว้ ไม่มีการเขียนระบบคลาสหรือรางวัลตอนอื่น

สิทธิ์เยลลี่ใช้ prefix `tutorial-jelly:` ซึ่งเซิร์ฟเวอร์สร้างเอง ไม่รับ drop spec จากไคลเอนต์ หัวหน้าต้องตรวจการรวมกับ G10.2 และแผนย้ายเซฟก่อนเปิดจริง เซฟที่จบบทสอนเก่าจะไม่ถูกจ่ายย้อนหลังอัตโนมัติ

ปัญหาที่พบขณะ regression และแก้แล้วคือการรอ XP ก่อน spawn ทำให้ชุด shutdown ที่จงใจพักงานบันทึกค้าง จึงปรับให้ของตกทำงานแยกจาก XP และคงรอการบันทึกก่อนส่งตัวนับบทสอน ห้ามย้อนกลับไปใช้ Promise.all ของคิว XP ก่อนปล่อย normal loot

