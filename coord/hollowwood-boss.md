# G6.4 · อสูรโพรงไม้บรรพกาล

## สถานะส่งตรวจรวมเกม · G6.4 / G6.114 / G6.115

เจ้าของอนุมัติคอ V4 ที่ 1842560d แล้ว ขอให้หัวหน้าตรวจและรวม codex/guardian-runtime เข้า main พร้อมกันทั้งเซิร์ฟเวอร์และไคลเอนต์ รอบนี้รับ main 87729d27 และผสาน G7.138 แล้ว ยังไม่สลับเซิร์ฟเวอร์จริง

- ตรวจภาพ V4 บนโครง Warrior, Mage, Archer, Assassin หลังรวม ทั้งภาพนิ่งและการวาดขณะเคลื่อนไหว มีด Guardian ดรอปหนึ่งชิ้นและแสดงคู่ตามที่รับไว้ ถ้ามีมีดรอง G7.138 ให้แสดงภาพมีดรองนั้น ไม่สร้างสเตตัสซ้ำ
- รหัสภาพมือหลักแบ่งหน้าเพื่อเว้นบิต Novice และอุปกรณ์ทุ่ง ตรวจคู่มือหลักและมือรอง 65 × 52 แบบพร้อมชุดครบ ไม่เปลี่ยนข้อมูลในเซฟหรือโปรโตคอล
- Cleric ใช้กติกา Mage แล้ว แต่ตัวคลาส G5.122 ยังอยู่นอก main ตรวจ git apply --check ของ [แพตช์โครง](guardian-cleric.patch) กับสาขาทดลองแยกแล้ว
- ตรวจในเครื่องผ่าน 441 กรณี ไม่มีข้าม รวมทดสอบห้องป่าโพรงไม้และการโหลด SQLite หลังปิดเปิดใหม่ รวมทั้ง npm run typecheck, npm run build และ node coord/check-task-board.mjs
- ตรวจซ้ำส่วนหลักด้วย PowerShell จากรากคลัง

```powershell
$env:UPCLASS_HOLLOWWOOD='1'
node --import tsx --test packages/client/test/guardian-look.test.ts packages/server/test/rooms/guardian.test.ts packages/server/test/equipment/assassin-maple.test.ts
```

G17.3 เหลือตรวจหลายบัญชีและเสียงก่อนปล่อยรวม บันไดป่า V1 ไม่ผ่านทั้งสามแบบ · [รับ C จาก V2](../previews/forest-stairs-boss/) · G6.4 Codex ส่ง[ภาพเทียบ Warrior สามขนาดที่นาฬิกาแดด](../previews/forest-stairs-boss/compare.png) รับ 02 ขนาด 300% แล้ว พร้อมสคริปต์เรนเดอร์ใน previews/forest-stairs-boss/ บน codex/guardian-runtime ไม่แตะรหัสเกมหรือข้อมูลผู้เล่น

## G6.4 · คอและปกเสื้อผู้พิทักษ์วงปี รอบ 4

Codex รับต่อใน codex/guardian-runtime แก้เฉพาะส่วนคอของ guardian-cuirass ใน hollowwood-fit.ts พร้อมหลักฐานภาพและการตรวจทุกคลาส อ้างอิงงาน Novice G18.42 ไม่แก้ชุดอื่น อาวุธ ไอเทม หรือข้อมูลผู้เล่น

[เทียบ V3 และ V4](guardian-neck-v4.png) · [V4 เต็มตัว](guardian-v4.png) · [ผลตรวจ](guardian-neck-check.json) · เจ้าของรับ V4 ทั้งห้าอาชีพแล้ว

