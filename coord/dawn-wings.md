# G5.227 · ปีกสุริยัน

Codex · codex/dawn-wings จาก main b7b8b20cb รวมผังที่รับ 4fe0cca55 · จอง shared/data/cleric*, server/rooms/cleric-light และไฟล์ใหม่ dawn-wings, client/playtest/cleric-light และภาพใน world/cleric-ii, skill-sprite, previews/cleric-ii-game และเทสต์เฉพาะงาน ใช้รหัส cleric.wings และ cleric.light เดิมเฉพาะห้อง Dawn แยก ไม่มี NPC ไอเทม รุ่นฐานข้อมูลหรือการเปลี่ยน HitEvent และสูตรกลาง

## 1 มกราคม 2027 · เกมเต็มในเครื่องเท่านั้น

- เปิดด้วย `node --import tsx previews/cleric-ii-game/wings.mts` แล้วเข้า [ห้องทุ่งใบอ่อน](http://127.0.0.1:5586/?cleric=1&port=2856&slot=wings) ผูก 127.0.0.1 ทั้งเกมและเซิร์ฟเวอร์ เซฟแยก cleric-ii-game-wings.sqlite เปิดเฉพาะตัวทดลอง Dawn
- ตั้งต้นช่อง 1 ปีกสุริยัน Lv.5 ช่อง 2 ศรสุริยัน Lv.5 ช่อง 3 แสงพิพากษา Lv.1 กด K อัปจากหัวผังคลาสแรกและลากไอคอนลงแถบ ช่อง 8 ยามานาเล็ก 80 ขวด มีขนาดกลางเดิม 10 ขวดในกระเป๋า ให้ครั้งเดียว
- ยึดตัวเลขจากผังที่รับ 155–260% พลังเวท 18 MP คูลดาวน์ฐาน 1.3 วิ ตรา 4 วิ ระยะทดลอง 720 หน่วย ครึ่งความกว้าง 109 ระลอกเสริมหลัง 230 ms ใช้ 5 แต้มเมื่อปล่อยจริง ครั้งแรกที่โดนให้แต้มใหม่ได้
- ทดสอบ Chrome 1366×820 ในเครื่อง เดินยิงจริงผ่านปุ่ม 1 ตีได้ 7 ตัว นับ 1–5 แล้ว 0,1 และเห็นสองระลอก กด 8 ใช้ยาเหลือ 79 กด K อัปถึง Lv.6 ผ่านเซิร์ฟเวอร์
- `npm run typecheck` และ `npm run build` ผ่าน ทดสอบ 46 ข้อด้วย `node --import tsx --test packages/client/test/cleric-ii.test.mjs packages/server/test/rooms/cleric-game.test.ts packages/server/test/rooms/cleric-light.test.ts packages/server/test/rooms/cleric-stats.test.ts packages/client/test/class-skills-guard.test.ts previews/cleric-ii-game/wings.test.mts`
- งานต่อ G5.11 รอตรวจรวมและรับผลทดลอง ยังไม่เปิดเปลี่ยนอาชีพถาวร ไม่เปลี่ยนเบต้า ไม่เปิดสกิลอื่นในผังคลาส 2

## G5.229 · Codex · codex/dawn-wings · 1 มกราคม 2027

เจ้าของรับปีกสุริยันแล้ว ต่ออีกเจ็ดท่าตามผัง Dawn ใช้ shared/data/cleric*, server/rooms/cleric-light, client/playtest/cleric-light และ dawn*, world/cleric-ii, skill-sprite, previews/cleric-ii-game และเทสต์เฉพาะห้อง แยกเซฟอีกไฟล์ ไม่มีการเปลี่ยน NPC ไอเทม รุ่นฐานข้อมูลหรือสูตรกลาง ใช้ cleric.light เดิมและรหัส cleric.river, chime, sunrise, reflection, nectar, refuge, cathedral

ท่าร่ายแก้เฉพาะ Dawn ใน world/cleric-art.ts และ world/cleric-ii/{rig,live,attack}.mjs ผ่านจุดยึดเดิม ไม่แก้อุปกรณ์และท่าตีปกติ

### วิธีทดลองและผล

- เปิดด้วย `node --import tsx previews/cleric-ii-game/dawn.mts` แล้วเข้า [Dawn Bishop ครบแปดสกิล](http://127.0.0.1:5587/?cleric=1&port=2857&slot=dawnfull) เฉพาะ 127.0.0.1 บันทึกใน cleric-ii-game-dawnfull.sqlite แยกจากปีกสุริยันห้องเก่าและเซฟจริง
- 1 ปีกสุริยัน 2 ธาราสวรรค์ 3 ระฆังพิพากษา 4 พรแห่งรุ่งอรุณ 5 มหาวิหารแสงแรก 8 มานาเล็ก 80 ขวด มีขวดใหญ่ 80 และกลาง 10 ในกระเป๋า กด K ใช้แผงทดลองอัปทีละแต้มและลากสกิลได้ กดกลับดูคลาส 1
- ทำท่าร่ายเพิ่มสี่ชุด รองรับเวลาเซิร์ฟเวอร์เดิม ใช้แสงวิ่งรอบวงจบพร้อมบัฟตามแนว Soul Binder รุ่น 2696fe6d8 แยกหน้าและหลังตัวละคร ไอคอนแสดงเวลาคงเหลือ ชี้ดูผลบัฟและโล่
- ค่าทดลองนอกเหนือจากผังเดิม ระฆังฮีล 24–40% ต่อครั้ง มหาวิหารฮีล 30–50% ต่อระลอกรวมจังหวะระเบิด ใช้เปอร์เซ็นต์พลังเวทก่อนตัวเสริม รัศมีธารา 216 ระฆัง 247 แสงสะท้อน 162 มหาวิหาร 345 หน่วย พรใช้เวลาร่ายฐาน 950 ms มหาวิหาร 1100 ms
- Chrome 1366×820 ในเกมเต็ม 4 → 2 → 1 → 6 → 3 สะสม 5 แต้ม ระฆังตีสี่ครั้ง 8 → 5 วิหารตีห้าครั้งแล้วระเบิด อัปวิหาร Lv.3 เป็น Lv.4 ผ่าน K เซิร์ฟเวอร์ทดสอบการเลือกสมาชิกปาร์ตี้ เงื่อนไขคลาสแรก โล่ การยกเลิกบัฟ และคอมโบ ผ่าน 53 ข้อด้วยคำสั่งชุด G5.227 พร้อม typecheck, build และตรวจยอดกระดาน
- รอเจ้าของตรวจเกมทดลองและหัวหน้าตรวจรวม G5.11 คลาสอื่นและเบต้าคงเดิม ไม่มีสกิล Dawn เปิดในเกมปกติ
