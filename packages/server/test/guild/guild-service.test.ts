// (G11.7 review, 30 Dec 2026) Guild messages from the players' side: who may do what, forged and repeated messages,
// names, what is sent while hunting, and guild chat staying inside the guild.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { DatabaseSync } from "node:sqlite";
import { S2C, type ChatEvent, type ChatResult } from "@upclass/shared";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { GUILD_NAME_WAITING, GUILD_NOTICE, GUILD_PROGRESS, GUILD_RESULT, GUILD_STATE, type GuildProgress, type GuildQuests, type GuildResult, type GuildSnapshot } from "@upclass/shared/guild.ts";
import { ChatService } from "../../src/chat/chat-service.ts";
import { addGuildRoom, guildIdOf, guildKill, guildmateBeside, handleGuildAction, pumpGuilds, removeGuildRoom } from "../../src/guild/guild-service.ts";
import { teachWord } from "../../src/naming/name-memory.ts";
import type { PartyRoomLink, SeatView } from "../../src/party/party-service.ts";
import { setServices } from "../../src/services.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { cardOf, kill, take } from "./kills.ts";

const LOOK = { description: "", emblem: "leaf", color: "#23574a" };

async function world(t: TestContext, names: string[]) {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 11, 30, 10) });
  /** Also lets the per-character limit (12 in 10 s) run out. */
  const later = (ms = 11_000) => t.mock.timers.tick(ms);
  const services = memorySaves(t);
  setServices(services);
  const seats: SeatView[] = [];
  const sent: { to: string; type: string; payload: any }[] = [];
  const ids: Record<string, string> = {};
  let mapId = "meadow-01";
  const town = () => void (mapId = "town-01");
  const room: PartyRoomLink = {
    roomId: `room-${Math.random()}`,
    mapId: () => mapId,
    seats: () => seats,
    mp: () => undefined,
    send: (to, type, payload) => void sent.push({ to, type, payload: structuredClone(payload) }),
  };
  for (const name of names) {
    ids[name] = (await services.save.loadOrCreatePlayer(`key-${name}`, name)).playerId;
    seats.push({ sessionId: name, playerId: ids[name]!, name, level: 5, jobLevel: 1, hp: 1, maxHp: 1, disconnected: false, downAt: 0, x: 0, y: 0 });
  }
  addGuildRoom(room);
  t.after(() => removeGuildRoom(room));
  const last = <T>(to: string, type: string) => sent.filter((e) => e.to === to && e.type === type).at(-1)?.payload as T | undefined;
  const act = (who: string, message: unknown): GuildResult | undefined => {
    const from = sent.length;
    handleGuildAction(room, who, message);
    return sent.slice(from).find((e) => e.to === who && e.type === GUILD_RESULT)?.payload;
  };
  const state = (who: string) => last<GuildSnapshot>(who, GUILD_STATE);
  const g = services.save.guilds;
  const join = (host: string, guest: string) => {
    assert.equal(act(host, { action: "invite", name: guest })?.ok, true, `${host} invites ${guest}`);
    assert.equal(act(guest, { action: "answer", guildId: guildIdOf(ids[host]!), accept: true })?.ok, true, `${guest} joins`);
  };
  return { later, town, services, seats, sent, ids, room, act, state, last, g, join };
}

