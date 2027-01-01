# ตรวจครบ 16 แผนที่เปิดอยู่ · G10.97 / PR71

ยึดรุ่นออนไลน์ 46f0990f8 เวลา 22:29 น. 1 ม.ค. 2027 จาก coord/current-runtime.json และประวัติเปิดแมพของทีม ทดสอบสาขา PR71 (เลขเดิม G10.96 เปลี่ยนเป็น G10.97 หลังเลขชน) รวมโค้ด main 42c169976 ในเซิร์ฟเวอร์ SQLite จำลอง ใช้สวิตช์เปิดแมพตรงรายชื่อ 16/16 ตรวจซ้ำหลังเปิดเหมืองเกลียวเหล็ก

- 65 เควสหลัก/ภูมิภาค ตรวจรับและส่ง 65 + 65 ครั้งด้วยบริการเควสจริง ตรวจคุยหรือเอกสาร 4 ขั้น และสำรวจ 63 จุด (พิกัดหมุดตรงกับจุดยืนสำรวจ ระยะวัตถุภาพถึงจุดยืนสูงสุด 104.4 px อยู่ในรัศมี 140 px)
- NPC ที่คุยหรือเปิดกระดานได้ 17 จุดในเขตเปิด 9 เมืองและ 8 ภูมิภาค ตรวจจุดบทฝึกพิเศษ 9 รายการด้วย (มี NPC ที่ใช้ซ้ำ)
- Chrome 25/25 รอบ ผ่านครบ 16 แมพ: 9 รอบรับเควส, 15 รอบสำรวจ (ทุกแมพนอกเมือง), 1 รอบส่งเควสในเมือง หลังสำรวจใน 8 ภูมิภาคตรวจหมุด ? ที่ NPC พร้อมส่งด้วย ทั้ง 25 รอบไม่มี pageerror ใช้เซฟจำลอง Lv50 ที่เตรียมเงื่อนไขและยอดล่าไว้เพื่อทดสอบจุดโดยตรง
- ตรวจแผนที่ใหญ่ด้วยตำแหน่งร้อยละตรงพิกัดจริง และตรวจสูตรแผนที่ย่อย้อนกลับเป็นพิกัดเดิมได้ หมุดเหล็กแก้ป้ายชื่อสถานที่หลบด้านข้างโดยไม่ขยับตำแหน่งหมุด ทดสอบซ้ำ 2/2 รอบและตำแหน่งแผนที่ย่อตรงกัน
- เควส/บทสอน/คลัง/เปลี่ยนอาชีพ/ตีบวก/พลังอาชีพ/ของขวัญ 68/68, ความปลอดภัยจุดสำรวจ 25/25 ด้วยชุดสวิตช์ 16 แมพ, การวางป้ายและไอคอน 14/14; typecheck และ Vite bundle ผ่าน

