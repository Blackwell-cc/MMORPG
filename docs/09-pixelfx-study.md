# pixelfx — เครื่องมือเอฟเฟกต์สกิลที่เก็บไว้ปรับใช้

วันที่ศึกษาและติดตั้ง: 9 ธันวาคม 2026

## Confirmed — คำสั่งเจ้าของ

เจ้าของส่ง [คู่มือ Pixel Effects ของ OOSKILL](https://www.ooskill.dev/learn/guides/pixel-effects-free) ให้ศึกษา เก็บความรู้เรื่องแอนิเมชัน/เอฟเฟกต์สกิลสำหรับปรับให้เข้ากับเกม และอนุญาตให้ทำตามขั้นตอนติดตั้งได้เลย การส่งแหล่งนี้ยังไม่ใช่การเลือกภาพพิกเซล สี ท่าทาง หรือเอฟเฟกต์ทั้งหมดให้ MMORPG

## แหล่งและสิ่งที่ศึกษา

- ต้นทางคือ [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx) ของ Patch; OOSKILL เป็นผู้เขียนคู่มือภาษาไทย
- เวอร์ชันที่ตรวจจริง: package `0.3.1`, commit `5294518ce7c72e48b6100a744596e0acf57f2826` ตรงกับเวอร์ชันอ้างอิงของบทความ
- อ่าน `skills/pixelfx/SKILL.md`, `docs/AUTHORING.md`, เครื่องมือ render/check/act และ LICENSE/NOTICE ของ checkout นี้
- ไลบรารีระบุเอฟเฟกต์ 244 แบบใน 21 หมวด เป็น JavaScript วาดลงบัฟเฟอร์สีและแสง ปรับ palette, seed, flip, angle และแสงได้ ส่งออก PNG โปร่งใสพร้อม JSON แบบ Aseprite หรือใช้โค้ดในเกม JavaScript ได้
- แยกเอฟเฟกต์เดี่ยว (`createFx`) จากท่าที่มีตัวละครและเป้าหมาย (`createAct`): ข้อมูล act ระบุง้าง ปล่อย โดน หยุดภาพ และคืนท่า ตัวละครสาธิตไม่ได้เป็นภาพตัวละครเกมที่เจ้าของเลือก
- แก่นวิธีทำคือค้นของเดิมก่อน ปรับตัวเลือกเมื่อพอใช้ได้; ถ้าสร้างใหม่ อ่าน contract ร่าง เรนเดอร์ เปิดภาพ แก้จุดอ่อนอย่างน้อย 3 รอบ และใช้ตัวตรวจ ไม่ประเมินจากโค้ดอย่างเดียว

## ติดตั้งแล้วบนเครื่องนี้

| รายการ | ตำแหน่ง/สถานะ |
|---|---|
| สกิล Codex | `C:/Users/Phanu/.codex/skills/pixelfx/SKILL.md` — ติดตั้งและตรวจรูปแบบผ่าน ใช้ได้ตั้งแต่เทิร์นถัดไป |
| checkout ของ Codex | `C:/Users/Phanu/.codex/vendor_imports/pixelfx` — commit ตามข้างบน |
| คู่มือสร้างเอฟเฟกต์ | `docs/AUTHORING.md` ใต้ checkout pixelfx |
| ไฟล์ทดลอง | `records/` ใต้ checkout pixelfx เป็น output ที่ Git ignore |
| สกิล Claude | พบของเดิมที่ `C:/Users/Phanu/.claude/skills/pixelfx/SKILL.md` อ้าง source `D:/pixelfx`; รอบนี้ไม่ได้แก้ |
| เครื่องมือ | Node `v24.18.0`, Git และ ffmpeg พร้อมใช้ ไม่ต้อง npm install สำหรับ render/check |

ใช้ skill-installer ติดตั้งจาก Git โดยตรึง commit ข้างบน ปรับ local copy ให้ชี้ checkout จริง ย้าย compatibility เข้า metadata ให้ validator ของ Codex รับได้ เก็บ LICENSE/NOTICE และตัดส่วนเสนอแพลตฟอร์มเผยแพร่ Patch ออกจากคำแนะนำสกิล เพราะไม่เกี่ยวกับงานนี้ ต้นฉบับ upstream ยังอยู่ครบใน checkout ไม่ติดตั้ง Patch CLI หรือเผยแพร่เกม

## ผลทดลองจริง

รันจาก checkout ของ pixelfx:

```powershell
node tools/list.mjs slash
node tools/render.mjs fire/torch --gif --sheet
node tools/render.mjs melee/sword-slash --gif --sheet
node tools/render.mjs holy/heal --gif --sheet
node tools/check.mjs fire/torch melee/sword-slash holy/heal
node tools/act.mjs melee/sword-slash
node tools/act.mjs melee/sword-slash --mp4
node tools/render.mjs fire/torch --sheet --opts '{"palette":["#0c1430","#1f4f94","#58b4ec","#d8f4ff","#ffffff"]}' --out records/recolored
```

- ตัวตรวจ: **3 pass, 0 fail, 0 warnings** สำหรับสามเอฟเฟกต์ข้างบน ไม่ใช่ผลตรวจทั้งไลบรารี
- สร้าง GIF, contact sheet และ PNG+JSON ของทั้งสามแบบสำเร็จ; ตัวอย่าง act สร้าง MP4 113 เฟรม และภาพลำดับ 21 จังหวะได้
- เปิดดู contact sheet ของไฟ ฟันดาบ ฮีล ไฟเปลี่ยนสี และลำดับ act แล้ว ไฟเปลี่ยนเป็นสีน้ำเงินได้ การฟันมีง้าง/ปล่อย/คืนท่าแยกให้ศึกษา
- ตรวจ PNG ทั้งสามเป็น RGBA มี alpha ตั้งแต่ 0 ถึง 255; JSON มีขนาดเฟรม pivot, fps, loop และจำนวนเฟรมตรงกับ output: torch 60, sword-slash 24, heal 58 เฟรม
- ตรวจสกิลด้วย `skill-creator/scripts/quick_validate.py`: `Skill is valid!`
- ยังไม่ได้สร้างเอฟเฟกต์ใหม่ จึงไม่มีการอ้างว่าทำ refinement 3 รอบแล้ว ภาพ/วิดีโอที่สร้างเป็นตัวอย่าง upstream ยังไม่ได้ทดลองใน runtime MMORPG หรือวัดประสิทธิภาพปาร์ตี้

## Proposed — วิธีนำมาใช้กับเกมเรา

1. เลือกสกิลตัวอย่างหนึ่งสกิลหลังมีแนวภาพ/กล้องและตัวละครอ้างอิงที่ยืนยันแล้ว ค้นใน melee/impacts/moves ก่อนปรับหรือเขียนใหม่
2. ทำ contract ร่วมกับตัวละคร: ความละเอียดและสเกล จุดยึดเท้า/มือ/อาวุธ ทิศทาง ระยะโจมตี เวลาง้าง/โดน/คืนท่า ชั้นหน้า-หลัง และเวลาหมดเอฟเฟกต์ ไม่คัดสเกลตัวละครสาธิตมาใช้ตรง ๆ
3. เลือกโค้ดสดหรือ sprite sheet ตาม stack และผลวัด สำหรับการล่าที่มีหลายตัวพร้อมกัน ให้ทดสอบ CPU, texture memory, จำนวนเอฟเฟกต์ และการอ่าน telegraph จริงก่อนขยายชุด
4. ใช้ timing เป็นข้อมูลภาพเพื่อให้จังหวะตรงกับผลต่อสู้ที่เซิร์ฟเวอร์ยืนยัน ดาเมจ/ฮีล/สถานะต้องมาจาก simulation ของเรา ห้ามให้ act หรือภาพสไปรต์ตัดสินผล
5. hit-stop ในเกมออนไลน์หยุดเฉพาะการนำเสนอที่เหมาะสม ไม่หยุดเซิร์ฟเวอร์ network tick หรือเวลาคูลดาวน์ตามตัวอย่าง single-player แยกเวลาภาพจากเวลาจริง
6. ทดสอบทั้งฉากมืดและสว่าง: แสงที่ bake ใน sheet อาจอ่านต่างจาก additive light สด ปรับความสว่างให้ยังเห็นมอน ทางเดิน เป้าหมาย และวงเตือน ไม่ใช้ขนาดแสงแทน hit area

## สิทธิ์และขอบเขต

[LICENSE](https://github.com/patch-gg/pixelfx/blob/main/LICENSE) เป็น MIT ใช้เชิงพาณิชย์และดัดแปลงได้โดยคง copyright/license เมื่อแจกจ่ายส่วนสำคัญ; [NOTICE.md](https://github.com/patch-gg/pixelfx/blob/main/NOTICE.md) ระบุเครดิต Hugo Duprez/Sprite Fusion และ Hollow Crown ที่ต้องติดตามเมื่อใช้ส่วนเกี่ยวข้อง ฟอนต์ Patch Pixel ใน `gallery/fonts` ไม่อยู่ใต้ MIT และไม่ให้นำไปใช้ต่อในเกม

## Open — ยังไม่เลือก

สกิลแรกที่จะใช้ เอฟเฟกต์/สี/สเกลจริง รูปแบบกล้อง วิธีนำเข้า งบเอฟเฟกต์ต่อฉาก และการจับคู่กับแอนิเมชันตัวละคร ยังต้องเลือกตามงานถัดไป รอบนี้เป็นการติดตั้งและศึกษา ไม่เปลี่ยนโค้ดเกม สถานะออนไลน์ หรือ deployment
