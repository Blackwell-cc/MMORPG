# G7.211 · มงกุฎราชันวิญญาณ · ของขวัญเปิด Soul Binder

2 ม.ค. 2027 · Codex · `codex/soul-crown-gift` จาก origin/main 04a5a882a

เจ้าของรับภาพและกำหนดแจกเฉพาะผู้เข้าเกมวันนี้ 21:00 ถึงก่อน 21:30 น. ICT (14:00–14:30 UTC) ขอบคุณผู้ร่วมทดสอบ ฉลอง Soul Binder · แฟชั่นหัว ไม่มีโบนัสสเตตัส · ใช้บัญชีละ 1 ชิ้นจากบันทึก join/reconnect ของเซิร์ฟเวอร์จริง จดหมายถึงตัวละครที่เข้าในช่วงและผูกตัวละครตามแบบของขวัญปีใหม่

จอง `fashion.soul-crown`, `soul-crown-launch-20270102`, `packages/shared/src/fashion.ts`, เพิ่มรหัสผูกตัวที่ `packages/shared/src/data/items.ts`, `packages/client/src/art/world/outfit-layers.ts`, `packages/client/src/logic/warrior-look.ts`, `packages/client/src/art/ui/item-art.ts`, `packages/client/public/art/fashion/soul-crown*`, `tools/soul-crown-gift.mts` และเทสต์ที่เกี่ยวข้อง · G5.243 `codex/soul-binder-launch` กำลังทำอาชีพ เปิดเป้าหมาย 21:30 แยกงานแจก แชมป์ตรวจรวมทั้งสองงาน โดยตอนรวม `items.ts` ให้คงทะเบียน `sb-gear-*` ของทีม และแถว `task-board.md` ของทั้งสองงาน · ไม่แทรกการสลับเซิร์ฟเวอร์พร้อมกัน

เริ่ม 21:00 แล้ว ระบบมีบันทึก `join`/`reconnect` ของจริงตลอดงาน จึงใช้ข้อมูลย้อนหลังจากไฟล์วันดังกล่าวและรวมหลังสิ้นสุดช่วง กำหนดขอบ 21:30 ไม่รวม ไม่มีการแจกผู้ที่ไม่มีหลักฐาน

## ถึงทีม G5.243

- ระบบแฟชั่นส่ง `fashionGear` ที่แทน `head` ด้วย `fashion.soul-crown` เฉพาะเมื่อเปิดแสดงหมวกแฟชั่นแล้ว การวาดร่วมของอาชีพเดิมรองรับด้วย `soulCrownOn()` และ `drawSoulCrown(c)` บนจุดยึดคอเดิม
- โครงเฉพาะ Soul Binder ใน G5.243 ให้กระจาย `gear.head === SOUL_CROWN` ใน `wear.mjs` เป็นตัวเลือกแฟชั่น (เก็บใน cache ต่อชุดด้วย) เมื่อแสดงให้ใช้หัวแบบเปิดและวาด `drawSoulCrown(c)` จาก `art/world/outfit-layers.ts` ใน `joint(c,r.neck,...)` หลังหัว เมื่อซ่อนหรือถอดแฟชั่นให้กลับสภาพอุปกรณ์จริง; อย่าใช้ตำแหน่งลอยอิงจอหรือเปลี่ยนโครงเดิม
- เทสต์ targeted 23/23 ผ่าน รวมสิทธิ์เวลาเริ่มและจบ ข้ามบัญชีซ้ำ รับจดหมายจริง รับซ้ำ สวม/ซ่อนและผูกของ รวมชุดอุปกรณ์เดิมทั้งหมด ภาพ `soul-crown-icon.webp` 256×256 และ `soul-crown.webp` 384×337 มี alpha จริง
- หลัง 21:30 ICT ใช้ `node --import tsx tools/soul-crown-gift.mts --save /srv/upclass/save/game.sqlite --log /srv/upclass/logs/server-2027-01-02.log` ดูจำนวนก่อน ส่งจริงเพิ่ม `--commit` หลังรุ่นที่มีไอเทมเปิดและสำรองเซฟแล้ว · เครื่องมือกันกดซ้ำระดับบัญชีด้วย delivery ID เดิม และปฏิเสธเมื่อยังไม่หมดช่วง