test("G11.113 directory and applications use the guild message flow, including closed-window notifications", async t => {
  const w = await world(t, ["Lead", "Apply", "Invite", "Create"]);
  assert.equal(w.act("Lead", { action: "create", name: "Leafbound", ...LOOK })?.ok, true);
  const guildId = guildIdOf(w.ids.Lead!)!;
  w.act("Apply", { action: "sync", watch: true });
  assert.equal(w.state("Apply")?.recruitment?.directory?.guilds[0]?.id, guildId);
  w.act("Apply", { action: "browse", filter: { query: "missing", page: 1 } });
  assert.equal(w.state("Apply")?.recruitment?.directory?.total, 0);
  w.act("Apply", { action: "browse", filter: { query: "Leaf", page: 1 } });
  assert.equal(w.state("Apply")?.recruitment?.directory?.total, 1);
  assert.equal(w.act("Apply", { action: "apply", guildId, message: "Ready to hunt" })?.ok, true);
  assert.equal(w.state("Lead")?.recruitment?.pendingCount, 1);
  assert.equal(w.state("Lead")?.recruitment?.incoming, undefined);
  w.act("Lead", { action: "sync", watch: true });
  assert.equal(w.state("Lead")?.recruitment?.incoming?.[0]?.message, "Ready to hunt");
  assert.equal(w.act("Lead", { action: "reviewApplication", playerId: w.ids.Apply, accept: true })?.ok, true);
  assert.equal(w.state("Apply")?.guild?.id, guildId);
  assert.equal(w.state("Lead")?.members.length, 2);
  assert.equal(w.act("Invite", { action: "apply", guildId, message: "" })?.ok, true);
  w.join("Lead", "Invite");
  assert.deepEqual(w.g.recruitment.outgoing(w.ids.Invite!), []);
  assert.equal(w.act("Create", { action: "apply", guildId, message: "" })?.ok, true);
  assert.equal(w.act("Create", { action: "create", name: "Starwatch", ...LOOK })?.ok, true);
  assert.deepEqual(w.g.recruitment.outgoing(w.ids.Create!), []);
  assert.equal(w.state("Lead")?.recruitment?.pendingCount, 0);
});

test("G11.124 the place among all guilds is right below the listed twenty too, and moves with the small message", async (t) => {
  const names = Array.from({ length: 23 }, (_, i) => `Lead${i}`), w = await world(t, names);
  for (const name of names) {
    w.later(1000);
    assert.equal(w.act(name, { action: "create", name: `Guild ${name}`, ...LOOK })?.ok, true);
  }
  w.act("Lead22", { action: "sync", watch: true });
  const s = w.state("Lead22")!;
  assert.deepEqual(s.standing, { place: 23, of: 23, points: 0 });
  assert.equal(s.ranking.length, 20);
  assert.equal(s.ranking.some((g) => g.id === s.guild!.id), false);
  const listed = w.g.ranking();
  for (const [i, g] of listed.entries()) assert.equal(w.g.standing(g.id)!.place, i + 1, "the same order as the ranking");
  w.town();
  take(w.g, w.ids.Lead22!, "hunt", Date.now());
  pumpGuilds();
  guildKill(w.ids.Lead22!, kill("one"));
  w.later(3000);
  pumpGuilds();
  assert.deepEqual(w.state("Lead22")!.standing?.place ?? 0, w.last<GuildProgress>("Lead22", GUILD_PROGRESS) ? 23 : 1);
  assert.deepEqual(w.g.standing(s.guild!.id), { place: 1, of: 23, points: 1 });
  w.act("Lead22", { action: "sync" });
  assert.equal(w.state("Lead22")!.standing, undefined, "nothing of it while the window is closed");
});

