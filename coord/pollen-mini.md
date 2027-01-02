# G6.230 · บอสรองทุ่งกระดิ่งเกสร

Codex · codex/pollen-mini-concepts · ฐาน main e2b8c43fb · ต่อ G6.226–227 และ G6.47 · ภาพเสนอและเอกสารใน previews/pollen-mini/ กับ coord/pollen-mini.md เท่านั้น ไม่จองรหัสเกม ไอเทม ข้อความ หรือเซฟ

[ภาพเปรียบเทียบ A B C และสกิล](../previews/pollen-mini/README.md) · เปิดดูภาพทั้งสามบนแผ่นเดียวจากซ้ายไปขวา งานภาพเสร็จ เจ้าของเลือก C ดู G6.231 ด้านล่าง

G6.168 ยังเปิดอยู่ [รายงานวงสอง](ring-two-roster/README.md) และข้อมูลมอนสเตอร์ที่ใช้อยู่ระบุ Lv.8–12 ส่วน[ผังวงสอง](ring-two-balance/README.md) กำหนด Lv.35–44 ใช้ข้อมูลรุ่นที่จะปล่อยและวัดกับตัวละครจริงก่อนจัดดาเมจของแบบที่เลือก คงแนวทางบอสรองรายชั่วโมง 2 สกิล สเกลตั้งต้นประมาณ 200% เทียบ Warrior ตรวจพื้นที่หลบจริงและจุดสุ่มหลังเลือกแบบ

รอบภาพ G6.230 ไม่แก้เกม เซฟ หรือสวิตช์เปิดแมพ ไม่มีการเปิดบอสใหม่ออนไลน์

## G6.231 · รับแบบ C คางคกเขี้ยวบัวหลวง

Codex · codex/pollen-lotus-c จาก e116d8aea · จอง pollen-lotus, lotus.* ใน shared/data, server/rooms, JSON oakheart_world ช่อง pollenLotus แยกจาก lotus ของทุ่งใบอ่อน, client/art/world, tools/meadow-mini, tools/pollen-mini และชุดทดสอบ ไม่เพิ่มข้อความหรือไอเทม

### พร้อมให้ทีมรวม G17.3

[คลิปห้องฝึก](../previews/pollen-mini/lotus-play.mp4) · [ชิ้นภาพ](../previews/pollen-mini/lotus-rig.png) · [คำสั่งสร้างภาพ](../previews/pollen-mini/lotus-prompt.txt) · [ค่าการต่อสู้](../packages/shared/src/data/pollen-lotus.ts)

- ธาตุน้ำ ใช้ Lv.12 ตามสนามปัจจุบัน Lv.8–12 เมื่อ G6.168 ปรับเป็น Lv.35–44 ให้วัดดาเมจและปรับรางวัลใหม่ก่อนปล่อยช่วงเลเวลนั้น
- HP 16,200 เกราะ 18 โล่ 1,920 เพิ่ม HP กับโล่ 15% ต่อผู้ร่วมสู้อีกคน สูงสุดที่ 5 คน 25,920 และ 3,072 ตามลำดับ
- ตัวเลขก่อนหักป้องกัน รวมตัวคูณแล้ว ระยะรวมส่วนเพิ่ม 30% แล้ว เขี้ยวงัด 36 ระยะ 156
- แก้มปืนธารา 129 พองแก้มเล็ง 1.48 วินาที พ่นสองแนวห่างกัน 0.6 วินาที ระยะ 520 กว้างรวม 260 โดนซ้อนคิดครั้งเดียว
- บัวถล่มบึง 162 เตือน 1.88 วินาที ลอยตัว 0.52 วินาทีสุดท้าย กระโดดไกลสุด 390 ลงวงรัศมี 143 กับหกกลีบยาว 312 กว้าง 65 ออกนอกวงแล้วหลบระหว่างกลีบได้ เบรกโล่ตัดท่าได้ เซิร์ฟเวอร์ตัดสินการชน
- สุ่มจุดลับ 5 จุด เกิดใหม่ 60 นาทีหลังถูกปราบ บันทึกช่อง pollenLotus เดิมของทุ่งใบอ่อนใช้ lotus แยกกัน ไม่มี migration
- Base EXP 940 Job EXP 470 ก่อนคิดส่วนต่างเลเวล กลุ่มอุปกรณ์มือออกได้ 1 ชิ้นต่อการสุ่ม รวม 24% มือหลัก 4 แบบอย่างละ 4% มือรอง 4 แบบอย่างละ 2% สุ่มแยกเสื้อ 0.5% ของฝูงปลาบ่อ 12%, 30%, 65% และวัตถุดิบ 3 ชิ้น 100% ใช้ไอเทมเดิม

