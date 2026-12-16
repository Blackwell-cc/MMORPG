# UPCLASS Online · โลกและแมพ

[ทุกหมวด](../../README.md#game-topics) · [งาน G9](../../task-board.md#g9-โลกและแมพ) · [แผนที่อนุมัติ](../../docs/design/05-plan.md)

[![แผนที่โลกหลักแบ่งเขตด้วยเส้นประ หมุดสีฟ้าอยู่ที่ทุ่งใบอ่อน อีก 35 เขตล็อกไว้](../../previews/world-atlas-patch1/default.png)](../../previews/world-atlas-patch1/default.png)

เริ่มจากรหัสแผนที่ แล้วดูทางเชื่อมกับขอบชนก่อนแก้ฉาก ไฟล์ที่ลงท้ายด้วย generated.ts ให้ตรวจเครื่องมือสร้างก่อนแก้ไข

| หัวข้อ | เปิดไฟล์ |
|---|---|
| ผังสี่ทิศป่าโพรงไม้และประตูทุ่งที่รับแล้ว | [World Map ล่าสุด](../../previews/world-gates-patch1/world.png) · [ผังทุ่ง](../../previews/meadow-gate-study/meadow.jpg) · [ชุดส่งต่อ](../../coord/visual-handoff-meadow-live.md) · G9.27–30 |
| แผนที่โลกหลัก | [ดูภาพ](../../previews/world-atlas-patch1/default.png) · [ค่าเริ่มต้น](default-atlas.json) · [ผัง 37 ช่องและแกนแพตช์แรก 9 ช่อง](../../coord/visual-handoff-world-atlas.md) · G9.14–15 |
| เมืองกลางแพตช์แรก | [หมู่บ้านนักผจญภัย](../Town/) · [พิกัดวงและจุดรับกลับ](../Town/village-gates.json) · [ทางเดินสี่ทิศ](../../previews/village-gates-live/map.jpg) · ผังภายใน G9.24 อิง G9.22 เปิดคู่เมืองกับทุ่งเดิม |
| โลก | [world.ts](../../packages/shared/src/data/world.ts) · [ผังฉาก](../../packages/shared/src/data/maps.ts) · [ทางเชื่อม](../../packages/server/src/world/links.ts) |
| ขอบชน | [collision.ts](../../packages/shared/src/rules/collision.ts) · [แผนที่ผู้เล่น](../../packages/client/src/ui/world-map.ts) · [ทดสอบเดินทาง](../../tools/e2e/map-tour.mjs) |
| ภาพทุ่งใบอ่อน | [meadow-v64](../../art/final/meadow-v64/) · [แผนที่และมินิแมป](../../previews/maps/) · [เมือง](../Town/) |

[ประวัติการแบ่งงาน](history/) · ใช้ตรวจที่มาของงานเก่า ดูสถานะปัจจุบันที่กระดาน G9