test("G11.124 G11.125 the leader saves vision and conditions at once; the level is checked for applications only", async (t) => {
  const w = await world(t, ["Lead", "Offi", "Memb", "Low", "High", "Guest"]);
  const seat = (who: string) => w.seats.find((s) => s.name === who)!;
  seat("High").level = 20;
  w.act("Lead", { action: "create", name: "Leafbound", ...LOOK });
  const guildId = guildIdOf(w.ids.Lead!)!;
  w.join("Lead", "Offi");
  w.join("Lead", "Memb");
  w.act("Lead", { action: "role", playerId: w.ids.Offi, role: "officer" });
  const page = { action: "profile", description: "ล่าด้วยกัน\nทุกเย็น", joinNote: "เล่นทุกวัน", minLevel: 20, open: true };
  const save = (who: string, over = {}) => (w.later(), w.act(who, { ...page, ...over })?.reason);
  assert.equal(w.act("Low", { action: "apply", guildId, message: "" })?.ok, true, "sent before there was a condition");

  for (const who of ["Offi", "Memb", "High"]) assert.equal(save(who), "no-permission");
  assert.equal(save("Lead", { description: "มาเลย ไอ้สัตว์" }), "text-not-allowed");
  assert.equal(save("Lead", { description: "x".repeat(301) }), "text-too-long");
  assert.equal(save("Lead", { joinNote: "มาเลย ไอ้สัตว์" }), "note-not-allowed");
  assert.equal(save("Lead", { joinNote: "x".repeat(161) }), "note-too-long");
  for (const minLevel of [0, 51, 1.5, "20", null]) assert.equal(save("Lead", { minLevel }), "bad-input");
  assert.equal(save("Lead", { open: 1 }), "bad-input");
  assert.equal(w.g.guild(guildId)!.description, "", "nothing of a refused page is saved");

  assert.equal(save("Lead"), undefined);
  assert.equal(w.g.guild(guildId)!.description, "ล่าด้วยกัน ทุกเย็น");
  const asks = (who: string) => { w.later(); w.act(who, { action: "sync", watch: true }); const r = w.state(who)!.recruitment!; return [r.joinNote, r.minLevel, r.selfLevel]; };
  assert.deepEqual(asks("Offi"), ["เล่นทุกวัน", 20, undefined]);
  assert.deepEqual(asks("Memb"), [undefined, undefined, undefined]);
  assert.deepEqual(asks("Guest"), [undefined, undefined, 5]);
  const entry = w.state("Guest")!.recruitment!.directory!.guilds[0]!;
  assert.deepEqual([entry.joinNote, entry.minLevel, entry.description], ["เล่นทุกวัน", 20, "ล่าด้วยกัน ทุกเย็น"]);

  assert.equal(w.act("Guest", { action: "apply", guildId, message: "", level: 50 })?.reason, "level-low", "the room's level counts, not the message's");
  assert.equal(w.act("High", { action: "apply", guildId, message: "" })?.ok, true, "the save still says another level");
  assert.equal(w.act("Lead", { action: "reviewApplication", playerId: w.ids.Low, accept: true })?.ok, true, "an older application is still looked at");
  w.join("Offi", "Guest");
  assert.equal(save("Lead", { open: false }), undefined);
  assert.equal(w.g.recruitment.directory({ query: "", page: 1 }).total, 0);
});

test("G11.7 only the leader promotes, hands over and removes; officers invite; members do neither", async (t) => {
  const w = await world(t, ["Lead", "Offi", "Memb", "Outs", "Next"]);
  assert.equal(w.act("Lead", { action: "create", name: "Leafbound", ...LOOK })?.ok, true);
  w.join("Lead", "Offi");
  w.join("Lead", "Memb");
  const role = (who: string) => w.g.membership(w.ids[who]!)?.role;
  assert.equal(w.act("Lead", { action: "role", playerId: w.ids.Offi, role: "officer" })?.ok, true);
  assert.equal(role("Offi"), "officer");

  for (const who of ["Offi", "Memb", "Outs"])
    for (const message of [
      { action: "kick", playerId: w.ids.Memb },
      { action: "kick", playerId: w.ids.Lead },
      { action: "transfer", playerId: w.ids[who] },
      { action: "role", playerId: w.ids[who], role: "officer" },
      // Fields the client is not asked for: who acts always comes from the seat.
      { action: "role", playerId: w.ids.Memb, role: "officer", actorId: w.ids.Lead, selfId: w.ids.Lead },
      { action: "roles", officerName: "A", memberName: "B" },
    ])
      assert.equal(w.act(who, message)?.reason, "no-permission", `${who} ${JSON.stringify(message)}`);
  w.later();
  assert.equal(w.act("Memb", { action: "invite", name: "Next" })?.reason, "no-permission");
  assert.equal(w.act("Outs", { action: "invite", name: "Next" })?.reason, "no-permission");
  assert.equal(w.act("Lead", { action: "role", playerId: w.ids.Memb, role: "leader" })?.reason, "bad-input", "no second leader");
  assert.equal(w.act("Lead", { action: "kick", playerId: w.ids.Lead })?.reason, "no-permission");
  assert.equal(w.act("Lead", { action: "kick", playerId: w.ids.Outs })?.reason, "no-permission", "someone of another guild or none");
  w.join("Offi", "Next");

  // Answering without an invitation, for someone else's invitation, or again.
  assert.equal(w.act("Outs", { action: "answer", guildId: guildIdOf(w.ids.Lead!), accept: true })?.reason, "expired");
  assert.equal(w.act("Next", { action: "answer", guildId: guildIdOf(w.ids.Lead!), accept: true })?.reason, "expired");
  assert.equal(guildIdOf(w.ids.Outs!), undefined);

  assert.equal(w.act("Lead", { action: "transfer", playerId: w.ids.Offi })?.ok, true);
  assert.equal(w.act("Lead", { action: "transfer", playerId: w.ids.Offi })?.reason, "no-permission", "pressed twice");
  assert.deepEqual([role("Lead"), role("Offi")], ["officer", "leader"]);
  assert.equal(w.act("Offi", { action: "leave" })?.ok, true);
  assert.equal(w.act("Offi", { action: "leave" })?.reason, "no-guild");
  assert.equal(role("Lead"), "leader", "the officer takes over");
});

