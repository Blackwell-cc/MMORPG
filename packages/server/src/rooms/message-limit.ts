// (G18.74 แชมป์ 23 ธ.ค. 2026) จำกัดข้อความต่อผู้เล่นในทุกห้องที่ผู้เล่นเข้า (ทุ่งทุกแมพ + เมือง)
//
// ทำไมไม่ใช้ตัวนับของ Colyseus (Room.maxMessagesPerSecond):
// - ตัวนั้นนับเป็นช่วงตายตัว 1 วินาที เริ่มที่ข้อความแรกหลังช่วงก่อนจบ ข้อความที่ (ค่า + 2) ในช่วงเดียวกันโดนตัดทันที
// - เน็ตค้างแล้วหาย ข้อความที่กองในเบราว์เซอร์มาถึงพร้อมกันในช่วงเดียว: ผู้เล่นสุจริตอาจเกิน 200 ในพริบตา
//   (ตัวเลขใน coord: เดินชิดมอนหลังค้างทางขาขึ้น 12 วินาที ได้ 52 · ทุกอย่างพร้อมกันแบบแย่สุดตามทฤษฎีราว 600)
// ที่นี่จึงใช้ถังข้อความ: จุได้ burst ข้อความ ไหลกลับ perSecond ต่อวินาที ข้อความละ 1
// = ไม่เกิน burst + perSecond × t ข้อความในช่วงเวลา t ใด ๆ · เน็ตค้างนานแค่ไหนก้อนที่มาถึงก็ไม่เกินถังเต็ม
// ส่วนส่งรัวไม่หยุด (บอตหรือโค้ดวน) ถังหมดในไม่ถึงวินาที แล้วตัดคนนั้นคนเดียว
//
// ตัดแล้ว: ปิดด้วยรหัส 4002 แบบเดียวกับ Colyseus · ห้องเก็บที่นั่งไว้ (onDrop) · เครื่องผู้เล่นเห็น 4002 = เข้าใหม่เอง
// (client/logic/join.ts leaveAction → "rejoin") แล้วรับตัวละครเดิมต่อ (FieldRoom.onJoin takeOver)
// log หนึ่งบรรทัดต่อคนที่โดนตัด: รหัสผู้เล่น แมพ จำนวนข้อความ · ไม่มีเนื้อหาข้อความ
import { CloseCode, type Client } from "colyseus";

export interface MessageLimitRate {
  /** ข้อความต่อวินาทีที่ส่งต่อเนื่องได้ไม่จำกัดเวลา */
  readonly perSecond: number;
  /** จุของถัง = ก้อนใหญ่สุดที่มาถึงพร้อมกันได้ (หลังเน็ตค้าง) */
  readonly burst: number;
}

/** "off" = ไม่จำกัด (ใช้ตอนต้องปิดด่วนโดยไม่แก้โค้ด) */
export type MessageLimit = MessageLimitRate | "off";

/**
 * ค่าเริ่ม: ส่งต่อเนื่องได้ 200 ต่อวินาที (ผู้เล่นสุจริตแย่สุดราว 50) · ก้อนเดียวได้ 1000
 * (แย่สุดตามทฤษฎีหลังเน็ตค้าง 12 วินาทีราว 600 · เล่นจริงหลังค้างไม่เกินราว 150)
 */
export const MESSAGE_LIMIT_DEFAULT: MessageLimitRate = { perSecond: 200, burst: 1000 };
/** ตั้งแค่ perSecond: ถังจุได้ 5 วินาทีของอัตรานั้น (เท่าค่าเริ่ม) */
export const MESSAGE_BURST_SECONDS = 5;

/**
 * UPCLASS_MESSAGE_LIMIT: ไม่ตั้ง = ค่าเริ่ม · off หรือ 0 = ปิด · 300 = 300 ต่อวินาที ถัง 1500 · 300,2000 = ตั้งทั้งสองค่า
 * ค่าผิดรูปโยนข้อผิดพลาด (serverSwitchesFromEnv อ่านตอนเปิดเซิร์ฟเวอร์ จึงไม่เปิดด้วยค่าที่ใช้ไม่ได้)
 */
export function messageLimitFromEnv(env: NodeJS.ProcessEnv = process.env): MessageLimit {
  const raw = env.UPCLASS_MESSAGE_LIMIT?.trim().toLowerCase();
  if (raw === undefined || raw === "") return MESSAGE_LIMIT_DEFAULT;
  if (raw === "off" || raw === "0") return "off";
  const m = /^(\d+)(?:\s*,\s*(\d+))?$/.exec(raw);
  const perSecond = m ? Number(m[1]) : Number.NaN;
  const burst = m?.[2] !== undefined ? Number(m[2]) : perSecond * MESSAGE_BURST_SECONDS;
  if (!(perSecond > 0) || !(burst >= perSecond)) {
    throw new Error(`UPCLASS_MESSAGE_LIMIT must be off, <per second> or <per second>,<burst> with burst >= per second (got "${env.UPCLASS_MESSAGE_LIMIT}")`);
  }
  return { perSecond, burst };
}

