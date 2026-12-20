# G7.89 · Monster Design รับช่วงชุด Novice B

เจ้าของมอบรับช่วงจากบรีฟ novice-monster-design-handoff.md ทำต่อใน worktree D:/upclass-wt/novice-starter-outfit สาขา codex/novice-outfit-b ฐาน d1b5299d แชทเดิมหยุดแก้แล้ว รักษาเสื้อผ้าสีทราย ครีม น้ำตาล แบบ B และระบบไอเทมเดิม

จอง novice-outfit.mjs, novice-underclothes.mjs, source ตัวประกอบมือ previews/mage-folio/rig.mjs และ previews/warrior-rig-v99b/wardrobe.mjs เฉพาะจุดเกี่ยวกับชุด B, ตัวสร้าง bundle และ portrait, จุดยึดและข้อมูลต้นฉบับชุด B รวมถึงเครื่องมือตรวจและหลักฐาน coord/novice-monster-proof/ ไม่แก้สเตตัส เซฟ เรทดรอป สิทธิ์อาวุธหรือขอบเขตคลาส

ตรวจภาพก่อนเลือก → หน้าตัวละคร → แผนที่ ทั้งสองทิศ ช่วงยืน เดิน วิ่งและโจมตี สวมครบ ถอดและชุดผสมทุกคลาส ผลระบบไม่แทนการรับภาพจากเจ้าของ ส่งโค้ดให้ Claude ตรวจรวมตามกติกาทีม

20 ธันวาคม 2026 · รุ่นรับช่วงที่ให้ตรวจ

- เปิด [เล่นในแมพเดิม](http://127.0.0.1:5374/) หรือ [เทียบท่าและเปลี่ยนชิ้นอุปกรณ์](http://127.0.0.1:5374/novice-fitting.html) โฮสต์เดิม process 21376 บนพอร์ต 5374/2620 ยังทำงาน ไม่เปิดซ้ำ ไม่ย้ายหรือล้างเซฟ
- เสื้อผ้าและสีเดิม ใช้ forearm/upper/boot PNG เดิม เพิ่ม novice-item-fit.mjs ให้ปลายแขนเสื้อตามระยะไหล่ ศอกและข้อมือ วาดรองเท้าผ่านแถบภาพที่ต่อกันโดยตรึงปลายเท้าและพื้นรองเท้า เมื่อเข่างอส่วนบนตามหน้าแข้ง หน้าอกมีผิวคอในช่องปกเฉพาะเวลาสวม ไอคอนเสื้อไม่มีผิวร่างติดมาด้วย
- มือเปล่าขนาดเล็กลง รูปนิ้วกำอยู่รอบด้าม ใช้ callback จุดจับเดิมจาก source ซึ่งแยกมือหลังโล่ไว้แล้ว ไม่วาดมือเพิ่มท้ายตัวละคร โค้ด source และ bundle Mage สร้างซ้ำด้วย tools/mage-art.mjs แล้วตรงกัน ไม่มีการแก้ bundle ลอย
- tools/novice-look.mjs สร้าง portrait และไอคอนจากตัววาดเกมเดียวกัน บันทึก NOVICE_FIT และ hash ลง SOURCE.json อัปเดตความสูงเนื้อภาพใน item-art.ts อัตโนมัติเมื่อสร้างไอคอนใหม่ ป้องกัน G18.41 กลับมา

[ภาพก่อน–หลังพร้อมขยาย](novice-monster-proof/before-after.png) · [ยืน เดิน วิ่ง ง้าง โดน คืนท่าสองทิศ](novice-monster-proof/motion.png) · [หน้าตัวละครในเกม](novice-monster-proof/character.png) · [วิดีโอเดินและตีในแมพ](novice-monster-proof/motion-in-map.webm)

ผลตรวจรอบนี้

- รอยต่อเดิม 174 ท่าและทิศผ่าน เปรียบเทียบ Warrior/Mage ที่ไม่ใส่ B กับตัววาดรุ่นก่อน 24 กรณี พิกเซลตรงกัน
- ตรวจรองเท้า 14 ท่างอ หน้าแข้งต่อเนื่องและพิกเซลปลายเท้า/พื้นรองเท้าคงที่ขณะข้อเท้าคงเดิม
- หน้าเทียบ 160 แบบ ครบ Novice/Warrior/Mage/Archer สองทิศและสี่ท่า B ครบ ถอดเสื้อ ถอดขา เสื้อ B กับขา 03 และเสื้อ 03 กับขา B ผ่าน ไม่มี page error ตรวจขนาดจอ 1280 และ 390
- tools/check-novice-outfit.cjs ผ่าน สร้างเฉพาะตัว QA ใหม่ ถอดใส่ ผสม 03 ใช้ดาบ/โล่ไอเทมจริง กลับเข้าใหม่ เสื้อที่ถอดไม่เด้งกลับ และไม่แจกซ้ำ
- tools/check-novice.cjs ผ่านทั้งสามคลาสและสองจอ เห็นดาเมจเดียวกัน Novice เริ่ม 5 ทุกค่า HP80 MP30 ไม่เปลี่ยนสูตร สิทธิ์อาวุธหรือข้อมูลเซฟเดิม
- typecheck และ build ผ่าน รอบ npm test ที่ตรวจระหว่างทำ 1489 ข้อ ผ่าน 1484 ตก 2 ข้าม 1 TODO 2 หนึ่งจุดคือเนื้อภาพไอคอน B ซึ่งแก้ให้วัดใหม่อัตโนมัติแล้วและตรวจ youngleaf-icons ผ่าน 5/5 อีกจุดเป็น bun.sprout เดิม G6.49/G18.17 (130/17 เทียบ 144/16) ไม่แก้ค่าสมดุลมอนจากงานภาพนี้ ยังไม่อ้างว่าชุดทดสอบทั้งหมดผ่าน

วิธีตรวจซ้ำ ใช้ Node และ dependency ของ worktree นี้

```
node tools/mage-art.mjs
node tools/novice-look.mjs
node --import tsx tools/check-novice-monster.mjs
node --import tsx tools/check-novice-fitting.mjs
node tools/check-novice-monster-browser.cjs
```

ก่อนรัน tools/check-novice-outfit.cjs หรือ tools/check-novice.cjs ตั้ง UPCLASS_NOVICE_SAVE เป็น D:/upclass-wt/novice-progression/packages/server/data/novice-lab.sqlite ตามบรีฟเดิม เครื่องมือตรวจสร้างตัว QA ใหม่ ไม่ใช้ตัวของเจ้าของ

สถานะยังรอเจ้าของรับภาพและ Claude ตรวจรวม ไม่ deploy งานต่อ G7.89/G18.42–46 ตรวจภาพรอบนี้ แล้ว G7.15/G7.16/G7.61 และ G1.12 เชื่อมผลทบทวนในสาขาหลัก ทดสอบเซฟกับเกมสองคน G18.3/G17.3 ก่อนเปิดเบต้า หน้าและเควสเปลี่ยนอาชีพยังเป็น G5.3/G5.21/G10.28
