// โหมดจำลองสำหรับพัฒนาเท่านั้น เปิดด้วย ?fake=1 (เพิ่ม &lag=150 เพื่อลองเน็ตช้า)
// จำลองเซิร์ฟเวอร์ในหน้าเว็บตามภาษากลางฉบับ 0 ให้เห็นวงเตือน เลขดาเมจ ของดรอป และกระเป๋า
// ก่อนห้องจริงของลูกทีม ก มีมอน · ไม่ใช่กติกาเกมจริง ตัวเลขทุกตัวในนี้เป็นค่าสมมติ
// มีของที่ตั้งใจทำให้ยาก: นาฬิกาเซิร์ฟเวอร์เร็วกว่าเครื่อง 7.8 วินาที, ส่งผลการโดนซ้ำบางครั้ง,
// และกด F9 เพื่อจำลองเน็ตหลุด
import {
  DROP_LIFETIME_MS,
  FIRST_MAP,
  LOOT_PRIORITY_MS,
  PICKUP_RANGE,
  SERVER_TICK_MS,
  type ActionEvent,
  type AllocateStatsMessage,
  type AllocateStatsResult,
  type AreaShape,
  type AttackMessage,
  type BuyFailReason,
  type BuyMessage,
  type BuyResult,
  type DashMessage,
  type DropView,
  type HitEvent,
  type InputMessage,
  type ItemStack,
  type MonsterView,
  type PickupMessage,
  type InteractMessage,
  type LearnSkillsMessage,
  type LearnSkillsResult,
  type PickupResult,
  type PlayerView,
  type GrowthRecord,
  type GrowthSnapshot,
  type InteractionEvent,
  type UseItemFailReason,
  type UseItemMessage,
  type UseItemResult,
} from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { POTION, POTION_SHOP_NPC_ID, potionOf } from "@upclass/shared/data/potions.ts";
import { BUY_CART_MAX_LINES, SELL_PRICES, shopStockOf } from "@upclass/shared/data/shop.ts";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import {
  applyJobExpGain,
  decideAllocate,
  decideLearn,
  effectiveStats,
  freshGrowth,
  growthSnapshot,
  jobExpFromBaseExp,
  playerMaxMp,
} from "@upclass/shared/rules/growth.ts";
import { DASH } from "@upclass/shared/data/dash.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { moveBody, nearestFree } from "@upclass/shared/rules/collision.ts";
import { pickNearestInReach, rollDrops, skillReach } from "@upclass/shared/rules/combat.ts";
import { GAME_RULES } from "../config/tuning.ts";
import { collisionFor, layoutFor } from "../logic/map-collision.ts";

const SKILL_COOLDOWN_MS = getMove(GAME_RULES.skillMoveId)?.cooldownMs ?? 1280;
/** ของกีดขวางของแมพแรก กติกาเดียวกับเซิร์ฟเวอร์จริงและการทายตำแหน่ง */
const WORLD = collisionFor(FIRST_MAP.id, FIRST_MAP);
const SPAWN = layoutFor(FIRST_MAP.id)?.spawn ?? { x: FIRST_MAP.width / 2, y: FIRST_MAP.height / 2 };
import type { LinkStatus } from "../logic/text-th.ts";
import { LinkEmitter, type FieldStateLike, type GameLink, type LinkEvents } from "../net/link.ts";
import type { SellMessage } from "../net/shop-protocol.ts";

const SELF = "fake-self";
const SELF_ID = "player-self";
const BUDDY = "fake-buddy";
const BUDDY_ID = "player-buddy";
const CLOCK_SKEW_MS = 7_777;
const MONSTER_COUNT = 10;
const WALK_SPEED = GAME_RULES.walkSpeed;
const DROP_SIM_MS = 2500;
/** (ลูกทีม ข 14 ธ.ค. ขั้น 3) ของเริ่มต้นในโหมดจำลองเท่านั้น ให้ลองปุ่มใช้ยาและแท็บซื้อได้ทันที (เซิร์ฟเวอร์จริงเริ่มกระเป๋าว่าง) */
const FAKE_START = { coins: 200, potions: [[POTION.hpM, 3], [POTION.mpM, 2]] as const };
const WALLET_ID = "wallet";
const MAX_REQUEST_ID = 128;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
const randInt = (lo: number, hi: number) => Math.floor(rand(lo, hi + 1));

interface MonsterBrain {
  home: { x: number; y: number };
  wander: { x: number; y: number };
  nextThinkAt: number;
  slamReadyAt: number;
  slam?: { actionId: string; area: Extract<AreaShape, { shape: "circle" }>; resolvesAt: number };
  damageBy: Map<string, number>;
  removeAt?: number;
}

interface Scheduled {
  at: number;
  run: () => void;
}