### วิธีตรวจ

หลังติดตั้ง dependencies ที่รากโปรเจกต์ ใช้ PowerShell ตามนี้

```powershell
$env:UPCLASS_HOLLOWWOOD="1"
$env:UPCLASS_WEST_FIELDS="1"
$env:UPCLASS_FOREST_QUEEN="1"
$env:UPCLASS_CARAVAN_CAMP="1"
$env:UPCLASS_WINDMILL="1"
$env:UPCLASS_AMBER_BRIDGE="1"
$env:UPCLASS_THUNDER_PLATEAU="1"
$env:UPCLASS_IRONWHORL_QUARRY="1"
$env:UPCLASS_SPIRIT_WRECK="1"
$env:UPCLASS_CRYSTAL_CAVERN="1"
$env:UPCLASS_AMBER_MINI="1"
$env:UPCLASS_CRYSTAL_MINI="1"
$env:UPCLASS_POLLEN_BELLS="1"
$env:UPCLASS_POLLEN_MINI="1"
npm run typecheck
node --import tsx --test --test-concurrency=2 packages/server/test/rooms/hidden-boss.test.ts packages/server/test/rooms/boss-healer.test.ts packages/server/test/rooms/crystal-geode.test.ts packages/server/test/rooms/pollen-lotus.test.ts packages/client/test/auto-boss.test.ts packages/client/test/item-source-text.test.ts packages/client/test/monster-panel.test.ts packages/client/test/soft-target.test.ts packages/server/test/rooms/boss-control.test.ts packages/server/test/guild/guild-offers-maps.test.ts
node --import tsx --test --test-name-pattern="pollen-lotus|locks the lotus|ทุกแมพที่เปิด" packages/server/test/rooms/boss-stun.test.ts packages/server/test/rooms/boss-auto.test.ts packages/server/test/rooms/boss-stray.test.ts
node --import tsx tools/pollen-mini/server.mts
```

เปิด http://127.0.0.1:5414/ ห้องฝึกใช้แผนที่และระบบต่อสู้จริง แยกจากผู้เล่นและเซฟออนไลน์ ปิดมอนสเตอร์ธรรมดา คลิกซ้ายที่ตัวบอส ลองยืนรับสองท่าต่อกันแล้วเริ่มใหม่ รอบสองเดินเฉียงออกจากวงกลางไปอยู่ช่องระหว่างกลีบ

ผลในเครื่องบนฐาน e116d8aea ผ่าน typecheck และชุดทดสอบที่ระบุ 149 + 34 ข้อ ทดสอบห้องฝึกใน Chrome ตัวละคร Warrior Lv.12 โดนสายน้ำ HP จาก 236 เหลือ 129 ยืนรับท่าถัดไปล้ม หลบระหว่างกลีบได้ในรอบสอง ตรวจบันเดิล Vite โดยไม่คัดลอก public ทั้งชุด

สนามจริงต้องเปิด UPCLASS_HOLLOWWOOD, UPCLASS_WEST_FIELDS และ UPCLASS_POLLEN_BELLS ทั้งไคลเอนต์และเซิร์ฟเวอร์ ตั้ง UPCLASS_POLLEN_MINI=0 ทั้งสองฝั่งเพื่อปิดเฉพาะบอสรอง ห้ามเปิด UPCLASS_LOTUS_TRIAL ในเกมออนไลน์ รอทีมตรวจชุดรวมและปล่อยพร้อมกันใน G17.3
