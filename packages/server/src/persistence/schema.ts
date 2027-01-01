// โครงตารางของไฟล์บันทึก SQLite เจ้าของไฟล์: ลูกทีม ข
// เลขรุ่นเก็บใน PRAGMA user_version เพิ่มรุ่นใหม่ได้โดยต่อท้าย MIGRATIONS เท่านั้น ห้ามแก้รุ่นที่ใช้แล้ว
import type { DatabaseSync } from "node:sqlite";
import { ensureGuildRecruitmentSchema } from "../guild/guild-recruitment.ts";
import { ensureAccountStorageSchema } from "./account-storage-schema.ts";
import { ensureNameMemorySchema } from "../naming/name-memory.ts";
import { ensureFashionSchema } from "./fashion-ledger.ts";
import { ensureVisitedMaps } from "./visited-maps-seed.ts";
import { ensureMailboxSchema } from "./mailbox-ledger.ts";
import { ensureMarketSchema } from "./market-ledger.ts";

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
  // รุ่น 11 (16–17 ธ.ค. G11.17 G11.19 G11.21 เพื่อน คำขอ และบล็อกแชต G11.37 · แชมป์ ทีม E): เพิ่มอย่างเดียว ข้อมูลเดิมอยู่ครบ (ทุกคนเริ่มไม่มีเพื่อนและไม่บล็อกใคร)
  // หัวหน้าตัดสิน 17 ธ.ค.: สังคมทั้งชุดเป็นรุ่นเดียว (รุ่น 11 ของทีม E) · รุ่น 12 ต่อจากนี้คือ growth_resets ของทีม B (G4.8 claude/stat-reset)
  // friend_links: เพื่อน 1 คู่ = 2 แถว (ฝั่งละแถว) ดาวคนโปรดแยกรายผู้ใช้ · ลบเพื่อน = ลบทั้งสองแถวพร้อมดาว
  // friend_requests: คำขอที่รอตอบเท่านั้น (ตอบรับ ปฏิเสธ ยกเลิก = ลบแถว) คู่ละไม่เกิน 1 คำขอต่อทิศ
  // friend_results: ผลแรกของแต่ละ requestId ต่อผู้เล่น (ส่งรหัสเดิมซ้ำแม้หลังปิดเปิดเซิร์ฟเวอร์ได้ผลแรก ไม่เขียนซ้ำ ไม่แจ้งซ้ำ) · เก็บล่าสุด FRIENDS.requestMemory รายการต่อคน
  `
  CREATE TABLE friend_links (
    player_id  TEXT NOT NULL REFERENCES players (player_id),
    friend_id  TEXT NOT NULL REFERENCES players (player_id),
    favorite   INTEGER NOT NULL DEFAULT 0 CHECK (favorite IN (0, 1)),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (player_id, friend_id),
    CHECK (player_id <> friend_id)
  ) STRICT;

  CREATE TABLE friend_requests (
    from_id    TEXT NOT NULL REFERENCES players (player_id),
    to_id      TEXT NOT NULL REFERENCES players (player_id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (from_id, to_id),
    CHECK (from_id <> to_id)
  ) STRICT;
  CREATE INDEX friend_requests_to ON friend_requests (to_id);

  CREATE TABLE friend_results (
    player_id  TEXT NOT NULL REFERENCES players (player_id),
    request_id TEXT NOT NULL,
    action     TEXT NOT NULL,
    target_id  TEXT NOT NULL,
    ok         INTEGER NOT NULL CHECK (ok IN (0, 1)),
    outcome    TEXT,
    reason     TEXT,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (player_id, request_id)
  ) STRICT;

  -- chat_blocks: ผู้บล็อก → ผู้ถูกบล็อก (ทิศเดียว) · แชตของทีม ค อ่านเขียนผ่าน social/chat-block-store.ts · ชื่อที่แสดงอ่านจาก players ตอนโหลด (ชื่อปัจจุบัน)
  CREATE TABLE chat_blocks (
    blocker_id TEXT NOT NULL REFERENCES players (player_id),
    blocked_id TEXT NOT NULL REFERENCES players (player_id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (blocker_id, blocked_id),
    CHECK (blocker_id <> blocked_id)
  ) STRICT;
  CREATE INDEX chat_blocks_blocked ON chat_blocks (blocked_id);
  `,
  // v12. NULL is a pre-quality or shop item. Moving a piece copies the same snapshot atomically.
  `
  ALTER TABLE item_stacks ADD COLUMN quality_json TEXT;
  ALTER TABLE equipped_items ADD COLUMN quality_json TEXT;
  ALTER TABLE storage_stacks ADD COLUMN quality_json TEXT;
  ALTER TABLE buyback_entries ADD COLUMN quality_json TEXT;
  `,
  // v13 · per-instance upgrades (forge). Equipped and bag share stack_id. Other containers re-key items.
  `
  CREATE TABLE forge_levels (
    stack_id TEXT PRIMARY KEY,
    level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 10)
  ) STRICT;
  CREATE TABLE forge_requests (
    player_id TEXT NOT NULL REFERENCES players(player_id),
    request_id TEXT NOT NULL,
    result_json TEXT NOT NULL,
    PRIMARY KEY(player_id,request_id)
  ) STRICT;
  ALTER TABLE storage_stacks ADD COLUMN forge_level INTEGER NOT NULL DEFAULT 0 CHECK(forge_level BETWEEN 0 AND 10);
  ALTER TABLE buyback_entries ADD COLUMN forge_level INTEGER NOT NULL DEFAULT 0 CHECK(forge_level BETWEEN 0 AND 10);
  `,
  // รุ่น 14 (25 ธ.ค. 2026 งาน G1.30) จุดยืนล่าสุด: เข้าเกมใหม่ยืนที่เดิม
  // ตารางใหม่ล้วน ไม่แตะตารางเดิมแม้แต่แถวเดียว · x, y ใช้ได้กับ map_id เท่านั้น (แมพล่าสุดไม่ตรง = ไม่ใช้)
  // ไม่มีแถว = เกิดที่จุดเกิดของแมพเหมือนเดิม · ถอยรุ่น: ลบตารางนี้แล้วตั้ง user_version = 13 ข้อมูลอื่นไม่หาย
  // DROP ก่อน: ไฟล์ที่ถอยไปรุ่น 13 โดยไม่ลบตาราง อัปเดตซ้ำได้และไม่เอาจุดเก่ามาใช้
  `
  DROP TABLE IF EXISTS player_spots;
  CREATE TABLE player_spots (
    player_id TEXT PRIMARY KEY REFERENCES players (player_id) ON DELETE CASCADE,
    map_id    TEXT NOT NULL,
    x         REAL NOT NULL,
    y         REAL NOT NULL,
    saved_at  INTEGER NOT NULL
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
  if (upTo === SCHEMA_VERSION) {
    ensureMailboxSchema(db);
    ensureMarketSchema(db);
    // G7.98 additive archive. Keep the original stack identity and slot for rollback.
    db.exec(`CREATE TABLE IF NOT EXISTS novice_outfit_archive (
      stack_id TEXT PRIMARY KEY,
      player_id TEXT NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
      original_row TEXT NOT NULL,
      archived_at INTEGER NOT NULL
    ) STRICT`);
    // G1.12 extension v1, additive for both the main and beta migration lines.
    db.exec(`CREATE TABLE IF NOT EXISTS player_appearance (
      player_id TEXT PRIMARY KEY REFERENCES players(player_id) ON DELETE CASCADE,
      look TEXT NOT NULL CHECK(look GLOB '[MF]0[1-9]:[0-9]:[0-4]')
    ) STRICT`);
    db.exec(`CREATE TABLE IF NOT EXISTS skill_reset_requests (
      player_id TEXT NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
      request_id TEXT NOT NULL,
      applied_json TEXT NOT NULL,
      PRIMARY KEY (player_id, request_id)
    ) STRICT`);
    // G7.155: บันทึกการคืนแต้มสเตตัสแยกจากการคืนแต้มสกิล · รุ่นเซฟ 14 เดิม
    db.exec(`CREATE TABLE IF NOT EXISTS stat_reset_requests (
      player_id TEXT NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
      request_id TEXT NOT NULL,
      applied_json TEXT NOT NULL,
      PRIMARY KEY (player_id, request_id)
    ) STRICT`);
    // (G1.31 27 ธ.ค. 2026) เลือดและมานาตอนออกจากแมพ · ตารางเพิ่มเติมนอกเลขรุ่น เซิร์ฟเวอร์รุ่นก่อนเปิดไฟล์นี้ได้และไม่แตะ
    // ใช้ได้เมื่อ saved_at ตรงกับแถวใน player_spots (จดรายการเดียวกัน): ถอยรุ่นไปเล่นแล้วกลับมา ค่าเก่าจึงไม่ถูกใช้
    db.exec(`CREATE TABLE IF NOT EXISTS player_vitals (
      player_id TEXT PRIMARY KEY REFERENCES players(player_id) ON DELETE CASCADE,
      map_id TEXT NOT NULL,
      hp INTEGER NOT NULL CHECK(hp >= 1),
      mp INTEGER NOT NULL CHECK(mp >= 0),
      saved_at INTEGER NOT NULL
    ) STRICT`);
    // G6.112 · one world calendar, no character data or schema version change.
    db.exec("CREATE TABLE IF NOT EXISTS oakheart_world(id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL) STRICT");
    // (G2.26 29 ธ.ค. 2026) แถบลัดของตัวละคร · ตารางเพิ่มเติมนอกเลขรุ่นแบบเดียวกัน เซิร์ฟเวอร์รุ่นก่อนเปิดไฟล์ได้และไม่อ่าน
    db.exec(`CREATE TABLE IF NOT EXISTS player_hotbars (
      player_id TEXT PRIMARY KEY REFERENCES players(player_id) ON DELETE CASCADE,
      layout TEXT NOT NULL CHECK(length(layout) <= 2000),
      saved_at INTEGER NOT NULL
    ) STRICT`);
    // (G1.41 30 ธ.ค. 2026) คำขอใช้การ์ดเปลี่ยนชื่อที่สำเร็จแล้ว (ส่งซ้ำ = ผลเดิม) · ตารางเพิ่มเติมนอกเลขรุ่นแบบเดียวกัน
    db.exec(`CREATE TABLE IF NOT EXISTS remake_requests (
      player_id TEXT NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
      request_id TEXT NOT NULL,
      old_name TEXT NOT NULL,
      old_look TEXT,
      new_name TEXT NOT NULL,
      new_look TEXT,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (player_id, request_id)
    ) STRICT`);
    // (G11.7) กิลด์ผู้เล่น สมาชิก และคำเชิญ · ตารางเพิ่มเติมนอกเลขรุ่นแบบเดียวกัน เซิร์ฟเวอร์รุ่นก่อนหน้ายังเปิดเซฟนี้ได้ ถอยรุ่นแล้วกลับมากิลด์ยังอยู่
    // ตัวละครที่ถูกลบตอนถอยรุ่นออกจากกิลด์เองตอนเปิดครั้งถัดไป (guild/guild-store.ts)
    db.exec(`CREATE TABLE IF NOT EXISTS guilds (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL, emblem TEXT NOT NULL, color TEXT NOT NULL,
      level INTEGER NOT NULL DEFAULT 1, exp INTEGER NOT NULL DEFAULT 0, total_exp INTEGER NOT NULL DEFAULT 0,
      officer_name TEXT NOT NULL DEFAULT 'รองหัวหน้า', member_name TEXT NOT NULL DEFAULT 'สมาชิก',
      quest_day TEXT NOT NULL, quest_count INTEGER NOT NULL DEFAULT 0, quest_goal INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS guild_members (
      player_id TEXT PRIMARY KEY REFERENCES players(player_id), guild_id TEXT NOT NULL REFERENCES guilds(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK(role IN ('leader','officer','member')), joined_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS guild_member_list ON guild_members(guild_id);
    CREATE UNIQUE INDEX IF NOT EXISTS guild_one_leader ON guild_members(guild_id) WHERE role='leader';
    CREATE TABLE IF NOT EXISTS guild_invites (
      guild_id TEXT NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, player_id TEXT NOT NULL REFERENCES players(player_id),
      from_id TEXT NOT NULL REFERENCES players(player_id), expires_at INTEGER NOT NULL, PRIMARY KEY(guild_id,player_id)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS guild_invites_of ON guild_invites(player_id);
    -- (G11.79) taken guild quest cards, one per kind; unknown to older servers, deleted with the guild
    CREATE TABLE IF NOT EXISTS guild_cards (
      guild_id TEXT NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, kind TEXT NOT NULL,
      card_id TEXT NOT NULL, map_id TEXT, type_id TEXT,
      goal INTEGER NOT NULL, count INTEGER NOT NULL DEFAULT 0, exp INTEGER NOT NULL,
      taken_by TEXT NOT NULL, taken_at INTEGER NOT NULL, done_in TEXT,
      PRIMARY KEY(guild_id,kind)
    ) STRICT;
    -- (G11.122) kind: two cards of one kind are "map" and "map#2". Kinds of G11.123 keep what they ask for in map_id and
    -- type_id (guild-store.ts). An older server skips both, and goes on with the kinds it knows in the same rows.
    -- The cards drawn for the running day and week: the same set until the period ends, whatever changes meanwhile.
    CREATE TABLE IF NOT EXISTS guild_offers (
      guild_id TEXT NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, period TEXT NOT NULL,
      start TEXT NOT NULL, offers TEXT NOT NULL, PRIMARY KEY(guild_id,period)
    ) STRICT;
    -- (G11.123) "Members help" cards: each member's part, in sixtieths of a monster (a party shares one monster).
    CREATE TABLE IF NOT EXISTS guild_card_members (
      guild_id TEXT NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, card_id TEXT NOT NULL,
      player_id TEXT NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
      part INTEGER NOT NULL, PRIMARY KEY(guild_id,card_id,player_id)
    ) STRICT;
    -- (G11.124 G11.125) What the leader asks of applicants, and the emblem from before a level emblem. Older servers do not
    -- know the table: their guilds simply ask for nothing meanwhile.
    CREATE TABLE IF NOT EXISTS guild_profile (
      guild_id TEXT PRIMARY KEY REFERENCES guilds(id) ON DELETE CASCADE,
      join_note TEXT NOT NULL DEFAULT '', min_level INTEGER NOT NULL DEFAULT 1, first_emblem TEXT
    ) STRICT;
    -- (G11.80) Account receipt survives changing guilds or characters. Additive to schema 14.
    CREATE TABLE IF NOT EXISTS guild_level_gifts (
      account_key TEXT PRIMARY KEY, claimed_at INTEGER NOT NULL
    ) STRICT;
    -- (G11.106) How much each member helped. joined_at names the membership: a row of an earlier one (left on an older
    -- server, which does not know this table) counts for nothing.
    CREATE TABLE IF NOT EXISTS guild_help (
      player_id TEXT PRIMARY KEY REFERENCES players(player_id) ON DELETE CASCADE,
      guild_id TEXT NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, joined_at INTEGER NOT NULL,
      total INTEGER NOT NULL, week TEXT NOT NULL, week_count INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS guild_help_of ON guild_help(guild_id);
    -- (G11.111) The guild's own points, never taken away when a member leaves. A guild without a row (from before this
    -- table, or made on an older server) starts, once, from what its cards show; a card taken again has lost its old
    -- count, so never less than its best helper. Older servers do not know the table.
    CREATE TABLE IF NOT EXISTS guild_points (
      guild_id TEXT PRIMARY KEY REFERENCES guilds(id) ON DELETE CASCADE,
      points INTEGER NOT NULL, reached_at INTEGER NOT NULL
    ) STRICT;
    INSERT INTO guild_points(guild_id,points,reached_at)
      SELECT g.id,
        MAX(COALESCE((SELECT SUM(c.count) FROM guild_cards c WHERE c.guild_id=g.id),0), COALESCE((SELECT MAX(h.total) FROM guild_help h WHERE h.guild_id=g.id),0)),
        COALESCE((SELECT MAX(c.taken_at) FROM guild_cards c WHERE c.guild_id=g.id),0)
      FROM guilds g WHERE NOT EXISTS (SELECT 1 FROM guild_points p WHERE p.guild_id=g.id);`);
    // (G9.107) แมพที่เคยไป + เติมให้ตัวละครเดิมครั้งเดียว
    ensureGuildRecruitmentSchema(db);
    ensureFashionSchema(db);
    ensureAccountStorageSchema(db);
    ensureNameMemorySchema(db); // (G1.46) คำที่สอนตัวกรองชื่อ และชื่อที่ลองตั้ง
    ensureVisitedMaps(db);
  }
}