/** เซิร์ฟเวอร์จำลอง ทำงานด้วยนาฬิกาของตัวเอง (เร็วกว่าเครื่องจริง CLOCK_SKEW_MS) */
class FakeServer {
  readonly players = new Map<string, PlayerView>();
  readonly monsters = new Map<string, MonsterView>();
  readonly drops = new Map<string, DropView>();
  private readonly brains = new Map<string, MonsterBrain>();
  private readonly dropExpiry = new Map<string, number>();
  private readonly respawns: Array<{ at: number; id: string }> = [];
  private readonly scheduled: Scheduled[] = [];
  private readonly attackSeen = new Set<string>();
  private readonly pickupResults = new Map<string, PickupResult>();
  private readonly bag = new Map<string, ItemStack>();
  /**
   * (ลูกทีม ข 14 ธ.ค.) ระบบเติบโตจำลอง: กติกาและตารางเดียวกับเซิร์ฟเวอร์ (rules/growth.ts · data/growth.ts)
   * ล่ามอนได้ Job EXP ตามอัตราในตาราง · มานายังคงที่ (ใช้/ฟื้นมานาเป็นงานทีม ก ขั้น 2) · requestId เดิมได้ผลเดิม
   */
  private growth: GrowthRecord = freshGrowth();
  private jobLevel = 1;
  private jobExp = 0;
  private readonly growthAnswers = new Map<string, { type: "allocateStatsResult" | "learnSkillsResult"; payload: AllocateStatsResult | LearnSkillsResult }>();
  /**
   * (ลูกทีม ข 14 ธ.ค. ขั้น 3) ยาและร้านจำลอง ให้ทีม ค ทำปุ่มใช้ยาและแท็บซื้อได้ก่อน · ตัวเลขจาก data/potions.ts ชุดเดียวกับเซิร์ฟเวอร์
   * ลำดับตรวจ เหตุปฏิเสธ คูลดาวน์ และ requestId เดิมได้ผลเดิม (repeated) เหมือนเซิร์ฟเวอร์
   * ต่างจากเซิร์ฟเวอร์ (โหมดจำลองเท่านั้น): เริ่มมีเงิน 200 ยา HP กลาง 3 ยา MP กลาง 2 และมานาครึ่งหลอด (ให้ลองยา MP ได้)
   * กระเป๋าจำลองกองเดียวต่อชนิด ไม่มีกระเป๋าเต็ม · ไม่ตรวจระยะร้าน (เปิดร้านด้วย debugOpenShop)
   */
  private coins: number = FAKE_START.coins;
  private mp = -1;
  private readonly potionReadyAt = new Map<string, number>();
  private readonly useAnswers = new Map<string, Omit<UseItemResult, "cooldownMs" | "hp" | "maxHp" | "mp" | "maxMp" | "inventory" | "repeated">>();
  private readonly buyAnswers = new Map<string, Omit<BuyResult, "inventory" | "buyback">>();
  private intent = { x: 0, y: 0 };
  /** (ลูกทีม ง 13 ธ.ค.) การพุ่งที่กำลังเล่น เวลาเซิร์ฟเวอร์จำลอง */
  private dashing: { dir: { x: number; y: number }; from: number; to: number } | undefined;
  private lastTickAt: number | undefined;
  private lastBasicAt = -Infinity;
  private lastSkillAt = -Infinity;
  private buddyAngle = 0;
  private buddyNextSwing = 0;
  private seq = 0;
  serverTime = 0;

  constructor(
    selfName: string,
    private readonly out: (fn: () => void) => void,
    private readonly emit: LinkEmitter,
  ) {
    const now = this.now();
    this.serverTime = now;
    const me = nearestFree(WORLD, SPAWN.x, SPAWN.y + 60, PLAYER.bodyRadius);
    const buddy = nearestFree(WORLD, SPAWN.x + 250, SPAWN.y, PLAYER.bodyRadius);
    this.players.set(SELF, this.newPlayer(SELF_ID, selfName, me.x, me.y));
    this.players.set(BUDDY, this.newPlayer(BUDDY_ID, "เพื่อนจำลอง", buddy.x, buddy.y));
    this.giveStarterKit();
    for (let i = 1; i <= MONSTER_COUNT; i++) this.spawnMonster(`m${i}`, now);
  }

  /** ยืนอยู่และลุกเสร็จแล้ว (เดินและตีได้) */
  private canAct(p: PlayerView, now: number): boolean {
    return p.hp > 0 && p.downAt === 0 && now - p.upAt >= PLAYER.getUpMs;
  }

  /** HP หมด: ล้ม (downAt) แล้วฟื้นที่จุดเกิดหลัง PLAYER.respawnMs และเล่นท่าลุก (upAt) · วง 1 ไม่มีโทษ */
  private knockDown(key: string, now: number): void {
    const p = this.players.get(key);
    if (!p || p.downAt > 0) return;
    p.hp = 0;
    p.downAt = now;
    // ไม่ล้างทิศเดินที่กดค้าง: ฝั่งเกมส่งทิศใหม่เฉพาะตอนปุ่มเปลี่ยน กดค้างไว้ตลอดจึงต้องเดินต่อได้หลังลุก
    this.later(now + PLAYER.respawnMs, () => {
      const at = nearestFree(WORLD, SPAWN.x, SPAWN.y, PLAYER.bodyRadius);
      p.x = at.x;
      p.y = at.y;
      p.hp = p.maxHp;
      p.downAt = 0;
      p.upAt = this.now();
    });
  }

  /** ปุ่มทดสอบ F8: ล้มทั้งตัวเราและเพื่อนจำลอง */
  debugKnockDown(): void {
    const now = this.now();
    this.knockDown(SELF, now);
    this.knockDown(BUDDY, now);
  }

  now(): number {
    return Date.now() + CLOCK_SKEW_MS;
  }

  setIntent(msg: InputMessage): void {
    this.intent = { x: clamp(Number(msg.moveX) || 0, -1, 1), y: clamp(Number(msg.moveY) || 0, -1, 1) };
  }

  /**
   * (ลูกทีม ง 13 ธ.ค.) พุ่ง: ทำตามสัญญากับลูกทีม ก (DASH ใน data/dash.ts) เพื่อให้โหมดจำลองเล่นได้
   * ปฏิเสธด้วย requestId = String(seq): ทิศผิด "dash-bad-direction" · ล้ม/กำลังลุก/กำลังพุ่ง "dash-busy" · ติดคูลดาวน์ "dash-cooldown"
   * จังหวะที่มีการพุ่งไม่เดินตามปุ่มเลยทั้งจังหวะ (เหมือนห้องจริง)
   */
  dash(msg: DashMessage): void {
    const me = this.players.get(SELF);
    if (!me) return;
    const now = this.now();
    const reject = (reason: string) => this.send(() => this.emit.emit("rejected", { requestId: String(msg.seq), reason }));
    const x = clamp(Number(msg.dirX) || 0, -1, 1);
    const y = clamp(Number(msg.dirY) || 0, -1, 1);
    const len = Math.hypot(x, y);
    if (len === 0) return reject("dash-bad-direction");
    if (!this.canAct(me, now) || this.dashing) return reject("dash-busy");
    if (now < me.dashReadyAt) return reject("dash-cooldown");
    this.dashing = { dir: { x: x / len, y: y / len }, from: now, to: now + DASH.durationMs };
    me.dashUntil = now + DASH.durationMs;
    me.dashReadyAt = now + DASH.cooldownMs;
    me.facing = Math.atan2(y, x);
  }

