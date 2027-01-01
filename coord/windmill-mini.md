# G6.212 → G6.213 · ขุนพลกังหันหมัดโม่

เจ้าของเลือก A จาก [สามแบบ](../previews/windmill-mini/README.md) ใน 6fe73a1e3 (เลขเดิม G6.206 ชนกับตุ่น จึงย้ายมา G6.212) · Codex ทำใน `codex/windmill-marshal-a` จาก main 089c02d85 · รอตรวจรวม G17.3 ยังไม่เปิดออนไลน์

## งานที่ส่ง

- บอสรองธาตุลม Lv.37 ใน `windmill-bluff-01` ใช้รหัส `mill-marshal` และท่า `marshal.*` ตาม [ค่ากลาง](../packages/shared/src/data/mill-marshal.ts) · HP 82,500 โล่ 10,500 DEF 55 เพิ่ม HP และโล่ 15% ต่อผู้ร่วมสู้เพิ่มสูงสุด 5 คน รวม 132,000 และ 16,800 ตามลำดับ
- [ทะเบียนบอส](../packages/shared/src/data/field-bosses.ts) ใช้ hitPct 150 ตาม G6.198 คูณครั้งเดียวก่อนหักป้องกัน หมัดธรรมดา 102 หมัดคู่ 189 และ 213 พายุ 324 รัศมีและความกว้างเพิ่ม 30% รวมในค่าท่าแล้ว
- [ตรรกะบนเซิร์ฟเวอร์](../packages/server/src/rooms/oakheart.ts) ล็อกแนวแยกครั้งละหมัด ขนาด 676 × 182 เตือน 1.30 และ 1.18 วินาที พัก 0.31 วินาทีก่อนเล็งรอบสอง พายุเตือน 1.90 วินาที วงหนา 78 เดินทางจากรัศมี 156 ถึง 468 ใน 0.92 วินาที เซิร์ฟเวอร์ตรวจระยะที่ผ่านระหว่าง tick และนับคนละหนึ่งครั้งต่อคลื่น มีทางหลบชิดตัวหรือพ้นวง
- [ภาพและเสียง](../packages/client/src/art/world/marshal-view.ts) หมุนใบพัด ขยับหินโม่สองข้างและเท้าแยกกัน แสดงแถบลมและเศษรวงข้าวตามเวลาที่ออกท่า · [ชิ้นส่วนต้นฉบับ](../previews/windmill-mini/marshal-rig.png) · [คำสั่งสร้าง](../previews/windmill-mini/rig-prompt.txt)
- สุ่มตำแหน่งจาก 5 จุด เกิดใหม่ 60 นาทีหลังถูกปราบ เซฟเวลาแยกใน JSON ของ oakheart_world ช่อง marshal ใช้ระบบรางวัลและข้อความเดิม แยกคีย์รางวัลตามรอบและผู้เล่น ปิดด้วย `UPCLASS_MILL_MINI=0` ที่เซิร์ฟเวอร์และตอนสร้างไคลเอนต์ การเปิดขึ้นกับสวิตช์แมพด้วย
- ดรอปของเดิมในแมพที่อัตราเต็ม กลุ่มอุปกรณ์ถือมือ 24% ออกสูงสุดชิ้นเดียว ดาบ คทา มีดหลักอย่างละ 4% ธนู 6% โล่ ตำรา มีดรองอย่างละ 2% แยกสุ่มเสื้อ 0.5% สมบัติ 12% ของสะสม 30% ของขาย 65% และวัตถุดิบ 3 ชิ้น 100% ยังใช้ตัวปรับรางวัลตามเลเวล

## ตรวจในเครื่อง

เรียก `node --import tsx tools/windmill-mini/server.mts` ในรากโครงการ เปิด [ห้องฝึก](http://127.0.0.1:5410/) ใช้ Warrior Lv.37 คลิกบอสแล้วเดินหลบ กดเริ่มใหม่เพื่อคืนค่า เฉพาะห้องนี้ล็อกตำแหน่งและแยกมอนทั่วไปออก ไม่มีผลกับบัญชีเบต้า

- G6.214 เปิดแมพข้างเคียงครบ ตรวจทางหนีจาก 2,460 จุดที่เดินถึงรอบจุดเกิด 5 แห่งและระยะห่างประตู
- G6.215 แก้ชนิดสีไล่เฉด ผ่าน npm run typecheck และ Vite build แบบไม่คัดลอก public ตรวจไฟล์ rig ในผลบิลด์แล้ว
- G6.216 แยกแมวป่าออกจากห้องฝึก ทดสอบ Chrome ผู้เล่น HP 466 รับสองหมัดเหลือ 185 ถอยครึ่งทางโดนคลื่นล้ม อีกรอบยืนชิดตัวรอดจากคลื่น
- ตรวจชุดหลัก 140 ผ่าน ชุด AUTO และสถานะ 26 ผ่าน และตรวจปิดบอส 29 ผ่าน มีกรณีทับกันระหว่างชุด คำสั่ง PowerShell ที่ใช้จากรากโครงการ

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
node --import tsx --test --test-concurrency=2 packages/server/test/rooms/bastion.test.ts packages/server/test/rooms/hidden-boss.test.ts packages/server/test/rooms/boss-healer.test.ts packages/server/test/rooms/survey-places.test.ts packages/client/test/auto-boss.test.ts packages/client/test/item-source-text.test.ts packages/client/test/monster-panel.test.ts packages/client/test/soft-target.test.ts packages/server/test/rooms/boss-control.test.ts packages/server/test/rooms/bell-bison.test.ts packages/server/test/rooms/mill-marshal.test.ts
node --import tsx --test --test-name-pattern="mill-marshal|locks the marshal|ทุกแมพที่เปิด" packages/server/test/rooms/boss-stun.test.ts packages/server/test/rooms/boss-auto.test.ts packages/server/test/rooms/boss-stray.test.ts
$env:UPCLASS_MILL_MINI="0"
node --import tsx --test packages/client/test/auto-boss.test.ts packages/client/test/item-source-text.test.ts packages/server/test/rooms/hidden-boss.test.ts
```

G17.3 รอหัวหน้าตรวจรวม สร้างไคลเอนต์พร้อมเซิร์ฟเวอร์ ตรวจการต่อสู้ร่วมกันและการรับรางวัลด้วยหลายบัญชีในรอบรวม ยังไม่ได้ทดสอบกับปาร์ตี้ผู้เล่นจริงหรือเปลี่ยนระบบเบต้า