- ใช้[รอยต่อ Novice ที่ผ่าน](novice-neck-proof/neck-reference.png) และ insetNeck ของชุด 03 เป็นแนวทาง ยกขอบผ้าพันคอขึ้นรอบคอ ใช้จุดคอและอกคนละส่วน ซ่อนช่องด้านหลังและเพิ่มเงาใต้คาง เฉพาะหัว Warrior V8 ที่ใส่เสื้อนี้ตัดขอบสีจากคอเก่าออกใน previews/mage-folio/head.mjs แล้วประกอบใหม่ด้วย node tools/mage-art.mjs
- เทียบกับ a3810f46 ที่ขนาดภาพตัวละคร 388 × 524 ทั้งห้าตัว ต่างเฉพาะกรอบคอกับปกเสื้อ ตรวจ alpha ระหว่างหัน เดินและโจมตีด้วยภาพจาก canvas ในเครื่อง 36 ภาพต่ออาชีพ รวมภาพนิ่ง คลาส Cleric ใช้โครง 4349a5f9 กับแพตช์เดิมของสาขานี้
- ตรวจด้วย node --import tsx --test packages/client/test/guardian-look.test.ts และ npm run typecheck --workspace @upclass/client แล้วดูขอบผ้าพันคอหลังสลับเสื้อ เปิดตัวละคร หันสองด้าน และโจมตี ใช้ขั้นตอนเชื่อม Cleric ด้านล่างเมื่อตรวจโครงทดสอบ
- การตรวจรวมกับ main 3a8a1666 พบส่วนที่ต้องประสานกับโค้ดมีด Assassin และอุปกรณ์ใหม่ของทีม ยังไม่รวมสาขาหรือเปิดออนไลน์

## G6.4 · แก้ภาพสวมใส่รอบ 3

Codex รับต่อใน codex/guardian-runtime ตามคอมเมนต์เจ้าของ ภาพ V2 เป็นเรฟชุดและคทา ภาพชุด 03 และเมเปิลชาดใช้เฉพาะการจับมีดตรง งานเฉพาะ client art/world, ตัวประกอบโครง, แพตช์เชื่อม Cleric และภาพตรวจ ไม่แตะ G7.138 ตารางรางวัล เซฟ หรือเซิร์ฟเวอร์


[ตรวจ V3 บนโครงทั้งห้า](guardian-v3.png) เจ้าของแจ้งให้แก้คอทั้งห้าอาชีพ ดู V4 ด้านบน แยกการรับภาพวาด V2 ออกจากการรับภาพสวมจริง

- ใช้ [แม่แบบ V2](../previews/hollowwood-guardian-fit/lineup-v2.png) เป็นแหล่งภาพสวม รัดเกล้า เกราะสองไหล่ ลำตัวและปลอกแขนแยกจากไอคอน รอยต่อคอลงใต้ผ้าพันคอและปรับตามสีผิว
- Warrior ใช้มือที่จับด้ามดาบจาก V2 ตามข้อมือในเกม โล่บังมือซ้าย Assassin คืนมือหน้าหลังและจังหวะหมุนตามโครงเดิม ใช้มีดสั้นใบตรงเอียงเข้าด้านในตามเรฟชุด 03
- เกราะท่อนแขนทับแขนที่กอดตำรา คทาทรงยาวผูกจุดปล่อยเวทกับลูกแก้ว Mage และ Cleric ใช้ชิ้นเดียวกัน ไม่มีการวาดถุงมือคลาสทับอีกชั้น
- สร้างชิ้นภาพด้วย `node tools/guardian-fit.mjs` โดยตั้ง UPCLASS_PLAYWRIGHT ไปยังแพ็กเกจ Playwright ที่ติดตั้งแล้ว ใช้ Chrome ภาพอยู่ใน packages/client/public/art/guardian/worn การประกอบโครงใช้ `node tools/archer-art.mjs --rig-only` และ `node tools/mage-art.mjs` ตรวจการเคลื่อนไหวผ่าน canvas ในเครื่อง 35 จังหวะต่ออาชีพ ดูภาพยืนครบห้าอาชีพ โครง Cleric ใช้แพตช์ด้านล่าง

## V2 ผ่านแล้ว · G6.4 · สาขา codex/guardian-runtime

[ภาพรอบแรกที่ต้องแก้](guardian-runtime.png) · [ภาพ V2 ที่อนุมัติ](../previews/hollowwood-guardian-fit/lineup-v2.png) · [ข้อมูลไอเทมและสกิล](../packages/shared/src/data/guardian.ts) · [ทดสอบห้องและฐานข้อมูล](../packages/server/test/rooms/guardian.test.ts)

