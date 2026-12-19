# Archer · ศรตีตราวงเล็กและฝนศรสีชาด

19 ธ.ค. 2026 · Codex · `codex/archer-rain` จาก main 12dfc19d ต่องาน b9ff6acc

- เจ้าของขอ G5-c52 ศรตีตราโดนเฉพาะมอนติดกัน 3–4 ตัว ลดรัศมีราว 50–80% และปรับความแรงให้เหมาะกับสกิลแรก
- ขั้นถัดไป G5-c53 ตามผังสายไฟคือฝนศรสีชาด ปลดที่ศรตีตรา Lv.2 ตก 2 ระลอก ณ จุดเล็งตอนปล่อย สูงสุด 4 ตัว ตัวเลขสมดุลรอลอง
- จอง G5.34 G5.47 G5.50–51 เฉพาะ Archer ใน shared/data/archer และ protocol, server/rooms/FieldRoom, client/FieldScene, archer-skills, hotbar-items, ผัง K, art/hud, art/world/archer-art, archer-fire และภาพฝนศร, tests และ tools ทดลอง ใช้ `archer.rain` ในข้อมูลแต้มเดิม เพิ่มฟิลด์ rain ในเหตุการณ์ mageBolt เดิม ไม่มีรุ่นเซฟ NPC หรือไอเทมใหม่
