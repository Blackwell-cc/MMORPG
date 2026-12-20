# G7.89 · ชุด B เป็นไอเทมจริงและชิ้นภาพจาก Imagegen

20ธ.ค.2026 · Codex · ต่อสาขาcodex/novice-outfit-b จาก582f4c22 ตามคำแก้ของเจ้าของ

เจ้าของให้ใช้กระบวนการเดียวกับไอเทมดรอป/ชุดสวมจริง เพื่อให้ภาพคมสวยและขยับ/ปรับแต่งได้ ไม่ใช้Bเป็นภาพชุดติดร่างแบบG7.88 รุ่นแรก

จองภาพต้นฉบับart/raw/novice-b-equipment-v1, ชิ้นruntime public/art/novice-b-items, ตัวแยก/ประกอบ tools/novice-item-assets และclient/art/world/novice-outfit, item-art, warrior-look, portrait; รหัสใหม่top.novice-b-shirtและbottom.novice-b-pants; shared/items,equipment และSQLiteBackend optionแจกชุดเริ่มต้นครั้งเดียวในtransactionเดิมของapplied_rewards ไม่เพิ่มmigrationหรือข้อความ

ใช้สองช่องที่เกมรองรับจริง: เสื้อพร้อมแขนเป็นbody กางเกงพร้อมรองเท้าเป็นlegs เหมือนชุด03 ไอคอนและชิ้นสวมมาจากภาพเดียวกัน ทุกคลาสสวมเสื้อผ้าได้ ดาบ/โล่ยังยึดสิทธิ์G7.88 ไม่มีการเปิดดรอป/เปลี่ยนเรทมอนหรือเพิ่มค่าต่อสู้

ชุดเริ่มต้นให้จริงครั้งเดียวเฉพาะhostNoviceที่เปิดoption เสื้อผ้าไม่มีโบนัสเพื่อคงNoviceทุกค่า5 HP80 MP30 ผู้เล่นเก่าไม่ถูกถอดของทับ ถ้าช่องไม่ว่างให้ชิ้นเริ่มอยู่กระเป๋า · ถอดเสื้อหรือกางเกงต้องเห็นฐานร่างเรียบ มิใช่Bเด้งกลับมา · ชุดBใส่กลับได้จริง

ต่อG7.87/G7.88 → G7.89 → G7.15/G7.16/G7.61 สวม/ถอด/ผสม/ข้ามคลาส; G1.11/G1.12หน้าเลือกและข้อมูลจริง; G4.25/G5.1คงสเตตัสและเปลี่ยนอาชีพ; G18.3/G17.3ทดสอบสองคน เซฟและเล่นยาว; หน้าเปลี่ยนอาชีพG5.3/เควสG5.21/G10.28ยังเป็นงานต่อ

## รุ่นที่พร้อมทดลอง

- สร้างภาพด้วย built-in Imagegen จาก B ที่เจ้าของเลือก [ต้นฉบับ](../art/raw/novice-b-equipment-v1/atlas.png), [บรีฟภาพ](../art/raw/novice-b-equipment-v1/prompt.md), [แผ่นตรวจชิ้นภาพ](../art/raw/novice-b-equipment-v1/contact-sheet.png) · แยก9ชิ้น ไม่เปลี่ยนโครงหรือท่าเคลื่อนไหวเดิม
- เสื้อพร้อมแขน `top.novice-b-shirt` ช่อง body; กางเกงพร้อมรองเท้า `bottom.novice-b-pants` ช่อง legs · ชิ้นเดียวกันใส่ Novice/Warrior/Mage/Archer ได้ ไอคอนในกระเป๋า/ช่องสวม/บนพื้นประกอบจากภาพเดียวกับที่ใส่จริง
- ภาพใน [runtime](../packages/client/public/art/novice-b-items/) มี SOURCE.json และ hash ตรวจกลับต้นฉบับได้ รูปหน้าเลือก/HUD/C ใช้ตัวประกอบเดียวกับแมพ
- ถอดเสื้อ/กางเกงแล้วเห็นร่างฐานผ้าเรียบและเท้าเปล่า ชุด B ไม่กลับมาอัตโนมัติ ของในกระเป๋าและข้อมูลสวมใช้เส้นทางเซิร์ฟเวอร์เดิม
- เปิดแจกเฉพาะ host ทดลอง `noviceStarterKit:true` ใน transaction login และ marker `starter-kit:novice-b:v1` ของ applied_rewards · ไม่เพิ่ม schema · ของเดิมที่สวมอยู่ไม่ถูกทับ กระเป๋าเต็มให้เลื่อนทั้งชุด ไม่แจกบางส่วน · ไม่มีโบนัสสเตตัส ไม่มีราคาซื้อขายและยังไม่กำหนดมอนดรอป

