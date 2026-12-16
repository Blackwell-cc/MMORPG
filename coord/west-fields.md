# บันไดป่าและหอคอย · G9.34–38

เจ้าของรับผังรอบสามและให้ลดแสงฟุ้ง ทีมแมปเทียบกับทุ่งใบอ่อนและป่าโพรงไม้แล้วลงมือสร้างทั้งสองแมป ปรับพืชเป็นเขียวร่ม เงาอมฟ้า เก็บสีอุ่นเฉพาะจุด สาขา `codex/west-fields-art` ดูแล [ต้นฉบับและข้อมูลฉาก](../art/final/west-fields/) [ตัวสร้างและผลตรวจ](../previews/west-fields/) และหน้าดูภาพเดิม [เทียบขนาด](../previews/forest-stairs-plan/scale.html) เปิดในเครื่อง

![ภาพเปรียบเทียบ](../previews/west-fields/scale.jpg)

| พื้นที่ | ขนาดโลก | ขอบชน | ตรวจทาง | ภาพ |
| --- | --- | --- | --- | --- |
| บันไดป่า | 6208 × 3492 | 44 | 28 เส้น | [พื้น](../art/final/west-fields/steps.png) · [จุดล่า](../previews/west-fields/steps.jpg) · [ในเกม](../previews/west-fields/evidence/steps.jpg) · [แผนที่](../previews/west-fields/evidence/forest-stairs-01-map.jpg) |
| หอคอย | 4800 × 2700 | 40 | 18 เส้น | [พื้น](../art/final/west-fields/tower.png) · [จุดล่า](../previews/west-fields/tower.jpg) · [ในเกม](../previews/west-fields/evidence/tower.jpg) · [แผนที่](../previews/west-fields/evidence/watchtower-01-map.jpg) |

## ส่งต่อหัวหน้า Claude Code · G9.36

