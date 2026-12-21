# G7.92 · ป่าโพรงไม้ Lv.15 · เมเปิลชาดและเกล็ดศิลา

[โค้ดเกม eb217560](https://github.com/Blackwell-cc/MMORPG/commit/eb21756063133bd051921d628f55a75b9c17540b) บน codex/hollowwood-live-792 ต่อจากเบต้า 26f82ec8 และ main bea048d3 · รอหัวหน้า Claude ตรวจรวมโค้ดเข้า main

[ผลตรวจดรอป เก็บ สวม และเปิดเซฟใหม่ 21 ธ.ค.](hunt.md)

[เบต้าล่าสุด 49eb18b5 · หมวกสามใบและช่องไฟ](head-fit.md)

## ภาพสวมจากไคลเอนต์บนเซฟทดสอบ

| เซ็ต | Warrior | Mage | Archer |
|---|---|---|---|
| เมเปิลชาด | ![Warrior](live/maple-warrior.png) | ![Mage](live/maple-mage.png) | ![Archer](live/maple-archer.png) |
| เกล็ดศิลา | ![Warrior](live/slate-warrior.png) | ![Mage](live/slate-mage.png) | ![Archer](live/slate-archer.png) |

เจ้าของรับ [เมเปิลชาด](maple-v2/) และ [เกล็ดศิลา](slate-v1/) แล้ว ภาพด้านบนเป็นโครงเกมจริงบนเซฟแยก ใบหน้าตามตัวละครทดสอบ หมวกและเสื้อผ้าใช้ข้อต่อเดิม รองเท้าคงเดิม เข็มขัดอยู่กับเสื้อ สนับเข่าอยู่กับกางเกง [Archer ถอดซองและฮู้ด](live/bow-only-archer.png) ยังถือธนูได้

## บาลานซ์ที่เลือกใช้ในเบต้า

- ทั้งสองเซ็ตใช้ 22 แบบ รวมของเดิม 6 แบบและของใหม่ 16 แบบ แยกสวมทุกช่องที่ Lv.15 เสื้อกับกางเกงใช้ได้ทุกสาย หมวกและของถือใช้เฉพาะสาย ไอคอนหมวกครีบธารรอบแรกเก็บเป็นต้นแบบเดิม
- คงแต้มหลักของธนูที่เคยรวมงบมือรองไว้ ซองจึงให้ HP และ DEF พร้อมสุ่มออปชันมือรอง แยกจากธนู เกรดขาว 60% เขียว 25% ฟ้า 15% สุ่ม 0/1/2 ออปชันไม่ซ้ำเมื่อดรอป เก็บผลในเซฟ v12
- คงกติกาโบนัสข้ามแมพ ทั้งสองมือในเซ็ตเดียวกันนับเป็นหนึ่งส่วน ส่วนอื่นนับแยก ครบสามส่วนรับทั้งสองขั้น สี่ส่วนไม่เพิ่มขั้นใหม่ ใช้เซ็ตขั้นสูงสุดชุดเดียว หากเสมอกันระหว่างสองชุดนี้ให้เมเปิลชาดก่อน
- เมเปิลชาด สองส่วนดาเมจ +1% สามส่วนเพิ่มโอกาสคริติคอล 0.75 จุดเปอร์เซ็นต์ และความเสียหายต่อโล่ +1.5%
- เกล็ดศิลา สองส่วน HP สูงสุด +18 สามส่วนลดความเสียหายที่รับ 1.25% และเพิ่มความเสียหายต่อโล่ 1.5%
- อัตราในตารางเป็นโอกาสสุดท้ายต่อมอนสเตอร์หนึ่งตัวเมื่อเล่นเดี่ยว รวมทุกสี คงอัตราเดิม 56 แถวตามแหล่งดรอป ของใหม่ลดส่วนที่พลาดทั้งหมด มงกุฎตอไม้ตื่น 0.05% และคทาโคมปากโพรง 0.01% คงเดิม

| เซ็ต | อาชีพ | ชิ้นและไอคอน | ค่าก่อนสุ่ม | ดรอปจาก | โอกาส | ขาย |
|---|---|---|---|---|---:|---:|
| เกล็ดศิลา | Archer | [ฮู้ดพรานเกล็ดศิลา](../../data/Monster/loot/hollowwood-01/sets/hw-slate-hood.png) | VIT +1 · DEX +2 · HP +6 · DEF +1 | ตัวนิ่มเกล็ดหิน | 0.3% | 300 |
| เกล็ดศิลา | Archer | [ธนูขอบศิลา](../../data/Monster/loot/hollowwood-01/sets/hw-slate-bow.png) | AGI +2 · VIT +3 · DEX +4 · ATK +12 | ตัวนิ่มเกล็ดหิน | 0.275% | 400 |
| เกล็ดศิลา | Archer | [ซองลูกธนูเกล็ดผา](../../data/Monster/loot/hollowwood-01/sets/hw-slate-quiver.png) | HP +12 · DEF +2 | ตัวนิ่มเกล็ดหิน | 0.5% | 340 |
| เกล็ดศิลา | Mage | [ตำราเกล็ดศิลา](../../data/Monster/loot/hollowwood-01/review-v2/art/slate-book.png) | VIT +2 · DEX +1 · LUK +1 · MP +21 · DEF +2 | ตัวนิ่มเกล็ดหิน | 0.5% | 340 |
| เกล็ดศิลา | Mage | [หมวกเวทเกล็ดศิลา](../../data/Monster/loot/hollowwood-01/sets/hw-slate-hat.png) | VIT +1 · INT +2 · MP +8 · DEF +1 | ตัวนิ่มเกล็ดหิน | 0.3% | 300 |
| เกล็ดศิลา | Mage | [คทาแกนอำพัน](../../data/Monster/loot/hollowwood-01/sets/hw-slate-staff.png) | VIT +1 · INT +4 · MATK +11 | ตัวนิ่มเกล็ดหิน | 0.275% | 400 |
| เกล็ดศิลา | Warrior | [โล่เกล็ดผาซ้อน](../../data/Monster/loot/hollowwood-01/sets/hw-shale-wall.png) | STR +1 · VIT +3 · DEF +9 | ตัวนิ่มเกล็ดหิน | 0.5% | 340 |
| เกล็ดศิลา | Warrior | [หมวกเกราะเกล็ดผา](../../data/Monster/loot/hollowwood-01/sets/hw-slate-helm.png) | STR +1 · VIT +2 · DEF +3 | ตัวนิ่มเกล็ดหิน | 0.3% | 300 |
| เกล็ดศิลา | Warrior | [ดาบยาวสันศิลา](../../data/Monster/loot/hollowwood-01/sets/hw-slate-saber.png) | STR +3 · VIT +1 · DEX +1 · ATK +12 | ตัวนิ่มเกล็ดหิน | 0.275% | 400 |
| เกล็ดศิลา | ทุกสาย | [เกราะอกเกล็ดผา](../../data/Monster/loot/hollowwood-01/sets/hw-slate-body.png) | VIT +3 · LUK +1 · DEF +2 | ตัวนิ่มเกล็ดหิน | 0.5% | 375 |
| เกล็ดศิลา | ทุกสาย | [กางเกงสนับศิลา](../../data/Monster/loot/hollowwood-01/sets/hw-slate-legs.png) | AGI +1 · VIT +2 · DEF +1 | หนอนขอนไม้ | 0.42% | 275 |
| เมเปิลชาด | Archer | [ธนูรากเมเปิล](../../data/Monster/loot/hollowwood-01/review-v2/art/maple-bow.png) | AGI +3 · VIT +2 · DEX +4 · ATK +12 | เขี้ยวเมเปิล | 0.275% | 400 |
| เมเปิลชาด | Archer | [ฮู้ดพรานเขี้ยวเมเปิล](../../data/Monster/loot/hollowwood-01/sets/hw-maple-hood.png) | AGI +1 · DEX +2 · HP +8 | เขี้ยวเมเปิล | 0.3% | 300 |
| เมเปิลชาด | Archer | [ซองลูกธนูไหมขอน](../../data/Monster/loot/hollowwood-01/sets/hw-maple-quiver.png) | HP +14 · DEF +1 | หนอนขอนไม้ | 0.36% | 340 |
| เมเปิลชาด | Mage | [คทาแก่นเมเปิล](../../data/Monster/loot/hollowwood-01/review-v2/art/maple-staff.png) | INT +4 · DEX +1 · MATK +11 | เขี้ยวเมเปิล | 0.20888% | 400 |
| เมเปิลชาด | Mage | [หมวกเวทหยดเมเปิล](../../data/Monster/loot/hollowwood-01/sets/hw-maple-hat.png) | INT +2 · DEX +1 · MP +10 | เขี้ยวเมเปิล | 0.3% | 300 |
| เมเปิลชาด | Mage | [ตำราใบเมเปิล](../../data/Monster/loot/hollowwood-01/sets/hw-maple-book.png) | INT +2 · DEX +1 · LUK +1 · MP +21 | เขี้ยวเมเปิล | 0.36% | 340 |
| เมเปิลชาด | Warrior | [ดาบเขี้ยวเมเปิล](../../data/Monster/loot/hollowwood-01/art/icons/gear-07.png) | STR +3 · AGI +1 · DEX +1 · ATK +12 | เขี้ยวเมเปิล | 0.275% | 400 |
| เมเปิลชาด | Warrior | [หมวกเกราะยอดเมเปิล](../../data/Monster/loot/hollowwood-01/sets/hw-maple-helm.png) | STR +2 · VIT +1 · DEF +2 | เขี้ยวเมเปิล | 0.3% | 300 |
| เมเปิลชาด | Warrior | [โล่รากเมเปิล](../../data/Monster/loot/hollowwood-01/sets/hw-maple-wall.png) | STR +2 · VIT +2 · DEF +8 | เขี้ยวเมเปิล | 0.36% | 340 |
| เมเปิลชาด | ทุกสาย | [เสื้อคลุมรากชาด](../../data/Monster/loot/hollowwood-01/sets/hw-scarlet-mantle.png) | AGI +1 · VIT +2 · LUK +1 | เขี้ยวเมเปิล | 0.5% | 375 |
| เมเปิลชาด | ทุกสาย | [กางเกงปักใบเมเปิล](../../data/Monster/loot/hollowwood-01/sets/hw-maple-legs.png) | AGI +2 · DEX +1 | หนอนขอนไม้ | 0.42% | 275 |

## การตรวจและส่งต่อ

ตรวจตารางด้วย node tools/sync-hollowwood.mjs --check ในสาขาเกม ใช้ [ต้นฉบับและคำสั่ง Image Gen](../../art/final/hollowwood-sets/) กับ tools/pack-hollowwood-sets.mjs และไอคอนเดิมที่รับแล้ว ใช้ Node 24 พร้อมสวิตช์แมพหกตัวตาม [G7.91](../meadow-class-kit/) ผ่าน npm run typecheck และการทดสอบ 256 ข้อ ไม่มีข้าม
```
node --import tsx --test --test-concurrency=4 packages/server/test/youngleaf/*.test.ts packages/client/test/*look*.test.ts packages/server/test/equipment/*.test.ts packages/client/test/*equip*.test.ts packages/client/test/auto-hands.test.ts packages/server/test/naming/name-room.test.ts packages/server/test/potion/*.test.ts packages/server/test/shop/*.test.ts
```

การตรวจภาพนิ่งเฉพาะเครื่องใช้ node --import tsx tools/hollow-sets-fixture.mts (พอร์ต 2792) และ Vite พอร์ต 5199 จากนั้นใช้ node tools/hollow-sets-qa.cjs พร้อมตำแหน่งบันทึกภาพนอกคลัง ตั้ง UPCLASS_PLAYWRIGHT เป็นตำแหน่ง Playwright หากไม่ได้ติดตั้งในโปรเจกต์ ตรวจภาพทั้งสองชุด เปลี่ยนแยกชิ้น ถอดหมวกและซอง ซิงก์สามหน้าต่างและกลับเข้าห้อง ไม่ทดสอบแอนิเมชันตามที่เจ้าของขอ ทดสอบเพื่อนคนละเครื่องต่อ G17.3

ซ้อมเปิดและถอยกลับด้วยสำเนาเซฟผ่านแล้ว พอร์ต 8096 ว่างก่อนเปิด สำรอง beta-20261220-165458.sqlite แล้วเปิดรุ่น eb217560 บนเบต้าแบบรหัสเชิญ 20 ธ.ค. 2026 โหลด 10 ตัวละครครบ เซฟ v12 แผนที่ 9 แห่ง ตรวจผ่าน HTTPS แบบไม่เข้าเกมและเทียบ index, build-info, JS หลักกับ PNG ทั้ง 22 ไฟล์ตรงกัน รวม 25 ไฟล์

ก่อนเปลี่ยนรุ่นครั้งถัดไปตรวจ /health เทียบกับรุ่นที่เปิดจริง เก็บ C:/upclass-release-cache/hollow-792 ไว้ขณะให้บริการและรุ่นก่อน C:/upclass-release-cache/meadow-791 ไว้สำหรับแผนถอยกลับ หลังมีคนเก็บของใหม่ให้ตรวจความเข้ากันได้ของ 16 รหัสก่อนถอยรุ่น ห้ามทับเซฟผู้เล่นด้วยสำเนาก่อนเปิดโดยพลการ