export const describeMessageLimit = (limit: MessageLimit): string =>
  limit === "off" ? "off" : `${limit.perSecond}/s burst ${limit.burst}`;

/** ถังข้อความของผู้เล่นหนึ่งคน · now เป็นมิลลิวินาที (เวลาเดินหน้าอย่างเดียว) */
export class MessageBucket {
  private tokens: number;
  private at: number;
  private windowAt: number;
  private windowCount = 0;

  constructor(private readonly limit: MessageLimitRate, now: number) {
    this.tokens = limit.burst;
    this.at = now;
    this.windowAt = now;
  }

  /** นับข้อความหนึ่ง · false = ถังหมด (ต้องตัด) */
  take(now: number): boolean {
    if (now > this.at) {
      this.tokens = Math.min(this.limit.burst, this.tokens + ((now - this.at) * this.limit.perSecond) / 1000);
      this.at = now;
    }
    if (now - this.windowAt >= 1000) {
      this.windowAt = now;
      this.windowCount = 0;
    }
    this.windowCount++;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }

  /** ข้อความในช่วง 1 วินาทีล่าสุด (นับแบบช่วงตายตัวเหมือน Colyseus) สำหรับ log */
  get lastSecond(): number {
    return this.windowCount;
  }
}

type OnMessage = (client: Client, buffer: Uint8Array) => unknown;

export interface MessageLimitOptions {
  limit: MessageLimit;
  /** แมพของห้องนี้ สำหรับ log */
  mapId: string;
  /** ทดสอบเท่านั้น */
  now?: () => number;
  log?: (line: string) => void;
}

let announced = false;

/**
 * ติดตัวจำกัดให้ห้อง · เรียกใน onCreate (ก่อนมีคนเข้า: Colyseus ผูกตัวรับข้อความของแต่ละคนตอนเข้าห้อง
 * ด้วย this._onMessage ณ ตอนนั้น) · นับทุกข้อความที่มาถึง รวม ping และข้อความเข้าห้อง
 */
/** room = ห้อง Colyseus ใดก็ได้ (ใช้ _onMessage ภายในของ Colyseus 0.18) */
export function attachMessageLimit(room: object, opts: MessageLimitOptions): void {
  const target = room as unknown as { _onMessage?: OnMessage };
  const base = target._onMessage;
  // Colyseus เปลี่ยนโครงภายใน: ให้พังตอนสร้างห้อง (เทสต์เห็นทันที) ดีกว่าเปิดเกมโดยไม่มีตัวจำกัด
  if (typeof base !== "function") throw new Error("message limit: Colyseus Room._onMessage not found (Colyseus changed?)");
  const log = opts.log ?? ((line: string) => console.warn(line));
  if (!announced && !opts.log) {
    announced = true;
    console.info(`[message-limit] ${describeMessageLimit(opts.limit)} per player`);
  }
  const limit = opts.limit;
  if (limit === "off") return;
  const now = opts.now ?? (() => performance.now());
  const buckets = new WeakMap<Client, MessageBucket | "cut">();
  target._onMessage = function limited(this: unknown, client: Client, buffer: Uint8Array) {
    const b = buckets.get(client);
    if (b === "cut") return;
    const t = now();
    const bucket = b ?? new MessageBucket(limit, t);
    if (!b) buckets.set(client, bucket);
    if (bucket.take(t)) return base.call(this ?? room, client, buffer);
    buckets.set(client, "cut");
    log(`[message-limit] cut player=${playerIdOf(client)} map=${opts.mapId} count=${bucket.lastSecond}/1s limit=${describeMessageLimit(limit)}`);
    cut(client);
  };
}

/** ทุ่ง: client.auth คือตัวละคร (FieldAuth) · เมือง: client.auth.progress (TownAuth) · ยังไม่มี = รหัสที่นั่ง */
function playerIdOf(client: Client): string {
  const auth = client.auth as { playerId?: unknown; progress?: { playerId?: unknown } } | undefined;
  const id = auth?.playerId ?? auth?.progress?.playerId;
  return typeof id === "string" ? id : `session:${client.sessionId}`;
}

/** ปิดด้วย 4002 · ข้อความที่ยังค้างในท่อจากคนนี้ถูกทิ้ง · ไม่ตอบการปิดใน 3 วินาที = ตัดสายทิ้ง */
function cut(client: Client): void {
  client.leave(CloseCode.WITH_ERROR);
  const ws = client.ref as unknown as { readyState?: number; terminate?: () => void };
  const timer = setTimeout(() => {
    if (ws.readyState !== 3) ws.terminate?.();
  }, 3000);
  timer.unref?.();
}