  /** หลุด: เซิร์ฟเวอร์หยุดเดินให้ (ห้องจริงควรทำแบบเดียวกัน) */
  dropped(flag: boolean): void {
    this.intent = { x: 0, y: 0 };
    const me = this.players.get(SELF);
    if (me) me.disconnected = flag;
  }

  /** (ลูกทีม ข 14 ธ.ค.) S2C.growth จำลอง */
  growthView(): GrowthSnapshot {
    const me = this.players.get(SELF)!;
    const maxMp = this.maxMp();
    return growthSnapshot({ level: me.level, jobId: GROWTH.job.startJobId, jobLevel: this.jobLevel, jobExp: this.jobExp, mp: this.mpNow(), maxMp, record: this.growth });
  }

  /** (ลูกทีม ข 14 ธ.ค.) C2S.allocateStats / C2S.learnSkills จำลอง */
  growthRequest(kind: "stats" | "skills", msg: AllocateStatsMessage | LearnSkillsMessage): void {
    const requestId = (msg as { requestId?: unknown })?.requestId;
    if (typeof requestId !== "string" || requestId.length < 1 || requestId.length > MAX_REQUEST_ID) {
      this.send(() => this.emit.emit("rejected", { reason: "bad-request" }));
      return;
    }
    const key = `${kind}:${requestId}`;
    let answer = this.growthAnswers.get(key);
    const first = !answer;
    if (!answer) {
      const me = this.players.get(SELF)!;
      if (kind === "stats") {
        const d = decideAllocate(me.level, this.growth.statsAdded, (msg as AllocateStatsMessage).add);
        if (d.ok) this.growth = { ...this.growth, statsAdded: d.statsAdded };
        const base = { requestId, growth: this.growthView() };
        answer = {
          type: "allocateStatsResult",
          payload: d.ok ? { ...base, ok: true, added: d.added, spent: d.spent } : { ...base, ok: false, reason: d.reason, ...(d.stat ? { stat: d.stat } : {}), spent: 0 },
        };
      } else {
        const d = decideLearn(this.jobLevel, this.growth.skillsLearned, (msg as LearnSkillsMessage).ranks);
        if (d.ok) this.growth = { ...this.growth, skillsLearned: d.skillsLearned };
        const base = { requestId, growth: this.growthView() };
        answer = {
          type: "learnSkillsResult",
          payload: d.ok ? { ...base, ok: true, ranks: d.ranks, spent: d.spent } : { ...base, ok: false, reason: d.reason, ...(d.skillId ? { skillId: d.skillId } : {}), spent: 0 },
        };
      }
      // ไม่สำเร็จไม่จำ (เหมือนเซิร์ฟเวอร์: ส่งซ้ำแล้วตัดสินใหม่) · สำเร็จแล้วส่งซ้ำได้ผลเดิม repeated: true
      if (answer.payload.ok) this.growthAnswers.set(key, answer);
    }
    const reply = first ? answer.payload : { ...answer.payload, repeated: true, growth: this.growthView() };
    const growth = this.growthView();
    this.send(() => {
      if (answer.type === "allocateStatsResult") this.emit.emit("allocateStatsResult", reply as AllocateStatsResult);
      else this.emit.emit("learnSkillsResult", reply as LearnSkillsResult);
      if (first && answer.payload.ok) this.emit.emit("growth", growth);
    });
  }

  inventory(): ItemStack[] {
    const stacks = [...this.bag.values()].map((s) => ({ ...s }));
    return this.coins > 0 ? [{ stackId: WALLET_ID, itemTypeId: ITEM.coin, qty: this.coins }, ...stacks] : stacks;
  }

  private maxMp(): number {
    return playerMaxMp(this.players.get(SELF)!.level, effectiveStats(this.growth.statsAdded));
  }

  /** มานาจำลองตอนนี้ (เริ่มครึ่งหลอด) */
  private mpNow(): number {
    const max = this.maxMp();
    if (this.mp < 0) this.mp = Math.floor(max / 2);
    return Math.min(this.mp, max);
  }

  /** (ลูกทีม ข 14 ธ.ค. ขั้น 3) ของเริ่มต้นของโหมดจำลอง (เรียกครั้งเดียวตอนสร้าง) */
  private giveStarterKit(): void {
    for (const [itemTypeId, qty] of FAKE_START.potions) this.bag.set(`s-${itemTypeId}`, { stackId: `s-${itemTypeId}`, itemTypeId, qty });
  }

