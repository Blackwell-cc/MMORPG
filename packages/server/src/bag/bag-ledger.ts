// (G7.159–G7.161 แชมป์ 31 ธ.ค. 2026) ตำแหน่งช่องในกระเป๋าต่อตัวละคร และการทิ้งของ · ไฟล์ SQLite เดียวกับของ
// ตารางเพิ่มเติมนอกเลขรุ่นเซฟ (14) เซิร์ฟเวอร์รุ่นก่อนเปิดไฟล์ได้และไม่อ่าน · ตำแหน่งมีไว้แสดงเท่านั้น ของจริงอ่านจาก item_stacks เสมอ
import type { DatabaseSync } from "node:sqlite";
import type { ItemStack } from "@upclass/shared";
import {
  arrangeCells, canDiscardType, discardNeedsSure, moveStack, reconcileCells, type BagArrangeMessage, type BagCells, type DiscardFail,
} from "@upclass/shared/bag-layout.ts";

type Atomic = <T>(fn: () => T) => T;
export interface DiscardInput { playerId: string; requestId: string; stackId: string; qty: number; sure: boolean }
export interface DiscardDone { itemTypeId: string; qty: number; repeated: boolean }
/** เก็บประวัติการทิ้งไว้นานเท่านี้ (กันส่งซ้ำ และให้ทีมตรวจย้อนหลังได้) */
export const DISCARD_KEEP_MS = 30 * 24 * 60 * 60_000;

export class BagLedger {
  private readonly q;

  /** durable = COMMIT รอดิสก์ (ทิ้งของ) · relaxed = ไม่รอดิสก์ (ตำแหน่งช่อง) */
  constructor(db: DatabaseSync, private readonly durable: Atomic, private readonly relaxed: Atomic, private readonly now = Date.now, private readonly slotLimit?: (id:string)=>number) {
    db.exec(`CREATE TABLE IF NOT EXISTS bag_layouts (
      player_id TEXT PRIMARY KEY REFERENCES players(player_id) ON DELETE CASCADE,
      cells TEXT NOT NULL,
      saved_at INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS discard_requests (
      player_id TEXT NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
      request_id TEXT NOT NULL,
      stack_id TEXT NOT NULL,
      item_type_id TEXT NOT NULL,
      qty INTEGER NOT NULL CHECK(qty >= 1),
      created_at INTEGER NOT NULL,
      PRIMARY KEY (player_id, request_id)
    ) STRICT;`);
    this.q = {
      stacks: db.prepare(`SELECT stack_id, item_type_id, qty, quality_json,
        (SELECT level FROM forge_levels WHERE stack_id=item_stacks.stack_id) AS forge_level FROM item_stacks WHERE player_id=? ORDER BY rowid`),
      layout: db.prepare("SELECT cells FROM bag_layouts WHERE player_id=?"),
      save: db.prepare(`INSERT INTO bag_layouts VALUES(?,?,?)
        ON CONFLICT(player_id) DO UPDATE SET cells=excluded.cells, saved_at=excluded.saved_at`),
      done: db.prepare("SELECT item_type_id, qty FROM discard_requests WHERE player_id=? AND request_id=?"),
      worn: db.prepare("SELECT 1 FROM equipped_items WHERE player_id=? AND stack_id=?"),
      stack: db.prepare(`SELECT item_type_id, qty, locked, quality_json,
        (SELECT level FROM forge_levels WHERE stack_id=item_stacks.stack_id) AS forge_level FROM item_stacks WHERE player_id=? AND stack_id=?`),
      take: db.prepare("UPDATE item_stacks SET qty=qty-? WHERE player_id=? AND stack_id=? AND qty>?"),
      drop: db.prepare("DELETE FROM item_stacks WHERE player_id=? AND stack_id=?"),
      unforge: db.prepare("DELETE FROM forge_levels WHERE stack_id=?"),
      receipt: db.prepare("INSERT INTO discard_requests VALUES(?,?,?,?,?,?)"),
      prune: db.prepare("DELETE FROM discard_requests WHERE player_id=? AND created_at<?"),
    };
  }

