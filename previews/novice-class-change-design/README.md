# Novice Lv.10 · เสนอหน้าเปลี่ยนอาชีพ 02

[บรีฟและสถานะ confirmed / proposed / open](../../coord/novice-class-change-design.md)

เปิด [ต้นแบบในเครื่อง](http://127.0.0.1:5386/) · สลับ4สถานะด้วยแถบด้านบน เลือก Warrior/Mage/Archer แล้วดูสรุปก่อนยืนยันได้ ปุ่มเหล่านี้เป็นตัวอย่าง ไม่ส่งคำขอไปเกมหรือเปลี่ยนเซฟ

ใช้ธีม D2 ตาม v86-art.ts: เขียว #174232/#123c34, ทอง #c8a261, กระดาษ #fff0cb และ Prompt · ภาพอาชีพนำมาจากงานเดิมของเกม ดู [ที่มา](assets/SOURCE.json) ไม่สร้างหรือแก้ชุดของ Monster Design ภาพเป็นตัวแทนอาชีพ ไม่สัญญาว่าการเปลี่ยนอาชีพจะเปลี่ยนชุดอัตโนมัติ

ภาพพร้อมดู:

- [รับเควสกับนาเดีย](screens/quest.png)
- [รายการเป้าหมายขณะออกล่า](screens/hunt.png)
- [แท็บ Warrior และคลาสต่อยอด](screens/warrior.png)
- [แท็บ Mage และคลาสต่อยอด](screens/mage.png)
- [แท็บ Archer และคลาสต่อยอด](screens/archer.png)
- [ยืนยันก่อนเปลี่ยน](screens/confirm.png)
- [เปลี่ยนสำเร็จ](screens/result.png)
- [จอมือถือ](screens/mobile.png)

รันด้วย `py -3 -m http.server 5386 --bind 127.0.0.1 --directory previews/novice-class-change-design` จากรากสาขานี้ · หน้าเว็บเป็น HTML/CSS/JS แบบเดี่ยว ไม่ใช้เซิร์ฟเวอร์เกม

ผลิตภาพอ้างอิงซ้ำ: `node previews/novice-class-change-design/build-assets.mjs <game-worktree>` ใช้ native Canvas ของ workflow เดิม ส่วน screenshot ใช้ `capture.cjs` กับ Playwright ที่ติดตั้งใน previews/npc-motion-v71 ของเกม (ตั้งพาธตามเครื่องก่อนรัน)

ตรวจ Chrome1440×900 และ390×844: รูป/ฟอนต์ครบ สามคลาสสลับรายละเอียดและโบนัสถูก กลับจากกล่องยืนยันได้ ยืนยันแล้วแสดงคลาสที่เลือก ปุ่มเปลี่ยนถูกปิดเมื่อเควสไม่ครบ ไม่มีแนวนอนล้นในมือถือ ไม่มี page error · ไม่ใช่ผลทดสอบเปลี่ยนอาชีพบนเซิร์ฟเวอร์จริง

รอบ02เปลี่ยนการ์ดเป็นแท็บหลัก มีคำโปรย สกิลตัวอย่างและเส้นทางคลาส2/3 ชื่ออนาคตติดป้ายเสนอและยังเลือกไม่ได้ ใช้ลูกศรซ้าย/ขวา Home/End สลับแท็บได้ ตรวจเพิ่มที่320/1280/2560pxครบทั้งสามคลาส ไม่ล้นแนวนอน

ไอคอนสกิลดูที่ [SKILLS.json](assets/SKILLS.json): Warriorคัดลอกเดิม Archerตัดatlasตามพิกัดเกม Mageเป็นSVGชั่วคราวรอG5.23/บาส ผลิตซ้ำด้วย `node previews/novice-class-change-design/build-skill-assets.mjs <game-worktree>` ไม่เปลี่ยนภาพตัวละคร
