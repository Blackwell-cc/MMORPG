# G5.125 เส้นทางนักธนู สายมังกรและรัตติกาล

30 ธ.ค. 2026 · Codex · codex/archer-dragon-eclipse จาก main · เจ้าของรับภาพที่พรานรัตติกาลยืนถือหน้าไม้สองมือ
ขอบเขต packages/client/public/art/archer-career, ui/archer-career.ts และ .css, ui/portrait-career.ts เฉพาะการพอดีกรอบ, test/warrior-career.cjs และรายการ Archer ใน packages/shared/src/update-news.ts
คง Archer คลาสแรกและป้ายล็อกคลาสถัดไป ไม่เปลี่ยนระบบสวมอาวุธ สกิล NPC ข้อความเครือข่ายหรือข้อมูลบันทึก
การเปิดเบต้าตรวจรุ่นล่าสุดและคิว G9-c24 ก่อนเสมอ

## ผลทดสอบก่อนเปิด

- ภาพที่อนุมัติ Nightstalker ใช้หน้าไม้สองมือ สายมังกรใช้ธนูกระดูกต่อยอดเป็นธนูมังกร สายรัตติกาลใช้หน้าไม้ต่อยอดเป็นหน้าไม้คู่ ภาพคลาส 2–3 เป็นตัวอย่างในผังเท่านั้น
- [หน้าจอ 1366](screens-archer-career/dragon-eclipse.png) และ [หน้าจอ 390](screens-archer-career/dragon-eclipse-mobile.png) ถ่ายจากส่วนผังเกมจริงในชุดทดสอบ ยังไม่ได้ใช้บัญชีผู้เล่นออนไลน์
- ตรวจ TypeScript ฝั่งไคลเอนต์ และ 16 การทดสอบ class-path, class-path-page, update-news ผ่าน ทดสอบ Chrome ด้วย node packages/client/test/warrior-career.cjs ตรวจป้ายล็อก การพอดีกรอบ หน้าเต็ม ย้อนกลับ แต้มสกิล และหน้าจอ 320–2560 พิกเซล
- โค้ด 144f59cf รุ่นทดสอบ 37cb03f1 บนฐาน 724f7a09 รวม Cleric บอสป่าโพรงไม้ และหุบผาธารอรุณ V3 ตาม G5-c85 ซ้อมเปิดและย้อนบนสำเนา 28 ตัวละคร schema 14 ครบ 27 แมพ ผ่านหน้าเข้าสู่ระบบ 11 ข้อทั้งสองรอบ
- คิวเปิดต่อจาก G3.16 ต้องตรวจฐานอีกครั้งก่อนเปิด เก็บงานคนอื่นครบ ไม่มีการเปิดคลาสหรือแก้ข้อมูลเกมเพลย์

## G5.126 ปรับสเกลนักธนู

Codex · codex/archer-scale-match · packages/client/src/ui/archer-career.css และ packages/client/test/warrior-career.cjs · วัดตัวจากศีรษะถึงรองเท้า รักษาภาพที่รับแล้วและขนาดกรอบ

วัดจากยอดผมหรือฮู้ดถึงพื้นรองเท้าในภาพต้นฉบับ Drake Ranger 441, Dragonbane 405, Nightstalker 478 และ Eclipse Hunter 475 พิกเซล จัดสัดส่วนภาพให้ยึดความสูงตัวเท่ากันทั้งสี่ตัว เผื่อปลายธนูจาก Dragonbane และความกว้างหน้าไม้จาก Eclipse Hunter คงกรอบนอกและภาพเดิม

- [ผัง 1366](screens-archer-career/dragon-eclipse.png) · [ผัง 390](screens-archer-career/dragon-eclipse-mobile.png)
- Chrome ผ่านทั้งเข้าจากผังสกิลและหน้า Novice ทดสอบด้วย node packages/client/test/warrior-career.cjs ตรวจทั้งการ์ดและภาพเต็มแต่ละคู่ ต่างกันน้อยกว่า 2 พิกเซลในแต่ละขนาด ตัวอย่างจอ 1280 × 720 ทั้งสี่ตัวสูง 148.6 พิกเซล จอ 390 × 844 สูง 104.9 พิกเซล
- ต่อจาก G5-c88 ให้รวมการแก้ขนาดนี้ก่อนเปิดเบต้า รุ่นนี้ไม่แก้กติกาหรือเซฟ
