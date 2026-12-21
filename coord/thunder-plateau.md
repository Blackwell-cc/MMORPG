# G9.79–80 ที่ราบอัสนีบาต V3 · S-02

Codex · 20 ธ.ค. 2026 · codex/thunder-plateau · 8eea9719 · รอตรวจรวมกับเกมจริง

เจ้าของเลือก [ภาพ V3](../art/final/thunder-plateau/selected.png) ยืนยันผากลางสำหรับเดินอ้อม เอฟเฟกต์สายฟ้าและประตูเหนือไปหอคอย

[ภาพรวมจากผังเกม](../previews/thunder-plateau/overview.jpg) · [ชิ้นภาพ](../previews/thunder-plateau/pieces.png) · [แผนที่โลก](../previews/thunder-plateau/atlas.jpg) · [แผนที่ M](../previews/thunder-plateau/local.jpg)

### ผังและการเดิน

- thunder-plateau-01 ขนาด 7,136 × 4,014 หน่วย พื้นที่ตามเส้นเขต S-02 ประมาณ 2.20 เท่าของหอคอยและ 86.5% ของแอ่งจันทร์สะท้อน ทางแยกล้อมผากลาง มี [ช่องเว้าด้านใน](../previews/thunder-plateau/hollow.jpg) และ [ทางโค้งใต้ผา](../previews/thunder-plateau/bend.jpg)
- [หอคอยด้านใต้](../previews/thunder-plateau/tower.jpg) thunder-pass (2400,2420) รับผู้เล่น (2400,2150) ↔ [ที่ราบด้านเหนือ](../previews/thunder-plateau/north.jpg) tower-pass (3568,294) รับผู้เล่น (3568,584) เปิดทางเฉพาะช่องเสาคู่ ไม่เปิดทางอื่นของ S-02
- สาขานี้รวม codex/moon-mirror 6215fc47 ไว้ที่ 215c3466 แล้ว เพื่อทดสอบหอคอยครบสี่ด้าน รักษาระดับมอนและกฎคลาสจาก main ไว้ ตรวจรวมสาขานี้ได้โดยไม่ต้องนำโค้ดแอ่งจันทร์มาลงซ้ำ สวิตช์ฝั่งตะวันตกและใต้แยกกัน
- เสนอป้ายแนะนำ Lv.27–32 ต่อจากหอคอย Lv.21–27 ยังไม่ได้กำหนดมอนสเตอร์ จุดเกิด ดรอปหรือบอสในแมปนี้ ไม่มี DB migration หรือข้อความเครือข่ายใหม่

### ภาพและเอฟเฟกต์

ภาพต้นฉบับอยู่ใน art/final/thunder-plateau พร้อม sources.json พื้นและถนน 48 ชิ้น ภาพวัตถุโปร่งใส 17 ชิ้น วาง 1,133 จุด ภาพและขอบชนผาใช้เส้นรอบรูปจากชิ้นเดียวกัน ไม่ต้องนำภาพรวมมาวางทับ

[เสาคู่](../previews/thunder-plateau/rods.jpg) · [แท่นไฟฟ้า](../previews/thunder-plateau/orb.jpg) · [กำแพง](../previews/thunder-plateau/wall.jpg) · [ต้นไม้](../previews/thunder-plateau/tree.jpg)

paint-thunder.ts วาดสายฟ้าเฉพาะวัตถุในกล้อง มีประกายผลึกและเศษหินลอยเหนือพุ่มไม้ หยุดการเคลื่อนไหวตาม prefers-reduced-motion ไม่มีผลต่อดาเมจ

### วิธีตรวจในเครื่อง

เปิด UPCLASS_HOLLOWWOOD, UPCLASS_WEST_FIELDS และ UPCLASS_THUNDER_PLATEAU เป็น 1 ตรงกันทั้ง build ไคลเอนต์และเซิร์ฟเวอร์ เมื่อขาดตัวใดตัวหนึ่ง ห้องจะปิด แนวใต้หอคอยกลับสภาพเดิม และเซฟที่อยู่ในห้องนี้กลับเข้าเมืองตามกฎเดิม

```sh
npm run typecheck
node --import tsx previews/thunder-plateau/check.mjs
node --import tsx previews/thunder-plateau/routes.mjs --locked
node --import tsx previews/thunder-plateau/routes.mjs
node --import tsx --test packages/client/test/thunder-effects.test.ts packages/shared/test/rules/collision.test.ts packages/server/test/world/thunder-plateau.test.ts packages/server/test/world/west-fields.test.ts
```

ทดสอบ Chrome จากรากคลัง กำหนด PLAYWRIGHT_DIR ให้ชี้ไปที่โฟลเดอร์ที่มี Playwright และ CHROME_PATH ที่ไฟล์ Chrome ตั้งสวิตช์ครบตาม play.mjs สำหรับทดสอบ 17 แมป ใช้เซิร์ฟเวอร์เฉพาะ 127.0.0.1 พอร์ต 29943 รหัสสุ่มและ SQLite ชั่วคราว

```powershell
$keys=@('HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS','WILDWOOD','POLLEN_BELLS','WIND_RISE','MOON_MIRROR','THUNDER_PLATEAU')
foreach($k in $keys){[Environment]::SetEnvironmentVariable(('UPCLASS_'+$k),'1','Process')};
npm.cmd run build
node previews/thunder-plateau/play.mjs packages/client/dist
node previews/thunder-plateau/play.mjs packages/client/dist --tower
```

สร้างภาพซ้ำด้วย node ที่ previews/thunder-plateau ตามลำดับ sprites.mjs → terrain.mjs → compose.mjs → install.mjs แล้วตรวจ check.mjs ผ่าน tsx

ผลตรวจในเครื่อง · typecheck และ build ผ่าน ชุดตรวจ 130 ข้อผ่านทั้งปิดและเปิด ครบ 67 ไฟล์ที่ใช้ในเกมพร้อมมินิแมปและผัง เดินถึง 78.01% ของพื้นที่รวม ตรวจเส้นทาง 272 คู่ระหว่างแมป เดินจากจุดรับไปทางออก 104 ครั้ง เดินภายในแมป 56 เส้นทางและตรวจว่าต้องอ้อมผาจริง Chrome เข้าออกผ่านหอคอย ตรวจลานเสาคู่ แท่นอัสนี ทางโค้ง ต้นไม้ กำแพง และช่องเว้าผา ผู้เล่นเดียว ยังไม่ได้เปิดเบต้าหรือทดสอบสองเครื่อง
