// (G15.70 แชมป์ ทีม C 31 ธ.ค. 2026 เจ้าของสั่ง) การตั้งค่าของผู้เล่นอยู่กับบัญชี ไม่กลับเป็นค่าเริ่มต้น
// ทุกค่าที่ผู้เล่นตั้งอ่านและเขียนผ่าน playerStorage: เก็บสำเนาในเครื่องแบบเดิม และบอก SettingsSync ให้ส่งเข้าบัญชี
//   เข้าเกม: ถามเซิร์ฟเวอร์ก่อนเริ่มเกม (main.ts) มีค่าแล้ว = ของเซิร์ฟเวอร์ชนะ · ครั้งแรก = ส่งค่าในเครื่องขึ้นไป
//   ปรับแล้ว: รวบส่งภายใน 1 วินาที · ปิดหน้า เปลี่ยนตัวละคร ออกจากระบบ = ส่งทันที · เน็ตหลุด = ส่งใหม่เอง
// ไม่มีบัญชีหรือเซิร์ฟเวอร์รุ่นก่อน = เก็บในเครื่องอย่างเดียวเหมือนเดิม
// ไฟล์นี้เบา (อยู่ในไฟล์ที่โหลดก่อนตัวเกม): ห้าม import ตัวเกมหรือตารางข้อมูล
import {
  PLAYER_SETTINGS, readJson, SETTING_NAMES, type SettingName, type SettingsReply, type SettingsSave, type SettingValues,
} from "@upclass/shared/player-settings.ts";
import { playerSlot } from "./player-slot.ts";
import { touchMode } from "./touch-mode.ts";

export const AUTO_KEY_PREFIX = "upclass.auto.v2.";
/** ค่าของผู้เล่นเก็บในเครื่องที่คีย์ไหน · hudPc กับ hudTouch ใช้คีย์เดียวกัน (เครื่องหนึ่งเป็นแบบเดียว) · ค่าของตัวละคร (auto soldSeen) ต่อด้วยช่องตัวละคร */
export const SETTING_KEYS: Readonly<Record<SettingName, string>> = {
  sound: "upclass.sound",
  display: "upclass.display",
  hudPc: "upclass.hudPercent",
  hudTouch: "upclass.hudPercent",
  sellRule: "upclass.shopAuto",
  auto: AUTO_KEY_PREFIX,
  newsRead: "upclass.newsRead",
  signSeen: "upclass.signSeen",
  language: "upclass.language",
  soldSeen: "upclass.soldSeen.",
  guildQuestSeen: "upclass.guildQuestSeen.",
};
/** ค่าในเครื่องเป็นของบัญชีและตัวละครไหน และค่าไหนยังส่งไม่ถึงเซิร์ฟเวอร์ */
export const OWNER_KEY = "upclass.settings.owner";
/**
 * คีย์ที่ตั้งใจให้อยู่กับเครื่องนี้ ไม่ตามบัญชี (ขึ้นต้นด้วย) · เพิ่มคีย์ใหม่ต้องเลือกว่าอยู่ที่นี่หรือใน SETTING_KEYS
 * (client/test/settings-list.test.ts ตรวจ)
 */
export const DEVICE_KEYS: Readonly<Record<string, string>> = {
  [OWNER_KEY]: "ป้ายเจ้าของของค่าในเครื่อง",
  "upclass.auto.v1.": "ค่า AUTO แบบเก่า อ่านอย่างเดียว",
  "upclass.entry.language": "ภาษาของหน้าเลือกตัวละครเดิม (G1.27)",
  "upclass.hotbar": "แถบลัดและหน้าแถบ เซิร์ฟเวอร์จำแล้วใน player_hotbars (G2.26)",
  "upclass.camera.decodeScale": "ขนาดภาพที่ถอดของจอนี้",
  "upclass.touch.fold": "การพับแถบเล็กบนมือถือ",
  "upclass.partyHudCollapsed": "การพับกรอบปาร์ตี้",
  "upclass.questNews.": "เควสใหม่ที่แจ้งแล้ว แยกตามตัวละคร (G10.90)",
  "upclass.bagNew.": "ของในกระเป๋าที่เห็นแล้ว แยกตามตัวละคร (G7.178)",
  "upclass.playerKey": "รหัสเครื่อง",
  "upclass.invite": "รหัสเชิญ",
  "upclass.reconnect": "โทเคนต่อห้องเดิม",
  "upclass.room": "ห้องเดิม",
  "upclass.boot.stays": "เริ่มโหลดเกมเร็วของเครื่องนี้",
  "upclass.client-errors": "คิวรายงานหน้าเกมพัง",
  "upclass.visit": "เหตุที่ครั้งก่อนหลุด",
  "upclass.update.": "ข่าวอัปเดตที่เห็นแล้ว",
  "upclass.cover.reload": "จอโหลดเปลี่ยนแมพ",
};

