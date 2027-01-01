import type { DatabaseSync } from "node:sqlite";
import { guildCapacity, type GuildResult } from "@upclass/shared/guild.ts";
import { GUILD_DIRECTORY_PAGE_SIZE, normalizeGuildDirectoryFilter, type GuildApplication, type GuildApplicant, type GuildDirectory, type GuildDirectoryFilter, type GuildRecruitmentView } from "@upclass/shared/guild-recruitment.ts";
import { liveSql } from "../persistence/deleted-character.ts";
import { guildDescription, guildDescriptionProblem } from "./guild-names.ts";
import type { NameMemory } from "../naming/name-memory.ts";

export function ensureGuildRecruitmentSchema(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS guild_recruitment (
    guild_id TEXT PRIMARY KEY REFERENCES guilds(id) ON DELETE CASCADE,
    open INTEGER NOT NULL CHECK(open IN (0,1))
  ) STRICT;
  CREATE TABLE IF NOT EXISTS guild_applications (
    guild_id TEXT NOT NULL REFERENCES guilds(id) ON DELETE CASCADE,
    player_id TEXT NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('pending','declined')),
    created_at INTEGER NOT NULL,
    PRIMARY KEY(guild_id,player_id)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS guild_application_player ON guild_applications(player_id,status);
  CREATE INDEX IF NOT EXISTS guild_application_inbox ON guild_applications(guild_id,status,created_at);`);
}

const ok = (): GuildResult => ({ ok: true });
const fail = (reason: string): GuildResult => ({ ok: false, reason });
const validId = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 128;

/** The recruitment ledger uses the same transaction/rollback and membership invalidation as GuildStore. */
export class GuildRecruitment {
  constructor(private readonly db: DatabaseSync, private readonly atomic: <T>(fn: () => T) => T, private readonly names?: NameMemory,
    /** (G11.127) What others may see of a guild name. */
    private readonly shownName: (name: string) => string = (name) => name) {}

  private membership(playerId: string) {
    return this.db.prepare(`SELECT m.guild_id,m.role FROM guild_members m JOIN players p ON p.player_id=m.player_id WHERE m.player_id=? AND ${liveSql("p")}`).get(playerId);
  }
  private live(playerId: string): boolean {
    return !!this.db.prepare(`SELECT 1 FROM players WHERE player_id=? AND ${liveSql()}`).get(playerId);
  }
  private guild(guildId: string) {
    return this.db.prepare("SELECT g.level, COALESCE(r.open,1) AS open, COALESCE(w.join_note,'') AS join_note, COALESCE(w.min_level,1) AS min_level FROM guilds g LEFT JOIN guild_recruitment r ON r.guild_id=g.id LEFT JOIN guild_profile w ON w.guild_id=g.id WHERE g.id=?").get(guildId);
  }
  private members(guildId: string): number {
    return Number(this.db.prepare("SELECT COUNT(*) AS n FROM guild_members WHERE guild_id=?").get(guildId)?.n ?? 0);
  }

  directory(raw: GuildDirectoryFilter): GuildDirectory {
    const filter = normalizeGuildDirectoryFilter(raw);
    const source = "FROM guilds g LEFT JOIN guild_recruitment r ON r.guild_id=g.id WHERE COALESCE(r.open,1)=1 AND (instr(lower(g.name),lower(?))>0 OR instr(lower(g.description),lower(?))>0)";
    const total = Number(this.db.prepare(`SELECT COUNT(*) AS n ${source}`).get(filter.query, filter.query)?.n ?? 0);
    const pages = Math.max(1, Math.ceil(total / GUILD_DIRECTORY_PAGE_SIZE));
    filter.page = Math.min(filter.page, pages);
    const rows = this.db.prepare(`SELECT g.id,g.name,g.description,g.emblem,g.color,g.level,
      COALESCE((SELECT w.join_note FROM guild_profile w WHERE w.guild_id=g.id),'') AS join_note,COALESCE((SELECT w.min_level FROM guild_profile w WHERE w.guild_id=g.id),1) AS min_level,
      (SELECT COUNT(*) FROM guild_members m WHERE m.guild_id=g.id) AS members ${source}
      ORDER BY g.level DESC,g.name_key,g.id LIMIT ? OFFSET ?`).all(filter.query,filter.query,GUILD_DIRECTORY_PAGE_SIZE,(filter.page-1)*GUILD_DIRECTORY_PAGE_SIZE);
    return { filter,total,pages,guilds:rows.map(row => ({ id:String(row.id),name:this.shownName(String(row.name)),description:String(row.description),emblem:String(row.emblem),color:String(row.color),level:Number(row.level),members:Number(row.members),capacity:guildCapacity(Number(row.level)),joinNote:String(row.join_note),minLevel:Number(row.min_level) })) };
  }

  outgoing(playerId: string): GuildApplication[] {
    return this.db.prepare("SELECT a.*,g.name,g.emblem,g.color FROM guild_applications a JOIN guilds g ON g.id=a.guild_id WHERE a.player_id=? ORDER BY a.created_at DESC,a.guild_id").all(playerId)
      .map(row => ({ guildId:String(row.guild_id),guildName:this.shownName(String(row.name)),emblem:String(row.emblem),color:String(row.color),message:String(row.message),status:row.status as GuildApplication["status"],createdAt:Number(row.created_at) }));
  }

  private incomingFor(guildId: string): GuildApplicant[] {
    return this.db.prepare(`SELECT a.player_id,a.message,a.created_at,p.name,p.level FROM guild_applications a JOIN players p ON p.player_id=a.player_id
      LEFT JOIN guild_members m ON m.player_id=a.player_id WHERE a.guild_id=? AND a.status='pending' AND m.player_id IS NULL AND ${liveSql("p")} ORDER BY a.created_at,a.player_id`).all(guildId)
      .map(row => ({ playerId:String(row.player_id),name:String(row.name),level:Number(row.level),message:String(row.message),createdAt:Number(row.created_at) }));
  }

  view(playerId: string, watching: boolean, directory: () => GuildDirectory): GuildRecruitmentView {
    const member = this.membership(playerId);
    if (!member) return { pendingCount:0, outgoing:this.outgoing(playerId), ...(watching && { directory:directory() }) };
    const guildId = String(member.guild_id);
    const guild = this.guild(guildId), open = guild?.open === 1;
    if (member.role === "member") return { open,pendingCount:0 };
    const incoming = this.incomingFor(guildId);
    return { open,pendingCount:incoming.length,joinNote:String(guild?.join_note ?? ""),minLevel:Number(guild?.min_level ?? 1),...(watching && { incoming }) };
  }

  /** level (G11.125): the applicant's, as the room has it; the save may be a few seconds behind. */
  apply(playerId: string, guildId: unknown, message: unknown, now: number, level?: number): GuildResult {
    if (!validId(guildId)) return fail("bad-input");
    const problem = guildDescriptionProblem(message, undefined, this.names);
    if (problem) return fail(`text-${problem}`);
    return this.atomic(() => {
      if (!this.live(playerId) || this.membership(playerId)) return fail("already-member");
      const guild = this.guild(guildId);
      if (!guild || guild.open !== 1) return fail("recruitment-closed");
      if ((level ?? Number(this.db.prepare("SELECT level FROM players WHERE player_id=?").get(playerId)?.level ?? 1)) < Number(guild.min_level)) return fail("level-low");
      if (this.members(guildId) >= guildCapacity(Number(guild.level))) return fail("full");
      const prior = this.db.prepare("SELECT status FROM guild_applications WHERE guild_id=? AND player_id=?").get(guildId,playerId);
      if (prior?.status === "pending") return fail("already-applied");
      this.db.prepare(`INSERT INTO guild_applications(guild_id,player_id,message,status,created_at) VALUES(?,?,?,'pending',?)
        ON CONFLICT(guild_id,player_id) DO UPDATE SET message=excluded.message,status='pending',created_at=excluded.created_at`).run(guildId,playerId,guildDescription(String(message)),now);
      return ok();
    });
  }

  withdraw(playerId: string, guildId: unknown): GuildResult {
    if (!validId(guildId)) return fail("bad-input");
    return this.atomic(() => {
      const result = this.db.prepare("DELETE FROM guild_applications WHERE player_id=? AND guild_id=?").run(playerId,guildId);
      return Number(result.changes) ? ok() : fail("application-missing");
    });
  }

  review(reviewerId: string, applicantId: unknown, accept: unknown, now: number): GuildResult {
    if (!validId(applicantId) || typeof accept !== "boolean") return fail("bad-input");
    return this.atomic(() => {
      const actor = this.membership(reviewerId);
      if (!actor || (actor.role !== "leader" && actor.role !== "officer")) return fail("no-permission");
      const guildId = String(actor.guild_id);
      const pending = this.db.prepare("SELECT 1 FROM guild_applications WHERE guild_id=? AND player_id=? AND status='pending'").get(guildId,applicantId);
      if (!pending) return fail("application-missing");
      if (!accept) {
        this.db.prepare("UPDATE guild_applications SET status='declined' WHERE guild_id=? AND player_id=?").run(guildId,applicantId);
        return ok();
      }
      const guild = this.guild(guildId);
      if (!guild || this.members(guildId) >= guildCapacity(Number(guild.level))) return fail("full");
      if (!this.live(applicantId) || this.membership(applicantId)) return fail("already-member");
      this.db.prepare("INSERT INTO guild_members VALUES(?,?,?,?)").run(applicantId,guildId,"member",now);
      this.db.prepare("DELETE FROM guild_invites WHERE player_id=?").run(applicantId);
      this.removePlayer(applicantId);
      return ok();
    });
  }

  setOpen(actorId: string, open: unknown): GuildResult {
    if (typeof open !== "boolean") return fail("bad-input");
    return this.atomic(() => {
      const actor = this.membership(actorId);
      if (actor?.role !== "leader") return fail("no-permission");
      this.db.prepare("INSERT INTO guild_recruitment VALUES(?,?) ON CONFLICT(guild_id) DO UPDATE SET open=excluded.open").run(String(actor.guild_id),Number(open));
      return ok();
    });
  }

  /** Used by all existing join/create/delete flows inside their transaction. */
  removePlayer(playerId: string): void {
    this.db.prepare("DELETE FROM guild_applications WHERE player_id=?").run(playerId);
  }
}
