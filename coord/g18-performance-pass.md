# G18 รอบตรวจความลื่นไหลสำหรับเบต้า

27 ธ.ค. 2026 เจ้าของสั่งตรวจและแก้ความลื่นไหล G18 พร้อมแบ่งทีมเฉพาะทาง. ฐาน main b8e125c4. จองเฉพาะไฟล์ของ Codex และงานตรวจที่ยังไม่เริ่มดังนี้

| ทีม | งาน | ขอบเขตไฟล์ |
|---|---|---|
| ทีมเรนเดอร์ตัวละคร | G18.89 G18.90 | packages/client/src/art/world/novice-item-fit.mjs, novice-outfit.mjs และเทสต์เฉพาะส่วนนี้ |
| ทีมเอฟเฟกต์ต่อสู้ | G18.91 | packages/client/src/art/world/codex/warrior-v99g/warrior-play-v102/light.mjs และ warrior-play-v102b/quake.mjs และเทสต์เฉพาะส่วนนี้ |
| ทีมเครือข่าย | G18.95 | ตรวจ read-only โค้ด state/compact/near และเครื่องมือ load; เสนอวิธีแก้ที่ไม่ทับงานอื่นก่อน จองไฟล์เพิ่มถ้าต้องแก้ |
| หัวหน้าทีม | G18.3 G18.98 | ตรวจเครื่องมือ e2e และวัดแผนที่/โหลดบนเซฟแยก, รวมหลักฐาน/เทสต์/ส่งต่อ; ไม่แก้ภาพใหม่หรือ schema โดยพลการ |

G18.80 G18.88 G18.93 และ G18.94 มีขอบเขตทีม Claude ที่เกี่ยวเนื่องกัน ตรวจหลักฐานแบบอ่านอย่างเดียวจนเจ้าของยืนยันให้แก้ร่วม. งาน G18.4/5/6/96/97 ขาดผู้เล่นมนุษย์หรือการทดลองตามระยะเวลาจริง ไม่ปิดแถวด้วยบอทหรือการสมมติ. ทุกทีมใช้ฐานร่วมเดียวกันบนสาขา codex/g18-performance-pass. ไม่หยุดบริการหรือใช้เซฟจริงสำหรับ QA.

G18.91 ขยายเฉพาะ preview ต้นฉบับ light.mjs/quake.mjs คู่กับ runtime file และตัวตรวจ sync-visual-v103.mjs/SOURCE-v103.json ที่อ้าง revision จริง หัวหน้าทีมจะอัปเดต pin หลังมี commit จริง ไม่ข้าม check. ไม่มีการแตะไฟล์ active ของ Claude.
27 ธ.ค. เจ้าของยืนยันให้รับช่วงส่วนทับ Claude โดยประสานและรักษาโค้ดเดิม. G18.93 นำ 0bd52945 2545134c 617c4d69 จาก origin/claude/window-pipelines-5 มาต่อบนฐาน main ล่าสุด แก้ conflict รักษาท่าเดิน leanStride และ class change fx. G18.80/94 ตรวจชุดวอร์มเดิมและแก้เฉพาะจุดที่พิสูจน์ได้ G18.88 วัดเพิ่มบนเครื่องโฮสต์โดยยังรอเครื่องสเปกต่ำจริง. ไม่ overwrite branch Claude.
G18.94 ทีมเรนเดอร์จอง art/class-warm.ts กับ art/first-use-warm.ts เฉพาะ quietSkills/classJobs + targeted test ตามเจ้าของอนุมัติ: แยกงานหลาย pass ใน warm หลังเปลี่ยนอาชีพ คง initial loading และการต่อสู้ ไม่แตะ FieldScene.

## ผลตรวจและขอบเขตส่งต่อ 27 ธ.ค. 2026

ทดสอบด้วย Chrome/ANGLE D3D11 บนโฮสต์ RTX 2060 ใช้เซิร์ฟเวอร์ QA และฐานข้อมูลทดสอบแยกจากเซฟออนไลน์; การจำลอง CPU ช้า 4 เท่าเป็นการวัดภาระในเบราว์เซอร์ ไม่ใช่เครื่องสเปกต่ำจริง. ไม่เปลี่ยนข้อมูลผู้เล่นจริง. ผลการทดสอบและตัวอย่างภาพอยู่ใน [g18-performance-evidence](g18-performance-evidence/).

### การแก้โค้ดที่ตรวจแล้ว

