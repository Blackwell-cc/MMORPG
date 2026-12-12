# ส่งต่องานภาพและ UI ให้ทีมเกมวง 1

12 ธันวาคม 2026 · โปรเจกต์ Blackwell-cc/MMORPG · [พรอมต์เปิดงาน](claude-start-v62.txt)

**เป้าหมายรอบนี้** เปิดเกมบนกล้อง Phaser ที่มีอยู่ เห็น Warrior ตัวเดิมวิ่ง หยุด ตีสไลม์ และใช้ดาบกวาดด้วยจังหวะจากข้อมูลกลาง แล้วเทียบภาพกับต้นแบบในหน้านี้ ขอบเขตการผลิตยังเป็นเกมตัวอย่างหนึ่งพื้นที่ งานกระเป๋าเต็มรูปแบบ ผังอาชีพ เควส และแผนที่ให้เก็บเป็นต้นแบบสำหรับช่วงที่ระบบพร้อม

## ฐานงานที่ตรวจ

- ฝั่งเกมพบ `claude/slice-1-hunt` ที่ `a8d04dd13bd041b5564160b457ed460e38e277df` ตอนเตรียมคู่มือ ตรวจปลายสาขาอีกครั้งและรักษางานใหม่ที่ทีมทำต่อ อ่านเอกสารฝั่งเกมจากสาขานั้น
- ชุดภาพและเดโมที่ทดสอบคือ `233379a1459d9405d5136c167f0e31f454a50f4c` บน `codex/minimap-classic-v62` ใช้ชุดนี้เพื่อให้ภาพตรงกัน สาขา main ที่ตรวจยังเป็นบรีฟเริ่มต้น
- ก่อนแก้ให้ลงชื่อขอบเขตและไฟล์ใน coord/ ตามกติกาทีม ฝ่ายระบบดูแลการเชื่อมข้อมูลและการทดสอบ ฝ่ายภาพ Codex ดูแลศิลป์ แอนิเมชัน UI/VFX และตัววาดจริงตามข้อตกลงเดิม ตรวจผู้รับผิดชอบ src/render/ ก่อนเขียน หากมีงานคู่ขนาน ให้ทำตัวเชื่อมทดสอบคนละพาธแล้วส่งสัญญาข้อมูลให้ Codex
- แยกไฟล์อ้างอิงให้อยู่นอก working tree เกม ตัวอย่างคำสั่งจากรากคลัง ใช้ชื่อโฟลเดอร์ว่างที่ยังไม่มี หากมีสำเนาเดียวกันอยู่แล้วใช้สำเนานั้นได้

```sh
git fetch origin codex/minimap-classic-v62
git worktree add --detach ../MMORPG-visuals-v62 233379a1459d9405d5136c167f0e31f454a50f4c
```

ห้าม merge สาขาภาพทั้งชุดเข้าทับงานเกม ห้าม reset งานทีม คัดเฉพาะไฟล์ที่ใช้จริงพร้อมสิทธิ์และที่มา เก็บ manifest ระบุพาธต้นฉบับ เวอร์ชัน และไฟล์ที่คัดไป เก็บรูปและ UI แยกชิ้น ห้ามใช้ภาพหน้าจอทั้งหน้าเป็น HUD เปลี่ยนภาพใหม่ให้เปลี่ยนที่ตัวโหลดได้

## เปิดต้นแบบที่ทำไว้แล้ว

รันที่รากสำเนาภาพด้วย Node.js สร้าง HTML ออฟไลน์ในเครื่อง เปิดด้วย Chrome หรือ Edge ไฟล์ที่ได้เป็นผลลัพธ์สำหรับดู ไม่ต้อง commit ลงเกม

```sh
node previews/quests/live/build.cjs quest.html
node previews/warrior-wide-sweep/build.mjs combat.html --level-up
node previews/warrior-wide-sweep/build.mjs hunt.html --starter-slime
node previews/warrior-wide-sweep/build.mjs equipment.html
node previews/skills/live/build.mjs warrior.html
node previews/inventory/build.mjs inventory.html
```

