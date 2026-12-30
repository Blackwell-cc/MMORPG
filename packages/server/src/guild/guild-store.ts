import { randomUUID } from "node:crypto";
import type { DatabaseSync, StatementSync } from "node:sqlite";
import {
  guildDescription,
  guildDescriptionProblem,
  guildName,
  guildNameKey,
  guildNameProblem,
  guildRankProblem,
} from "./guild-names.ts";
import {
  GUILD_CAP,
  GUILD_COLORS,
  GUILD_EMBLEMS,
  GUILD_INVITE_MS,
  guildCapacity,
  guildDay,
  guildQuestExp,
  guildQuestGoal,
  guildRequiredExp,
  type GuildIdentity,
  type GuildInvite,
  type GuildMember,
  type GuildResult,
  type GuildRole,
} from "@upclass/shared/guild.ts";

const ok = (): GuildResult => ({ ok: true });
const fail = (reason: string): GuildResult => ({ ok: false, reason });
type Row = Record<string, unknown>;
const str = (r: Row, k: string) => String(r[k]);
const num = (r: Row, k: string) => Number(r[k]);
const identity = (r: Row): GuildIdentity => ({
  id: str(r, "id"),
  name: str(r, "name"),
  description: str(r, "description"),
  emblem: str(r, "emblem"),
  color: str(r, "color"),
  level: num(r, "level"),
  exp: num(r, "exp"),
  totalExp: num(r, "total_exp"),
  officerName: str(r, "officer_name"),
  memberName: str(r, "member_name"),
});

interface Membership {
  id: string;
  role: GuildRole;
}
/** Today's hunt of one guild, kept in memory between writes. */
interface Hunt {
  day: string;
  count: number;
  goal: number;
  unsaved: number;
  /** Kills already counted today (never more than the goal). */
  kills: Set<string>;
}
/** Characters remembered at a time (guildless ones too). */
const REMEMBERED = 5000;

/**
 * Players' guilds in the save file. One server owns the file, so what each kill and each chat line asks
 * (who is in which guild, how far today's hunt is) is answered from memory:
 * - `version` changes when a guild, its members or its invitations change
 * - a kill only counts in memory; `flush` writes at most once per guild per round (guild-service.ts), at once when
 *   the hunt is finished, and before the file closes. A crash loses a few seconds of the count, never the reward.
 */
