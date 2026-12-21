import { randomUUID } from "node:crypto";
import { isAppearance } from "@upclass/shared/rules/appearance.ts";
import { playerNameProblem, normalizePlayerName } from "@upclass/shared/rules/player-name.ts";
import { noviceClassOf } from "@upclass/shared/rules/novice.ts";
import type { SaveBackend } from "../persistence/types.ts";
import { AccountError, type Accounts } from "./accounts.ts";

export const CHARACTER_SLOTS = ["main", "extra", "third"] as const;

export class CharacterEntry {
  constructor(private accounts: Accounts, private save: SaveBackend) {}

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

  async create(accountId: string, input: unknown) {
    const data = input as {slot?:unknown;name?:unknown;appearance?:unknown}|null;
    if (!data || typeof data.slot !== "string" || typeof data.name !== "string" || !isAppearance(data.appearance)) {
      throw new AccountError(400,"ข้อมูลตัวละครไม่ถูกต้อง");
    }
    const key = this.accounts.slotKey(accountId,data.slot);
    const problem = playerNameProblem(data.name);
    if (problem) return {ok:false,reason:problem,name:data.name};
    // The game's naming transaction owns uniqueness and appearance. A retry on
    // an occupied slot returns its saved identity; it cannot rename or replace it.
    const progress = await this.save.loadOrCreatePlayer(key,normalizePlayerName(data.name));
    const chosen = await this.save.chooseName({playerId:progress.playerId,requestId:randomUUID(),name:data.name,appearance:data.appearance});
    return chosen;
  }
}
