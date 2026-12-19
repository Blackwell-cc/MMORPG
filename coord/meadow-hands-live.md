# G7.73 อาวุธทุ่งใบอ่อน Archer และ Mage

Codex · codex/meadow-hand-drops จาก main 4538dd0a รวมฐาน G7.72 ae4b2059 รับงานต่อจาก G7.62 G7.65 G7.68 G7.69 เฉพาะการลงตารางและวาดภาพที่รับแล้ว จอง packages/shared/src/data (items equipment shop youngleaf), ตารางดรอปทุ่งตาม paired, client art/world และ art/ui, logic/warrior-look, public/art/meadow-hands, ต้นฉบับและตัวสร้าง Mage / Archer, เทสต์และ previews/meadow-hands-live รหัส weapon.acorn-bow weapon.leaf-staff offhand.puffcap-book ไม่มีแก้ schema เซฟ ข้อความ ภาพชุด 03 หรือกฎหนึ่งดรอป ไม่เปลี่ยนงานตรวจ canCast ของทีม G7.65

## ผลสำหรับตรวจรวม

19 ธ.ค. 2026 · e817191e · เจ้าของสั่งเชื่อมของจริงทั้งสามชิ้น ใช้ภาพ G7.62 และท่ากอดตำราที่รับใน G7-c22 [ทะเบียนภาพต้นฉบับและ SHA-256](../art/final/meadow-hands/manifest.json) · [Archer](../previews/meadow-hands-live/archer.png) · [Mage](../previews/meadow-hands-live/mage.png) · [กระเป๋า](../previews/meadow-hands-live/mage-bag.png)

| ของ | ช่องและสิทธิ์ | เลเวล | ร้านรับซื้อ | มอนสเตอร์ |
|---|---|---:|---:|---|
| ธนูปีกด้วงลูกโอ๊ก | Archer ซ้าย | 10 | 50 | ทั้งหกชนิด |
| คทาหยดใบอ่อน | Mage ขวา | 10 | 30 | ทั้งหกชนิด |
| ตำราสปอร์ปุ๊กปิ๊ก | Mage ซ้าย | 10 | 25 | เห็ดปุ๊กปิ๊ก ปูหินลำธาร ด้วงลูกโอ๊ก |

สามชิ้นไม่ขายที่ช่างตีเหล็ก เก็บได้ก่อน Lv.10 และสวมตามสิทธิ์ เซิร์ฟเวอร์ใช้ HAND_RULES และ canCast เดิม ชุดทดสอบ G7.65 ย้ายไปอ่านทะเบียนเกมโดยตรงแล้ว ไม่มีคีย์เซฟใหม่ ทั้งสามชิ้นใช้ช่องเดิม ไม่เปิดคลาสทดสอบให้ผู้เล่นจริง ไม่เปลี่ยนระดับของเก่า ค่าพลังและระบบสุ่มเกรดของอุปกรณ์ยังรอ G7.12 G7.13

## วิธีคิดโอกาส

G7.68 paired ที่เจ้าของรับสำหรับทดลองเป็นเรทสุดท้ายหลัง G6.46 ตัดสินผู้ชนะ 1 ชิ้น เก็บ MEADOW_BASE_DROPS เป็นฐานเทียบกับ JSON เก่าและรายงานก่อนปรับ ใช้ MEADOW_DROPS ในห้องจริงและข้อมูลไคลเอนต์ คำนวณจากค่า EXP ของเส้นทางที่รับไว้ แปลงโอกาสได้รับกลับเป็นโอกาสสุ่มแต่ละแถวตามลำดับของหายากก่อน เพื่อคงกฎ rollDrops ไม่เปลี่ยนของอื่น ใช้ winnerChance ในกระเป๋าและหน้าข้อมูลมอนสเตอร์ คงแหวน 0.05% หนึ่งแถวต่อชนิด

ผลตรวจรวมทุกกรณีที่สุ่มติดหรือพลาดผ่าน planKillDrops ตรงกับ [ตารางที่รับ](visual-handoff-meadow-balance.md) ทั้ง 36 รหัส 66 แหล่ง รวมกรณีไม่ได้ของ เส้นทางเดี่ยวตามโซน 111 ตัวได้ดาบ ธนู คทาประมาณ 18.09% ต่อชนิด ตำรา 15.64% เท่ากับโอกาสได้โล่สองแบบรวมกัน อัตราเฉพาะเส้นทาง ยังต้องวัดผลจริง G7-c25

## ตรวจซ้ำที่รากคลัง

มี npm ci, Chrome และ Playwright ตั้ง UPCLASS_PLAYWRIGHT หากอยู่ภายนอกคลัง รันทีละคำสั่ง

```sh
npm run typecheck
npm run build -w @upclass/client
node --import tsx --test packages/shared/test/rules/meadow-hands.test.ts packages/server/test/equipment/meadow-class-cast.test.ts packages/client/test/equipment-icons.test.ts packages/client/test/hand-class.test.ts packages/client/test/bag-v88.test.ts
node --import tsx previews/meadow-hands-live/live.mts
node --import tsx previews/meadow-hands-live/live.mts --archer
node --import tsx previews/meadow-drop-audit/audit.mts
node previews/meadow-drop-audit/check.mjs
node coord/check-task-board.mjs
```

live.mts เปิดเซิร์ฟเวอร์เฉพาะ loopback บนพอร์ต 2791 ปรับด้วย UPCLASS_FIT_PORT ใช้ SQLite ในหน่วยความจำและอาชีพทดสอบ เลือกผลสุ่มแบบเจาะจงผ่าน rollDrops แล้วส่งผ่าน spawnDrops และ pickup ก่อนเข้าเกมในเบราว์เซอร์ ตรวจสวม แยกมือ ถอด สลับชุด รีโหลด และกด Q ให้มอนเสีย HP ที่เซิร์ฟเวอร์ เพิ่ม --write เพื่อเก็บภาพ ไม่ได้รอให้ของสุ่มตกเองจากการฟาร์ม หรือทดสอบพร้อมกันสองผู้เล่น

- ตรวจเฉพาะงานผ่าน 17/17 · typecheck และ build ผ่าน · ตรวจภาพของดรอปที่ความกว้าง 3 ขนาดผ่าน · [ผลตรวจภาพ](../previews/meadow-drop-audit/review.png) ยังแสดงสถานะวัตถุดิบ 3 ชิ้นก่อนรวม G7.70 ซึ่งอยู่คนละสาขา
- ชุดทดสอบ shared, client, server หมวด equipment, shop, youngleaf และห้องดรอป ผ่าน 842 ข้าม 1 และตก 1 ข้อเดิม G18.17 ค่าในเกม bun.sprout HP 130 EXP 17 ต่างจากสมุด HP 144 EXP 16 รอ G6.28 ไม่เปลี่ยนค่ามอนสเตอร์ในงานนี้
- รอหัวหน้า Claude ตรวจรวมด้วย merge ปกติ มีฐาน G7.72 พร้อม G7.60 อยู่ในประวัติแล้ว ให้คง commit 40ec711c ตาม [วิธีตรวจต้นฉบับโครง](visual-handoff-tracker-live.md) หลังรวมตรวจ G7.16 ภาพผู้เล่นที่สองและยืนยัน G7-c20 G7-c24 ก่อนอัปเดตเบต้า