type Local = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;

/** localStorage ที่บอกเมื่อค่าของผู้เล่นเปลี่ยน · เขียนลงเครื่องไม่ได้ (หน้าต่างส่วนตัว ที่เต็ม) ยังจำในหน้านี้ */
export class PlayerStorage {
  private readonly memory = new Map<string, string>();
  private readonly applied = new Map<string, Set<() => void>>();
  /** SettingsSync ฟังอยู่ = มีบัญชีให้จำ */
  onWrite: ((key: string) => void) | undefined;

  constructor(private readonly local: () => Local | undefined) {}

  private store(): Local | undefined {
    try { return this.local(); } catch { return undefined; }
  }
  get length(): number { try { return this.store()?.length ?? 0; } catch { return 0; } }
  key(index: number): string | null { try { return this.store()?.key(index) ?? null; } catch { return null; } }
  getItem(key: string): string | null {
    const kept = this.memory.get(key);
    if (kept !== undefined) return kept;
    try { return this.store()?.getItem(key) ?? null; } catch { return null; }
  }
  /** เขียนลงเครื่องไม่ได้และไม่มีบัญชีให้จำ = throw แบบ localStorage (ผู้เรียกบอกผู้เล่น) */
  setItem(key: string, value: string): void {
    const failed = this.put(key, value);
    if (this.onWrite) this.onWrite(key);
    else if (failed) throw failed.error;
  }
  /** เขียนโดยไม่แจ้งว่าผู้เล่นเปลี่ยน (ค่าที่มาจากเซิร์ฟเวอร์) */
  put(key: string, value: string): { error: unknown } | undefined {
    try {
      const store = this.store();
      if (!store) throw new Error("no storage");
      store.setItem(key, value);
      this.memory.delete(key);
      return undefined;
    } catch (error) {
      this.memory.set(key, value);
      return { error };
    }
  }
  drop(key: string): void {
    this.memory.delete(key);
    try { this.store()?.removeItem(key); } catch { /* อ่านไม่ได้อยู่แล้ว */ }
  }
  /** ค่าของคีย์นี้เปลี่ยนเพราะเซิร์ฟเวอร์ส่งมา: ให้เจ้าของค่าอ่านใหม่ · คืนตัวเลิกฟัง */
  onApplied(key: string, read: () => void): () => void {
    const set = this.applied.get(key) ?? new Set();
    this.applied.set(key, set.add(read));
    return () => void set.delete(read);
  }
  announce(key: string): void {
    for (const read of this.applied.get(key) ?? []) read();
  }
}

/** รวบส่งหลังเปลี่ยนครั้งแรกเท่านี้ (เจ้าของงาน: ภายใน 1 วินาที) */
export const SEND_AFTER_MS = 800;
/** รอเซิร์ฟเวอร์ตอบก่อนเริ่มเกมนานสุด · เกิน = เริ่มด้วยค่าในเครื่อง แล้วถามต่อเบื้องหลัง */
export const LOAD_WAIT_MS = 4000;
/** ค่าที่ส่งไม่ถึงก่อนปิดหน้า ใช้แทนของเซิร์ฟเวอร์ได้ภายในเท่านี้ (นานกว่านี้อาจปรับที่เครื่องอื่นไปแล้ว) */
export const PENDING_MS = 24 * 60 * 60_000;
const RETRY_MS = [2000, 5000, 15_000, 30_000];

