import { DatabaseSync } from "node:sqlite";
import { MAGE_SKILLS } from "@upclass/shared/data/mage-skills.ts";

export type MagePath = "frostfire" | "thunderstone";
type Check = (job: MagePath, base: number[], ranks: number[]) => string;
type Row = { job_id: string; level: number; job_level: number; path: MagePath | null; ranks: string | null; revision: number | null };
const isPath = (x: unknown): x is MagePath => x === "frostfire" || x === "thunderstone";
export function canAdvanceMage(job: string, level: number, jobLevel: number) {
  return job === "mage" && level >= 50 && jobLevel >= 50;
}

// Enabled only by a host that also installs both combat kits. Existing rooms stay locked.
export let mageAdvancement: MageAdvancement | undefined;
export function useMageAdvancement(store: MageAdvancement | undefined) { mageAdvancement = store; }

// Optional extension of the character database. The parent job remains mage for
// equipment, class I skills, quest checks and EXP. Never derive the path from a slot.
export class MageAdvancement {
  private db: DatabaseSync;
  constructor(file: string, private validate: Check) {
    this.db = new DatabaseSync(file);
    this.db.exec(`PRAGMA foreign_keys=ON;
      PRAGMA busy_timeout=1500;
      CREATE TABLE IF NOT EXISTS mage_advancement(
        player_id TEXT PRIMARY KEY REFERENCES players(player_id) ON DELETE CASCADE,
        path TEXT NOT NULL CHECK(path IN ('frostfire','thunderstone')),
        ranks TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0)
      ) STRICT;`);
  }
  close() { this.db.close(); }
  private transaction<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const out = fn();
      this.db.exec("COMMIT");
      return out;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
  private player(id: string) {
    return this.db.prepare(`SELECT p.job_id,p.level,p.job_level,m.path,m.ranks,m.revision
      FROM players p LEFT JOIN mage_advancement m ON p.player_id=m.player_id WHERE p.player_id=?`).get(id) as Row | undefined;
  }
  path(id: string): MagePath | undefined {
    const row = this.player(id);
    return row?.job_id === "mage" && isPath(row.path) ? row.path : undefined;
  }
  choose(id: string, wanted: unknown) {
    if (!isPath(wanted)) return { error: "ไม่พบสายอาชีพ" };
    return this.transaction(() => {
      const p = this.player(id);
      if (!p || !canAdvanceMage(p.job_id, p.level, p.job_level)) return { error: "ต้องเป็น Mage เลเวล 50 และอาชีพ 50" };
      if (p.path && p.path !== wanted) return { error: "ตัวละครนี้เลือกสายถาวรแล้ว" };
      if (!p.path) this.db.prepare("INSERT INTO mage_advancement(player_id,path,ranks) VALUES(?,?,?)")
        .run(id, wanted, JSON.stringify(Array(8).fill(0)));
      return { path: wanted, repeated: !!p.path };
    });
  }
  private base(id: string) {
    const skills = new Map(this.db.prepare("SELECT skill_id,learned FROM skill_ranks WHERE player_id=?").all(id)
      .map(r => [String(r.skill_id), Number(r.learned)]));
    return MAGE_SKILLS.map(s => skills.get(s.id) ?? 0);
  }
  load(id: string) {
    const row = this.player(id);
    if (!row || row.job_id !== "mage" || !isPath(row.path) || row.ranks === null) throw Error("No Mage II path");
    const a = this.base(id);
    const ranks: number[] = JSON.parse(row.ranks);
    // A Class I reset can remove prerequisites. Never award effects for an invalid build.
    const b = this.validate(row.path, a, ranks) ? Array(8).fill(0) : ranks;
    return { job: row.path, a, b, rev: row.revision!, permanent: true };
  }
  save(id: string, change: { a: unknown; b: number[]; rev: number }) {
    return this.transaction(() => {
      const current = this.load(id);
      if (change.rev !== current.rev || JSON.stringify(change.a) !== JSON.stringify(current.a))
        return { error: "แผนเปลี่ยนแล้ว กรุณาเปิดผังอีกครั้ง", plan: current };
      const error = this.validate(current.job, current.a, change.b);
      if (error) return { error };
      const result = this.db.prepare("UPDATE mage_advancement SET ranks=?,revision=revision+1 WHERE player_id=? AND path=? AND revision=?")
        .run(JSON.stringify(change.b), id, current.job, current.rev);
      if (result.changes !== 1) throw Error("Stale Mage II build");
      return { plan: this.load(id) };
    });
  }
}
