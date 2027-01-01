# G5.227 · ปีกสุริยัน

Codex · codex/dawn-wings จาก main b7b8b20cb รวมผังที่รับ 4fe0cca55 · จอง shared/data/cleric*, server/rooms/cleric-light และไฟล์ใหม่ dawn-wings, client/playtest/cleric-light และภาพใน world/cleric-ii, skill-sprite, previews/cleric-ii-game และเทสต์เฉพาะงาน ใช้รหัส cleric.wings และ cleric.light เดิมเฉพาะห้อง Dawn แยก ไม่มี NPC ไอเทม รุ่นฐานข้อมูลหรือการเปลี่ยน HitEvent และสูตรกลาง

## 1 มกราคม 2027 · เกมเต็มในเครื่องเท่านั้น

- เปิดด้วย `node --import tsx previews/cleric-ii-game/wings.mts` แล้วเข้า [ห้องทุ่งใบอ่อน](http://127.0.0.1:5586/?cleric=1&port=2856&slot=wings) ผูก 127.0.0.1 ทั้งเกมและเซิร์ฟเวอร์ เซฟแยก cleric-ii-game-wings.sqlite เปิดเฉพาะตัวทดลอง Dawn
- ตั้งต้นช่อง 1 ปีกสุริยัน Lv.5 ช่อง 2 ศรสุริยัน Lv.5 ช่อง 3 แสงพิพากษา Lv.1 กด K อัปจากหัวผังคลาสแรกและลากไอคอนลงแถบ ช่อง 8 ยามานาเล็ก 80 ขวด มีขนาดกลางเดิม 10 ขวดในกระเป๋า ให้ครั้งเดียว
- ยึดตัวเลขจากผังที่รับ 155–260% พลังเวท 18 MP คูลดาวน์ฐาน 1.3 วิ ตรา 4 วิ ระยะทดลอง 720 หน่วย ครึ่งความกว้าง 109 ระลอกเสริมหลัง 230 ms ใช้ 5 แต้มเมื่อปล่อยจริง ครั้งแรกที่โดนให้แต้มใหม่ได้
- ทดสอบ Chrome 1366×820 ในเครื่อง เดินยิงจริงผ่านปุ่ม 1 ตีได้ 7 ตัว นับ 1–5 แล้ว 0,1 และเห็นสองระลอก กด 8 ใช้ยาเหลือ 79 กด K อัปถึง Lv.6 ผ่านเซิร์ฟเวอร์
- `npm run typecheck` และ `npm run build` ผ่าน ทดสอบ 46 ข้อด้วย `node --import tsx --test packages/client/test/cleric-ii.test.mjs packages/server/test/rooms/cleric-game.test.ts packages/server/test/rooms/cleric-light.test.ts packages/server/test/rooms/cleric-stats.test.ts packages/client/test/class-skills-guard.test.ts previews/cleric-ii-game/wings.test.mts`
- งานต่อ G5.11 รอตรวจรวมและรับผลทดลอง ยังไม่เปิดเปลี่ยนอาชีพถาวร ไม่เปลี่ยนเบต้า ไม่เปิดสกิลอื่นในผังคลาส 2