/** ส่งไม่สำเร็จ · final = ส่งซ้ำก็ไม่ผ่าน (ออกจากระบบแล้ว หรือเป็นของบัญชีอื่น) */
export class SettingsSendError extends Error {
  constructor(readonly final: boolean) { super("settings"); }
}
export type SettingsPost = (path: "settings" | "settings-save", body: unknown, keepalive: boolean) => Promise<unknown>;
export interface SyncOptions {
  post: SettingsPost;
  /** ช่องและอาชีพของตัวละครที่กำลังเล่น (server auth/player-settings.ts) */
  slot: string;
  job?: string | undefined;
  /** ช่องที่ใช้ตั้งชื่อคีย์ AUTO ในเครื่อง */
  autoSlot?: string;
  touch?: boolean;
  now?: () => number;
  later?: (fn: () => void, ms: number) => unknown;
  cancel?: (timer: unknown) => void;
}
interface Owner { account?: string; heroes: Record<string, string>; pending: Record<string, number> }

export class SettingsSync {
  private opts: SyncOptions | undefined;
  private tags: { account: string; character?: string } | undefined;
  /** ค่าที่เปลี่ยนแล้วเซิร์ฟเวอร์ยังไม่ยืนยัน */
  private readonly dirty = new Set<SettingName>();
  /** ต้องบอกเซิร์ฟเวอร์ว่าเคยมาแล้ว แม้ไม่มีค่าไหนถูกตั้ง */
  private greet = false;
  private timer: unknown;
  private fails = 0;
  private sending: Promise<void> | undefined;
  private readonly before = new Set<() => void>();

  constructor(private readonly storage: PlayerStorage) {}

  /** ค่าในเครื่องเป็นของบัญชีนี้แล้ว (เซิร์ฟเวอร์ตอบแล้ว หรือไม่มีบัญชีให้ถาม) */
  get settled(): boolean { return !this.opts || !!this.tags; }

  /** บัญชีจำการตั้งค่าให้อยู่ (ข้อความในหน้าตั้งค่า) */
  get following(): boolean { return !!this.opts; }

  /** เรียกก่อนส่งทันที: คนที่หน่วงการเขียนไว้ (AUTO) เขียนให้เสร็จก่อน · คืนตัวเลิกฟัง */
  beforeFlush(write: () => void): () => void {
    this.before.add(write);
    return () => void this.before.delete(write);
  }

  private names(): SettingName[] {
    const other = this.opts!.touch ? "hudPc" : "hudTouch";
    return SETTING_NAMES.filter((n) => n !== other && (PLAYER_SETTINGS[n].scope === "account" || !this.tags || !!this.tags.character));
  }
  private keyOf(name: SettingName): string {
    return PLAYER_SETTINGS[name].scope === "character" ? SETTING_KEYS[name] + (this.opts!.autoSlot ?? "") : SETTING_KEYS[name];
  }
  private valueOf(name: SettingName): unknown {
    return PLAYER_SETTINGS[name].clean(readJson(this.storage.getItem(this.keyOf(name))));
  }
  private now(): number { return (this.opts!.now ?? Date.now)(); }

  private owner(): Owner {
    const o = readJson(this.storage.getItem(OWNER_KEY)) as Partial<Owner> | undefined;
    const bag = <T>(v: unknown): Record<string, T> => (v && typeof v === "object" && !Array.isArray(v) ? { ...(v as Record<string, T>) } : {});
    return { ...(typeof o?.account === "string" ? { account: o.account } : {}), heroes: bag<string>(o?.heroes), pending: bag<number>(o?.pending) };
  }
  /** จำว่าค่าไหนยังส่งไม่ถึง: ปิดหน้าตอนเน็ตหลุดแล้วเปิดใหม่ ค่าที่เพิ่งปรับยังชนะ */
  private mark(): void {
    if (!this.tags) return;
    const o = this.owner(), was = o.pending;
    o.pending = {};
    for (const name of this.dirty) o.pending[this.keyOf(name)] = was[this.keyOf(name)] ?? this.now();
    this.storage.put(OWNER_KEY, JSON.stringify(o));
  }

