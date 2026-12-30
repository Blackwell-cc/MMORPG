# เคียวสุริยันชาด · ห้องลองในเครื่อง

G6.131 · codex/queen-rig-fit · ภาพนิ่งผ่านแล้ว รอตรวจชิ้นส่วนบนโครงที่เคลื่อนไหว

G6.135 · คทาตะวันกลางปีก V2 ใช้ด้ามเดียวตลอดแนว ชดเชยมุมข้อมือตอนยืนแต่ละอาชีพ ใช้จุดลูกแก้วเดียวกันวาดแสงและปล่อยเวท ตรวจแนวผ่านมือขณะยืน หัน เดิน วิ่งและโจมตีในห้องลอง

| Mage | Cleric |
|---|---|
| ![Mage](mage-staff.png) | ![Cleric](cleric-staff.png) |

![ชุดครบห้าอาชีพ](lineup.png)

[โจมตี](attack.png) · [ถอดทุกชิ้น](empty.png) · [ถือมีดรองเล่มเดียว](off-hand.png) · [มือถือ](mobile.png) · [แบบต้นฉบับ](../lineup-v1.png)

ใช้ WarriorView และตัววาด V99g, MageArt, ArcherArt, Assassin, Cleric บน MapArt ของบันไดป่า การเดินและฟันทดสอบอยู่ในฉากเฉพาะ ไม่เชื่อมบัญชี เซิร์ฟเวอร์ หรือระบบดาเมจ สีผม หน้าตาและท่าถือใช้โครงจริงของแต่ละอาชีพ

- ใช้ Node จากรากรีโปที่มี dependencies แล้ว รัน node tools/queen-room.mjs และเปิด [ห้องลอง](http://127.0.0.1:19651/playtest/queen-fit.html) บนเครื่องเดียวกัน
- เลือกตัวละครแล้วคลิกช่องเพื่อสลับ ถอดทั้งชุด ลองเดินด้วย WASD หรือแตะพื้น Space เล่นท่าโจมตีซ้ำ เลือกยืนเพื่อหยุด ใช้ปุ่มหยุดภาพตรวจข้อต่อ
- ไฟล์ใน packages/client/public/art/queen-fit/ มี 8 ชิ้น ใช้ node tools/queen-fit.mjs สร้างซ้ำจากภาพที่รับแล้วและไอคอนแยกตามมือ ใช้จุดยึดคอ บ่า และข้อมือของผู้พิทักษ์วงปี V4 ขาใช้สนับตามไอคอน ธนูใช้จุดสายของโครงเดิม มีดสองเล่มเลือกสวมแยก รองรับถอดเล่มหลัก ไม่มีภาพแหวนและรองเท้าใหม่
- รัน node tools/check-queen-room.mjs ขณะเปิดห้อง ใช้ Chrome และตั้ง UPCLASS_PLAYWRIGHT เป็นพาธไปยังโมดูล playwright หากไม่ได้ติดตั้งในโครงการ ทดสอบสวมถอด 5 ช่อง x 5 อาชีพ ท่าเดิน วิ่ง หัน โจมตี และมือถือ รูปในหน้านี้มาจากการตรวจดังกล่าว
- ตรวจ npm run typecheck -w @upclass/client และ node --import tsx --test packages/client/test/guardian-look.test.ts packages/client/test/warrior-look.test.ts packages/client/test/hand-class.test.ts packages/client/test/equip.test.ts ผ่าน
รับคทา V2 แล้ว ต่อบอสและรางวัลเข้าระบบเกมในสาขา codex/queen-rig-fit ตรวจในเครื่องผ่าน [ผลตรวจและงานต่อ G17.3](../../../coord/queen-beta.md) รอรอบรวมของทีม ยังไม่เปิดออนไลน์