  /** (ลูกทีม ข 14 ธ.ค. ขั้น 3) C2S.useItem จำลอง · ลำดับตรวจเดียวกับเซิร์ฟเวอร์ (items/room-items.ts) */
  useItem(msg: UseItemMessage): void {
    const requestId = (msg as { requestId?: unknown })?.requestId;
    if (typeof requestId !== "string" || requestId.length < 1 || requestId.length > MAX_REQUEST_ID) {
      this.send(() => this.emit.emit("rejected", { reason: "bad-request" }));
      return;
    }
    const me = this.players.get(SELF)!;
    const now = this.now();
    const prior = this.useAnswers.get(requestId);
    let payload = prior;
    let restoredMp = false;
    if (!payload) {
      const rawStack = (msg as { stackId?: unknown }).stackId;
      const stackId = typeof rawStack === "string" ? rawStack.slice(0, MAX_REQUEST_ID) : "";
      // เงินอยู่นอก bag (บรรทัด wallet) แต่เซิร์ฟเวอร์ตอบ not-usable จึงต้องเห็นเป็นกองเหมือนกัน
      const wallet = stackId === WALLET_ID && this.coins > 0 ? { stackId, itemTypeId: ITEM.coin, qty: this.coins } : undefined;
      const stack = wallet ?? (stackId ? this.bag.get(stackId) : undefined);
      const potion = stack ? potionOf(stack.itemTypeId) : undefined;
      const about = {
        ...(stack ? { itemTypeId: stack.itemTypeId } : {}),
        ...(potion ? { restores: potion.restores, cooldownGroup: potion.cooldownGroup } : {}),
      };
      const fail = (reason: UseItemFailReason) => ({ requestId, ok: false, reason, stackId, ...about, restored: 0 });
      if (me.hp <= 0) payload = fail("dead");
      else if (!stack || stack.qty < 1) payload = fail("stack-not-found");
      else if (!potion) payload = fail("not-usable");
      else if (now < (this.potionReadyAt.get(potion.cooldownGroup) ?? 0)) payload = fail("cooldown");
      else if (potion.restores === "hp" ? me.hp >= me.maxHp : this.mpNow() >= this.maxMp()) payload = fail("already-full");
      else {
        stack.qty -= 1;
        if (stack.qty === 0) this.bag.delete(stackId);
        this.potionReadyAt.set(potion.cooldownGroup, now + potion.cooldownMs);
        let restored: number;
        if (potion.restores === "hp") {
          const before = me.hp;
          me.hp = Math.min(me.maxHp, me.hp + potion.amount);
          restored = me.hp - before;
        } else {
          const before = this.mpNow();
          this.mp = Math.min(this.maxMp(), before + potion.amount);
          restored = this.mp - before;
          restoredMp = true;
        }
        payload = { requestId, ok: true, stackId, ...about, restored };
        this.useAnswers.set(requestId, payload);
      }
    }
    const group = payload.cooldownGroup;
    const result: UseItemResult = {
      ...payload,
      cooldownMs: group === undefined ? 0 : Math.max(0, (this.potionReadyAt.get(group) ?? 0) - now),
      hp: me.hp,
      maxHp: me.maxHp,
      mp: this.mpNow(),
      maxMp: this.maxMp(),
      inventory: { stacks: this.inventory() },
    };
    if (prior) result.repeated = true;
    const growth = restoredMp ? this.growthView() : undefined;
    this.send(() => {
      this.emit.emit("useItemResult", result);
      if (!prior && result.ok) this.emit.emit("inventory", result.inventory);
      if (growth) this.emit.emit("growth", growth);
    });
  }

  /** (ลูกทีม ข 14 ธ.ค. ขั้น 3) เปิดร้านจำลอง (ร้านเดียวกับเมือง) ส่งสินค้าเสมอ ไม่ขึ้นกับ SHOW_STOCK_IN_SHOP */
  openShop(): void {
    const event: InteractionEvent = {
      requestId: `fake-shop-${++this.seq}`,
      targetId: POTION_SHOP_NPC_ID,
      kind: "shop",
      lines: [],
      shop: {
        npcId: POTION_SHOP_NPC_ID,
        offers: Object.entries(SELL_PRICES).map(([itemTypeId, price]) => ({ itemTypeId, price })),
        stock: shopStockOf(POTION_SHOP_NPC_ID),
        buyback: [],
      },
    };
    this.send(() => this.emit.emit("interaction", event));
  }

  /** (ลูกทีม ข 14 ธ.ค. ขั้น 3) C2S.buy จำลอง · ราคาจาก SHOP_STOCK · ทั้งตะกร้าหรือไม่ซื้อเลย · requestId เดิมได้ผลเดิม */
  buy(msg: BuyMessage): void {
    const requestId = (msg as { requestId?: unknown })?.requestId;
    if (typeof requestId !== "string" || requestId.length < 1 || requestId.length > MAX_REQUEST_ID) {
      this.send(() => this.emit.emit("rejected", { reason: "bad-request" }));
      return;
    }
    let answer = this.buyAnswers.get(requestId);
    const first = !answer;
    if (!answer) {
      answer = this.decideBuy(requestId, (msg as { npcId?: unknown }).npcId, (msg as { lines?: unknown }).lines);
      if (answer.ok) this.buyAnswers.set(requestId, answer);
    }
    const result: BuyResult = { ...answer, inventory: { stacks: this.inventory() }, buyback: [] };
    this.send(() => {
      this.emit.emit("buyResult", result);
      if (first && result.ok) this.emit.emit("inventory", result.inventory);
    });
  }

  private decideBuy(requestId: string, npcId: unknown, raw: unknown): Omit<BuyResult, "inventory" | "buyback"> {
    const fail = (reason: BuyFailReason, itemTypeId?: string) => ({
      requestId, ok: false, reason, ...(itemTypeId === undefined ? {} : { failedItemTypeId: itemTypeId }), bought: [], coinsSpent: 0,
    });
    if (npcId !== POTION_SHOP_NPC_ID) return fail("not-shop");
    if (!Array.isArray(raw)) return fail("bad-cart");
    if (raw.length === 0) return fail("empty-cart");
    if (raw.length > BUY_CART_MAX_LINES) return fail("too-many-lines");
    const stock = shopStockOf(POTION_SHOP_NPC_ID);
    const lines: { itemTypeId: string; qty: number; price: number }[] = [];
    for (const line of raw as unknown[]) {
      const id = (line as { itemTypeId?: unknown } | null)?.itemTypeId;
      const qty = (line as { qty?: unknown } | null)?.qty;
      if (typeof line !== "object" || line === null || typeof id !== "string" || id.length < 1 || id.length > MAX_REQUEST_ID) return fail("bad-cart");
      if (typeof qty !== "number" || !Number.isSafeInteger(qty) || qty < 1) return fail("bad-qty", id);
      if (lines.some((l) => l.itemTypeId === id)) return fail("duplicate-item", id);
      const offer = stock.find((s) => s.itemTypeId === id);
      if (!offer) return fail("not-in-stock", id);
      lines.push({ itemTypeId: id, qty, price: offer.price });
    }
    const coinsSpent = lines.reduce((sum, l) => sum + l.qty * l.price, 0);
    if (!Number.isSafeInteger(coinsSpent) || coinsSpent > this.coins) return fail("not-enough-coins");
    this.coins -= coinsSpent;
    for (const l of lines) {
      const stackId = `s-${l.itemTypeId}`;
      const stack = this.bag.get(stackId) ?? { stackId, itemTypeId: l.itemTypeId, qty: 0 };
      stack.qty += l.qty;
      this.bag.set(stackId, stack);
    }
    return { requestId, ok: true, bought: lines, coinsSpent };
  }

