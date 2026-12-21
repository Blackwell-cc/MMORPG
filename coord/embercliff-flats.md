# G9.93–94 ลานผาอัคนี V3 (S-01)

เจ้าของรับภาพ V3 และสั่งสร้างจริง อัปเกมออนไลน์ · codex/embercliff-flats จาก main f0ee1171 รวมงาน Frostglass ที่รับแล้ว

[ภาพที่เลือก](../art/final/embercliff-flats/selected.png) · [ผังจากเกม](../previews/embercliff-flats/overview.jpg) · [ชิ้นภาพ](../previews/embercliff-flats/pieces.png) · [World Map V5](../art/final/embercliff-flats/world.webp)

- ขนาด 7,680 × 4,320 หน่วย อ้างอิงพื้นที่เส้นเขต S-01 ซึ่งกว้างกว่าที่ราบอัสนีบาต S-02 ประมาณ 15.8% ผังเดินจริง 48 แผ่นพื้น 19 ชิ้นโปร่งใสที่ใช้จริง 1,526 placements; 6 ชิ้นหลักใหม่จาก Image Gen และใช้วัสดุจากที่ราบอัสนีบาต
- ธาตุไฟ พื้นทางขวาหญ้าทองและหินเทา ทางซ้ายหินร้อนแดง ผลึกเพลิง ผากลาง เตาอัคคี วิหารไฟ บ่อน้ำพุร้อน และลาวาจำกัดพื้นที่ แยกพื้นและขอบชน
- ทางตะวันออกใช้เสาธงอัสนีชิดขอบ ประตู thunder-east ที่ (7404,2071) รับผู้เล่น (6913,2071) เชื่อม ember-west ที่ (292,1924) ของที่ราบอัสนีบาต รับผู้เล่น (592,1924); แนวทางเทียบสัดส่วน 47.9% ของความสูงทั้งสองแมป
- เหนือ ตะวันตก ใต้ เป็นทางเดินธรรมชาติที่เดินเข้าไปได้ แต่ยังไม่มีปลายทางจนเปิดระบบคู่ประตูในอนาคต แนวทางที่เจ้าของกำหนดใช้กับแมปต่อไป ประตูต้องหันให้ผู้เล่นเดินผ่านได้ตรงตามแนว และควรทำภาพทางเปล่าได้แม้ระบบยังล็อก
- เอฟเฟกต์เปลวไฟ ประกายลาวา และไอน้ำพุร้อนเปลี่ยนตามเวลา หยุดเมื่อใช้การลดการเคลื่อนไหว เป็นเอฟเฟกต์ภาพ ไม่มีดาเมจพื้นใหม่ ข้อเสนอระดับ 30–35 ยังรอยืนยันมอนสเตอร์และธาตุผสม
- World Map V5 ใช้ภาพ V4 ตำแหน่งเดิมทั้งหมด เพิ่ม S-01 และเก็บขอบนอกด้วย mask ไม่ย้ายเส้นเขตหรือแมปอื่น
- UPCLASS_EMBERCLIFF_FLATS เปิดพร้อม UPCLASS_THUNDER_PLATEAU และเงื่อนไขแมปข้างเคียงเดิม ไม่มี DB migration หรือรหัสไอเทมใหม่

## ผลตรวจในเครื่อง

Typecheck, build และ 50 ข้อทดสอบผ่าน ตรวจไฟล์ runtime 69 ไฟล์ ภาพโปร่งใสผ่าน asset_report พื้นที่เดินถึง 73.44% ตรวจเส้นทาง World Map 420 คู่ เดินเข้า–ออก 132 เส้นทาง และในลานผา 90 คู่ ผ่านทั้งหมด (รวมหัวประตูสำรองและจุดสำคัญ)

รันจากรากโปรเจกต์

```powershell
npm.cmd run typecheck
node --import tsx previews/embercliff-flats/check.mjs
node --import tsx previews/embercliff-flats/routes.mjs
node --import tsx previews/embercliff-flats/routes.mjs --locked
```
สร้างชิ้นจาก sprites.py, terrain.mjs, compose.mjs, atlas.mjs และ install.mjs ตามลำดับ ตั้ง PLAYWRIGHT_DIR และ CHROME_PATH ให้ตรงเครื่อง ทดสอบ play.mjs บนเซฟแยกและ client build ที่เปิดทุกสวิตช์

รอ Claude Code ตรวจรวม main

## ตรวจเล่นจริงและเปิดออนไลน์ 21 ธ.ค. 2026

Chrome ใช้ตัวละครเซฟทดสอบเดินจากทุ่งใบอ่อนผ่าน 5 ประตูไปลานผาอัคนี เดินถึงเตาอัคคี บ่อน้ำพุร้อน ผากลางและทั้งสามทางสำรอง ตรวจพบประกายไฟเปลี่ยนหลายเฟรม ย้อนผ่านที่ราบอัสนีบาตแล้วกลับ E gate ได้ พิกัดรับตรงทั้งสองฝั่ง ไม่มี client error

[World Map](../previews/embercliff-flats/atlas.jpg) · [เข้าลานผา](../previews/embercliff-flats/east.jpg) · [เตาอัคคี](../previews/embercliff-flats/brazier.jpg) · [บ่อน้ำร้อน](../previews/embercliff-flats/spring.jpg) · [ผากลาง](../previews/embercliff-flats/cliff.jpg) · [เหนือ](../previews/embercliff-flats/north.jpg) · [ตะวันตก](../previews/embercliff-flats/west.jpg) · [ใต้](../previews/embercliff-flats/south.jpg) · [ย้อนออกที่ราบ](../previews/embercliff-flats/thunder.jpg)

รุ่นออนไลน์ [66bc7db5](https://github.com/Blackwell-cc/MMORPG/commit/66bc7db5) บน codex/embercliff-live จากเบต้าเดิม b7c31031 รักษาชุดและเพดานเลเวลรุ่นเบต้าเดิมไว้ โดยนำเฉพาะงานแมปจาก [2f19f299](https://github.com/Blackwell-cc/MMORPG/commit/2f19f299) ไปต่อยอด

- ซ้อมรุ่นใหม่และ rollback บนสำเนาเซฟ v13 ผ่าน เซฟ 13 ตัวละครครบทั้งสองรุ่น
- สำรองก่อนอัปเดตจริง D:/upclass-beta/gear-786/backups/beta-20261221-140117.sqlite จาก v13
- เบต้าเปิด 14 แมป ตรวจหน้าเข้าเกม 9/9 ข้อ เซฟจริงโหลดครบ 13 ตัวละคร รุ่นข้อมูล 13
- ลิงก์ภายนอกตอบ health 66bc7db5 และมี embercliff-flats-01; manifest 48 tiles 193 sprite specifications; HTTP 200 สำหรับแผนที่โลก V5 และภาพเตาอัคคี
- ผู้เล่นและเพื่อนสามารถเข้าได้ผ่านลิงก์เบต้าใหม่ ใช้ระบบรหัสเชิญเดิม การทดสอบเดินด้วยผู้เล่นสองคนในแมปนี้จริงยังรอเจ้าของทดลอง

prototypePlayable=true; onlineVerified=true; deployed=true สำหรับรุ่นเบต้า 66bc7db5 · รอ Claude Code ตรวจรวม main