test("G11.7 guild names follow the character rules: no swearing, staff, NPC or look-alike names; the text too", async (t) => {
  const w = await world(t, ["Lead", "Copy"]);
  const make = (who: string, name: unknown, over = {}) => (w.later(), w.act(who, { action: "create", name, ...LOOK, ...over })?.reason);
  assert.equal(make("Lead", "Fuck Yeah"), "name-not-allowed");
  assert.equal(make("Lead", "ทีมงาน UPCLASS"), "name-not-allowed");
  assert.equal(make("Lead", "Admin"), "name-not-allowed");
  assert.equal(make("Lead", "กระดานภารกิจ"), "name-taken", "an NPC");
  assert.equal(make("Lead", "Leaf\u200Bbound"), "name-bad-chars");
  assert.equal(make("Lead", "<b>Leaf</b>"), "name-bad-chars");
  assert.equal(make("Lead", "   "), "name-empty");
  assert.equal(make("Lead", "A"), "name-too-short");
  assert.equal(make("Lead", "A".repeat(17)), "name-too-long");
  for (const name of [undefined, 5, {}, ["Leaf"]]) assert.equal(make("Lead", name), "name-too-long");
  assert.equal(make("Lead", "Leafbound", { description: "มาเลย ไอ้สัตว์" }), "text-not-allowed");
  assert.equal(make("Lead", "Leafbound", { description: "x".repeat(301) }), "text-too-long");
  assert.equal(make("Lead", "Leafbound", { description: undefined }), "text-too-long");
  assert.equal(make("Lead", "Leafbound", { emblem: "../../x" }), "bad-input");
  assert.equal(make("Lead", "Leafbound", { color: "red;background:url(//x)" }), "bad-input");
  assert.equal(guildIdOf(w.ids.Lead!), undefined);
  assert.equal(make("Lead", "  Leaf   bound ", { description: "ใครยังเก็บเควสไม่ครบ\nมารวมทีมกันได้เลย\u0000" }), undefined);
  assert.equal(w.state("Lead")?.guild?.name, "Leaf bound");
  assert.equal(w.state("Lead")?.guild?.description, "ใครยังเก็บเควสไม่ครบ มารวมทีมกันได้เลย");
  assert.equal(make("Copy", "LEAF BOUND"), "name-taken");
  assert.equal(make("Copy", "Lе\u0430f bound"), "name-taken", "Cyrillic letters that look the same");
  w.later();
  assert.equal(w.act("Lead", { action: "roles", officerName: "นายกอง", memberName: "นักล่า" })?.reason, "no-permission", "a page from before G11.126 gets an answer");
});

test("G11.7 a long Thai name can be invited; junk, dropped seats and hammering change nothing", async (t) => {
  const long = "ผู้กล้าแห่งทุ่งหญ้าเขียว";
  assert.ok(long.length > 20);
  const w = await world(t, ["Lead", long, "Gone"]);
  for (const junk of [undefined, null, 5, "create", [], {}, { action: "delete" }, { action: "answer", guildId: 5, accept: "yes" }, { action: "role", playerId: {}, role: "officer" }, { action: "__proto__" }]) {
    w.later();
    assert.equal(w.act("Lead", junk)?.reason, "bad-input", JSON.stringify(junk));
  }
  w.act("Lead", { action: "create", name: "Leafbound", ...LOOK });
  w.join("Lead", long);
  assert.equal(w.act("nobody", { action: "leave" })?.reason, "unavailable");
  const gone = w.seats.find((s) => s.name === "Gone")!;
  gone.disconnected = true;
  assert.equal(w.act("Gone", { action: "create", name: "Ghosts", ...LOOK })?.reason, "unavailable");
  assert.equal(w.act("Lead", { action: "invite", name: "Gone" })?.reason, "not-online");
  gone.disconnected = false;
  w.later();
  const answers = Array.from({ length: 40 }, () => w.act("Lead", { action: "invite", name: "Gone" })?.reason ?? "ok");
  assert.equal(answers.filter((r) => r === "ok").length, 12);
  assert.equal(answers.filter((r) => r === "rate-limited").length, 28);
  assert.equal(w.g.invites(w.ids.Gone!, Date.now()).length, 1, "one invitation however often it is pressed");
});