  attack(msg: AttackMessage): void {
    if (!msg || typeof msg.requestId !== "string" || this.attackSeen.has(msg.requestId)) return; // ส่งซ้ำ: ไม่ทำซ้ำ
    this.attackSeen.add(msg.requestId);
    const now = this.now();
    const me = this.players.get(SELF)!;
    const kind = msg.kind === "skill" ? "skill" : "basic";
    if (!this.canAct(me, now)) {
      this.send(() => this.emit.emit("rejected", { requestId: msg.requestId, reason: "dead" }));
      return;
    }
    if (kind === "basic" ? now - this.lastBasicAt < 200 : now - this.lastSkillAt < SKILL_COOLDOWN_MS - 200) {
      this.send(() => this.emit.emit("rejected", { requestId: msg.requestId, reason: "cooldown" }));
      return;
    }
    const facing = Math.atan2(msg.aimY - me.y, msg.aimX - me.x);
    me.facing = facing;
    const actionId = `a${++this.seq}`;
    if (kind === "basic") {
      this.lastBasicAt = now;
      const target = this.pickBasicTarget(me, msg.targetId);
      const action: ActionEvent = {
        actionId,
        actorId: SELF,
        actorKind: "player",
        moveId: "warrior.basic",
        startedAt: now,
        resolvesAt: now + 105,
        requestId: msg.requestId,
        ...(target ? { targetId: target } : {}),
      };
      this.send(() => this.emit.emit("action", action));
      this.later(action.resolvesAt, () => {
        const m = target ? this.monsters.get(target) : undefined;
        if (!m || m.mode === "dead" || dist(m, me) > 175) return;
        const crit = Math.random() < 0.12;
        this.damageMonster(m, Math.round(randInt(10, 16) * (crit ? 1.6 : 1)), crit, SELF_ID, actionId, 0);
      });
    } else {
      this.lastSkillAt = now;
      // สกิลหันหามอนที่ใกล้ตัวที่สุดในระยะสกิล (กติกาเดียวกับห้องจริง) ไม่มี = ทางเมาส์
      const move = getMove(GAME_RULES.skillMoveId);
      const lock = move ? pickNearestInReach(me, this.monsters.values(), skillReach(move), msg.targetId) : undefined;
      if (lock) me.facing = Math.atan2(lock.y - me.y, lock.x - me.x);
      const area: AreaShape = { shape: "cone", x: me.x, y: me.y, radius: 170, angle: me.facing, spread: Math.PI * 1.15 };
      const action: ActionEvent = {
        actionId,
        actorId: SELF,
        actorKind: "player",
        moveId: "warrior.skill1",
        startedAt: now,
        resolvesAt: now + 250,
        requestId: msg.requestId,
        area,
      };
      this.send(() => this.emit.emit("action", action));
      for (const hitIndex of [0, 1]) {
        this.later(action.resolvesAt + hitIndex * 160, () => {
          for (const m of this.monsters.values()) {
            if (m.mode !== "dead" && this.inCone(m, area)) this.damageMonster(m, randInt(14, 20), false, SELF_ID, actionId, hitIndex);
          }
        });
      }
    }
  }

  pickup(msg: PickupMessage): void {
    if (!msg || typeof msg.requestId !== "string") return;
    const prior = this.pickupResults.get(msg.requestId);
    if (prior) {
      this.send(() => this.emit.emit("pickupResult", prior)); // คำขอเดิม: ตอบผลเดิม ไม่ได้ของเพิ่ม
      return;
    }
    const now = this.now();
    const me = this.players.get(SELF)!;
    const d = this.drops.get(msg.dropId);
    let result: PickupResult;
    if (!d) result = { requestId: msg.requestId, dropId: msg.dropId, ok: false, reason: "not-found" };
    else if (d.priorityOwnerId && d.priorityOwnerId !== SELF_ID && now < d.priorityUntil)
      result = { requestId: msg.requestId, dropId: msg.dropId, ok: false, reason: "not-yet-yours" };
    else if (dist(d, me) > PICKUP_RANGE) result = { requestId: msg.requestId, dropId: msg.dropId, ok: false, reason: "too-far" };
    else {
      const stackId = `s-${d.itemTypeId}`;
      const stack = this.bag.get(stackId) ?? { stackId, itemTypeId: d.itemTypeId, qty: 0 };
      stack.qty += d.qty;
      this.bag.set(stackId, stack);
      this.drops.delete(d.id);
      this.dropExpiry.delete(d.id);
      result = { requestId: msg.requestId, dropId: msg.dropId, ok: true, stack: { ...stack } };
    }
    this.pickupResults.set(msg.requestId, result);
    const snapshot = { stacks: this.inventory() };
    this.send(() => {
      this.emit.emit("pickupResult", result);
      if (result.ok) this.emit.emit("inventory", snapshot);
    });
  }

  tick(dtMs: number): void {
    const now = this.now();
    this.serverTime = now;
    const dt = dtMs / 1000;
    const me = this.players.get(SELF)!;

    // (ลูกทีม ง) จังหวะที่มีการพุ่ง (รวมจังหวะที่พุ่งจบ): เลื่อนเร็วตามทิศพุ่ง ไม่เดินตามปุ่มเลย เหมือนห้องจริงของลูกทีม ก
    let walkDt = dt;
    const from = this.lastTickAt ?? now - dtMs;
    this.lastTickAt = now;
    const d = this.dashing;
    if (d) {
      const ms = Math.max(0, Math.min(d.to, now) - Math.max(d.from, from));
      if (ms > 0) {
        const step = (DASH.distance / DASH.durationMs) * ms;
        const p = moveBody(WORLD, me.x, me.y, d.dir.x * step, d.dir.y * step, PLAYER.bodyRadius);
        me.x = p.x;
        me.y = p.y;
      }
      walkDt = 0;
      if (now >= d.to) this.dashing = undefined;
    }

    const len = Math.hypot(this.intent.x, this.intent.y);
    if (len > 0 && this.canAct(me, now) && walkDt > 0) {
      const p = moveBody(WORLD, me.x, me.y, (this.intent.x / len) * WALK_SPEED * walkDt, (this.intent.y / len) * WALK_SPEED * walkDt, PLAYER.bodyRadius);
      me.x = p.x;
      me.y = p.y;
      me.facing = Math.atan2(this.intent.y, this.intent.x);
    }
    this.tickBuddy(now, dt);
    for (const [id, m] of this.monsters) this.tickMonster(id, m, now, dt);

    for (let i = this.scheduled.length - 1; i >= 0; i--) {
      const s = this.scheduled[i]!;
      if (now >= s.at) {
        this.scheduled.splice(i, 1);
        s.run();
      }
    }
    for (let i = this.respawns.length - 1; i >= 0; i--) {
      if (now >= this.respawns[i]!.at) this.spawnMonster(this.respawns.splice(i, 1)[0]!.id, now);
    }
    for (const [id, at] of this.dropExpiry) {
      const d = this.drops.get(id);
      // ของของเพื่อนจำลอง: เพื่อนเก็บไปเองหลัง 3 วินาที
      if (now >= at || (d && d.priorityOwnerId === BUDDY_ID && now > d.priorityUntil - LOOT_PRIORITY_MS + 3000)) {
        this.drops.delete(id);
        this.dropExpiry.delete(id);
      }
    }
  }

