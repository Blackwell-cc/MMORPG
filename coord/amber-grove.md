# G9.45 ป่ารากอำพัน • ผังที่เจ้าของรับ 16 ธ.ค. 2026

[ภาพต้นฉบับ](../art/final/amber-grove/selected.png) · [ไฟล์ที่ใช้ในเกม](../art/final/amber-grove/amber-root-01.webp) · [ผัง](../art/final/amber-grove/layout.json) · [ต้นทางและลำดับภาพ](../previews/amber-grove/source.md) · [โค้ด G9.45](https://github.com/Blackwell-cc/MMORPG/commit/e3cb0fe5f27d4153aca59b0b35b1b32d58f3b7ff)

![แผนที่จากเกมทดสอบ](../previews/amber-grove/evidence/amber-root-01-map.jpg)

## ขอบเขตที่รับแล้ว

ใช้ภาพต้นไม้หัวใจอำพันตรงกลางทั้งผืนสำหรับห้อง `amber-root-01` เดิม ขยายจาก 7680 × 4320 ใน G9.42 เป็น 8416 × 4734 หน่วย พื้นที่เพิ่มประมาณ 20% ทางเดินในป่าอยู่ระดับเดียวกัน มีทางอ้อมต้นไม้ จุดชน 101 จุด แนวบังเรือนยอด 40 วงรี และรูปทรงบังด้านหน้าอีก 4 จุด แผนที่ M แสดงจุดสำคัญ 6 แห่งและทางออก 3 จุด

| คู่ | วงในป่า → จุดรับเมื่อเข้าป่า | วงฝั่งตรงข้าม → จุดรับที่นั่น | สถานะทดสอบ |
|---|---|---|---|
| 03 ซุ้มตะวันตก | 820,2380 → 1188,2339 | หมู่บ้านตะวันออก 7190,2010 → 7080,2220 | ไปกลับ |
| 11 สะพานใต้ | 4148,4145 → 4253,3778 | กังหันกลางผาเหนือ 2553,593 → 2460,872 | ไปกลับ |
| 10 ปากถ้ำเหนือ | 4248,463 → 4248,775 สำรอง | ยังไม่มีห้องถ้ำผลึกด้านใต้ | ล็อก `to:null` |

[ต้นกลางลาน](../previews/amber-grove/evidence/heart.jpg) · [โคนต้น](../previews/amber-grove/evidence/roots.jpg) · [ป้ายท้ายตลาด](../previews/amber-grove/evidence/town-east.jpg) · [ซุ้มฝั่งป่า](../previews/amber-grove/evidence/grove-west.jpg) · [ปากถ้ำ](../previews/amber-grove/evidence/crystal-closed.jpg) · [สะพาน](../previews/amber-grove/evidence/bridge.jpg) · [ภาพตรวจทุกจุด](../previews/amber-grove/evidence/)

## G9.46 สำหรับหัวหน้า Claude Code

งานภาพและเอกสารอยู่บน main โค้ดเกมแยกไว้ที่ `codex/amber-grove-game` ให้ตรวจหลังรวม G9.43 (`6da37fa` และงานที่เป็นฐาน) บนสาขารวมเกมที่มี main ล่าสุดแล้ว รับเฉพาะคอมมิตด้านล่างเพื่อคงกระดานล่าสุด

```sh
git fetch origin main codex/amber-grove-game
git cherry-pick e3cb0fe5f27d4153aca59b0b35b1b32d58f3b7ff
```

- ประตูเปิดในเครื่องเมื่อเปิด `UPCLASS_HOLLOWWOOD`, `UPCLASS_WEST_FIELDS`, `UPCLASS_CARAVAN_CAMP`, `UPCLASS_WINDMILL`, `UPCLASS_AMBER_BRIDGE` เป็น `1` ครบทั้งตอนสร้างไคลเอนต์และรันเซิร์ฟเวอร์ ปิดตามค่าเริ่มต้น ไม่มีสวิตช์ใหม่
- ตรวจตั๋วเดินทาง การเซฟและกลับเข้าเกมทั้งสองฝั่ง รวมถึงเซฟเดิมที่อาจอยู่ในสิ่งกีดขวางผังใหม่ก่อนเปิดจริง ตาม G9.12 G9.13 ไม่มีการย้ายฐานข้อมูลหรือแก้เซฟผู้เล่นในงานนี้
- เลเวล 7–10 บนป้ายเป็นค่าทดลอง มีคำกำกับในเกม รอ G6.19–21 ยืนยันระดับและเทียบพิกัดเกิดกับผังใหม่ ยังไม่มีมอนสเตอร์หรือของตกในห้องป่า ป้ายตะวันออกหลบ HUD ที่ 1366 × 768 แล้ว ส่วนเหนือยังตาม G9.25
- เก็บงานเก่าไว้ที่ `art/final/amber-root-v103` และสะพานที่ `art/final/windmill-bluff` ตัดเฉพาะสำเนาเก่าจาก public ของไคลเอนต์ ใช้ WebP 1920 × 1080 จากต้นฉบับ 1672 × 941 จึงเห็นรายละเอียดนุ่มขึ้นเมื่อซูมใกล้

## ตรวจซ้ำ

```sh
node coord/check-task-board.mjs
node --import tsx previews/amber-grove/check.mjs
# ต่อไปนี้ใช้สาขาที่มีโค้ดเกม G9.45
npm run typecheck
npm run build
node --import tsx tools/e2e/meadow-gates.mjs --grove
node --import tsx tools/e2e/meadow-gates.mjs --mill
```

ตัวทดสอบใช้ Playwright จาก `previews/npc-motion-v71` หรือระบุ `PLAYWRIGHT_DIR` เป็นโฟลเดอร์ที่มี package.json และตั้ง `CHROME_PATH` เมื่อต้องการใช้ Chrome ในเครื่อง รันทีละชุด ใช้เซฟชั่วคราว

หากต้องสร้างข้อมูลใหม่ แก้ [plan.mjs](../previews/amber-grove/plan.mjs) แล้วใช้ `node previews/amber-grove/build.mjs` และตรวจซ้ำ บนสาขาเกมจึงใช้ `node previews/amber-grove/build.mjs --install` เพื่อเขียนข้อมูลร่วมทั้งกังหันและป่า อย่ารันตัวติดตั้งกังหันรุ่นเก่าทับ เพราะจะได้ผังป่าเดิม

## ผลตรวจในเครื่อง

- ผ่าน 36 เส้นทาง 6 ทางตรง และวงประตูครบ 3 วง ตรวจผังทั้งสองห้องตรงไฟล์ต้นทางและ WebP ตรงกับที่เกมโหลด
- ผ่านชุดทดสอบที่เกี่ยวข้อง 34 ข้อต่อชุดสวิตช์ทั้ง 8 แบบ ทดสอบเบราว์เซอร์เดินข้าม 4 เที่ยว เชื่อมต่อใหม่ 2 ครั้ง ตรวจแผนที่และยืนบนวงถ้ำโดยไม่มีการย้ายห้อง ทดสอบเส้นทางค่าย–กังหัน–ป่าซ้ำอีก 4 เที่ยวผ่าน
- Typecheck และ build ผ่าน มีคำเตือนขนาดไฟล์ JS 2527.09 kB ตาม G9.38 ชุดทดสอบรวม 1026 ข้อ ผ่าน 1022 ข้าม 1 TODO 2 ไม่ผ่าน 1 ตาม G6.35 ค่า HP/EXP ของ `bun.sprout` ในเกม 130/17 ต่างจาก 144/16 ในการทดสอบทุ่งใบอ่อน
