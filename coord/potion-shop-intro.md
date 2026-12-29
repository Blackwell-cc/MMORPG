# G10.72 · รู้จักร้านยาของพริม

เจ้าของขอเควสฝึกสอนต่อจากการซื้อขายเพื่อให้รู้จักร้านยา แนวทางรอบนี้เป็นเควสสั้นหลังส่งเควสแรกและรับรางวัลแล้ว เดินคุยพริมและเปิดร้าน ดูยาเลือด/มานาและราคาก่อนยืนยันซื้อ ไม่บังคับซื้อหรือแจกชุดตั้งตัวซ้ำ

branch codex/potion-shop-intro ฐานmain ad994e1e; สำเนาเลือกไฟล์ C:/Users/Phanu/AppData/Local/Temp/codex-potion-shop-intro/MMORPG เนื่องจากDเต็ม ไม่แก้D:/MMORPGหรือเซฟจริง PR11เดิมยังเปิดและไม่merged งานนี้แยกจากPR11 ไม่รวมfeaturesที่ยังรอตรวจ

Rootถือ shared/data/tutorial.ts+protocol.ts, server/tutorial/tutorial-service.ts+town/TownRoom.ts, client/logic/tutorial.ts+quest-box.ts+quest-journal.ts+quest-offer.ts+scenes/tutorial-control.ts และtestsที่เกี่ยวข้อง ไม่มีagentอื่น ไม่มีภาพ/ไอเทม/ราคา/รางวัล/ฐานข้อมูลรุ่นใหม่

หลักการ: ใช้optional potionShopIntro snapshotของserverแยกจากเควสแรก7ขั้น milestone3และรางวัล10HP/10MP/60คงเดิม การเปิดร้านต้องเป็นinteractionที่serverตรวจNPC/ระยะแล้ว ไม่จบเพียงเดินถึง ไม่ใช้clientอ้างว่าเปิดร้าน ตัวใหม่เริ่มสิทธิ์พร้อมรับเควสแรก ตัวเก่าคงจบและไม่ถูกบังคับย้อนหลัง ledgerเก็บรับทราบครั้งเดียวและคงหลังreconnect/restart ไม่ล็อกเควสหลักตอนถัดไป

## เนื้อหาที่ใช้จริง

ชื่อ: รู้จักร้านยาของพริม
คำอธิบายในกรอบ: คุยและเปิดร้านยาของพริมที่ตลาดกลาง ยาเลือดฟื้น HP ยามานาฟื้น MP ยังไม่ต้องซื้อเพิ่มก็ได้
เป้าหมาย: คุยและเปิดร้านยาของพริม 0/1 → 1/1
ข้อความเมื่อสำเร็จ: รู้จักร้านยาของพริมแล้ว · ยาเลือดฟื้น HP ยามานาฟื้น MP ดูราคาและจำนวนก่อนซื้อได้เลย
ไม่มีรางวัลยา/เงิน/EXPเพิ่มในเควสแนะนำร้านนี้ รางวัลตอนแรก10HP/10MP/60ยังจ่ายครั้งเดียวตามเดิม ไม่ใช้เงินของผู้เล่นอัตโนมัติ

## ผลตรวจและวิธีตรวจ

- npm run typecheck: shared/server/clientผ่าน
- node --import tsx --test packages/server/test/tutorial/*.test.ts packages/client/test/tutorial*.test.ts packages/client/test/quest*.test.ts packages/client/test/potion-shop-intro.test.ts:84/84ผ่าน รวมfontจริงชื่อ/ข้อความไม่ถูกตัด และกรณีshopIntroใหม่5ข้อ
- Backend: SQLite restartขณะactiveและcomplete, concurrent open5คำขอคงledger1, reportซ้ำไม่แจกเพิ่ม, ผิดร้าน/ผิดแมพไม่นับ, legacyไม่มีquestย้อนหลัง
- Room+SDKจริง: เตรียมผลเควสแรกด้วยtrustedfixtures จากนั้นคุยไกลถูกปฏิเสธ โทบี้ไม่ปลด ไปหาพริมแล้วส่งinteractionเปิดshopจริงจึงcomplete ส่งซ้ำ/ต่อใหม่กระเป๋าเท่าเดิม ไม่อ้างเป็นการเดินล่าเองครบในbrowser
- Client production bundleผ่านโดยใช้configจริงและcopyPublicDir:false เนื่องจากพื้นที่จำกัด ใช้public assetsเดิมแบบread-onlyนอกGitcheckout ไม่ได้สร้างชุดdeployรวมภาพทั้งหมด มีคำเตือนchunk/dynamic importและasset-referenceที่ไม่ได้materializeในsparsecheckout จึงไม่อ้างตรวจภาพเกมเต็ม/ออนไลน์จากbuildนี้
- node coord/check-task-board.mjs และgit diff --checkผ่าน; ยังไม่รันfullsuiteทั้งเกมจากงานเพิ่มบทแนะนำนี้

รายละเอียดauthoringอยู่ data/Quest/potion-shop-intro.json ค่าจริง/เนื้อหาหน้าจอใช้shared moduleเดียว ไม่โหลดJSONมาจ่ายรางวัลอีก

## งานต่อ

G10.72ยังรอหัวหน้าClaudeตรวจและรวมโค้ดตามAGENTS ไม่deploy/แก้เซฟจริงในรอบนี้ G18.7ลองผู้เล่นใหม่และG17.3ลองต่างเครื่อง ไม่มีงานภาพ/ราคา/ไอเทม/schemaเพิ่ม PR11เดิมแยกรอreviewตามเดิม

สำเนาเดิมD:/CodexData/.codex/worktrees/quest-runtime-v2/MMORPGมีcheckoutค้างจากดิสก์เต็มก่อนเริ่มแก้โค้ดรอบนี้ ห้ามadd/commitไฟล์ค้างเหล่านั้น; commit c39247fbและPR11บนGitHubยังอยู่ครบ ใช้สำเนาCที่ระบุข้างต้นสำหรับงานร้านยา

ส่งตรวจที่ [Draft PR31](https://github.com/Blackwell-cc/MMORPG/pull/31) · โค้ด011a259f รวมmain c0cf7af5ด้วยa1a7695e · ยังไม่merged/deployed
