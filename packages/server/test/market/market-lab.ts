// ตัวช่วยของชุดลองโกงตลาดโลก (G14.8) · เซฟทิ้งในโฟลเดอร์ temp เท่านั้น · แชมป์ ทีม H 31 ธ.ค. 2026
// นับของและเหรียญจากตารางจริงด้วยการเชื่อมต่อแยก ไม่เชื่อค่าที่ตลาดตอบ
import { DatabaseSync } from "node:sqlite";
import type { TestContext } from "node:test";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MARKET_DEFAULT_FILTER, type MarketState } from "@upclass/shared/market.ts";
import type { DurableOptions, DurableServices } from "../../src/persistence/index.ts";
import { tempSaves } from "../persistence/temp-save.ts";

export type Totals = Map<string, number>;
const add = (m: Totals, key: string, n: number) => { const v = (m.get(key) ?? 0) + n; if (v) m.set(key, v); else m.delete(key); };
export const addTo = add;

/** ของสองชิ้นเหมือนกันเมื่อ ชนิด คุณภาพ (มีรหัสประจำชิ้น) ออปชัน และค่าตีบวก ตรงกันหมด */
export const kindOf = (type: unknown, quality: unknown, forge: unknown) =>
  `${type}|${quality ? JSON.stringify(typeof quality === "string" ? JSON.parse(quality) : quality) : ""}|${Number(forge ?? 0)}`;

export interface Lab {
  s: DurableServices;
  db: DatabaseSync;
  /** ปิดแล้วเปิดเซฟเดิม (เหมือนปิดเปิดเซิร์ฟเวอร์) */
  restart(): Promise<void>;
  player(key: string, name?: string, coins?: number): Promise<string>;
  /** ใส่ของ 1 กองลงกระเป๋าตรง ๆ คืนรหัสกอง */
  put(playerId: string, itemTypeId: string, qty: number, extra?: { quality?: object; forge?: number; locked?: boolean }): string;
  act(playerId: string, raw: Record<string, unknown>): MarketState;
  coins(playerId: string): number;
  bag(playerId: string): { stackId: string; type: string; qty: number }[];
  /** ของทุกชิ้นในระบบ: กระเป๋า สวมอยู่ คลัง และของที่ค้างขาย */
  items(): Totals;
  /** เหรียญทุกเหรียญในระบบ: กระเป๋าเงิน + จดหมายที่ยังไม่รับ */
  money(): number;
  /** รหัสกองที่อยู่มากกว่าหนึ่งที่ (ต้องว่างเสมอ) */
  twins(): string[];
}

export function lab(t: TestContext, options: DurableOptions = {}): Lab {
  let db: DatabaseSync;
  // ปิดการเชื่อมต่อของเราก่อนลบโฟลเดอร์ (ลงทะเบียนก่อน tempSaves)
  t.after(() => { if (db.isOpen) db.close(); });
  const saves = tempSaves(t);
  const open = () => saves.open({ ...options, sqlite: { synchronous: "normal", checkpointWorker: false, ...options.sqlite } });
  let s = open();
  db = new DatabaseSync(saves.file);
  db.exec("PRAGMA busy_timeout=2000");
  let seq = 0;
  const rows = (sql: string, ...p: (string | number)[]) => db.prepare(sql).all(...p) as Record<string, unknown>[];
  return {
    get s() { return s; },
    get db() { return db; },
    async restart() {
      db.close();
      await s.save.close();
      s = open();
      db = new DatabaseSync(saves.file);
      db.exec("PRAGMA busy_timeout=2000");
    },
    async player(key, name = key, coins = 0) {
      const { playerId } = await s.save.loadOrCreatePlayer(key, name);
      if (coins) db.prepare("UPDATE players SET coins=? WHERE player_id=?").run(coins, playerId);
      return playerId;
    },
    put(playerId, itemTypeId, qty, extra = {}) {
      const id = `lab-${++seq}-${itemTypeId}`;
      db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, locked, quality_json) VALUES (?,?,?,?,?,?,?)")
        .run(id, playerId, itemTypeId, qty, 1_700_000_000_000 + seq, extra.locked ? 1 : 0, extra.quality ? JSON.stringify(extra.quality) : null);
      if (extra.forge) db.prepare("INSERT INTO forge_levels(stack_id,level) VALUES(?,?)").run(id, extra.forge);
      return id;
    },
    act: (playerId, raw) => s.market.act(playerId, { filter: MARKET_DEFAULT_FILTER, ...raw })!,
    coins: (playerId) => Number(rows("SELECT coins FROM players WHERE player_id=?", playerId)[0]!.coins),
    bag: (playerId) => rows("SELECT stack_id, item_type_id, qty FROM item_stacks WHERE player_id=? ORDER BY rowid", playerId)
      .map((r) => ({ stackId: String(r.stack_id), type: String(r.item_type_id), qty: Number(r.qty) })),
    items() {
      const m: Totals = new Map();
      for (const r of rows("SELECT s.item_type_id t, s.qty q, s.quality_json j, f.level l FROM item_stacks s LEFT JOIN forge_levels f ON f.stack_id=s.stack_id")) add(m, kindOf(r.t, r.j, r.l), Number(r.q));
      for (const r of rows("SELECT e.item_type_id t, e.quality_json j, f.level l FROM equipped_items e LEFT JOIN forge_levels f ON f.stack_id=e.stack_id")) add(m, kindOf(r.t, r.j, r.l), 1);
      for (const r of rows("SELECT item_type_id t, qty q, quality_json j, forge_level l FROM storage_stacks")) add(m, kindOf(r.t, r.j, r.l), Number(r.q));
      for (const r of rows("SELECT item_json, remaining FROM market_listings WHERE status='active'")) {
        const i = JSON.parse(String(r.item_json));
        add(m, kindOf(i.itemTypeId, i.quality, i.forgeLevel), Number(r.remaining));
      }
      return m;
    },
    money: () => Number(rows("SELECT (SELECT COALESCE(SUM(coins),0) FROM players) + (SELECT COALESCE(SUM(coins),0) FROM mail_messages WHERE claimed_at IS NULL) n")[0]!.n),
    twins: () => rows(`SELECT id FROM (
        SELECT stack_id id FROM item_stacks UNION ALL SELECT stack_id FROM equipped_items
        UNION ALL SELECT json_extract(item_json,'$.sourceStackId') FROM market_listings WHERE status='active' AND json_extract(item_json,'$.sourceStackId') IS NOT NULL
      ) GROUP BY id HAVING count(*)>1`).map((r) => String(r.id)),
  };
}

export const same = (a: Totals, b: Totals) => {
  const diff: string[] = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) if ((a.get(k) ?? 0) !== (b.get(k) ?? 0)) diff.push(`${k}: คาด ${a.get(k) ?? 0} ได้ ${b.get(k) ?? 0}`);
  return diff;
};

/** สุ่มแบบซ้ำได้: เลขเดียวกันได้ลำดับเดียวกันทุกครั้ง */
export function dice(seed: number) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  return { next, int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)), pick: <T>(list: readonly T[]): T | undefined => list[Math.floor(next() * list.length)] };
}
export const COIN = ITEM.coin;
