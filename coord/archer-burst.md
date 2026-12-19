# Archer · เพลิงส่งท้าย

20 ธ.ค. 2026 · Codex · `codex/archer-burst` จาก main a00eb1ea รวมงาน Archer 00a79d46 ในสาขานี้

- G5-c58 → G5.57 เจ้าของรับเชื้อใต้เถ้า ขอให้มอนล้มแล้วระเบิดใส่ตัวข้างเคียง พร้อมเอฟเฟกต์และทดลองในทุ่ง
- จองเฉพาะ Archer ใน shared/data/archer, state, protocol, server/rooms/{FieldRoom,state}, client/logic/{archer-skills,hotbar-items}, ui/archer-skill-board, FieldScene, view/renderer, art/hud/{art-hud,assets}, art/world/{world,archer-art,archer-fire,archer-burst}, การทดสอบและเครื่องมือ Archer, previews/archer-burst ใช้ archer.burst ในแต้มเดิม เพิ่มข้อมูลชั่วคราวผู้เล่นและผล hit ไม่มีเลขเซฟ ข้อความ NPC หรือไอเทมใหม่
- G5.58 พบข้อความเป้าหมายถูกบังขณะทดสอบยิงปิดฉาก จองการปล่อยล็อกและแจ้งเตือนเป้า Archer ใน FieldScene เฉพาะคำขอตามหลังมอนที่ล้ม
