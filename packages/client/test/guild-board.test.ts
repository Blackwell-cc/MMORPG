// (G11.87) The guild side of the town's quest board on the fake page: what is asked of the server, what is shown,
// and the player's own quests staying as they were.
import { doc, type FakeEl } from "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { GUILD_CARDS, type GuildAction, type GuildQuestCard, type GuildSnapshot } from "@upclass/shared/guild.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { guildCardCount, guildCardText, guildNoticeText } from "../src/logic/guild-quest-text.ts";
import { TH } from "../src/logic/text-th.ts";
const { QuestBoard } = await import("../src/ui/town-panels.ts");
const { ChatPanel } = await import("../src/ui/chat-panel.ts");

const mapName = (id: string) => TH.mapNames[id] ?? id;
const card = (kind: GuildQuestCard["kind"], over: Partial<GuildQuestCard> = {}): GuildQuestCard => ({
  id: `d:${kind}`, period: "daily", kind, count: 0, goal: 1200, exp: 100, state: "offered",
  ...(kind === "map" && { mapId: "meadow-01", goal: 700 }),
  ...(kind === "species" && { typeId: "slime.leaf", mapId: "meadow-01", goal: 300 }),
  ...over,
});
const active = (kind: GuildQuestCard["kind"], count: number): GuildQuestCard => card(kind, { state: "active", count, takenBy: "มีนา" });
const snapshot = (cards: GuildQuestCard[], role: "leader" | "officer" | "member" = "leader"): GuildSnapshot => ({
  selfId: "me",
  guild: { id: "g", name: "Leafbound", description: "", emblem: "leaf", color: "#23574a", level: 2, exp: 1100, totalExp: 1400, officerName: "", memberName: "" },
  members: [{ playerId: "me", name: "me", level: 5, role, online: true, lastSeenAt: 0 }],
  invites: [], ranking: [], capacity: 12,
  quests: { cards, dailyEndsAt: 0 },
});
function open(snap?: GuildSnapshot, source: "board" | "tracker" = "board") {
  doc.body.replaceChildren();
  const sent: GuildAction[] = [], w = { snap, sent, connected: true, windowOpen: false, opened: 0 };
  const board = new QuestBoard(doc.body as unknown as HTMLElement, () => [], {
    state: () => w.snap,
    send: (a) => w.connected && !!sent.push(a),
    mapName,
    openGuild: () => void w.opened++,
    windowOpen: () => w.windowOpen,
  });
  board.open([], source);
  const root = doc.body.querySelector(".tboard")!;
  const button = (text: string) => root.querySelectorAll("button").find((b) => b.textContent === text)!;
  const row = (kind: string) => root.querySelectorAll(".gq-row").find((r) => r.dataset.card === kind)!;
  return { w, sent, board, root, button, row, list: () => root.querySelector(".gq-list")!, mine: () => root.querySelectorAll(".tboard-list").find((l) => !l.classList.contains("gq-list"))! };
}

test("G11.87 the board opens on the player's own quests; the guild tab asks for updates and leaving it stops them", () => {
  const b = open(snapshot([card("hunt")]));
  assert.deepEqual([b.mine().hidden, b.list().hidden, b.sent], [false, true, []]);
  b.button("เควสกิลด์").click();
  assert.deepEqual([b.mine().hidden, b.list().hidden], [true, false]);
  assert.deepEqual(b.sent, [{ action: "sync", watch: true }]);
  b.board.update([]);
  assert.equal(b.mine().hidden, true, "a quest message does not switch back");
  b.button("ภารกิจของฉัน").click();
  assert.deepEqual([b.mine().hidden, b.list().hidden], [false, true]);
  assert.deepEqual(b.sent.at(-1), { action: "unwatch" });
  b.button("เควสกิลด์").click();
  b.board.close();
  assert.equal(b.sent.filter((a) => a.action === "unwatch").length, 2);
  b.board.open([], "board");
  assert.equal(b.list().hidden, true, "always the own quests first");

  b.button("เควสกิลด์").click();
  b.w.windowOpen = true;
  b.board.close();
  assert.equal(b.sent.filter((a) => a.action === "unwatch").length, 2, "the guild window still needs the numbers");
});

test("G11.87 the list opened from the tracker has no guild tab: cards are taken at the board", () => {
  const b = open(snapshot([card("hunt")]), "tracker");
  assert.equal(b.root.querySelector(".tboard-tabs")!.hidden, true);
  b.board.open([], "board");
  assert.equal(b.root.querySelector(".tboard-tabs")!.hidden, false);
});