  /** เรียกครั้งเดียวก่อนเริ่มเกม · จบเมื่อได้ค่าจากเซิร์ฟเวอร์ หรือรอนานเกินไป (ถามต่อเบื้องหลัง) */
  async start(opts: SyncOptions): Promise<void> {
    this.opts = opts;
    this.storage.onWrite = (key) => this.changed(key);
    let timer: unknown;
    const late = new Promise<void>((resolve) => { timer = (opts.later ?? setTimeout)(resolve, LOAD_WAIT_MS); });
    await Promise.race([this.load(), late]);
    (opts.cancel ?? ((t) => clearTimeout(t as number)))(timer);
  }

  private async load(): Promise<void> {
    try {
      this.apply((await this.opts!.post("settings", { slot: this.opts!.slot, ...(this.opts!.job ? { job: this.opts!.job } : {}) }, false)) as SettingsReply);
      this.fails = 0;
    } catch (e) {
      if (e instanceof SettingsSendError && e.final) return this.stop();
      this.wait(() => void this.load(), this.retryMs());
    }
  }

  private apply(reply: SettingsReply): void {
    if (typeof reply?.account?.owner !== "string") return this.stop();
    const local = this.owner(), changed: string[] = [];
    this.tags = { account: reply.account.owner, ...(reply.character ? { character: reply.character.owner } : {}) };
    for (const name of this.names()) {
      const key = this.keyOf(name), scope = PLAYER_SETTINGS[name].scope, shelf = reply[scope]!;
      const owner = scope === "account" ? local.account : local.heroes[key], mine = owner === shelf.owner;
      const raw = this.storage.getItem(key), there = PLAYER_SETTINGS[name].clean(shelf.values[name]);
      const unsent = this.dirty.has(name) || (mine && this.now() - (local.pending[key] ?? -PENDING_MS) < PENDING_MS);
      if (raw !== null && unsent) this.dirty.add(name);
      else if (there !== undefined) {
        const text = JSON.stringify(there);
        if (text === raw) continue;
        this.storage.put(key, text);
        changed.push(key);
      } else if (raw !== null) {
        // เซิร์ฟเวอร์ยังไม่มีค่านี้: ของในเครื่องขึ้นไป เว้นแต่เป็นค่าที่บัญชีอื่นทิ้งไว้ในเบราว์เซอร์นี้
        if (!shelf.known || !owner || mine) this.dirty.add(name);
        else { this.storage.drop(key); changed.push(key); }
      }
      if (this.dirty.has(name) && this.valueOf(name) === undefined) this.dirty.delete(name);
    }
    this.greet = !reply.account.known || reply.character?.known === false;
    this.storage.put(OWNER_KEY, JSON.stringify({
      account: this.tags.account,
      heroes: { ...local.heroes, ...(this.tags.character ? Object.fromEntries(SETTING_NAMES.filter((n) => PLAYER_SETTINGS[n].scope === "character").map((n) => [this.keyOf(n), this.tags!.character!])) : {}) },
      pending: {},
    } satisfies Owner));
    this.mark();
    for (const key of changed) this.storage.announce(key);
    if (this.dirty.size || this.greet) this.wait(() => void this.send(), 0);
  }

  private changed(key: string): void {
    const name = this.opts && this.names().find((n) => this.keyOf(n) === key);
    if (!name) return;
    this.dirty.add(name);
    this.mark();
    // กำลังรอลองใหม่หรือกำลังส่งอยู่: ไปรอบถัดไปเอง
    if (this.tags && this.timer === undefined && !this.sending) this.wait(() => void this.send(), SEND_AFTER_MS);
  }

  private wait(fn: () => void, ms: number): void {
    this.unwait();
    this.timer = (this.opts!.later ?? setTimeout)(() => { this.timer = undefined; fn(); }, ms);
  }
  private unwait(): void {
    if (this.timer !== undefined) (this.opts?.cancel ?? ((t) => clearTimeout(t as number)))(this.timer);
    this.timer = undefined;
  }
  private retryMs(): number { return RETRY_MS[Math.min(this.fails++, RETRY_MS.length - 1)]!; }

  private message(): SettingsSave {
    const values: SettingValues = {};
    for (const name of this.dirty) values[name] = this.valueOf(name);
    const { slot, job } = this.opts!;
    return { slot, ...(job ? { job } : {}), account: this.tags!.account, ...(this.tags!.character ? { character: this.tags!.character } : {}), values };
  }