| แผนที่ | NPC | จุดสำรวจ | รับ/ส่งเควส | รูปฉาก / แผนที่ |
|---|---:|---:|---:|---|
| ป่ารากอำพัน | 0 | 6 | 0/0 | [สำรวจ ฉาก](evidence/open-maps/amber-root-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/amber-root-01-survey-map.jpg) |
| หุบสนระฆังเก่า | 1 | 3 | 3/3 | [รับ ฉาก](evidence/open-maps/bell-pines-01-offer-world.jpg) / [รับ แผนที่](evidence/open-maps/bell-pines-01-offer-map.jpg) · [สำรวจ ฉาก](evidence/open-maps/bell-pines-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/bell-pines-01-survey-map.jpg) / [พร้อมส่ง](evidence/open-maps/bell-pines-01-survey-ready-map.jpg) |
| ค่ายกระโจม | 0 | 6 | 0/0 | [สำรวจ ฉาก](evidence/open-maps/caravan-camp-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/caravan-camp-01-survey-map.jpg) |
| ถ้ำผลึก | 1 | 3 | 3/3 | [รับ ฉาก](evidence/open-maps/crystal-cavern-01-offer-world.jpg) / [รับ แผนที่](evidence/open-maps/crystal-cavern-01-offer-map.jpg) · [สำรวจ ฉาก](evidence/open-maps/crystal-cavern-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/crystal-cavern-01-survey-map.jpg) / [พร้อมส่ง](evidence/open-maps/crystal-cavern-01-survey-ready-map.jpg) |
| บันไดป่า | 0 | 6 | 0/0 | [สำรวจ ฉาก](evidence/open-maps/forest-stairs-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/forest-stairs-01-survey-map.jpg) |
| ป่าโพรงไม้ | 0 | 6 | 0/0 | [สำรวจ ฉาก](evidence/open-maps/hollowwood-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/hollowwood-01-survey-map.jpg) |
| เหมืองเกลียวเหล็ก | 1 | 3 | 3/3 | [รับ ฉาก](evidence/open-maps/ironwhorl-quarry-01-offer-world.jpg) / [รับ แผนที่](evidence/open-maps/ironwhorl-quarry-01-offer-map.jpg) · [สำรวจ ฉาก](evidence/open-maps/ironwhorl-quarry-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/ironwhorl-quarry-01-survey-map.jpg) / [พร้อมส่ง](evidence/open-maps/ironwhorl-quarry-01-survey-ready-map.jpg) |
| ทุ่งใบอ่อน | 0 | 3 | 0/0 | [สำรวจ ฉาก](evidence/open-maps/meadow-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/meadow-01-survey-map.jpg) |
| แอ่งจันทร์สะท้อน | 1 | 3 | 3/3 | [รับ ฉาก](evidence/open-maps/moon-mirror-01-offer-world.jpg) / [รับ แผนที่](evidence/open-maps/moon-mirror-01-offer-map.jpg) · [สำรวจ ฉาก](evidence/open-maps/moon-mirror-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/moon-mirror-01-survey-map.jpg) / [พร้อมส่ง](evidence/open-maps/moon-mirror-01-survey-ready-map.jpg) |
| เนินเหมยชายสน | 1 | 3 | 3/3 | [รับ ฉาก](evidence/open-maps/plum-ridge-01-offer-world.jpg) / [รับ แผนที่](evidence/open-maps/plum-ridge-01-offer-map.jpg) · [สำรวจ ฉาก](evidence/open-maps/plum-ridge-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/plum-ridge-01-survey-map.jpg) / [พร้อมส่ง](evidence/open-maps/plum-ridge-01-survey-ready-map.jpg) |
| ทุ่งกระดิ่งเกสร | 1 | 3 | 3/3 | [รับ ฉาก](evidence/open-maps/pollen-bells-01-offer-world.jpg) / [รับ แผนที่](evidence/open-maps/pollen-bells-01-offer-map.jpg) · [สำรวจ ฉาก](evidence/open-maps/pollen-bells-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/pollen-bells-01-survey-map.jpg) / [พร้อมส่ง](evidence/open-maps/pollen-bells-01-survey-ready-map.jpg) |
| ที่ราบอัสนีบาต | 1 | 3 | 3/3 | [รับ ฉาก](evidence/open-maps/thunder-plateau-01-offer-world.jpg) / [รับ แผนที่](evidence/open-maps/thunder-plateau-01-offer-map.jpg) · [สำรวจ ฉาก](evidence/open-maps/thunder-plateau-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/thunder-plateau-01-survey-map.jpg) / [พร้อมส่ง](evidence/open-maps/thunder-plateau-01-survey-ready-map.jpg) |
| หมู่บ้านนักผจญภัย | 9 | 0 | 41/41 | [รับ ฉาก](evidence/open-maps/town-01-offer-world.jpg) / [รับ แผนที่](evidence/open-maps/town-01-offer-map.jpg) · [ส่ง ฉาก](evidence/open-maps/town-01-ready-world.jpg) / [ส่ง แผนที่](evidence/open-maps/town-01-ready-map.jpg) |
| หอคอย | 0 | 6 | 0/0 | [สำรวจ ฉาก](evidence/open-maps/watchtower-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/watchtower-01-survey-map.jpg) |
| เนินรวงลม | 1 | 3 | 3/3 | [รับ ฉาก](evidence/open-maps/wind-rise-01-offer-world.jpg) / [รับ แผนที่](evidence/open-maps/wind-rise-01-offer-map.jpg) · [สำรวจ ฉาก](evidence/open-maps/wind-rise-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/wind-rise-01-survey-map.jpg) / [พร้อมส่ง](evidence/open-maps/wind-rise-01-survey-ready-map.jpg) |
| กังหันกลางผา | 0 | 6 | 0/0 | [สำรวจ ฉาก](evidence/open-maps/windmill-bluff-01-survey-world.jpg) / [สำรวจ แผนที่](evidence/open-maps/windmill-bluff-01-survey-map.jpg) |

หมายเหตุ: แผนที่หลักช่วงต้นที่ไม่มี NPC ภาคสนาม รับและส่งกับตัวละครในเมืองตามเนื้อเรื่องเดิม จุดสำรวจทั้ง 63 จุดมีภาพวัตถุจริง โค้ดใช้จุดรับส่ง/แผนที่จากแหล่งข้อมูลเดียวกัน

[ผล audit JSON](evidence/open-maps/audit.json) · [ผล Chrome JSON](evidence/open-maps/browser-report.json)

คำสั่งตรวจจากสาขา PR71: ใช้ UPCLASS_QA_PUBLIC ชี้ public ของทีมในเครื่องแบบอ่านอย่างเดียว, รัน node --import tsx tools/e2e/quest-world-open-maps.mts แล้วรอ OPEN_MAP_QUEST_QA_READY จากนั้น node tools/e2e/quest-world-open-browser.mjs; --audit-only ตรวจทุกจุดโดยไม่เปิดห้องทดสอบ · --audit-only --compare-browser เทียบพิกัดกับผล Chrome ก่อนหน้า; --map=ironwhorl-quarry-01 จำกัด Chrome fixture ในรอบตรวจซ้ำ

หลังรวมชุดแก้เป้ามอนสเตอร์และเงื่อนไขพักเควสของทีมที่ main 1cf7c6d6d ตรวจรับ/ส่งและสำรวจใหม่ทั้งชุด รวมเทียบ 25 จุดที่ Chrome เคยยืนยันแล้ว พิกัดตรงเดิมทุกจุด 25/25 และไม่มีจุดเปลี่ยน เทสต์ใหม่ของทีมและเควส 34/34, typecheck และ bundle ผ่าน

ตรวจเมืองหลักซ้ำ 2/2 รอบหลังเผื่อพื้นที่ป้ายสถานที่ที่เลื่อนหลบผู้เล่น ชื่อมีนา พริม และนาเดียไม่ทับไอคอน/ชื่อสถานที่ในภาพทดสอบล่าสุด เทสต์จัดวาง 12/12 ผ่าน

ยังรอหัวหน้า Claude ตรวจรวม PR71 และเข้าคิวอัปเดตพร้อมทีม ไม่ได้เปิดการเปลี่ยนแปลงชุดนี้บนออนไลน์
