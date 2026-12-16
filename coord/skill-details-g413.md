# G4.13 · รายละเอียดสกิล Warrior แบบ B

Codex รับช่วงหัวหน้าชั่วคราว · codex/g413-skill-details จาก main 4e61e06 · จอง packages/client/src/ui/skill-window.ts, logic/skill-details.ts, client/test/skill-details.test.ts และ previews/g411-live/review.cjs, previews/g413-details · อ่านข้อมูลเกมปัจจุบัน ไม่เปลี่ยนสมดุล คำขอ หรือฐานข้อมูล

## ผลในเกม

[โค้ด f7aead0](https://github.com/Blackwell-cc/MMORPG/commit/f7aead07e7772699aa17042e4d8b7b346ad59a5c) · [แผงรายละเอียด](../packages/client/src/ui/skill-window.ts) · [ค่าที่นำมาแสดง](../packages/client/src/logic/skill-details.ts)

- เลือกสกิลเพื่อดูระดับที่บันทึกแล้วและระดับถัดไป เมื่อจัดแต้มเพิ่ม ผังจะแทรกระดับในแผนก่อนระดับถัดไป เมื่อเต็มแล้วจะซ่อนระดับถัดไป
- ดาเมจกายภาพพื้นฐานมาจาก warriorSkillDamage กับค่าท่าที่ใช้ในเกม ยังไม่หักเกราะหรือรวมผลอื่น อ้างอิง warriorGuardBuff สำหรับโล่ และระยะเวลาของท่าล่อศัตรูสำหรับคำรามท้ารบ
- เงื่อนไขเรียนสกิลถัดไปอ่านจาก growth.ts เครื่องหมายถูกใช้กับระดับที่เซิร์ฟเวอร์ยืนยันแล้วเท่านั้น ระหว่างวางแต้มใช้สีทอง
- โบนัสอื่นที่อิง V53 และสกิลติดตัวที่ยังไม่เปิดมีป้ายตัวอย่าง ไม่เปลี่ยนผลต่อสู้ การบันทึก หรือข้อความเครือข่าย รอ G4.14 และ G5.17 เมื่อยืนยันสูตร G4.5 และ G4.7 ให้ตรวจตารางกับค่าจริงซ้ำ

[แทงเปิดทาง](../previews/g413-details/thrust.png) · [ตั้งโล่ในแผน Lv.4 เทียบ Lv.5](../previews/g413-details/guard-next.png) · [หลังยืนยัน Lv.5](../previews/g413-details/guard-active.png)

## ทดสอบ 16 ธ.ค. 2026

- npm run typecheck และ npm run build ผ่าน
- node --import tsx --test packages/client/test/skill-details.test.ts ผ่าน 4 ข้อ
- node previews/g411-live/review.cjs ใช้ Playwright กับ Chrome, Vite 58917 และเซิร์ฟเวอร์ทดสอบ 28917 ตั้ง G413_OUTPUT เป็นโฟลเดอร์เก็บภาพชั่วคราว ตรวจ 11 สกิล การจัดแต้มหลายท่า ล้างแผน ระดับสูงสุด ยืนยัน โหลดซ้ำ สเตตัสและ Hotbar ผ่าน
- ทดสอบรวม 1,012 ข้อ ผ่าน 1,008 ข้าม 1 TODO 2 ไม่ผ่าน 1 จาก G6.35 ค่า HP และ EXP มอนทุ่งใบอ่อนต่างกันระหว่างเกมกับข้อมูลออกแบบ

Codex · codex/g413-review-save จาก c8d2de5 รับแก้ G4-c6 เฉพาะ previews/g411-live/review.cjs เพื่อแยกเซฟทดสอบเมื่อรันซ้ำ
ตรวจซ้ำผ่านทั้ง localhost:5173 กับเซิร์ฟเวอร์ทดสอบ 28917 และชุดตรวจ 58917 แยกชื่อไฟล์ SQLite ด้วย UUID เพื่อป้องกันชื่อซ้ำเมื่อรหัสโปรเซสถูกใช้ซ้ำ ตรวจหน้าลงทะเบียนพอร์ตเกมปกติ 2567 แยกต่างหากแล้ว