test("G11.7 hunting sends nothing to closed windows and only the small progress message to open ones", async (t) => {
  const w = await world(t, ["Lead", "Memb", "Outs"]);
  w.act("Lead", { action: "create", name: "Leafbound", ...LOOK });
  w.join("Lead", "Memb");
  pumpGuilds();
  assert.equal(w.state("Outs")?.guild, undefined, "everyone hears once whether they have a guild");
  w.sent.length = 0;
  pumpGuilds();
  assert.equal(w.sent.length, 0);

  const goal = take(w.g, w.ids.Lead!, "hunt", Date.now()).goal;
  pumpGuilds();
  w.sent.length = 0;
  let n = 0;
  const hunt = (times: number) => { for (let i = 0; i < times; i++) guildKill(w.ids.Memb!, kill(`k${n++}`)); };
  const count = (v?: { quests?: GuildQuests }) => v?.quests?.cards.find((c) => c.state !== "offered")?.count;
  hunt(5);
  pumpGuilds();
  assert.equal(w.sent.length, 0, "nobody has the window open");
  w.act("Memb", { action: "sync" });
  assert.equal(w.state("Memb")?.help, undefined, "(G11.106) points only go to an open window");

  w.act("Lead", { action: "sync", watch: true });
  assert.equal(count(w.state("Lead")), 5);
  assert.equal(w.state("Lead")?.ranking.length, 1);
  w.sent.length = 0;
  hunt(400);
  assert.equal(w.sent.length, 0, "a kill sends nothing by itself");
  pumpGuilds();
  pumpGuilds();
  assert.deepEqual(w.sent.map((e) => [e.to, e.type]), [["Lead", GUILD_PROGRESS]]);
  assert.equal(count(w.sent[0]!.payload as GuildProgress), 405);
  assert.deepEqual((w.sent[0]!.payload as GuildProgress).help, { [w.ids.Memb!]: [405, 405] }, "(G11.106) the points come the same way");
  assert.deepEqual((w.sent[0]!.payload as GuildProgress).rankPoints, [405], "(G11.111) and those of the ranking");
  assert.ok(JSON.stringify(w.sent[0]!.payload).length < 1800, "small: six cards and no members or ranking");

  w.sent.length = 0;
  hunt(goal - 405);
  pumpGuilds();
  assert.deepEqual(w.sent.map((e) => [e.to, e.type]), [["Lead", GUILD_STATE]], "finished: the ranking changed as well");
  assert.deepEqual([w.state("Lead")?.guild?.level, w.state("Lead")?.guild?.exp, w.state("Lead")?.ranking[0]?.totalExp], [1, 100, 100]);

  w.sent.length = 0;
  w.act("Lead", { action: "unwatch" });
  take(w.g, w.ids.Lead!, "map", Date.now());
  pumpGuilds();
  w.sent.length = 0;
  w.seats.find((s) => s.name === "Memb")!.level = 6;
  hunt(3);
  pumpGuilds();
  assert.equal(w.sent.length, 0, "closed again");
});

