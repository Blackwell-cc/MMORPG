# ถ้ำผลึก G9.47 → G9.48 · 17 ธ.ค. 2026

เจ้าของรับ [ภาพต้นฉบับ](../art/final/crystal-cavern/selected.png) และให้สร้างคู่ 09 กับ 10 ตาม [ผังโลก](visual-handoff-world-gates.md) · [ที่มาและสเกล](../previews/crystal-cavern/source.md) · [ผังชน](../art/final/crystal-cavern/layout.json) · [ภาพพื้นในเกม](../art/final/crystal-cavern/crystal-cavern-01.webp) · [โค้ดเกม 0b589577](https://github.com/Blackwell-cc/MMORPG/commit/0b5895775ad4d3a0ec3191a8a955c7ea8a3787c0)

![ถ้ำผลึกในแผนที่ M](../previews/crystal-cavern/evidence/crystal-cavern-01-map.jpg)

## จุดเชื่อม

ห้อง `crystal-cavern` ใช้แผนที่ `crystal-cavern-01` ขนาด 5616 × 3159 หน่วย พื้นที่ราว 53.5% ของทุ่งใบอ่อน มีขอบชน 75 จุด บังตัวละครด้วยรูปทรง 6 ชิ้นกับวงรี 5 จุด วางทางลัดระหว่างประตูและทางวนรอบหัวใจผลึก

| คู่ | วงในถ้ำ → จุดยืนเมื่อเข้าถ้ำ | วงอีกฝั่ง → จุดยืนเมื่อกลับ |
|---|---|---|
| 09 | [ตะวันตก](../previews/crystal-cavern/evidence/crystal-west.jpg) 591,1581 → 914,1581 | [ทุ่งใบอ่อนตะวันออก](../previews/crystal-cavern/evidence/meadow-east.jpg) 7410,2100 → 7160,2100 |
| 10 | [ใต้](../previews/crystal-cavern/evidence/crystal-south.jpg) 2808,2659 → 2808,2333 | [ป่ารากอำพันเหนือ](../previews/crystal-cavern/evidence/grove-north.jpg) 4248,463 → 4248,775 |

ถ้ำผาหมอกกลางทุ่ง `cave` และด่านสำรองยังล็อกตามเดิม แยกจาก `crystal-gate` ทางขวาสุดของทุ่ง

## รับช่วง G9.48

ภาพและหลักฐานอยู่บน main โค้ดเกมรอหัวหน้า Claude Code ตรวจหลัง G9.46 (`e3cb0fe` และชุดก่อนหน้า) บนสาขารวมที่มี main ล่าสุด ใช้เฉพาะคอมมิตโค้ดด้านล่างเพื่อคงกระดานล่าสุด

```sh
git fetch origin main codex/crystal-cavern-game
git cherry-pick 0b5895775ad4d3a0ec3191a8a955c7ea8a3787c0
```

- สวิตช์ใหม่ `UPCLASS_CRYSTAL_CAVERN=1` ต้องใช้พร้อม `UPCLASS_HOLLOWWOOD=1`, `UPCLASS_WEST_FIELDS=1`, `UPCLASS_CARAVAN_CAMP=1`, `UPCLASS_WINDMILL=1`, `UPCLASS_AMBER_BRIDGE=1` ที่เซิร์ฟเวอร์และตอนเริ่ม Vite หรือ build ไคลเอนต์ ปิดโดยปริยาย หากขาดเงื่อนไขใด ห้องถ้ำจะไม่ลงทะเบียน ทั้งสองฝั่งปิด และเซฟที่ค้างในห้องปิดใช้กฎกลับหมู่บ้าน
- ทวนการออกตั๋ว จุดรับทั้งสี่ การเชื่อมต่อใหม่และแผนที่ G9.12 G9.13 ไม่มีการแก้ฐานข้อมูลหรือเซฟผู้เล่นจริง
- ค่าแนะนำ Lv.8–10 บนป้ายเป็นข้อเสนอสำหรับตรวจสีตามเลเวล รอทีมมอนสเตอร์ G6.19–21 ยืนยันช่วงและจุดเกิด ยังไม่มีมอนสเตอร์หรือของตกในถ้ำ ภาพจากต้นฉบับ 1672 × 941 จึงนุ่มเมื่อขยายใกล้
- หากปรับผัง แก้ [plan.mjs](../previews/crystal-cavern/plan.mjs) แล้วรัน `node previews/crystal-cavern/build.mjs` ตรวจซ้ำ บนสาขาเกมรัน `node previews/crystal-cavern/build.mjs --install` เพื่ออัปเดตข้อมูลและไฟล์ไคลเอนต์

## ตรวจซ้ำ

```sh
node coord/check-task-board.mjs
node --import tsx previews/crystal-cavern/check.mjs
# หลังรับโค้ดเกม
npm run typecheck
npm run build
node --import tsx tools/e2e/patch1-routes.mjs
node --import tsx tools/e2e/meadow-gates.mjs --crystal
node --import tsx tools/e2e/meadow-gates.mjs --grove
```

รันทีละคำสั่ง ตัวทดสอบเปิดสวิตช์ในโปรเซสทดสอบเอง ใช้ Playwright ของ previews/npc-motion-v71 หรือระบุ PLAYWRIGHT_DIR กับ CHROME_PATH ตัวทดสอบเบราว์เซอร์ใช้เซฟชั่วคราว

- ตรวจเส้นทางในถ้ำ 21 เส้น เดินเข้าจุดสำคัญ 5 จุดและทั้งสองวงได้ ผ่านการตรวจภาพและผังเทียบข้อมูลที่เกมโหลด
- เมื่อเปิดครบ ตรวจด้วยโค้ดทั้ง 9 แมป 12 คู่ เดินจากจุดรับถึงประตูอื่นได้ 44 เส้นทาง ชุดทดสอบที่เกี่ยวข้องผ่าน 41 ข้อต่อชุดสวิตช์ 8 แบบ
- ทดสอบเบราว์เซอร์ 1366 × 768 เดินผ่าน 4 เที่ยว เชื่อมต่อใหม่ 2 ครั้ง ตรวจป้าย แผนที่และจุดสำคัญครบ ปิดสวิตช์แล้วทดสอบซ้ำ [วงป่าล็อก](../previews/crystal-cavern/evidence/crystal-closed.jpg) และทางหมู่บ้านกับกังหันยังเดินได้ [ภาพทดสอบ](../previews/crystal-cavern/evidence/)
- Typecheck และ build ผ่าน Vite เตือนขนาด JS 2548.83 kB ตาม G9.38 ชุดรวม 1033 ข้อ ผ่าน 1029 ข้าม 1 TODO 2 ไม่ผ่าน 1 ตาม G6.35 ค่า HP/EXP ของ bun.sprout ในทุ่ง 130/17 เทียบกับ 144/16 ในชุดทดสอบ
