# G9.49 แยกองค์ประกอบหกแมปตามวิธีของทุ่งใบอ่อน

เจ้าของกำหนดให้แยกชิ้นและเดินได้จริง ทีม Codex ทำภาพและข้อมูลใน codex/six-fields-art ทดสอบโค้ดใน codex/six-fields-game ด้วยเซฟชั่วคราวในเครื่อง งาน G9.50 รอหัวหน้า Claude Code ตรวจรวมหลัง [G9.48](crystal-cavern.md) สถานะการเปิดห้องจริงยังคงเดิม

| แมปและภาพรวม | ขนาดโลก | แผ่นพื้น | ตำแหน่งวัตถุ | หลักฐาน |
|---|---:|---:|---:|---|
| [บันไดป่า](../previews/six-fields/forest-stairs-01.jpg) | 6208 × 3492 | 35 | 562 | [ผัง](../art/final/six-fields/forest-stairs-01/layout.json) · [ในเกม](../previews/six-fields/evidence/forest-stairs-01-play.jpg) · [แผนที่](../previews/six-fields/evidence/forest-stairs-01-map.jpg) · [ถอดชิ้น](../previews/six-fields/evidence/layers/forest-stairs-01.jpg) |
| [หอคอย](../previews/six-fields/watchtower-01.jpg) | 4800 × 2700 | 20 | 564 | [ผัง](../art/final/six-fields/watchtower-01/layout.json) · [ในเกม](../previews/six-fields/evidence/watchtower-01-play.jpg) · [แผนที่](../previews/six-fields/evidence/watchtower-01-map.jpg) · [ถอดชิ้น](../previews/six-fields/evidence/layers/watchtower-01.jpg) |
| [ค่ายกระโจม](../previews/six-fields/caravan-camp-01.jpg) | 8208 × 4617 | 63 | 586 | [ผัง](../art/final/six-fields/caravan-camp-01/layout.json) · [ในเกม](../previews/six-fields/evidence/caravan-camp-01-play.jpg) · [แผนที่](../previews/six-fields/evidence/caravan-camp-01-map.jpg) · [ถอดชิ้น](../previews/six-fields/evidence/layers/caravan-camp-01.jpg) |
| [กังหันกลางผา](../previews/six-fields/windmill-bluff-01.jpg) | 5136 × 2889 | 30 | 570 | [ผัง](../art/final/six-fields/windmill-bluff-01/layout.json) · [ในเกม](../previews/six-fields/evidence/windmill-bluff-01-play.jpg) · [แผนที่](../previews/six-fields/evidence/windmill-bluff-01-map.jpg) · [ถอดชิ้น](../previews/six-fields/evidence/layers/windmill-bluff-01.jpg) |
| [ป่ารากอำพัน](../previews/six-fields/amber-root-01.jpg) | 8416 × 4734 | 63 | 590 | [ผัง](../art/final/six-fields/amber-root-01/layout.json) · [ในเกม](../previews/six-fields/evidence/amber-root-01-play.jpg) · [แผนที่](../previews/six-fields/evidence/amber-root-01-map.jpg) · [ถอดชิ้น](../previews/six-fields/evidence/layers/amber-root-01.jpg) |
| [ถ้ำผลึก](../previews/six-fields/crystal-cavern-01.jpg) | 5616 × 3159 | 30 | 384 | [ผัง](../art/final/six-fields/crystal-cavern-01/layout.json) · [ในเกม](../previews/six-fields/evidence/crystal-cavern-01-play.jpg) · [แผนที่](../previews/six-fields/evidence/crystal-cavern-01-map.jpg) · [ถอดชิ้น](../previews/six-fields/evidence/layers/crystal-cavern-01.jpg) |

ภาพถอดชิ้นจาก MapArt เรียงซ้ายไปขวาเป็นภาพปกติ ภาพเมื่อลบวัตถุเด่น และภาพเมื่อจำลองจุดยืนหลังวัตถุเพื่อดูการลดความทึบ ใช้ตำแหน่งเดียวกันทั้งสามภาพ ตัวตรวจยืนยันว่าเท้าที่เคยชนผ่านได้เมื่อถอดชิ้น ดู [ภาพจากการเล่นและผ่านประตู](../previews/six-fields/evidence/) เพิ่มเติม

## รับโค้ดเกม G9.50

