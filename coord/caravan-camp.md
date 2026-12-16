# ค่ายกระโจม · G9.39 → G9.40

เจ้าของเลือก [ภาพที่สอง](../art/final/caravan-camp/selected.png) และให้สร้างแมปจริง ใช้ภาพเต็มตามที่เลือก วางค่ายไว้ใต้หมู่บ้าน ระหว่างหอคอยกับกังหันกลางผา โค้ดเกมทดสอบในเครื่องแล้ว รอหัวหน้า Claude Code ตรวจรวมและเปิดพร้อมแมปข้างเคียง

![แผนที่ค่ายจากเกมทดสอบ](../previews/caravan-camp/evidence/caravan-camp-01-map.jpg)

[จุดเริ่มกลางทางแยก](../previews/caravan-camp/evidence/camp.jpg) · [ลานหน้ากระโจม](../previews/caravan-camp/evidence/tents.jpg) · [ผังและขอบชน](../art/final/caravan-camp/layout.json) · [ชั้นบังตัว](../art/final/caravan-camp/manifest.json) · [พิกัดแก้ไขได้](../previews/caravan-camp/plan.mjs) · [ที่มาภาพ](../previews/caravan-camp/source.md)

## ประตูทั้งสาม

วงรัศมี 72 หน่วย จุดรับแยกจากวงเพื่อกันย้ายกลับทันที ไม่มีประตูใต้หรือดันเจี้ยนเพิ่ม ตัวเลขในตารางใช้ตรวจคู่ทางตามผังโลกเท่านั้น

| คู่ทาง | วงในค่าย → จุดรับในค่าย | คู่ตรงข้ามและผลทดสอบ |
| --- | --- | --- |
| 05 ด่านเกวียน | [เหนือ](../previews/caravan-camp/evidence/camp-north.jpg) 4104,623 → 4079,903 | [ใต้หมู่บ้าน](../previews/caravan-camp/evidence/town-south.jpg) 3840,4010 → 3840,3770 ไปกลับได้ |
| 13 ทางคาราวาน | [ตะวันตก](../previews/caravan-camp/evidence/camp-west.jpg) 437,2291 → 835,2340 | [ตะวันออกหอคอย](../previews/caravan-camp/evidence/tower-east.jpg) 4524,1400 → 4280,1420 ไปกลับได้ |
| 12 ทางเลียบผา | [ตะวันออก](../previews/caravan-camp/evidence/cliff-locked.jpg) 7550,2291 → 7216,2286 | รอฝั่งตะวันตกของกังหันกลางผา ป้ายและแผนที่ขึ้นล็อก คง `to: null` เซิร์ฟเวอร์ไม่ออกตั๋ว |

ผัง `caravan-camp-01` ขนาด 8208 × 4617 อิงสัดส่วนเขตบน World Map พื้นที่ราว 1.14 เท่าของทุ่งใบอ่อน ขอบชน 87 จุด เรือนยอด 29 จุดและรูปทรงบังกระโจมกับเกวียน 6 ชิ้น มีลานสำคัญ 5 แห่ง เผื่อทางเดินเข้าหามอนจากหลายด้าน

## วิธีรับงานสำหรับ Claude Code

