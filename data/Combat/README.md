# UPCLASS Online · การต่อสู้

[ทุกหมวด](../../README.md#game-topics) · [งาน G3](../../task-board.md#g3-การต่อสู้) · [แผนที่อนุมัติ](../../docs/design/05-plan.md)

เริ่มจากกติกาที่ใช้คำนวณผลโจมตี แล้วเทียบกับเวลาของท่า เอฟเฟกต์บอกผลให้ผู้เล่นเห็น ส่วนเซิร์ฟเวอร์ตัดสินผลจริง

| หัวข้อ | เปิดไฟล์ |
|---|---|
| กติกาต่อสู้ | [combat.ts](../../packages/shared/src/rules/combat.ts) · [พื้นที่โดนโจมตี](../../packages/shared/src/rules/geometry.ts) |
| ข้อมูลท่า | [moves.ts](../../packages/shared/src/data/moves.ts) · [การพุ่ง](../../packages/shared/src/data/dash.ts) · [มานา](../../packages/shared/src/rules/mana.ts) |
| ทดลองโล่แตกและสตัน | [youngleaf-break](../../previews/youngleaf-break/) · [ข้อมูลรายตัว](../Monster/) · [ภาพเอฟเฟกต์](../Visual/) |

## บันทึกการออกแบบ

- [Warrior รอบ 2 · 8 ธันวาคม 2026](10-warrior-combo.md)
- [Warrior โจมตีปกติ](17-warrior-basic-combo.md)
- [Warrior · ภาพและเสียงตอบสนองการต่อสู้ V22](31-warrior-combat-feedback.md)
- [Warrior · ปฏิกิริยาเมื่อโดนโจมตีและโล่แตก V23](32-warrior-guard-break.md)
- [Warrior · รับดาเมจจากสไลม์ V26](35-warrior-receive-hit.md)

[ประวัติการแบ่งงาน](history/) · ใช้ตรวจที่มาของงานเก่า ดูสถานะปัจจุบันที่กระดาน G3
