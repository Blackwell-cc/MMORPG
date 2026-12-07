# ขอบเขตงาน Codex — ปรับบรีฟก่อนเปิดงาน Claude Code

วันที่ 8 ธันวาคม 2026 · branch `codex/project-setup`

- checkout: `C:/Users/Phanu/.codex/worktrees/mmorpg-project/MMORPG`
- งาน: บันทึกคำชี้แจงล่าสุดให้เกมหลักเป็น MMORPG โลกเปิด ล่ามอนและเก็บเลเวล; ดันเจี้ยนเป็น signature ที่พัฒนาช่วงหลัง; เตรียมพรอมป์ต์เริ่มงาน Claude Code ฉบับสมบูรณ์
- ไฟล์ที่รับผิดชอบรอบนี้: `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/00-owner-brief.md`, `docs/01-game-vision.md`, `docs/02-dungeon-contract.md`, `docs/03-roadmap.md`, `docs/05-reference-study.md`, `coord/claude-handoff.md`, `coord/claude-start-prompt.md`, `coord/status.json` และไฟล์บันทึกนี้
- ตรวจ remote/root/branch และไฟล์ค้างก่อนเริ่มแล้ว ไม่มีไฟล์ค้างและยังไม่พบสาขางาน Claude บน remote ขณะตรวจ
- รอบนี้เป็นงานเอกสาร ไม่มีโค้ดเกม ภาพชุดใหญ่ การ deploy หรือการเปลี่ยนสถานะตอบรับแทน Claude
- Claude ใช้ checkout/สาขาของตนเองและบันทึก path ownership ก่อนเริ่มงานร่วมกัน ไม่แก้ checkout Codex นี้โดยตรง

## ผลงานรอบนี้

- ปรับบรีฟ/vision/roadmap และคำเข้าจากทั้งสองเครื่องมือให้เน้นวงจรโลกเปิด ล่ามอน เก็บเลเวล; ดันเจี้ยนอยู่ช่วงหลัง
- เก็บคำชี้แจงล่าสุดพร้อมต้นฉบับคำถอดเสียง แยกการตีความ “Open row” เป็น Open World และคงการตัดสินใจเรื่องเสียของโดยตัวละครยังอยู่
- เพิ่ม `coord/claude-start-prompt.md` เป็นพรอมป์ต์ฉบับสมบูรณ์ และแหล่ง Night Camp ที่ตรวจขอบเขตการเข้าถึงจริงแล้ว
- ตรวจรูปแบบ JSON และ diff แล้ว สถานะ ClaudeACK/เล่นได้/ออนไลน์/deploy ยังเป็น false ไม่ได้เพิ่มโค้ดหรือภาพเกม