test("G11.87 without a guild the board invites to create or join one; before the first answer it says it is loading", () => {
  const b = open();
  b.button("เควสกิลด์").click();
  assert.match(b.list().textContent, /กำลังโหลด/);
  b.w.snap = { selfId: "me", members: [], invites: [], ranking: [] };
  b.board.guild!.update();
  assert.match(b.list().textContent, /คุณยังไม่มีกิลด์/);
  b.button("สร้างหรือเข้ากิลด์").click();
  assert.equal(b.w.opened, 1);
});

test("G11.87 taking a card is asked once until the answer; a refusal has words and asks for the cards again", () => {
  const b = open(snapshot([card("hunt"), card("map"), card("species")]));
  b.button("เควสกิลด์").click();
  assert.match(b.list().textContent, /Leafbound · Lv\. 2 · 1,100 \/ 800 EXP กิลด์/);
  assert.match(b.row("hunt").textContent, /ร่วมแรงออกล่า.*1,200 ตัว.*บอส 1 ตัวนับเป็น 100.*\+100 EXP กิลด์/);
  const take = () => b.row("map").querySelector("button")!;
  take().click();
  take().click();
  const asked = () => b.sent.filter((a) => a.action === "takeQuest");
  assert.deepEqual(asked(), [{ action: "takeQuest", id: "d:map" }]);
  assert.equal(take().disabled, true);
  b.board.guild!.result({ ok: false, reason: "card-taken" });
  assert.match(b.list().textContent, /เพื่อนในกิลด์รับใบนี้ไปแล้ว/);
  assert.deepEqual(b.sent.at(-1), { action: "sync", watch: true });
  b.board.guild!.result({ ok: false, reason: "name-taken" });
  assert.match(b.list().textContent, /เพื่อนในกิลด์รับใบนี้ไปแล้ว/, "an answer to the guild window is not ours");

  take().click();
  b.board.guild!.reconnected();
  take().click();
  assert.equal(asked().length, 3, "an answer lost with the connection does not lock the buttons");
  b.board.guild!.result({ ok: true });
  b.w.connected = false;
  take().click();
  assert.match(b.list().textContent, /ยังไม่ได้เชื่อมต่อ/);
  for (const reason of ["card-taken", "card-gone", "too-far", "quest-limit", "no-guild", "no-permission", "rate-limited"]) {
    b.w.connected = true;
    take().click();
    b.board.guild!.result({ ok: false, reason });
    assert.doesNotMatch(b.list().textContent, /ทำรายการไม่สำเร็จ/, reason);
  }
});

test("G11.87 new numbers are written into the same row; only leader and officers can drop, after a second press", () => {
  const b = open(snapshot([active("hunt", 5), card("map"), card("species", { state: "done", count: 300, takenBy: "มีนา" })], "member"));
  b.button("เควสกิลด์").click();
  const hunt = b.row("hunt");
  assert.match(hunt.textContent, /5 \/ 1,200 · รับโดย มีนา/);
  assert.match(b.row("species").textContent, /สำเร็จแล้ว/);
  b.w.snap = snapshot([active("hunt", 1050), card("map"), card("species", { state: "done", count: 300, takenBy: "มีนา" })], "member");
  b.board.guild!.update();
  assert.equal(b.row("hunt"), hunt, "not rebuilt under the finger");
  assert.match(hunt.textContent, /1,050 \/ 1,200/);
  assert.equal(b.button("ทิ้งเควส"), undefined, "members have no such button");

  b.w.snap = snapshot([active("hunt", 1050), card("map")], "officer");
  b.board.guild!.update();
  b.button("ทิ้งเควส").click();
  assert.equal(b.sent.filter((a) => a.action === "dropQuest").length, 0);
  assert.match(b.list().textContent, /ความคืบหน้าของใบนี้จะหายไป/);
  b.button("ยืนยันทิ้ง").click();
  assert.deepEqual(b.sent.at(-1), { action: "dropQuest", id: "d:hunt" });
});

