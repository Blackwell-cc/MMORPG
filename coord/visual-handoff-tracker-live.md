# G7.72 · Warrior ดาบและโล่พรานป่า

19 ธ.ค. 2026 Codex · codex/tracker-live จาก main aae119b3 เจ้าของรับทั้งสองชิ้นจาก G7.71 จองภาพตามช่องสวมของไคลเอนต์ warrior-look, world, assets, outfit-layers, ตัววาดมือร่วม mage-folio/rig และไฟล์ที่สร้างจากต้นฉบับ จุดเอฟเฟกต์ดาบและโล่ V99g การทดสอบและ previews/tracker-fitting/ ใช้ weapon.tracker-sword กับ offhand.tracker-shield เดิม ไม่เปลี่ยนเซฟ ดรอป ราคา สเตตัส หรือข้อความเครือข่าย

G7.60 รับงานถัดไปของชุด 03 บนสาขาเดียวกัน จอง art/final/outfit03/ และ packages/client/test/equipment-icons.test.ts ทำทะเบียน 3 ไอคอนและ 4 ชั้นตัวละครพร้อม sha256 ตรวจเทียบต้นฉบับและไฟล์เกม ไม่มีรหัสของใหม่

## ผลงานและขอบเขต

- เจ้าของรับทั้งสองชิ้นใน [G7.71](visual-handoff-tracker-fitting.md) แล้ว [ภาพในทุ่ง](../previews/tracker-fitting/field.png) และ [หน้าต่างตัวละคร](../previews/tracker-fitting/inventory.png) มาจากเบราว์เซอร์เกมในเครื่องหลังโหลดใหม่ด้วยตัวทดสอบ Warrior Lv.10
- G7.72 จุดดาบและโล่ 40ec711c ภาพสวมและการตรวจ 091a1d74 ใช้ไฟล์ tracker-sword และ tracker-shield เดิมของ V93 โยงช่องมือขวาและซ้ายแยกกัน ทั้งข้อมูลส่วนตัวและข้อมูลสาธารณะ G7.16 จุดเอฟเฟกต์ใช้ข้อมือเดียวกัน กฎสวม อาชีพ ค่าสเตตัสและระยะโจมตีคงเดิม
- G7.60 ต้นฉบับ 70f05aee ที่ [art/final/outfit03](../art/final/outfit03/manifest.json) แยกภาพไอคอน 3 ภาพกับชั้นวาด 4 ไฟล์ คงที่มาของภาพไว้ ตรวจ sha256 และขนาดทั้งต้นฉบับและไฟล์ย่อผ่าน SOURCE.json ตาม G7.59 (16ddc7f0) โหลดดาบหรือโล่ครั้งแรกเมื่อมีคนสวม ใช้ไอคอนชิ้นเดิม

## วิธีตรวจจากรากโครงการ

ใช้ npm ci และ Chrome ตั้ง UPCLASS_PLAYWRIGHT เป็นพาธแพ็กเกจ Playwright ถ้าติดตั้งอยู่นอกโครงการ เลือกพอร์ตว่างด้วย UPCLASS_FIT_PORT ได้ ค่าเริ่มต้น 2679

```sh
node previews/tracker-fitting/check.mjs
node --import tsx previews/tracker-fitting/live.mts
node --import tsx --test --test-concurrency=3 "packages/server/test/equipment/*.test.ts" "packages/client/test/**/*.test.ts"
npm run typecheck -w @upclass/client
npm run build -w @upclass/client
node tools/sync-visual-v99g.mjs --candidate --check
node tools/sync-visual-v103.mjs --candidate --check
node coord/check-task-board.mjs
```

ผลล่าสุด 642 ผ่าน ข้าม 1 (warrior=old) ไม่มีตก typecheck และ build ผ่าน ภาพต้นฉบับ G7.71 ตรวจซ้ำตรงกันทั้ง 4 แบบ

ใช้ --write กับ live.mts เฉพาะเมื่อต้องการเก็บภาพใหม่ ใช้เซิร์ฟเวอร์และไคลเอนต์ในเครื่องกับ SQLite ในหน่วยความจำ สร้างไอเทมทดสอบผ่าน commitPickup เปิดกระเป๋าเพื่อสวม แล้วโหลดเกมใหม่ กดรูปหน้าตัวละครเพื่อถอดหรือเปลี่ยน ตรวจช่องที่เซิร์ฟเวอร์บันทึกและภาพที่วาดบน canvas แยกมือ รวมถึงตอนถอดชุด 03 ไม่ได้ทดสอบสุ่มดรอปหรือเชื่อมเบต้า

## รอหัวหน้าตรวจรวม

G7.72 และ G7.60 รอ Claude ตรวจรวม codex/tracker-live เข้า main แบบคง commit 40ec711c ที่เครื่องมือใช้ตรวจต้นฉบับไว้ หลังรวมให้ fetch origin แล้วรัน sync ทั้งคู่ด้วย --check โดยเอา --candidate ออก ตรวจผู้เล่นที่สองเห็นการสลับตาม G7.16 เพิ่มเติมก่อนปล่อยจริง รอบนี้ตรวจข้อมูลผู้เล่นอื่นด้วยเทสต์ ไม่ได้เปิดสองบัญชี ไม่มีงานเปลี่ยนเซิร์ฟเวอร์ เซฟ หรือฐานข้อมูล งานธนู คทา ตำราแยกตาม G7.65 และกฎดรอปเดิม
