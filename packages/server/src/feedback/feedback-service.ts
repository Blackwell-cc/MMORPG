// (G17.32 แชมป์ ทีม G 22 ธ.ค. 2026) ปุ่มส่งความเห็นในเกม ฝั่งเซิร์ฟเวอร์
// - เครื่องผู้เล่นส่งแค่ { requestId, kind, text } · เซิร์ฟเวอร์เติมเวลา ชื่อตัวละคร อาชีพ เลเวล แมพ ตำแหน่ง และรุ่นเกมจากสถานะห้องเอง
// - ผู้ส่ง = ที่นั่งของ sessionId ในห้อง (ไม่เชื่อชื่อจากเครื่องผู้เล่น) · ที่นั่งที่กำลังหลุดส่งไม่ได้
// - ข้อความผ่าน checkFeedbackText (ว่าง = empty · เกิน 500 ตัว = too-long) · อัตรา 5 ครั้งใน 10 นาที ห่างกัน 15 วินาที ต่อตัวละคร
// - รหัสคำขอเดิมส่งซ้ำ (กดรัว ต่อใหม่ หรือส่งซ้ำระหว่างที่ยังเขียนไม่เสร็จ) = เก็บครั้งเดียว ได้คำตอบเดิมพร้อม duplicate
// - ที่เก็บ: ไฟล์บรรทัด JSON แยกจากเซฟ (<ชื่อเซฟ>.feedback.jsonl ข้างไฟล์เซฟ หรือ UPCLASS_FEEDBACK_FILE) ไม่แตะตารางเซฟ ไม่ขึ้นรุ่นเซฟ
//   อ่านด้วย npm run beta:feedback · ไฟล์ใหญ่เกิน 20 MiB = หยุดรับ (unavailable) กันดิสก์เต็ม
// - ข้อมูลส่วนตัว: ไม่มีชื่อบัญชี อีเมล รหัสผ่าน รหัสเชิญ playerKey หรือ IP · playerId เป็นรหัสสุ่มของตัวละคร (randomUUID) ไม่ใช่ความลับ
import { mkdir, appendFile, stat } from "node:fs/promises";
import { basename, dirname, extname, join, resolve } from "node:path";
import {
  FEEDBACK_BURST,
  FEEDBACK_GAP_MS,
  FEEDBACK_RAW_LIMIT,
  FEEDBACK_WINDOW_MS,
  checkFeedbackText,
  isFeedbackKind,
  type FeedbackKind,
  type FeedbackResult,
  type FeedbackSendMessage,
} from "@upclass/shared";
import { ChatRate } from "@upclass/shared/rules/chat.ts";
import { DEFAULT_CLIENT_DIST, DEFAULT_PRODUCTION_SAVE_FILE, readVersion } from "../beta/config.ts";
import { resolveSaveFile } from "../persistence/durable-services.ts";
import { isRequestId } from "../shop/shop-service.ts";

/** สิ่งที่เซิร์ฟเวอร์รู้เองเกี่ยวกับผู้ส่ง (อ่านจากสถานะห้องตอนส่ง) */
export interface FeedbackSeat {
  playerId: string;
  name: string;
  /** novice · warrior · mage · archer (equipmentClassOf) */
  classId: string;
  level: number;
  mapId: string;
  x: number;
  y: number;
}

/** 1 บรรทัดในไฟล์ · ชื่อช่องสั้นอ่านง่ายใน JSON */
export interface FeedbackEntry {
  /** เวลาเซิร์ฟเวอร์ (ISO) */
  t: string;
  kind: FeedbackKind;
  text: string;
  playerId: string;
  name: string;
  class: string;
  level: number;
  map: string;
  x: number;
  y: number;
  version: string;
}

export interface FeedbackStore {
  append(entry: FeedbackEntry): Promise<void>;
}

export interface FeedbackServiceOptions {
  now?: () => number;
  /** ที่เก็บ (ค่าเริ่ม: ไฟล์ตาม feedbackFilePath() เปิดเมื่อมีคนส่งครั้งแรก) */
  store?: () => FeedbackStore;
  /** รุ่นเกม (ค่าเริ่ม: gameVersion()) */
  version?: () => string;
  /** อัตราส่ง (ทดสอบเปลี่ยนได้) */
  rate?: () => ChatRate;
}