ดู [HUD เต็มจอ](../previews/field-hud/hud34.png) คู่กับ [แบบ A ที่เลือก](../previews/maps/minimap/A.png) และ [มินิแมปขณะล่า](../previews/quests/live/classic.png) ภาพสุดท้ายเป็นเดโมเควสที่ตัด HUD บางส่วนออกเพื่อทดสอบ การเลือกแบบ A ใช้กับมินิแมปและกรอบติดตามเควส

## รายการต้นฉบับและข้อกำหนด

| งาน | ต้นฉบับในสำเนาภาพ | สิ่งที่ต้องรักษา |
|---|---|---|
| Warrior | [manifest](../art/final/warrior-v8/manifest.json) กับ idle.png, run.png, shadow.png ในโฟลเดอร์เดียวกัน และ [Character Walk](../skills/character-walk/SKILL.md) | ใช้ตัวเดิมตลอด ยืนลงสองเท้า หายใจเบา ๆ เคลื่อนที่ใช้วิ่งทันที ขาเคลื่อน หัวนิ่ง ไม่มีเฟด กลับซ้ายขวารอบจุดยึด เงาแยก |
| สวมใส่ | [Character Equipment](../skills/character-equipment/SKILL.md), docs/23–24 และ [wardrobe.mjs](../previews/warrior-wide-sweep/wardrobe.mjs), wardrobe-fit.mjs, equipment.mjs | แยกฐานกับเสื้อ กางเกง หมวก ผม อุปกรณ์ทั้งสองมือ และแฟชั่น เปลี่ยนชิ้นได้ทุกท่า ตรวจผมทะลุหมวกและจุดจับ ห้ามสร้างภาพใหม่ทุกชุดคูณทุกสกิล |
| คอมโบและสกิล | [รายการไฟล์ที่ใช้จริง](../previews/warrior-wide-sweep/build.mjs), art/raw/warrior-v2/{combo,between}.png, app.mjs, effects.mjs, ground-effects.mjs, audio.mjs ใน previews/warrior-wide-sweep | คอมโบ 3 ท่ากลับยืน รอยขาวตามคมดาบและหายพร้อมท่า ดาบกวาดมีง้างสั้นแล้วฟันลงตามแนวแสง โจมตีพร้อมเคลื่อนที่ช้าลง แทงเปิดทางและ Dash เก็บไว้ตามลำดับงานระบบ |
| สไลม์และการปะทะ | [สไลม์เดิม](../art/final/warrior-preview/slime.png), starter-slime.mjs, warrior-hurt.mjs, slime-slam.mjs, art/final/warrior-target-lock/ และ warrior-receive-hit/ | สไลม์ต้นเกมเข้าประชิดตีปกติ ท่าทุบมีวงเตือนเก็บเป็นท่าทดสอบตามเกณฑ์วง 1 แยกจากพฤติกรรมปกติ ตรวจความต่างนี้กับหัวหน้าทีมก่อนใช้จริง หลอด HP ลดลื่น ตัวเลข แฟลช เสียง BREAK และตายต้องสัมพันธ์กับผลจริง |
| EXP และไอเทม | [loot.mjs](../previews/warrior-wide-sweep/loot.mjs), level-up.mjs, docs/36–38 | EXP ขึ้นตามเหตุการณ์ ไม่ต้องรอแสงวิ่งเข้าร่าง เลเวลอัปแสงลงเร็ว ของทั่วไปมีแสงบาง ของหายากมีลำแสง เก็บของมีภาพและเสียงครั้งเดียว |
| HUD | [hud32.mjs](../previews/field-hud/hud32.mjs), compact.mjs, icons.png และ prompt/ ใน previews/field-hud | เขียวสน ครีม ทอง ฟอนต์ Prompt มุมซ้ายบนแสดงสถานะ เงินและน้ำหนัก แถบกลางล่าง Hotbar กับ AUTO บัฟเป็นไอคอนด้านบน ชี้แล้วดูเวลา ช่องลัดแก้ได้ แยกโจมตีพื้นฐานและ Dash |
| กระเป๋า V37 | [ภาพที่เลือก](../previews/inventory/inventory37.png) และ previews/inventory/ | ตัวละคร อุปกรณ์ สเตตัส ค้นหา หมวด เรียง กรอง เทียบขณะชี้ ลากทิ้งและยืนยัน ใช้น้ำหนัก WT ตัวเลข เพดาน และเศรษฐกิจต้องอ่านจากระบบ |
| ผังสกิล B และอาชีพ A | [ผัง](../previews/skills/design/outputs/v47-skill-layout-B-lv5.png), [อาชีพ](../previews/skills/live/career52.png), [ตัวโหลดภาพ](../previews/skills/live/build.mjs) | เรียนแล้วมีสี เรียนได้เป็นเทากรอบทอง ล็อกเฉพาะยังไม่ผ่านเงื่อนไข แยกประเภท วางแต้มก่อนยืนยัน ลากเข้าออก Hotbar ได้ ไอคอนสกิลคลาสถัดไปกรอบสี่เหลี่ยม ค่าสกิลยังอยู่ระหว่างออกแบบ |
| เควสมีนาและสมุด B | [รับเควส](../previews/quests/live/offer.png), [สมุด](../previews/quests/live/journal.png), previews/quests/concepts/mina.png และ previews/quests/live/ | รับ ติดตาม ดูตำแหน่ง นับความคืบหน้า กลับส่ง รับครั้งเดียว ค่ารางวัลและจำนวนเป็นข้อมูลเดโม |
| แผนที่และมินิแมป A | [แผนที่](../previews/maps/area/map.png), [ภูมิประเทศ](../previews/maps/area/terrain.png), previews/maps/area/live.js และ [classic.js](../previews/maps/minimap/classic.js) | หมุด ซูม เขตมอน รายการของดรอป กรอบเควสแยก โทนธรรมชาติอ่อนตา ภาพภูมิประเทศใช้แสดงแผนที่ พื้นเดินจริงต้องประกอบตามกล้องและขอบเขตชน ใช้พิกัดโลกจริงแทน projectField ในเดโม ไอคอนมอนและไอเทมชั่วคราว ปุ่มแผนที่โลกยังเป็นตัวอย่าง |