export class GuildStore {
  #version = 0;
  readonly #statements = new Map<string, StatementSync>();
  readonly #memberships = new Map<string, Membership | null>();
  readonly #hunts = new Map<string, Hunt>();
  private readonly tx: <T>(fn: () => T) => T;
  private readonly lazyTx: <T>(fn: () => T) => T;
  /** `lazyTx`: a transaction that does not wait for the disk (hunt counts only). */
  constructor(
    private db: DatabaseSync,
    tx: <T>(fn: () => T) => T,
    lazyTx: <T>(fn: () => T) => T = tx,
  ) {
    this.tx = (fn) => {
      try {
        return tx(fn);
      } finally {
        this.forget();
      }
    };
    this.lazyTx = lazyTx;
    // An older server knows nothing of guilds: a member deleted there has to leave here.
    const gone = this.sql(
      "SELECT m.player_id FROM guild_members m JOIN players p USING(player_id) WHERE p.player_key LIKE 'deleted.%'",
    ).all();
    if (gone.length)
      this.tx(() => gone.forEach((r) => this.removePlayer(str(r, "player_id"))));
  }
  get version(): number {
    return this.#version;
  }
  private forget(): void {
    this.#version++;
    this.#memberships.clear();
  }
  private sql(text: string): StatementSync {
    let statement = this.#statements.get(text);
    if (!statement) this.#statements.set(text, (statement = this.db.prepare(text)));
    return statement;
  }
  membership(playerId: string): Membership | undefined {
    const known = this.#memberships.get(playerId);
    if (known !== undefined) return known ?? undefined;
    const found = this.readMembership(playerId);
    if (this.#memberships.size >= REMEMBERED) this.#memberships.clear();
    this.#memberships.set(playerId, found ?? null);
    return found;
  }
  private readMembership(playerId: string): Membership | undefined {
    const r = this.sql("SELECT guild_id,role FROM guild_members WHERE player_id=?")
      .get(playerId);
    return r && { id: str(r, "guild_id"), role: str(r, "role") as GuildRole };
  }
  guild(id: string): GuildIdentity | undefined {
    const r = this.sql("SELECT * FROM guilds WHERE id=?").get(id);
    return r && identity(r);
  }
  ranking(): GuildIdentity[] {
    return this.sql(
        "SELECT * FROM guilds ORDER BY total_exp DESC,name_key ASC LIMIT 20",
      )
      .all()
      .map(identity);
  }
  members(id: string): GuildMember[] {
    return this.sql(
        "SELECT m.player_id,m.role,p.name,p.level,p.updated_at FROM guild_members m JOIN players p USING(player_id) WHERE m.guild_id=? ORDER BY CASE m.role WHEN 'leader' THEN 0 WHEN 'officer' THEN 1 ELSE 2 END,m.joined_at,p.name",
      )
      .all(id)
      .map((r) => ({
        playerId: str(r, "player_id"),
        name: str(r, "name"),
        level: num(r, "level"),
        role: str(r, "role") as GuildRole,
        lastSeenAt: num(r, "updated_at"),
        online: false,
      }));
  }
  invites(playerId: string, now: number): GuildInvite[] {
    return this.sql(
        "SELECT g.id,g.name,g.emblem,g.color,p.name AS from_name,i.expires_at FROM guild_invites i JOIN guilds g ON g.id=i.guild_id JOIN players p ON p.player_id=i.from_id WHERE i.player_id=? AND i.expires_at>? ORDER BY i.expires_at",
      )
      .all(playerId, now)
      .map((r) => ({
        guildId: str(r, "id"),
        name: str(r, "name"),
        emblem: str(r, "emblem"),
        color: str(r, "color"),
        fromName: str(r, "from_name"),
        expiresAt: num(r, "expires_at"),
      }));
  }
  quest(id: string, now: number) {
    const r = this.sql(
        "SELECT level,quest_day,quest_count,quest_goal FROM guilds WHERE id=?",
      )
      .get(id);
    if (!r) return undefined;
    const day = guildDay(now),
      same = day === r.quest_day,
      hunt = this.#hunts.get(id);
    return {
      day,
      count: hunt?.day === day ? hunt.count : same ? num(r, "quest_count") : 0,
      goal: same ? num(r, "quest_goal") : guildQuestGoal(num(r, "level")),
      exp: guildQuestExp,
    };
  }
  create(
    playerId: string,
    input: {
      name: unknown;
      description: unknown;
      emblem: unknown;
      color: unknown;
    },
    now: number,
  ): GuildResult {
    const problem = guildNameProblem(input.name);
    if (problem) return fail(problem === "taken" ? "name-taken" : `name-${problem}`);
    const wording = guildDescriptionProblem(input.description);
    if (wording) return fail(`text-${wording}`);
    if (
      !(GUILD_EMBLEMS as readonly unknown[]).includes(input.emblem) ||
      !(GUILD_COLORS as readonly unknown[]).includes(input.color)
    )
      return fail("bad-input");
    const name = guildName(String(input.name)),
      key = guildNameKey(name);
    return this.tx(() => {
      if (this.membership(playerId)) return fail("already-member");
      if (this.sql("SELECT 1 FROM guilds WHERE name_key=?").get(key))
        return fail("name-taken");
      const id = randomUUID();
      this.sql(
          "INSERT INTO guilds(id,name,name_key,description,emblem,color,quest_day,quest_goal) VALUES(?,?,?,?,?,?,?,?)",
        )
        .run(
          id,
          name,
          key,
          guildDescription(String(input.description)),
          String(input.emblem),
          String(input.color),
          guildDay(now),
          guildQuestGoal(1),
        );
      this.sql("INSERT INTO guild_members VALUES(?,?,?,?)")
        .run(playerId, id, "leader", now);
      this.sql("DELETE FROM guild_invites WHERE player_id=?")
        .run(playerId);
      return ok();
    });
  }
  invite(playerId: string, targetId: string, now: number): GuildResult {
    return this.tx(() => {
      const actor = this.membership(playerId),
        g = actor && this.guild(actor.id);
      if (!actor || !g || actor.role === "member") return fail("no-permission");
      if (this.membership(targetId)) return fail("already-member");
      if (this.members(g.id).length >= guildCapacity(g.level))
        return fail("full");
      this.sql("DELETE FROM guild_invites WHERE expires_at<=?").run(now);
      this.sql(
          "INSERT INTO guild_invites VALUES(?,?,?,?) ON CONFLICT(guild_id,player_id) DO UPDATE SET from_id=excluded.from_id,expires_at=excluded.expires_at",
        )
        .run(g.id, targetId, playerId, now + GUILD_INVITE_MS);
      return ok();
    });
  }
  answer(
    playerId: string,
    guildId: string,
    accept: boolean,
    now: number,
  ): GuildResult {
    return this.tx(() => {
      const invite = this.sql(
          "SELECT from_id FROM guild_invites WHERE guild_id=? AND player_id=? AND expires_at>?",
        )
        .get(guildId, playerId, now);
      if (!invite) return fail("expired");
      const from = this.membership(str(invite, "from_id"));
      if (!from || from.id !== guildId || from.role === "member")
        return fail("expired");
      if (!accept) {
        this.sql("DELETE FROM guild_invites WHERE guild_id=? AND player_id=?")
          .run(guildId, playerId);
        return ok();
      }
      if (this.membership(playerId)) return fail("already-member");
      const guild = this.guild(guildId);
      if (!guild || this.members(guildId).length >= guildCapacity(guild.level))
        return fail("full");
      this.sql("INSERT INTO guild_members VALUES(?,?,?,?)")
        .run(playerId, guildId, "member", now);
      this.sql("DELETE FROM guild_invites WHERE player_id=?")
        .run(playerId);
      return ok();
    });
  }
  manage(
    actorId: string,
    targetId: string,
    action: "role" | "transfer" | "kick",
    role?: "officer" | "member",
  ): GuildResult {
    return this.tx(() => {
      const a = this.membership(actorId),
        b = this.membership(targetId);
      if (
        !a ||
        !b ||
        a.id !== b.id ||
        actorId === targetId ||
        a.role !== "leader"
      )
        return fail("no-permission");
      if (action === "kick") this.removePlayer(targetId);
      else if (action === "transfer") {
        this.sql("UPDATE guild_members SET role='officer' WHERE player_id=?")
          .run(actorId);
        this.sql("UPDATE guild_members SET role='leader' WHERE player_id=?")
          .run(targetId);
      } else if (role === "officer" || role === "member")
        this.sql("UPDATE guild_members SET role=? WHERE player_id=?")
          .run(role, targetId);
      else return fail("bad-input");
      return ok();
    });
  }
  roles(
    playerId: string,
    officerName: unknown,
    memberName: unknown,
  ): GuildResult {
    const problem = guildRankProblem(officerName) ?? guildRankProblem(memberName);
    if (problem) return fail(`name-${problem}`);
    const officer = guildName(String(officerName)),
      member = guildName(String(memberName));
    if (officer === member) return fail("bad-input");
    return this.tx(() => {
      const m = this.membership(playerId);
      if (!m || m.role !== "leader") return fail("no-permission");
      this.sql("UPDATE guilds SET officer_name=?,member_name=? WHERE id=?")
        .run(officer, member, m.id);
      return ok();
    });
  }
  leave(playerId: string): GuildResult {
    return this.tx(() => {
      if (!this.membership(playerId)) return fail("no-guild");
      this.removePlayer(playerId);
      return ok();
    });
  }
  /** Must execute within the caller's transaction, including character deletion. */
  removePlayer(playerId: string): void {
    // Straight from the file: the caller's transaction may have changed it, or may still be rolled back.
    const m = this.readMembership(playerId);
    this.forget();
    this.sql("DELETE FROM guild_invites WHERE player_id=? OR from_id=?")
      .run(playerId, playerId);
    if (!m) return;
    this.sql("DELETE FROM guild_members WHERE player_id=?")
      .run(playerId);
    if (m.role !== "leader") return;
    const next = this.sql(
        "SELECT player_id FROM guild_members WHERE guild_id=? ORDER BY CASE role WHEN 'officer' THEN 0 ELSE 1 END,joined_at,player_id LIMIT 1",
      )
      .get(m.id);
    if (next)
      this.sql("UPDATE guild_members SET role='leader' WHERE player_id=?")
        .run(str(next, "player_id"));
    else this.sql("DELETE FROM guilds WHERE id=?").run(m.id);
  }
  /** One monster killed by this player, counted once per `killId`. False = no guild, counted before, or hunt done. */
  recordKill(playerId: string, killId: string, now: number): boolean {
    const m = this.membership(playerId);
    if (!m) return false;
    const day = guildDay(now);
    let hunt = this.#hunts.get(m.id);
    if (hunt?.day !== day) {
      if (hunt?.unsaved) this.saveHunt(m.id, hunt);
      const q = this.quest(m.id, now);
      if (!q) return false;
      hunt = { day, count: q.count, goal: q.goal, unsaved: 0, kills: new Set() };
      this.#hunts.set(m.id, hunt);
    }
    if (hunt.count >= hunt.goal || hunt.kills.has(killId)) return false;
    hunt.kills.add(killId);
    hunt.count++;
    hunt.unsaved++;
    if (hunt.count >= hunt.goal) this.saveHunt(m.id, hunt);
    return true;
  }
  /** Writes the kills counted since the last call. */
  flush(): void {
    for (const [id, hunt] of this.#hunts) if (hunt.unsaved) this.saveHunt(id, hunt);
  }
  /** Rewards from what the file says, so saving the same hunt again never pays twice. */
  private saveHunt(id: string, hunt: Hunt): void {
    const done = hunt.count >= hunt.goal;
    const found = (done ? this.tx : this.lazyTx)(() => {
      const row = this.sql("SELECT quest_day,quest_count FROM guilds WHERE id=?").get(id),
        g = this.guild(id);
      if (!row || !g) return false;
      const paid = row.quest_day === hunt.day && num(row, "quest_count") >= hunt.goal;
      let { level, exp, totalExp } = g;
      if (done && !paid) {
        totalExp += guildQuestExp;
        exp += guildQuestExp;
        while (level < GUILD_CAP && exp >= guildRequiredExp(level)) {
          exp -= guildRequiredExp(level);
          level++;
        }
        if (level >= GUILD_CAP) exp = 0;
      }
      this.sql(
        "UPDATE guilds SET quest_day=?,quest_count=?,quest_goal=?,level=?,exp=?,total_exp=? WHERE id=?",
      ).run(hunt.day, hunt.count, hunt.goal, level, exp, totalExp, id);
      return true;
    });
    hunt.unsaved = 0;
    if (!found) this.#hunts.delete(id);
  }
}
