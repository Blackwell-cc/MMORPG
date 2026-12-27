# พื้นศาลาม่านเงา · G9.108

27 ธ.ค. 2026 · เจ้าของขอให้รายละเอียดพื้นเกมเหมือนภาพต้นแบบที่รับไว้ โดยเพิ่มเศษหิน ดอกไม้เล็ก กลีบดอกไม้ หญ้าและความหลากหลายของพื้น · codex/shadowveil-ground-detail จาก main 7bb2f959

[ภาพต้นแบบเดิม](../art/final/shadowveil-pavilion/selected.png) · [วัสดุพื้นใหม่ 4 แบบจาก Image Gen](../art/final/shadowveil-pavilion/floor-detail.png) · [ภาพแมปหลังแก้](../previews/shadowveil-ground-detail/overview.jpg)

## วิธีผลิต

- วัสดุพื้นดินป่าสนธยา พื้นกลีบเหมย พื้นน้ำค้างแข็ง และพื้นทางเดิน ใช้รายละเอียดจากภาพ Image Gen โดยตรง
- ทำรอยต่อของวัสดุให้ต่อเนื่อง ผสมพื้นที่ดอกไม้และมอสด้วยการกระจายแบบกำหนดซ้ำได้ ไล่สีพื้นเย็นบริเวณใต้ ปูเท็กเจอร์ในหน่วยโลกต่อเนื่องทั้ง 70 แผ่น
- รายละเอียดขนาดเล็กฝังบนชั้นพื้น จึงเดินได้ตามเดิม ผัง 1,643 วัตถุ ขอบชน ประตู จุดเกิด และข้อมูลมอนสเตอร์เหมือนฐานทุกไบต์
- อัปเดต floor.webp, ground/*.webp และภาพแผนที่ย่อยที่อ้างอิง ผลิตผังเดิมกับพื้นใหม่ให้ภาพสอดคล้อง
- ขนาดภาพพื้น WebP รวม 17.38 MB (เดิม 7.83 MB) แผ่นใหญ่สุด 304 KB ใช้ระบบโหลดแยกแผ่นเดิม งานวัดโหลดบนเครือข่ายช้ายังแยกจากงานภาพนี้

## หลักฐาน

[เทียบมุมกระจก](../previews/shadowveil-ground-detail/compare-mirror.jpg) · [เทียบป่ากลางแมป](../previews/shadowveil-ground-detail/compare-grove.jpg) เป็นภาพจัดจากไฟล์พื้น/วัตถุจริงเทียบที่พิกัดและกล้อง 1:1 เดียวกัน

Chrome ใช้ไคลเอนต์จริงและเซิร์ฟเวอร์ทดสอบที่ไม่มีมอน (เซฟทิ้งได้) เดินจากจุดเกิดใต้ไปหน้ากระจกและป่ากลางแมปทั้งพื้นก่อนและหลังแก้ ภาพเก่าขอผ่าน override ของไฟล์เดิมจาก Git จึงเทียบในรุ่นเกมเดียวกัน

[เกมจริงก่อน](../previews/shadowveil-ground-detail/before-mirror.jpg) · [เกมจริงหลัง](../previews/shadowveil-ground-detail/after-mirror.jpg) · [ป่ากลาง](../previews/shadowveil-ground-detail/after-grove.jpg) · [ประตูใต้](../previews/shadowveil-ground-detail/after-south.jpg)

ตรวจ Typecheck และ build ผ่าน เช็กพื้นครบ 70 แผ่น 123 รอยต่อ ตรวจไฟล์ภาพ runtime 97 ชิ้น และเดินจริงทั้งสองรุ่นผ่าน ไม่มีการแก้เซฟจริง โค้ดเกม หรือเปิดเบต้าในรอบปรับภาพนี้

## สร้างซ้ำและตรวจ

```powershell
node previews/shadowveil-ground-detail/terrain.mjs
node previews/shadowveil-ground-detail/publish.mjs
py -3.11 previews/shadowveil-ground-detail/check.py
node --import tsx previews/shadowveil-pavilion/check.mjs
node previews/shadowveil-ground-detail/play.mjs
```

ตั้ง PLAYWRIGHT_DIR และ CHROME_PATH ตามเครื่อง สำหรับแผนที่ต่อไปให้กำหนดสเกลเท็กเจอร์จากมุมกล้องเล่นจริง และรายละเอียดที่ไม่ชนแยกบนชั้นพื้น เพื่อคงความคมและความหนาแน่นจากภาพ Image Gen

รอเจ้าของตรวจภาพแก้และหัวหน้ารวบรวมรุ่นออนไลน์
