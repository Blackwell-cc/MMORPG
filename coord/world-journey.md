# เดินข้ามแมปจากแผนที่โลกและแก้คลิกทะลุมินิแมป

19 ธ.ค. 2026 · G9.56–57 · ต่อ G9.54–55, G2.11, G10.36 และ G17.21

## การใช้งานในเบต้า

- มินิแมปขวาบนรับเหตุการณ์เมาส์เองทั้งกรอบ คลิกซ้ายเปิด M คลิกขวาไม่สั่งเดิน ปุ่ม + และ − ยังซูมตามเดิม
- แผนที่ย่อย M คลิกขวาที่พื้นเพื่อเดินภายในแมปเดิม เลือกแผนที่โลกแล้วคลิกซ้ายเพื่อดูการ์ด คลิกขวาที่อีกเขตที่เปิดแล้วเพื่อเริ่มเดิน เขตที่ล็อกและแมปที่ยืนอยู่ไม่เริ่มการเดินข้ามแมป
- [แถบปลายทางและปุ่มหยุดเดิน](../previews/world-journey/journey.jpg) ระบุประตูที่กำลังไปและจำนวนประตูทั้งหมด เปิด M ระหว่างเดินจะเห็น[หมุดประตูถัดไป](../previews/world-journey/leg.jpg) กด WASD สั่งเดินใหม่หรือกดหยุดเดินเพื่อยกเลิก ไม่ย้อนการย้ายห้องที่เซิร์ฟเวอร์อนุมัติไปแล้ว
- เดินตามเส้นทางการ์ดโดยใช้จำนวนประตูน้อยสุด ถ้าระยะเท่ากันให้ความสำคัญกับหมู่บ้านก่อน เลือกเฉพาะประตูที่เปิดทั้งสองด้าน เดินด้วย ClickMover ตามพื้นจริง ไม่มีการข้ามไประหว่างฉากด้วยคำสั่งพิเศษ รอตั๋วจากเซิร์ฟเวอร์และเข้าห้องที่คาดไว้ก่อนเดินต่อ หยุดเมื่อเข้าผิดห้อง ติดทาง หมดเวลารอหรือเสียการเชื่อมต่อ ถึงปลายทางแล้วหยุดที่จุดเข้าเขต
- อัปเดตหน้าเกมเป็น [5b4a5ebd](https://github.com/Blackwell-cc/MMORPG/commit/5b4a5ebd) บนเซิร์ฟเวอร์เดิม 9009a577 ตรวจผ่านลิงก์สาธารณะด้วย beta:smoke --no-join และ Chrome ถึงหน้าใส่รหัส ไฟล์เกมและโมดูลแผนที่โหลดผ่าน เก็บไฟล์เก่าไว้ให้แท็บเดิม รีเฟรชเพื่อใช้หน้าเกมใหม่ ทดสอบการเดินบนเซิร์ฟเวอร์แยก ไม่มีการสร้างตัวละครทดสอบในเซฟผู้เล่นจริง

## สำหรับหัวหน้า Claude Code

รอตรวจรวมโค้ดใน [codex/world-journey](https://github.com/Blackwell-cc/MMORPG/tree/codex/world-journey) หากมีโค้ดชุด [G9.55](map-destination.md) แล้วให้ตรวจเฉพาะ 5b4a5ebd เพิ่ม logic/world-journey.ts ต่อเข้ากับ FieldScene, WorldMap, Atlas และ HUD แยกระบบเดินเควสของ G10.36 ที่ยังอยู่อีกสาขา เมื่อรวมให้ใช้คำสั่งนำทางล่าสุดเพียงชุดเดียว ไม่มีการเปลี่ยนข้อมูลบันทึก ข้อความเครือข่าย หรือระบบประตูฝั่งเซิร์ฟเวอร์

## วิธีตรวจบนสาขาเกม

ใช้ Node ตามโปรเจกต์ Chrome และ Playwright ใน previews/npc-motion-v71 หรือตั้ง PLAYWRIGHT_DIR และ CHROME_PATH สคริปต์ play.mjs ใช้พอร์ต 29866 ฐานข้อมูลชั่วคราวและรหัสเชิญทดสอบ

```powershell
foreach ($k in 'HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN') {
  [Environment]::SetEnvironmentVariable("UPCLASS_$k",'1','Process')
}
npm.cmd run typecheck
node --import tsx --test packages/client/test/world-map.test.ts packages/client/test/art-hud.test.ts packages/client/test/minimap-frame.test.ts packages/client/test/town-route.test.ts packages/client/test/click-move.test.ts packages/client/test/walk-marker.test.ts
node --import tsx previews/world-journey/routes.mjs
node --import tsx previews/world-journey/routes.mjs --locked
node --import tsx tools/e2e/patch1-routes.mjs
npm.cmd run build -w @upclass/client
node previews/world-journey/play.mjs
```

- ตรวจชนิดข้อมูลและบิลด์ผ่าน มีคำเตือนเดิมเรื่องขนาด JS หลัก ทดสอบหน่วยผ่าน 55 ข้อ
- ตรวจเส้นทางต้นทางถึงปลายทางทั้ง 72 แบบบน 9 แมป จำลองเดิน 30 เฟรมต่อวินาที 44 เส้นทางจากจุดเข้าไปยังประตูอื่น ตรวจชุดปิดสวิตช์เหลือ 2 แมป ตั๋วผิดประตู ห้องคลาดเคลื่อนและหมดเวลา
- Chrome บนบิลด์เกมผ่านทั้งคลิกซ้าย ขวา และซูมมินิแมป ตำแหน่งคงเดิม คลิกซ้ายบนทวีปเปิดการ์ด คลิกขวาเขตปิดไม่เดิน ยกเลิกด้วยปุ่มและ S แล้วทดสอบทุ่งใบอ่อนผ่าน[หมู่บ้าน](../previews/world-journey/town.jpg) ถึง[ค่ายกระโจม](../previews/world-journey/arrived.jpg) ด้วยคลิกเดียว
