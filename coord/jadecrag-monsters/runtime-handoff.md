# G6.191 · งานเชื่อมหุบเขาศิลาหยกจริง

2 ม.ค. 2027 · Monster Design 2 · codex/jadecrag-runtime จาก main 8beb20dd7

เจ้าของรับภาพมอน สเตตัส/พาสซีฟ ดรอปและเรท V1 ฟิต V3 และสั่งข้าม FX/แอนิเมชันเพิ่มเติม ให้เน้นงานจำเป็นและเชื่อมแมพจริง

จองเฉพาะคีย์ jc-* สำหรับมอน/ไอเทม N-06 และ acc-jade-sky เดิม ไม่จองอาวุธคลาส 2 ซึ่ง G7.196 รับช่วง ไม่เพิ่ม schema/message ใหม่

## ประสาน Monster Design และหัวหน้า

ขณะเริ่มงาน codex/frostglass-live (ba104ac31) จอง shared data/rules, server rooms, client art/atlas และทะเบียนประดับเพื่อเปิด E-05 อยู่ ขอให้หัวหน้าจัดคิวรวมไฟล์กลางของ G6.191 ต่อหลัง E-05 หรือระบุผู้รับช่วงก่อนแตะไฟล์ที่จองร่วมกัน เตรียมข้อมูลและภาพเฉพาะ N-06 ในสาขานี้ก่อน

ระดับ 50–53 เป็นมอนที่เจ้าของรับไว้ ไม่เปิดเพดานตัวละครหรือคลาส 2 จากงานแมพนี้เอง เกราะ Lv.50 ทั้งสามชิ้นมีภาพและข้อมูลพร้อม แต่ต้องผูกสิทธิ์คลาส 2 G5.11/G7.196 ก่อนให้ได้จากเกมจริง อาวุธสามชิ้นยังเป็นงบเรทที่ส่งต่อทีม G7.196

## ข้อมูลและภาพเตรียมเชื่อมเกม (สาขา runtime)