  private newPlayer(id: string, name: string, x: number, y: number): PlayerView {
    return { id, name, x, y, facing: 0, hp: 100, maxHp: 100, level: 1, exp: 0, expToNext: 30, disconnected: false, downAt: 0, upAt: 0, dashUntil: 0, dashReadyAt: 0, jobLevel: 1 };
  }

  private spawnMonster(id: string, now: number): void {
    // เกิดเป็นวงรอบกลางแมพ ไม่ทับจุดเกิดผู้เล่น
    const angle = rand(0, Math.PI * 2);
    const at = nearestFree(WORLD, SPAWN.x + Math.cos(angle) * rand(300, 750), SPAWN.y + Math.sin(angle) * rand(260, 520), SLIME_LEAF.bodyRadius);
    const { x, y } = at;
    this.monsters.set(id, { id, typeId: "slime.leaf", x, y, facing: 0, hp: 60, maxHp: 60, mode: "wander" });
    this.brains.set(id, { home: { x, y }, wander: { x, y }, nextThinkAt: now + rand(0, 1500), slamReadyAt: now + rand(2500, 4500), damageBy: new Map() });
  }

  private windingUp(): number {
    let n = 0;
    for (const b of this.brains.values()) if (b.slam) n++;
    return n;
  }

  private tickBuddy(now: number, dt: number): void {
    const b = this.players.get(BUDDY)!;
    if (!this.canAct(b, now)) return;
    this.buddyAngle += dt * 0.35;
    const tx = SPAWN.x + Math.cos(this.buddyAngle) * 320;
    const ty = SPAWN.y + Math.sin(this.buddyAngle) * 220;
    const dx = tx - b.x;
    const dy = ty - b.y;
    const d = Math.hypot(dx, dy);
    if (d > 1) {
      const step = Math.min(d, 140 * dt);
      const p = moveBody(WORLD, b.x, b.y, (dx / d) * step, (dy / d) * step, PLAYER.bodyRadius);
      b.x = p.x;
      b.y = p.y;
      b.facing = Math.atan2(dy, dx);
    }
    if (now < this.buddyNextSwing) return;
    const target = [...this.monsters.values()].find((m) => m.mode !== "dead" && dist(m, b) < 130);
    if (!target) return;
    this.buddyNextSwing = now + 1100;
    const actionId = `a${++this.seq}`;
    const action: ActionEvent = { actionId, actorId: BUDDY, actorKind: "player", moveId: "warrior.basic", startedAt: now, resolvesAt: now + 105, targetId: target.id };
    this.send(() => this.emit.emit("action", action));
    this.later(action.resolvesAt, () => {
      if (target.mode !== "dead" && this.monsters.get(target.id) === target) this.damageMonster(target, randInt(6, 10), false, BUDDY_ID, actionId, 0);
    });
  }

  private tickMonster(id: string, m: MonsterView, now: number, dt: number): void {
    const brain = this.brains.get(id)!;
    if (m.mode === "dead") {
      if (brain.removeAt !== undefined && now >= brain.removeAt) this.killAndDrop(id, m, brain, now);
      return;
    }
    if (brain.slam) {
      if (now < brain.slam.resolvesAt) return;
      const { area, actionId } = brain.slam;
      brain.slam = undefined;
      m.mode = "chase";
      brain.slamReadyAt = now + rand(3200, 4800);
      for (const [key, p] of this.players) {
        if (p.hp <= 0 || dist(p, area) > area.radius) continue; // ล้มอยู่ หรือเดินออกจากวงทัน = ไม่โดน
        const damage = randInt(6, 9);
        p.hp = Math.max(0, p.hp - damage);
        const hit: HitEvent = { actionId, hitIndex: 0, targetId: key, targetKind: "player", damage, critical: false, hpAfter: p.hp, killed: p.hp === 0 };
        this.send(() => this.emit.emit("hit", hit));
        if (p.hp === 0) this.knockDown(key, now);
      }
      return;
    }

    // สไลม์ช่วงต้นรอให้ถูกตีก่อนตามแนวทาง 3.3 · โหมดจำลองให้ไล่เฉพาะตัวที่ถูกตีแล้ว หรือเดินมาชนใกล้ ๆ
    const provoked = brain.damageBy.size > 0;
    const nearest = this.nearestPlayer(m, provoked ? 320 : 110);
    if (nearest && now >= brain.slamReadyAt && dist(nearest, m) < 130 && this.windingUp() < 2) {
      const actionId = `a${++this.seq}`;
      const area = { shape: "circle" as const, x: nearest.x, y: nearest.y, radius: 85 };
      brain.slam = { actionId, area, resolvesAt: now + 1000 };
      m.mode = "windup";
      m.facing = Math.atan2(nearest.y - m.y, nearest.x - m.x);
      const action: ActionEvent = { actionId, actorId: id, actorKind: "monster", moveId: "slime.slam", startedAt: now, resolvesAt: now + 1000, area };
      this.send(() => this.emit.emit("action", action));
      return;
    }
    let goal = brain.wander;
    let speed = 40;
    if (nearest) {
      goal = nearest;
      speed = 70;
      m.mode = "chase";
    } else {
      m.mode = "wander";
      if (now >= brain.nextThinkAt) {
        brain.nextThinkAt = now + rand(1500, 3500);
        brain.wander = { x: brain.home.x + rand(-140, 140), y: brain.home.y + rand(-140, 140) };
      }
    }
    const dx = goal.x - m.x;
    const dy = goal.y - m.y;
    const d = Math.hypot(dx, dy);
    const stopAt = nearest ? 60 : 4;
    if (d > stopAt) {
      const step = Math.min(d - stopAt, speed * dt);
      const p = moveBody(WORLD, m.x, m.y, (dx / d) * step, (dy / d) * step, SLIME_LEAF.bodyRadius);
      m.x = p.x;
      m.y = p.y;
      m.facing = Math.atan2(dy, dx);
    }
  }