- G18.89–90 `3f29ab51`: วาดช่วงแขน Novice ด้วย affine draw เดียวแทน 8 สามเหลี่ยมต่อช่วง และเก็บ Path2D 4 เส้นใช้ซ้ำ. เทสต์เฉพาะ 14 ข้อผ่าน; เปรียบเทียบภาพ 1,512 กรณี (126 ท่า/หลายชุดและขนาด). ค่าความต่างเฉลี่ยบนพื้นที่ที่วาด 0.65/255 ที่ scale 1 และ 2.71/255 ที่ scale .28. มีความต่างที่ขอบ anti-alias จากรอยต่อเดิม จึงแนบ [ภาพเปรียบเทียบ](g18-performance-evidence/sleeves-before-after.png) และ [ผลตัวเลข](g18-performance-evidence/sleeves-results.json).
- G18.91 `441671da` + `5c0be442`: เก็บรูปทรงเอฟเฟกต์พื้น Warrior ที่สร้างซ้ำไว้ใช้ต่อ โดยแก้ต้นฉบับ preview และ sync runtime ตาม revision จริง. Chrome Canvas 144 กรณีตรงกันทุกพิกเซล. CPU×4 synthetic: fractures 14.60 → 5.35 ms, paintQuake 77.03 → 58.19 ms (ชุดวัดซ้ำ), rock ผลต่างน้อย/แกว่ง. 10 เทสต์ผ่าน. [ตัวเลขเต็ม](g18-performance-evidence/warrior-ground-effects.json).

### เครือข่ายและการโหลด

- G18.95: 30 บอทล่าจริง 45 วินาที warmup + 60 วินาทีวัด, 28 คนในทุ่งและ 2 คนเมือง. ข้อมูล 23.86 KB/s ต่อคน (เป้า ≤20) รวม 715.8 KB/s; tick p95 สูงสุด 8.52 ms (เป้า ≤16), max 15.95 ms. พบ event-loop spike เดี่ยว 144.6 ms, ไม่มี error บอท. [รายงานทีมเครือข่าย](g18-network-95.md). คงรูปแบบข้อมูลเดิมจนมีวิธีลดที่พิสูจน์ความถูกต้องของ state แล้ว; ยังไม่ผ่านเกณฑ์ bandwidth.
- G18.98: วัด cold fetch+decode Chromium 5 Mbps/RTT 80 ms ของชิ้นพื้นที่มองเห็นเริ่มต้น 4 แมพ (รุ่นเดิม→ใหม่): ทุ่ง 3.00→4.83 s, เมือง 5.09→4.77 s, แอ่งเกลือเหมันต์ 1.22→3.11 s, ทุ่งกระดิ่งเกสร 2.13→4.27 s. วัดเฉพาะพื้นเริ่มต้น ไม่ใช่เวลาจอโหลดเกมทั้งหมด. ทดสอบ lossless แล้วไฟล์ใหญ่ขึ้น 9.54–10.20 เท่า จึงคงภาพที่อนุมัติ. [ผลทดสอบและแนวทางต่อ](g18-map-lossless-98.md), [ผลวัด browser](g18-performance-evidence/map-tile-browser.json), [ข้อมูล 22 แมพ](g18-performance-evidence/map-window-assets.json).

### การทดสอบผู้เล่น

- G18.3: Chrome สอง session อิสระร่วมเซิร์ฟเวอร์ QA, 19 มอนใกล้ตัว (7 ตัวอยู่ในจอช่วงเริ่ม), ต่อสู้ครั้งละ 5.8 วินาที 5 รอบ, hitDelta 105 ต่อคน, FPS เฉลี่ย 129.1/124.8, p95 12.6/12.6 ms, max 112.6/329.5 ms, เฟรม ≥50 ms 15/15. [ผลวัด](g18-performance-evidence/two-player-results.json) · [ภาพ](g18-performance-evidence/two-player.webp). ยังมีเฟรมสะดุดและต้องตรวจฉากเห็นมอนครบ 10 ตัว.
- G18.2/4/5/6/96/97: ต้องมีเครื่อง Windows ที่เพิ่งตั้งค่า, การเล่นและฟีดแบคจากเจ้าของ/เพื่อนตามช่วงเวลาจริง, เทียบการเล่น Night Camp จริง และวัด progression หลังสมดุล EXP ล่าสุด. ไม่มีการปิดงานด้วยผลบอทแทนคน.

### G18.93 การลงสีตัวละครเมื่อล้มและเมื่อถูกตี

