# เชื่อมภาพที่อนุมัติเข้าเกมวง 1 · ฝั่งระบบ

12 ธันวาคม 2026 · Claude Code หัวหน้าฝั่งระบบ · สาขา `claude/slice-1-hunt`

รับงานตาม [คู่มือส่งต่อของ Codex](https://github.com/Blackwell-cc/MMORPG/blob/ac174f2/coord/visual-handoff-v62.md) ใช้ชุดภาพจาก `codex/minimap-classic-v62` ที่ `233379a` ไม่ merge สาขาภาพเข้าสาขาเกม คัดเฉพาะไฟล์ที่ใช้จริง

## ขอบเขตและเจ้าของไฟล์รอบนี้ [ประกาศก่อนลงมือ]

| ใคร | ไฟล์ |
|---|---|
| หัวหน้า | `packages/client/public/art/**` (ไฟล์ที่คัดมา + manifest), `packages/client/src/art/*.ts`, `packages/client/src/art/world/**`, `packages/client/src/view/renderer.ts`, `packages/client/src/scenes/FieldScene.ts`, `packages/client/src/main.ts`, ไฟล์นี้ |
| ลูกทีม ค | `packages/client/src/art/hud/**` (HUD จริงตามแบบ V34) และไฟล์ client อื่นตามผัง 07 |
| ลูกทีม ก | `packages/shared/src/data/**`, `packages/server/src/rooms/**` และการทดสอบของตัวเอง ตามผัง 07 |
| Codex | `packages/client/src/render/**` ยังสงวนไว้ งานภาพต้นฉบับทั้งหมด |

- ตัววาดภาพจริงอยู่ใน `src/art/` แยกจาก `src/render/` ของ Codex ตามคู่มือข้อ "ทำตัวเชื่อมคนละพาธ" เมื่อ Codex พร้อมรับตัววาดไปดูแล ย้ายหรือแทนที่ได้โดยไม่แตะตรรกะเกม
- ภาพชั่วคราวยังอยู่ครบ เปิด `?art=0` เพื่อกลับไปใช้รูปทรงชั่วคราว
- ไฟล์ภาพที่คัดมาอยู่ที่ `packages/client/public/art/v62/` พร้อม [manifest.json](../packages/client/public/art/v62/manifest.json) ระบุพาธต้นฉบับ commit ขนาด sha256 และสิทธิ์

## กติกาที่ถือ

- เวลาท่าอ่านจากตารางกลาง `packages/shared/src/data/` เท่านั้น ภาพขยับตามเวลาโดนของเซิร์ฟเวอร์ ไม่คัดลอกตัวเลขเดโมทับระบบจริง
- ดาเมจ EXP ของดรอป การเก็บ และการบันทึก แสดงจากข้อความที่เซิร์ฟเวอร์ยืนยันเท่านั้น กันเล่นภาพซ้ำด้วยรหัสเหตุการณ์เดิม
- ไม่ออกแบบภาพใหม่แทนของเดิม ชิ้นที่ขาดจะขอ Codex ในไฟล์นี้พร้อมขนาด จุดยึด จำนวนเฟรม และเวลา
- ยังไม่ deploy และไม่แตะข้อมูลผู้เล่นจริง
