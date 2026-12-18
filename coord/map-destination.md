# G9.55 หมุดปลายทางบนแผนที่ M

19 ธ.ค. 2026 · ใช้กับ G2.11, G2.10, G9.54 และเบต้า G17.21

## ใช้งาน

กด M แล้วคลิกขวาบนผังแมปที่ตัวละครอยู่เพื่อเดินเอง ปิดแผนที่แล้วเดินต่อได้ เปิดซ้ำเห็นจุดหมายเดิม เปลี่ยนเป้าด้วยคลิกขวาใหม่ ยกเลิกด้วย WASD เมื่อหยุดหรือถึงปลายทางหมุดหาย หน้าแผนที่โลกยังเลือกดูการ์ดอย่างเดียว การเดินเชื่อมหลายแมปรอ G10.20

- [รูปดาว](../previews/map-destination/direct.jpg) อยู่ช่องเดียวกับที่คลิก ส่วน[ลูกศรโค้ง](../previews/map-destination/adjusted.jpg) บอกว่าเลื่อนไปตำแหน่งใกล้เคียงที่เดินได้ ผลเดียวกับแสง V96.4
- [ต้นฉบับและ SHA-256](../art/final/map-destination/manifest.json) SVG ขนาด 48×48 จุดอ้างอิงกลางล่าง ภาพบนจอ 24–32 px แสดงวงแสงที่ปลายหมุด ไม่มีเส้นทับป้ายบนแผนที่
- เบต้าเปลี่ยนหน้าเกมเป็น 55224a6a ใช้เซิร์ฟเวอร์ 9009a577 เดิม ไม่มีการย้ายข้อมูลเซฟหรือเปลี่ยนข้อความเครือข่าย ตรวจ health หน้าเว็บ รหัสเชิญ และไฟล์ JS ผ่านลิงก์จริงด้วย smoke --no-join และ Chrome หน้าใส่รหัส การเดินทดสอบบนเซิร์ฟเวอร์แยก

## ส่งต่อหัวหน้าสำหรับตรวจรวมเกม

สาขา [codex/map-destination](https://github.com/Blackwell-cc/MMORPG/tree/codex/map-destination) จาก main 1396f4d7 ใช้ G9.54 ที่ 7e1aae69 และโค้ด G2.11 ต้นทางจาก claude/map-click-walk ที่ 4c2abd13, 84539b7b โดยไม่เปลี่ยนสาขาต้นทาง หากมีทั้งสองงานแล้วให้รับเฉพาะ [55224a6a](https://github.com/Blackwell-cc/MMORPG/commit/55224a6a) เชื่อมภาพหมุดใน ui/world-map.ts และส่งผลเดิมของ walkMarks.click จาก FieldScene.ts รวมรูปใน packages/client/src/art/ui/map-destination เทียบกับ art/final/map-destination ได้ด้วย SHA-256 สถานะ G2.11 ให้หัวหน้าตรวจและปิดงาน

## ตรวจซ้ำบนสาขาเกม

ใช้ Node ตามโปรเจกต์ Chrome และ Playwright จาก previews/npc-motion-v71 หรือกำหนด CHROME_PATH และ PLAYWRIGHT_DIR ทดสอบพอร์ต 29558, 29667 และ 29866 กับฐานข้อมูลชั่วคราว

```powershell
foreach ($k in 'HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN') {
  [Environment]::SetEnvironmentVariable("UPCLASS_$k",'1','Process')
}
npm.cmd run typecheck
node --import tsx --test packages/client/test/world-map.test.ts packages/client/test/town-route.test.ts packages/client/test/click-move.test.ts packages/client/test/walk-marker.test.ts
node previews/map-destination/two.mjs
npm.cmd run build -w @upclass/client
node previews/map-destination/play.mjs
```

ตรวจชนิดข้อมูลและบิลด์ผ่าน มีคำเตือน JS หลักขนาดใหญ่เดิม ทดสอบหน่วยผ่าน 35 ข้อ ทดสอบสองหน้าต่างด้วย two-players.mjs --only mapwalk ผ่านข้อ 1 และ 20a–c คลิกครั้งเดียวออกหนึ่งคำสั่ง หมุดตรงจุดสิ้นสุดเส้นทาง ผู้เล่นอีกคนเห็นตำแหน่งตรงเซิร์ฟเวอร์ ปิด Esc แล้วเดินต่อจนถึง กด S แล้วหยุด หมุดหาย ตรวจบิลด์เบต้าด้วย play.mjs เพิ่มกรณีคลิกซ้าย เปิด M ซ้ำ เป้าหมายริมลำธาร และคลิกขวาที่ทวีป
