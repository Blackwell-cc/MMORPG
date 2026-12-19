# Archer · เชื้อใต้เถ้า

19 ธ.ค. 2026 · Codex · `codex/archer-ember` เริ่มจาก main 897c4be6 รับงานเดิม fc12540d

- G5-c57 → G5.55 เจ้าของรับ G5.53–54 ขอพาสซีฟเชื้อใต้เถ้าและเอฟเฟกต์เมื่อทำงาน ทดลองในทุ่ง
- จองเฉพาะ Archer ใน shared/data/archer, protocol, server/rooms/FieldRoom, client/logic/archer-skills, ui/archer-skill-board, FieldScene, view/renderer, art/world/{world,archer-fire,archer-art}, tests, tools ทดสอบ Archer และ previews/archer-ember ใช้ `archer.ember` ในแต้มเดิม เพิ่มผลใน hit ไม่เพิ่มรุ่นเซฟ ข้อความใหม่ NPC หรือไอเทม
- G5.56 พบเมื่อทดสอบหลังศรตีตราโดน มีกระสุนปกติอยู่ในคิวแล้วและเฟรมถัดไปช้า ทำให้คำสั่งฝนศรหาย จองเฉพาะคิวไฟใน FieldScene กับเครื่องมือทดสอบเดิม
