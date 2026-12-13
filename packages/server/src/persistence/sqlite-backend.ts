// การบันทึกถาวรด้วย SQLite ที่มากับ Node (node:sqlite) เจ้าของไฟล์: ลูกทีม ข
// node:sqlite ทำงานแบบ synchronous ทุกรายการจึงจบในจังหวะเดียว ไม่มีคำขออื่นแทรกกลางรายการ
// ไฟล์เดียวใช้ได้กับเซิร์ฟเวอร์ตัวเดียวเท่านั้น หลายเครื่องพร้อมกันต้องรอตัว PostgreSQL (ราววง 4)
//
// การรอดิสก์ (13 ธ.ค. 2026): synchronous ทั้งหมด = ทุก COMMIT ที่ต้องรอดิสก์ (fsync) บล็อกเธรดเกมทุกห้องจนดิสก์ตอบ
// - ตัวละครใหม่ EXP ของ ภารกิจ: รอดิสก์ทุกรายการ (FULL) ตอบผู้เล่นแล้ว = ไฟดับก็ไม่หาย
// - แมพล่าสุด (setLastMap ตอนเข้าห้อง): ไม่รอดิสก์ (NORMAL เฉพาะรายการนี้) เขียนลง WAL ในแคชของระบบแล้วไปต่อ
//   ถาวรเมื่อรายการ FULL ถัดไป (fsync ทั้งไฟล์ WAL รวมรายการก่อนหน้า) checkpoint หรือปิดไฟล์
//   โปรเซสตาย/ถูกฆ่า: ไม่หาย (อยู่ในแคชของระบบแล้ว) · ไฟดับ/Windows ล่มก่อนถาวร: ได้แมพล่าสุดก่อนหน้า
//   ไม่มีผลกับตัวละครซ้ำ (ทะเบียนห้องอยู่ในหน่วยความจำ เริ่มใหม่ว่าง) และไม่แตะของหรือ EXP (WAL ไม่เสียรูป เสียได้แค่รายการท้าย)
// - อ่านอย่างเดียว (โหลดตัวละครเดิม กระเป๋า ภารกิจ แมพล่าสุด) ไม่รอดิสก์
// ที่ยังรอดิสก์บนเธรดเกม: รายการ FULL ข้างบน และ checkpoint อัตโนมัติ (ทุก ~1000 หน้า WAL ทำในรายการที่ข้ามเกณฑ์ รายการไหนก็ได้)
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync, type SQLInputValue, type StatementSync } from "node:sqlite";
import type { ItemStack, PickupResult, PlayerProgress, QuestRecord } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { migrate } from "./schema.ts";
import type { BagRules, PickupCommit, SaleCommit, SaleRecord, SaveBackend } from "./types.ts";

/**
 * (รอบ 8) เงินอยู่ในกระเป๋าเงิน (players.coins) ไม่ใช่กองในกระเป๋าของ จึงไม่กินช่อง
 * กระเป๋าที่ส่งให้ผู้เล่นยังมีเงินเป็นบรรทัด currency.coin บรรทัดเดียวเหมือนเดิม (HUD "เงิน" รวมยอดจากบรรทัดนี้) รหัสกองคงที่นี้
 */
export const WALLET_STACK_ID = "wallet";

export interface SqliteBackendOptions {
  /**
   * "full" (ค่าเริ่มต้น): รอเขียนดิสก์ทุกรายการ ไฟดับก็ไม่เสียของ
   *   วัดบนเครื่องพัฒนา 11 ธ.ค. 2026: ฆ่ามอน + เก็บของ 1 คู่ บล็อกลูปเกม p50 0.9 ms, p95 1.3 ms, สูงสุด 2.2 ms
   * "normal": เร็วกว่า (p50 0.15 ms แต่บางครั้งกระตุก 7 ms) เซิร์ฟเวอร์ค้างข้อมูลไม่หาย
   *   แต่ไฟดับหรือ Windows ล่มอาจเสียรายการท้าย ๆ
   */
  synchronous?: "full" | "normal";
  /**
   * ทดสอบเท่านั้น: เรียกตรงที่ SQLite รอดิสก์จริง (COMMIT ที่เขียนแถวขณะโหมด FULL) พร้อมชื่อรายการ
   * ใช้จำลองดิสก์ช้าโดยบล็อกเธรดในนี้ · ไม่ใส่ = ไม่ตรวจอะไรเพิ่ม
   */
  onDiskFlush?: (operation: string) => void;
}

