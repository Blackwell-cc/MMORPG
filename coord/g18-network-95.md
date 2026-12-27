# G18.95 — ตรวจเครือข่ายแมพทุ่งใบอ่อน 30 ผู้เล่น

**ผล: ปริมาณข้อมูลยังไม่ผ่านเกณฑ์ที่เสนอ** ตรวจ 27 ธ.ค. 2026 บนฐาน 3694a632 (โค้ดเกมจาก main b8e125c4) โดยใช้เซฟ QA แยกและพอร์ต 2948 เท่านั้น เปิด near monsters, area events, compact state และ owner fields ตามเกมออนไลน์ ไม่แก้ runtime, schema, เรทมอนหรือเซฟจริง

## ผลวัดช่วง 60 วินาที

| เกณฑ์ | ผลจริง | สถานะ |
|---|---:|---|
| ข้อมูลต่อบอท ≤20 KB/s | 23.86 KB/s | ไม่ผ่าน |
| ข้อมูลรวม 30 บอท | 715.8 KB/s | ต้องวัด uplink จริง |
| tick p95 แย่สุด ≤16 ms | 8.52 ms | ผ่าน |
| tick max ≤50 ms | 15.95 ms | ผ่าน |
| event loop p99 ≤50 ms | 30.1 ms | ผ่าน |
| ช่วง event loop max ≥100 ms (30 คนต้อง 0) | 1 ช่วง, 144.6 ms | ไม่ผ่าน |
| ping p95 แย่สุดในเครื่อง ≤30 ms | 12 ms | ผ่าน |
| บอทติดบ้าน/เดินกลับ/ล้ม ≥80% | 81% | ผ่าน |
| บอทเข้าเกม | 30/30 | ผ่าน |
| ข้อผิดพลาดฝั่งบอท/ตัวจัดการข้อความ | 0 | ผ่าน |

เซิร์ฟเวอร์ CPU 14.8% เฉลี่ยช่วงวัด หน่วยความจำสูงสุด 226 MB บอทตัวอย่าง 8 ตัวส่ง ping ครบ 62/62 ช่วงที่สะดุด 144.6 ms ตรงกับ COMMIT 124.362 ms (ไม่ใช่ checkpoint, tick max ในช่วงนั้น 10.859 ms) หลักฐานนี้ยังไม่ยืนยันสาเหตุระดับดิสก์

บอทล่า AUTO ในทุ่งใบอ่อน 30 ตัว, เวลาผ่านไปมี 28 ตัวอยู่ทุ่ง 2 ตัวอยู่เมือง จบทั้งรอบมีล้ม 90 ครั้งและกลับ 88 ครั้ง (1.87 ครั้ง/นาที/ตัวตามตัววัด) พฤติกรรมมอนหลัง G6.100 เปลี่ยนหลายงาน โดยเฉพาะมอนเห็น 320 px, เข้าตีก่อนและการฟื้น/วาร์ปหลังล้ม จึงไม่สามารถสรุปจาก 21.7 → 23.86 KB/s เพียงอย่างเดียวว่าโค้ด compact ถดถอย เพราะ near-box และ schema ไม่เปลี่ยนจากฐาน 8b2b5342 แต่ workload มีความเข้มข้นต่างกัน ต้องตรวจซ้ำระยะยาวโดยทีมเจ้าของงานก่อนปิด G18.95

## แยกปริมาณข้อมูล

ปริมาณจริงต่อผู้เล่น: patch 16.68 KB/s, hit 3.72, action 2.89, state 0.42 และข้อความย่อยที่เหลือ ตัวแยก field ของบอทหนึ่งตัวประเมิน monster patch 11.94, ผู้เล่นอื่น 2.38, ตนเอง 0.13, drop 0.10 KB/s เทียบ patch จริงของตัวเดียวกัน 15.78 KB/s จึงเป็นค่าประมาณขององค์ประกอบ ไม่ใช่ขนาดทุก field ที่วัดจากทุกบอท

ต้นเหตุหลักที่ยืนยันได้คือการส่งสถานะมอนในมุมมองจำนวนมาก (median 116, max 132) และเหตุการณ์ต่อสู้ หน่วยวัด bot-recv เป็น application payload ที่ SDK รับแล้ว ไม่รวม TCP/TLS/tunnel overhead ระดับสายส่ง

## ขั้นตรวจซ้ำ

ใช้ isolated fixture ที่มี node_modules พร้อม รัน **เครื่องเจ้าของเท่านั้น** พอร์ต 2948 ต้องว่างและใช้ไดเรกทอรีทิ้งได้ หยุดเทสต์หากมีผู้เล่นจริงหรือการวัดอื่นใช้เครื่องพร้อมกัน สำหรับการทดสอบด้วย compare:

~~~powershell
node --import tsx tools/load/compare.mts --plan '30:C:on:new:near=on:spread=on:map=meadow-01:area=on:compact=on:owner=on:auto=on' --town 0 --dir-C '<QA temp path on C>' --minutes 1 --warmup 45 --tail 5 --port 2948 --min-free-gb 2 --stop-if-online http://127.0.0.1:8097 --out '<QA temp path>/summary.json'
~~~

รอบนี้ compare timeout ตอนเปิด fixture (60 s) ยังไม่เข้าช่วงวัดและไม่มีผล จึงเปิดเซิร์ฟเวอร์ด้วยคำสั่งที่ compare dry-run ระบุ รอ /health พอร์ต 2948 ตอบ version load-test, players 0, maps 23 แล้วรัน bots แยกต่างหาก