test("G11.111 other guilds' points come with the small message; one guild passing another sends the block in the new order", async (t) => {
  const w = await world(t, ["Lead", "Outs"]);
  w.act("Lead", { action: "create", name: "Leafbound", ...LOOK });
  w.act("Outs", { action: "create", name: "Moonbound", ...LOOK });
  for (const who of ["Lead", "Outs"]) take(w.g, w.ids[who]!, "hunt", Date.now());
  let n = 0;
  const hunt = (who: string, times: number) => { for (let i = 0; i < times; i++) guildKill(w.ids[who]!, kill(`r${n++}`)); };
  const order = () => w.state("Lead")!.ranking.map((r) => [r.name, r.points, r.members]);
  hunt("Lead", 10);
  hunt("Outs", 4);
  pumpGuilds();
  w.act("Lead", { action: "sync", watch: true });
  assert.deepEqual(order(), [["Leafbound", 10, 1], ["Moonbound", 4, 1]]);
  w.sent.length = 0;
  hunt("Outs", 3);
  pumpGuilds();
  assert.deepEqual(w.sent.map((e) => [e.to, e.type, e.payload.rankPoints]), [["Lead", GUILD_PROGRESS, [10, 7]]]);
  w.sent.length = 0;
  hunt("Outs", 5);
  pumpGuilds();
  assert.deepEqual(w.sent.map((e) => [e.to, e.type]), [["Lead", GUILD_STATE]]);
  assert.deepEqual(order(), [["Moonbound", 12, 1], ["Leafbound", 10, 1]]);
});

test("G11.87 G11.107 a card is taken at the town board only, by leader or officer, once; the whole guild hears who took it", async (t) => {
  const w = await world(t, ["Lead", "Memb", "Outs"]);
  w.act("Lead", { action: "create", name: "Leafbound", ...LOOK });
  w.join("Lead", "Memb");
  const gid = guildIdOf(w.ids.Lead!)!,
    now = () => cardOf(w.g, gid, "hunt", Date.now()),
    id = now().id,
    seat = w.seats.find((s) => s.name === "Memb")!,
    board = NPC_BY_ID.get("quest-board")!;
  guildKill(w.ids.Memb!, kill("before"));
  assert.equal(now().count, 0, "a card nobody took counts nothing");
  assert.equal(w.act("Memb", { action: "takeQuest", id })?.reason, "too-far", "another map");
  w.town();
  assert.equal(w.act("Memb", { action: "takeQuest", id })?.reason, "too-far", "the far end of the town");
  for (const s of w.seats) Object.assign(s, { x: board.x + 100, y: board.y });
  assert.equal(w.act("Outs", { action: "takeQuest", id })?.reason, "no-guild");
  for (const junk of [undefined, 5, {}, "x".repeat(101)]) assert.equal(w.act("Memb", { action: "takeQuest", id: junk })?.reason, "bad-input");
  assert.equal(w.act("Memb", { action: "takeQuest", id })?.reason, "no-permission", "a plain member");
  assert.equal(now().state, "offered");
  w.later();
  assert.equal(w.act("Lead", { action: "role", playerId: w.ids.Memb, role: "officer" })?.ok, true);
  assert.equal(w.act("Memb", { action: "takeQuest", id: id.replace("1200", "1") })?.reason, "card-gone", "a goal of one's own");
  w.sent.length = 0;
  assert.equal(w.act("Memb", { action: "takeQuest", id })?.ok, true);
  assert.deepEqual(w.sent.filter((e) => e.type === GUILD_NOTICE).map((e) => [e.to, e.payload.by, e.payload.card.kind]).sort(), [["Lead", "Memb", "hunt"], ["Memb", "Memb", "hunt"]]);
  w.sent.length = 0;
  assert.equal(w.act("Lead", { action: "takeQuest", id })?.reason, "card-taken");
  assert.equal(w.act("Memb", { action: "takeQuest", id })?.reason, "card-taken", "pressed twice");
  assert.equal(w.sent.filter((e) => e.type === GUILD_NOTICE).length, 0);
  guildKill(w.ids.Lead!, kill("one"));
  guildKill(w.ids.Outs!, kill("two"));
  assert.deepEqual([now().state, now().takenBy, now().count], ["active", "Memb", 1]);

  w.act("Lead", { action: "role", playerId: w.ids.Memb, role: "member" });
  assert.equal(w.act("Memb", { action: "dropQuest", id })?.reason, "no-permission");
  Object.assign(seat, { x: 0, y: 0 });
  w.act("Lead", { action: "role", playerId: w.ids.Memb, role: "officer" });
  assert.equal(w.act("Memb", { action: "dropQuest", id })?.reason, "too-far");
  Object.assign(seat, { x: board.x, y: board.y });
  w.later();
  assert.equal(w.act("Memb", { action: "dropQuest", id })?.ok, true);
  assert.equal(w.act("Memb", { action: "dropQuest", id })?.reason, "card-gone");
  assert.deepEqual([now().state, now().count], ["offered", 0]);
  w.act("Lead", { action: "kick", playerId: w.ids.Memb });
  assert.equal(w.act("Memb", { action: "takeQuest", id })?.reason, "no-guild", "removed members take nothing");
});