- โค้ด bf8b9f6d ทดสอบร่วมกับ main 5ff455a2 ในเครื่อง ยังไม่เปิดออนไลน์ ใช้ไอคอน PNG ที่แยกจากชุดรางวัลเป็นเลเยอร์ ผูกกับจุดหมุนเดิมบนศีรษะ อก แขน ขาและมือ ภาพจึงต่างจากภาพวาด V2 บางส่วน เช่น ทรงใบมีดและรายละเอียดโล่
- ระดับ 25 รัดเกล้า เสื้อ กางเกง และอาวุธหลักนับครบสี่ชิ้น ลดความเสียหาย 1.25% เมื่อครบสองชิ้น เพิ่มดาเมจ 1.25% ที่สามชิ้น และเพิ่มดาเมจต่อโล่ 2% ที่สี่ชิ้น จี้ช่องประดับ 1 เพิ่มคริติคอล 1.5% แยกต่างหาก
- Warrior ดาบกับโล่ที่สวมบังถุงมือ Archer ธนูกับซองเดิม Assassin ใช้ guardian-dagger มือหลักชิ้นเดียวสร้างภาพมีดเล็กสองข้าง ไม่สร้างของหรือสเตตัสมือรองเพิ่ม แยกจากมีดทั่วไป G7.138
- Mage และ Cleric ใช้ guardian-staff และตำราเดิมร่วมกัน ภาพทดสอบใช้ hw-mossring-book ไม่ต้องสุ่มคทาหรือตำราใหม่แยกคลาส
- เซิร์ฟเวอร์ใช้ปฏิทินย่อย hollowwood ในแถวเดิมของ oakheart_world ไม่เพิ่ม schema และไม่สุ่มชนกับบอสทุ่ง เชื่อมท่า 5 ท่า สัญญาณเตือน รางวัล 12 ชิ้น เกรด ออปชัน เซ็ต ร้านแลกและเซฟ ใช้รหัสไอเทม guardian-* เริ่มใช้พร้อมกันทั้งไคลเอนต์และเซิร์ฟเวอร์ สำรองฐานข้อมูลก่อนปล่อยและอย่าย้อนเซิร์ฟเวอร์เป็นรุ่นที่อ่านไอเทมใหม่ไม่ได้หลังแจกของจริง

### ตรวจซ้ำในเครื่อง

เปิด UPCLASS_HOLLOWWOOD=1 ในกระบวนการทดสอบ จาก root เรียก `node --import tsx --test packages/client/test/guardian-look.test.ts packages/server/test/rooms/guardian.test.ts` แล้ว `npm run typecheck` และ `npm run build` ใช้ SQLite ชั่วคราว ทดสอบการสุ่ม การโจมตี การเก็บของ สวมของ ถอดจี้ เข้าใหม่ แลกและปรุงยา ตรวจแยกช่องทั้งห้าบนโครง ใช้ระดับ 24 และ 25 ทดสอบเงื่อนไขระดับ

### ขอบเขต Cleric และงานต่อ

main ยังไม่มีคลาส Cleric ตรวจโครง G5.122 จาก 4349a5f9 แยกในเครื่อง รวมถึงจุดปล่อยเวทและท่ากอดตำรา [แพตช์](guardian-cleric.patch) เก็บเฉพาะส่วนเชื่อมโครง ไม่รวมซอร์สคลาสที่ทีมยังไม่ปล่อย เมื่อรวมโครงดังกล่าวกับสาขานี้แล้ว ใช้ `git apply --check coord/guardian-cleric.patch` แล้ว `git apply coord/guardian-cleric.patch` และ `node tools/cleric-art.mjs` เพื่อสร้างไฟล์ rig อีกครั้ง ทดสอบทั้งหน้าตัวละครและฉากต่อสู้ แพตช์นี้ไม่เปิดสิทธิ์ทดสอบคลาสใน production

G17.3 ตรวจหลายบัญชีร่วมกัน กรณีได้เครดิตซ้ำ กดออกกลับเข้าระหว่างต่อสู้และตรวจเสียงของบอสในแพตช์รวม ก่อนปล่อยตามคิวทีม

