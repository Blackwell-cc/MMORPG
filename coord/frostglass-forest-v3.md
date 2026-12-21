# G9.91–92 แอ่งเกลือเหมันต์ V3 ป่าสนหนาว

เจ้าของรับภาพ V3 และสั่งสร้างจริงพร้อมเปิดเบต้า สาขา codex/frostglass-forest-v3 จาก main f9fa298d รวมงาน G9.89–90

[ภาพที่เลือก](../art/final/frostglass-basin-v3/selected.png) · [ภาพ World Map ที่เลือก](../art/final/frostglass-basin-v3/selected-world.png) · [ภาพจากผังจริง](../previews/frostglass-forest-v3/overview.webp) · [World Map ในเกม](../previews/frostglass-forest-v3/atlas.jpg)

- ขนาด 7,840 × 4,410 หน่วย เท่ากับผัง E-05 ที่รับ รหัสห้อง frostglass-basin-01 ไม่เปลี่ยนตำแหน่งประตูตะวันตกหรือคู่ประตูสุสานเรือ
- พื้น 63 แผ่น ภาพโปร่งใส 26 แบบ วาง 1,329 จุด ในจำนวนนี้ต้นไม้ 313 จุด ใช้ภาพเดิมทั้งหมด ปรับโทนและจัดวางใหม่ ไม่ใช้เครดิต Image Gen
- เขียวสนและหิมะบางสลับแอ่งเกลือ จากพื้นเย็นทางตะวันตกไปน้ำแข็งขาวฟ้าทางตะวันออก ระฆัง ถังพักน้ำ ลานเกลือ และสมอกลางลานยังอยู่ มีพงสนให้เดินอ้อมและโปร่งบริเวณทางหลัก ขอบชนแยกจากยอดไม้
- พื้นที่เดินถึง 78.55% ประกายเกลือและผลึกใช้ระบบเดิม ไม่มีการเพิ่มระบบหนาว ดาเมจพื้น มอนสเตอร์ หรือรางวัลใหม่ เลเวลเสนอ 36–41 ยังรอยืนยัน
- World Map V4 ปรับเฉพาะภาพ E-05 ให้เห็นป่าสนและระฆังตามฉาก รักษาขอบเขตและสถานะเปิดตามสวิตช์เดิม

[หลักฐานทางเข้า](../previews/frostglass-forest-v3/west.jpg) · [ระฆัง](../previews/frostglass-forest-v3/bell.jpg) · [น้ำแข็ง](../previews/frostglass-forest-v3/ice.jpg) · [ลานเกลือ](../previews/frostglass-forest-v3/pan.jpg) · [สมอ](../previews/frostglass-forest-v3/anchor.jpg) · [สุสาน](../previews/frostglass-forest-v3/wreck.jpg)

Typecheck, client build และ 44 ข้อทดสอบผ่าน ตรวจไฟล์ runtime 91 ไฟล์ ตรวจเส้นทางโลก 380 คู่ จุดมาถึงกับประตูอีกฝั่ง 128 เส้นทาง เส้นทางในแมป 42 เส้นทางและประตูที่ปิด 2 คู่ครบ ทดสอบ Chrome บนเซฟทดสอบ จากทุ่งใบอ่อนถึง E-05 เดินไปทั้งสี่จุดสำคัญ ออกสุสานและกลับ E-05 สำเร็จ

วิธีตรวจจากรากโปรเจกต์
```powershell
npm.cmd run typecheck
node --import tsx previews/frostglass-forest-v3/check.mjs
node --import tsx previews/frostglass-forest-v3/play.mjs <built-client-dist>
```
กำหนด PLAYWRIGHT_DIR และ CHROME_PATH ให้ตรงเครื่อง สร้างภาพจาก generate.mjs และ install.mjs ตามลำดับ เปิดสวิตช์ห้องและเส้นทางที่เกี่ยวข้องทั้งตอน build และ runtime ตามใบส่งมอบ G9.89–90

รอ Claude Code ตรวจรวม main งาน G9.91–92 ครอบคลุมภาพ โค้ดฉากและแผนที่โลก งานมอนสเตอร์/ธาตุ/ดรอปแยกจากงานนี้
