# UPCLASS Online · เข้าเกมและบัญชี

[ทุกหมวด](../../README.md#game-topics) · [งาน G1](../../task-board.md#g1-เข้าเกมและบัญชี) · [แผนที่อนุมัติ](../../docs/design/05-plan.md)

ตรวจว่าผู้เล่นเข้าห้องได้ที่ฝั่งผู้เล่นก่อน แล้วตามไปดูข้อมูลที่เซิร์ฟเวอร์บันทึกไว้ การเข้าห้องทดสอบกับบัญชีผู้เล่นจริงเป็นงานแยกกัน

| หัวข้อ | เปิดไฟล์ |
|---|---|
| เข้าห้อง | [join.ts](../../packages/client/src/logic/join.ts) · [เวลารอ](../../packages/client/src/logic/join-timeout.ts) |
| โครงข้อมูลบันทึก | [schema.ts](../../packages/server/src/persistence/schema.ts) · [อ่านและเขียนข้อมูล](../../packages/server/src/persistence/sqlite-backend.ts) |
| แผนเทคโนโลยี | [06-tech-check.md](../../docs/design/06-tech-check.md) · [ตั้งค่าเซิร์ฟเวอร์](../Server/) |