- ข้อมูลจาก V1 ที่เจ้าของรับ: packages/shared/src/data/jadecrag-monsters.ts 6 ชนิด 19 โปรไฟล์/ท่า, เวลาง้างและฮิตสองจังหวะตรงตาราง; jadecrag-gear.ts 21 ชิ้นที่พร้อม (16 ทั่วไป/สมบัติ + 5 ชุด Cleric Lv.45) เกราะ Lv.50 อีก 3 ชิ้นและข้อมูลโบนัสแยกไว้รอสิทธิ์ G5.11 คงงบอาวุธที่ยังไม่ผลิต G7.196
- jadecrag-population.ts ใช้ openGround และกติกาของแมพฟาร์มจากเกม คำนวณตำแหน่ง 216 แห่ง ชนิดละ 36 ครบทุกเลเวล ไม่มีจุดชนหรือทับกัน ตรวจเดินถึงจากจุดเกิด เว้นบ้าน ประตู ผาศิลาหยกและลานบอสเต็มพื้นที่ · [แผนที่จุดเกิดในสาขา](https://github.com/Blackwell-cc/MMORPG/blob/codex/jadecrag-runtime/coord/jadecrag-monsters/runtime-spawn-map.jpg)
- ไฟล์เกม packages/client/public/art/moon-storm/jc-*: 24 ไอคอน WebP โปร่งใส 128×128, 6 sprite มอน, 2 atlas และ 2 ภาพถือ · packages/client/src/art/world/jadecrag-fit.ts ใช้ตัวฟิต V3 ที่รับจริงโดยตัดโค้ดชั่วคราวของเดโมออก
- runtime-client-wiring.cjs เป็น adapter ตรวจส่งต่อรหัสจริงและโมดูลฟิต ในเดโม Vite ไม่แก้ไฟล์กลาง: 128 การจับคู่ Cleric และ 16 การจับคู่คทา/คัมภีร์ Mage บน 4 รูปลักษณ์ ภาพและ lookBits ต่างครบ 144 กรณี · [ผลตรวจในสาขา](https://github.com/Blackwell-cc/MMORPG/blob/codex/jadecrag-runtime/coord/jadecrag-monsters/runtime-fit-checks.json)
- shared typecheck ผ่าน, client typecheck ผ่านด้วย paths ชี้ shared ของ worktree เดียวกัน, node --test packages/shared/test/rules/jadecrag-runtime.test.ts 3 ข้อผ่าน (19 โปรไฟล์, อัตราจริงที่คำนวณตรงข้อเสนอหลังแยกส่วนรอเปิด, 216 จุด) · ตรวจยอดกระดานงาน

## จุดรวมงานที่ต้องต่อคิวกับ Frostglass และหัวหน้า

1. shared moon-storm.ts: ต่อ JADECRAG_TYPES/MOVES/ART เข้าทะเบียนจริง หลังข้อมูล Frostglass; ใช้ arrays ที่สร้างจากโปรไฟล์รายเลเวลโดยตรง เนื่องจากมอน jc-executioner Lv.48–49 และ Lv.50–51 มีตารางต่างกัน ไม่กระจายของ Lv.50 ลงมอน 48–49. moon-storm-gear.ts เพิ่ม JADECRAG_ITEMS/GEAR/ROLES/SETS/FAMILIES ที่พร้อม (ใช้อะแดปเตอร์ client ที่ตรวจแล้วเป็นรายการจุดเชื่อม)
2. wild-crowd.ts ให้ wildCrowdPlans('jadecrag-valley-01') คืน jadecragPopulation() แมพและห้อง JadecragValleyRoom มีแล้ว, เปิดสวิตช์ UPCLASS_JADECRAG_VALLEY เมื่อ head ตรวจครบและ Bell Pines เปิด · เพิ่ม map counts/quest sources ที่ระบบอ่านจริง ตรวจทางเข้ากลับและตำแหน่งเซฟ
3. ทะเบียนเครื่องประดับ G7.193: JADECRAG_ACCESSORY_GROUP มี 19 typeIds และ acc-jade-sky 100 ppm, ใส่ใน ACCESSORY_DROP_GROUPS ผ่านกติกาเดิมให้เป็น spare draw เพียงครั้งเดียว (base loot ไม่รวมแหวนอยู่แล้ว) · ไม่ปรับเกรด/ราคาของแหวนเอง และไม่สร้างรหัสซ้ำ
4. FieldRoom.ts/monsters.ts: ต่อพาสซีฟจาก JADECRAG_SPECIES ตามบรีฟที่รับแล้ว โดยใช้กลไกเซิร์ฟเวอร์เดิมที่มี: jc-fang rush factor 1.35 สูงสุด 750 ms ครั้งแรก หยุดก่อนง้าง/Break; jc-root monsterSlow factor .7 นาน 700 ms หลังฮิต; jc-eye ถอยชนได้ไม่เกิน 60 ก่อนท่าแล้วล็อกแนว; jc-current ใช้ ringPass สำหรับสองฮิตเวลา 700/1350 ms ล็อกเส้นเดิมและเลื่อนเฉียง 45 หลังจบ; jc-executioner กันเฉพาะด้านหน้า 120° ลดดาเมจ 20% นาน 600 ms ขณะมีโล่; jc-rift ล็อกสองแนว ฮิต 800/1500 ms และตัด pending hit เมื่อ BREAK. ต้องตรวจกรณีโดน/ไม่โดน การ์ด หมดเวลา เซฟ และหยุดท่าเมื่อโล่แตกจากเซิร์ฟเวอร์จริง ไม่ทำ FX ใหม่
5. ไคลเอนต์: ต่อ ring art prefix jc-, ใช้ static art ที่ผ่าน, route head/body/legs และ staff/book ตาม runtime-client-wiring.cjs ที่ตรวจแล้ว; เพิ่ม atlas, bag icons, ชื่อ/แหล่งดรอป, set keys ในทะเบียนกลาง; เชื่อม 3 ชิ้น Lv.50 เฉพาะเมื่อมีสิทธิ์คลาส 2 จริง
6. ทดสอบห้องเต็ม 216 จุด, ต่อสู้ทุกชนิด, ดรอป/สวม/ถอด/สลับและเข้าใหม่, 2 ผู้เล่น, ตรวจเซฟและเกรด, สำรองเซฟก่อนเปิด beta จากรุ่นที่ทีมตรวจรวมแล้วและตรวจ HTTPS. ข้อมูล/ภาพพร้อมสำหรับหัวหน้ารวม แต่ยังไม่มีการแก้ central runtime หรือเปิดแมพจากสาขานี้

## 2 ม.ค. 2027 · เจ้าของสั่งปรับการกระจายมอน (ส่งถึงทีม A ก่อนเปิด G6.223)

ทีม A เชื่อม G6.223 ใน claude/jadecrag-live (f623845ff) แล้วและยังปิดสวิตช์ไว้ เจ้าของขอให้มีทั้งฝูง เดี่ยว และกระจายทั่วพื้นที่ ปรับเฉพาะไฟล์ผังมอนของ N-06 ใน codex/jadecrag-runtime ให้ทีม A รับไปประกอบกับไฟล์กลางและเทสต์ของตนก่อนเปิดแมพจริง

เทียบโครงจริงของแมพหุบสนระฆังเก่า (ฝูง 128/287, เดี่ยว 101, คู่ 29), เหมืองเกลียวเหล็ก (131/290, เดี่ยว 99, คู่ 30), สุสานเรือวิญญาณ (111/252, เดี่ยว 89, คู่ 26), แอ่งเกลือหนาว (133/300, เดี่ยว 109, คู่ 29) ใช้ PACK_SHARE 45% แบบเดียวกับ G6.111 / G6.167, planPacks + planLoose, ถนนจากงานแผนที่เดิม, collision, openGround และพื้นที่สงวนเดิม

- รุ่นใหม่ 216 ตัวเท่าเดิม · 25 ฝูง 3–5 ตัวรวม 95 ตัว (44.0%) · เดี่ยว 73 ตัว · คู่ 24 คู่ (48 ตัว) · 6 ชนิด ชนิดละ 36 ครบ 19 โปรไฟล์ คงอัตราดรอปและค่าสู้เดิม
- ฝูงเดินเล่นไม่เกิน 40 หน่วย เดี่ยว/คู่ใช้ looseDef 120 หน่วย ห่างฝูงอื่นแยกตามกติกาเดิม เว้นถนนและทางเข้า ตรวจการเดินถึงและไม่ทับ collision · วางได้ซ้ำผลเดิม
- ไฟล์แทนรุ่นเก่า: packages/shared/src/data/jadecrag-population.ts และ jadecrag-groups.generated.ts, generator coord/jadecrag-monsters/runtime-spawn-groups.mjs, เทสต์ shared/test/rules/jadecrag-runtime.test.ts · [ผังใหม่](https://github.com/Blackwell-cc/MMORPG/blob/codex/jadecrag-runtime/coord/jadecrag-monsters/runtime-spawn-map.jpg)
- ขอหัวหน้า/ทีม A ให้ NATIVE_CROWD ของ Jadecrag ระบุ packed: true หรือส่งสถานะเดียวกันเข้าการคำนวณ packsReturnTogether ใน FieldRoom เพื่อใช้ packsOf และเกิดใหม่พร้อมฝูง 20 วิ ตาม G6.106/G6.156; def.loose ของตัวเดี่ยว/คู่กันไม่ให้กลับพร้อมฝูง · ระยะเชื่อมของแต่ละฝูงไม่เกิน 150 ตาม PACK_RETURN · อย่าเปลี่ยนสวิตช์เปิดจากฝั่งเดโมนี้
- จำลองการสวมชุดที่ผ่านแล้วผ่าน paintCharacter และรหัส jc-seal45-0 ถึง jc-seal45-4 ใช้ lookBits ที่ทีม A แก้ f623845ff แบบ offline adapter · [ชุดเต็มชายหญิงเทียบฐาน](https://github.com/Blackwell-cc/MMORPG/blob/codex/jadecrag-runtime/coord/jadecrag-monsters/runtime-equip-review.png) · [แยกสวมทีละชิ้น](https://github.com/Blackwell-cc/MMORPG/blob/codex/jadecrag-runtime/coord/jadecrag-monsters/runtime-equip-slots.png) · 144 รูปแบบผ่าน ครบ 4 รูปลักษณ์ คลาส 2 Lv.50 ยังล็อกในเกมจริง รูปฟิต V3 ที่รับแล้วเป็นภาพตรวจเท่านั้น

## เจ้าของรับผังฝูงและภาพสวมแล้ว · 2 ม.ค. 2027

เจ้าของตอบผ่านและให้เดินหน้าขั้นถัดไป ขอบเขตคือผังใหม่ 216 ตัว (25 ฝูง, 73 เดี่ยว, 24 คู่) และภาพชุด Lv.45 บนตัววาดเกม 144 แบบที่ส่งล่าสุด คงคำสั่งข้าม FX/งานแอนิเมชันเพิ่ม

- ให้หัวหน้านำ commit 084a84490 (ผังฝูงและภาพสวม) กับ cba9689e4 (โบนัสเซ็ตตามกติกา G7.193 ที่เจ้าของรับ และแก้ชนิดในเทสต์) จาก codex/jadecrag-runtime ไปประกอบกับงาน G6.223 ที่หัวหน้า merge ไว้ใน claude/lead-merge-g1 แล้ว
- ชุดหยก 45 และข้อมูลเกราะ 50 ที่รอเปิด เปลี่ยนขั้น 2/3 เป็น 3/4 ตามกติกาชุดไม่มีเครื่องประดับตรงเซ็ต กลุ่มมือรวมหนึ่งครั้ง คงค่าพลังและเรททุกชิ้น
- ในสาขาเกมจริง NATIVE_CROWD ของ Jadecrag ต้องเข้า packsReturnTogether เพื่อให้ฝูงเกิดใหม่ร่วมกันและ loose เดี่ยว/คู่เกิดใหม่เอง ตรวจห้องจริงก่อนเปิดสวิตช์ ไม่เปิดคลาส 2 หรือปล่อยเกราะ Lv.50 ที่ยังล็อกจากงานนี้

## เจ้าของอนุญาตเปิดแมพจริง · 2 ม.ค. 2027

เจ้าของสั่งทดสอบให้เรียบร้อยแล้วเปิดแมพจริงได้เลย ทีม A/หัวหน้า G6.223 ได้รับอนุญาตให้ลง beta หลังรวมผังฝูง 084a84490 และเซ็ต cba9689e4 ตรวจห้องจริง/ต่อสู้/ดรอป/เซฟ/ค่า packed และสำรองเซฟครบ ตามขั้นตอนอัปเดตในเกมและแจ้งผู้เล่นล่วงหน้า 5 นาที ตรวจ /health และทางเข้าออก N-06 หลังเปิด บันทึกรุ่นใน current-runtime.json และ online-version.md ไม่มีการอนุญาตเปิดคลาส 2/เกราะ Lv.50 เพิ่มในคำสั่งนี้

## ตรวจซ้ำห้องจริงแบบเซฟทดสอบ · Monster Design 2 · 2 ม.ค. 2027

HEAD 9313b0f984eb398e21bc51612e052ece55e98e04 ของทีม A คงเดิมตลอดการตรวจ ผล 26/26 ผ่าน (10.85 วินาที) จาก node --import tsx --test --test-concurrency=1 packages/shared/test/rules/jadecrag-runtime.test.ts packages/server/test/rooms/jadecrag.test.ts packages/server/test/rooms/quest-people.test.ts · ห้องทดสอบเปิดสวิตช์เฉพาะเทสต์ ใช้พอร์ตว่างและเซฟชั่วคราว

216 ตัว, 25 ฝูงกลับพร้อมกัน 20 วิ, เดี่ยว/คู่แยกกลับ, ไม่ทับ collision, ตี/พาสซีฟ/ดรอป/สวม/ถอด/สลับ/เข้าใหม่/สองผู้เล่น, 4 จุดสำรวจและคนเควสต์เข้าถึงได้, เกราะ Lv.50 ยังไม่มีทางตก · พบคำเตือน Colyseus schema buffer overflow แบบเดียวกับงานเปิด G18.151 แต่ทุกกรณีทดสอบผ่าน ขอให้หัวหน้าพิจารณาร่วมตอนตรวจรวม · เหลือ commit cba9689e4 และผลทดสอบชุดรวมของหัวหน้าก่อนเปิดออนไลน์