G6.4 รับภาพ V2 แล้ว Codex จอง codex/guardian-runtime สำหรับ guardian-* ใน shared data/rules เซ็ต อุปกรณ์ ดรอป เวิร์กช็อป ฝั่ง client art/world, ui, logic สวมใส่และไอคอน ฝั่ง server rooms บอสป่าและรางวัล ตรวจร่วมกับโครง Cleric G5.122 ใน worktree แยก ไม่แก้สาขา Cleric ไม่เพิ่มข้อความหรือ NPC

Codex จอง codex/hollow-boss-fit-v2 เฉพาะภาพนิ่งแก้โล่ มีดคู่ และเพิ่ม Cleric ใน previews/hollowwood-guardian-fit/ บันทึกนี้และสถานะในกระดาน G6.4 ไม่แก้ไฟล์ทีม G5.122 หรือเกมจริง

เจ้าของรับไอคอน รางวัลและโบนัสแล้ว · Codex จอง codex/hollow-boss-fit-v1 ภาพนิ่งใน previews/hollowwood-guardian-fit/ บันทึกนี้และสถานะในเอกสารบอส รางวัล และกระดาน G6.4 ไม่แตะเกมหรือเซฟ

เจ้าของรับบอร์ด 8 ช่วงแล้ว · Codex จอง G6.4 สาขา codex/hollow-boss-loot-v1 เฉพาะข้อเสนอดรอปและภาพใน previews/hollowwood-loot/ บันทึกนี้กับ task-board.md ยังไม่จองรหัสจริง ไม่เปลี่ยนเซฟหรือเกมออนไลน์

เจ้าของรับแบบ A ขนาด 240% ค่าสู้ ท่า และกติกาเกิดในรอบแรกแล้ว · Codex จอง `codex/hollow-boss-board-v1` เฉพาะบอร์ดใน `previews/hollowwood-boss/` สถานะใน `data/Monster/bosses/hollowwood-01/` เอกสารนี้และแถว G6.4 ยังไม่เปิดบอสในเกม

30 ธ.ค. 2026 · Codex จอง `codex/hollow-boss-design-01` สำหรับข้อเสนอบาลานซ์ใน `data/Monster/bosses/hollowwood-01/` บันทึกนี้ และแถว G6.4 ในกระดานงาน ไม่เปลี่ยนข้อมูลเกม เซฟ หรือระบบออนไลน์

Codex · สาขา `codex/hollow-boss-size-a` · เฉพาะภาพนิ่งใน `data/Monster/bosses/hollowwood-01/` บันทึกนี้และกระดานงาน

เจ้าของเลือก [แบบ A](../data/Monster/bosses/hollowwood-01/approved-A.png) สำหรับป่าโพรงไม้ เก็บ [ภาพแยกพื้นหลังด้วย Image Gen](../data/Monster/bosses/hollowwood-01/boss.png) สำหรับเทียบขนาดแล้ว ยังรอเลือกสัดส่วน ไม่ได้เปิดบอสบนเซิร์ฟเวอร์

![ความสูง 160%, 200% และ 240% ของ Warrior](../data/Monster/bosses/hollowwood-01/compare.png)

### วิธีเทียบ

- ใช้แผนที่ HOLLOWWOOD_01 กับภาพจาก packages/client/public/art/hollowwood รุ่น b0546cbe วาดพื้น เงา และวัตถุตามลำดับความลึก ตอยักษ์ rings อยู่จุด (2500, 1910)
- วาง Warrior ที่ (2500, 2140) และบอสที่ (2780, 2140) ตรวจ isBlocked ผ่านที่รัศมี 22 และ 60 ตามลำดับ รัศมีนี้ใช้ตรวจตำแหน่งภาพเท่านั้น
- ใช้ RigState และ UNIT ของเกม ท่ายืนหันขวา ชุดประจำอาชีพ ดาบและโล่ เทียบกรอบพิกเซลทึบที่ alpha มากกว่า 64 โดยไม่นับเงา Warrior สูง 125.5 หน่วยโลก สัดส่วนบอสที่เสนอ 160%, 200%, 240% เท่ากับ 200.8, 251 และ 301.2 หน่วยโลก
- [ภาพเต็มที่เสนอ 200%](../data/Monster/bosses/hollowwood-01/scene-200.png) ใช้กรอบกล้อง (1840, 1280) ขนาด 1500 × 1000 หน่วย ภาพเทียบด้านบนขยายบริเวณเดียวกันทั้งสามช่อง

