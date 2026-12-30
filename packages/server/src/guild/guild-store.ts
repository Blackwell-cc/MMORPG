import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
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
const validName = (s: unknown, min: number, max: number): s is string =>
  typeof s === "string" &&
  s.trim().length >= min &&
  s.trim().length <= max &&
  /^[\p{L}\p{M}\p{N} _-]+$/u.test(s.trim());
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

export class GuildStore {
  constructor(
    private db: DatabaseSync,
    private tx: <T>(fn: () => T) => T,
  ) {}
  membership(playerId: string): { id: string; role: GuildRole } | undefined {
    const r = this.db
      .prepare("SELECT guild_id,role FROM guild_members WHERE player_id=?")
      .get(playerId);
    return r && { id: str(r, "guild_id"), role: str(r, "role") as GuildRole };
  }
  guild(id: string): GuildIdentity | undefined {
    const r = this.db.prepare("SELECT * FROM guilds WHERE id=?").get(id);
    return r && identity(r);
  }
  ranking(): GuildIdentity[] {
    return this.db
      .prepare(
        "SELECT * FROM guilds ORDER BY total_exp DESC,name_key ASC LIMIT 20",
      )
      .all()
      .map(identity);
  }
  members(id: string): GuildMember[] {
    return this.db
      .prepare(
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
    return this.db
      .prepare(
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
    const r = this.db
      .prepare(
        "SELECT level,quest_day,quest_count,quest_goal FROM guilds WHERE id=?",
      )
      .get(id);
    if (!r) return undefined;
    const day = guildDay(now),
      same = day === r.quest_day;
    return {
      day,
      count: same ? num(r, "quest_count") : 0,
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
    if (
      !validName(input.name, 2, 20) ||
      typeof input.description !== "string" ||
      input.description.length > 160 ||
      !(GUILD_EMBLEMS as readonly unknown[]).includes(input.emblem) ||
      !(GUILD_COLORS as readonly unknown[]).includes(input.color)
    )
      return fail("bad-input");
    const name = input.name.trim().normalize("NFC"),
      key = name.toLocaleLowerCase();
    return this.tx(() => {
      if (this.membership(playerId)) return fail("already-member");
      if (this.db.prepare("SELECT 1 FROM guilds WHERE name_key=?").get(key))
        return fail("name-taken");
      const id = randomUUID();
      this.db
        .prepare(
          "INSERT INTO guilds(id,name,name_key,description,emblem,color,quest_day,quest_goal) VALUES(?,?,?,?,?,?,?,?)",
        )
        .run(
          id,
          name,
          key,
          String(input.description).trim(),
          String(input.emblem),
          String(input.color),
          guildDay(now),
          guildQuestGoal(1),
        );
      this.db
        .prepare("INSERT INTO guild_members VALUES(?,?,?,?)")
        .run(playerId, id, "leader", now);
      this.db
        .prepare("DELETE FROM guild_invites WHERE player_id=?")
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
      this.db.prepare("DELETE FROM guild_invites WHERE expires_at<=?").run(now);
      this.db
        .prepare(
          "INSERT INTO guild_invites VALUES(?,?,?,?) ON CONFLICT(guild_id,player_id) DO NOTHING",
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
      const invite = this.db
        .prepare(
          "SELECT from_id FROM guild_invites WHERE guild_id=? AND player_id=? AND expires_at>?",
        )
        .get(guildId, playerId, now);
      if (!invite) return fail("expired");
      const from = this.membership(str(invite, "from_id"));
      if (!from || from.id !== guildId || from.role === "member")
        return fail("expired");
      if (!accept) {
        this.db
          .prepare("DELETE FROM guild_invites WHERE guild_id=? AND player_id=?")
          .run(guildId, playerId);
        return ok();
      }
      if (this.membership(playerId)) return fail("already-member");
      const guild = this.guild(guildId);
      if (!guild || this.members(guildId).length >= guildCapacity(guild.level))
        return fail("full");
      this.db
        .prepare("INSERT INTO guild_members VALUES(?,?,?,?)")
        .run(playerId, guildId, "member", now);
      this.db
        .prepare("DELETE FROM guild_invites WHERE player_id=?")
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
        this.db
          .prepare("UPDATE guild_members SET role='officer' WHERE player_id=?")
          .run(actorId);
        this.db
          .prepare("UPDATE guild_members SET role='leader' WHERE player_id=?")
          .run(targetId);
      } else if (role === "officer" || role === "member")
        this.db
          .prepare("UPDATE guild_members SET role=? WHERE player_id=?")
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
    if (
      !validName(officerName, 1, 15) ||
      !validName(memberName, 1, 15) ||
      officerName.trim() === memberName.trim()
    )
      return fail("bad-input");
    return this.tx(() => {
      const m = this.membership(playerId);
      if (!m || m.role !== "leader") return fail("no-permission");
      this.db
        .prepare("UPDATE guilds SET officer_name=?,member_name=? WHERE id=?")
        .run(officerName.trim(), memberName.trim(), m.id);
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
    const m = this.membership(playerId);
    this.db
      .prepare("DELETE FROM guild_invites WHERE player_id=? OR from_id=?")
      .run(playerId, playerId);
    if (!m) return;
    this.db
      .prepare("DELETE FROM guild_members WHERE player_id=?")
      .run(playerId);
    if (m.role !== "leader") return;
    const next = this.db
      .prepare(
        "SELECT player_id FROM guild_members WHERE guild_id=? ORDER BY CASE role WHEN 'officer' THEN 0 ELSE 1 END,joined_at,player_id LIMIT 1",
      )
      .get(m.id);
    if (next)
      this.db
        .prepare("UPDATE guild_members SET role='leader' WHERE player_id=?")
        .run(str(next, "player_id"));
    else this.db.prepare("DELETE FROM guilds WHERE id=?").run(m.id);
  }
  recordKill(playerId: string, killId: string, now: number): boolean {
    const m = this.membership(playerId);
    if (!m) return false;
    return this.tx(() => {
      const q = this.quest(m.id, now),
        g = this.guild(m.id);
      if (!q || !g || q.count >= q.goal) return false;
      const stored = this.db
        .prepare("SELECT quest_day FROM guilds WHERE id=?")
        .get(m.id);
      if (stored?.quest_day !== q.day) {
        this.db
          .prepare("DELETE FROM guild_kill_receipts WHERE guild_id=?")
          .run(m.id);
        this.db
          .prepare(
            "UPDATE guilds SET quest_day=?,quest_count=0,quest_goal=? WHERE id=?",
          )
          .run(q.day, q.goal, m.id);
      }
      if (
        !this.db
          .prepare("INSERT OR IGNORE INTO guild_kill_receipts VALUES(?,?)")
          .run(m.id, killId).changes
      )
        return false;
      const count = q.count + 1;
      let { level, exp, totalExp } = g;
      if (count === q.goal) {
        totalExp += q.exp;
        exp += q.exp;
        while (level < GUILD_CAP && exp >= guildRequiredExp(level)) {
          exp -= guildRequiredExp(level);
          level++;
        }
        if (level >= GUILD_CAP) exp = 0;
      }
      this.db
        .prepare(
          "UPDATE guilds SET quest_count=?,level=?,exp=?,total_exp=? WHERE id=?",
        )
        .run(count, level, exp, totalExp, m.id);
      return true;
    });
  }
}