  private damageMonster(m: MonsterView, damage: number, critical: boolean, byPlayerId: string, actionId: string, hitIndex: number): void {
    if (m.mode === "dead") return;
    const brain = this.brains.get(m.id)!;
    const dealt = Math.min(damage, m.hp);
    m.hp -= dealt;
    brain.damageBy.set(byPlayerId, (brain.damageBy.get(byPlayerId) ?? 0) + dealt);
    const killed = m.hp <= 0;
    if (killed) {
      m.mode = "dead";
      brain.slam = undefined;
      brain.removeAt = this.now() + 700;
    }
    const hit: HitEvent = { actionId, hitIndex, targetId: m.id, targetKind: "monster", damage, critical, hpAfter: m.hp, killed };
    this.send(() => this.emit.emit("hit", hit));
    // บางครั้งส่งซ้ำ เพื่อพิสูจน์ว่าเลขดาเมจขึ้นครั้งเดียว
    if (Math.random() < 0.2) this.send(() => this.emit.emit("hit", { ...hit }));
  }

  private killAndDrop(id: string, m: MonsterView, brain: MonsterBrain, now: number): void {
    this.monsters.delete(id);
    let top: string | null = null;
    let best = 0;
    for (const [pid, dmg] of brain.damageBy) {
      if (dmg > best) {
        best = dmg;
        top = pid;
      }
    }
    // ตารางดรอปเดียวกับเซิร์ฟเวอร์ (SLIME_LEAF.drops): ไม่มีเหรียญตกแล้วตามเจ้าของ 13 ธ.ค. · ลูกทีม ก รอบ 9
    for (const drop of rollDrops(SLIME_LEAF.drops, Math.random)) {
      const dropId = `d${++this.seq}`;
      this.drops.set(dropId, {
        id: dropId,
        itemTypeId: drop.itemTypeId,
        qty: drop.qty,
        x: m.x + rand(-24, 24),
        y: m.y + rand(-18, 18),
        priorityOwnerId: top ?? "",
        priorityUntil: top ? now + LOOT_PRIORITY_MS : 0,
      });
      this.dropExpiry.set(dropId, now + DROP_LIFETIME_MS);
    }
    if (brain.damageBy.has(SELF_ID)) this.giveExp(id, 15);
    this.respawns.push({ at: now + 6000, id });
  }

  private giveExp(monsterId: string, gained: number): void {
    const me = this.players.get(SELF)!;
    me.exp += gained;
    let leveled = false;
    while (me.exp >= me.expToNext) {
      me.exp -= me.expToNext;
      me.level++;
      me.expToNext = 30 * me.level;
      me.maxHp += 10;
      me.hp = me.maxHp;
      leveled = true;
    }
    const reward = { playerId: SELF_ID, monsterId, expGained: gained, level: me.level, exp: me.exp, expToNext: me.expToNext, leveledUp: leveled };
    // (ลูกทีม ข 14 ธ.ค.) Job EXP จำลองตามอัตราในตาราง · เลเวลขึ้นได้แต้มสเตตัส · Job ขึ้นได้แต้มสกิล
    const job = applyJobExpGain(this.jobLevel, this.jobExp, jobExpFromBaseExp(gained));
    this.jobLevel = job.jobLevel;
    this.jobExp = job.jobExp;
    me.jobLevel = job.jobLevel;
    const growth = this.growthView();
    this.send(() => {
      this.emit.emit("reward", reward);
      this.emit.emit("growth", growth);
    });
  }

  private pickBasicTarget(me: PlayerView, wanted: string | undefined): string | undefined {
    const ok = (m: MonsterView | undefined) => m && m.mode !== "dead" && dist(m, me) <= 175;
    const w = wanted ? this.monsters.get(wanted) : undefined;
    if (ok(w)) return w!.id;
    let best: MonsterView | undefined;
    for (const m of this.monsters.values()) if (ok(m) && (!best || dist(m, me) < dist(best, me))) best = m;
    return best?.id;
  }

  private inCone(p: { x: number; y: number }, a: Extract<AreaShape, { shape: "cone" }>): boolean {
    if (dist(p, a) > a.radius + 20) return false;
    let diff = Math.atan2(p.y - a.y, p.x - a.x) - a.angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    return Math.abs(diff) <= a.spread / 2;
  }

  private nearestPlayer(m: MonsterView, range: number): PlayerView | undefined {
    let best: PlayerView | undefined;
    for (const p of this.players.values()) {
      if (p.disconnected || p.hp <= 0) continue;
      const d = dist(p, m);
      if (d <= range && (!best || d < dist(best, m))) best = p;
    }
    return best;
  }

  private later(at: number, run: () => void): void {
    this.scheduled.push({ at, run });
  }

  private send(fn: () => void): void {
    this.out(fn);
  }
}

/** สำเนาสถานะที่ "มาถึงเครื่องผู้เล่นแล้ว" (ช้ากว่าเซิร์ฟเวอร์ครึ่งรอบไปกลับ) */
class VisibleState implements FieldStateLike {
  mapId: string = FIRST_MAP.id;
  serverTime = 0;
  players = new Map<string, PlayerView>();
  monsters = new Map<string, MonsterView>();
  drops = new Map<string, DropView>();
}

