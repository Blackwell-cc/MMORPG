# G6.217 → G6.218 · พญางูเห่ารากชาด

เจ้าของเลือก B จาก [สามแบบ](../previews/amber-mini/README.md) · Codex ทำใน `codex/amber-cobra-b` จาก ead1e91f3 ตาม main ถึง b62c70512 · รอตรวจรวม G17.3 ยังไม่เปิดออนไลน์

[คลิปจากห้องฝึก](../previews/amber-mini/cobra-play.mp4) · [พายุใบมีดชาด](../previews/amber-mini/fan.jpg) · [พันธนาการรากหนาม](../previews/amber-mini/roots.jpg) · [ชิ้นส่วน](../previews/amber-mini/cobra-rig.png) · [คำสั่งสร้าง](../previews/amber-mini/cobra-prompt.txt)

## ขอบเขตเกม

- [ข้อมูล](../packages/shared/src/data/amber-cobra.ts) · amber-cobra บอสรองธาตุพืช Lv.42 ใน amber-root-01 มี HP 102,000 โล่ 13,000 DEF 64 เพิ่ม HP และโล่ 15% ต่อผู้ร่วมสู้เพิ่ม ถึง 5 คนได้ 163,200 และ 20,800 ตามลำดับ ใช้การต้านสถานะกลาง รับ EXP ฐาน 3,620 ก่อนปรับตามผู้เล่น
- [ทะเบียน](../packages/shared/src/data/field-bosses.ts) · hitPct 150 ตามบอสรองแมพ 6 คูณครั้งเดียวก่อนหักป้องกัน ระยะเพิ่ม 30% รวมในท่าแล้ว กัด 123 เตือน 0.89 วินาที
- cobra.fan · 285 ดาเมจ เตือน 1.52 วินาที แม่เบี้ยกาง ยิงสามแนวรัศมี 650 มีสองช่องให้แทรก โดนสูงสุดหนึ่งครั้งต่อท่าแม้แนวซ้อนกัน
- cobra.roots · 369 ดาเมจ เตือน 2.15 วินาที วงหนามกว้าง 91 หน่วยบีบจาก 520 ถึง 143 ใน 1.28 วินาที หลบชิดตัว ออกช่องเปิด หรือถอยพ้นวงได้ เซิร์ฟเวอร์ตรวจส่วนที่ผ่านระหว่าง tick และจำผู้เล่นที่รับดาเมจแล้ว
- [ภาพ](../packages/client/src/art/world/cobra-view.ts) ใช้แผ่นภาพ 4 ส่วน แม่เบี้ย หน้ากาก คอ และขดหางขยับตามระยะเลื้อย จังหวะโจมตี BREAK และตาย การเตือนใช้มุมและระยะเดียวกับเซิร์ฟเวอร์
- [การเกิด](../packages/server/src/rooms/oakheart.ts) · สุ่มจาก 5 จุดแยกบอสอื่น เกิดใหม่ 60 นาทีหลังปราบ เก็บเวลาใน JSON เดิมช่อง cobra ของ oakheart_world รางวัลแยกตามรอบและผู้เล่น ใช้ไอเทมและข้อความเดิม เปิดตามแมพ ปิดเฉพาะตัวด้วย UPCLASS_AMBER_MINI=0 ที่เซิร์ฟเวอร์และตอนสร้างไคลเอนต์
- เมื่ออัตราดรอปเต็ม กลุ่มอาวุธและมือรองออกสูงสุด 1 ชิ้น รวม 24% ดาบ คทา มีดหลักอย่างละ 4% ธนู 6% โล่ ตำรา มีดรองอย่างละ 2% สุ่มแยกเสื้อ 0.5% สมบัติ 12% ของสะสม 30% ของขาย 65% วัตถุดิบ 3 ชิ้น 100% ของใช้แล้วหมดและวัตถุดิบใช้ระบบเดิม

## วิธีตรวจ

เรียก `node --import tsx tools/amber-mini/server.mts` จากรากโครงการ เปิด [ห้องฝึก](http://127.0.0.1:5412/) ตัวละคร Warrior Lv.42 กดโจมตีแล้วเดินหลบ กดเริ่มใหม่เพื่อคืนค่า เฉพาะห้องฝึกล็อกจุดเกิดและแยกมอนทั่วไปออก ไม่แตะเซฟเบต้า

- Chrome ในเครื่อง เริ่ม 516 HP เหลือ 321 หลังท่าพัดและ 80 หลังโดนวงหนามรวมการฟื้นระหว่างท่า อีกรอบหลบด้านข้างแล้วเข้าชิด จบสองท่า HP 516 คลิปไม่มีเสียง
- G6.219 คัดตำแหน่งใหม่เมื่อ AUTO ถอนตัวไม่จบ ทดสอบกระเป๋าเต็ม Warrior และ Archer ครบ 5 ลาน รวมถึงการฮีลและการต้านสตัน
- G6.220 ผูกทะเบียนภาพและทดสอบแผงมอน G6.221 แก้ขอบเขตการวาดใบไม้ช่วงชาร์จ ตรวจภาพในคลิป
- ผ่าน typecheck และ Vite build แบบไม่คัดลอก public ตรวจแผ่นภาพในบิลด์แล้ว ชุดหลัก 152 ผ่าน AUTO และสถานะ 34 ผ่าน ชุดปิดบอส 32 ผ่าน มีกรณีที่ตรวจซ้ำต่างโหมด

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
node --import tsx --test --test-concurrency=2 packages/server/test/rooms/bastion.test.ts packages/server/test/rooms/hidden-boss.test.ts packages/server/test/rooms/boss-healer.test.ts packages/server/test/rooms/survey-places.test.ts packages/client/test/auto-boss.test.ts packages/client/test/item-source-text.test.ts packages/client/test/monster-panel.test.ts packages/client/test/soft-target.test.ts packages/server/test/rooms/boss-control.test.ts packages/server/test/rooms/bell-bison.test.ts packages/server/test/rooms/mill-marshal.test.ts packages/server/test/rooms/amber-cobra.test.ts packages/server/test/guild/guild-offers-maps.test.ts
node --import tsx --test --test-name-pattern="amber-cobra|locks the cobra|ทุกแมพที่เปิด" packages/server/test/rooms/boss-stun.test.ts packages/server/test/rooms/boss-auto.test.ts packages/server/test/rooms/boss-stray.test.ts
$env:UPCLASS_AMBER_MINI="0"
node --import tsx --test packages/client/test/auto-boss.test.ts packages/client/test/item-source-text.test.ts packages/server/test/rooms/hidden-boss.test.ts packages/server/test/guild/guild-offers-maps.test.ts
```

G17.3 รอหัวหน้าตรวจรวม เซิร์ฟเวอร์และไคลเอนต์ต้องเปิดสวิตช์ตรงกัน รอเช็กหลายบัญชีในเบต้าและปล่อยรวมตามรอบทีม ไม่มีการประกาศหรือรีสตาร์ตออนไลน์