  /** ตำแหน่งของทุกกองที่มีตอนนี้ · กองใหม่ได้ช่องว่างแรกและจำไว้ · ยังไม่เคยจำ = เริ่มจากแบบจัดอัตโนมัติ */
  cells(playerId: string): BagCells {
    return this.change(playerId, () => undefined);
  }

  /** ย้ายกองหรือจัดทั้งใบ · กองที่ไม่มีแล้ว = ไม่ทำอะไร คืนตำแหน่งจริง */
  arrange(playerId: string, msg: BagArrangeMessage): BagCells {
    return this.change(playerId, (cells, stacks) => {
      if ("auto" in msg) return arrangeCells(stacks);
      if (!this.slotLimit || msg.to < this.slotLimit(playerId)) moveStack(cells, msg.stackId, msg.to);
      return cells;
    });
  }

  private change(playerId: string, edit: (cells: BagCells, stacks: ItemStack[]) => BagCells | undefined): BagCells {
    const stacks = this.q.stacks.all(playerId).map((r) => ({ stackId: String(r.stack_id), ...itemOf(r) }));
    const raw = this.q.layout.get(playerId)?.cells;
    const saved = typeof raw === "string" ? readCells(raw) : undefined;
    if (saved && this.slotLimit) {
      const limit=Math.max(this.slotLimit(playerId),stacks.length);
      for (const [id,cell] of saved) if(cell>=limit)saved.delete(id);
    }
    const now = saved ? reconcileCells(saved, stacks.map((s) => s.stackId)) : arrangeCells(stacks);
    const cells = edit(now, stacks) ?? now;
    const text = JSON.stringify(Object.fromEntries(cells));
    if (text !== raw && (stacks.length || saved)) this.relaxed(() => this.q.save.run(playerId, text, this.now()));
    return cells;
  }

  /** ผลของคำขอที่สำเร็จไปแล้ว */
  discarded(playerId: string, requestId: string): DiscardDone | undefined {
    const row = this.q.done.get(playerId, requestId);
    return row ? { itemTypeId: String(row.item_type_id), qty: Number(row.qty), repeated: true } : undefined;
  }

  /** ทิ้งของ: ตรวจและหักในรายการเดียว · ส่งซ้ำ = ผลเดิม ไม่หักซ้ำ · ของหายไปเลย ไม่ลงพื้น */
  discard({ playerId, requestId, stackId, qty, sure }: DiscardInput): DiscardDone | DiscardFail {
    return this.durable((): DiscardDone | DiscardFail => {
      const prior = this.discarded(playerId, requestId);
      if (prior) return prior;
      const row = this.q.stack.get(playerId, stackId);
      if (!row) return this.q.worn.get(playerId, stackId) ? "worn" : "not-found";
      const item = itemOf(row);
      if (!canDiscardType(item.itemTypeId)) return "quest-item";
      if (Number(row.locked) === 1) return "locked";
      if (!Number.isSafeInteger(qty) || qty < 1) return "bad-qty";
      if (qty > item.qty) return "not-enough";
      if (!sure && discardNeedsSure(item)) return "need-sure";
      if (qty < item.qty) this.q.take.run(qty, playerId, stackId, qty);
      else {
        this.q.drop.run(playerId, stackId);
        this.q.unforge.run(stackId);
      }
      const now = this.now();
      this.q.prune.run(playerId, now - DISCARD_KEEP_MS);
      this.q.receipt.run(playerId, requestId, stackId, item.itemTypeId, qty, now);
      return { itemTypeId: item.itemTypeId, qty, repeated: false };
    });
  }
}

function itemOf(r: Record<string, unknown>): Pick<ItemStack, "itemTypeId" | "qty" | "quality" | "forgeLevel"> {
  return {
    itemTypeId: String(r.item_type_id),
    qty: Number(r.qty),
    ...(typeof r.quality_json === "string" ? { quality: JSON.parse(r.quality_json) } : {}),
    ...(r.forge_level ? { forgeLevel: Number(r.forge_level) } : {}),
  };
}

/** แถวเสียรูป = เหมือนยังไม่เคยจำ (ไม่ทำให้กระเป๋าเปิดไม่ได้) */
function readCells(raw: string): BagCells | undefined {
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? new Map(Object.entries(v as Record<string, number>)) : undefined;
  } catch {
    return undefined;
  }
}
