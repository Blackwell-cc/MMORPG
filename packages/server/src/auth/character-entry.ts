import { randomUUID } from "node:crypto";
import { isAppearance } from "@upclass/shared/rules/appearance.ts";
import { lookFor } from "@upclass/shared/avatar.ts";
import { NameMemory } from "../naming/name-memory.ts";
import { normalizePlayerName, playerNameKey, playerNameLookKey } from "@upclass/shared/rules/player-name.ts";
import { noviceClassOf } from "@upclass/shared/rules/novice.ts";
import type { NameFailReason } from "@upclass/shared";
import type { SaveBackend } from "../persistence/types.ts";
import { getPresence, type PresenceBoard } from "../world/presence.ts";
import { getPartyService } from "../party/party-service.ts";
import { getSocialService } from "../social/social-service.ts";
import { AccountError, type Accounts } from "./accounts.ts";

export const CHARACTER_SLOTS = ["main", "extra", "third"] as const;

/** (G1.28) ลบไม่ได้เพราะ: พิมพ์ชื่อไม่ตรง · ตัวละครยังอยู่ในเกม (ห้อง ที่นั่งรอต่อใหม่ กำลังเข้าห้อง หรือยังบันทึกไม่เสร็จ) · ช่องว่าง */
export type DeleteCharacterReason = "name-mismatch" | "online" | "empty";

/** (G1.46) ปุ่มตรวจชื่อ: จำนวนครั้งต่อบัญชี (บ้านเดียวกันใช้ที่อยู่เดียวกัน จึงไม่นับต่อที่อยู่) */
export const NAME_CHECK_RATE = { count: 30, windowMs: 60_000 } as const;
export const NAME_CHECK_BUSY = "ตรวจชื่อบ่อยเกินไป กรุณารอสักครู่";
/** ชื่อดิบที่ยาวกว่านี้ไม่ต้องตรวจตัวอักษร */
const NAME_RAW_MAX = 200;
type NameAnswer = { ok: true; name: string } | { ok: false; reason: NameFailReason };

export interface CharacterEntryOptions {
  /** ทะเบียนที่นั่ง (ค่าเริ่ม = ตัวกลางของเซิร์ฟเวอร์) */
  presence?: () => PresenceBoard;
  now?: () => number;
  /** รายชื่อเพื่อนในหน่วยความจำ (ค่าเริ่ม = บริการกลาง) · ลบสำเร็จแล้วให้ลืมตัวละคร */
  social?: () => { forgetPlayer(playerId: string): unknown; renamePlayer?(playerId: string, name: string): void };
  /** (G1.48) ปาร์ตี้ในหน่วยความจำ (ค่าเริ่ม = บริการกลาง) · สมาชิกที่หลุดอยู่ได้ชื่อใหม่ */
  party?: () => { renamePlayer(playerId: string, name: string): void };
}

export class CharacterEntry {
  /** (G1.28) ตัวละครที่กำลังเข้าห้อง: ผ่านด่านบัญชีแล้วจนจบ onJoin (setup.ts) · ระหว่างนี้ลบไม่ได้ */
  readonly #entering = new Map<string, number>();
  /** (G1.28) ตัวละครที่กำลังลบ: ด่านบัญชีไม่ให้เข้าห้อง */
  readonly #deleting = new Set<string>();
  readonly #presence: () => PresenceBoard;
  readonly #now: () => number;
  readonly #social: NonNullable<CharacterEntryOptions["social"]>;
  readonly #party: NonNullable<CharacterEntryOptions["party"]>;
  /** (G1.46) คำที่ทีมงานสอน และชื่อที่ลองตั้ง */
  readonly #names: NameMemory;
  readonly #checks = new Map<string, { count: number; until: number }>();

  constructor(private accounts: Accounts, private save: SaveBackend, options: CharacterEntryOptions = {}) {
    this.#presence = options.presence ?? getPresence;
    this.#now = options.now ?? Date.now;
    this.#social = options.social ?? getSocialService;
    this.#party = options.party ?? getPartyService;
    this.#names = new NameMemory(accounts.db, this.#now);
  }

  /** (G1.48) ตัวละครในช่องนี้ต้องตั้งชื่อใหม่ก่อนเข้าเกม · ตรวจจากชื่อปัจจุบันทุกครั้ง คำที่เพิ่งสอนหรือเพิ่งยอมให้ใช้จึงมีผลทันที */
  mustRename(key: string): boolean {
    const row = this.#row(key);
    return !!row && this.#names.unfit(row.name);
  }

