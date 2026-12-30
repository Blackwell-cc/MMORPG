# G6.131 · ราชินีเคียวเมเปิลชาดและเคียวสุริยันชาด

30 ธ.ค. 2026 · codex/queen-rig-fit · โค้ด 975ea4ab บน main e0f87207 รวม G7.139 จาก 317926fa เป็น 09517893 แล้ว ไม่ต้องลงบัญชีมีดซ้ำ

**สถานะ** เจ้าของรับคทา V2 และอนุมัติลงเกมแล้ว โค้ดอยู่ในสาขาสำหรับรอบรวมของทีม G17.3 ยังไม่เปิดออนไลน์ ตามคำสั่งเจ้าของให้รอรอบรวม งดประกาศเพิ่มและห้ามทำผู้เล่นหลุด ไม่สั่งรีสตาร์ตแยกสำหรับงานนี้

## สิ่งที่ต่อเข้าเกม

- [ตารางจริง](../packages/shared/src/data/queen.ts) · บันไดป่า forest-stairs-01 ลานนาฬิกาแดด (1172, 2920) Lv.22 ธาตุไฟ ขนาด 300% มีได้ครั้งละตัว สุ่มจากการล่ามอนปกติครั้งแรกในแต่ละนาทีที่มีการล่า 0.35% ใน 180 ครั้งแรก แล้ว 1.05% เตือนล่วงหน้า 60 วินาที รอคนเปิด 420 วินาที จำกัดการสู้ 480 วินาที พัก 60 นาที ปฏิทินแยกในข้อมูลโลกเดิม ไม่ย้ายเซฟ
- HP 280,000 เกราะ 70 โล่ 42,000 เปลี่ยนเฟสและเติมโล่ที่ HP 70% และ 40% โล่แตกหยุด 4 วินาที ดาเมจเพิ่ม 40% · ในรุ่นนี้นับผู้เล่นที่เป็นเป้าหมายได้ในรัศมี 800 จากจุดเกิดเมื่อโดนครั้งแรก เพิ่ม HP และโล่ 15% ต่อคนที่เกินหนึ่ง รวมผู้ยืนดูในระยะ ล็อกจนเริ่มไฟต์ใหม่ ควรดูผลในพื้นที่คนพลุกพล่าน
- [ฝั่งเซิร์ฟเวอร์](../packages/server/src/rooms/queen.ts) · [ภาพและเอฟเฟกต์](../packages/client/src/art/world/queen-view.ts) · V3 เคียวเกี่ยว กากบาท โฉบตัดเงา เมเปิลปะทุ และไม้ตาย ล็อกแนวเตือนก่อนตี ท่าพุ่งคิดตามแนวเคลื่อนที่จริง กระทบแต่ละเป้าหมายครั้งเดียวต่อการพุ่ง
- [ของ 13 ชิ้น](../previews/forest-stairs-loot/) · มีส่วนร่วม HP และโล่รวมอย่างน้อย 3% อยู่ในระยะรับสิทธิ์ 800 สุ่มแยกรายคน Base/Job 6,500/3,250 ก่อนปรับตามเลเวล มีเศษปีกแลกของและสูตรยาสองชนิด อุปกรณ์ Lv.30 น้ำหนักเกรด 60/25/15 พร้อมออปชัน 0/1/2 แถว
- Warrior ดาบ, Mage และ Cleric คทา V2 ร่วมกัน, Archer ธนู, Assassin มีดแยกมือ ตีหลัก +27 ATK มือรอง +10 DEF, VIT +3, LUK +3. เซ็ตนับรัดเกล้า เสื้อ กางเกง อาวุธหลัก ที่ 2/3/4 ชิ้นเพิ่มโอกาสคริติคอล 1 จุดเปอร์เซ็นต์ ดาเมจโล่ 2.5% และดาเมจ 1.75% ตามลำดับ มือรองไม่เพิ่มจำนวนเซ็ต แหวน 0.05% แยกจากเซ็ต เพิ่มดาเมจเฉพาะช่วง BREAK อีก 5 จุดเปอร์เซ็นต์

## ตรวจซ้ำในเครื่อง

จากรากโครงการหลังติดตั้ง dependencies ใช้ PowerShell กับฐานทดสอบเท่านั้น

```powershell
$env:UPCLASS_HOLLOWWOOD='1'
$env:UPCLASS_WEST_FIELDS='1'
node --import tsx --test --test-concurrency=4 packages/server/test/rooms/queen.test.ts packages/server/test/rooms/guardian*.test.ts packages/server/test/rooms/oakheart*.test.ts packages/shared/test/rules/*gear*.test.ts packages/shared/test/rules/*equipment*.test.ts packages/shared/test/rules/*assassin*.test.ts packages/shared/test/rules/*quality*.test.ts packages/shared/test/rules/*shield*.test.ts packages/client/test/*equip*.test.ts packages/client/test/*item*.test.ts packages/client/test/hand-class.test.ts packages/client/test/guardian-look.test.ts packages/client/test/warrior-look.test.ts packages/client/test/*auto-hunt*.test.ts packages/client/test/auto-fight-back.test.ts packages/shared/test/rules/drop-rate.test.ts
npm run typecheck --workspaces --if-present
npm run build -w @upclass/client -- --outDir ../../node_modules/queen-beta-build
node tools/check-queen-live.mjs
node coord/check-task-board.mjs
```

ผ่าน 140 ข้อ ไม่ข้าม ตรวจชนิดข้อมูลและบิลด์ client ผ่าน มี PNG บอสและไอคอนครบ 13 รูป [ทดสอบห้องและ SQLite](../packages/server/test/rooms/queen.test.ts) มีสองผู้ร่วมสู้และผู้สังเกตการณ์หนึ่งคน ตรวจสิทธิ์เก็บของ การเปิดเซฟใหม่ เกรด ออปชันและแลกเศษ

ภาพจากตัววาดเกมใน Chrome ใช้เวลาท่าคงที่เพื่อเทียบภาพ ตั้ง UPCLASS_PLAYWRIGHT ไปยังโมดูล Playwright ได้ ไฟล์ออกใน node_modules/queen-qa ภาพเหล่านี้มาจากการตรวจในเครื่อง

[สวมครบห้าอาชีพ](../previews/forest-stairs-queen-fit/rig/equipment-live.png) · [แนวเตือน](../previews/forest-stairs-queen-fit/rig/noon-live.jpg) · [จังหวะโจมตี](../previews/forest-stairs-queen-fit/rig/impact-live.jpg)

**งานต่อ G6.53 / G17.3** รวม shared, server, client และภาพในรุ่นเดียวกัน ตรวจบอสทั้งสามไม่แย่งปฏิทินกัน ตรวจข้ามเครื่องด้วยบัญชีทดสอบและสวมถอดทีละช่องหลังรวม ตรวจจำนวนผู้เล่นตามขั้นตอนทีมก่อนสลับรุ่น ไม่บังคับเกิดในโลกจริง