function copyMap<V extends object>(from: Map<string, V>): Map<string, V> {
  const out = new Map<string, V>();
  for (const [k, v] of from) out.set(k, { ...v });
  return out;
}

export class FakeLink implements GameLink {
  readonly isFake = true;
  readonly sessionId = SELF;
  private _status: LinkStatus = "connecting";
  private readonly emitter = new LinkEmitter();
  private readonly visible = new VisibleState();
  private readonly server: FakeServer;
  private timer: ReturnType<typeof setInterval> | undefined;
  private lastTickAt = 0;
  private droppedUntil = 0;

  constructor(private readonly opts: { name: string; lagMs: number }) {
    this.server = new FakeServer(opts.name, (fn) => this.deliver(fn), this.emitter);
  }

  get status(): LinkStatus {
    return this._status;
  }

  get state(): FieldStateLike | undefined {
    return this._status === "connecting" ? undefined : this.visible;
  }

  start(): void {
    this.emitter.emit("status", "connecting");
    setTimeout(() => {
      this.setStatus("connected");
      this.publish();
      this.deliver(() => this.emitter.emit("inventory", { stacks: this.server.inventory() }));
      this.deliver(() => this.emitter.emit("growth", this.server.growthView()));
    }, this.opts.lagMs + 150);
    this.lastTickAt = performance.now();
    this.timer = setInterval(() => {
      const t = performance.now();
      this.server.tick(t - this.lastTickAt);
      this.lastTickAt = t;
      if (this._status === "connected") this.publish();
      if (this._status === "reconnecting" && t >= this.droppedUntil) {
        this.server.dropped(false);
        this.setStatus("connected");
        this.publish();
        this.emitter.emit("reconnected");
        // (ลูกทีม ข 14 ธ.ค.) เซิร์ฟเวอร์จริงส่ง S2C.growth ซ้ำตอนต่อใหม่
        this.deliver(() => this.emitter.emit("growth", this.server.growthView()));
      }
    }, SERVER_TICK_MS);
  }

  on<K extends keyof LinkEvents>(event: K, cb: LinkEvents[K]): () => void {
    return this.emitter.on(event, cb);
  }

  rttMs(): number {
    return this.opts.lagMs;
  }

  sendInput(msg: InputMessage): boolean {
    return this.toServer(() => this.server.setIntent(msg));
  }

  sendAttack(msg: AttackMessage): boolean {
    return this.toServer(() => this.server.attack(msg));
  }

  sendPickup(msg: PickupMessage): boolean {
    return this.toServer(() => this.server.pickup(msg));
  }

  sendDash(msg: DashMessage): boolean {
    return this.toServer(() => this.server.dash(msg));
  }

  /** โหมดจำลองเป็นทุ่งอย่างเดียว ไม่มี NPC: ตอบปฏิเสธแบบเดียวกับเซิร์ฟเวอร์จริงเมื่อไม่พบเป้า */
  sendInteract(msg: InteractMessage): boolean {
    return this.toServer(() => this.deliver(() => this.emitter.emit("rejected", { requestId: msg.requestId, reason: "unknown-target" })));
  }

  /** (ลูกทีม ข 14 ธ.ค.) ยืนยันแต้มสเตตัส / สกิล (จำลอง กติกาเดียวกับเซิร์ฟเวอร์) */
  sendAllocateStats(msg: AllocateStatsMessage): boolean {
    return this.toServer(() => this.server.growthRequest("stats", msg));
  }

  sendLearnSkills(msg: LearnSkillsMessage): boolean {
    return this.toServer(() => this.server.growthRequest("skills", msg));
  }

  /** (ลูกทีม ข 14 ธ.ค. ขั้น 3) ใช้ยา / ซื้อ / เปิดร้านจำลอง (กติกาเดียวกับเซิร์ฟเวอร์ ดู FakeServer) */
  sendUseItem(msg: UseItemMessage): boolean {
    return this.toServer(() => this.server.useItem(msg));
  }

  sendBuy(msg: BuyMessage): boolean {
    return this.toServer(() => this.server.buy(msg));
  }

  debugOpenShop(): void {
    if (this._status !== "connected") return;
    this.toServer(() => this.server.openShop());
  }

  /** โหมดจำลองไม่มีร้าน: ตอบปฏิเสธแบบเดียวกับเมื่อไม่พบ NPC */
  sendSell(msg: SellMessage): boolean {
    return this.toServer(() => this.deliver(() => this.emitter.emit("rejected", { requestId: msg.requestId, reason: "unknown-target" })));
  }

    debugKnockDown(): void {
    if (this._status !== "connected") return;
    this.toServer(() => this.server.debugKnockDown());
  }

  debugDrop(): void {
    if (this._status !== "connected") return;
    this.droppedUntil = performance.now() + DROP_SIM_MS;
    this.server.dropped(true);
    this.setStatus("reconnecting");
  }

  private setStatus(s: LinkStatus): void {
    this._status = s;
    this.emitter.emit("status", s);
  }

  private toServer(fn: () => void): boolean {
    if (this._status !== "connected") return false;
    setTimeout(fn, this.opts.lagMs / 2);
    return true;
  }

  /** ส่งจากเซิร์ฟเวอร์มาเครื่องผู้เล่น ระหว่างหลุดข้อความหายไปเหมือนของจริง */
  private deliver(fn: () => void): void {
    if (this._status === "reconnecting") return;
    setTimeout(() => {
      if (this._status !== "reconnecting") fn();
    }, this.opts.lagMs / 2);
  }

  private publish(): void {
    const snap = {
      serverTime: this.server.serverTime,
      players: copyMap(this.server.players),
      monsters: copyMap(this.server.monsters),
      drops: copyMap(this.server.drops),
    };
    this.deliver(() => {
      this.visible.serverTime = snap.serverTime;
      this.visible.players = snap.players;
      this.visible.monsters = snap.monsters;
      this.visible.drops = snap.drops;
    });
  }
}
