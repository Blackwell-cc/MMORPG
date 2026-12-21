# ผลส่งมอบระบบเควสอาชีพ · G10.58

21 ธันวาคม 2026 · branch `codex/quest-runtime-v2` · เจ้าของส่วน class backend ตาม `coord/runtime-quests-v2.md`

## ที่ทำแล้ว

- Novice Base Lv.10 เลือกสายกับนาเดีย สอบด้วง Lv.10 5 + กอบลิน Lv.10 5 หลังรับ ยืนยันเปลี่ยนที่ครู ไม่ข้ามด้วยข้อความ raw changeJob ใน normal server
- SQLite บันทึกจบข้อสอบ/เปลี่ยนอาชีพ/สวมอาวุธฝึกพร้อมกัน ของมือเดิมคืนกระเป๋า ตรวจช่องก่อนทำ ถ้าเขียนล้มกลางทาง rollback ทั้งชุด โบนัสเดิมอ่านจาก job จึงไม่สะสม
- ฝึกสายที่เลือก 5 มอน Lv.8–10 หลังรับ รางวัล 100 Base / 50 Job / 12 เหรียญ + HP1 Warrior หรือ MP1 Mage/Archer ส่งซ้ำไม่จ่ายเพิ่ม
- `sqlite.newNoviceProfile:true` ใช้กับผู้เล่นใหม่เท่านั้น เก็บ `job_id=novice` แล้วหลังเปลี่ยนใช้ชื่ออาชีพจริงเป็น marker ต่อเนื่อง ตัวเก่า `hunter-trainee` ไม่ถูกแปลง ค่าเริ่มต้น option นี้ false ส่วน `noviceStarterKit` รักษาการแจกชุด B เดิมแยกกัน
- Normal profile ใช้สูตร Novice ที่รับแล้วก่อนโหมด gear progression รวมค่าของที่สวมครั้งเดียว HP80 MP30 ตอนเริ่ม สามอาชีพคงโบนัส approved +8 สเตตัสพร้อม HP/MP เดิม
- `rebaseQuestGoal({playerId,questId,goal})` เพิ่มเป้าของ counter ที่มีอยู่โดยคงเครดิตและ event ไม่สร้าง row / ไม่ลดเป้า ให้ main service เลือกเฉพาะเควสใหญ่ที่ยังไม่จบเพื่อย้าย pacing เก่า

## จุดต่อ

Wire literal module `packages/shared/src/data/class-quest.ts`:

- client → `classQuestAction`: `{requestId,action,jobId}`; action `accept | change | accept-training | submit-training`
- server → `classQuest` snapshot; `open:true` เฉพาะ explicit NPC interaction สำเร็จ ไม่เปิดจาก kill/snapshot/reconnect
- server → `classQuestResult`: `{requestId,ok,reason?,repeated?,view}`
- NPC `class-trainer` / นาเดีย ใช้ hunter actor เดิม town-v69 `(3597,1459)` ในเมือง

Server service: `classQuest.view(id)`, `.act(id,msg,mapId,position)`, `.kill(id,{key,typeId,level,mapId})`, `.progress(id)` เป็น pure persisted Base/Job reader และไม่ขึ้นกับ TutorialService เปิด/ปิด

Room adapter: `sendClassQuest(client,id,open?)`, `handleClassQuest(client,msg,rt,{mapId,frozen,busy})`; ห้อง serialize กับ player saves, หลัง action โหลด progression + inventory/equipped ก่อนส่ง growth ใหม่ Main agent ต่อสอง Room แล้ว ฝั่ง kill ใช้เครดิต byDamage เท่านั้นและคิว saves เดิม

Lab ข้ามข้อสอบได้เฉพาะ wrapper ที่เซิร์ฟเวอร์ติดตั้ง `noviceLab=true` จริง ไม่ใช้ noviceMode หรือค่าจาก browser เป็นสิทธิ์ข้าม production

## ผลตรวจ

`npx tsx --test packages/server/test/class-quest/class-quest.test.ts packages/server/test/class-quest/class-quest-network.test.ts` **14/14 ผ่าน**:

- ทั้งสามสาย: SQLite concurrent change/replay/restart จ่ายอาวุธครั้งเดียว สวมช่องที่ใช้ได้ถูกระดับ คงสเตตัสและของมือเก่า กระเป๋าเต็มไม่เปลี่ยน ฝัง trigger ให้ insert อาวุธล้มแล้วตรวจ rollback ทุกตารางก่อน retry สำเร็จ
- stored Base Lv. กัน spoof / รับคนละสายพร้อมกันได้สายเดียว / มอนก่อนรับและผิดระดับไม่นับ / duplicate kill id ไม่นับซ้ำ / legacy ไม่เปลี่ยน profile
- Normal network ไม่มี lab และเปิด gear effects: คุยครูเปิด panel, ข้ามข้อสอบไม่ได้, อยู่ไกลส่งไม่ได้, ยืนยัน 3 คำสั่งพร้อมกันเปลี่ยนจริงครั้งเดียว, HUD Base/Job/อาวุธตรงหลัง reward แม้ถอด TutorialService ออก, retry ไม่ heal, เข้า Field ใหม่คง Mage/Archer และโจมตีพื้นฐานโดนจริงทั้งสามสาย
- BFS บน collision เมืองจริงจาก spawn ไปในระยะคุยนาเดียผ่าน
- fresh normal HP80/MP30 และค่าคลาส+อุปกรณ์รวมครั้งเดียวผ่าน

Baseline ที่เกี่ยวข้อง: `test/rooms/novice.test.ts` + `test/persistence/novice-class.test.ts` **13/13 ผ่าน**, `test/equipment/novice-starter.test.ts` **4/4 ผ่าน**; `npm run typecheck -w @upclass/server` ผ่าน

## ข้อจำกัดและงานต่อ

Network ใช้ fixture แยก SQLite seed Base10 และส่ง kill เข้าบริการที่ server เชื่อถือเพื่อเตรียมข้อสอบ/ฝึก ไม่อ้างว่าเล่นล่าทุกตัวด้วยมือครบเส้นทาง การโจมตีพื้นฐานหลังเปลี่ยนตรวจผ่าน FieldRoom และ SDK จริง ภาพและ browser E2E เป็นขอบเขตทีม UI; full suite/build/main review/deployment เป็นหน้าที่หัวหน้าตามสัญญา

เควสใหม่ใช้ SQLite adapter จริง ส่วน memory growth ledger ปฏิเสธ `requireTrial` เมื่อไม่มี persistence สำหรับเควส (fail closed) โหมด lab เดิมยังใช้ได้ ไม่เพิ่ม schema/item/price/ภาพ และไม่แตะเซฟจริง

งานต่อเชื่อมรหัสเดิม G10.58 → G10.59 และ G18 ในกระดานของหัวหน้ารวม: UI/browser all3, full regression, review ก่อน main ไม่มีการสร้างงานซ้ำหรือแก้ task-board พร้อมกันจากส่วนนี้
