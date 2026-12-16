# ประตูทุ่งใบอ่อน G9.29 → G9.30

เจ้าของรับ [World Map ป่าโพรงไม้](../previews/world-gates-patch1/patch.png) และ [ทุ่งใบอ่อนสี่ทิศ](../previews/meadow-gate-study/meadow.jpg) แล้วเมื่อ 16 ธ.ค. 2026 ภาพและเอกสารอยู่ใน main โค้ดเกมรอหัวหน้า Claude Code ตรวจรวมใน G9.30 [ดูคอมมิต 343587d](https://github.com/Blackwell-cc/MMORPG/commit/343587d51e9819323af2114f7bbff8d487425f39)

## สิ่งที่ต้องตรงกันทั้งสองฝั่ง

| ทิศจากทุ่ง | วงเดินทาง x, y / รัศมี | จุดรับกลับในทุ่ง | สถานะ |
| --- | --- | --- | --- |
| [ใต้](../previews/meadow-gate-study/evidence/south.jpg) | 5500, 3990 / 56 | 5500, 3808 | เปิดไปประตูเหนือหมู่บ้านที่ 6060, 550 ยืนที่ 6060, 785 |
| [เหนือ](../previews/meadow-gate-study/evidence/reserve-gate.jpg) | 6620, 650 / 48 | 6620, 755 | ด่านสำรองปิด ยกเลิกทางเข้าเมืองเดิมที่ 6620, 560 |
| [ตะวันตก](../previews/meadow-gate-study/evidence/hollow-gate.jpg) | 280, 2160 / 56 | 448, 2160 | ป่าโพรงไม้ปิด รอคู่ทางฝั่งตะวันออกของป่า |
| [ตะวันออก](../previews/meadow-gate-study/evidence/crystal-gate.jpg) | 7410, 2100 / 56 | 7160, 2100 | ถ้ำผลึกปิด รอคู่ทางฝั่งตะวันตกของถ้ำ |

ถ้ำผาหมอกในทุ่งที่ 960, 762 แยกจากถ้ำผลึกและยังปิด คงรหัสห้อง meadow-01 และ town-01 เดิม ผู้เล่นที่กลับจากหมู่บ้านยืนพ้นวงเพื่อป้องกันการเด้งกลับ เซิร์ฟเวอร์ใช้ links ในผังร่วม จุดที่ยังไม่เปิดมี to เป็น null ไม่มีการเพิ่มห้อง แก้เซฟ เพิ่มข้อความเครือข่าย หรือสมมติเลเวลมอนสเตอร์ รอ G9.12 และ G9.13 ก่อนเปิดทางเพิ่ม

## นำเข้าเกมจากสาขาของทีมที่ต่อจาก main

```sh
git fetch origin main codex/meadow-gates-game
git show --stat 343587d51e9819323af2114f7bbff8d487425f39
git cherry-pick 343587d51e9819323af2114f7bbff8d487425f39
npm run typecheck
npm run build
node --import tsx --test --test-concurrency=2 --test-reporter=tap "packages/*/test/**/*.test.ts"
node previews/youngleaf-gate-plan/check.mjs
node previews/meadow-gate-study/study.mjs
node --import tsx tools/e2e/meadow-gates.mjs --all
```

ใช้คอมมิตโค้ดครั้งเดียวกับไคลเอนต์และเซิร์ฟเวอร์พร้อมกัน ตัวทดสอบ Chrome อ่าน Playwright จาก previews/npc-motion-v71 หรือกำหนด PLAYWRIGHT_DIR ไปที่โฟลเดอร์ที่มี package.json และ CHROME_PATH ไปที่ Chrome ใช้พอร์ต 29427 และ 29428 ในเครื่องและสร้างฐานทดสอบแยกในโฟลเดอร์ชั่วคราว ดูพาธหลักฐานจากบรรทัดแรกของผลทดสอบ

- ผังร่วมอยู่ที่ packages/shared/src/data/meadow-gates.ts และ maps.ts ต่อภาพผ่าน map-art.ts กับ paint-meadow.ts คงไฟล์ generated เดิม ภาพประตูและทางเดินอยู่ใน v64/gates และแผนที่ย่อใน v71/map
- [ต้นฉบับและวิธีสร้าง](../previews/meadow-gate-study/prompts.md) · [รายการภาพและแฮช](../art/final/meadow-gates-live/manifest.json) · [แผนที่ในเกม](../previews/meadow-gate-study/evidence/map.jpg) · [ถึงหมู่บ้าน](../previews/meadow-gate-study/evidence/town.jpg) · [กลับถึงทุ่ง](../previews/meadow-gate-study/evidence/return.jpg)
- ผลตรวจในเครื่อง typecheck และ build ผ่าน Vite เตือนขนาดไฟล์เกิน 2,000 kB ชุดทดสอบ 912 รายการ ผ่าน 909 ล้มเหลว 0 ข้าม 1 และ TODO เดิม 2 เรื่องการโจมตีข้ามน้ำ ทดสอบเดินถึงประตูครบที่ 1366×768 ไปกลับเมืองได้ 3 วงที่ล็อกไม่ออกตั๋ว ตรวจมินิแมปและการ์ดเควสต์จางเมื่อเข้าใกล้ถ้ำผลึกและคืนความชัดเมื่อชี้ปุ่ม กฎนี้จำกัดเฉพาะทุ่ง ป้ายในหมู่บ้านติดตามแยกที่ G9.25
- G9.30 ให้หัวหน้าตรวจซ้ำบนฐานล่าสุดและรวมโค้ดเกม ผลนี้ยังไม่ยืนยันการเปิดใช้บนเซิร์ฟเวอร์จริง
