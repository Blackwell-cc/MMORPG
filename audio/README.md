# เสียงในเกม · UPCLASS Online

**ผู้ดูแล:** แชมป์ (เจ้าของสั่ง 16 ธ.ค. 2026 ให้ Claude ดูแลเสียงทั้งหมด) · งานบนกระดาน [G16.31–G16.39](../task-board.md#g16-ภาพ-ท่าทาง-เอฟเฟกต์-เสียง)

## ตอนนี้เกมใช้เสียงอะไร

เกมเล่นไฟล์เสียงจริง `packages/client/public/audio/sfx/*.mp3` (43 ไฟล์ mono) ผ่าน `sfx-bank.ts` ก่อน · เหตุการณ์ที่ยังไม่มีไฟล์ (เลเวลอัป ของตก เก็บของที่ไม่ใช่เงิน สกิล G5.19) และตอนไฟล์ยังโหลดไม่เสร็จ ใช้เสียงสังเคราะห์ของ Codex (`playWarriorSound` ใน `codex/painters.js`) · F7 เปิดปิดเสียง · ทดสอบใส่ `?mute=1` เสมอ

- **G16.33** (ชุดที่ 2 ด้านล่าง): เสียงโดน ต่อย มอนใหญ่ มอนร้อง มอนตาย ตัวเราโดนตี เงิน
- **G16.35** (รอบ 4 · 16 ธ.ค. 2026): แชมป์เล่นแล้วให้เปลี่ยนเสียงเดิน BREAK ฟัน คริ และสกิล · ฟังหน้ารอบ 4 แล้วผ่าน · เสียงที่เกิดห่างตัวเราดังซ้ายหรือขวาตามตำแหน่ง (ไม่เกิน 55%) และเบาลงตามระยะ (เหลือ 35% ที่ขอบระยะได้ยิน) · สูตรผสม [game-mix-round4.json](melee-pack/game-mix-round4.json)

- **G16.37** (รอบ 5 · 16 ธ.ค. 2026): แชมป์เล่นแล้วบอกว่าเสียงหลากหลายเกินไป · ตีธรรมดาเหลือเสียงเดียว (ฟัน `swing_m1` + โดน `hit_p1` ทุกจังหวะ ทุกมอน) · คริเสียงเดียว `crit_m1` · BREAK ใหม่ `break_big` (กระแทกหนัก + เหล็ก + เพ้ง + แก้วแตกสองชั้น + เศษร่วง + เสียงต่ำ) ดังกว่าเดิมราว 6 dB · สกิล Q ตรงท่า: `skill_charge` ตอนเริ่ม (ไฟเบา ๆ แล้วลมดาบดังสุดราว 235ms ช่วงฟาด 197–258ms) + `skill_burst` ตอนดาบถึง (บูม พื้นแตกร้าว ไฟ ตรงกับคลื่นและรอยร้าว) · สูตร [game-mix-round5.json](melee-pack/game-mix-round5.json) · ชั้นพื้นแตกและเศษเหล็ก/แก้วจาก [Breaking and falling SFX](https://opengameart.org/content/sfx-breaking-and-falling) (CC0) ระฆังเหล็กของตัวเลือก B จาก Kenney Impact Sounds (CC0)

- **G16.39** (16 ธ.ค. 2026): แชมป์เลือกเองจากหน้ารอบ 4 · ฟันไม่โดน = S2 `swing_s2` (qubodup swosh 37) · ตีโดนมอน = S3 `hit_s3` (nekoninja samurai slash) เฟดตัดเสียงฟันลมก่อนเล่น · คริ = C3 `crit_c3` (คริเดิม + ด้ามดาบกระทบ ethanchase7744) · โล่มอนแตก = G1 `break_g1` (unfa Glass Break) ระดับ 1.5 · แทน `swing_m1` `hit_p1` `crit_m1` `break_big` ของ G16.37 · เสียงเดิน สกิล และอื่น ๆ คงเดิม

- **G16.40** (รอบ 7 · 19 ธ.ค. 2026): แชมป์เลือกเสียงใหม่ 7 แบบ · Dash = d7 `dash_d7` · ซื้อและขาย = m1 `coin_m1` · ดื่มยา = p1 `potion_p1` · เก็บของที่ไม่ใช่เงิน = i1 `pickup_i1` · ภารกิจสำเร็จ = q1 `quest_q1` · ทำไม่ได้ = x3 `deny_x3` (ซื้อขายไม่สำเร็จ ยาใช้ไม่ได้ กดสกิลหรือ Dash ที่ยังไม่พร้อม · ห่างกันอย่างน้อย 0.6 วิ) · วาร์ปเปลี่ยนแผนที่ = t3 `warp_t3` · เลเวลอัปใช้เสียงสังเคราะห์เดิม · ไม่มีเสียงกดปุ่ม (แชมป์บอกว่าจะรำคาญ) · สูตรผสม `melee-pack/game-mix-round7.json` · Dash อยู่กลุ่มต่อสู้ ที่เหลืออยู่กลุ่มเก็บของในหน้าตั้งค่าเสียง

- **G16.41** (19 ธ.ค. 2026): แชมป์ฟังแล้วให้เก็บไอเท็มกลับเป็นเสียงสังเคราะห์เดิม เหมาะกว่า i1 · ลบ `pickup_i1` · เก็บเงินยังเป็น `coin_1`

- **G16.43** (รอบ 8 · 20 ธ.ค. 2026): แชมป์เลือก · เปิดหน้าคุย NPC หรือกระดานภารกิจ = k2 `talk_k2` (พลิกหน้ากระดาษ) · รับภารกิจ = a10 `accept_a10` (พลิกหน้า + ประกาย) · กดปุ่มในกล่องคุยหรือกด E เลื่อนบรรทัด = c1 `click_c1` (เบา) · เสียงคลิกมีเฉพาะกล่องคุย ไม่ใช่ทุกปุ่ม · ปุ่มรับเควสมีเฉพาะสาขาเบต้าของ Codex จึงต่อเสียงรับภารกิจในสาขา `claude/beta-sfx-round8` · สูตร `melee-pack/game-mix-round8.json`
- **G16.48** (รอบ 9 · 20 ธ.ค. 2026): แชมป์เลือก · กดปุ่มทั่วไปทุกหน้าต่าง = u1 (= c1 `click_c1`) · เปิดหน้าต่าง = o4 `open_o4` (ปัดขึ้นใส) · ปิดหน้าต่าง = x2 `close_x2` (วางกระเป๋า) · สลับแท็บ หมวด หรือเลือกช่องไอเทม = t3 `tab_t3` (พลิกหน้าสั้น) · สวมหรือถอดอุปกรณ์สำเร็จ = e4 `equip_e4` (ชักดาบ) · ฟังจากที่เดียวใน `ui/ui-sounds.ts` (ปุ่มที่เปิดปิดหน้าต่างได้เสียงหน้าต่างอย่างเดียว · แถบสกิล กล่องคุย กระดานภารกิจ ป๊อปไอเทมไม่มีเสียงเปิดปิด) · สูตร `melee-pack/game-mix-round9.json`

### รอบ 9: เสียงจาก Kenney (G16.48)

| เสียง | ผู้ทำ | สัญญา | ใช้ที่ |
|---|---|---|---|
| [Interface Sounds](https://kenney.nl/assets/interface-sounds) `maximize_007` | Kenney | CC0 | เปิดหน้าต่าง |
| [RPG Audio](https://kenney.nl/assets/rpg-audio) `handleSmallLeather2` | Kenney | CC0 | ปิดหน้าต่าง |
| [RPG Audio](https://kenney.nl/assets/rpg-audio) `bookFlip3` | Kenney | CC0 | สลับแท็บ เลือกช่อง |
| [RPG Audio](https://kenney.nl/assets/rpg-audio) `drawKnife1` | Kenney | CC0 | สวมหรือถอดอุปกรณ์ |

### รอบ 8: เสียงจาก Freesound (G16.43)

| เสียง | ผู้อัด | สัญญา | ใช้ที่ |
|---|---|---|---|
| [turnPage](https://freesound.org/s/457767/) | partheeban | CC0 | เปิดหน้าคุย |
| [Page Turn 01](https://freesound.org/s/397548/) | LilMati | CC0 | รับภารกิจ (ช่วงแรก) |
| [Cartoon Wink Sparkle](https://freesound.org/s/880770/) | Qvantor | CC0 | รับภารกิจ (ประกาย) |
| [Soft UI Button Click](https://freesound.org/s/528561/) | Jummit | CC0 | กดปุ่มในกล่องคุย · ตั้งแต่ G16.48 ทุกปุ่ม |

### รอบ 7: เสียงจาก Freesound (G16.40)

ทุกเสียงเปิดหน้าของเสียงนั้นตรวจแล้วว่าเป็น CC0

| เสียง | ผู้อัด | สัญญา | ใช้ที่ |
|---|---|---|---|
| [Swing Woosh](https://freesound.org/s/389590/) | Jofae | CC0 | Dash (ตัวหลัก) |
| [whoosh_short_mid](https://freesound.org/s/449996/) | DJT4NN3R | CC0 | Dash (ลมแผ่วท้าย) |
| [Money Bag](https://freesound.org/s/338260/) | PhilSavlem | CC0 | ซื้อ ขาย ซื้อคืน |
| [Potion - drink - swallow](https://freesound.org/s/574077/) | ValentinPetiteau | CC0 | ดื่มยา |
| [successful](https://freesound.org/s/162473/) | Kastenfrosch | CC0 | ภารกิจสำเร็จ |
| [acess denied buzz](https://freesound.org/s/419023/) | Jacco18 | CC0 | ทำไม่ได้ |
| [Fast Warp In](https://freesound.org/s/735062/) | GammaGool | CC0 | วาร์ป |

### รอบ 4: เสียงจาก Freesound (G16.35)

ทุกเสียงเปิดหน้าของเสียงนั้นตรวจแล้วว่าเป็น CC0 (ใช้ในเกมขายได้ ไม่ต้องให้เครดิต แต่เราจดไว้) · ใช้ไฟล์ตัวอย่างคุณภาพสูงของเว็บ ตัดและผสมใหม่ · หน้าฟังเฉพาะเครื่องแชมป์ `audio/ref/round3/` และ `audio/ref/round4/` (ไม่ขึ้น GitHub)

| ที่มา | ผู้ทำ | สัญญาอนุญาต | ใช้ทำอะไร |
|---|---|---|---|
| [Hiking Boot Footsteps on Grass](https://freesound.org/s/521587/) | Fission9 | CC0 | เดิน (ตัดทีละก้าว 6 ก้าว) |
| [Hard Glass Impact](https://freesound.org/s/418194/) | freesound ผู้ใช้ที่ลบบัญชีแล้ว | CC0 | ชั้น "เพ้ง" ของ BREAK |
| [Glass Break](https://freesound.org/s/221528/) | unfa | CC0 | BREAK แก้วแตก |
| [Glass Break](https://freesound.org/s/141563/) | avrahamy | CC0 | BREAK แก้วแตก หนัก |
| [Slash](https://freesound.org/s/442903/) | qubodup | CC0 | ฟันปกติ |
| [swosh swinging sword 37](https://freesound.org/s/60024/) | qubodup | CC0 | ฟันปกติ |
| [Metallic Whoosh](https://freesound.org/s/240640/) | MissCellany | CC0 | ฟันปกติ |
| [samurai slash](https://freesound.org/s/370204/) | nekoninja | CC0 | ฟันจังหวะ 3 |
| [Slash1](https://freesound.org/s/574821/) | Wenpire | CC0 | ฟันจังหวะ 3 |
| [Nice anime sword hit](https://freesound.org/s/706204/) | xkeril | CC0 | คริ |
| [Hit Impact Sword 3](https://freesound.org/s/547042/) | CogFireStudios | CC0 | คริ |
| [Fire Magic](https://freesound.org/s/442872/) | qubodup | CC0 | ใส่สกิล Q (ไฟก่อตัว) |
| [Fire Spell](https://freesound.org/s/442871/) | qubodup | CC0 | สกิล Q ตอนดาบกวาดถึง |

ไม่อัดเสียงจาก YouTube หรือเกมอื่น เพราะเป็นงานที่มีเจ้าของ เกมขายได้และคลังเปิดสาธารณะ

## ชุดที่ 2: เสียงต่อสู้อัดจริง (G16.32 · 16 ธ.ค. 2026)

แชมป์ไม่ผ่านชุดแรก (เสียงแนวเกมตู้และมีเพลงปน) และไม่เอาชุดฟรีเสียงบาง ๆ ต้องการเสียงต่อสู้จริงที่หนัก: ต่อย ฟันดาบ ดาบโดนมอน ดาบฟาดกล่องแตก ของแตก ฟาดมอนตัวใหญ่

**หน้าฟังเพื่อเลือก:** เฉพาะเครื่องแชมป์ `audio/ref/real-candidates/listen.html` (ไฟล์ `.wav` คุณภาพเต็มอยู่ใน `clips/` ข้างกัน) · ยังไม่ขึ้น GitHub จนกว่าแชมป์จะเลือก · สูตรของแต่ละตัวเลือกอยู่ใน [real-candidates.json](melee-pack/real-candidates.json)

| ที่มา | ผู้ทำ | สัญญาอนุญาต | ใช้ทำอะไร |
|---|---|---|---|
| [37 hits/punches](https://opengameart.org/content/37-hitspunches) | Independent.nu | CC0 | ต่อย ฟาดมอนตัวใหญ่ ชั้นเนื้อของดาบโดนมอน |
| [35 wooden cracks/hits/destructions](https://opengameart.org/content/35-wooden-crackshitsdestructions) | Independent.nu | CC0 | กล่องไม้แตก ชั้นทุ้มของมอนตัวใหญ่ |
| [5 break, crunch impacts](https://opengameart.org/content/5-break-crunch-impacts) | Independent.nu | CC0 | ของแข็งแตก |
| [2 wooden squish splatter sequences](https://opengameart.org/content/2-wooden-squish-splatter-sequences) | Independent.nu | CC0 | ชั้นเสียงเนื้อเปียกของดาบโดนมอน |
| [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) | rubberduck | CC0 | ไม้หัก เหล็กกระแทก |
| [20 Sword Sound Effects](https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes) | StarNinjas | CC0 | ชั้นเสียงคมดาบ |
| [Medieval SFX – Weapon Textures](https://opengameart.org/content/medieval-sound-effects-weapon-textures) | Still North Media | CC0 | ดาบตัดลมของจริง |
| [UnlockSFX Game SFX Starter Pack](https://www.unlocksfx.com/free-sfx-packs) (แชมป์หามา) | UnlockSFX (AI สร้าง) | [ใช้ในเกมขายได้ ไม่ต้องให้เครดิต ห้ามแจกหรือขายไฟล์ดิบเป็นชุดเสียง](https://www.unlocksfx.com/license) | ดาบกระทบ มอนคำราม ลูกไฟ ฝีเท้า เก็บเหรียญ คลิกปุ่ม |

"ผสม" ในหน้าฟัง = ซ้อนเสียงจริงหลายชั้น (เช่น คมดาบ + หมัดโดนตัว + เนื้อเปียก) ตัดช่วงเงียบหน้าออก และปรับความดังสูงสุดเท่ากันที่ −1 dB · เสียงของ UnlockSFX เมื่อใส่เกมให้อยู่ในไฟล์ของเกมเท่านั้น อย่าแยกเป็นชุดเสียงให้โหลด และถ้าวางขายบน Steam ต้องแจ้งว่ามีเสียงที่ AI สร้าง

## ชุดแรก: คลังเสียงจากตัวอย่างหน้าร้าน (G16.31 · แชมป์ไม่ผ่าน)

| เรื่อง | รายละเอียด |
|---|---|
| ที่มา | [Melee Combat Sound Effects Pack โดย Riclmbr](https://riclmbr.itch.io/melee-combat-sound-effects-pack-100-sword-punch-impact-sfx) |
| สัญญาอนุญาต | CC0 1.0 ตามหน้าร้าน: ใช้ในเกมขายได้ ไม่ต้องใส่เครดิต |
| ชุดเต็ม | 100 เสียง WAV/OGG/MP3 ราคาขั้นต่ำ $4.54 (ลดจาก $6.99) · ยังไม่ได้ซื้อ |
| ที่เราได้มา | 46 เสียง ตัดจากเสียงตัวอย่างฟรี 43 วินาทีบนหน้าร้าน ตามเวลาเริ่มและจบที่หน้าร้านกำหนดไว้ |
| ปัญหา | **ร้านมิกซ์เพลงพื้นหลังไว้ใต้ทุกเสียง** ตัดออกไม่ได้ จึงใช้ฟังเพื่อเลือกเท่านั้น ยังไม่ควรใส่เกมจริง |
| ไฟล์ฟัง | เฉพาะเครื่องแชมป์ `audio/ref/melee-preview/listen.html` (กดฟังได้ทุกเสียง) และ `clips/` · ไม่ขึ้น GitHub เพราะเพลงที่ปนอยู่ไม่ได้บอกว่าเป็น CC0 |
| รายการเครื่องอ่านได้ | [melee-pack/catalog.json](melee-pack/catalog.json) ชื่อไฟล์ตรงกับชุดเต็ม ซื้อแล้วสลับไฟล์ได้ทันที |

### 46 เสียง แบ่ง 8 กลุ่ม

| กลุ่ม | จำนวน | เสียง |
|---|---|---|
| เสียงโจมตี (ฟันลม ก่อนโดน) | 11 | ฟันดาบเบา · ฟันดาบหนัก · ฟันเร็ว · เหวี่ยงขวาน · เหวี่ยงค้อนหนัก · เหวี่ยงกระบองใหญ่ · เหวี่ยงลูกตุ้ม · ต่อยลม · ต่อยหนักลม · เตะลม · ดันโล่ |
| เสียงโดนเป้า | 11 | ดาบโดนตัว · ฟันเฉือนโดน · ขวานโดนเกราะ · ค้อนโดนเกราะ · โล่กระแทกโดน · ต่อยเบา 1 · ต่อยเบา 2 · ต่อยหนัก · อัปเปอร์คัต · เตะหนัก · ทุบหิน |
| เสียงสกิล / ท่าใหญ่ | 5 | ฟันสองจังหวะ · ฟันหมุนรอบตัว · ฟันคริติคอล · ทุบพื้น · ปิดคอมโบ |
| เสียงปล่อย / ยิง | 4 | ปล่อยดาบเวท · ธนูปักไม้ · ธนูโดนโล่เหล็กเด้ง · มีดปาปักไม้ |
| เสียงปะทะ / ป้องกัน | 6 | ดาบปะทะ 1 · ดาบปะทะ 2 · ปัดดาบ · ปัดจังหวะพอดี · ดาบครูด · ดาบโดนโล่เหล็ก |
| เสียงสถานะ | 2 | เกราะแตก · มึน |
| เสียงของแตก | 3 | ลังไม้แตก · ถังไม้แตก · หินพัง |
| อื่น ๆ | 4 | ชักดาบ · เก็บดาบ · อาวุธตกพื้น · ล้มลงพื้น |

### เสนอจุดใช้ในเกม (ยังไม่ได้ใส่)

| ในเกมตอนนี้ (ชื่อใน `cue()`) | เสียงที่เสนอ | หมายเหตุ |
|---|---|---|
| โจมตีปกติ `basic` | `swing_sword_light` ฟันดาบเบา | |
| โจมตีปกติโดน `basicHit` | `sword_hit_flesh` ดาบโดนตัว | |
| ตีติดคริ `critical` | `sword_critical_slash` ฟันคริติคอล | |
| ดาบกวาด `sweep` / โดน `sweepHit` | `swing_sword_heavy` / `katana_slash_hit` | |
| แทงเปิดทาง `thrust` / โดน `thrustHit` | `swing_katana_fast` / `katana_slash_hit` | ชุดเต็มมี `swing_spear_thrust` `sword_stab` ตรงกว่า |
| กระโดดทุบ `slamWind` / `slamLand` | `swing_hammer_heavy` / `ground_pound` | |
| BREAK `guardBreak` | `armor_break` เกราะแตก | ชุดเต็มมี `shield_break` ตรงกว่า |
| พุ่ง `dash` | `swing_kick_whoosh` เตะลม | ชุดเต็มมี `swing_dodge_roll` ตรงกว่า |
| ตัวเราโดนตี `warriorHurt` | `punch_heavy_1` ต่อยหนัก | |
| ของตก `softDrop` (เฉพาะอุปกรณ์) | `weapon_drop_metal` อาวุธตกพื้น | |
| ใหม่: มอนมึน (G6.23) | `impact_stun` มึน | |
| ใหม่: ตีโดนโล่มอน (G6.23) | `sword_block_shield_metal` ดาบโดนโล่เหล็ก | |
| ใหม่: มอนตายล้ม | `body_fall_ground` ล้มลงพื้น | |
| ใหม่: ใส่ / ถอดอาวุธ | `sword_unsheathe` / `sword_sheathe` | |
| เลเวลอัป เก็บของ เงิน ฝีเท้า | — | ชุดนี้ไม่มี คงเสียงสังเคราะห์เดิม |

### เสียงที่มีเฉพาะชุดเต็ม (54 เสียง)

ที่น่าใช้กับเกมเรา: `swing_dodge_roll` (ม้วนหลบ) · `swing_spear_thrust` (แทง) · `sword_stab` · `sword_hit_flesh_heavy` · `impact_critical` · `impact_hit_marker` · `impact_heavy_boom` · `shield_break` · `sword_break` · `swing_staff` (อาชีพเวท) · `arrow_hit_flesh` (อาชีพธนู) · ที่เหลือเป็นเสียงชนวัสดุ เศษแตก และหมัดเตะเพิ่ม

## G5.87 เสียงสกิลมือใหม่: ตัวอย่างรอเจ้าของเลือก (25 ธ.ค. 2026 · ยังไม่เข้าเกม)

ฟันฉับ โล่ผลัก พักหายใจลึก ตอนนี้ยืมเสียง Warrior (ดาบกวาด ไฟ บูม · กระแทกโล่สังเคราะห์ + `hit_s3`) และเสียงดื่มยา · ทำตัวอย่างใหม่ 2 แบบต่อสกิลจากไฟล์อัด CC0 ที่มีอยู่ ไม่ซ้ำไฟล์ที่เกมใช้อยู่

- สูตร: [novice-skills/g587-recipes.json](novice-skills/g587-recipes.json) · ตัวสร้างและวัด: `tools/audio/sfx-lab.mjs` (วัดเสียงสังเคราะห์ของโล่ด้วย `tools/audio/webaudio-offline.mjs`)
- ไฟล์ฟัง ตัวเลข และที่มาทุกชั้น: เฉพาะเครื่องแชมป์ `D:/upclass-tmp/H/novice-sounds/` (`listen.html`, `README.md`, ต้นทาง 35 ไฟล์ใน `src/`)
- ชุดใหม่ที่ใช้นอกจากรายการด้านบน: [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) (CC0) และ Kenney RPG Audio ชิ้นอื่น
- พักหายใจลึกยังไม่มีตัวอย่าง: คลังเราไม่มีเสียงหายใจ ต้องอัดเองหรือขอโหลด 1 ไฟล์ CC0
- (เตรียมต่อเข้าเกม · ยังไม่เปิด) ไฟล์เกม 12 ไฟล์ `packages/client/public/audio/sfx/nv_*.mp3` ทั้งชุด A และ B · สร้างใหม่: `node tools/audio/sfx-lab.mjs export audio/novice-skills/g587-recipes.json <โฟลเดอร์ต้นทาง> packages/client/public/audio/sfx` (ชดเชยให้ mp3 ดังเท่า WAV ที่เจ้าของฟัง)
- สวิตช์เดียว: `NOVICE_SFX_CHOICE` ใน `packages/client/src/art/world/sfx-bank.ts` · `"now"` = เสียงเดิม (ค่าตอนนี้ ไม่โหลดไฟล์ใหม่) · `"a"` / `"b"` = ชุดใหม่ (โหลด 8 ไฟล์ของชุดนั้นรอบเดียวกับเสียงอื่น) · ลองในเกม: `?novicesfx=a` หรือ `?novicesfx=b`
- ชุดใหม่: ฟันฉับ = เงื้อ ฟัน โดน · โล่ผลัก = ตั้งโล่ ดัน ชน ไม่โดน ไม่มีเสียงดาบโดนของ Warrior · โดนหลายตัว = ไม่เกิน 3 เสียง ห่าง 24ms เบาลงทีละขั้น (อาชีพอื่นยังกฎ 47ms) · เทสต์: `packages/client/test/novice-skill-sfx.test.ts`

## ลำดับงานต่อ

1. **G16.32** แชมป์เลือกแหล่งเสียงสะอาด (D22): ซื้อชุดเต็ม หรือใช้ชุดฟรี CC0 อื่น
2. **G16.33** ใส่เสียงกลุ่มแรกในเกม ทีละกลุ่ม: โจมตีปกติ โดนเป้า คริ BREAK มึน โดนโล่ ตัวเราโดนตี
3. ต่อกับ **G15.5** หน้าต่างตั้งค่าเสียงแยกกลุ่ม (ต่อสู้ ฝีเท้า เก็บของ เลเวลอัป)