นำงาน Claude เดิม 0bd52945/2545134c/617c4d69 มาตรวจโดยใช้ตัววาดจริง ตรวจพบการใช้ filter กับภาพประกอบทั้งตัวแล้วค่อยลงสี ทำให้ brightness/sepia/saturate บางช่วงเปลี่ยนพิกเซลและขอบ clip. แก้เพิ่มเติม `6c997e50` ให้รวมแผ่นเฉพาะ grayscale ที่ทดสอบผ่าน และส่ง filter แบบ nonlinear ไปทางวาดเดิม. Mage/Archer ใช้ brightness สำหรับ hit flash จึงยังใช้ทางเดิม. ไม่เปิดตัวเลือก experimental เป็นค่าเริ่มต้น. 28 targeted tests ผ่าน.

ทดสอบ Novice/Warrior hp0/falling/down (สวมอุปกรณ์) 142 ครั้ง, 142 flush, 0 clipFlush, ความต่าง RGB สูงสุด 3/255 และไม่มีค่าต่าง >16. Trace ABBA 8 วินาทีต่อรอบใน Chrome: GPU 996.4/999.8 → 505.5/471.4 ms/s (ประมาณ −51%), p95 12.6/12.6 → 8.4/12.5 ms, mean gaps 10.3/9.7 → 5.1/7.1 ms. พบ max gap 458.8 ms 1 ครั้งในรอบ plate ที่ยังไม่ทราบสาเหตุ. G18.93 จึงเปิดต่อเพื่อวัด spike และ filter hit flash ที่ยังใช้ทางเดิม. [รายละเอียด](g18-performance-evidence/filter-plate-grayscale.md) · [ตัวเลข ABBA](g18-performance-evidence/filter-plate-lie.txt).

### G18.94 หลังเปลี่ยนอาชีพและใช้สกิลครั้งแรก

สาเหตุที่ยืนยันได้ใน warm-up เดิม: สร้าง WarriorView จำลองสำหรับ Archer/Mage โดย `rigBits=0` จึงวาดท่าที่ไม่ถืออาวุธแทนท่าต่อสู้จริงในบาง pass. `49aa60ff` ใช้ `lookBits(classGear(...))` ตามชุดอาชีพจริง (Archer ธนู, Mage คทา+ตำรา) ก่อนวอร์มแต่ละท่า. regression test ที่ root 1/1 ผ่าน และ 3/3 ใน temp overlays. ยังไม่ได้ยืนยันผลเฟรมหลัง kit fix ด้วย A/B ที่เครื่องว่าง.

ทดลองแบ่ง quiet jobs ย่อยและวัดหน้าเกมจริงก่อน kit fix แล้วไม่ผ่านครบ 13 checks: 7/13 ผ่าน; Mage ตอนสลับ 105 ms, idle 267 ms; Archer ตอน idle 477/340/306 ms และ Volley ครั้งแรก/สอง 133/269 ms. เดินทันทีหลังเปลี่ยนอาชีพผ่านในสองคลาส (ไม่มี quiet job ระหว่างเดิน). จึงเก็บ split ไว้เป็นหลักฐานทดลองและคืน scheduling เดิมในโค้ดที่จะส่งตรวจ. ไฟล์ [ผลทดสอบ](g18-performance-evidence/class-profile-split.json), [Mage frame log](g18-performance-evidence/mage-field-frames-split.json), [Archer frame log](g18-performance-evidence/archer-field-frames-split.json). Fixture telemetry ที่แก้การเริ่มจับเฟรมก่อน openChoose อยู่ `D:/upclass-tmp/g18-class-profile-fixture/class-change-live-telemetry.mjs` (syntax ผ่าน ยังไม่ได้รันวัดจริง); patch ทดสอบอยู่ `D:/upclass-tmp/g18-class-kit-patch/split/`. G18.94 ยังเปิดต่อ.

### G18.88 ผู้เล่นจำนวนมากและภาระเครื่อง

การวัด CPU×4 8 และ 30 ผู้เล่นจำลองครั้งใหม่เปิด fixture server ได้ แต่ Vite command lock พบตัว QA 5345 เปิดอยู่. ปรับ harness ชั่วคราวให้ใช้ QA Vite เดิมโดยไม่ปิดโปรเซสอื่นแล้ว; พบงาน typecheck/test จากทีมอื่นบนโฮสต์ทำให้ CPU 9–100% สลับกันตลอด 2 นาที (55 test/typecheck processes ในช่วงสูงสุด). ไม่ได้ผล FPS รอบใหม่ที่แยก workload ได้. [รายละเอียดและคำสั่งทดสอบต่อ](g18-crowd-88.md). ยังต้องวัดบน GPU อ่อนจริงและผู้เล่นจริง.

