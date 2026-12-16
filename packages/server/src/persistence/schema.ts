// โครงตารางของไฟล์บันทึก SQLite เจ้าของไฟล์: ลูกทีม ข
// เลขรุ่นเก็บใน PRAGMA user_version เพิ่มรุ่นใหม่ได้โดยต่อท้าย MIGRATIONS เท่านั้น ห้ามแก้รุ่นที่ใช้แล้ว
import type { DatabaseSync } from "node:sqlite";

const MIGRATIONS: readonly string[] = [
  // รุ่น 1 (วง 1): ผู้เล่น รางวัลที่ให้แล้ว กองของในกระเป๋า และคำขอเก็บของพร้อมผลที่ตอบไป
  `
  CREATE TABLE players (
    player_id  TEXT PRIMARY KEY,
    player_key TEXT NOT NULL UNIQUE,
    name       TEXT NOT NULL,
    level      INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
    exp        INTEGER NOT NULL DEFAULT 0 CHECK (exp >= 0),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE applied_rewards (
    player_id  TEXT NOT NULL REFERENCES players (player_id),
    reward_id  TEXT NOT NULL,
    exp_gained INTEGER NOT NULL CHECK (exp_gained >= 0),
    applied_at INTEGER NOT NULL,
    PRIMARY KEY (player_id, reward_id)
  ) STRICT;

  CREATE TABLE item_stacks (
    stack_id     TEXT PRIMARY KEY,
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    item_type_id TEXT NOT NULL,
    qty          INTEGER NOT NULL CHECK (qty > 0),
    created_at   INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX item_stacks_by_player ON item_stacks (player_id, item_type_id);

  -- claimed_drop_id ไม่ซ้ำ: ของบนพื้น 1 ชิ้นเข้ากระเป๋าได้ครั้งเดียว กันซ้ำถึงระดับฐานข้อมูล
  CREATE TABLE pickup_requests (
    player_id       TEXT NOT NULL REFERENCES players (player_id),
    request_id      TEXT NOT NULL,
    drop_id         TEXT NOT NULL,
    claimed_drop_id TEXT UNIQUE,
    ok              INTEGER NOT NULL CHECK (ok IN (0, 1)),
    result_json     TEXT NOT NULL,
    created_at      INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id),
    CHECK ((ok = 1) = (claimed_drop_id IS NOT NULL))
  ) STRICT;
  `,
  // รุ่น 2 (12 ธ.ค. งานหมู่บ้าน v68): แมพล่าสุดของผู้เล่น และภารกิจ · เพิ่มอย่างเดียว ข้อมูลเดิมอยู่ครบ
  // ยังไม่เก็บตำแหน่ง x, y (เข้าเกมใหม่เกิดที่จุดเกิดของแมพเสมอ จึงไม่มีทางเกิดในต้นไม้หรือน้ำเมื่อผังเปลี่ยน)
  `
  ALTER TABLE players ADD COLUMN last_map_id TEXT;

  CREATE TABLE quest_progress (
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    quest_id     TEXT NOT NULL,
    progress     INTEGER NOT NULL CHECK (progress >= 0),
    goal         INTEGER NOT NULL CHECK (goal >= 1),
    completed_at INTEGER,
    updated_at   INTEGER NOT NULL,
    PRIMARY KEY (player_id, quest_id),
    CHECK (progress <= goal),
    CHECK ((completed_at IS NOT NULL) = (progress >= goal))
  ) STRICT;

  -- เหตุการณ์ที่นับไปแล้ว: เหตุการณ์เดียวกันของภารกิจเดียวกันนับได้ครั้งเดียว กันซ้ำถึงระดับฐานข้อมูล
  CREATE TABLE quest_events (
    player_id  TEXT NOT NULL,
    quest_id   TEXT NOT NULL,
    event_id   TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (player_id, quest_id, event_id),
    FOREIGN KEY (player_id, quest_id) REFERENCES quest_progress (player_id, quest_id)
  ) STRICT;
  `,
  // รุ่น 3 (13 ธ.ค. รอบ 8 ร้านรับซื้อ): กระเป๋าเงินแยกจากกระเป๋าของ เงินไม่กินช่อง ขายของไม่มีวันล้มเพราะกระเป๋าเต็ม
  // ย้ายเหรียญทุกกองของทุกคนเข้ากระเป๋าเงิน (รวมยอดเท่าเดิม) แล้วลบกองเหรียญ · ทำในรายการเดียวกับการเพิ่มคอลัมน์
  // 'currency.coin' พิมพ์ตรง ๆ ตั้งใจ: รุ่นที่ใช้แล้วห้ามเปลี่ยน แม้รหัสเหรียญในโค้ดจะเปลี่ยนภายหลัง
  // sell_requests: ขายสำเร็จแล้วของคำขอนี้ (ผู้เล่น + requestId ไม่ซ้ำ) ส่งซ้ำได้ผลเดิม ไม่หักของซ้ำ ไม่ได้เงินซ้ำ
  `
  ALTER TABLE players ADD COLUMN coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0);

  UPDATE players SET coins = (
    SELECT COALESCE(SUM(s.qty), 0) FROM item_stacks s
    WHERE s.player_id = players.player_id AND s.item_type_id = 'currency.coin'
  );
  DELETE FROM item_stacks WHERE item_type_id = 'currency.coin';

  CREATE TABLE sell_requests (
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    request_id   TEXT NOT NULL,
    npc_id       TEXT NOT NULL,
    item_type_id TEXT NOT NULL,
    qty          INTEGER NOT NULL CHECK (qty >= 1),
    coins_gained INTEGER NOT NULL CHECK (coins_gained >= 0),
    created_at   INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id)
  ) STRICT;
  `,
  // รุ่น 4 (13 ธ.ค. รอบ 10 ร้าน D2): ล็อกกอง ตะกร้าขาย และซื้อคืน · เพิ่มอย่างเดียว ข้อมูลเดิมอยู่ครบ (ทุกกองเริ่มไม่ล็อก)
  // sell_requests.kind: 'single' = C2S.sell (ตามชนิด) · 'cart' = C2S.sellCart (ระบุกอง) · requestId ชุดเดียวกัน
  //   แถว cart: item_type_id = ชนิดของบรรทัดแรก qty = รวมทุกบรรทัด (รายละเอียดอยู่ sell_lines)
  // sell_lines: บรรทัดที่ขายจริงของแต่ละคำขอ (กองไหน กี่ชิ้น ราคาต่อชิ้น) · คำขอของรุ่น 3 ไม่มีบรรทัด
  // buyback_entries: ของที่ซื้อคืนได้ 1 รายการต่อการขาย 1 บรรทัด · qty = ที่ยังซื้อคืนได้ (หมด = ลบแถว)
  //   เวลาเป็นนาฬิกาเซิร์ฟเวอร์ (ms) · จำนวนรายการและอายุตาม BUYBACK_RULES (ข้อเสนอ) ตัดตอนขายครั้งถัดไป
  // buyback_requests: ซื้อคืนสำเร็จแล้วของคำขอนี้ (ผู้เล่น + requestId ไม่ซ้ำ) ส่งซ้ำได้ผลเดิม ไม่หักเงินซ้ำ ไม่ได้ของซ้ำ
  `
  ALTER TABLE item_stacks ADD COLUMN locked INTEGER NOT NULL DEFAULT 0 CHECK (locked IN (0, 1));

  ALTER TABLE sell_requests ADD COLUMN kind TEXT NOT NULL DEFAULT 'single' CHECK (kind IN ('single', 'cart'));

  CREATE TABLE sell_lines (
    player_id    TEXT NOT NULL,
    request_id   TEXT NOT NULL,
    line_no      INTEGER NOT NULL CHECK (line_no >= 0),
    stack_id     TEXT NOT NULL,
    item_type_id TEXT NOT NULL,
    qty          INTEGER NOT NULL CHECK (qty >= 1),
    price        INTEGER NOT NULL CHECK (price >= 0),
    PRIMARY KEY (player_id, request_id, line_no),
    FOREIGN KEY (player_id, request_id) REFERENCES sell_requests (player_id, request_id)
  ) STRICT;

  CREATE TABLE buyback_entries (
    entry_id     TEXT PRIMARY KEY,
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    request_id   TEXT NOT NULL,
    item_type_id TEXT NOT NULL,
    qty          INTEGER NOT NULL CHECK (qty >= 1),
    price        INTEGER NOT NULL CHECK (price >= 0),
    sold_at      INTEGER NOT NULL,
    expires_at   INTEGER NOT NULL,
    CHECK (expires_at >= sold_at)
  ) STRICT;
  CREATE INDEX buyback_by_player ON buyback_entries (player_id, sold_at);

  CREATE TABLE buyback_requests (
    player_id   TEXT NOT NULL REFERENCES players (player_id),
    request_id  TEXT NOT NULL,
    npc_id      TEXT NOT NULL,
    coins_spent INTEGER NOT NULL CHECK (coins_spent >= 0),
    result_json TEXT NOT NULL,
    created_at  INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id)
  ) STRICT;
  `,
  // รุ่น 5 (14 ธ.ค. ระบบเติบโต): อาชีพ เลเวลอาชีพ แต้มสเตตัสและสกิลที่ลงแล้ว · เพิ่มอย่างเดียว ข้อมูลเดิมอยู่ครบ
  // ผู้เล่นเดิมได้ค่าเริ่มต้น (ฮันเตอร์ฝึกหัด Job 1 ยังไม่ลงแต้ม) · แต้มคงเหลือไม่บันทึก เซิร์ฟเวอร์คิดจากเลเวลทุกครั้ง
  //   จึงได้แต้มตามเลเวลที่มีอยู่ทันทีโดยไม่ต้องคำนวณในไฟล์นี้ (และตัวเลขในตารางเปลี่ยนได้โดยไม่ต้องมีรุ่นใหม่)
  // 'hunter-trainee' พิมพ์ตรง ๆ ตั้งใจ (รุ่นที่ใช้แล้วห้ามเปลี่ยน)
  // *_added: แต้มที่ลงในสเตตัสนั้น (ไม่รวมค่าเริ่มต้นในตาราง) · มานาไม่บันทึก (เข้าเกมใหม่เต็มเหมือน HP)
  // skill_ranks.learned: แต้มที่ลงในสกิลนั้น (ไม่รวมระดับเริ่มต้น) · ไม่มีแถว = 0
  // growth_requests: ลงแต้มสำเร็จแล้วของคำขอนี้ (ผู้เล่น + ชนิด + requestId ไม่ซ้ำ) ส่งซ้ำได้ผลเดิม ไม่หักแต้มซ้ำ
  //   applied_json = แต้มที่ลงจริงของคำขอ (stats: {str: 2} · skills: ระดับใหม่ {"warrior.skill1": 3})
  `
  ALTER TABLE players ADD COLUMN job_id TEXT NOT NULL DEFAULT 'hunter-trainee';
  ALTER TABLE players ADD COLUMN job_level INTEGER NOT NULL DEFAULT 1 CHECK (job_level >= 1);
  ALTER TABLE players ADD COLUMN job_exp INTEGER NOT NULL DEFAULT 0 CHECK (job_exp >= 0);
  ALTER TABLE players ADD COLUMN str_added INTEGER NOT NULL DEFAULT 0 CHECK (str_added >= 0);
  ALTER TABLE players ADD COLUMN agi_added INTEGER NOT NULL DEFAULT 0 CHECK (agi_added >= 0);
  ALTER TABLE players ADD COLUMN vit_added INTEGER NOT NULL DEFAULT 0 CHECK (vit_added >= 0);
  ALTER TABLE players ADD COLUMN int_added INTEGER NOT NULL DEFAULT 0 CHECK (int_added >= 0);
  ALTER TABLE players ADD COLUMN dex_added INTEGER NOT NULL DEFAULT 0 CHECK (dex_added >= 0);
  ALTER TABLE players ADD COLUMN luk_added INTEGER NOT NULL DEFAULT 0 CHECK (luk_added >= 0);

  CREATE TABLE skill_ranks (
    player_id  TEXT NOT NULL REFERENCES players (player_id),
    skill_id   TEXT NOT NULL,
    learned    INTEGER NOT NULL CHECK (learned >= 1),
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (player_id, skill_id)
  ) STRICT;

  CREATE TABLE growth_requests (
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    kind         TEXT NOT NULL CHECK (kind IN ('stats', 'skills')),
    request_id   TEXT NOT NULL,
    applied_json TEXT NOT NULL,
    points_spent INTEGER NOT NULL CHECK (points_spent >= 1),
    created_at   INTEGER NOT NULL,
    PRIMARY KEY (player_id, kind, request_id)
  ) STRICT;
  `,
  // รุ่น 6 (13 ธ.ค. ร้านยา · หัวหน้า · เลื่อนจาก 5 เมื่อรวม growth contract ของทีม B ที่ main ใช้รุ่น 5 ไปแล้ว): ซื้อจากร้าน และใช้ของ · เพิ่มอย่างเดียว ข้อมูลเดิมอยู่ครบ
  // buy_requests: ซื้อสำเร็จแล้วของคำขอนี้ (ผู้เล่น + requestId ไม่ซ้ำ) ส่งซ้ำได้ผลเดิม ไม่หักเงินซ้ำ ไม่ได้ของซ้ำ (แบบ sell_requests)
  // item_use_requests: ใช้ของสำเร็จแล้วของคำขอนี้ ส่งซ้ำได้ผลเดิม ไม่หักของซ้ำ · healed/hp_after/ready_at = ผลที่ตอบไปครั้งแรก
  `
  CREATE TABLE buy_requests (
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    request_id   TEXT NOT NULL,
    npc_id       TEXT NOT NULL,
    item_type_id TEXT NOT NULL,
    qty          INTEGER NOT NULL CHECK (qty >= 1),
    coins_spent  INTEGER NOT NULL CHECK (coins_spent >= 0),
    created_at   INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id)
  ) STRICT;

  CREATE TABLE item_use_requests (
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    request_id   TEXT NOT NULL,
    item_type_id TEXT NOT NULL,
    stack_id     TEXT NOT NULL,
    healed       INTEGER NOT NULL CHECK (healed >= 0),
    hp_after     INTEGER NOT NULL CHECK (hp_after >= 0),
    ready_at     INTEGER NOT NULL CHECK (ready_at >= 0),
    created_at   INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id)
  ) STRICT;
  `,
  // รุ่น 7 (14 ธ.ค. ร้านยารอบ 2 · หัวหน้า): ซื้อทั้งตะกร้า · เพิ่มอย่างเดียว ข้อมูลเดิมอยู่ครบ
  // buy_cart_requests: ซื้อทั้งตะกร้าสำเร็จแล้วของคำขอนี้ (ผู้เล่น + requestId ไม่ซ้ำ) ส่งซ้ำได้ผลเดิม ไม่หักเงินซ้ำ ไม่ได้ของซ้ำ
  //   result_json = บรรทัดที่ซื้อและเงินที่จ่าย (แบบ buyback_requests)
  `
  CREATE TABLE buy_cart_requests (
    player_id   TEXT NOT NULL REFERENCES players (player_id),
    request_id  TEXT NOT NULL,
    npc_id      TEXT NOT NULL,
    coins_spent INTEGER NOT NULL CHECK (coins_spent >= 0),
    result_json TEXT NOT NULL,
    created_at  INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id)
  ) STRICT;
  `,
  // รุ่น 8 (14 ธ.ค. อุปกรณ์ขั้น B · หัวหน้า): สวมและถอด · เพิ่มอย่างเดียว ข้อมูลเดิมอยู่ครบ (ทุกคนเริ่มไม่สวมอะไร)
  // equipped_items: ของที่สวม ช่องละ 1 ชิ้นต่อผู้เล่น · สวม = ย้ายแถวออกจาก item_stacks มาที่นี่ด้วย stack_id เดิม · ถอด = ย้ายกลับ
  //   locked/created_at ติดตัวไปกลับ · slot ไม่มี CHECK (เพิ่มช่องประดับทีหลังได้โดยไม่ต้องสร้างตารางใหม่) โค้ดตรวจชื่อช่องเอง
  //   ทริกเกอร์ 2 ตัว: stack_id เดียวกันอยู่ทั้งกระเป๋าและช่องสวมพร้อมกันไม่ได้ (กันของซ้ำถึงระดับฐานข้อมูล)
  // equip_requests: สวม/ถอดสำเร็จแล้วของคำขอนี้ (ผู้เล่น + requestId ไม่ซ้ำ) ส่งซ้ำได้ผลเดิม ไม่สวม/ถอดซ้ำ (แบบ buy_cart_requests)
  `
  CREATE TABLE equipped_items (
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    slot         TEXT NOT NULL,
    stack_id     TEXT NOT NULL UNIQUE,
    item_type_id TEXT NOT NULL,
    locked       INTEGER NOT NULL DEFAULT 0 CHECK (locked IN (0, 1)),
    created_at   INTEGER NOT NULL,
    equipped_at  INTEGER NOT NULL,
    PRIMARY KEY (player_id, slot)
  ) STRICT;

  CREATE TRIGGER equipped_not_in_bag BEFORE INSERT ON equipped_items
  WHEN EXISTS (SELECT 1 FROM item_stacks WHERE stack_id = NEW.stack_id)
  BEGIN SELECT RAISE(ABORT, 'stack_id is still in item_stacks'); END;

  CREATE TRIGGER bag_not_equipped BEFORE INSERT ON item_stacks
  WHEN EXISTS (SELECT 1 FROM equipped_items WHERE stack_id = NEW.stack_id)
  BEGIN SELECT RAISE(ABORT, 'stack_id is equipped'); END;

  CREATE TABLE equip_requests (
    player_id   TEXT NOT NULL REFERENCES players (player_id),
    request_id  TEXT NOT NULL,
    kind        TEXT NOT NULL CHECK (kind IN ('equip', 'unequip')),
    slot        TEXT NOT NULL,
    stack_id    TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at  INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id)
  ) STRICT;
  `,
  // รุ่น 9 (14 ธ.ค. คลัง N10 · will): ฝากและถอนของ · เพิ่มอย่างเดียว ข้อมูลเดิมอยู่ครบ (ทุกคนเริ่มคลังว่าง)
  // storage_stacks: ของในคลัง ช่องละ 1 แถวต่อผู้เล่น · ผูกกับ player_id เท่านั้น (ไม่ผูกเลเวล อาชีพ แมพ: ต้องอยู่รอดระบบจุติ)
  //   slot ไม่มีเพดานใน CHECK (จำนวนช่อง STORAGE_SLOTS เป็นค่าทดลอง เปลี่ยนได้โดยไม่ต้องมีรุ่นใหม่) โค้ดตรวจเอง
  //   ไม่ใช้ stack_id ของกระเป๋า: ของที่ซ้อนได้รวมเข้าช่องเดิม ถอนแล้วได้กองตามกติกาเก็บของ (แบบซื้อคืน)
  // storage_requests: ฝาก/ถอนสำเร็จแล้วของคำขอนี้ (ผู้เล่น + requestId ไม่ซ้ำ) ส่งซ้ำได้ผลเดิม ไม่ย้ายซ้ำ (แบบ equip_requests)
  `
  CREATE TABLE storage_stacks (
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    slot         INTEGER NOT NULL CHECK (slot >= 0),
    item_type_id TEXT NOT NULL,
    qty          INTEGER NOT NULL CHECK (qty > 0),
    created_at   INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL,
    PRIMARY KEY (player_id, slot)
  ) STRICT;

  CREATE TABLE storage_requests (
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    request_id   TEXT NOT NULL,
    kind         TEXT NOT NULL CHECK (kind IN ('deposit', 'withdraw')),
    item_type_id TEXT NOT NULL,
    qty          INTEGER NOT NULL CHECK (qty >= 1),
    result_json  TEXT NOT NULL,
    created_at   INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id)
  ) STRICT;
  `,
  // รุ่น 10 (16 ธ.ค. G1.2 ตั้งชื่อตอนเข้าเกมครั้งแรก · แชมป์): เพิ่มอย่างเดียว ชื่อเดิมของทุกคนอยู่ครบ
  // players.name_chosen: 1 = ผู้เล่นตั้งชื่อเองแล้ว · ตัวละครเดิมทุกตัวเริ่มที่ 0 (เข้าเกมครั้งถัดไปได้หน้าตั้งชื่อ 1 ครั้ง ช่องเริ่มด้วยชื่อเดิม)
  // players.name_key: กุญแจชื่อซ้ำ (rules/player-name.ts playerNameKey) มีเฉพาะชื่อที่ตั้งเอง · ชื่ออัตโนมัติเดิมซ้ำกันได้ (NULL ไม่ชนกัน)
  // name_requests: ตั้งชื่อสำเร็จของคำขอนี้ ส่งรหัสเดิมซ้ำได้ผลเดิม ไม่บันทึกซ้ำ
  `
  ALTER TABLE players ADD COLUMN name_chosen INTEGER NOT NULL DEFAULT 0 CHECK (name_chosen IN (0, 1));
  ALTER TABLE players ADD COLUMN name_key TEXT;
  CREATE UNIQUE INDEX players_name_key ON players (name_key);

  CREATE TABLE name_requests (
    player_id  TEXT NOT NULL REFERENCES players (player_id),
    request_id TEXT NOT NULL,
    name       TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id)
  ) STRICT;
  `,
  // รุ่น 12 (16 ธ.ค. G10.22 เควสหลัก 6 ตอน · แชมป์ · หัวหน้าตัดสิน: รุ่น 11 เป็นของทีมปาร์ตี้ E เพื่อน คำขอ บล็อก): เพิ่มอย่างเดียว ข้อมูลเดิมอยู่ครบ (ทุกคนเริ่มโดยยังไม่รับตอนใด)
  // ตอน 1 (main-return-01) ไม่มีแถวที่นี่: จบเมื่อบทสอน guild-journey บันทึก reported (แหล่งเดียว ไม่เก็บซ้ำ)
  // story_quests: ตอน 2–6 ที่รับแล้ว ต่อตัวละคร · locked/available คำนวณจากตอนก่อนหน้า ไม่เก็บ · ready คำนวณจากยอดขั้น ไม่เก็บ
  //   format = รุ่นโครงขั้นตอนรับ (formatVersion ของ quests.json) ใช้ย้ายเซฟเมื่อโครงขั้นเปลี่ยน
  // story_objectives: ยอดต่อขั้น พร้อมเป้าที่ล็อกไว้ตอนรับ (เป้าในข้อมูลเปลี่ยนภายหลังไม่ล้างหรือเลื่อนยอดของคนที่ค้างกลางตอน)
  // story_events: เหตุการณ์ที่นับแล้ว (รหัสรางวัลการฆ่า รหัสคำขอยืนยัน) นับได้ครั้งเดียวต่อตอน กันซ้ำถึงระดับฐานข้อมูล
  // story_flags: ฉากครั้งเดียวและเรื่องที่ตัวละครรู้แล้ว (onceGroup facts) ต่อตัวละคร ไม่เปลี่ยนของคนอื่น
  // story_requests: รับ ยืนยัน ส่ง ที่สำเร็จแล้วของคำขอนี้ ส่งรหัสเดิมซ้ำได้ผลเดิม ไม่นับซ้ำ ไม่ให้รางวัลซ้ำ
  // tutorial_jelly: (G10.26) รับประกันเยลลี่ในสไลม์ 3 ตัวแรกหลังสมัครกิลด์ ต่อตัวละคร ครั้งเดียวตลอดไป · kills = ตัวที่ได้เครดิตจริง
  //   outcome natural = มีเยลลี่ปกติที่ตัวเองมีสิทธิ์เก็บแล้ว · top-up = สร้างสิทธิ์ชดเชย 1 ชิ้น (ของบนพื้นรหัสคงที่ tutorial-jelly:<player>)
  //   เก็บแล้วหรือยังอ่านจาก pickup_requests.claimed_drop_id (UNIQUE) จึงเข้ากระเป๋าและปิดสิทธิ์ในรายการเดียว
  // tutorial_jelly_kills: รหัสการฆ่าที่นับแล้ว (ส่งซ้ำไม่นับเป็นตัวใหม่)
  // (เลขรุ่น: ตอนรวม main รายการนี้ต้องอยู่หลังรุ่น 11 ของ E · ถ้าพร้อมก่อน E ให้หัวหน้าตัดสินใหม่ ห้ามใช้ 11 พร้อมกัน)
  `
  CREATE TABLE story_quests (
    player_id    TEXT NOT NULL REFERENCES players (player_id),
    quest_id     TEXT NOT NULL,
    status       TEXT NOT NULL CHECK (status IN ('active', 'completed')),
    format       INTEGER NOT NULL CHECK (format >= 1),
    accepted_at  INTEGER NOT NULL,
    completed_at INTEGER,
    updated_at   INTEGER NOT NULL,
    PRIMARY KEY (player_id, quest_id),
    CHECK ((status = 'completed') = (completed_at IS NOT NULL))
  ) STRICT;

  CREATE TABLE story_objectives (
    player_id     TEXT NOT NULL,
    quest_id      TEXT NOT NULL,
    objective_key TEXT NOT NULL,
    progress      INTEGER NOT NULL CHECK (progress >= 0),
    goal          INTEGER NOT NULL CHECK (goal >= 1),
    updated_at    INTEGER NOT NULL,
    PRIMARY KEY (player_id, quest_id, objective_key),
    CHECK (progress <= goal),
    FOREIGN KEY (player_id, quest_id) REFERENCES story_quests (player_id, quest_id)
  ) STRICT;

  CREATE TABLE story_events (
    player_id  TEXT NOT NULL,
    quest_id   TEXT NOT NULL,
    event_id   TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (player_id, quest_id, event_id),
    FOREIGN KEY (player_id, quest_id) REFERENCES story_quests (player_id, quest_id)
  ) STRICT;

  CREATE TABLE story_flags (
    player_id  TEXT NOT NULL REFERENCES players (player_id),
    flag       TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (player_id, flag)
  ) STRICT;

  CREATE TABLE story_requests (
    player_id   TEXT NOT NULL REFERENCES players (player_id),
    request_id  TEXT NOT NULL,
    kind        TEXT NOT NULL CHECK (kind IN ('accept', 'confirm', 'submit')),
    quest_id    TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at  INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id)
  ) STRICT;

  CREATE TABLE tutorial_jelly (
    player_id  TEXT PRIMARY KEY REFERENCES players (player_id),
    kills      INTEGER NOT NULL CHECK (kills >= 0),
    outcome    TEXT CHECK (outcome IN ('natural', 'top-up')),
    updated_at INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE tutorial_jelly_kills (
    player_id  TEXT NOT NULL REFERENCES players (player_id),
    event_id   TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (player_id, event_id)
  ) STRICT;
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

/**
 * สร้างหรืออัปเดตตารางให้เป็นรุ่นล่าสุด แต่ละรุ่นทำในรายการเดียว พังกลางทางแล้วย้อนกลับ
 * upTo ใช้ในทดสอบเท่านั้น (สร้างไฟล์รุ่นเก่าเพื่อทดสอบการอัปเดต)
 */
export function migrate(db: DatabaseSync, upTo: number = SCHEMA_VERSION): void {
  const row = db.prepare("PRAGMA user_version").get() as { user_version: number } | undefined;
  const current = row?.user_version ?? 0;
  if (current > SCHEMA_VERSION) {
    throw new Error(`ไฟล์บันทึกเป็นรุ่น ${current} ใหม่กว่าโค้ดนี้ (รุ่น ${SCHEMA_VERSION}) ห้ามเปิดด้วยโค้ดเก่า`);
  }
  if (!Number.isSafeInteger(upTo) || upTo < 0 || upTo > SCHEMA_VERSION) throw new RangeError(`upTo ต้องอยู่ระหว่าง 0 ถึง ${SCHEMA_VERSION}`);
  for (let version = current; version < upTo; version++) {
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(MIGRATIONS[version]!);
      db.exec(`PRAGMA user_version = ${version + 1}`);
      db.exec("COMMIT");
    } catch (err) {
      if (db.isTransaction) db.exec("ROLLBACK");
      throw err;
    }
  }
}