/** เปิดไฟล์บันทึก (สร้างโฟลเดอร์และตารางถ้ายังไม่มี) ใช้ ":memory:" สำหรับทดสอบที่ไม่ต้องเก็บถาวร */
export function openSqliteBackend(file: string, options: SqliteBackendOptions = {}): SaveBackend {
  return new SqliteSaveBackend(file, options);
}

type Row = Record<string, unknown>;

class SqliteSaveBackend implements SaveBackend {
  readonly #db: DatabaseSync;
  readonly #q: Statements;
  /** โหมดหลักของไฟล์ (FULL เว้นแต่ตั้ง normal) · setLastMap ลดเป็น NORMAL เฉพาะรายการตัวเอง */
  readonly #full: boolean;
  readonly #onDiskFlush: ((operation: string) => void) | undefined;
  readonly #probe: { changes: Query; synchronous: Query } | undefined;
  #closed = false;

  constructor(file: string, options: SqliteBackendOptions) {
    if (file !== ":memory:") mkdirSync(dirname(resolve(file)), { recursive: true });
    const db = new DatabaseSync(file, { timeout: 5000, enableForeignKeyConstraints: true });
    try {
      db.exec("PRAGMA journal_mode = WAL");
      db.exec(`PRAGMA synchronous = ${options.synchronous === "normal" ? "NORMAL" : "FULL"}`);
      migrate(db);
      this.#q = prepareStatements(db);
      this.#full = options.synchronous !== "normal";
      this.#onDiskFlush = options.onDiskFlush;
      if (options.onDiskFlush) {
        this.#probe = {
          changes: db.prepare("SELECT total_changes() AS n") as unknown as Query,
          synchronous: db.prepare("PRAGMA synchronous") as unknown as Query,
        };
      }
    } catch (err) {
      db.close();
      throw err;
    }
    this.#db = db;
  }

  async loadOrCreatePlayer(playerKey: string, name: string): Promise<PlayerProgress> {
    assertText(playerKey, "playerKey");
    assertText(name, "name");
    return this.#transaction("loadOrCreatePlayer", () => {
      const found = this.#q.playerByKey.get(playerKey);
      if (found) return toProgress(found);
      const playerId = randomUUID();
      const now = Date.now();
      this.#q.insertPlayer.run(playerId, playerKey, name, now, now);
      return { playerId, name, level: 1, exp: 0 };
    });
  }

  async applyKillReward(input: {
    rewardId: string;
    playerId: string;
    expGained: number;
    newLevel: number;
    newExp: number;
  }): Promise<PlayerProgress> {
    const { rewardId, playerId, expGained, newLevel, newExp } = input;
    assertText(rewardId, "rewardId");
    assertText(playerId, "playerId");
    assertInt(expGained, "expGained", 0);
    assertInt(newLevel, "newLevel", 1);
    assertInt(newExp, "newExp", 0);
    return this.#transaction("applyKillReward", () => {
      const before = this.#q.playerById.get(playerId);
      if (!before) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const now = Date.now();
      const inserted = this.#q.insertReward.run(playerId, rewardId, expGained, now);
      // รางวัลใหม่เท่านั้นที่เปลี่ยนค่า และไม่ยอมให้ค่าถอยหลัง (กันรางวัลที่มาสลับลำดับทับค่าใหม่กว่า)
      if (Number(inserted.changes) === 1 && isAhead(newLevel, newExp, int(before, "level"), int(before, "exp"))) {
        this.#q.updateProgress.run(newLevel, newExp, now, playerId);
      }
      return toProgress(this.#q.playerById.get(playerId)!);
    });
  }

  /** กองของตามลำดับที่ได้มา · มีเงิน = บรรทัดเงินบรรทัดแรก (WALLET_STACK_ID) */
  async getInventory(playerId: string): Promise<ItemStack[]> {
    this.#assertOpen();
    const stacks = this.#q.stacksOf.all(playerId).map(toStack);
    const coins = this.#coinsOf(playerId);
    return coins > 0 ? [walletLine(coins), ...stacks] : stacks;
  }

  async findPickupResult(playerId: string, requestId: string): Promise<PickupResult | undefined> {
    this.#assertOpen();
    const row = this.#q.pickupById.get(playerId, requestId);
    return row ? parseResult(row) : undefined;
  }

  async recordPickupResult(playerId: string, result: PickupResult): Promise<PickupResult> {
    if (result.ok) throw new Error("recordPickupResult ใช้กับผลที่ไม่สำเร็จเท่านั้น ผลสำเร็จต้องผ่าน commitPickup");
    return this.#transaction("recordPickupResult", () => {
      const saved = this.#q.insertPickup.run(
        playerId, result.requestId, result.dropId, null, 0, JSON.stringify(result), Date.now(),
      );
      if (Number(saved.changes) === 1) return result;
      return parseResult(this.#q.pickupById.get(playerId, result.requestId)!);
    });
  }

  async commitPickup(input: PickupCommit, rules: BagRules): Promise<PickupResult> {
    const { requestId, playerId, dropId, itemTypeId, qty } = input;
    assertInt(qty, "qty", 1);
    return this.#transaction("commitPickup", () => {
      const prior = this.#q.pickupById.get(playerId, requestId);
      if (prior) return parseResult(prior);
      if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);

      let result: PickupResult;
      if (this.#q.claimOf.get(dropId)) {
        result = { requestId, dropId, ok: false, reason: "not-found" };
      } else {
        // เหรียญ (ของเก่าที่ยังดรอปอยู่) เข้ากระเป๋าเงิน ไม่ต้องมีช่องว่าง
        const stack = itemTypeId === ITEM.coin ? this.#addCoins(playerId, qty) : this.#addToBag(playerId, itemTypeId, qty, rules);
        result = stack
          ? { requestId, dropId, ok: true, stack }
          : { requestId, dropId, ok: false, reason: "bag-full" };
      }
      this.#q.insertPickup.run(
        playerId, requestId, dropId, result.ok ? dropId : null, result.ok ? 1 : 0, JSON.stringify(result), Date.now(),
      );
      return result;
    });
  }

  // ---------- ร้านรับซื้อและกระเป๋าเงิน (ฐานข้อมูลรุ่น 3) ----------

  async findSale(playerId: string, requestId: string): Promise<SaleRecord | undefined> {
    this.#assertOpen();
    const row = this.#q.saleById.get(playerId, requestId);
    return row ? toSale(row) : undefined;
  }

  async commitSale(input: SaleCommit): Promise<SaleRecord | "not-enough"> {
    const { requestId, playerId, npcId, itemTypeId, qty, unitPrice } = input;
    assertText(requestId, "requestId");
    assertText(npcId, "npcId");
    assertText(itemTypeId, "itemTypeId");
    assertInt(qty, "qty", 1);
    assertInt(unitPrice, "unitPrice", 0);
    if (itemTypeId === ITEM.coin) throw new Error("ขายเหรียญไม่ได้");
    return this.#transaction("commitSale", () => {
      const prior = this.#q.saleById.get(playerId, requestId);
      if (prior) return toSale(prior);
      if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);

      // กองเล็กก่อน (ขายแล้วช่องว่างเร็ว) · หักทีละกอง กองที่หมดลบทิ้ง (qty > 0 เสมอ)
      const stacks = this.#q.stacksOfType.all(playerId, itemTypeId);
      const owned = stacks.reduce((sum, s) => sum + int(s, "qty"), 0);
      if (owned < qty) return "not-enough";
      let left = qty;
      for (const s of stacks) {
        if (left === 0) break;
        const have = int(s, "qty");
        const take = Math.min(have, left);
        if (take === have) this.#q.deleteStack.run(str(s, "stack_id"));
        else this.#q.takeQty.run(take, str(s, "stack_id"));
        left -= take;
      }
      const coinsGained = qty * unitPrice;
      this.#addCoins(playerId, coinsGained);
      this.#q.insertSale.run(playerId, requestId, npcId, itemTypeId, qty, coinsGained, Date.now());
      return { requestId, npcId, itemTypeId, qty, coinsGained };
    });
  }

  // ---------- แมพล่าสุดและภารกิจ (ฐานข้อมูลรุ่น 2) ----------

  /** ไม่รอดิสก์ (ดูหัวไฟล์) · อ่านค่าใหม่ได้ทันทีจากการเชื่อมต่อเดียวกัน */
  async setLastMap(playerId: string, mapId: string): Promise<void> {
    assertText(playerId, "playerId");
    assertText(mapId, "mapId");
    this.#withoutDiskWait(() =>
      this.#transaction("setLastMap", () => {
        const saved = this.#q.setLastMap.run(mapId, Date.now(), playerId);
        if (Number(saved.changes) !== 1) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      }),
    );
  }

  async getLastMap(playerId: string): Promise<string | null> {
    this.#assertOpen();
    const value = this.#q.lastMapOf.get(playerId)?.["last_map_id"];
    return typeof value === "string" ? value : null;
  }

  async getQuests(playerId: string): Promise<QuestRecord[]> {
    this.#assertOpen();
    return this.#q.questsOf.all(playerId).map(toQuest);
  }

  async advanceQuest(input: { playerId: string; questId: string; eventId: string; goal: number }): Promise<{
    quest: QuestRecord;
    changed: boolean;
  }> {
    const { playerId, questId, eventId, goal } = input;
    assertText(playerId, "playerId");
    assertText(questId, "questId");
    assertText(eventId, "eventId");
    assertInt(goal, "goal", 1);
    return this.#transaction("advanceQuest", () => {
      if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const now = Date.now();
      this.#q.startQuest.run(playerId, questId, goal, now);
      let changed = false;
      // เหตุการณ์ใหม่เท่านั้นที่นับ และไม่เกิน goal ที่บันทึกไว้ตอนเริ่มภารกิจ
      const counted = this.#q.insertQuestEvent.run(playerId, questId, eventId, now);
      if (Number(counted.changes) === 1) changed = Number(this.#q.stepQuest.run(now, now, playerId, questId).changes) === 1;
      return { quest: toQuest(this.#q.questOf.get(playerId, questId)!), changed };
    });
  }

  async close(): Promise<void> {
    if (this.#closed) return;
    this.#closed = true;
    this.#db.close();
  }

  #coinsOf(playerId: string): number {
    const row = this.#q.coinsOf.get(playerId);
    return row ? int(row, "coins") : 0;
  }

  /** เพิ่มเงินในกระเป๋าเงิน (ต้องอยู่ในรายการ) คืนบรรทัดเงินหลังเพิ่ม · เกินเลขปลอดภัยของ JS = error ไม่บันทึก */
  #addCoins(playerId: string, amount: number): ItemStack {
    const total = this.#coinsOf(playerId) + amount;
    if (!Number.isSafeInteger(total)) throw new Error(`เงินของ ${playerId} เกินที่นับได้`);
    if (amount > 0) this.#q.addCoins.run(amount, Date.now(), playerId);
    return walletLine(total);
  }

  /** เพิ่มของเข้ากองเดิมถ้ารวมได้ ไม่งั้นเปิดกองใหม่ คืน undefined เมื่อกระเป๋าเต็ม */
  #addToBag(playerId: string, itemTypeId: string, qty: number, rules: BagRules): ItemStack | undefined {
    if (rules.stackable && qty <= rules.maxStackQty) {
      const target = this.#q.mergeTarget.get(playerId, itemTypeId, rules.maxStackQty - qty);
      if (target) {
        const stackId = str(target, "stack_id");
        this.#q.addQty.run(qty, stackId);
        return { stackId, itemTypeId, qty: int(target, "qty") + qty };
      }
    }
    const count = int(this.#q.countStacks.get(playerId)!, "n");
    if (count >= rules.maxBagStacks) return undefined;
    const stackId = randomUUID();
    this.#q.insertStack.run(stackId, playerId, itemTypeId, qty, Date.now());
    return { stackId, itemTypeId, qty };
  }

  /** ทำทั้งก้อนหรือไม่ทำเลย fn ต้องเป็นงาน synchronous ห้ามมี await ข้างใน · operation = ชื่อรายการ (ใช้กับ onDiskFlush) */
  #transaction<T>(operation: string, fn: () => T): T {
    this.#assertOpen();
    const before = this.#probe ? int(this.#probe.changes.get()!, "n") : 0;
    this.#db.exec("BEGIN IMMEDIATE");
    let value: T;
    try {
      value = fn();
      if (value instanceof Promise) throw new Error("งานในรายการฐานข้อมูลต้องเป็น synchronous");
      this.#db.exec("COMMIT");
    } catch (err) {
      if (this.#db.isTransaction) this.#db.exec("ROLLBACK");
      throw err;
    }
    // ถามจาก SQLite เอง: รายการนี้เขียนแถวจริงไหม และตอน COMMIT อยู่โหมดที่รอดิสก์ไหม (FULL = 2, EXTRA = 3)
    if (this.#probe && this.#onDiskFlush) {
      const wrote = int(this.#probe.changes.get()!, "n") > before;
      if (wrote && int(this.#probe.synchronous.get()!, "synchronous") >= 2) this.#onDiskFlush(operation);
    }
    return value;
  }

  /** ทำ fn ด้วย synchronous NORMAL (COMMIT ไม่ fsync) แล้วคืนโหมด FULL เสมอ แม้ fn ล้ม */
  #withoutDiskWait<T>(fn: () => T): T {
    this.#assertOpen();
    if (!this.#full) return fn();
    this.#db.exec("PRAGMA synchronous = NORMAL");
    try {
      return fn();
    } finally {
      this.#db.exec("PRAGMA synchronous = FULL");
    }
  }

  #assertOpen(): void {
    if (this.#closed) throw new Error("ระบบบันทึกปิดแล้ว");
  }
}

interface Statements {
  playerByKey: Query;
  playerById: Query;
  insertPlayer: StatementSync;
  insertReward: StatementSync;
  updateProgress: StatementSync;
  stacksOf: Query;
  mergeTarget: Query;
  addQty: StatementSync;
  countStacks: Query;
  insertStack: StatementSync;
  pickupById: Query;
  claimOf: Query;
  insertPickup: StatementSync;
  setLastMap: StatementSync;
  lastMapOf: Query;
  coinsOf: Query;
  addCoins: StatementSync;
  stacksOfType: Query;
  takeQty: StatementSync;
  deleteStack: StatementSync;
  saleById: Query;
  insertSale: StatementSync;
  questsOf: Query;
  questOf: Query;
  startQuest: StatementSync;
  insertQuestEvent: StatementSync;
  stepQuest: StatementSync;
}

/** คำสั่ง SELECT ที่คืนแถวเป็น Row */
interface Query {
  get(...params: SQLInputValue[]): Row | undefined;
  all(...params: SQLInputValue[]): Row[];
}

function prepareStatements(db: DatabaseSync): Statements {
  const q = (sql: string) => db.prepare(sql) as unknown as Query;
  return {
    playerByKey: q("SELECT player_id, name, level, exp FROM players WHERE player_key = ?"),
    playerById: q("SELECT player_id, name, level, exp FROM players WHERE player_id = ?"),
    insertPlayer: db.prepare(
      "INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES (?, ?, ?, 1, 0, ?, ?)",
    ),
    insertReward: db.prepare(
      "INSERT INTO applied_rewards (player_id, reward_id, exp_gained, applied_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
    ),
    updateProgress: db.prepare("UPDATE players SET level = ?, exp = ?, updated_at = ? WHERE player_id = ?"),
    stacksOf: q("SELECT stack_id, item_type_id, qty FROM item_stacks WHERE player_id = ? ORDER BY rowid"),
    mergeTarget: q(
      "SELECT stack_id, qty FROM item_stacks WHERE player_id = ? AND item_type_id = ? AND qty <= ? ORDER BY rowid DESC LIMIT 1",
    ),
    addQty: db.prepare("UPDATE item_stacks SET qty = qty + ? WHERE stack_id = ?"),
    countStacks: q("SELECT COUNT(*) AS n FROM item_stacks WHERE player_id = ?"),
    insertStack: db.prepare(
      "INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)",
    ),
    pickupById: q("SELECT result_json FROM pickup_requests WHERE player_id = ? AND request_id = ?"),
    claimOf: q("SELECT 1 AS hit FROM pickup_requests WHERE claimed_drop_id = ?"),
    insertPickup: db.prepare(
      "INSERT INTO pickup_requests (player_id, request_id, drop_id, claimed_drop_id, ok, result_json, created_at)" +
        " VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
    ),
    setLastMap: db.prepare("UPDATE players SET last_map_id = ?, updated_at = ? WHERE player_id = ?"),
    lastMapOf: q("SELECT last_map_id FROM players WHERE player_id = ?"),
    coinsOf: q("SELECT coins FROM players WHERE player_id = ?"),
    addCoins: db.prepare("UPDATE players SET coins = coins + ?, updated_at = ? WHERE player_id = ?"),
    stacksOfType: q(
      "SELECT stack_id, qty FROM item_stacks WHERE player_id = ? AND item_type_id = ? ORDER BY qty ASC, rowid ASC",
    ),
    takeQty: db.prepare("UPDATE item_stacks SET qty = qty - ? WHERE stack_id = ?"),
    deleteStack: db.prepare("DELETE FROM item_stacks WHERE stack_id = ?"),
    saleById: q(
      "SELECT request_id, npc_id, item_type_id, qty, coins_gained FROM sell_requests WHERE player_id = ? AND request_id = ?",
    ),
    insertSale: db.prepare(
      "INSERT INTO sell_requests (player_id, request_id, npc_id, item_type_id, qty, coins_gained, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ),
    questsOf: q("SELECT quest_id, progress, goal FROM quest_progress WHERE player_id = ? ORDER BY rowid"),
    questOf: q("SELECT quest_id, progress, goal FROM quest_progress WHERE player_id = ? AND quest_id = ?"),
    startQuest: db.prepare(
      "INSERT INTO quest_progress (player_id, quest_id, progress, goal, completed_at, updated_at)" +
        " VALUES (?, ?, 0, ?, NULL, ?) ON CONFLICT DO NOTHING",
    ),
    insertQuestEvent: db.prepare(
      "INSERT INTO quest_events (player_id, quest_id, event_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
    ),
    stepQuest: db.prepare(
      "UPDATE quest_progress SET progress = progress + 1," +
        " completed_at = CASE WHEN progress + 1 >= goal THEN ? ELSE NULL END, updated_at = ?" +
        " WHERE player_id = ? AND quest_id = ? AND progress < goal",
    ),
  };
}

function isAhead(level: number, exp: number, oldLevel: number, oldExp: number): boolean {
  return level > oldLevel || (level === oldLevel && exp >= oldExp);
}

function toProgress(row: Row): PlayerProgress {
  return { playerId: str(row, "player_id"), name: str(row, "name"), level: int(row, "level"), exp: int(row, "exp") };
}

function toQuest(row: Row): QuestRecord {
  const progress = int(row, "progress");
  const goal = int(row, "goal");
  return { questId: str(row, "quest_id"), progress, goal, completed: progress >= goal };
}

function toStack(row: Row): ItemStack {
  return { stackId: str(row, "stack_id"), itemTypeId: str(row, "item_type_id"), qty: int(row, "qty") };
}

function walletLine(coins: number): ItemStack {
  return { stackId: WALLET_STACK_ID, itemTypeId: ITEM.coin, qty: coins };
}

function toSale(row: Row): SaleRecord {
  return {
    requestId: str(row, "request_id"),
    npcId: str(row, "npc_id"),
    itemTypeId: str(row, "item_type_id"),
    qty: int(row, "qty"),
    coinsGained: int(row, "coins_gained"),
  };
}

function parseResult(row: Row): PickupResult {
  return JSON.parse(str(row, "result_json")) as PickupResult;
}

function str(row: Row, key: string): string {
  const value = row[key];
  if (typeof value !== "string") throw new Error(`คอลัมน์ ${key} ไม่ใช่ข้อความ`);
  return value;
}

function int(row: Row, key: string): number {
  const value = row[key];
  if (typeof value !== "number") throw new Error(`คอลัมน์ ${key} ไม่ใช่ตัวเลข`);
  return value;
}

function assertText(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || value.length === 0) throw new TypeError(`${label} ต้องเป็นข้อความที่ไม่ว่าง`);
}

function assertInt(value: unknown, label: string, min: number): asserts value is number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min) {
    throw new TypeError(`${label} ต้องเป็นจำนวนเต็มตั้งแต่ ${min} ขึ้นไป`);
  }
}