## เชื่อมเกมและตรวจรับ

1. อ่าน `packages/client/src/view/renderer.ts`, `src/render/README.md`, `src/main.ts` และ `src/scenes/FieldScene.ts` ของ client ทำงานผ่าน RendererFactory, WorldRenderer, HudView ที่มีอยู่ ทดลองสลับจาก createPlaceholderRenderer เฉพาะโหมดพัฒนา เก็บทางกลับไว้ ใช้สไปรต์จริงตาม manifest และปรับสเกลทั้งชุดจากจุดเท้า งานภาพใหม่หรือการเปลี่ยนดีไซน์ต้องส่งให้เจ้าของตรวจ
2. ใช้ `packages/shared/src/data/moves.ts`, warrior.ts และ slime.ts เป็นฐานเวลา ให้ swingAtMs, atMs และ hitStopMs ตรงภาพ ห้ามคัดลอกตัวเลขเดโมทับระบบจริง ภาพตอบสนองล่วงหน้าได้ ผลโจมตี EXP ของดรอป การเก็บ การสวมใส่ และการบันทึกยึดเซิร์ฟเวอร์ ป้องกันแสดงผลซ้ำเมื่อต่อใหม่
3. ใช้ `npm ci` เมื่อเตรียมเครื่องใหม่ จากรากเกมรัน `npm run typecheck`, `npm test`, `npm run build` และ `npm run dev` ตรวจในเบราว์เซอร์ด้วยสองหน้าต่าง โดยหน้าที่สองใช้ `?slot=2` ทดสอบเห็นกัน ล่า เก็บของ เลเวล ต่อใหม่ และดูเวลาแอนิเมชัน แยกผลโหมดจำลองจากเซิร์ฟเวอร์จริง
4. ส่งภาพเทียบกับต้นแบบ ขนาด 1366×768 และ 1920×1080 พร้อมผลทดสอบ รายการไฟล์เดิมที่ใช้ สิ่งที่ยังขาด สาขาและ commit ลง coord/ บนสาขาเกม ขอภาพที่ขาดโดยแจ้งขนาด พิกัดยึด จำนวนเฟรม เวลา และภาพหน้าจอปัญหาให้ Codex ผ่าน GitHub อย่าเปิดระบบจริงหรือ deploy ระหว่างงานนี้