test("G11.79 hunting together means a party with someone of the same guild on the same map", async (t) => {
  const w = await world(t, ["Lead", "Memb", "Outs"]);
  w.act("Lead", { action: "create", name: "Leafbound", ...LOOK });
  w.join("Lead", "Memb");
  const { Lead, Memb, Outs } = w.ids as Record<string, string>;
  const party = new Map([[Lead, "p"], [Outs, "p"]]);
  const beside = (here: string[]) => guildmateBeside(Lead!, here, (id) => party.get(id));
  assert.equal(beside([Lead!, Memb!, Outs!]), false, "the guildmate is not in the party");
  party.set(Memb, "p");
  assert.equal(beside([Lead!, Outs!]), false, "or is on another map");
  assert.equal(beside([Lead!, Memb!, Outs!]), true);
  party.clear();
  assert.equal(beside([Lead!, Memb!]), false, "no party at all");
});

test("G11.7 an invitation reaches a closed window at once and disappears by itself after five minutes", async (t) => {
  const w = await world(t, ["Lead", "Memb"]);
  w.act("Lead", { action: "create", name: "Leafbound", ...LOOK });
  w.act("Lead", { action: "invite", name: "Memb" });
  assert.equal(w.state("Memb")?.invites.length, 1);
  w.sent.length = 0;
  w.later(4 * 60_000);
  pumpGuilds();
  assert.equal(w.sent.length, 0);
  w.later(61_000);
  pumpGuilds();
  assert.equal(w.state("Memb")?.invites.length, 0);
  assert.equal(w.act("Memb", { action: "answer", guildId: guildIdOf(w.ids.Lead!), accept: true })?.reason, "expired");
});

test("G11.7 guild chat reaches members only: not outsiders, forged ids, removed members or a repeated old request", async (t) => {
  const w = await world(t, ["Lead", "Memb", "Outs", "Riva"]);
  const chat = new ChatService();
  chat.addRoom({ roomId: w.room.roomId, seats: () => w.seats, send: w.room.send } as never);
  w.act("Lead", { action: "create", name: "Leafbound", ...LOOK });
  w.act("Riva", { action: "create", name: "Rivals", ...LOOK });
  w.join("Lead", "Memb");
  const id = guildIdOf(w.ids.Lead!)!;
  let n = 0;
  const say = async (who: string, message: Record<string, unknown>, requestId = `request-${++n}`) => {
    w.later();
    w.sent.length = 0;
    await chat.handleSend({ roomId: w.room.roomId, seats: () => w.seats, send: w.room.send } as never, who, { requestId, text: "secret", ...message });
    return {
      heard: w.sent.filter((e) => e.type === S2C.chat && (e.payload as ChatEvent).channel === message.channel).map((e) => e.to).sort(),
      reason: (w.sent.find((e) => e.type === S2C.chatResult)?.payload as ChatResult | undefined)?.reason,
    };
  };
  assert.deepEqual(await say("Memb", { channel: "guild", guildId: id }, "memb-first"), { heard: ["Lead", "Memb"], reason: undefined });
  assert.deepEqual(await say("Outs", { channel: "guild", guildId: id }), { heard: [], reason: "guild-closed" });
  assert.deepEqual(await say("Riva", { channel: "guild", guildId: id }), { heard: [], reason: "guild-closed" });
  assert.deepEqual(await say("Memb", { channel: "guild" }), { heard: [], reason: "guild-closed" });
  assert.deepEqual(await say("Memb", { channel: "whisper", to: "Outs" }), { heard: ["Memb", "Outs"], reason: undefined });
  assert.deepEqual((await say("Memb", { channel: "world" })).heard, ["Lead", "Memb", "Outs", "Riva"]);
  w.act("Lead", { action: "kick", playerId: w.ids.Memb });
  assert.deepEqual(await say("Memb", { channel: "guild", guildId: id }), { heard: [], reason: "guild-closed" });
  assert.deepEqual((await say("Memb", { channel: "guild", guildId: id }, "memb-first")).heard, [], "the old request again");
  assert.deepEqual((await say("Lead", { channel: "guild", guildId: id })).heard, ["Lead"]);
});