test("G11.121 G11.122 the board: members see only what was taken and whom it waits for; with three picked the button waits", () => {
  const cards = [active("hunt", 5), card("map"), active("species", 1)];
  const snap = snapshot(cards, "member");
  snap.guild!.officerName = "นายกอง";
  const b = open(snap);
  b.button("เควสกิลด์").click();
  const rule = () => b.root.querySelector(".gq-rule")!.textContent;
  assert.match(rule(), /^เลือกแล้ว 2\/3ชุดใหม่ในอีก .+คนรับ: หัวหน้ากิลด์หรือนายกอง$/);
  assert.equal(b.row("map"), undefined);
  b.button("รายสัปดาห์").click();
  assert.match(b.list().textContent, /เลือกแล้ว 0\/3.*ยังไม่ได้รับเควส.*รอหัวหน้ากิลด์หรือนายกองเลือกเควส/);
  b.button("รายวัน").click();

  // Made an officer while looking at the board: the button is there at once.
  b.w.snap = snapshot(cards, "officer");
  b.board.guild!.update();
  assert.equal(b.button("รับเควส").disabled, false);
  b.w.snap = snapshot([...cards, { ...active("pack", 0), period: "weekly" }], "officer");
  b.board.guild!.update();
  assert.match(rule(), /เลือกแล้ว 2\/3/, "a weekly card has its own three places");
  b.w.snap = snapshot([...cards, active("dayPack", 0)], "officer");
  b.board.guild!.update();
  assert.match(rule(), /เลือกแล้ว 3\/3/);
  assert.equal(b.button("เลือกครบแล้ว").disabled, true);
  assert.equal(b.button("รับเควส"), undefined);
});

test("G11.79 every kind of card has its own words, also the weekly ones that are still off", () => {
  const name = MONSTER_TYPES["slime.leaf"]!.name;
  assert.deepEqual(guildCardText(card("map"), mapName), { title: "ออกล่าที่ทุ่งใบอ่อน", objective: "กำจัดมอนสเตอร์ในทุ่งใบอ่อน 700 ตัว" });
  assert.deepEqual(guildCardText(card("species"), mapName), { title: `ล่า${name}`, objective: `กำจัด${name} 300 ตัว · พบมากที่ทุ่งใบอ่อน` });
  for (const period of ["daily", "weekly"] as const) {
    const all = GUILD_CARDS[period].map((k) => guildCardText(card(k, { mapId: "meadow-01", mapId2: "forest-01", typeId: "slime.leaf", element: "fire", each: 2400 }), mapName));
    assert.equal(new Set(all.map((w) => w.title)).size, all.length, period);
    for (const w of all) assert.doesNotMatch(w.title + w.objective, /undefined|NaN|\b0 ตัว/);
  }
  assert.equal(guildCardText(card("element", { element: "water", goal: 950 }), mapName).objective, "กำจัดมอนสเตอร์ธาตุน้ำ 950 ตัว แมพไหนก็ได้");
  const people = card("members", { period: "weekly", goal: 7, count: 3, each: 2400, mine: 120 });
  assert.equal(guildCardText(people, mapName).objective, "สมาชิก 7 คน ล่ามอนสเตอร์คนละ 2,400 ตัว");
  assert.equal(guildCardCount(people), "3 / 7 คน · คุณ 120 / 2,400");
});

test("G11.87 taking a card is a line in the guild tab of the chat, without a player's name menu, for this guild only", () => {
  doc.body.replaceChildren();
  const panel = new ChatPanel(doc.body as unknown as HTMLElement);
  panel.bind({ send: () => true, block() {}, report() {}, selfId: () => "me", notice() {} });
  const text = guildNoticeText({ by: "มีนา", card: card("species") }, mapName);
  assert.equal(panel.guildNotice("n1", text, 0), true);
  panel.setGuildAvailable("g");
  assert.equal(panel.guildNotice("n2", text, 0), true);
  assert.equal(panel.guildNotice("n2", text, 0), false, "the same notice once");
  const box = panel.box as unknown as FakeEl;
  box.querySelectorAll(".chat-a-tab").find((b) => b.dataset.tab === "guild")!.click();
  assert.equal(box.querySelectorAll(".chat-a-row").length, 1);
  assert.match(box.querySelector(".chat-a-row")!.textContent, /มีนา รับเควสกิลด์ ล่า.+ 300 ตัว/);
  box.querySelector(".chat-a-name")!.click();
  assert.ok(!box.querySelector(".chat-a-pop"));
  box.querySelectorAll(".chat-a-tab").find((b) => b.dataset.tab === "world")!.click();
  assert.equal(box.querySelectorAll(".chat-a-row").length, 0);
});
