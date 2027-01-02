# เกม 2 ภาษา (G15.79)

เจ้าของสั่ง 2 ม.ค. 2027 · ไทยเป็นต้นฉบับ อังกฤษเป็นคำแปล

- เขียนข้อความในเกมเป็นภาษาไทยในไฟล์เดิมตามปกติ ไม่ต้องเรียกฟังก์ชันแปล
- `npm run build -w @upclass/client` สร้างหน้าไทยเหมือนเดิม แล้วสร้างหน้าอังกฤษที่ `dist/en/*.html` โดยแทนข้อความไทยทีละข้อความจาก `i18n/en/*.json`
- เซิร์ฟเวอร์เลือกหน้าให้: ภาษาที่ผู้เล่นกดเลือก → ภาษาที่บัญชีจำไว้ → ภาษาของเบราว์เซอร์
- สวิตช์: หน้าอังกฤษและปุ่มเลือกภาษามีเมื่อ build ด้วย `UPCLASS_ENGLISH=1` เท่านั้น ไม่ตั้ง = เกมไทยเหมือนเดิมทุกอย่าง
- ลองตอนพัฒนา: ตั้ง `UPCLASS_LANG=en` ก่อน `npm run dev` · คำแปลอ่านตอนเปิด แก้คำแล้วต้องเปิดใหม่
- ข้อความที่เซิร์ฟเวอร์ส่งมาแปลตอนถึงเครื่องผู้เล่น ไฟล์ต้นทางที่นับอยู่ใน `server-words.ts` · ไฟล์เซิร์ฟเวอร์ใหม่ที่มีข้อความถึงผู้เล่นให้เพิ่มชื่อในนั้น
- คำอังกฤษยาวเกินช่อง: ทำคำให้สั้นก่อน จำเป็นจริงค่อยเพิ่มกฎใน `layout/game.css` (หน้าไทยไม่โหลด)
- ประกาศอัปเดตทุกครั้ง (`UPDATE_NEWS`) ต้องมีบรรทัดอังกฤษใน `en/news.json` ไม่เกิน 160 ตัวอักษร ไม่มีลิงก์
- `packages/client/test/i18n.test.ts` ไม่ผ่านถ้าข้อความไทยใหม่ไม่มีคำแปล
- ของใหม่ต้องมีคำอังกฤษด้วย: `node --import tsx packages/client/i18n/check.ts` บอกข้อความที่ขาด · เพิ่มใน `i18n/en/` ไฟล์ที่ตรงเรื่อง

## รูปแบบคำแปล

คีย์คือข้อความไทยตรงตัว ค่าที่แทรกเขียนเป็น `{0}` `{1}` ตามลำดับในข้อความไทย

```json
{
  "ตกลง": "OK",
  "เหลือ {0} วินาที": "{0} s left",
  "ล่า {0} {1} ตัว": "Hunt {1} {0}",
  "ได้ {0} ชิ้น": "{0} {0#piece|pieces}",
  "@client/src/ui/shop-d2.ts": { "ซื้อ": "Buy" }
}
```

- สลับที่ `{0}` `{1}` ได้ ห้ามทิ้งค่าที่จำเป็น
- `{0#piece|pieces}` เลือกคำตามจำนวน
- `"@ท้ายชื่อไฟล์"` ใช้เมื่อคำไทยเดียวกันต้องแปลต่างกันในไฟล์นั้น
- ประโยคที่มีตัวเลขให้เขียนเป็น `ข้อความ ${n}` ก้อนเดียวในโค้ด

## Style guide for the English text

- Short, plain game English. Sentence case for buttons and sentences, Title Case for names of things.
- Buttons are verbs: Buy, Equip, Claim, Accept. Same Thai word, same English word everywhere.
- Small boxes: keep a label about as long as the Thai one. Prefer `Lv. 10`, `s` for seconds, `m` for minutes, `k`.
- Errors say what happened and what to do next. No apologies, no exclamation marks unless the Thai has one.
- Quest dialogue is warm and natural; translate the meaning, not word by word.
- Keep as is: UPCLASS, AUTO, HP, MP, EXP, Lv, ATK, MATK, DEF, STR, AGI, VIT, INT, DEX, LUK, class names (Warrior, Archer, Mage, Assassin, Cleric, Novice), key names (E, Shift, Esc).
- Players' own words (chat, character names, guild names) are never translated.