test("G11.86 names over characters: every seat (reconnecting ones too), and nothing at all while guilds stay the same", async (t) => {
  const w = await world(t, ["Lead", "Memb", "Outs"]);
  const tags = new Map<string, string>();
  let calls = 0;
  w.room.tagGuild = (sessionId, guild) => { calls++; tags.set(sessionId, guild); };
  w.act("Lead", { action: "create", name: "Leafbound", ...LOOK });
  w.join("Lead", "Memb");
  assert.deepEqual([...tags].sort(), [["Lead", "Leafbound"], ["Memb", "Leafbound"], ["Outs", ""]]);

  take(w.g, w.ids.Lead!, "hunt", Date.now());
  pumpGuilds(); // taking a card is written to the save: one round
  const before = calls;
  for (let i = 0; i < 20; i++) {
    guildKill(w.ids.Lead!, kill(`kill-${i}`));
    w.later(3000);
    pumpGuilds();
  }
  assert.equal(cardOf(w.g, guildIdOf(w.ids.Lead!)!, "hunt", Date.now()).count, 20);
  assert.equal(calls, before, "hunting never rewrites the names");

  w.seats.find((s) => s.sessionId === "Memb")!.disconnected = true;
  assert.equal(w.act("Lead", { action: "kick", playerId: w.ids.Memb })?.ok, true);
  assert.equal(tags.get("Memb"), "", "kicked while reconnecting: the waiting character loses the name too");
});

test("G11.100 being made officer, or no longer being one, reaches a closed window: the menu on a player offers a guild invitation by it", async (t) => {
  const w = await world(t, ["Lead", "Memb", "Else"]);
  assert.equal(w.act("Lead", { action: "create", name: "Leafbound", ...LOOK })?.ok, true);
  w.join("Lead", "Memb");
  w.join("Lead", "Else");
  const own = (who: string) => w.state(who)?.members.find((m) => m.playerId === w.ids[who])?.role;
  assert.equal(own("Memb"), "member");
  const told = (who: string) => w.sent.filter((e) => e.to === who && e.type === GUILD_STATE).length;
  const others = told("Else");
  w.later();
  for (const role of ["officer", "member"] as const) {
    assert.equal(w.act("Lead", { action: "role", playerId: w.ids.Memb, role })?.ok, true);
    assert.equal(own("Memb"), role);
  }
  assert.equal(told("Else"), others, "nobody else hears it");
});

test("G11.127 a name that is not allowed reaches the leader's closed window at once, and the new one reaches everyone", async (t) => {
  const w = await world(t, ["Lead", "Memb"]);
  assert.equal(w.act("Lead", { action: "create", name: "Leafbound", ...LOOK })?.ok, true);
  w.join("Lead", "Memb");
  w.later();
  assert.equal(w.state("Lead")!.guild!.mustRename, undefined);
  teachWord((w.g as unknown as { db: DatabaseSync }).db, "leafbound", "any");
  w.later();
  pumpGuilds();
  for (const who of ["Lead", "Memb"]) assert.deepEqual([w.state(who)!.guild!.name, w.state(who)!.guild!.mustRename], [GUILD_NAME_WAITING, true], who);
  assert.equal(w.act("Memb", { action: "rename", name: "Sunlit" })?.reason, "no-permission");
  assert.equal(w.act("Lead", { action: "rename", name: "Leafbound" })?.reason, "name-not-allowed");
  assert.equal(w.act("Lead", { action: "rename" })?.ok, false);
  w.later();
  assert.equal(w.act("Lead", { action: "rename", name: "Sunlit" })?.ok, true);
  for (const who of ["Lead", "Memb"]) assert.deepEqual([w.state(who)!.guild!.name, w.state(who)!.guild!.mustRename], ["Sunlit", undefined], who);
});
