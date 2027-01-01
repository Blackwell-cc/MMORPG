import type {DatabaseSync} from "node:sqlite";
import {eligibleCleric,isClericPath,type ClericChoice,type ClericPath} from "@upclass/shared/data/cleric-advance.ts";
import {liveSql} from "../persistence/deleted-character.ts";
import {playtestOn} from "../playtest.ts";

// Both entry points fail closed. Neither the test kit, a URL nor an account
// server can opt a live character into advancement in this release.
export function advancementTrial(){
  return process.env.UPCLASS_CLERIC_ADVANCE_TRIAL==="1" &&
    process.env.UPCLASS_ENV!=="production" && process.env.UPCLASS_ACCOUNTS!=="1" &&
    process.env.UPCLASS_NOVICE_ENTRY!=="1" && process.env.UPCLASS_PLAYTEST==="1" && playtestOn();
}

export function savedClericPath(db:DatabaseSync,playerId:string):ClericPath|undefined {
  if(!advancementTrial() || !db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='cleric_advancement'").get())return;
  const path=db.prepare("SELECT path FROM cleric_advancement WHERE player_id=?").get(playerId)?.path;
  if(isClericPath(path))return path;
}

// Called inside the existing SQLite save transaction. The character row, not a
// client snapshot, decides eligibility. Ranks remain in skill_ranks so resets,
// stat spending and duplicate requests continue to use the same ledger.
export function commitClericPath(db:DatabaseSync,id:string,path:unknown):ClericChoice {
  if(!advancementTrial())return {ok:false,reason:"locked"};
  if(!isClericPath(path))return {ok:false,reason:"invalid-path"};
  const row=db.prepare(`SELECT job_id,level,job_level FROM players WHERE player_id=? AND ${liveSql()}`).get(id);
  if(!row || !eligibleCleric(row.job_id,Number(row.level),Number(row.job_level)))return {ok:false,reason:"not-ready"};
  const current=savedClericPath(db,id);
  if(current)return current===path ? {ok:true,path,repeated:true} : {ok:false,reason:"already-chosen"};
  // Only the isolated trial creates this extension. Normal databases are untouched.
  db.exec(`CREATE TABLE IF NOT EXISTS cleric_advancement(
    player_id TEXT PRIMARY KEY REFERENCES players(player_id) ON DELETE CASCADE,
    path TEXT NOT NULL CHECK(path IN ('dawn-bishop','apostate'))
  ) STRICT`);
  db.prepare("INSERT INTO cleric_advancement(player_id,path) VALUES(?,?)").run(id,path);
  return {ok:true,path,repeated:false};
}
