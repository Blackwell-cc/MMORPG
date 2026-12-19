# G7.86 หน้ารายละเอียดของและค่าสเตตัส

Codex จอง codex/meadow-item-ui จาก main 4a46932c · ต่อ G7.83 เดิมโดยใช้ gearBonusOf ตาม G7-c29 · packages/client UI bag-v88, D2, gear-quality, stat-preview · shared gear-stats, derived-stats, training, protocol · server growth, FieldRoom, gear · เทสต์ในเครื่อง ใช้สคีมาทดลอง G7.83 เฉพาะสาขานี้ตามเดิม ไม่อัปเกรดเซฟจริง รอหัวหน้าเลือกลำดับ G7.85 ไม่แตะงานตีบวก G8.10

## ส่งตรวจ 915eb645 · 19 ธ.ค. 2026

ใช้สาขานี้แทนการรวม codex/meadow-quality เดิม นำส่วนจำเป็นของ G7.73/G7.80 มาด้วย เพราะ main 4a46932c ยังไม่มีตำราและการแสดงอาวุธครบสามชิ้น เก็บร้านบรอนและตาราง G7.75 ไว้ ใช้ gearBonusOf ใน training.ts ร่วมกัน ไม่มีตารางค่าพลังหลักซ้ำตาม G7-c29 ใช้เรท G7.68/G7.73 และสัดส่วนเกรดทดลอง G7.83 เดิม ภาพสมุดเป็นเรฟเฉพาะกรอบ ตัวเลขเลเวลและโอกาสเก่าในเรฟไม่นำกลับมาใช้

### เจ้าของระบุ
กรอบสีตามเกรด เลขโรมันมุมขวาบน เลเวลซ้ายล่าง ข้อมูลแหล่งดรอปแสดงชื่อมอนสเตอร์เท่านั้น เก็บราคาขาย เพิ่มเรื่องสั้น แยกค่าสเตตัส ค่าต่อสู้ และออปชันสุ่ม การ์ด หน้าตัวละคร และหน้าต่างกระเป๋าใช้ภาพกรอบที่รวมรอยต่อก่อนย่อ ตัดเส้นแนวตั้งส่วนเกิน คงกรอบและเส้นแบ่งเนื้อหา

### ทดลองเพื่อดูสัดส่วน
- เฉพาะของทุ่งที่มี quality ได้ค่าสเตตัสเพิ่มจาก MEADOW_ATTRIBUTES ใน training.ts ตามชนิด เลเวลเดิม เสื้อผ้า 5 ของอาชีพ 10 ของเก่า ร้านบรอน และของเริ่มต้นไม่สุ่มย้อนหลัง
- ผ้าคาด LUK +1 เสื้อ VIT +1 กางเกง AGI +1 โล่แต่ละแบบ VIT +1 ดาบ STR +2 VIT +1 ธนู DEX +2 AGI +1 คทา INT +1 DEX +1 ตำรา LUK +1 เรื่องสั้นทั้งเก้าชิ้นเป็นร่างให้เจ้าของตรวจ
- เลขหลักรวมผลที่สวมแล้ว วงเล็บฟ้าคือส่วนที่มาจากของโดยตรง สีเขียวคือส่วนที่จะเพิ่มก่อนยืนยัน แต้มที่ใช้จริงเก็บเฉพาะ statsAdded แยกจากของ สวม/ถอดไม่เพิ่มแต้มถาวร
- progressionCombat คิดทั้งตัวอย่างและค่าจริงบนเซิร์ฟเวอร์ STR กับ DEX เพิ่ม ATK แต้มละ 1, AGI และ VIT เพิ่ม DEF ครึ่งหน่วยต่อแต้มตามการปัดของสูตร, VIT เพิ่ม HP 2, INT เพิ่ม MATK 2, LUK เพิ่มโอกาสคริ 0.1 จุดเปอร์เซ็นต์ต่อแต้ม เวทใช้ MATK ในการตี กายภาพใช้ ATK ทดลองบนเส้นเลเวลเดิม หากเปิด UPCLASS_COMBAT_STATS=1 ฝั่ง Warrior ใช้ฐาน G4.20 แทน ถ้าระบุ 0 จะคงโหมดเก่า ทดสอบเซิร์ฟเวอร์จาก index.ts โดยไม่ระบุตัวแปรนี้ และ UPCLASS_TRIAL_CLASSES=1 สำหรับคลาสทดลอง
- สาขานี้รักษา SQLite v12 ทดสอบ G7.83 ของเดิมไว้ก่อน ตาม G7-c30/G7.85 ให้หัวหน้าจัดลำดับร่วมกับ G8.10 ก่อนรวม ห้ามใช้ฐานทดสอบนี้แทนฐานที่มี v12 ตีบวกอยู่แล้ว ยังไม่ได้รัน migration กับผู้เล่นจริง ยังไม่ deploy

### วิธีตรวจ
จาก root ใช้ Node 24 และ Playwright + Chromium หรือกำหนด UPCLASS_PLAYWRIGHT ให้ชี้โมดูล

```powershell
npm.cmd run typecheck
npm.cmd run build -w @upclass/client
node --import tsx --test packages/client/test/stat-preview.test.ts packages/server/test/equipment/gear-bonus-room.test.ts packages/server/test/equipment/meadow-quality.test.ts
node --import tsx previews/meadow-quality-live/live.mts --write
node --import tsx previews/meadow-quality-live/live.mts --archer --write
node coord/check-task-board.mjs
```

[ภาพ Mage](../previews/meadow-quality-live/mage-details.png) · [ยืนยันแล้ว](../previews/meadow-quality-live/mage-applied.png) · [ภาพ Archer](../previews/meadow-quality-live/archer-details.png) · [ยืนยันแล้ว](../previews/meadow-quality-live/archer-applied.png)

สคริปต์ใช้ห้องจริงในเครื่อง ฐานชั่วคราว บังคับผลสุ่มเพื่อให้เห็นสามเกรด ทดสอบ 1280×720, 1366×768, 2560×1080 สวม ถอด โจมตี โหลดใหม่ และยืนยันแต้ม Mage INT +2 ให้ MATK 27 → 31, Archer DEX +2 ให้ ATK 86 → 88 ชุดทดสอบรวมก่อนเพิ่มกรณีทดสอบหกค่าสเตตัส 981 ผ่าน ข้าม 1 ภาพ Warrior เก่า กรณีที่เพิ่มผ่าน ตรวจ youngleaf-data แยกยังพบค่า HP/EXP กระต่ายเดิม G6.49/G18.17 ไม่มีการแก้ค่ามอนในรอบนี้
