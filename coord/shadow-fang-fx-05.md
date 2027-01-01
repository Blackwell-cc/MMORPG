# G5.217 · Shadow Fang ขั้น 5

Codex · codex/gale-dancer-07 · previews/shadow-fang-fx-05/ · เจ้าของรับแสงแล้ว

[คลิป 60 fps](../previews/shadow-fang-fx-05/Shadow-Fang-05.mp4) · [ก่อนฟัน](../previews/shadow-fang-fx-05/before.png) · [ตวัด](../previews/shadow-fang-fx-05/rise.png) · [ปาด](../previews/shadow-fang-fx-05/sweep.png) · [ฟันลง](../previews/shadow-fang-fx-05/finish.png) · [เขี้ยวคู่](../previews/shadow-fang-fx-05/spray.png) · [หลังโดน](../previews/shadow-fang-fx-05/after.png)

- ใช้ combo.js จาก G5.216 และโครงขั้น 3 โดยตรง อ่านปลายมีดขวา ซ้าย ขวา ที่ 170, 350, 540 มิลลิวินาที เพิ่มคมเขียวพิษกับเงาม่วง มีประกายและหยดพิษเมื่อโดนสไลม์เท่านั้น จบด้วยเขี้ยวประกบ
- รัน node previews/shadow-fang-fx-05/build.cjs แล้วเปิด review.html ที่สร้างในโฟลเดอร์เดียวกัน กด F เทียบแสง กด 1–3 หยุดดูจังหวะ A/D หันซ้ายขวา Space เล่นต่อ เลือกฟันโดน พลาด หรือยกเลิก มีภาพช้า ¼ และกล้อง 100%
- ทดสอบซ้ำโดยส่งพาธไฟล์ index.html ในโฟลเดอร์ชั่วคราวให้ build.cjs แล้วส่งชื่อโฟลเดอร์นั้นให้ verify.cjs และ film.cjs ใช้ Playwright กับ Chrome และ FFmpeg
- ตรวจเวลา 0–800 มิลลิวินาทีทีละ 1 มิลลิวินาที ตรวจปลายมีดเทียบโครง ตรวจแสงสองทิศและโหมดพลาดกับยกเลิก ตรวจ G18.177 ด้วยค่าความทึบของสไลม์ใต้ประกายทั้งสาม
- ต่อที่ [ขั้น 6](shadow-fang-field-06.md) ทดสอบในแผนที่จริง ต้องผูกจุดโดนกับผลจากเซิร์ฟเวอร์ ภาพนี้จำลองการโดนเท่านั้น ไม่เพิ่มสถานะพิษ ดาเมจ สิทธิ์อาชีพ หรือแก้เซฟ
