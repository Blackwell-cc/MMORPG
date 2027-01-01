// (G11.127 เจ้าของสั่ง 1 ม.ค. 2027) A guild whose name is not allowed: nobody sees the name, and its leader has to give it a new one.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { DatabaseSync } from "node:sqlite";
import { GUILD_NAME_WAITING } from "@upclass/shared/guild.ts";
import { forgetWord, teachWord } from "../../src/naming/name-memory.ts";
import { memorySaves } from "../persistence/temp-save.ts";

const NOW = Date.UTC(2027, 0, 1, 13);
const draft = { name: "ใบไม้พเนจร", description: "", emblem: "leaf", color: "#23574a" };

async function world(t: Parameters<typeof memorySaves>[0]) {
  const s = memorySaves(t), id: Record<string, string> = {};
  for (const name of ["Aster", "Mira", "Theo"]) id[name] = (await s.save.loadOrCreatePlayer(`key-${name}`, name)).playerId;
  const guilds = s.guilds!;
  assert.equal(guilds.create(id.Aster!, draft, NOW).ok, true);
  const guild = guilds.membership(id.Aster!)!.id;
  guilds.invite(id.Aster!, id.Mira!, NOW);
  assert.equal(guilds.answer(id.Mira!, guild, true, NOW).ok, true);
  const { db } = guilds as unknown as { db: DatabaseSync };
  return { guilds, guild, db, aster: id.Aster!, mira: id.Mira!, theo: id.Theo! };
}

test("G11.127 a name that is not allowed is hidden everywhere, and only the leader can settle it, for free", async (t) => {
  const { guilds, guild, db, aster, mira, theo } = await world(t);
  assert.equal(guilds.guild(guild)!.mustRename, undefined);
  assert.deepEqual(guilds.rename(aster, "สายลม"), { ok: false, reason: "name-settled" }, "a good name is not changed here");

  // An old guild, made before the name rules knew the word.
  db.prepare("UPDATE guilds SET name='เกมกากมาก',name_key='x',level=3,exp=40 WHERE id=?").run(guild);
  guilds.invite(aster, theo, NOW);
  const seen = [guilds.guild(guild)!, guilds.summary(guild)!, guilds.ranking()[0]!];
  for (const g of seen) assert.deepEqual([g.name, g.mustRename], [GUILD_NAME_WAITING, true]);
  assert.equal(guilds.invites(theo, NOW)[0]!.name, GUILD_NAME_WAITING);
  assert.equal(guilds.recruitment.directory({ query: "", page: 1 }).guilds[0]!.name, GUILD_NAME_WAITING);
  assert.equal(JSON.stringify([seen, guilds.invites(theo, NOW), guilds.recruitment.directory({ query: "", page: 1 })]).includes("กาก"), false);

  assert.deepEqual(guilds.rename(mira, "สายลม"), { ok: false, reason: "no-permission" });
  assert.deepEqual(guilds.rename(theo, "สายลม"), { ok: false, reason: "no-permission" });
  for (const [name, reason] of [["เกมห่วย", "name-not-allowed"], [GUILD_NAME_WAITING, "name-not-allowed"], ["", "name-empty"], [7, "bad-input"]] as const)
    assert.deepEqual(guilds.rename(aster, name), { ok: false, reason }, String(name));
  assert.equal(guilds.guild(guild)!.mustRename, true);

  const before = guilds.version;
  assert.deepEqual(guilds.rename(aster, "  สายลม  เหนือ "), { ok: true });
  assert.ok(guilds.version > before, "windows and name tags are told");
  const now = guilds.guild(guild)!;
  assert.deepEqual([now.name, now.mustRename, now.level, now.exp, guilds.members(guild).length], ["สายลม เหนือ", undefined, 3, 40, 2]);
  assert.deepEqual(guilds.rename(aster, "สายลม เหนือ"), { ok: true }, "the same answer again");
  assert.deepEqual(guilds.rename(aster, "อีกชื่อ"), { ok: false, reason: "name-settled" });
});

test("G11.127 no two guilds share the new name, and nobody can be called what a hidden name is shown as", async (t) => {
  const { guilds, guild, db, aster, theo } = await world(t);
  assert.deepEqual(guilds.create(theo, { ...draft, name: GUILD_NAME_WAITING }, NOW), { ok: false, reason: "name-not-allowed" });
  assert.equal(guilds.create(theo, { ...draft, name: "Moonlit" }, NOW).ok, true);
  db.prepare("UPDATE guilds SET name='เกมกากมาก',name_key='x' WHERE id=?").run(guild);
  assert.deepEqual(guilds.rename(aster, "moonlit"), { ok: false, reason: "name-taken" });
  assert.equal(guilds.rename(aster, "Sunlit").ok, true);
});

test("G11.127 a word taught while the game runs hides the name at once, and forgetting it brings the name back", async (t) => {
  const { guilds, guild, db, aster } = await world(t);
  assert.equal(guilds.guild(guild)!.name, draft.name);
  const before = guilds.version;
  teachWord(db, "ใบไม้พเนจร", "any");
  guilds.readWords();
  assert.ok(guilds.version > before);
  assert.equal(guilds.guild(guild)!.name, GUILD_NAME_WAITING);
  assert.deepEqual(guilds.rename(aster, "ใบไม้พเนจร"), { ok: false, reason: "name-not-allowed" });
  forgetWord(db, "ใบไม้พเนจร");
  guilds.readWords();
  assert.deepEqual([guilds.guild(guild)!.name, guilds.guild(guild)!.mustRename], [draft.name, undefined]);
  const quiet = guilds.version;
  guilds.readWords();
  assert.equal(guilds.version, quiet, "nothing taught = nothing read again");
});
