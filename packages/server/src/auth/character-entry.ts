import { randomUUID } from "node:crypto";
import { isAppearance } from "@upclass/shared/rules/appearance.ts";
import { newNameProblem } from "../naming/bad-names.ts";
import { normalizePlayerName, playerNameKey, playerNameLookKey } from "@upclass/shared/rules/player-name.ts";
import { noviceClassOf } from "@upclass/shared/rules/novice.ts";
import type { SaveBackend } from "../persistence/types.ts";
import { getPresence, type PresenceBoard } from "../world/presence.ts";
import { getSocialService } from "../social/social-service.ts";
import { AccountError, type Accounts } from "./accounts.ts";

export const CHARACTER_SLOTS = ["main", "extra", "third"] as const;

/** (G1.28) ลบไม่ได้เพราะ: พิมพ์ชื่อไม่ตรง · ตัวละครยังอยู่ในเกม (ห้อง ที่นั่งรอต่อใหม่ กำลังเข้าห้อง หรือยังบันทึกไม่เสร็จ) · ช่องว่าง */
export type DeleteCharacterReason = "name-mismatch" | "online" | "empty";

export interface CharacterEntryOptions {
  /** ทะเบียนที่นั่ง (ค่าเริ่ม = ตัวกลางของเซิร์ฟเวอร์) */
  presence?: () => PresenceBoard;
  now?: () => number;
  /** รายชื่อเพื่อนในหน่วยความจำ (ค่าเริ่ม = บริการกลาง) · ลบสำเร็จแล้วให้ลืมตัวละคร */
  social?: () => { forgetPlayer(playerId: string): unknown };
}

export class CharacterEntry {
  /** (G1.28) ตัวละครที่กำลังเข้าห้อง: ผ่านด่านบัญชีแล้วจนจบ onJoin (setup.ts) · ระหว่างนี้ลบไม่ได้ */
  readonly #entering = new Map<string, number>();
  /** (G1.28) ตัวละครที่กำลังลบ: ด่านบัญชีไม่ให้เข้าห้อง */
  readonly #deleting = new Set<string>();
  readonly #presence: () => PresenceBoard;
  readonly #now: () => number;
  readonly #social: () => { forgetPlayer(playerId: string): unknown };

  constructor(private accounts: Accounts, private save: SaveBackend, options: CharacterEntryOptions = {}) {
    this.#presence = options.presence ?? getPresence;
    this.#now = options.now ?? Date.now;
    this.#social = options.social ?? getSocialService;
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
      return {slot, character:{name:row.name,level:row.level,job:noviceClassOf(row.job_id),appearance:row.look??"M01:3:0",equipment:await this.save.getEquipped(row.player_id)}};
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
    const row = this.accounts.db.prepare("SELECT player_id,name FROM players WHERE player_key=? AND name_chosen=1").get(key) as {player_id:string;name:string}|undefined;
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
    const problem = newNameProblem(data.name);
    if (problem) return {ok:false,reason:problem,name:data.name};
    // The game's naming transaction owns uniqueness and appearance. A retry on
    // an occupied slot returns its saved identity; it cannot rename or replace it.
    const progress = await this.save.loadOrCreatePlayer(key,normalizePlayerName(data.name));
    // (G1.36) ต่อกับ chooseName โดยไม่มี await คั่น: สองคนตั้งชื่อหน้าตาเหมือนกันพร้อมกันไม่ได้
    if (!this.named(key) && this.#looksTaken(data.name,progress.playerId)) return {ok:false,reason:"taken" as const,name:data.name};
    const chosen = await this.save.chooseName({playerId:progress.playerId,requestId:randomUUID(),name:data.name,appearance:data.appearance});
    return chosen;
  }
}
