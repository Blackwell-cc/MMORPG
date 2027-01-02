// (G9.124 แชมป์ 31 ธ.ค. 2026) รับข้อผิดพลาดในหน้าเกมของผู้เล่นลงบันทึก JSON (เหตุการณ์ "client-error" ชนิดเดียว)
// ผู้ส่งแต่งข้อความเองได้ทั้งหมด จึงกรองซ้ำทุกช่อง และจำกัดจำนวน:
// - ต่อการเชื่อมต่อ 5 ข้อความต่อนาที · ทั้งเซิร์ฟเวอร์ 60 ต่อนาที · เกิน = ทิ้งเงียบ ๆ (นับไว้) ไม่เตะ ไม่ตอบ
// - ข้อความเดิม (รุ่น แมพ อาชีพ เครื่องเดียวกัน) ในหนึ่งนาทีแรกลงบรรทัดเดียว ที่เหลือรวมเป็นตัวนับ n ท้ายนาที
// ไม่บันทึกชื่อตัวละคร รหัสผู้เล่น หรือที่อยู่เครือข่าย · อ่านสรุปด้วย npm run beta:errors
// ทำงานในตัวห่อห้องของโหมดจริง (instrument.ts) จึงครบทุกห้องโดยไม่แก้ไฟล์ห้อง
import { C2S, CLIENT_ERROR_KINDS, cleanErrorAt, cleanErrorId, cleanErrorText, type ClientErrorKind } from "@upclass/shared";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { MAP_ROOMS } from "@upclass/shared/data/world.ts";
import { betaLog } from "./log.ts";

export const ERRORS_PER_CONNECTION = 5;
export const ERRORS_PER_SERVER = 60;
export const ERROR_WINDOW_MS = 60_000;
const JOBS = new Set(["hunter-trainee", "novice", "warrior", "mage", "archer", "assassin", "cleric", "soul-binder"]);

/** ที่นั่งของคนส่งในห้องนี้ ใช้เติมช่องที่หน้าเกมไม่รู้ · names = ชื่อที่ต้องลบออกจากข้อความ */
export interface ErrorSeat {
  map?: string | undefined;
  job?: string | undefined;
  names?: string[];
}

interface Line {
  kind: ClientErrorKind;
  text: string;
  at?: string;
  page?: string;
  map?: string;
  job?: string;
  device: "pc" | "mobile";
}

export interface ClientErrorDeskOptions {
  now?: () => number;
  log?: (fields: Record<string, unknown>) => void;
}

export class ClientErrorDesk {
  private readonly seats = new WeakMap<object, { from: number; n: number }>();
  /** ข้อความที่ลงบันทึกแล้วในนาทีนี้ → ครั้งที่ซ้ำหลังจากนั้น (ไม่เกิน ERRORS_PER_SERVER ช่อง) */
  private readonly repeats = new Map<string, { line: Line; n: number }>();
  private window = { from: Number.NEGATIVE_INFINITY, n: 0 };
  private dropped = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private readonly now: () => number;
  private readonly log: (fields: Record<string, unknown>) => void;

  constructor(opts: ClientErrorDeskOptions = {}) {
    this.now = opts.now ?? Date.now;
    this.log = opts.log ?? ((fields) => betaLog("client-error", fields));
  }

  /** ข้อความหนึ่งจากการเชื่อมต่อ who · ไม่โยน ไม่รอ · true = นับลงบันทึก */
  take(who: object, raw: unknown, seat: () => ErrorSeat): boolean {
    try {
      // โควตาก่อนอ่านเนื้อหา: คนส่งรัวเสียแค่การนับ
      if (!this.allowed(who)) {
        this.dropped++;
        this.arm();
        return false;
      }
      const line = this.read(raw, seat);
      if (!line) return false;
      const key = JSON.stringify(line);
      const again = this.repeats.get(key);
      if (again) again.n++;
      else {
        this.repeats.set(key, { line, n: 0 });
        this.log({ ...line, n: 1 });
      }
      this.arm();
      return true;
    } catch {
      return false;
    }
  }

  /** ลงตัวนับที่ค้าง (ทุกหนึ่งนาที และตอนปิดเซิร์ฟเวอร์) */
  flush(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    for (const { line, n } of this.repeats.values()) if (n > 0) this.log({ ...line, n });
    this.repeats.clear();
    if (this.dropped > 0) this.log({ dropped: this.dropped });
    this.dropped = 0;
  }

  private allowed(who: object): boolean {
    const now = this.now();
    let mine = this.seats.get(who);
    if (!mine || now - mine.from >= ERROR_WINDOW_MS) this.seats.set(who, (mine = { from: now, n: 0 }));
    if (mine.n >= ERRORS_PER_CONNECTION) return false;
    mine.n++;
    if (now - this.window.from >= ERROR_WINDOW_MS) this.window = { from: now, n: 0 };
    if (this.window.n >= ERRORS_PER_SERVER) return false;
    this.window.n++;
    return true;
  }

  private read(raw: unknown, seat: () => ErrorSeat): Line | undefined {
    if (typeof raw !== "object" || raw === null) return undefined;
    const m = raw as Record<string, unknown>;
    const kind = CLIENT_ERROR_KINDS.find((k) => k === m.kind);
    if (!kind) return undefined;
    const here = seat();
    const text = cleanErrorText(m.text, here.names);
    if (!text) return undefined;
    const at = cleanErrorAt(m.at);
    const page = cleanErrorId(m.page);
    const map = typeof m.map === "string" && Object.hasOwn(MAP_ROOMS, m.map) ? m.map : here.map;
    const job = typeof m.job === "string" && JOBS.has(m.job) ? m.job : here.job;
    return {
      kind, text, ...(at ? { at } : {}), ...(page ? { page } : {}), ...(map ? { map } : {}), ...(job ? { job } : {}),
      device: m.device === "mobile" ? "mobile" : "pc",
    };
  }

  private arm(): void {
    if (this.timer) return;
    this.timer = setTimeout(() => this.flush(), ERROR_WINDOW_MS);
    this.timer.unref?.();
  }
}

interface SeatPlayer {
  name?: string;
  novice?: boolean;
}

/** ส่วนของห้อง Colyseus ที่ใช้ */
export interface ErrorHostRoom {
  state?: { mapId?: string; players?: { get(sessionId: string): SeatPlayer | undefined; forEach(cb: (p: SeatPlayer) => void): void } };
  onMessage(type: string, cb: (client: { sessionId: string }, message: unknown) => unknown): unknown;
}

export function errorSeatOf(room: ErrorHostRoom, sessionId: string): ErrorSeat {
  const players = room.state?.players;
  const me = players?.get(sessionId);
  const names: string[] = [];
  players?.forEach((p) => {
    if (p.name) names.push(p.name);
  });
  return { map: room.state?.mapId, job: me ? equipmentClassOf(me) : undefined, names };
}

const desk = new ClientErrorDesk();
export const flushClientErrors = (): void => desk.flush();

export function attachClientErrors(room: ErrorHostRoom, to: ClientErrorDesk = desk): void {
  room.onMessage(C2S.clientError, (client, message) => {
    to.take(client, message, () => errorSeatOf(room, client.sessionId));
  });
}
