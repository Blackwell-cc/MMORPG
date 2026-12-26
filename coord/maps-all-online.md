# รวมแผนที่ออนไลน์ทั้งหมดและทีมมอนสเตอร์

เจ้าของขอให้เปิดแผนที่ที่ทำแล้วในเกมและเมนู 26 ธ.ค. 2026 และกระจายงานมอนประจำแมพ ดรอปและเรทตามหลักเกมเดิม

- สาขา codex/maps-all-online ฐาน 844e1e63 ตรวจ 7 แผนที่ที่ยังปิด: bell-pines, plum-ridge, sun-ruins, wildwood, pollen-bells, wind-rise, moon-mirror รวม 22 แผนที่. เปิดสวิตช์ทั้ง client/server และตรวจ atlas, ประตู, ห้องจริง, เซฟแยกและการ build. คงตารางมอนที่ใช้จริงของ G6.79 โดยไม่แก้ไฟล์ร่วม forest-monsters.ts, wild-crowd.ts, field-packs และไม่เปลี่ยน schema. G6.101 ของทีมแชมป์ยังแยกเป็นงานเพิ่มมอนเดี่ยว/คู่บน 7 แมพ
- G6.80 ทีมมอนป่าและผลึก: crystal-cavern, pollen-bells, wind-rise, bell-pines, moon-mirror
- G6.80 ทีมมอนภูเขาและซากนคร: plum-ridge, sun-ruins, wildwood, thunder-plateau, embercliff-flats
- G6.80 ทีมมอนเขตอันตราย: ironwhorl-quarry, spirit-wreck, frostglass-basin, shadowveil-pavilion
- ทั้งสามทีมแยกไฟล์ข้อเสนอ ไม่เขียนระบบเกมร่วมกัน. 6 มอน/แมพ รวม 84 ชนิด ใช้แถวค่าสู้และเรทดรอปจริงที่เหมาะกับช่วงเลเวล พร้อมภาพแนวคิดและข้อทดสอบ แยกค่าที่อนุมัติแล้วกับข้อเสนอใหม่. ผลิตภาพ/แยก sprite และเชื่อมมอนใหม่หลังเจ้าของรับแบบ ตาม G6.80. G6.79 คงเป็นมอนที่ใช้จริงระหว่างรอ
- เปิดออนไลน์ผ่านขั้นเตรียม build, ซ้อมกับสำเนาเซฟ และตรวจจำนวนผู้เล่นก่อนสลับพอร์ตเดิม รักษาค่ารุ่นล่าสุดและเซฟเดิม. ไม่มีการเปลี่ยนเพดานผู้เล่นหรือผู้ให้บริการ
- สกิลบริหารทีมใหม่ [ai-team-leadership](../skills/ai-team-leadership/SKILL.md) ตามหลักที่เจ้าของขอ

## ผลตรวจรุ่น 22 แผนที่ก่อนเปิด

- build production d890dd84 สวิตช์ 19 เปิดครบทั้ง client/server ได้ 22 แมพ
- [49/49 เทสต์ผ่าน](maps-all-online-evidence/route-tests.txt) ได้แก่ wild/farm crowd ประตูคู่เข้าออกจริงในห้อง Colyseus และ world-map/bundle-locked-maps. ทดสอบบนฐาน runtime 844e1e63
- [Chrome QA](maps-all-online-evidence/browser-results.json) เปิด M → แผนที่โลก พบ 22 โซนเปิดแล้ว เลือกและกดวาร์ปจริงเข้า 7 แมพที่เคยปิด พบมอน 99–108 ตัวต่อแมพ ไม่มี page error ภาพ [เมนู 22 แมพ](maps-all-online-evidence/atlas-all-22.webp) และภาพทุกแมพอยู่ในโฟลเดอร์ maps-all-online-evidence. เซฟ QA แยก
- ซ้อม production และ rollback สำเร็จบนพอร์ต 2943 โดยใช้สำเนาเซฟ 19 ตัวละคร schema14 ตรวจไฟล์สำรองผ่าน smoke 13/13 ของทั้งสองรุ่น รุ่นใหม่ health 22 แมพ รุ่นเดิม 15 แมพ. ปิดเซิร์ฟเวอร์ QA แล้ว
- เซิร์ฟเวอร์จริง 4e572e54 ยังมีผู้เล่นอยู่ 1 คนในเมือง รอผู้เล่นออกก่อนสลับผ่าน beta-update go. ยังไม่รายงานว่า deploy สำเร็จ.
- ชุดมอนสเตอร์ที่ใช้ในแมพออนไลน์เป็นข้อมูลจาก G6.79 ที่มีมอนจริงอยู่แล้ว รอภาพ/อนุมัติของ G6.103–105 เพื่อเปลี่ยนเป็นมอนประจำแมพทีละชนิด. คง MAX_LEVEL=20 และค่าดรอปจริงเดิม
- ข้อเสนอ [ทีมป่าและผลึก](monster-map-proposals-low.md) · [ทีมภูเขาและซากนคร](monster-map-proposals-mid.md) · [ทีมเขตอันตราย](monster-map-proposals-high.md)
