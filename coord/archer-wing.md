# ปีกหนุนศร · G5.34 / G5-c46

19 ธ.ค. 2026 · Codex จอง `codex/archer-wing` จาก main 66a5edbd ต่อฐานทดลอง 4c021a81

- เจ้าของยังไม่รับก้าวเก็บแรง เพราะผลยังไม่คุ้มแต้ม ให้พักไว้ก่อน G5.43 คงรหัสและเงื่อนไขตามผังเพื่อทดลองสกิลต่อไปเท่านั้น
- จอง archer.wing, shared/data/archer, growth และ rules/growth สำหรับเงื่อนไขสองท่า, shared/state, server/rooms เฉพาะการยิงและเดินของ Archer, แถบสกิลบัฟและผัง, FieldScene เฉพาะการกด R เดินและยิง, auto-control และ auto-hunt เฉพาะระยะ, renderer, art/world เฉพาะเอฟเฟกต์ Archer, เทสต์, tools/archer-playtest และหลักฐาน previews/archer-wing
- ใช้ attack, learnSkills และ skill_ranks เดิม เพิ่มสถานะเวลาบัฟและระดับใน PlayerState ไม่มีรหัสข้อความ ไอเทม NPC หรือเลขฐานข้อมูลใหม่ ไม่แก้แผนที่โลกและมินิแมป
- ขอบเขตทุ่งใบอ่อนและห้องซ้อมในเครื่อง รอเจ้าของประเมินและ Claude ตรวจรวมแยกจากเบต้า