const RESULT_MEMORY = 32;
const DEFAULT_MAX_BYTES = 20 * 1024 * 1024;

/** ไฟล์เก็บความเห็นของเซิร์ฟเวอร์นี้: UPCLASS_FEEDBACK_FILE หรือ <ชื่อเซฟ>.feedback.jsonl ข้างไฟล์เซฟของโหมดนั้น */
export function feedbackFilePath(env: NodeJS.ProcessEnv = process.env): string {
  const explicit = env.UPCLASS_FEEDBACK_FILE?.trim();
  if (explicit) return resolve(explicit);
  const production = env.UPCLASS_ENV?.trim().toLowerCase() === "production";
  const save = resolve(production ? env.UPCLASS_SAVE_FILE?.trim() || DEFAULT_PRODUCTION_SAVE_FILE : resolveSaveFile(env));
  return join(dirname(save), `${basename(save, extname(save))}.feedback.jsonl`);
}

/** รุ่นเกม: โหมดจริง = รุ่นเดียวกับ /health (UPCLASS_VERSION หรือ commit ของหน้าเกมที่ build) · โหมดพัฒนา = UPCLASS_VERSION หรือ "dev" */
export function gameVersion(env: NodeJS.ProcessEnv = process.env): string {
  if (env.UPCLASS_ENV?.trim().toLowerCase() === "production") return readVersion(env, resolve(env.UPCLASS_CLIENT_DIST?.trim() || DEFAULT_CLIENT_DIST));
  return env.UPCLASS_VERSION?.trim() || "dev";
}

/** ที่เก็บแบบไฟล์บรรทัด JSON ต่อท้ายเสมอ · เขียนทีละบรรทัดตามลำดับ · ใหญ่เกิน maxBytes = โยน (บริการตอบ unavailable) */
export class FeedbackFile implements FeedbackStore {
  readonly file: string;
  readonly #maxBytes: number;
  #size: number | undefined;
  #tail: Promise<unknown> = Promise.resolve();

  constructor(file: string, maxBytes = DEFAULT_MAX_BYTES) {
    this.file = resolve(file);
    this.#maxBytes = maxBytes;
  }

  append(entry: FeedbackEntry): Promise<void> {
    const line = JSON.stringify(entry) + "\n";
    const run = this.#tail.then(async () => {
      if (this.#size === undefined) {
        await mkdir(dirname(this.file), { recursive: true });
        this.#size = await stat(this.file).then((s) => s.size, () => 0);
      }
      const bytes = Buffer.byteLength(line);
      if (this.#size + bytes > this.#maxBytes) throw new Error(`feedback file full (${this.#size} bytes)`);
      await appendFile(this.file, line, "utf8");
      this.#size += bytes;
    });
    this.#tail = run.catch(() => undefined);
    return run;
  }
}

export class FeedbackService {
  readonly #now: () => number;
  readonly #store: () => FeedbackStore;
  readonly #version: () => string;
  readonly #makeRate: () => ChatRate;
  readonly #rates = new Map<string, ChatRate>();
  /** ผลคำขอล่าสุดต่อตัวละคร (ส่งรหัสเดิมซ้ำได้ผลเดิม) */
  readonly #results = new Map<string, Map<string, FeedbackResult>>();
  /** คำขอที่กำลังเขียน: รหัสเดิมเข้ามาระหว่างนี้ = รอผลเดียวกัน */
  readonly #pending = new Map<string, Promise<FeedbackResult>>();

  constructor(options: FeedbackServiceOptions = {}) {
    this.#now = options.now ?? Date.now;
    let file: FeedbackStore | undefined;
    this.#store = options.store ?? (() => (file ??= new FeedbackFile(feedbackFilePath())));
    let version: string | undefined;
    this.#version = options.version ?? (() => (version ??= gameVersion()));
    this.#makeRate = options.rate ?? (() => new ChatRate(FEEDBACK_BURST, FEEDBACK_WINDOW_MS, FEEDBACK_GAP_MS));
  }