  private send(): Promise<void> {
    this.unwait();
    this.sending ??= this.post().finally(() => {
      this.sending = undefined;
      if (this.opts && this.dirty.size && this.timer === undefined) this.wait(() => void this.send(), SEND_AFTER_MS);
    });
    return this.sending;
  }
  private async post(): Promise<void> {
    const body = this.message(), sent = JSON.stringify(body.values);
    try {
      await this.opts!.post("settings-save", body, false);
      this.done(body, JSON.parse(sent) as SettingValues);
    } catch (e) {
      if (e instanceof SettingsSendError && e.final) this.stop();
      else if (this.opts) this.wait(() => void this.send(), this.retryMs());
    }
  }
  /** เซิร์ฟเวอร์รับแล้ว: ค่าที่ไม่ได้เปลี่ยนต่อระหว่างส่งถือว่าถึง */
  private done(body: SettingsSave, sent: SettingValues): void {
    if (!this.opts || body.account !== this.tags?.account) return;
    this.fails = 0;
    this.greet = false;
    for (const name of Object.keys(sent) as SettingName[]) if (JSON.stringify(this.valueOf(name)) === JSON.stringify(sent[name])) this.dirty.delete(name);
    this.mark();
  }

  /** ส่งเดี๋ยวนี้ (เปลี่ยนตัวละคร ออกจากระบบ) · รอไม่เกิน ms · ไม่ทันก็ไม่กันผู้เล่นออก ค่าที่ค้างจำไว้ในเครื่อง */
  async flush(ms = 2000): Promise<void> {
    for (const write of this.before) write();
    if (!this.tags) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const enough = new Promise<void>((resolve) => { timer = setTimeout(resolve, ms); });
    const all = (async () => {
      await this.sending;
      if (this.opts && this.dirty.size) await this.send();
    })();
    await Promise.race([all, enough]);
    clearTimeout(timer);
  }
  /** หน้ากำลังปิดหรือถูกซ่อน: ส่งแบบที่ไปถึงแม้หน้าปิดแล้ว ไม่รอคำตอบ */
  leave(): void {
    for (const write of this.before) write();
    if (!this.opts || !this.tags || !this.dirty.size) return;
    const body = this.message(), sent = JSON.parse(JSON.stringify(body.values)) as SettingValues;
    this.opts.post("settings-save", body, true).then(() => this.done(body, sent), () => undefined);
  }
  /** เน็ตกลับมา: ไม่รอรอบลองใหม่ */
  online(): void {
    if (!this.opts || this.timer === undefined || !this.fails) return;
    if (this.tags) void this.send();
    else this.wait(() => void this.load(), 0);
  }
  watch(win: Pick<Window, "addEventListener">, doc: Pick<Document, "addEventListener" | "visibilityState">): void {
    win.addEventListener("pagehide", () => this.leave());
    doc.addEventListener("visibilitychange", () => { if (doc.visibilityState === "hidden") this.leave(); });
    win.addEventListener("online", () => this.online());
  }
  /** บัญชีนี้ใช้ต่อไม่ได้แล้ว (ออกจากระบบที่แท็บอื่น): เก็บในเครื่องอย่างเดียว */
  private stop(): void {
    this.unwait();
    this.opts = undefined;
    this.storage.onWrite = undefined;
  }
}

/** ที่เก็บค่าของผู้เล่น ใช้แทน localStorage สำหรับทุกค่าที่ผู้เล่นตั้งเอง */
export const playerStorage = new PlayerStorage(() => globalThis.localStorage ?? undefined);
export const settingsSync = new SettingsSync(playerStorage);

/** ช่อง อาชีพ และชนิดเครื่องจากที่อยู่ของหน้า */
export function syncPlace(search: string, slot: string): Pick<SyncOptions, "slot" | "job" | "autoSlot" | "touch"> {
  const params = new URLSearchParams(search);
  return { slot, job: ["mage", "archer", "assassin", "cleric"].find((j) => params.get(j) === "1"), autoSlot: playerSlot(search), touch: touchMode() };
}