### บาลานซ์และบอร์ดท่าที่รับแล้ว

เจ้าของรับ [240% ในภาพ 03](../data/Monster/bosses/hollowwood-01/scene-240.png) และ [สเตตัส สกิล และการสุ่มเกิด](../data/Monster/bosses/hollowwood-01/README.md) แล้ว [บอร์ด 8 ช่วง](../previews/hollowwood-boss/README.md) ใช้จุดสู้ทางขวาของภาพ 160 หน่วยเพื่อให้มีพื้นที่หลบ เจ้าของรับภาพเคลื่อนไหวแล้ว รับ[รางวัล Lv.25](../previews/hollowwood-loot/README.md) แล้ว [ภาพสวมใส่ V2 แก้โล่ มีดคู่ และเพิ่ม Cleric รวม 5 อาชีพ](../previews/hollowwood-guardian-fit/README.md) ผ่านแล้ว การเชื่อมเกมอยู่ในสาขา codex/guardian-runtime

## G6.4 · รับ V4 และต่อบันไดป่า
Codex ใช้ codex/guardian-runtime รวมชุด V4 ที่เจ้าของรับแล้วกับ G7.138 เฉพาะทางเชื่อมอุปกรณ์เดิมของ Guardian ใน packages และทดสอบ ไม่มีเลขฐานข้อมูล ข้อความหรือรหัสใหม่ ส่วนบันไดป่าใช้ previews/forest-stairs-boss เฉพาะภาพให้เลือก

G6.4 · Codex รับต่อบน codex/guardian-runtime ส่ง[ข้อเสนอราชินีและวิธีคำนวณ](../data/Monster/bosses/forest-stairs-01/) สำหรับคำนวณบอสใหม่กับ previews/forest-stairs-boss/README.md และกระดาน เจ้าของรับ C สูง 300% แล้ว เจ้าของรับตัวเลข ท่า และโอกาสเกิดแล้ว ไม่มีการจองไอดีเกม โปรโตคอลหรือฐานข้อมูลใหม่

G6.4 · Codex ส่ง[บอร์ด 10 ช่วงรอตรวจ](../previews/forest-stairs-animation/) บน codex/guardian-runtime ภาพเคลื่อนไหวราชินีห้าท่า เกิด เปลี่ยนเฟสทั้งสอง BREAK และตาย ใช้ข้อมูลเดิม ไม่มีรหัสเกม ฐานข้อมูล หรือโปรโตคอลเพิ่ม ยังไม่เปิดในเกม

## G6.4 ห้องซ้อมราชินี

Codex ทำ [ห้องซ้อมส่วนตัว Warrior ดวลราชินี](../previews/forest-stairs-private/) ใน codex/queen-private-play ใช้ภาพและกฎร่วมแบบอ่านอย่างเดียว ไม่ใช้ฐานข้อมูล รหัสไอเทม หรือข้อความเกมออนไลน์

ตรวจการต่อสู้ใน Chrome และตรวจห้าท่าบนเซิร์ฟเวอร์แยกแล้ว G6.123–124 รอเจ้าของลองก่อนออกแบบของดรอป G7.12 ระบบเกิดหลายคนและงานออนไลน์ G6.21–23 กับ G17.3 ยังแยกอยู่

### ห้องซ้อม V2 (ต่อยอดใน V3)
Codex ทำ codex/queen-pressure-v2 เฉพาะ previews/forest-stairs-private/ และฟังก์ชันวาดใน previews/forest-stairs-animation/motion.js ปรับก้าว ระยะ สีพื้นที่เตือน ดาเมจและแรงกดดันเมื่อรุม ไม่มีการเปลี่ยนกฎออนไลน์หรือประกาศเป็นมาตรฐานกลาง

[วิธีลองและผลตรวจ V2](../previews/forest-stairs-private/README.md) G6.125–129 ใช้ Warrior AI ทดสอบแรงรุมแล้ว ยังต้องตรวจฮีลกับผู้เล่นจริงก่อนเผยแพร่ ใช้ V3 เป็นรุ่นอ้างอิง

