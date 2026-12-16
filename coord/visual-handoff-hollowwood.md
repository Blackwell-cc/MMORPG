# ป่าโพรงไม้ · G9.31–33

เจ้าของรับ [ภาพแนวคิด](../art/final/hollowwood/approved.png) แล้วเมื่อ 16 ธ.ค. 2026 นี่คือ [ภาพในเกมจากเครื่องทดสอบ](../previews/hollowwood/evidence/forest-map.jpg) และ [ภาพรวมผังที่ประกอบจากชิ้นงาน](../art/final/hollowwood/runtime/hollowwood-01.webp) การจัดวางต้นไม้และระยะทางปรับให้เข้ากับตัวละครและขอบชนของเกม

**สถานะ** ภาพและเครื่องมืออยู่ใน main โค้ดชุด [G9.32 ที่ 03f342e](https://github.com/Blackwell-cc/MMORPG/commit/03f342e21e59e6c128cf943e9493c3fb29888629) รอหัวหน้า Claude Code ตรวจรวม G9.33 สาขา codex/hollowwood-game ต้องใช้ [ชุดประตูทุ่ง G9.29](visual-handoff-meadow-live.md) ร่วมกัน โหมดปกติยังล็อกทางเข้าป่าและไม่มีห้องให้เข้าตรง เปิดทดสอบได้โดยตั้ง UPCLASS_HOLLOWWOOD=1 ทั้งฝั่งเซิร์ฟเวอร์และตอนเริ่ม Vite หรือ build ไคลเอนต์ ไม่มีการเปิดใช้บนเซิร์ฟเวอร์จริง

## ตรวจรวม

เริ่มจากสาขาของทีมที่แตกจาก main ล่าสุดบนเครื่องที่ติดตั้งแพ็กเกจของโปรเจกต์แล้ว ใช้คอมมิต 343587d ก่อนเฉพาะเมื่อยังไม่ได้รวม G9.30 หากมีประตูทุ่งสี่ทิศชิ้นนี้แล้วให้ข้ามไปใช้คอมมิต 03f342e21e59e6c128cf943e9493c3fb29888629 ได้เลย

```sh
git fetch origin main codex/hollowwood-game
git show --stat 03f342e21e59e6c128cf943e9493c3fb29888629
git cherry-pick 03f342e21e59e6c128cf943e9493c3fb29888629
npm run typecheck
npm run build
node --import tsx previews/hollowwood/check.mjs
node --import tsx --test --test-concurrency=2 --test-reporter=tap "packages/*/test/**/*.test.ts"
node --import tsx tools/e2e/meadow-gates.mjs --forest --tour
```

การเดินทดสอบใช้ Chrome และ SQLite ชั่วคราว แยกพอร์ต 29427 และ 29428 เปิดสวิตช์เฉพาะโปรเซสนี้ เริ่มผู้เล่นทดสอบที่ลานกลางป่าและยืนยันชื่อตัวทดสอบอัตโนมัติ ไม่เปลี่ยนจุดเริ่มต้นผู้เล่นใหม่ของเกม สคริปต์อ่าน Playwright จาก previews/npc-motion-v71 หรือกำหนด PLAYWRIGHT_DIR เป็นโฟลเดอร์ที่มี package.json และ CHROME_PATH เป็นพาธตัวโปรแกรม ผลออกโฟลเดอร์ที่พิมพ์บรรทัดแรก

| จุดตรวจ | ตำแหน่งในโลก | สิ่งที่ต้องเห็น |
| --- | --- | --- |
| [ลานกลางป่า](../previews/hollowwood/evidence/fork.jpg) | 3860, 2160 | จุดเกิดโล่ง รัศมี 175 |
| [โพรงตะวันออก](../previews/hollowwood/evidence/east.jpg) | 7400, 2160 | คู่ 16 ไปทุ่ง ยืนที่ 448, 2160 |
| [โพรงตะวันตกของทุ่ง](../previews/hollowwood/evidence/meadow.jpg) | 280, 2160 | กลับป่าที่ 7170, 2160 [พ้นวง](../previews/hollowwood/evidence/return.jpg) ไม่เด้งกลับ |
| [ช่องหินมอสด้านใต้](../previews/hollowwood/evidence/moss-pass.jpg) | 3520, 3850 | คู่ 15 ไปบันไดป่า ยังปิดและไม่ออกตั๋ว จุดรับที่เตรียมไว้ 3520, 3630 |
| [ต่อกลับในเวลาเก็บที่นั่ง](../previews/hollowwood/evidence/resume.jpg) | 7170, 2160 | ฟื้นการเชื่อมต่อในห้องและตำแหน่งเดิม |

[ตอไม้](../previews/hollowwood/evidence/rings.jpg) · [น้ำตก](../previews/hollowwood/evidence/pool.jpg) · [ดงเห็ด](../previews/hollowwood/evidence/caps.jpg) · [ดงเบิร์ช](../previews/hollowwood/evidence/white.jpg)

## ผังและภาพ

- รหัสแมป hollowwood-01 ห้อง hollowwood ขนาด 7680 × 4320 ใช้ 48 ชิ้นพื้น 960 × 720 ภาพย่อ 1920 × 1080 ของประกอบ 1120 ตำแหน่ง ขอบชน 1128 รูป ใช้ผังร่วมเซิร์ฟเวอร์และไคลเอนต์
- [แผ่นภาพโปร่งใส](../art/final/hollowwood/landmarks.png) และ [ผัง](../art/final/hollowwood/layout.json) ใช้พื้นป่าจาก previews/field-v63/sources/floor.png และต้นไม้เดิมของ v64 โพรงกลับด้านจาก v64/gates/west.webp ของ G9.29 แยกประตู เงา และชั้นบังตามเท้าออกจากพื้น
- [แก้ผังใน plan.mjs](../previews/hollowwood/plan.mjs) แล้วใช้ `node previews/hollowwood/build.mjs` เมื่อจะสร้างภาพใหม่เท่านั้น ชุดที่ส่งตรวจมี WebP และ [SHA-256](../art/final/hollowwood/sha256.json) ครบแล้ว คำสั่ง `node previews/hollowwood/build.mjs --install` ตรวจแฮชและคัดลอกภาพกับผังไปยัง packages เมื่อจะปรับภาพซ้ำ ตรวจจำนวนไบต์ภาพย่อใน v71/map/manifest.json หลังเปลี่ยนภาพ
- ผลตรวจ Chrome 1366×768 เดินครบทุกจุด ผ่านประตูไปกลับและต่อกลับห้องเดิม ปิดทางใต้ ทดสอบชุดปกติ 957 รายการ ผ่าน 954 ล้มเหลว 0 ข้าม 1 TODO เดิม 2 ชุดเปิดป่าตรวจ 16 รายการผ่านทั้งหมด typecheck และ build ผ่าน มีคำเตือน Vite เรื่องไฟล์เกิน 2000 kB ทดสอบเส้นทาง 5 เส้นและวงเข้าออก ใช้ระบบตั๋วและการบันทึกแมปล่าสุดเดิม ไม่มีข้อความเครือข่ายหรือฐานข้อมูลรุ่นใหม่
- รอ G9.33 ตรวจรวมและทดสอบคนละฝั่งอีกครั้ง เตรียมชนิด เลเวล ธาตุและจุดเกิดมอนสเตอร์กับ G6.3 ก่อนเปิดให้ผู้เล่นทั่วไป ห้องป่ารอบนี้ว่าง ไม่มีการยืมมอนสเตอร์ทุ่ง ติดตามการแสดงสถานะในแผนที่ทวีปที่ G9.12 และ G9.13 คงถ้ำผาหมอกและถ้ำผลึกปิด
