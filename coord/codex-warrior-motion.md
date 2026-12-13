# Codex — Warrior motion and skill look preview

วันที่ 8 ธันวาคม 2026 · branch `codex/warrior-motion-preview` · ฐาน `dd3515e`

- คำสั่งเจ้าของ: อยากเห็น Warrior เดินและโจมตีมอนในฉากเกม ท่าฟันแอคทีฟและสกิล/แสงสีเข้ากับตัวละคร ขอเพียงตัวอย่างเล็กเพื่อเลือกทิศทางภาพ
- ขอบเขต: สร้างเฟรมเดิน 4 เฟรม ฟัน 4 เฟรม มอนทดสอบ 1 ตัว และฉากทดลองในเครื่องที่มีการเดิน ฟันโดน/พลาด มอนตอบสนองและสกิลตัวอย่าง 1 สกิลให้เทียบ 2 โทนสี
- อัตลักษณ์อ้างอิง: `art/raw/characters/warrior/warrior-visual-anchor-v1.png` ไม่เปลี่ยนตัวละครเป็นคนใหม่
- ไฟล์รับผิดชอบ: `art/raw/characters/warrior/motion-v1/**`, `art/raw/enemies/meadow-slime/**`, `art/final/warrior-preview/**`, `previews/warrior-motion/**`, `docs/09-warrior-motion-preview.md`, เพิ่มบันทึกความคืบหน้าใน `docs/08-warrior-character.md` และไฟล์นี้
- ฉากนี้เป็น art/gameplay feel preview ในเครื่อง แยกจาก `packages/**`, `tests/**`, `tools/**` ที่ Claude เสนอรับ ไม่เลือก engine ของเกมจริง ไม่แก้ status กลาง ไม่ประกาศว่าออนไลน์หรือ deploy
- ตรวจสาขา remote แล้วมีงาน Claude เฉพาะ `claude/initial-study`; ไม่แก้ไฟล์การศึกษาและข้อเสนอของ Claude
- ไม่ผลิตภาพชุดใหญ่ ไม่แก้เกมเก่า และไม่เพิ่มบริการมีค่าใช้จ่าย

## ผลงาน

- ได้ชุด key pose เดิน 4 เฟรม ฟัน 4 เฟรม และสไลม์ 1 ตัว พร้อม standalone HTML ที่เดิน/ตีมอน/ใช้สกิลได้และเทียบ 2 โทนสี
- แยกแสงสี VFX ออกจาก atlas ตัวละคร ให้ระยะและ damage เท่ากันขณะเทียบโทน
- ตรวจภาพและปุ่ม D/J ในเบราว์เซอร์จริง รวมถึงภาพปะทะและแถบ HP ที่เปลี่ยนตาม hit; simulation checks ผ่าน
- อัปเดตเฉพาะสาขานี้ ไม่รวมงานหรือเปลี่ยนสถานะกลางของ Claude, prototype ออนไลน์ หรือ deploy
- การส่งออก PNG ผ่านเครื่องมือถูก URL policy ปฏิเสธ จึงส่งไฟล์ HTML เป็นผลลัพธ์หลัก ไม่พยายามดาวน์โหลดภาพผ่านวิธีอ้อม
