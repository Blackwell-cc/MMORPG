# G2.10 ตรวจปิดการนำทางและคลิกขวา

เจ้าของสั่ง 22 ธ.ค. 2026 ให้ตรวจงานเฟสแรกหลัง G1/G15 และทำหมวดถัดไปให้ครบ เลือก G2 ซึ่งเหลือ G2.10 เพียงหนึ่งงานในเฟสแรก จอง codex/g2-route-close จาก main 37aba2aa ตรวจระบบเดินในเมืองและทุ่งจากจุดเกิดและประตู ผ่านเครื่องมือ rightclick-town.mjs, autowalk.mjs และตรวจเส้นทางจริงเพิ่มเติมจากจุดเกิด/ประตูไปมีนา พริม โทบี้ และประตูทุ่ง ใช้เซิร์ฟเวอร์/เซฟ QA แยกบนเครื่อง ไม่แก้ไฟล์เซฟจริงหรือเซิร์ฟเวอร์ออนไลน์ ขอบเขตเมื่อพบข้อผิดพลาดคือ logic/route.ts, logic/click-move.ts, scenes/auto-walk.ts และ regression test ที่จำเป็น หากแตะไฟล์ที่ทีมอื่นกำลังทำจะประสานก่อนลงโค้ด ไม่มี schema, protocol, NPC หรือ item ID ใหม่

## ผลตรวจ 22 ธ.ค. 2026

**G2 เฟสแรก 11/11 เสร็จ** G2.10 ใช้ runtime ที่รวม main แล้ว (route fix 86f00acb และ auto-walk/เก็บของตามทาง 1000ed87) และอยู่ในเบต้า 21659b17 ตั้งแต่ก่อนรอบนี้ ตรวจ diff ระหว่าง main 1a522511 กับ codex/g1-live-124 พบ route.ts, click-move.ts, auto-walk.ts, town-01.ts และ npcs.ts ตรงกัน ส่วน FieldScene ต่างเฉพาะการตั้งรูปคลาสระหว่างตั้งชื่อ ไม่มีการแก้ runtime หรือ deploy รอบนี้.

ทดสอบ Chrome 1366×768 กับเกมที่ checkout รุ่น 21659b17 โหมด dev สำหรับ debug probe และเซิร์ฟเวอร์ Colyseus จริงแยกพอร์ต 2841 (เริ่มเมือง), 2842 (เริ่มทุ่ง) กับ Vite 5241 เซฟทิ้งได้แยกจากเบต้า ผู้เล่นทดสอบใช้ตัวทดลองเดิมที่ไม่ผ่านบัญชี production เพราะเครื่องมือ e2e ต้องใช้ probe. ผลทดสอบผ่านดังนี้

| ชุด | ผล |
|---|---|
| rightclick-town | 6/6 จากหน้าประตูไปมีนา พริม โทบี้ คุยผ่านจริงในระยะ 68–76 px ไม่มีการย้ายแมพโดยไม่ได้ตั้งใจ คลิกเลยประตูหยุดนอกวง 107 px คลิกกลางประตูย้ายทุ่งหนึ่งครั้ง |
| autowalk | 6/6 ทุ่ง→มีนาในเมือง 25.7 วินาที คุยหนึ่งครั้ง แตะ W สั้นและ Shift หยุดนำทาง เป้าที่ไม่มีและไอเทมกระเป๋าไม่เดิน เมือง→สไลม์ 27.1 วินาที ห่าง 90 px ไม่ส่งโจมตีเอง ไม่มี page error |
| matrix | 12/12 นำทางจากจุดเกิดและจากกลับเข้าเมืองผ่านประตูจริงไป NPC สามคนและประตูทุ่งครบ 8 เส้นทาง คลิกขวาจากจุดเกิดไปทั้งสี่จุดครบ 4 เส้นทาง มีนาที่มองเห็นใช้เมาส์ขวาบนผืนเกมจริง เป้าที่อยู่นอกจอส่งตำแหน่งโลกเข้าคิว rightClick เดียวกับเมาส์ |
| unit | 58/58 เส้นทางเมือง/คลิกเดิน/นำทาง/กล้อง/ปุ่ม/เก็บของระหว่างเดิน |

- สคริปต์ autowalk.mjs เดิมค้างหน้าตั้งชื่อเพราะสร้างก่อนงานตั้งชื่อ G1.2 ใช้ helper เดียวกับ rightclick-town เพื่อยืนยันชื่อ QA ก่อนทำเส้นทาง ทดสอบซ้ำ 6/6 โดยไม่แก้ runtime
- matrix รอบแรกสองกรณีไปมีนาเดินถึงระยะแล้ว แต่ test อ่าน log คุยก่อนคำตอบมาถึง จึงแก้ตัวตรวจให้รอคำตอบของเซิร์ฟเวอร์แล้วรันซ้ำสองกรณีผ่านครบ ภาพและ JSON เก็บทั้งผลแรกและผลตรวจซ้ำ ไม่มี page error ทั้งสองรอบ
- ปิดโปรเซส QA ทั้งสามเมื่อทดสอบครบ ตรวจเบต้าออนไลน์รุ่น 21659b17 ยัง healthy พอร์ต 8097 ค่าเซฟจริงและลิงก์เดิมคงอยู่ ไม่อ้างว่าทดสอบจากเครื่องอื่น G17.3 ยังเปิด และวงจรเควสครบยังอยู่ G10.47.

หลักฐานจริงใน [g2-route-evidence](g2-route-evidence/): [คลิกขวาถึงมีนา](g2-route-evidence/guild-rightclick.jpg) · [นำทางจากประตูถึงมีนา](g2-route-evidence/guild-after-gate.jpg) · [พริม](g2-route-evidence/prim.webp) · [โทบี้](g2-route-evidence/toby.webp) · [หยุดหน้าสไลม์](g2-route-evidence/field-slime.webp) · [ผลคลิกขวา](g2-route-evidence/rightclick-results.json) · [ผลนำทาง](g2-route-evidence/autowalk-results.json) · [matrix รอบแรก](g2-route-evidence/matrix-initial.json) · [ตรวจซ้ำมีนา](g2-route-evidence/matrix-retry.json) · [unit](g2-route-evidence/unit-tests.txt)

คำสั่งตรวจซ้ำบนฐานเกมที่มี node_modules พร้อม โดยพอร์ตแยกและเซฟใหม่:

```sh
node --import tsx tools/e2e/test-server.mts --port 2841 --start-map town-01
node --import tsx tools/e2e/test-server.mts --port 2842 --start-map meadow-01
npm exec --workspace @upclass/client -- vite --host 127.0.0.1 --port 5241 --strictPort
node tools/e2e/rightclick-town.mjs --client http://127.0.0.1:5241 --port 2841
node tools/e2e/autowalk.mjs --client http://127.0.0.1:5241 --port 2842
```