## เปิดเล่นและตรวจซ้ำ

[เปิดหน้าเลือกตัวละคร](http://127.0.0.1:5374/) · เลือกสร้างใหม่เพื่อลองตัวใหม่ หรือเข้าตัวหลัก · กด C ดูชุด คลิกช่องสวมเพื่อถอด กด I เปิดกระเป๋าเพื่อใส่กลับ เดิน WASD/คลิกขวา คลิกซ้ายโจมตี

รัน `node --import tsx tools/novice-playtest.mts` ที่สาขานี้ กำหนด UPCLASS_NOVICE_SAVE เพื่อใช้ไฟล์ทดลองเดิม · รอบนี้ใช้ D:/upclass-wt/novice-progression/packages/server/data/novice-lab.sqlite พอร์ต5374/2620 ผูกเฉพาะ127.0.0.1 · ไม่เปิดระบบนี้บนเซฟเบต้า

ผลิตซ้ำ: `py -3 tools/novice-item-assets.py` แล้ว `node tools/novice-look.mjs` · ตรวจ alpha ทั้ง11ไฟล์ด้วย asset_report.py ผ่าน [ผล](../art/raw/novice-b-equipment-v1/qa.json) · พบ contentHeight ผิด G18.41 แก้เป็นเสื้อ0.742 กางเกง0.781และตรวจจาก PNG จริงแล้ว

Chrome `tools/check-novice-outfit.cjs` ผ่าน: สร้างใหม่80/30/ทุกค่า5 เดินหัน ตีมอนจริง สลับชุดผสม ถอดเห็นฐาน ใส่ B คืน เข้าใหม่ไม่แจกซ้ำหรือบังคับใส่ · `tools/check-novice.cjs` ผ่าน: อัปเลเวล/สเตตัส เลือกอาชีพตอน10 ทั้งสาม ใช้ B ชิ้นเดิมต่อ อีกจอเห็นอุปกรณ์/คลาสและรับดาเมจตรงกัน

ภาพหลักฐานจากตัวทดสอบ: [สวมครบ](novice-item-proof/equipped.png), [ถอด](novice-item-proof/unequipped.png), [สลับกับชุด03ทีละชิ้น](novice-item-proof/mixed.png), [Mage](novice-item-proof/mage.png), [Archer](novice-item-proof/archer.png) · เป็นผลตรวจ ไม่อ้างว่าเจ้าของรับภาพใหม่นี้แล้ว

เทสต์ SQLite ใหม่4ข้อผ่าน: opt-in/ไม่ให้ซ้ำ, ไม่ทับชุดเก่า, กระเป๋าเต็มเลื่อนทั้งชุด, ของจริงดรอป→เก็บ→สวมได้ทั้งสี่คลาส · อัปเดตเทสต์แค็ตตาล็อกจาก26เป็น28และคงไม่ใส่ B ในตารางราคา/ดรอป · Typecheck/build ผ่าน

ผลรวมหลังรวมฐาน main69247723 ด้วย971acd3d: `npm test` 1489ข้อ ผ่าน1485 ตก1 ข้าม1 TODO2 ใช้244วินาที · ข้อที่ตกเดิม G6.49/G18.17 bun.sprout: runtime HP130 EXP17 แต่ JSON144/16 ไม่แก้ข้อมูลมอนในงานนี้ · ผลเต็ม D:/upclass-beta/novice-item-final-tests.log · Typecheck และ build ผ่านหลังรวม main · กระดานตรวจยอด603งานผ่าน

โค้ด/ภาพหลัก [d953fc0a](https://github.com/Blackwell-cc/MMORPG/commit/d953fc0a) · ค่าเริ่มแจกปิดใน backend ทั่วไป เปิดเฉพาะ tools/novice-playtest.mts · โฮสต์ตรวจ HTTP200 และฟัง127.0.0.1:5374/2620แล้ว

สถานะ: ทำในห้องทดลองจริงแล้ว รอเจ้าของลองภาพและ Claude ตรวจรวมโค้ดสาขา `codex/novice-outfit-b` ซึ่งมีฐาน G4.25/G5.1 รวมอยู่ด้วย · ยังไม่ main/online/deployed ไม่เปลี่ยนสถานะงานทีมอื่น · เฟสหน้าและเควสเปลี่ยนอาชีพยังอยู่ G5.3/G5.21/G10.28
