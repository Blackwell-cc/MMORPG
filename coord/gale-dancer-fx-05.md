# G5.204 · Gale Dancer ขั้น 5

Codex · codex/gale-dancer-sop-01 · previews/gale-dancer-fx-05/ และเอกสารส่งต่อ · ใช้ท่า G5.203 ที่ผ่านแล้ว ตรวจแสงมีดสองมือและมอนสเตอร์ในพรีวิวเท่านั้น ไม่มีการจองรหัสเกมหรือแตะเซฟ

## ตรวจภาพ
ใช้ระยะเวลาและท่าเดิมจาก [ขั้น 4](gale-dancer-attack-04.md) ดู [คลิปเปิดและปิดแสง](../previews/gale-dancer-fx-05/Gale-Dancer-05.mp4) ที่ความเร็วจริงและ ¼ ทั้งโดน พลาด ยกเลิก และกลับด้าน

[ก่อนฟัน](../previews/gale-dancer-fx-05/before.png) · [350 ms ตวัดขึ้น](../previews/gale-dancer-fx-05/rise.png) · [535 ms ปาดข้าง](../previews/gale-dancer-fx-05/sweep.png) · [760 ms ปิดไขว้](../previews/gale-dancer-fx-05/cross.png) · [หลังโดน](../previews/gale-dancer-fx-05/after.png)

แต่ละมืออ่านปลายมีดจากโครงเดิมแยกกัน คมลมสีฟ้าอมเขียวขลิบทอง ขนนกกับประกายกระจายเมื่อโดนสไลม์ จังหวะตัดไขว้นับเป็นเหตุการณ์เดียว โหมดพลาดยังคงรอยมีด โหมดยกเลิกกลับท่าพักจากท่า A

## ทำซ้ำ
รันจากรากคลังที่มีภาพและโครงเดิม สร้างโฟลเดอร์ปลายทางก่อน ต้องมี Node, Playwright, Chrome และ FFmpeg สำหรับบันทึกคลิป

    node previews/gale-dancer-fx-05/build.cjs OUTPUT/index.html
    node previews/gale-dancer-fx-05/verify.cjs OUTPUT
    node previews/gale-dancer-fx-05/film.cjs OUTPUT

เปิด OUTPUT/index.html ใช้ F เปิดปิดแสง, 1–3 ไปจังหวะโดน, Space หยุด, ลูกศรซ้ายขวาเลื่อนเฟรม, A/D หัน กดช้า ¼ เพื่อดูการตามคม

ผลโดนเป็นเหตุการณ์จำลองในหน้าตรวจ ยังไม่ปรับระยะ ดาเมจ เซิร์ฟเวอร์หรือเบต้า เจ้าของรับแสงแล้ว ไป [ขั้น 6](gale-dancer-field-06.md)
