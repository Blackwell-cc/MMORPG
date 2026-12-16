# G4.15 · เงื่อนไขเรียนสกิล Warrior

Codex · codex/g415-v47-conditions จาก main 2b96605 · เฉพาะ previews/skills/design/work และ outputs/g415-* รักษาภาพ V47 ที่อนุมัติไว้ ไม่แก้เกม ฐานข้อมูล หรือผลต่อสู้ G4.14 ในรอบดูภาพ

## รอตรวจแบบ

- เลือกใช้ผัง V47 B เต็มพื้นที่ เงื่อนไขแสดงเฉพาะไอคอน ชื่อ ระดับที่ต้องมี และช่องติ๊ก ไม่มีข้อความปลดล็อกสกิลต่อไป
- [ยังขาดดาบกวาด Lv.3](../previews/skills/design/outputs/g415-partial.png) · [ครบแล้ว](../previews/skills/design/outputs/g415-ready.png) · ข้อมูลตัวอย่าง V47 ใช้แสดงหน้าตาเท่านั้น
- หลังรับภาพ ค่อยปรับ UI G4.13 ตามข้อมูลสกิลที่มีจริง รักษาการวางแผนและยืนยัน G4.12 ตรวจแผน ล้างแผน และระดับที่เซิร์ฟเวอร์ยืนยัน
- สร้างภาพซ้ำด้วย Node.js และ Playwright บน Chrome โดยรัน `node previews/skills/design/work/art47.cjs --conditions` ตรวจ 16 ช่องไม่ซ้อน กรอบไม่ล้น และช่องติ๊ก 1 กับ 2 ช่อง

เจ้าของรับแบบแล้ว · Codex จอง G4.15 ทำผัง 16 ช่องในเกม packages/client/src/ui/skill-window.ts และ logic/skill-*, art ไอคอน, packages/shared/src/data/growth.ts เฉพาะข้อมูลสกิลเพิ่มเติม, tests และ previews/g411-live/review.cjs · ไม่เปลี่ยนฐานข้อมูลหรือชื่อข้อความ

เจ้าของอนุญาตให้ต่อ G5.4 โดยรักษาของเดิม เปิดผลจริง 16 สกิล · จอง G5.17 กับ G4.15, shared/data/moves, warrior, rules, server/rooms/FieldRoom และส่วนต่อสู้, client ตัวแสดงท่าและ hotbar, tests · ใช้รหัส warrior.edge storm quake heart valor ไม่แก้สคริปต์เริ่มเกม G18.10