  /** รับคำขอ 1 ครั้ง · seat = undefined เมื่อผู้ส่งไม่มีที่นั่ง (หลุด/ยังไม่เข้า) · คืนผลที่ส่งกลับแล้ว */
  async handle(seat: FeedbackSeat | undefined, raw: unknown, reply: (r: FeedbackResult) => void): Promise<FeedbackResult> {
    const done = (r: FeedbackResult) => {
      reply(r);
      return r;
    };
    const msg = parseSend(raw);
    if (!msg) return done({ requestId: requestIdOf(raw) ?? "", ok: false, reason: "bad-request" });
    if (!seat || !seat.playerId) return done({ requestId: msg.requestId, ok: false, reason: "not-seated" });

    const memo = this.#results.get(seat.playerId)?.get(msg.requestId);
    if (memo) return done(memo.ok ? { ...memo, duplicate: true } : memo);
    const key = `${seat.playerId}\u0000${msg.requestId}`;
    const running = this.#pending.get(key);
    if (running) {
      const r = await running;
      return done(r.ok ? { ...r, duplicate: true } : r);
    }
    const work = this.#accept(seat, msg);
    this.#pending.set(key, work);
    try {
      return done(await work);
    } finally {
      this.#pending.delete(key);
    }
  }

  async #accept(seat: FeedbackSeat, msg: FeedbackSendMessage): Promise<FeedbackResult> {
    const fail = (reason: FeedbackResult["reason"], extra: Partial<FeedbackResult> = {}): FeedbackResult => ({ requestId: msg.requestId, ok: false, reason, ...extra });
    const text = checkFeedbackText(msg.text);
    if (!text.ok) return this.#remember(seat.playerId, fail(text.reason));
    const now = this.#now();
    const rate = this.#rateOf(seat.playerId).take(now);
    // ส่งถี่ ไม่จำผล (ลองรหัสเดิมใหม่ทีหลังได้)
    if (!rate.ok) return fail("rate-limited", { retryAfterMs: rate.retryAfterMs });
    const entry: FeedbackEntry = {
      t: new Date(now).toISOString(),
      kind: msg.kind,
      text: text.text,
      playerId: seat.playerId,
      name: seat.name,
      class: seat.classId,
      level: seat.level,
      map: seat.mapId,
      x: Math.round(seat.x),
      y: Math.round(seat.y),
      version: this.#version(),
    };
    try {
      await this.#store().append(entry);
    } catch (err) {
      // เขียนไม่ได้ (ดิสก์เต็ม ไฟล์ใหญ่เกิน สิทธิ์): ไม่จำผล ผู้เล่นลองใหม่ได้
      console.error("[feedback] เก็บความเห็นไม่สำเร็จ", err instanceof Error ? err.message : err);
      return fail("unavailable");
    }
    return this.#remember(seat.playerId, { requestId: msg.requestId, ok: true });
  }

  #rateOf(playerId: string): ChatRate {
    let r = this.#rates.get(playerId);
    if (!r) this.#rates.set(playerId, (r = this.#makeRate()));
    return r;
  }

  #remember(playerId: string, result: FeedbackResult): FeedbackResult {
    let mine = this.#results.get(playerId);
    if (!mine) this.#results.set(playerId, (mine = new Map()));
    while (mine.size >= RESULT_MEMORY) mine.delete(mine.keys().next().value!);
    mine.set(result.requestId, result);
    return result;
  }
}

function requestIdOf(raw: unknown): string | undefined {
  const id = raw && typeof raw === "object" ? (raw as { requestId?: unknown }).requestId : undefined;
  return isRequestId(id) ? id : undefined;
}

function parseSend(raw: unknown): FeedbackSendMessage | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const m = raw as Record<string, unknown>;
  if (!isRequestId(m.requestId) || !isFeedbackKind(m.kind)) return undefined;
  if (typeof m.text !== "string" || m.text.length > FEEDBACK_RAW_LIMIT) return undefined;
  return { requestId: m.requestId, kind: m.kind, text: m.text };
}

let shared: FeedbackService | undefined;

export function getFeedbackService(): FeedbackService {
  return (shared ??= new FeedbackService());
}

/** ทดสอบเท่านั้น */
export function resetFeedbackService(next: FeedbackService = new FeedbackService()): FeedbackService {
  shared = next;
  return next;
}
