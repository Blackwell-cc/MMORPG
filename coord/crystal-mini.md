# G6.222 · บอสรองถ้ำผลึก

Codex · codex/crystal-mini-concepts ตรวจข้อมูลจาก main 6d1bc8897 · ฐานส่งงาน 8beb20dd7 · ภาพเสนอใน previews/crystal-mini/ และ coord/crystal-mini.md ต่อ G6.163 และ G6.218 · รอบภาพนิ่งเท่านั้น ไม่จองรหัสเกม ไม่แก้เซฟหรือสวิตช์ออนไลน์

[ภาพ A B C และข้อเสนอสกิล](../previews/crystal-mini/README.md) · เจ้าของเลือก A ทำชิ้นส่วน ภาพเคลื่อนไหว และห้องฝึก ตามแนวทางแมพ 6 และ 7 งานป่ารากอำพัน G6.218–221 อยู่ใน [PR #79](https://github.com/Blackwell-cc/MMORPG/pull/79)

## G6.224 · เจ้าของรับ A

Codex · codex/crystal-geode-a จาก main 24f29845c ต่อ be8954f2a · crystal-geode, geode.* · shared/data, server/rooms, persistence JSON เดิม, client/art/world, tools/meadow-mini และ tools/crystal-mini ใช้ไอเทมเดิม

### ปูยักษ์ก้ามจีโอด · ถ้ำผลึก

[คลิปต่อสู้กับ Warrior ในห้องฝึก](../previews/crystal-mini/geode-play.mp4) · [แผ่นภาพแยกชิ้น](../previews/crystal-mini/geode-rig.png) · [คำสั่งสร้างภาพ](../previews/crystal-mini/geode-prompt.txt) · [ตัวเลขและพื้นที่โจมตี](../packages/shared/src/data/crystal-geode.ts)

- ธาตุดิน Lv.17 ตามปลายช่วง 10–17 ของถ้ำ HP 25,920 โล่ 3,600 DEF 30 เพิ่ม HP และโล่ 15% ต่อผู้ร่วมสู้เพิ่มสูงสุด 5 คน ได้ 41,472 และ 5,760 ตามลำดับ ใช้การต้านสถานะและ BREAK ของบอสร่วม
- ตัวเลขก่อนหักเกราะรวมตัวคูณรายชั่วโมง 150% แล้ว ก้ามเพลิงหนีบ 48 ระยะ 169 ก้ามผ่าจีโอด 177 รัศมี 390 เตือน 1.56 วินาที สันแร่ระเบิด 207 ระยะ 546 กรอบกว้าง 468 เตือน 1.83 วินาที ทั้งสองสกิลเพิ่มระยะ 30% แล้ว
- ก้ามใหญ่ยกแล้วฟาดตามพัดม่วง ล็อกทิศทันที สันแร่ระเบิด 3 แนวห่างกัน 430 มิลลิวินาที ช่องหลบกว้าง 160 สลับข้าง ดาเมจไม่ซ้อนแม้ข้ามหลายแนวในเฟรมเดียว โล่แตกยกเลิกส่วนที่เหลือได้ ผู้ไม่ร่วมสู้ไม่โดน
- 5 จุดสุ่ม ไม่ซ้ำจุดล่าสุด เกิดอีก 60 นาทีหลังปราบ เก็บในฟิลด์ geode ของ JSON เดิมของ oakheart_world แยกจากบอสอื่น G6.225 ย้ายจุด 1150,2400 ที่ติดผนังไป 2500,800 และตรวจทางหลบจากตำแหน่งที่เดินถึง 4,165 ตำแหน่ง
- ก่อนปรับตามส่วนต่างเลเวล Base EXP 1,360 Job EXP 680 ใช้ของถ้ำเดิม สุ่มอุปกรณ์ถือมือสูงสุด 1 ชิ้นรวม 24% ดาบ คทา ธนู มีดหลักอย่างละ 4% โล่ ตำรา แล่งลูกธนู มีดรองอย่างละ 2% สุ่มแยกเสื้อ 0.5% สมบัติ 12% ของสะสม 30% ของขาย 65% วัตถุดิบ 3 ชิ้น 100% สุ่มเกรดและออปชันตามระบบเดิม

### วิธีตรวจและส่งต่อ G17.3

รัน `node --import tsx tools/crystal-mini/server.mts` แล้วเปิด http://127.0.0.1:5413/ ในเครื่อง ห้องทดสอบใช้จุดแรกคงที่ ปิดมอนทั่วไป เซฟแยก คลิกบอสด้านซ้ายเพื่อสู้ กด 3 ทดสอบสตัน กด 7 ฟื้นเลือด กดเริ่มใหม่เพื่อรีเซ็ต ปุ่มเริ่มใหม่ลองแล้วใน Chrome

ทดสอบด้วย Warrior Lv.17 HP 286 ก้ามฟาดเหลือ 146 ยืนรับต่อจนล้ม อีกครั้งเดินขึ้นหลบสันแร่ชุดแรกได้ ทดสอบผ่าน 142 + 34 ข้อ ไม่ข้าม TypeScript ทั้งสามแพ็กเกจผ่าน Vite สร้างบันเดิลและรวมแผ่นภาพผ่านโดยข้ามการคัดลอก public มีคำเตือนเรื่องขนาดชังก์ ห้องฝึกไม่มีบริการบัญชีหรือข้อมูลเบต้าแยก จึงมี 404 จากสองเส้นทางนี้ โดยไม่กระทบการเข้าต่อสู้

```powershell
$env:UPCLASS_HOLLOWWOOD="1"
$env:UPCLASS_WEST_FIELDS="1"
$env:UPCLASS_FOREST_QUEEN="1"
$env:UPCLASS_CARAVAN_CAMP="1"
$env:UPCLASS_WINDMILL="1"
$env:UPCLASS_AMBER_BRIDGE="1"
$env:UPCLASS_THUNDER_PLATEAU="1"
$env:UPCLASS_IRONWHORL_QUARRY="1"
$env:UPCLASS_SPIRIT_WRECK="1"
$env:UPCLASS_CRYSTAL_CAVERN="1"
$env:UPCLASS_AMBER_MINI="1"
$env:UPCLASS_CRYSTAL_MINI="1"
npm run typecheck
node --import tsx --test --test-concurrency=2 packages/server/test/rooms/hidden-boss.test.ts packages/server/test/rooms/boss-healer.test.ts packages/server/test/rooms/amber-cobra.test.ts packages/server/test/rooms/crystal-geode.test.ts packages/client/test/auto-boss.test.ts packages/client/test/item-source-text.test.ts packages/client/test/monster-panel.test.ts packages/client/test/soft-target.test.ts packages/server/test/rooms/boss-control.test.ts packages/server/test/guild/guild-offers-maps.test.ts
node --import tsx --test --test-name-pattern="crystal-geode|locks the geode|ทุกแมพที่เปิด" packages/server/test/rooms/boss-stun.test.ts packages/server/test/rooms/boss-auto.test.ts packages/server/test/rooms/boss-stray.test.ts
node coord/check-task-board.mjs
```

รอทีมตรวจรวมและรอบปล่อยร่วม ยังไม่สลับออนไลน์ เปิดตามเงื่อนไขถ้ำผลึกเดิม ปิดเฉพาะตัวนี้ด้วย `UPCLASS_CRYSTAL_MINI=0` ทั้งตอนสร้างไคลเอนต์และที่เซิร์ฟเวอร์ ไม่เปลี่ยนสวิตช์แมพ ไม่มีข้อความเครือข่ายหรือไอเทมใหม่ ตรวจการเล่นข้ามเครื่องกับแพ็กเกจเต็มใน G17.3
