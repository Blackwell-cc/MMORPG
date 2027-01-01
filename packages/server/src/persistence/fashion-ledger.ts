import type { DatabaseSync } from "node:sqlite";
import { cleanFashion, readFashion, type FashionSettings } from "@upclass/shared/fashion.ts";

export function ensureFashionSchema(db:DatabaseSync):void {
  db.exec("CREATE TABLE IF NOT EXISTS player_fashion (player_id TEXT PRIMARY KEY REFERENCES players(player_id) ON DELETE CASCADE, settings TEXT NOT NULL) STRICT");
}
export class FashionLedger {
  constructor(private readonly db:DatabaseSync) {}
  read(playerId:string):FashionSettings {
    return readFashion(this.db.prepare("SELECT settings FROM player_fashion WHERE player_id=?").get(playerId)?.settings);
  }
  write(playerId:string,raw:unknown):FashionSettings|undefined {
    const settings=cleanFashion(raw);
    if(!settings) return undefined;
    this.db.prepare("INSERT INTO player_fashion VALUES(?,?) ON CONFLICT(player_id) DO UPDATE SET settings=excluded.settings WHERE settings<>excluded.settings").run(playerId,JSON.stringify(settings));
    return settings;
  }
}
