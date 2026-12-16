# UPCLASS Online · เมืองและ NPC

[ทุกหมวด](../../README.md#game-topics) · [งาน G8](../../task-board.md#g8-เมืองและ-npc) · [แผนที่อนุมัติ](../../docs/design/05-plan.md)

ตามรหัส NPC ไปยังจุดยืนและบริการ ภาพผังเมืองบอกแนวทางจัดพื้นที่ ส่วนพิกัดในเกมอยู่ในข้อมูลร่วม

| หัวข้อ | เปิดไฟล์ |
|---|---|
| ผังหลักหมู่บ้านนักผจญภัย G9.24 | [ภาพเส้นทาง](../../previews/village-gates-live/map.jpg) · [พิกัดประตูสี่ทิศ](village-gates.json) · [ภาพและจุดยึด](../../art/final/village-gates-live/manifest.json) · [วิธีตรวจ G9.23](../../coord/visual-handoff-village-live.md) |
| รายชื่อ G8.24 และบท G8.20–25 | [20 ชื่อที่เลือก](cast.md) · [บทเมือง](dialogue.md) · [เควสแรก](first-quest.md) · [ครูนาเดีย](trainer.md) · [เควสรอง](side-stories.md) · [หน้าอ่าน](../../previews/town-dialogue/index.html) · บทยังเป็นร่าง |
| รายชื่อ NPC | [npcs.ts](../../packages/shared/src/data/npcs.ts) · [แผนผังเมือง](../../packages/shared/src/data/town-01.ts) · [ห้องเมือง](../../packages/server/src/town/TownRoom.ts) |
| หน้าต่างเมือง | [town-panels.ts](../../packages/client/src/ui/town-panels.ts) · [ร้านค้า](../../packages/client/src/ui/shop-d2.ts) · [คลัง](../../packages/server/src/items/storage-service.ts) |
| ภาพเมืองและสีหน้า NPC | [scale](../../previews/main-town/village/scale/) · [ชุดเมือง](../../art/final/village-v69/) · [ทดสอบเข้าเมือง](../../tools/e2e/town-entry.mjs) |

เจ้าของรับผัง `town-01` วันที่ 16 ธ.ค. 2026 ไฟล์พิกัดใช้เทียบกับผังเกมในหน่วยพิกเซลโลก จุดกำเนิดอยู่มุมซ้ายบน `arrive` คือจุดที่ผู้เล่นปรากฏเมื่อกลับเข้าหมู่บ้าน เซิร์ฟเวอร์เป็นผู้ตัดสินการเดินทาง เปิดเฉพาะทางเหนือไปทุ่งใบอ่อน อีกสามด้านคง `to: null` จนกว่า G9.12 จะพร้อม ดู [สถานะงาน G9](../../task-board.md#g9-โลกและแมพ)

[ประวัติการแบ่งงาน](history/) · ใช้ตรวจที่มาของงานเก่า ดูสถานะปัจจุบันที่กระดาน G8
