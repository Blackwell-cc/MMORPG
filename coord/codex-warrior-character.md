# Codex — เริ่มตัวละคร Warrior สำหรับ MMORPG

วันที่ 8 ธันวาคม 2026 · branch `codex/warrior-character` · ฐาน `ab8b326`

- คำสั่งเจ้าของ: “โอเค งั้นเรามาเริ่มสร้างตัวละครกันก่อนเลย ผมอยากได้ตัวละครที่เคยสร้างก่อนหน้านี้ที่เป็นวอริเออร์”
- ตรวจพบต้นฉบับที่เจ้าของรับแล้ว: `survival-game/art/source/warrior-realign/step03/warrior-proportions-shadow-v3.png`, บันทึกการรับที่ commit `e245befbb33f2e0737de357394af9f89a5fdfd65`
- ขอบเขต: นำเฉพาะภาพแม่แบบ Warrior มาเริ่ม asset ตัวละครของ MMORPG พร้อม provenance, manifest, การตรวจไฟล์และเอกสารยืนยันการเลือก
- ไฟล์รับผิดชอบ: `art/raw/characters/warrior/**`, `art/characters/warrior/**`, `docs/08-warrior-character.md`, ข้อความเลือก Warrior ใน `AGENTS.md`, `CLAUDE.md`, `docs/00-owner-brief.md`, `docs/01-game-vision.md`, `docs/04-lessons-learned.md`, `coord/claude-start-prompt.md` และไฟล์นี้
- ตรวจสาขา `claude/initial-study` แล้ว Claude ใช้ไฟล์ใหม่ชื่อ `docs/06-nightcamp-study.md`, `docs/07-first-slice-proposal.md`, `coord/claude-response.md`; รอบนี้ไม่แก้ไฟล์เหล่านั้นหรือไฟล์สถานะกลาง
- ไม่ย้าย code/rig/animation/ระบบอาชีพของเกมเดิม ไม่แก้ไฟล์ในโปรเจกต์เดิม และไม่ถือว่าภาพรวมชิ้นเดียวเป็นชุดแยกอุปกรณ์หรือแอนิเมชันที่พร้อมใช้งาน

## ผลงานรอบนี้

- นำภาพต้นฉบับมาเป็นแม่แบบใน MMORPG 1 ภาพ โดย SHA256 ตรงกับบันทึกที่เจ้าของรับทุกไบต์
- เปิดดูต้นฉบับและแผ่นตรวจภาพ ตรวจขนาด PNG RGBA 1102×1427 และ alpha จริงด้วย asset_report ผ่าน
- บันทึกการเลือกเฉพาะโปรเจกต์และสิ่งที่ต้องรักษาใน manifest/เอกสาร โดยไม่เลือก engine กล้อง ขนาด runtime หรือระบบอาชีพทั้งหมดแทนเจ้าของ
- ยังไม่มีภาพวาดใหม่ ชิ้นส่วนแยก เฟรมแอนิเมชัน หรือการนำเข้า runtime ในรอบตั้งแม่แบบนี้