รอบ G18.3 ซ้ำที่ 1920×1080 หลังใส่ kit fix: 2 Chrome sessions อิสระ, มอนใน state 19 ตัวและเห็นจริง 14/15 ตอนเข้า, 12 ทั้งสองจอหลังเดินรวมกัน. ต่อสู้ 3 รอบ (ประมาณ 17.4 s; จำนวนมอนที่เห็น 8–12 จากมอนตายระหว่างทดสอบ). FPS เฉลี่ย 125.2/124.0, p95 12.6 ms ทั้งคู่, max 46.0/45.9 ms, 0 เฟรม ≥50 ms จาก 2,215/2,267 เฟรม, hitDelta 43/45, browser error 0. ผ่านการวัดอัตราเฟรมร่วมฉากมอน ≥10 บนโฮสต์รอบนี้; รอรวม code branch และทดสอบผู้เล่นจริงตาม G18.4/5. [ผล](g18-performance-evidence/two-player-1920-results.json) · [ภาพ](g18-performance-evidence/two-player-1920.webp).

เจ้าของยืนยันรอบนี้ให้ทำและทดสอบอัตโนมัติให้ครบก่อน เพราะยังไม่สะดวกนัดเจ้าของและเพื่อนทดลองตาม G18.4/5 หรือเครื่องสเปกต่ำจริง. เก็บ gate เหล่านั้นไว้ในกระดานจนมีหลักฐานคนจริง.

รอบ G18.88 เมื่อเครื่องว่างรันซ้ำสำเร็จ 89.2 s ด้วย isolated fixture, Chrome CPU×4, 1366×768 DPR1. 8 ตัวจำลอง + ตัวเอง (เห็น 2+ตัวเอง): ABBA gap mean ปิดคัด 52.26/74.07 → เปิด 29.85/42.19 ms; วาด 9→3. 30 ตัวจำลอง + ตัวเอง (เห็น 5+ตัวเอง): 157.69/102.56 → 49.01/42.32 ms; วาด 31→6. CPU profile 30 ตัวปิด→เปิด: main busy 89.12→54.51 ms/frame, ตัวละคร 44.29→13.28, งาน Chrome นอก JS 16.51→13.93, มอน 12.06→12.73. ระหว่างรันไม่พบงาน Node typecheck/test อื่น; CPU รวม 24–88% รวมโปรแกรม QA เอง. ยืนยันว่าการคัดตัวนอกจอเดิมยังช่วยได้จริง; ฉาก 30 คน CPU×4 ยังต้องลดภาระเพิ่ม. [ผลวัด](g18-crowd-88/player-reach.json) · [รายงาน](g18-crowd-88.md). ยังขาดการ์ดจออ่อนจริงและกลุ่มผู้เล่นจริงตามเกณฑ์.

นำ fixture telemetry patch ไปตรวจซ้ำได้จาก [class-change-telemetry.patch](g18-performance-evidence/class-change-telemetry.patch) (`git apply --unidiff-zero` บนฐานที่ตรงกัน).

รอบ kit-only จริงหลังแก้ `49aa60ff` บน QA (Vite 5345 และ isolated account server 2946) ด้วย telemetry patch ที่ระบุ: 11/13 checks ผ่าน, ไม่มี page error. Mage swap 91 ms, fire ครั้งแรก/สอง 50/25 ms, Archer swap 50 ms, volley 26/67 ms; เริ่มอาชีพพร้อมชุด 4 ชิ้นตามข้อมูลจริงทั้งสอง, body warm keys 2 อันก่อน swap. Archer เดิน 21 ms max ไม่มี warm jobs ระหว่างเดิน แต่ idle warm พบ pierce 373 ms, pierce-mid 201 ms, basic 134 ms. Mage จุด m ไม่ผ่านเพราะ fixture เริ่มเดินหลังข้อความหาย 2,164 ms (รวม warm basic 159 ms ก่อนเดิน); ช่วง idle ที่วัดได้ max 26 ms. Telemetry Archer pierce CPU submit 21.2 ms แต่ rAF gap 373 ms สอดคล้องกับงาน GPU แบบ asynchronous ที่ยังต้องหาสาเหตุ. คง kit-only ที่ผ่าน regression และการใช้สกิลแรกจริง ไม่ส่ง split candidate ที่ยังไม่พิสูจน์. [ผล 13 ข้อ](g18-performance-evidence/class-profile-baseline-kit.json) · [Mage frames](g18-performance-evidence/mage-field-frames-baseline-kit.json) · [Archer frames](g18-performance-evidence/archer-field-frames-baseline-kit.json).

