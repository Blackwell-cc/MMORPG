# G7.89 / G18.42 · Novice B บนเบต้าออนไลน์

เจ้าของอนุญาตล่าสุดให้ Codex รวมและเผยแพร่เอง ไม่ต้องให้ Claude ทำต่อ และไม่ทดสอบเกมซ้ำ PR #7 รวม main แล้วที่ 4151a32b

สาขา codex/novice-beta จากเบต้าปัจจุบัน a1563900 รวมชุดและคอที่อนุมัติ 3734878b พร้อมฐาน main ล่าสุด เก็บแผนที่ 9 แห่ง อุปกรณ์ FOREST_GEAR, Archer 06, มือประคองตำรา Mage และ customHead เดิม

เปิด UPCLASS_NOVICE_STARTER_KIT=1 เฉพาะการให้เสื้อ body และกางเกง legs จริงของ G7.89 ครั้งเดียวผ่าน transaction/marker เดิม ช่องว่างสวมให้ ช่องที่มีของแล้วส่งเข้ากระเป๋า กระเป๋าเต็มเลื่อนทั้งชุด ไม่ทับของเดิม ไม่เพิ่มโบนัสหรือเรทดรอป ไม่เพิ่ม migration

การเผยแพร่ชุดและรอยต่อคอไม่เปิดโหมดทดสอบ Novice Lab หรือปุ่มเพิ่มเลเวล โหมด progression แบบ local ยังไม่เปิดใน production คงค่าต่อสู้และอาชีพเดิมของเบต้า

ใช้เซฟเดิม C:/upclass-beta/gear-786/beta.sqlite v12 และค่าตั้ง D:/upclass-beta/gear-786/class.env เพิ่ม UPCLASS_TUTORIAL=1 และ UPCLASS_NOVICE_STARTER_KIT=1 ผ่านขั้นตอนสำรองก่อนสลับ เก็บ D:/upclass-wt/windmill-live เป็นรุ่นถอย ข้อมูลผู้เล่นไม่ย้อน

ไม่รันทดสอบเกมซ้ำตามเจ้าของ ตรวจ compilation/build สำหรับไฟล์เผยแพร่และตรวจ version/health หลังสลับเท่านั้น สถานะเผยแพร่รอบจริงจะบันทึกต่อเมื่อสำเร็จ

## เผยแพร่สำเร็จ

รุ่น 01eda312 บนลิงก์เดิม https://boss-metabolism-differences-displaying.trycloudflare.com ทั้ง /health และ build-info.json ตรงกัน โปรเซส 24620 ใช้ worktree C:/upclass-release-cache/novice-beta หลังสลับผู้เล่นในเซฟครบ 8 ตัว รุ่นข้อมูล 12 แผนที่ครบ 9 แห่ง สำรอง beta-20261220-125006.sqlite ก่อนหยุดรุ่นเดิม เปรียบเทียบไฟล์ neckCollar.png และ torsoWorn.png จาก HTTPS ตรงกับ build ดู novice-beta-live-proof.json

ตรวจการเผยแพร่ HTTP แบบไม่เข้าเกม ไม่สร้างตัวละคร ไม่เล่นหรือรันทดสอบเกมซ้ำ ผล beta-smoke --no-join ผ่าน 8 จุดเป็นการตรวจประตูรหัสและไฟล์ HTTP เท่านั้น

อัปครั้งถัดไปใช้ --old C:/upclass-release-cache/novice-beta --env D:/upclass-beta/gear-786/class.env --set UPCLASS_TUTORIAL=1 --set UPCLASS_NOVICE_STARTER_KIT=1 --tunnel-metrics 127.0.0.1:20246 และ --tmp บน C: รักษาไฟล์เซฟเดิม ไม่ย้อนชุดข้อมูล ผู้เล่นที่มีของอยู่แล้วได้เสื้อ/ขาในกระเป๋าแทนการทับ เมื่อเปิดเกมใหม่ระบบใช้การแจกครั้งเดียวเดิม