[โค้ดเกม 2e16ef4](https://github.com/Blackwell-cc/MMORPG/commit/2e16ef464199ba4e5dc4e8501411af4623b7fa81) อยู่สาขา `codex/west-fields-game` พร้อมทดสอบในเครื่อง สวิตช์ปิดตามค่าเริ่มต้น ยังไม่ได้เปิดบนบริการจริง คอมมิตนี้รวมเฉพาะ packages และ tools/e2e ของสองแมปใหม่ ใช้หลัง [G9.30](visual-handoff-meadow-live.md) และ [G9.33](visual-handoff-hollowwood.md) ฐานทดสอบคือ 3359035 บวก 343587d และ 03f342e ที่นำมาวางในสาขานี้ตามลำดับ หากรวมงานก่อนหน้าแล้วให้หยิบเฉพาะ 2e16ef4 ลงสาขาตรวจรวมจาก main ที่มีภาพชุดนี้ หลีกเลี่ยงการรวมประวัติสาขาเกมซ้ำ

```sh
git fetch origin main codex/west-fields-game
git show --stat 2e16ef464199ba4e5dc4e8501411af4623b7fa81
git cherry-pick 2e16ef464199ba4e5dc4e8501411af4623b7fa81
npm run typecheck
npm run build
node --import tsx previews/west-fields/check.mjs
node coord/check-task-board.mjs
node --import tsx --test --test-concurrency=3 --test-reporter=tap "packages/*/test/**/*.test.ts"
node --import tsx tools/e2e/meadow-gates.mjs --west
```

การเดินทดสอบใช้เซฟ SQLite ชั่วคราว ตัวละครทดสอบอยู่ในบันไดป่า พอร์ต 29427 และ 29428 (ตั้ง MEADOW_TEST_PORT เปลี่ยนพอร์ตแรกได้) ใช้ Playwright จาก previews/npc-motion-v71 หรือตั้ง PLAYWRIGHT_DIR กับ CHROME_PATH ก่อนเริ่ม ช่วงเข้าครั้งแรกเซิร์ฟเวอร์จะตอบ wrong-map แล้วไคลเอนต์ตามชื่อห้องไปจุดเริ่มทดสอบ สคริปต์ตั้ง UPCLASS_HOLLOWWOOD=1 และ UPCLASS_WEST_FIELDS=1 เฉพาะโปรเซสทดสอบ การลองด้วยมือต้องตั้งสองค่านี้คู่กันทั้งตอนเปิดเซิร์ฟเวอร์ทดสอบและตอนเริ่ม Vite หรือสร้างไคลเอนต์ ห้ามใช้สวิตช์คนละชุด

| จุดเชื่อม | วงและจุดยืนหลังกลับฝั่งแรก | วงและจุดยืนหลังกลับฝั่งสอง |
| --- | --- | --- |
| 15 | [ป่าโพรงไม้ ใต้](../previews/west-fields/evidence/forest-return.jpg) 3520,3850 → 3520,3630 | [บันไดป่า เหนือ](../previews/west-fields/evidence/north.jpg) 2416,167 → 2416,482 |
| 07 | [หมู่บ้าน ตะวันตก](../previews/west-fields/evidence/town.jpg) 480,1810 → 730,1810 | [บันไดป่า ตะวันออก](../previews/west-fields/evidence/east.jpg) 5632,1559 → 5372,1559 |
| 14 | [บันไดป่า ใต้](../previews/west-fields/evidence/south.jpg) 3216,3047 → 3219,2813 | [หอคอย เหนือ](../previews/west-fields/evidence/bridge.jpg) 2434,542 → 2432,786 |
| 13 | [หอคอย ตะวันออก](../previews/west-fields/evidence/camp-closed.jpg) 4524,1400 | ค่ายกระโจมยังปิด ไม่มีตั๋ว |

- ตรวจบน Chrome 1366 × 768 ผ่านการข้ามห้องหกครั้ง แผนที่ทั้งสอง [ลานแดด](../previews/west-fields/evidence/sun.jpg) และกลับเข้าห้องหอคอยด้วยที่นั่งเดิมหลังรีโหลด ใช้ระบบตั๋วและบันทึกแมปล่าสุดเดิม ไม่มีการเพิ่มสคีมา ทดสอบ entryMapFor เมื่อปิดสวิตช์แล้วกลับหมู่บ้าน ยังไม่ได้ทดสอบเซฟผู้เล่นจริง
- ตรวจโหมดเปิดปิดสองสวิตช์ครบ 4 แบบ แบบละ 26 เทสต์ ชุดรวมผ่าน 1006 ข้าม 1 และ TODO เดิม 2 ไม่มีล้มเหลว ผ่าน typecheck และ build มีคำเตือน Vite เรื่องชุดหลักขนาดประมาณ 2465 kB ติดตาม G9.38
- ฉากนี้ใช้ภาพพื้น WebP 1920 × 1080 แผ่นเดียวต่อแมป ขยายตามขนาดโลกจริง ภาพอาจนุ่มกว่าภาพตัวละครเมื่อซูมเข้า แยกขอบชนตามฐาน ฉายเรือนยอดกับหอคอยซ้ำตามความลึก วงประตูและป้ายวาดในเกม [คำสั่ง ImageGen](../previews/west-fields/prompts.md) · หากสร้างไฟล์ใหม่ให้ใช้ node previews/west-fields/build.mjs แล้วใช้ --install เฉพาะบนสาขาเกม ตรวจ git diff ก่อนนำไปใช้
- ช่วง Lv. 2–4, 3–5, 5–7 เป็นคำแนะนำทดลอง จำนวนมอนสองแมปนี้เป็นศูนย์ [G6.24](hollowwood-monsters.md) เป็นงานเลือกมอนป่า ส่งต่อ G6.25 ทดสอบมอนเดิน ไล่ และกลับถิ่นตามที่เจ้าของเลือก ทางเข้าถ้ำกับค่ายยังปิดเหมือนเดิม