[คอมมิตเกม 5f73e7a](https://github.com/Blackwell-cc/MMORPG/commit/5f73e7ac519b0b78bd3a4c4121be1f91e79aa4b3) อยู่ใน `codex/caravan-camp-game` ประกอบด้วย packages และ tools/e2e ทดสอบบนฐาน 9731e6b กับชุดแมปก่อนหน้า ให้ทำในสาขาตรวจรวมจาก main ที่มีภาพชุดนี้ หลังรวม [G9.30](visual-handoff-meadow-live.md) 343587d → [G9.33](visual-handoff-hollowwood.md) 03f342e → [G9.36](west-fields.md) 2e16ef4 หรือโค้ดเทียบเท่าครบแล้ว หยิบเฉพาะคอมมิตค่ายเพื่อเลี่ยงการรวมงานเก่าซ้ำ

```sh
git fetch origin main codex/caravan-camp-game
git show --stat 5f73e7ac519b0b78bd3a4c4121be1f91e79aa4b3
git cherry-pick 5f73e7ac519b0b78bd3a4c4121be1f91e79aa4b3
npm run typecheck
npm run build
node --import tsx previews/caravan-camp/check.mjs
node --import tsx --test --test-reporter=tap packages/server/test/world/caravan-camp.test.ts packages/server/test/world/west-fields.test.ts packages/server/test/world/links.test.ts packages/shared/test/rules/town-01.test.ts packages/client/test/v71-art.test.ts
node --import tsx tools/e2e/meadow-gates.mjs --camp
node --import tsx --test --test-concurrency=5 --test-reporter=tap "packages/*/test/**/*.test.ts"
node coord/check-task-board.mjs
```

สคริปต์ `--camp` ใช้เซฟ SQLite ชั่วคราวและเปิดสามสวิตช์เฉพาะฝั่งทดสอบ ใช้ Playwright ใน previews/npc-motion-v71 หรือตั้ง PLAYWRIGHT_DIR และ CHROME_PATH ตามเครื่อง ใช้พอร์ต 29427 และ 29428 เปลี่ยนพอร์ตเซิร์ฟเวอร์ด้วย MEADOW_TEST_PORT ได้ ไคลเอนต์ตามห้องที่เซิร์ฟเวอร์ระบุหลัง wrong-map ครั้งแรกตามปกติ

หากลองด้วยมือ ให้ตั้ง `UPCLASS_HOLLOWWOOD=1`, `UPCLASS_WEST_FIELDS=1` และ `UPCLASS_CARAVAN_CAMP=1` ให้ตรงทั้งเซิร์ฟเวอร์ทดสอบและ Vite ตอนเริ่มหรือ build หากขาดค่าใดค่าหนึ่ง ห้อง `caravan-camp` จะปิด ทางเข้าสองฝั่งปิด และเซฟที่ค้างในค่ายจะกลับเข้าหมู่บ้าน ใช้ระบบเซฟและตั๋วเดิม ไม่มี migration หรือข้อความเครือข่ายใหม่ คงค่าเริ่มต้นปิดจนตรวจรวม

ไฟล์เกมพร้อมใช้ในคอมมิตแล้ว หากแก้ผังภายหลัง ให้ปรับ plan.mjs แล้วเรียก `node previews/caravan-camp/build.mjs` เพื่อสร้างไฟล์ภาพและผังใน art จากนั้นเรียก `node previews/caravan-camp/build.mjs --install` ในสาขาเกมเพื่อติดตั้งผังและทะเบียนภาพ ตรวจ [SHA-256](../art/final/caravan-camp/hashes.json) ของต้นฉบับและ WebP ก่อนส่ง

## ผลตรวจและงานต่อ

- typecheck และ build ผ่าน มีคำเตือนชุด JavaScript 2485 kB ติดตามใน G9.38
- ตรวจผังผ่าน 32 เส้นทาง ทางตรง 5 จุดและวงทั้ง 3 ทดสอบชุดเฉพาะ 30 รายการผ่านทุกชุดสวิตช์ทั้ง 8 แบบ เดินในเบราว์เซอร์ไปกลับสองคู่รวม 4 เที่ยว เปิดแผนที่ด้วย M กลับเข้าเกมตรงจุดรับ และเดินเข้าวงผาโดยไม่ย้ายห้อง
- ชุดรวม 1014 รายการ ผ่าน 1010 ข้าม 1 ค้าง TODO เดิม 2 ไม่ผ่าน 1 เรื่องเดิม G6.35 ค่า HP/EXP ของ bun.sprout ในเกม 130/17 กับข้อมูลทดสอบ 144/16 รอบนี้ไม่ได้แก้สมดุลมอน
- G9.40 ตรวจรวมทั้งสองฝั่งและสถานะใน G9.12–13 ก่อนเปิดจริง ระดับ 6–9 เป็นคำแนะนำทดลอง ไม่มีมอนสเตอร์หรือตัวละครประจำค่ายเพิ่ม งานสมดุลและจุดเกิดแยกตาม G6.29
- G9.41 ภาพพื้นจากไฟล์ 1672 × 941 ใช้ WebP 1920 × 1080 ร่วมกับแผนที่ย่อ จึงนุ่มเมื่อกล้องอยู่ใกล้ เสนอให้เทียบรายละเอียดกระโจมและพื้นกับหมู่บ้านที่ระยะเล่นจริงก่อนผลิตภาพละเอียดแยกชั้น