ใช้สาขารวมที่มี main ล่าสุดและชุดประตูถึง G9.48 (0b589577 หรือโค้ดที่เทียบเท่า) รับเฉพาะสองคอมมิตตามลำดับ [โค้ดและไฟล์เกม](https://github.com/Blackwell-cc/MMORPG/commit/08d72a5256c64f343a043d201f90822a413a33c6) กับ [ขอบแผ่นพื้นตอนซูม](https://github.com/Blackwell-cc/MMORPG/commit/9d48541f5c2a3a0fee4ecd12a9d3b4df5f81401f) เพื่อคงกระดานงานของ main ตรวจซ้ำหลังผนวกการเปลี่ยนแปลงสาขาหลักรอบล่าสุดด้วย

```sh
git fetch origin main codex/six-fields-game
git cherry-pick 08d72a5256c64f343a043d201f90822a413a33c6 9d48541f5c2a3a0fee4ecd12a9d3b4df5f81401f
```

- ใช้สวิตช์เดิมฝั่งเซิร์ฟเวอร์และตอนเปิด Vite หรือ build ไคลเอนต์ ตั้ง UPCLASS_HOLLOWWOOD, UPCLASS_WEST_FIELDS, UPCLASS_CARAVAN_CAMP, UPCLASS_WINDMILL, UPCLASS_AMBER_BRIDGE และ UPCLASS_CRYSTAL_CAVERN เป็น 1 เฉพาะสภาพแวดล้อมทดสอบที่ต้องการเปิดครบ
- ทั้งหกผังใช้ `paintedInGround: false` โหลดพื้นใกล้กล้อง มี floor.webp เป็นพื้นชั่วคราวระหว่างโหลด ส่วน map.webp ใช้ในแผนที่ วาดของตกแต่งติดพื้นและวัตถุตามความลึกแยกกัน ชิ้นที่บังตัวละครจางลง ใบกังหันแยกแกนหมุนและเคารพการลดการเคลื่อนไหว
- [ต้นฉบับ](../art/final/six-fields/sources/) แผ่น 0–5 ตามลำดับตาราง แผ่น 6 วัสดุพื้น แผ่น 7–8 ชิ้นย่อยและภูมิประเทศ ใช้ร่วมกับชิ้นจาก amber-root-v103 และผังเดิมตาม [common.mjs](../previews/six-fields/common.mjs) มี [ภาพโปร่งใส](../art/final/six-fields/props/) ใช้จริง 88 ไฟล์วาง 3,256 ตำแหน่ง พื้น 241 แผ่น ขนาดภาพสองเท่าของพื้นที่โลก
- สร้างพื้น ทางเดิน และชิ้นใหม่อิงตำแหน่งในแบบที่รับแล้ว สีและรายละเอียดจึงต่างจากภาพเดิมได้ บางชิ้นรวมส่วนที่ติดกัน เช่น บ่อน้ำกับน้ำตกเล็ก หรือกลุ่มผลึกในก้อนเดียว มีขอบชนหลายจุดได้ ดอกไม้และใบไม้เดินผ่านได้ ขนาดโลก ประตู จุดรับ จุดเกิดผู้เล่นและจุดหมายเดิมยังอยู่ครบ
- ขอบเขตนี้ไม่มีการเปลี่ยนเซฟ เลเวล มอนสเตอร์ NPC ของตก หรือเควสต์ งาน G6.19–21 ต้องตรวจจุดเกิดกับภาพใหม่ ตรวจแผนที่และวงประตูตาม G9.12 G9.13 ก่อนเปิดให้ผู้เล่น

## ตรวจซ้ำจากรากคลัง

```sh
node coord/check-task-board.mjs
node --import tsx previews/six-fields/check.mjs
# หลังรับโค้ดเกมครบ
npm run typecheck
npm run build
node --import tsx tools/e2e/patch1-routes.mjs
node --import tsx tools/e2e/meadow-gates.mjs --layers
node --import tsx previews/six-fields/proof.mjs
```

ใช้ Playwright ใน previews/npc-motion-v71 หรือกำหนด PLAYWRIGHT_DIR และ CHROME_PATH รันทีละคำสั่ง ตัวทดสอบประตูตั้งสวิตช์เฉพาะโปรเซสทดสอบเอง ส่วน proof เปิด Vite ที่ 127.0.0.1 พอร์ต 29556 และพิมพ์พาธภาพชั่วคราว

- ตรวจจุดชนเทียบเดิมทุก 21 หน่วยรวม 329,897 จุด เส้นทางจากจุดรับไปวงประตูและจุดสำคัญผ่าน 112 เส้น ตรวจครบเก้าแมป 12 คู่ 44 เส้นทางระหว่างประตู ชุดทดสอบที่เกี่ยวข้องผ่าน 41 ข้อในแต่ละชุดสวิตช์ 8 แบบ
- เบราว์เซอร์ 1366 × 768 ผ่านถ้ำผลึก ป่ารากอำพัน กังหันกลางผา ค่ายกระโจม หอคอย บันไดป่าและย้อนกลับ รวม 10 เที่ยว เปิด M ครบหกห้องและเชื่อมต่อใหม่ ผ่านที่ 08d72a52 หลังแก้รอยต่อที่ 9d48541f ผ่านภาพถอดชิ้นหกแมป เส้นทาง 44 เส้น typecheck และ build
- Vite เตือนขนาดไฟล์ JS 2,731.67 kB ตาม G9.38 ชุดรวม 1,033 ข้อ ผ่าน 1,029 ข้าม 1 TODO 2 ติด 1 ข้อเดิมตาม G6.35 ค่า HP/EXP ของ bun.sprout ในทุ่ง 130/17 เทียบกับ 144/16 ในชุดทดสอบ

## แก้ผังครั้งต่อไป

ไฟล์พร้อมใช้มีอยู่แล้ว หากทำภาพใหม่ให้แก้ [sprites.mjs](../previews/six-fields/sprites.mjs) และต้นฉบับ แก้ [roads.mjs](../previews/six-fields/roads.mjs) สำหรับทางเดิน และ [plan.mjs](../previews/six-fields/plan.mjs) สำหรับวัตถุ การปรับ moveX และ moveY ใน bind จะชดเชยพิกัดเพื่อคงจุดชนเดิม หากตั้งใจย้ายทั้งภาพและจุดชนให้ย้าย x และ y ของรายการใน layout.props ก่อนคืนผัง ขยับ sails ตามฐานกังหันด้วย แล้วทวนเกณฑ์เทียบตำแหน่งเดิมใน check.mjs ทุกครั้งที่ตั้งใจเปลี่ยนทางเดิน

```sh
node previews/six-fields/sprites.mjs
node previews/six-fields/terrain.mjs
node previews/six-fields/compose.mjs
node --import tsx previews/six-fields/check.mjs
# บนสาขาเกมที่รับโค้ดแล้วเท่านั้น
node previews/six-fields/install.mjs
```

ใช้ตัวติดตั้งชุดนี้เป็นลำดับสุดท้ายแทนการติดตั้งภาพรวมรุ่นเก่ารายแมป แล้วทวนการเดินอีกครั้ง
