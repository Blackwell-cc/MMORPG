# G6.39 · ชุดป่าโพรงไม้ V2

19 ธ.ค. 2026 · Codex · codex/hollowwood-beta · เจ้าของรับภาพทั้งสองชุดแล้ว

[ต้นฉบับ Warrior](../art/final/hollowwood-fit-v2/warrior.png) และ [ต้นฉบับ Mage กับ Archer](../art/final/hollowwood-fit-v2/mage-archer.png) ใช้ภาพ Warrior เป็นต้นทางตัดชิ้น ภาพต้นฉบับที่มีขอบทองตรงรองเท้าเป็นภาพออกแบบเท่านั้น รุ่นเกมใช้รองเท้าเดิมของชุด 03 ไม่มีช่องเท้าใน EQUIP_SLOTS

| ช่อง | รายการ | สิ่งที่ติดไปกับชิ้น |
|---|---|---|
| head | hw-moss-crown มงกุฎตอไม้ตื่น Lv.10 | วงไม้ มอส เห็ดและอัญมณี |
| body | hw-fin-collar เสื้อครีบธารา Lv.10 | คอครีบ เกล็ดไหล่ แขนและเข็มขัด |
| legs | hw-burr-knees กางเกงสนับหนาม Lv.10 | เชือกและสนับเกาลัด |
| body | hw-scarlet-mantle เสื้อคลุมรากชาด Lv.15 | ใบเมเปิล แขนและปมรากไม้ |
| legs | hw-silk-knot กางเกงไหมขอนไม้ Lv.15 | ไหมและแถบผ้าเขียว |

[ภาพจากโค้ดตัวละคร](hollowwood-fit-v2/fitted.png) · [ใส่ทีละชิ้น](hollowwood-fit-v2/separate.png) · [สลับกับชุด 03](hollowwood-fit-v2/mixed.png)

ภาพสวมอยู่ใน packages/client/public/art/hollowwood-fit-v2 แยกจากไอคอนในกระเป๋า โหลดเมื่อต้องวาดของชิ้นนั้น ภาพยึดข้อต่อเดิมใน hollowwood-fit.ts ผ่าน outfit-layers.ts ใช้ร่วมทั้งในแมพและหน้าต่างตัวละคร ไม่มีการแก้ตารางดรอป ไอคอน สเตตัส เซฟ ข้อความหรือกฎอาชีพ

## วิธีตรวจ

- สร้างชิ้นใหม่จากต้นฉบับด้วย node tools/hollowwood-fit.mjs ใช้ Playwright Chromium หรือกำหนด UPCLASS_PLAYWRIGHT เป็น path ของโมดูล Playwright เมื่อต้องการใช้ Edge
- เปิด Vite ของ packages/client ที่ 127.0.0.1 พอร์ต 18202 แล้วรัน node tools/e2e/hollowwood-fit.mjs จากราก ตรวจท่ายืนด้วยตัววาดภาพจริง 3 คลาส × 3 แบบศีรษะ × 4 เสื้อ × 4 กางเกง รวม 144 แบบ ตรวจแถวรองเท้า y=451–522 เท่ากันทุกพิกเซลเมื่อเปลี่ยน 03/10/15 และคงเสื้อเดิม เพราะผ้าคลุม Archer อยู่หลังเท้า
- npm run typecheck และชุดทดสอบที่คัดจาก G6.39 รวม outfit03-lazy ผ่าน 292 ข้อ ตรวจ node tools/sync-hollowwood.mjs --check แล้ว
- ในเกม ใช้ตัวละคร Lv.15 สลับเสื้อกับกางเกงอย่างละชิ้น ถอดมงกุฎ ตรวจภาพตอนเดินและเปิดหน้าตัวละคร ตรวจท่าระหว่างต่อสู้และผู้เล่นอื่นเห็นการสลับใน G18.5 ต่อ รอหัวหน้าตรวจรวม main