### ห้องซ้อม V3
Codex ทำ codex/queen-impact-v3 เฉพาะ previews/forest-stairs-private/ เพื่อใช้เอฟเฟกต์โจมตีของเกม แสดงแนวชาร์จและขอบนุ่ม ไม่แตะโค้ดเกมออนไลน์หรือเซฟ

[วิธีลอง V3](../previews/forest-stairs-private/README.md) G6.130 แสดงฮิตสุดท้ายก่อนกลับเมนู คงบาลานซ์และระยะเวลาของ V2 เจ้าของรับ V3 แล้ว

### G6.4 ราชินี V3 ผ่านแล้ว
Codex ทำ codex/queen-loot-skill ใน skills/upclass-field-boss/ และ previews/forest-stairs-loot/ จัดทำสกิลกลางและข้อเสนอไอเทม prefix fsq- ไม่มีการจองช่องไอเทมจริงหรือเปลี่ยนเซฟ

30 ธ.ค. 2026 เจ้าของให้ใช้ [UPCLASS Field Boss](../skills/upclass-field-boss/SKILL.md) เป็นสกิลกลางอิงห้องซ้อม V3 commit 94826ad6 · [สมุดของดรอปราชินี](../previews/forest-stairs-loot/) G6.131 รับแล้วตามรายละเอียดด้านล่าง ยังไม่แก้เกมออนไลน์

### G6.131 · codex/queen-assassin-hands

เจ้าของรับ [รางวัล 13 ชิ้น](../previews/forest-stairs-loot/) แยกมีดราชินี fsq-dagger มือหลัก และ fsq-dagger-off มือรอง สุ่มอิสระข้างละ 2.5% แลกข้างละ 5 เศษ นับมือหลักเป็นหนึ่งแต้มเซ็ต ตรวจสเตตัสรวมและสมุด 390/1300 แล้ว G6.131 เหลือต่อระบบเกมและเซฟแยกชิ้น ยังไม่เปลี่ยนเกมออนไลน์

### G6.131 · codex/queen-solar-fit

จอง previews/forest-stairs-queen-fit/ สำหรับ [ภาพนิ่งเคียวสุริยันชาด 5 อาชีพ](../previews/forest-stairs-queen-fit/) เจ้าของรับสมดุลมีด G7.139 แล้ว ภาพนี้รอตรวจ ไม่เปลี่ยนเกม ข้อมูลผู้เล่น หรือคิวออนไลน์

### G6.131 · codex/queen-rig-fit

รับภาพนิ่ง V1 แล้ว จองชิ้นภาพ fsq- ใน packages/client/public/art/queen-fit, เครื่องมือตัดภาพใน tools, ห้องลองใน packages/client/playtest และโครงสวมใส่ client เท่านั้น ใช้รหัสตามสมุด ไม่แตะเซิร์ฟเวอร์ เซฟ และตารางดรอปจริง

[ห้องลองเคียวสุริยันชาด](../previews/forest-stairs-queen-fit/rig/) ใช้โครงเกมกับ MapArt ผ่านการตรวจสลับ 25 ช่อง รอเจ้าของตรวจภาพเคลื่อนไหวก่อนต่อข้อมูลจริง G6.131 และ G17.3 แยกจากแพตช์สเตตัส G7.139

G6.135 · codex/queen-rig-fit · Codex แก้เฉพาะแกนคทา fsq-staff และจุดปล่อยเวทใน hollowwood-hands.ts, cleric-art.ts ทดสอบด้วย tools/check-queen-room.mjs และภาพใน previews/forest-stairs-queen-fit/rig/ งานต่อ G6.131 ไม่เปลี่ยนข้อมูลไอเทมหรือเซฟ

G6.131 เจ้าของรับคทา V2 แล้ว Codex จอง codex/queen-rig-fit · บอส forest-stairs-01, fsq-* 13 ชิ้น, shared/กลไกสกิลและสวม, server/FieldRoom, oakheart, ปฏิทิน SQLite, client/ภาพสวมและบอส, ทดสอบและตรวจสถานะปล่อย ไม่เปลี่ยนเซฟผู้เล่นจริงเพื่อทดสอบ
