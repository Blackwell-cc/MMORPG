# UPCLASS Online · เมืองและ NPC

[ทุกหมวด](../../README.md#game-topics) · [งาน G8](../../task-board.md#g8-เมืองและ-npc) · [แผนที่อนุมัติ](../../docs/design/05-plan.md)

ตามรหัส NPC ไปยังจุดยืนและบริการ ภาพผังเมืองบอกแนวทางจัดพื้นที่ ส่วนพิกัดในเกมอยู่ในข้อมูลร่วม

| หัวข้อ | เปิดไฟล์ |
|---|---|
| ชื่อและบทพูด G8.20 | [ต้นฉบับและลำดับบท](dialogue.md) · [หน้าอ่านในเครื่อง](../../previews/town-dialogue/index.html) · ร่างให้เจ้าของเลือก ยังไม่ใช้ในเกม |
| รายชื่อ NPC | [npcs.ts](../../packages/shared/src/data/npcs.ts) · [แผนผังเมือง](../../packages/shared/src/data/town-01.ts) · [ห้องเมือง](../../packages/server/src/town/TownRoom.ts) |
| หน้าต่างเมือง | [town-panels.ts](../../packages/client/src/ui/town-panels.ts) · [ร้านค้า](../../packages/client/src/ui/shop-d2.ts) · [คลัง](../../packages/server/src/items/storage-service.ts) |
| ภาพเมืองและสีหน้า NPC | [scale](../../previews/main-town/village/scale/) · [ชุดเมือง](../../art/final/village-v69/) · [ทดสอบเข้าเมือง](../../tools/e2e/town-entry.mjs) |

[ประวัติการแบ่งงาน](history/) · ใช้ตรวจที่มาของงานเก่า ดูสถานะปัจจุบันที่กระดาน G8
