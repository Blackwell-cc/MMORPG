# แผนที่โลกและการ์ดทุ่งใบอ่อนในเบต้า

ปรับ 19 ธ.ค. 2026 · G9.54 และ G17.21 ต่อจาก G9.12–13, G9.53 และ G17.19

## ส่วนที่เปิดแล้ว

- เบต้าใช้สาขา [codex/atlas-live-card](https://github.com/Blackwell-cc/MMORPG/tree/codex/atlas-live-card) หน้าเกม 7e1aae69 เซิร์ฟเวอร์เดิม 9009a577 เปลี่ยนเฉพาะไฟล์หน้าเว็บระหว่างเปิดเกมโดยไม่ตัดการเชื่อมต่อ เก็บไฟล์ชื่อเดิมให้ผู้เล่นที่ยังไม่รีเฟรช มีรหัสเชิญและสำรองเซฟก่อนเปลี่ยนรุ่น ตรวจไฟล์สำรองผ่านแล้ว ลิงก์ Cloudflare ชั่วคราวส่งเฉพาะเจ้าของ เบราว์เซอร์อาจไม่พบตัวตนเดิมเมื่อชื่อเว็บเปลี่ยน
- กด M แล้วเลือกแผนที่โลก จาก[ทั้งทวีป](../previews/atlas-live-card/continent.jpg) ชี้เพื่อดูชื่อและระดับ กดเขตหรือชื่อทางเชื่อมเพื่อเปลี่ยนข้อมูลด้านขวา คงมุมมองทวีปและตำแหน่งผู้เล่นไว้ เช่น [อยู่ทุ่งใบอ่อนแล้วเลือกถ้ำผลึก](../previews/atlas-live-card/inspect-cave.jpg) ปุ่มแผนที่ย่อยด้านบนเปิดเฉพาะพื้นที่ที่ตัวละครอยู่ คลิกเขตล็อกเพื่ออ่านสถานะได้ ไม่มีการย้ายตัวละคร ไม่แตะงานคลิกขวาเดิน G2.11
- หมุดกลมรูปคนที่มินิแมปและ[แผนที่ย่อย](../previews/atlas-live-card/local.jpg) แทนลูกศรที่หันได้แค่สองข้าง แสดงตามพิกัดจริงบนผังที่อยู่เท่านั้น
- [ทุ่งใบอ่อน](../previews/atlas-live-card/ingame.jpg) รายชื่อ รูป ธาตุ ระดับ ดรอปและโอกาสพื้นฐานจากข้อมูลเกม 6 ชนิด 42 แถว แตะไอเทมเพื่อเลือกหรือชี้เพื่อดูชั่วคราว [บอส](../previews/atlas-live-card/boss.jpg) เป็นภาพตัวอย่างตาม G9.53 ยังไม่มีการเกิด การต่อสู้หรือรางวัลบอส รอ G6.4 แมปที่ยังไม่มีมอนใช้ข้อมูลจุดสำคัญ ทางเชื่อมและระดับแนะนำเท่านั้น งานมอนป่ารากอำพันดู G6.19–22
- ทดสอบ URL จริงด้วย beta:smoke --no-join ผ่าน health, หน้าเว็บ, JS, CSS, beta และเปิด Chrome ถึงหน้าใส่รหัส ตรวจ health รุ่นเซิร์ฟเวอร์ 9009a577 และ build-info รุ่นหน้าเกม 7e1aae69และโหลดภาพทวีป ภาพมอนและโมดูลแผนที่ผ่าน ไม่สร้างตัวละครทดสอบในเซฟจริง

## ส่งต่อหัวหน้า Claude Code

รอตรวจและรวมโค้ดเกมใน G9.54 ใช้ [671078f1](https://github.com/Blackwell-cc/MMORPG/commit/671078f1) ต่อด้วย [9009a577](https://github.com/Blackwell-cc/MMORPG/commit/9009a577) และ [7e1aae69](https://github.com/Blackwell-cc/MMORPG/commit/7e1aae69) ตามลำดับ คอมมิตแรกเทียบเท่า a009faa7 ของ G17.19 หากรับรุ่นนั้นแล้วตรวจ diff ก่อนรับเฉพาะสองคอมมิตหลัง ใช้สวิตช์ตรงกันทั้งเซิร์ฟเวอร์กับตอน build ไม่เปลี่ยน schema หรือเพิ่มข้อความเครือข่าย สาขาเอกสาร codex/atlas-info-notes ไม่มีโค้ดเกม

## วิธีตรวจซ้ำบนสาขาโค้ด

ใช้สคริปต์ใน previews/atlas-live-card จาก main หลังอัปเดต 19 ธ.ค. บนโค้ดเกม 7e1aae69 ใช้ Playwright จาก previews/npc-motion-v71 หรือตั้ง PLAYWRIGHT_DIR และ CHROME_PATH ใช้พอร์ตทดสอบ 29557 และ 29866 ปล่อยพอร์ต 8080 ให้เบต้าจริง

```powershell
npm.cmd run typecheck
node --import tsx --test packages/client/test/world-map.test.ts packages/client/test/art-hud.test.ts packages/client/test/minimap-frame.test.ts
node previews/atlas-live-card/check.mjs
node previews/atlas-live-card/check.mjs --locked
foreach ($k in 'HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN') {
  [Environment]::SetEnvironmentVariable("UPCLASS_$k",'1','Process')
}
node --import tsx tools/e2e/patch1-routes.mjs
npm.cmd run build -w @upclass/client
node previews/atlas-live-card/play.mjs
```

ตรวจชนิดข้อมูลและบิลด์ผ่าน มีคำเตือนขนาด JS หลักตาม G9.38 ทดสอบแผนที่และ HUD ผ่าน 25 ข้อ ตรวจ 9 แมป 12 คู่ 44 เส้นทาง ผ่าน Chrome สี่ขนาดรวมจอสัมผัส [แนวตั้ง](../previews/atlas-live-card/detail-390.jpg) และ [แนวนอน](../previews/atlas-live-card/detail-844.jpg) ตรวจกรณีปิดสวิตช์แยกด้วย

ทดสอบบิลด์เกมกับเซฟชั่วคราวและสองรหัสแยกกัน ผู้เล่นสองคนอยู่ร่วมแผนที่ได้ เห็น[หมุดผู้เล่นอีกคน](../previews/atlas-live-card/friends.jpg) ตรงกับจำนวนเพื่อนร่วมแมป ยังไม่ได้ทดสอบเล่นพร้อมกันจากหลายเครือข่ายผ่าน URL จริง
