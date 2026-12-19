# ทดสอบเส้นทางเควสแรก G2.10 และ G10.47

19 ธ.ค. 2026 · เจ้าของรับสมุด J แล้ว (G10.46) · Codex ทดสอบต่อจาก 35474020 ใน codex/phase1-dialogue บนเครื่องกับเซฟทดสอบแยก
ตรวจออกจากจุดเกิดและกลับจากประตู หา NPC รับเควส ล่า เก็บ ขาย รับรางวัล แล้วตรวจตอนถัดไป ขอบเขต tools/e2e/quest-trip.mjs และเฉพาะส่วนเดินใน packages/client/src/logic/{route,click-move}.ts, scenes/auto-walk.ts กับเทสต์ที่จำเป็นหากพบปัญหา ไม่เปลี่ยนฐานข้อมูล รหัส NPC รายการของ รางวัล ข้อความเครือข่าย หรือเซิร์ฟเวอร์ออนไลน์

G10.48 ยืนยันถึงจุดเก็บแล้วค้างที่ 0/1 ขอบเขตนำส่วนเดินเก็บของ G7.29 จาก main เข้าเฉพาะสาขาทดสอบ packages/client/src/scenes/{FieldScene,auto-walk}, logic/{walk-pickup,auto-hunt,text-th}, art/world/world, placeholder/world, ui/hud-windows และเทสต์ที่เกี่ยวข้อง ตรวจยอดกับเซิร์ฟเวอร์เดิม