  #row(key: string) {
    return this.accounts.db.prepare("SELECT player_id,name FROM players WHERE player_key=? AND name_chosen=1").get(key) as {player_id:string;name:string}|undefined;
  }

  named(key: string) {
    return this.accounts.db.prepare("SELECT player_id FROM players WHERE player_key=? AND name_chosen=1").get(key);
  }

  async roster(accountId: string) {
    return Promise.all(CHARACTER_SLOTS.map(async slot => {
      const key = this.accounts.slotKey(accountId, slot);
      const row = this.accounts.db.prepare(`SELECT p.player_id,p.name,p.level,p.job_id,a.look
        FROM players p LEFT JOIN player_appearance a ON a.player_id=p.player_id
        WHERE p.player_key=? AND p.name_chosen=1`).get(key) as {player_id:string;name:string;level:number;job_id:string;look?:string}|undefined;
      if (!row) return {slot, character:null};
      return {slot, character:{name:row.name,level:row.level,job:noviceClassOf(row.job_id),appearance:lookFor(noviceClassOf(row.job_id),row.look),equipment:await this.save.getEquipped(row.player_id),...(this.#names.unfit(row.name)?{mustRename:true as const}:{})}};
    }));
  }

  /**
   * (G1.28) ด่านบัญชีจองตัวละครที่กำลังเข้าห้อง · คืนตัวปล่อย (เรียกซ้ำได้) · กำลังลบอยู่ = undefined (ห้ามเข้า)
   * ต้องเรียกต่อจาก named() โดยไม่มี await คั่น
   */
  enter(playerId: string): (() => void) | undefined {
    if (this.#deleting.has(playerId)) return undefined;
    this.#entering.set(playerId, (this.#entering.get(playerId) ?? 0) + 1);
    let held = true;
    return () => {
      if (!held) return;
      held = false;
      const left = (this.#entering.get(playerId) ?? 1) - 1;
      if (left > 0) this.#entering.set(playerId, left);
      else this.#entering.delete(playerId);
    };
  }

  /**
   * (G1.28 แชมป์ ทีม H 23 ธ.ค. 2026 เจ้าของสั่ง) ลบตัวละครในช่องของบัญชีนี้ · เซิร์ฟเวอร์เทียบชื่อที่พิมพ์เอง (กุญแจชื่อ ตัวพิมพ์เล็กใหญ่ไม่ต่าง)
   * ตัวละครอยู่ในห้อง ที่นั่งรอต่อใหม่ กำลังเข้าห้อง หรือห้องที่เพิ่งออกยังบันทึกไม่เสร็จ = online
   * ตรวจเหล่านี้กับเริ่มลบต่อกันโดยไม่มี await คั่น การเข้าห้องที่มาทีหลังจึงเห็นว่ากำลังลบ หรือช่องว่างแล้ว
   * ข้อมูลไม่หาย (persistence/deleted-character.ts) · สำเร็จ = รายชื่อช่องใหม่ รูปเดียวกับ /characters
   */
  async delete(accountId: string, input: unknown) {
    const data = input as {slot?:unknown;name?:unknown}|null;
    if (!data || typeof data.slot !== "string" || typeof data.name !== "string") throw new AccountError(400,"ข้อมูลตัวละครไม่ถูกต้อง");
    const key = this.accounts.slotKey(accountId,data.slot);
    const row = this.#row(key);
    const fail = (reason: DeleteCharacterReason) => ({ok:false as const,reason});
    if (!row) return fail("empty");
    if (playerNameKey(data.name) !== playerNameKey(row.name)) return fail("name-mismatch");
    const id = row.player_id, presence = this.#presence();
    if (this.#entering.has(id) || this.#deleting.has(id) || presence.where(id) || presence.isSettling(id)) return fail("online");
    this.#deleting.add(id);
    try {
      if (!(await this.save.deleteCharacter({playerId:id,playerKey:key,now:this.#now()}))) return fail("empty");
    } finally {
      this.#deleting.delete(id);
    }
    this.#forget(id);
    return {ok:true as const,slots:await this.roster(accountId)};
  }

  /** (G1.28) เพื่อนที่ออนไลน์ลืมตัวละครที่ลบ · ล้มก็ไม่ทำให้การลบที่สำเร็จแล้วกลายเป็นข้อผิดพลาด (บันทึก log) */
  #forget(playerId: string): void {
    const failed = (err: unknown) => console.error("[delete-character] ล้างรายชื่อเพื่อนในหน่วยความจำไม่สำเร็จ", err);
    try {
      void Promise.resolve(this.#social().forgetPlayer(playerId)).catch(failed);
    } catch (err) {
      failed(err);
    }
  }

  /** (G1.36) มีตัวละครอื่นที่ชื่อมองแล้วเหมือนกัน (ตัวที่ลบแล้วไม่มี name_key ไม่นับ) */
  #looksTaken(name: string, playerId: string): boolean {
    const look = playerNameLookKey(name);
    const others = this.accounts.db.prepare("SELECT name FROM players WHERE name_chosen=1 AND name_key IS NOT NULL AND player_id<>?").all(playerId) as {name:string}[];
    return others.some(o => playerNameLookKey(o.name) === look);
  }

  async create(accountId: string, input: unknown) {
    const data = input as {slot?:unknown;name?:unknown;appearance?:unknown}|null;
    if (!data || typeof data.slot !== "string" || typeof data.name !== "string" || !isAppearance(data.appearance)) {
      throw new AccountError(400,"ข้อมูลตัวละครไม่ถูกต้อง");
    }
    const key = this.accounts.slotKey(accountId,data.slot);
    const occupied = !!this.#row(key);
    const problem = this.#names.judge(accountId,data.name);
    if (problem) return {ok:false,reason:problem,name:data.name};
    // The game's naming transaction owns uniqueness and appearance. A retry on
    // an occupied slot returns its saved identity; it cannot rename or replace it.
    const progress = await this.save.loadOrCreatePlayer(key,normalizePlayerName(data.name));
    // (G1.36) ต่อกับ chooseName โดยไม่มี await คั่น: สองคนตั้งชื่อหน้าตาเหมือนกันพร้อมกันไม่ได้
    if (!this.named(key) && this.#looksTaken(data.name,progress.playerId)) return {ok:false,reason:"taken" as const,name:data.name};
    const chosen = await this.save.chooseName({playerId:progress.playerId,requestId:randomUUID(),name:data.name,appearance:data.appearance});
    if (chosen.ok && !occupied) this.#names.passed(accountId,chosen.name);
    return chosen;
  }

  /**
   * (G1.46) ปุ่มตรวจชื่อ {name, slot?} · กติกาเดียวกับตอนสร้างและตั้งใหม่ ไม่จองชื่อ · slot = ไม่นับตัวละครในช่องนั้นเป็นชื่อซ้ำ
   */
  check(accountId: string, input: unknown): NameAnswer {
    const now = this.#now();
    let seat = this.#checks.get(accountId);
    if (!seat || seat.until <= now) {
      this.#checks.delete(accountId);
      this.#checks.set(accountId, (seat = { count: 0, until: now + NAME_CHECK_RATE.windowMs }));
      if (this.#checks.size > 2000) this.#checks.delete(this.#checks.keys().next().value!);
    }
    if (++seat.count > NAME_CHECK_RATE.count) throw new AccountError(429, NAME_CHECK_BUSY);
    const data = input as {slot?:unknown;name?:unknown}|null;
    if (!data || typeof data.name !== "string" || (data.slot !== undefined && typeof data.slot !== "string")) throw new AccountError(400,"ข้อมูลตัวละครไม่ถูกต้อง");
    const mine = data.slot === undefined ? undefined : this.#row(this.accounts.slotKey(accountId,data.slot));
    return this.#answer(accountId, data.name, mine?.player_id ?? "");
  }

  #answer(accountId: string, name: string, playerId: string): NameAnswer {
    const reason = name.length > NAME_RAW_MAX ? "too-long" : this.#names.judge(accountId, name) ?? (this.#looksTaken(name, playerId) ? "taken" : undefined);
    return reason ? { ok: false, reason } : { ok: true, name: normalizePlayerName(name) };
  }

  /**
   * (G1.48) ตั้งชื่อใหม่ {slot,name} เฉพาะตัวที่ mustRename · ไม่ใช้การ์ด เปลี่ยนแค่ชื่อ (persistence renameUnfit)
   * ตัวละครที่ยังค้างในห้อง (หลุดแล้วต่อใหม่ไม่ได้ หรือเปิดอีกหน้าไว้) ถูกเอาออกก่อน ห้องถัดไปจึงโหลดชื่อใหม่
   */
  async rename(accountId: string, input: unknown) {
    const data = input as {slot?:unknown;name?:unknown}|null;
    if (!data || typeof data.slot !== "string" || typeof data.name !== "string") throw new AccountError(400,"ข้อมูลตัวละครไม่ถูกต้อง");
    const row = this.#row(this.accounts.slotKey(accountId,data.slot));
    const gone = () => new AccountError(404,"ไม่พบตัวละครในช่องนี้");
    if (!row) throw gone();
    const id = row.player_id;
    const due = this.#names.unfit(row.name);
    if (due) {
      const answer = this.#answer(accountId, data.name, id);
      if (!answer.ok) return answer;
      const presence = this.#presence();
      await presence.release(id);
      await presence.settled(id);
    }
    const done = await this.save.renameUnfit({playerId:id,name:data.name});
    if (!done) throw gone();
    if (!done.ok) return done;
    if (due) this.#names.passed(accountId,done.name);
    try {
      this.#social().renamePlayer?.(id,done.name);
      this.#party().renamePlayer(id,done.name);
    } catch (err) {
      console.error("[rename-character] เปลี่ยนชื่อในหน่วยความจำไม่สำเร็จ", (err as Error).message);
    }
    return {ok:true as const,name:done.name,slots:await this.roster(accountId)};
  }
}