~~~powershell
# ตั้ง flags ทั้งสอง session ให้ตรงกับ dry-run ของ compare (สถานะที่สวิตช์อ่านตอน import)
$flags = 'UPCLASS_HOLLOWWOOD','UPCLASS_BELL_PINES','UPCLASS_PLUM_RIDGE','UPCLASS_SUN_RUINS','UPCLASS_WILDWOOD','UPCLASS_WEST_FIELDS','UPCLASS_THUNDER_PLATEAU','UPCLASS_EMBERCLIFF_FLATS','UPCLASS_POLLEN_BELLS','UPCLASS_MOON_MIRROR','UPCLASS_WIND_RISE','UPCLASS_CARAVAN_CAMP','UPCLASS_IRONWHORL_QUARRY','UPCLASS_WINDMILL','UPCLASS_SPIRIT_WRECK','UPCLASS_FROSTGLASS_BASIN','UPCLASS_SHADOWVEIL_PAVILION','UPCLASS_WINTERSTORM_PASS','UPCLASS_AMBER_BRIDGE','UPCLASS_CRYSTAL_CAVERN','UPCLASS_NEAR_MONSTERS','UPCLASS_AREA_EVENTS','UPCLASS_COMPACT_STATE','UPCLASS_OWNER_FIELDS','UPCLASS_CHECKPOINT_WORKER'
foreach ($flag in $flags) { Set-Item "Env:$flag" '1' }
# Session A
node --import tsx tools/load/load-server.mts --port 2948 --invite UPC-LOAD-TEST --save '<QA temp path>/manual-3694a632.sqlite' --max 0 --commit-timing --meadow-crowd on --farm-crowd on --near on --area on --field-map meadow-01 --bot-level auto
# Session B: หลัง fixture พร้อม
node --import tsx tools/load/bots.mts --url http://127.0.0.1:2948 --invite UPC-LOAD-TEST --bots 30 --town 0 --minutes 1 --warmup 45 --tail 5 --label G1895-3694a632-meadow-auto --spread on --auto on --out '<QA temp path>/bots-3694a632.json'
~~~

จบกระบวนการบอทครบและปิด fixture ที่สร้างเองแล้ว พอร์ต 2948 ว่าง ผลเต็ม [bots-3694a632.json](g18-network-95/bots-3694a632.json), SHA256 C9EFED9BBC44E91F1B83F5EFBA8BF35AA4EABA1A502BA0C8BCC30AA9AF4DE7D9

## ข้อเสนอรอบถัดไป (ยังไม่แก้โค้ด)

- คง float32 compact ซึ่ง encode เท่านั้นและรักษา authoritative float64 ของเซิร์ฟเวอร์ไว้ พิกัดแมพ Wildwood 10080×5670, float32 คลาดสูงสุดราว 0.00049 px. uint16 ตรง ๆ ตัดเศษ <1 px/แกน ทำให้คลาดเคลื่อนใกล้เกณฑ์แก้ตำแหน่ง 1.5 px และมีความเสี่ยงต่อพุ่งชนน้ำ/มุมเมื่อแก้พิกัด ไม่อนุญาตให้เปลี่ยน
- Colyseus schema เวอร์ชันที่ใช้มี t.quantized แต่ setter snap ค่าที่เก็บใน schema ด้วย จึงไม่ใช้กับ state ที่การชน/ต่อสู้ใช้ตัดสิน หากทดลองภายหลังต้องใช้ mirror แยก, precision bounds, ตรวจ SDK/รุ่นเก่า และเทสต์การเคลื่อนไหวและ reconciliation ในโค้ดจริง
- ตรวจ FieldRoom.sendFight, sendPlayerAction, broadcastAction, sendMonsterHit, sendPlayerHit, sendBolt และ near-monsters.ts แล้ว เหตุการณ์ใช้ near/party/target/actor/lock exemptions และ monster telegraph ใช้ drop box ตามสัญญาเดิม ไม่พบการ broadcast ซ้ำที่ตัดได้โดยไม่เปลี่ยนพฤติกรรม การตัด requestId ของ ActionEvent เฉพาะคนอื่นประหยัดน้อยและต้องแยก broadcast อีกชุด จึงยังไม่เสนอเป็นตัวแก้หลัก
- ทางเลือกที่มีผลมากคือส่งขนาด viewport/zoom จริงแบบ opt-in พร้อม fallback จอกว้างสุดสำหรับ client เดิมและเคสไม่รู้ขนาด เก็บ padding/hysteresis, AUTO anchor/mark/target/party exemptions, ทดสอบ resize/zoom/กล้องที่ขอบแมพและมอนเข้า view ก่อนเห็น ไม่ลดจำนวนมอนหรือพื้นที่เห็นที่ผู้เล่นใช้จริง การเปลี่ยน protocol/กลไกนี้ต้องจอง scope แยกก่อนทำ
- หากจะวัด permessage-deflate หรือ transport compression ให้เก็บปริมาณส่งออกจริงระดับ WebSocket/TCP แยกจาก metric application patch ที่ G18.95 ใช้ และเทียบ CPU, tick, ping, stall ก่อน/หลัง วัดจาก client/host แยกหรือ capture frame bytes ฝั่ง fixture เท่านั้น การบีบอัดไม่ลด recvKBpsPerBot ที่ SDK นับหลังคลาย payload จึงไม่ใช้ผ่านเกณฑ์เดิมโดยอัตโนมัติ
- ส่งต่อ G18.95 ให้ทีม Claude/หัวหน้าตรวจ scope ร่วมและจำนวนข้อมูลพร้อม 30 ผู้เล่นจริง G17.3, เปิด G18.95 ต่อเพราะยังไม่ผ่านเกณฑ์