รอบ G18.93 diagnostic ABBA ซ้ำ 8 s/slot หลังแก้เก็บข้อมูล worst-gap: old GPU 983.7/929.8 ms/s, plate 503.4/271.2 ms/s. p95 16.7/26.0 → 8.4/20.5 ms, max 46.0/28.8 → 29.2/22.1 ms. ไม่มี gap ≥50 ms และ plate capacity grows 0 ทั้งสองรอบ. worst plate slot2 มี MajorGC 17.9 ms และ slot3 งาน VSYNC 14.6 ms; ไม่มีหลักฐาน resize ใน steady down. CPU ก่อนวัด 27% หลัง 45% และ trace รอบนี้หนักกว่าเดิม จึงเปรียบเทียบภายในรอบ. ไม่พบ spike 458.8 ms ซ้ำ. คง grayscale ที่ตรวจแล้ว เปิด G18.93 ต่อเฉพาะ nonlinear hit flash และตรวจ capacity ตอนล้มเคลื่อนไหว/อาการเดิมที่ยังระบุเหตุไม่ได้. [รายละเอียด](g18-performance-evidence/filter-plate-grayscale.md) · [trace](g18-performance-evidence/filter-plate-lie-diagnostic.json).

## รุ่นรวมที่ส่งตรวจ

รวม main ล่าสุดที่ตรวจได้ `42c99b91` (Jadecrag Valley) เข้าสาขา `codex/g18-performance-pass` ที่ merge commit `ab0395ae` โดย Git รวม `world.ts` และ Task Board อัตโนมัติ รักษาโค้ดและแมพใหม่ของทีม. ตรวจ `git diff --check origin/main...HEAD` ผ่าน, `node coord/check-task-board.mjs` ยอดตรง 955 งาน, และ `node tools/sync-visual-v103.mjs --candidate --check` 18 โมดูลตรง SHA-256 ต้นฉบับและ HEAD. สาขาเกมรอ Claude ตรวจและรวมตามกติกาทีม. งานออนไลน์ยังไม่ได้ deploy จากรอบนี้.

### Regression รอบรวม

- Source ที่รันทดสอบ `60feb4ca` รวม main `42c99b91`. `npm test` exit 0 ใช้ 1,326,646 ms: 3,296 tests รวมผ่านปกติ 3,270, fail 0, cancelled 0, skipped 24, TODO 2. ทั้งสอง TODO เป็นกรณีทดสอบข้ามน้ำของสวิตช์เดิม/ทาง ข แบบไม่ครบใน field-collision.test.ts ที่มีทาง ข เต็มชุด G6.2 อยู่แล้ว. เทสต์ build JS ตอนล็อกและเปิดทุกผัง 18 ผังผ่านทั้งคู่.
- `npm run test:live-maps` exit 0 ใช้รายชื่อ 25 แมพ เปิด 22 สวิตช์ใน QA: 91/91 ผ่าน, fail 0, skip 0, TODO 0. ครอบคลุมเทสต์ห้อง/มอน/ดรอปที่ถูกข้ามเพราะสวิตช์แมพในชุดหลัก. สองชุดมีรายการทดสอบร่วม จึงไม่รวมเป็นจำนวนข้อไม่ซ้ำกัน. เทสต์ภาพตัวแสดง Warrior รุ่นเก่ายังคง skip ตามเงื่อนไขเดิม.
- รอบแรก TypeScript พบชนิดข้อมูลใน mock test ใหม่ 2 จุด แก้เฉพาะ fixture (`60feb4ca`) และ client typecheck ผ่าน. Shared/server typecheck รอบแรกผ่านเช่นกัน.

งานที่ยังต้องติดตามก่อนปิด G18 เฟสแรก: G18.80/93/94 ตรวจ warm-up GPU และ nonlinear hit flash เพิ่ม, G18.95 ลด payload ให้ ≤20 KB/s และตรวจ COMMIT spike ซ้ำ, G18.98 วัดจอโหลดทั้งเกมก่อน/หลังพื้นละเอียด, G18.2/4/5/6/88/96/97 เกณฑ์บนเครื่องใหม่/สเปกต่ำและเวลาเล่นหรือ feedback จริง. G18.89–91 โค้ดตรวจแล้วพร้อม Claude ตรวจรวม. เจ้าของให้ทำอัตโนมัติก่อนในรอบนี้. ไม่มีการเปลี่ยนเซฟจริงหรือ deploy จากการทดสอบ QA.
- รัน `npm run typecheck` ซ้ำทั้งสาม workspaces หลังชุด live maps: exit 0 ครบ shared, server และ client. [สรุปผลชุดทดสอบ](g18-performance-evidence/regression-results.json). รายงานตัวเลขนี้อ้างอิง source `60feb4ca` ที่ push ไว้แล้ว.
