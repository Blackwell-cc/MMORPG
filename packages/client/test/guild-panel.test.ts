// (G11.7 review, 30 Dec 2026) The guild window on the fake page: typing stays out of the game, new numbers do not
// rebuild what is being typed or picked, and every refusal of the server has words.
import { doc, win, type FakeEl } from "./fake-page.ts";
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type {
  GuildAction,
  GuildMember,
  GuildQuestCard,
  GuildQuests,
  GuildSnapshot,
} from "@upclass/shared/guild.ts";
import { GUILD_NAME_WAITING } from "@upclass/shared/guild.ts";
import { GuildRoundSeen } from "../src/logic/button-notices.ts";
const { GuildPanel } = await import("../src/ui/guild-panel.ts");

class Mem {
  readonly map = new Map<string, string>();
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
}
const member = (
  playerId: string,
  role: GuildMember["role"],
  over: Partial<GuildMember> = {},
): GuildMember => ({
  playerId,
  name: playerId,
  level: 5,
  role,
  online: true,
  mapId: "meadow-01",
  lastSeenAt: 0,
  ...over,
});
const guild = {
  id: "g",
  name: "Leafbound",
  description: "มารวมทีมกัน",
  emblem: "leaf",
  color: "#23574a",
  level: 1,
  exp: 0,
  totalExp: 0,
  officerName: "รองหัวหน้า",
  memberName: "สมาชิก",
};
const card = (over: Partial<GuildQuestCard> = {}): GuildQuestCard => ({
  id: "d:hunt:any:1200", period: "daily", kind: "hunt", count: 3, goal: 1200, exp: 100, state: "active", takenBy: "Mira",
  ...over,
});
const quests = (...cards: GuildQuestCard[]): GuildQuests => ({ cards, dailyEndsAt: 0 });
const block = (
  members: GuildMember[],
  over: Partial<GuildSnapshot> = {},
): GuildSnapshot => ({
  selfId: "me",
  guild,
  members,
  invites: [],
  ranking: [],
  quests: quests(card()),
  capacity: 10,
  ...over,
});
const three = () => [
  member("me", "leader"),
  member("Mira", "officer"),
  member("Theo", "member"),
];

function open(t: TestContext, snap?: GuildSnapshot, boardOpen = false) {
  doc.body.replaceChildren();
  doc.activeElement = doc.body;
  const sent: GuildAction[] = [];
  const badges: number[] = [];
  const panel = new GuildPanel({
    send: (a) => (sent.push(a), true),
    chat() {},
    mapName: (id) => id,
    notice() {},
    membership() {},
    badge: (n) => badges.push(n),
    boardOpen: () => boardOpen,
  });
  const box = panel.dialog as unknown as FakeEl;
  const keys: string[] = [];
  const hear = (e: any) => keys.push(e.key);
  win.addEventListener("keydown", hear);
  t.after(() => win.removeEventListener("keydown", hear));
  if (snap) panel.update(snap);
  panel.toggle();
  const field = (name: string) =>
    box
      .querySelectorAll("input")
      .concat(box.querySelectorAll("textarea"))
      .find((e) => e.dataset.gdField === name)!;
  const press = (text: string) =>
    box
      .querySelectorAll("button")
      .find((b) => b.textContent === text)!
      .click();
  return { panel, box, sent, badges, keys, field, press };
}

test("G11.108 G11.111 the guild ranking keeps the server's order, shows level, members and points but no EXP, and marks our guild", (t) => {
  const other = { ...guild, id: "x", name: "Rivals", level: 2, exp: 40, totalExp: 10, points: 1234567, members: 9, capacity: 12 };
  const top = { ...guild, id: "y", name: "Oldest", level: 10, exp: 0, totalExp: 1, points: 80, members: 28, capacity: 28 };
  const w = open(t, block(three(), { ranking: [top, other, { ...guild, exp: 300, totalExp: 9999, points: 0, members: 3, capacity: 10 }] }));
  w.press("อันดับ");
  w.press("อันดับกิลด์");
  const rows = w.box.querySelectorAll(".gd-rank");
  assert.deepEqual(rows.map((r) => r.textContent), ["1OldestLv. 10 · สมาชิก 28/2880แต้มผลงาน", "2RivalsLv. 2 · สมาชิก 9/121,234,567แต้มผลงาน", "3LeafboundLv. 1 · สมาชิก 3/100แต้มผลงาน"]);
  assert.deepEqual(rows.map((r) => r.classList.contains("gd-own-rank")), [false, false, true]);
  // New points arrive with the small progress message and are written into the same rows.
  w.panel.progress({ level: 1, exp: 300, totalExp: 9999, capacity: 10, rankPoints: [95, 1234600, 7] });
  const points = () => w.box.querySelectorAll(".gd-rank").map((r) => r.querySelector(".gd-points")!.children[0]!.textContent);
  assert.deepEqual(points(), ["95", "1,234,600", "7"]);
  assert.equal(w.box.querySelectorAll(".gd-rank")[0], rows[0], "nothing is rebuilt");
  w.panel.progress({ level: 1, exp: 300, totalExp: 9999, capacity: 10, rankPoints: [1] });
  assert.deepEqual(points(), ["95", "1,234,600", "7"], "points of another list are left out");
});

test("G11.106 the member ranking: most points first, then who joined first; ours stands out; this week on request", (t) => {
  const members = [member("me", "leader", { joinedAt: 1 }), member("Mira", "officer", { joinedAt: 3 }), member("Theo", "member", { joinedAt: 2 }), member("Noi", "member", { joinedAt: 4 })];
  const w = open(t, block(members, { help: { Mira: [1200, 0], Theo: [1200, 30], me: [5, 5] } }));
  w.press("อันดับ");
  const rows = () => w.box.querySelectorAll(".gd-help").map((r) => [r.querySelector(".gd-place")!.textContent, r.querySelector(".gd-who")!.children[0]!.textContent, r.querySelector(".gd-role")!.textContent, r.querySelector(".gd-points")!.textContent].join("|"));
  assert.deepEqual(rows(), ["1|Theo|สมาชิก|1,200แต้ม", "2|Mira|รองหัวหน้า|1,200แต้ม", "3|me (คุณ)|หัวหน้า|5แต้ม", "–|Noi|สมาชิก|0แต้ม"]);
  assert.deepEqual(w.box.querySelectorAll(".gd-help").map((r) => r.classList.contains("gd-own-member")), [false, false, true, false]);
  const span = () => w.box.querySelector(".gd-help-bar")!.querySelector("select")!;
  span().value = "week";
  (span() as any).onchange();
  assert.deepEqual(rows().map((r) => r.split("|")[1]), ["Theo", "me (คุณ)", "Mira", "Noi"]);

  // New points come with the small progress message: same page, same choice, nothing else rebuilt.
  const select = span();
  w.panel.progress({ level: 1, exp: 0, totalExp: 0, capacity: 10, quests: quests(card()), help: { me: [905, 905], Theo: [1200, 30] } });
  assert.deepEqual(rows().slice(0, 2), ["1|me (คุณ)|หัวหน้า|905แต้ม", "2|Theo|สมาชิก|30แต้ม"]);
  assert.equal(span(), select);
  w.panel.update(block(members, { help: { Theo: [1201, 31] } }));
  assert.equal(span(), select, "a member coming online does not close the choice");
  assert.equal(rows()[0], "1|Theo|สมาชิก|31แต้ม");

  w.panel.update(block(members, { help: {} }));
  assert.deepEqual(rows(), []);
  assert.match(w.box.querySelector(".gd-list")!.textContent, /สัปดาห์นี้ยังไม่มีใครได้แต้ม · เริ่มนับจากการล่ามอนให้เควสกิลด์/);
});

test("G11.124 the overview comes first for everyone: level, place among all guilds, members, quests, best helpers of the week and the vision", (t) => {
  const members = [member("me", "member"), member("Mira", "leader"), member("Theo", "member", { online: false }), member("Noi", "member")];
  const help = { Mira: [900, 20], Theo: [10, 1200], me: [5, 5], Noi: [1, 1] } as GuildSnapshot["help"];
  const w = open(t, block(members, { guild: { ...guild, exp: 100 }, help, standing: { place: 23, of: 41, points: 1234 } }));
  const facts = () => w.box.querySelectorAll(".gov-fact").map((e) => e.textContent);
  assert.deepEqual(facts(), ["ขาดอีก300 EXPถึง Lv. 2", "อันดับกิลด์อันดับ 23จาก 41 กิลด์ · 1,234 แต้ม", "สมาชิก4 / 10ออนไลน์ 3 คน"]);
  assert.deepEqual(w.box.querySelector(".gov-help")!.querySelectorAll(".gov-line").map((e) => e.textContent), ["1Theo1,200 แต้ม", "2Mira20 แต้ม", "3me5 แต้ม"]);
  assert.match(w.box.querySelector(".gov-quests")!.textContent, /รายวันกำลังทำ 1 · เสร็จ 0 จาก 3 ใบรายสัปดาห์ยังไม่ได้รับเควส/);
  assert.match(w.box.querySelector(".gov-about")!.textContent, /มารวมทีมกัน/);
  const names = () => w.box.querySelectorAll("button").map((b) => b.textContent);
  assert.ok(!names().includes("แก้ไข") && !names().includes("ตั้งค่า") && names().includes("ออกจากกิลด์"), "a member leaves from here and sets nothing");

  const about = w.box.querySelector(".gov-about");
  w.panel.progress({ level: 1, exp: 100, totalExp: 0, capacity: 10, quests: quests(card({ count: 4 })), help, standing: { place: 23, of: 41, points: 1234 } });
  assert.equal(w.box.querySelector(".gov-about"), about, "a count the page does not show rebuilds nothing");
  w.panel.progress({ level: 10, exp: 0, totalExp: 9, capacity: 28, quests: quests(card()), help, standing: { place: 1, of: 41, points: 9 } });
  assert.match(facts()[0]!, /^เลเวลกิลด์สูงสุดแล้ว/);
  assert.match(facts()[1]!, /อันดับ 1จาก 41/);
  w.press("ดูอันดับ");
  assert.equal(w.box.querySelector(".gd-help-bar")!.querySelector("select")!.value, "week");
  w.press("ภาพรวม");
  w.press("ออกจากกิลด์");
  w.press("ยืนยัน");
  assert.deepEqual(w.sent.at(-1), { action: "leave" });
});

test("G11.125 G11.126 the leader writes the vision and the conditions on one page and saves once; officers read them, nobody picks emblems or rank names", (t) => {
  const recruitment = { open: true, pendingCount: 0, joinNote: "เล่นทุกวัน", minLevel: 20, incoming: [] };
  const w = open(t, block(three(), { recruitment }));
  w.press("แก้ไข");
  assert.doesNotMatch(w.box.querySelector(".gd-roster-content")!.textContent, /ตรากิลด์|ตำแหน่ง/);
  assert.equal(w.field("description").value, "มารวมทีมกัน");
  assert.equal(w.field("joinNote").value, "เล่นทุกวัน");
  w.field("joinNote").value = "ช่วยกันล่า";
  w.field("joinNote").fire("input");
  w.panel.update(block(three(), { recruitment: { ...recruitment, pendingCount: 1 } }));
  w.press("บันทึก");
  w.press("บันทึก");
  const saved = { action: "profile", description: "มารวมทีมกัน", joinNote: "ช่วยกันล่า", minLevel: 20, open: true };
  assert.deepEqual(w.sent.filter((a) => a.action === "profile"), [saved], "once, with what was not touched as it was");
  w.panel.result({ ok: false, reason: "note-not-allowed" });
  assert.equal(w.field("joinNote").value, "ช่วยกันล่า", "kept to correct it");
  assert.match(w.box.textContent, /เงื่อนไขรับสมัครมีคำที่ใช้ไม่ได้/);
  w.press("บันทึก");
  w.panel.result({ ok: true });
  w.panel.update(block(three(), { recruitment: { ...recruitment, joinNote: "ช่วยกันล่า" } }));
  assert.equal(w.field("joinNote").value, "ช่วยกันล่า");
  w.panel.update(block([member("me", "member"), member("Mira", "leader")], { recruitment: { open: true, pendingCount: 0 } }));
  assert.equal(w.field("joinNote"), undefined, "no longer the leader: back to the overview");
  assert.ok(w.box.querySelector(".gov-facts"));

  const o = open(t, block([member("me", "officer"), member("Mira", "leader")], { recruitment: { ...recruitment, open: false } }));
  o.press("ใบสมัคร0");
  assert.equal(o.box.querySelector(".gd-ask")!.textContent, "ปิดรับสมัครอยู่ · Lv. 20 ขึ้นไป · เล่นทุกวัน");
});

test("G11.125 a guild's condition is read before applying, and a level too low cannot press", (t) => {
  const entry = { id: "a", name: "Leafbound", description: "", emblem: "leaf", color: "#23574a", level: 1, members: 1, capacity: 10, joinNote: "เล่นทุกวัน", minLevel: 20 };
  const page = (selfLevel: number, minLevel = 20): GuildSnapshot => ({ selfId: "me", members: [], invites: [], ranking: [], recruitment: { pendingCount: 0, selfLevel, directory: { filter: { query: "", page: 1 }, total: 2, pages: 1, guilds: [{ ...entry, minLevel }, { ...entry, id: "b", name: "Open", joinNote: "", minLevel: 1 }] } } });
  const w = open(t, page(19));
  const rows = () => w.box.querySelectorAll(".gd-recruit-row"), ask = (i: number) => rows()[i]!.querySelector("button")!;
  assert.match(rows()[0]!.textContent, /เงื่อนไข: Lv\. 20 ขึ้นไป · เล่นทุกวัน/);
  assert.deepEqual([ask(0).textContent, ask(0).disabled], ["ต้อง Lv. 20 ขึ้นไป", true]);
  assert.doesNotMatch(rows()[1]!.textContent, /เงื่อนไข/);
  assert.deepEqual([ask(1).textContent, ask(1).disabled], ["ขอเข้าร่วม", false]);
  w.panel.update(page(20));
  ask(0).click();
  assert.match(w.box.querySelector(".gd-apply-summary")!.textContent, /เงื่อนไข: Lv\. 20 ขึ้นไป · เล่นทุกวัน/);
  w.panel.update(page(20, 30));
  const send = w.box.querySelectorAll("button").find((b) => b.textContent === "ต้อง Lv. 30 ขึ้นไป")!;
  assert.equal(send.disabled, true, "the leader asked for more meanwhile");
});

test("G11.126 a level emblem is worn from the rewards, and the first one can be put back; only by the leader", (t) => {
  const own = { ...guild, level: 3 };
  const w = open(t, block(three(), { guild: own }));
  t.after(() => w.panel.destroy());
  w.press("เควสกิลด์");
  w.press("รางวัลเลเวล");
  const labels = () => w.box.querySelectorAll(".gqv-wear").map((b) => b.textContent);
  assert.deepEqual(labels(), ["ใช้ตรานี้", "ใช้ตรานี้"], "the two of level 3; level 10 is still locked");
  w.press("ใช้ตรานี้");
  assert.deepEqual(w.sent.at(-1), { action: "emblem", emblem: "eagle" });
  w.panel.result({ ok: true });
  w.panel.update(block(three(), { guild: { ...own, emblem: "eagle", firstEmblem: "leaf" } }));
  assert.deepEqual(labels(), ["ใช้ตราเดิม", "ใช้ตรานี้"]);
  w.press("ใช้ตราเดิม");
  assert.deepEqual(w.sent.at(-1), { action: "emblem", emblem: "leaf" });
  w.panel.update(block([member("me", "officer")], { guild: { ...own, emblem: "eagle", firstEmblem: "leaf" } }));
  assert.deepEqual(labels(), []);
});

test("G11.107 G11.121 the quest page shows what was taken, how many of three, who picks, and never what is only on offer", (t) => {
  const own = { ...guild, officerName: "นายกอง" };
  const cards = (...states: GuildQuestCard["state"][]) => quests(...states.map((state, i) => card({ id: `c${i}`, state, period: i < 3 ? "daily" : "weekly" })));
  const w = open(t, block([member("me", "member")], { guild: own, quests: cards("active", "offered", "done", "active", "offered") }));
  w.press("เควสกิลด์");
  const rule = () => w.box.querySelector(".gqv-rule")!, states = () => w.box.querySelectorAll(".gqv-state").map((e) => e.textContent);
  assert.equal(rule().textContent, "มีให้เลือก 5 ใบ รับได้ 3 ใบ ที่กระดานภารกิจกลางเมืองเลือกแล้ว 2/3คนรับ: หัวหน้ากิลด์หรือนายกอง");
  assert.deepEqual(states(), ["กำลังทำ", "✓ สำเร็จแล้ว"]);
  w.panel.update(block([member("me", "member")], { guild: own, quests: cards("active", "offered", "done", "active", "active") }));
  assert.match(rule().textContent, /เลือกแล้ว 2\/3/, "a weekly card has its own places");
  w.press("รายสัปดาห์");
  assert.match(rule().textContent, /เลือกแล้ว 2\/3/);
  w.press("รางวัลเลเวล");
  assert.equal(rule().hidden, true);
});

test("G11.121 nothing picked: members read whom it waits for, leader and officers get the way to the board and a number until they look", (t) => {
  const day = 86_400_000, end = Date.UTC(2027, 0, 4, 17); // Monday the 4th ends at 17:00 UTC; the week a few days later
  const none = { cards: [card({ id: "2027-01-04:map", kind: "map", state: "offered" })], dailyEndsAt: end, weeklyEndsAt: end + 6 * day };
  const today = card({ id: "2027-01-04:hunt" });
  const m = open(t, block([member("me", "member")], { quests: { ...none, cards: [] } }));
  const first = () => m.box.querySelector(".gd-round")!;
  assert.equal(first().textContent, "วันนี้และสัปดาห์นี้ยังไม่ได้รับเควส · รอหัวหน้ากิลด์หรือรองหัวหน้าเลือกเควส");
  m.press("เควสกิลด์");
  assert.equal(first(), null, "said once, on the quest page itself");
  assert.match(m.box.querySelector(".gqv-none")!.textContent, /^ยังไม่ได้รับเควสรอหัวหน้ากิลด์หรือรองหัวหน้าเลือกเควส$/);
  m.press("ภาพรวม");
  m.panel.update(block([member("me", "member")], { quests: { ...none, cards: [today] } }));
  assert.match(first().textContent, /^สัปดาห์นี้ยังไม่ได้รับเควส/, "the leader picked today's meanwhile");
  m.panel.update(block([member("me", "member")], { quests: { ...none, cards: [today, { ...today, id: "2027-01-04:pack", kind: "pack", period: "weekly" }] } }));
  assert.equal(first(), null);

  doc.body.replaceChildren();
  const badges: number[] = [], seen = new GuildRoundSeen(() => "main", new Mem(), () => true);
  let walks = 0;
  const panel = new GuildPanel({
    send: () => true, chat() {}, mapName: (id) => id, notice() {}, membership() {}, badge: (n) => badges.push(n), rounds: seen, goToBoard: () => void walks++,
  });
  t.after(() => panel.destroy());
  panel.update(block([member("me", "officer")], { quests: none }));
  assert.equal(badges.at(-1), 2);
  panel.toggle();
  assert.equal(badges.at(-1), 0, "looked at");
  const box = panel.dialog as unknown as FakeEl, press = (text: string) => box.querySelectorAll("button").find((b) => b.textContent === text)!.click();
  press("เควสกิลด์");
  assert.match(box.querySelector(".gqv-none")!.textContent, /ไปเลือกที่กระดานกลางเมือง/);
  press("นำทางไปกระดาน");
  assert.equal(walks, 1);
  assert.equal(panel.isOpen, false, "the window does not cover the walk");
  panel.update(block([member("me", "officer")], { quests: none }));
  assert.equal(badges.at(-1), 0, "stays gone");
  panel.update(block([member("me", "officer")], { quests: { ...none, dailyEndsAt: end + day } }));
  assert.equal(badges.at(-1), 1, "a new day");
  panel.update(block([member("me", "member")], { quests: { ...none, dailyEndsAt: end + day } }));
  assert.equal(badges.at(-1), 0, "nothing to pick for a member");
});

test("G11.7 letters and digits typed in the guild window never reach the game", (t) => {
  const w = open(t, { selfId: "me", members: [], invites: [], ranking: [] });
  w.press("+ สร้างกิลด์");
  for (const key of ["w", "a", "s", "d", "e", "3", "Shift", "Enter"])
    assert.equal(
      w.field("name").fire("keydown", { key }).defaultPrevented,
      false,
      `${key} is typed`,
    );
  assert.deepEqual(w.keys, []);
  w.field("name").fire("keydown", { key: "Escape" });
  assert.equal(w.box.open, true);
  w.field("guild-search").fire("keydown", { key: "Escape" });
  assert.equal(w.box.open, false);
  assert.deepEqual(w.keys, [], "and Escape closes only this window");
});

test("G11.7 opening asks to be kept up to date, closing stops it, reconnecting asks again and frees the buttons", (t) => {
  const w = open(t, block(three()));
  assert.deepEqual(w.sent, [{ action: "sync", watch: true }]);
  w.press("ตั้งค่า");
  w.press("บันทึก");
  w.press("บันทึก");
  assert.equal(
    w.sent.filter((a) => a.action === "profile").length,
    1,
    "a second press waits for the answer",
  );
  w.panel.resync();
  assert.deepEqual(w.sent.at(-1), { action: "sync", watch: true });
  w.press("บันทึก");
  assert.equal(
    w.sent.filter((a) => a.action === "profile").length,
    2,
    "the answer was lost with the connection",
  );
  w.panel.close();
  w.box.fire("close", {}, false);
  assert.deepEqual(w.sent.at(-1), { action: "unwatch" });
  w.panel.resync();
  assert.deepEqual(w.sent.at(-1), { action: "sync" });

  const b = open(t, block(three()), true);
  b.panel.close();
  b.box.fire("close", {}, false);
  b.panel.resync();
  assert.deepEqual(b.sent, [{ action: "sync", watch: true }, { action: "sync", watch: true }], "the quest board still shows the numbers");
});

test("G11.7 new numbers and members appear without rebuilding the field being typed or the menu being used", async (t) => {
  const w = open(t, block(three()));
  w.press("สมาชิก");
  w.press("+ เชิญสมาชิก");
  const invite = w.field("invite");
  invite.focus();
  invite.value = "Ne";
  invite.fire("input");
  w.panel.progress({
    level: 2,
    exp: 40,
    totalExp: 140,
    capacity: 12,
    quests: quests(card({ count: 9 })),
  });
  w.panel.update(
    block([...three(), member("Nora", "member")], {
      capacity: 12,
      guild: { ...guild, level: 2, exp: 40 },
    }),
  );
  assert.equal(w.field("invite"), invite, "the same field, still focused");
  assert.equal(doc.activeElement, invite);
  assert.match(
    w.box.querySelector(".gd-hero")!.textContent,
    /กิลด์ Lv\. 2 · สมาชิก 4 \/ 12/,
  );
  assert.equal(w.box.querySelectorAll(".gd-member").length, 4);

  const menu = w.box.querySelectorAll(".gd-member-menu")[1]!;
  menu.focus();
  w.panel.update(block([...three(), member("Nora", "member", { level: 6 })]));
  assert.equal(
    w.box.querySelectorAll(".gd-member-menu")[1],
    menu,
    "an open row menu stays",
  );
  menu.blur();
  w.box.fire("focusout");
  await new Promise((r) => setTimeout(r, 300));
  assert.match(
    w.box.querySelector(".gd-list")!.textContent,
    /Lv\. 6/,
    "then the change shows",
  );

  w.press("เควสกิลด์");
  w.panel.progress({
    level: 1,
    exp: 0,
    totalExp: 0,
    capacity: 10,
    quests: quests(card({ count: 1012 })),
  });
  assert.match(w.box.textContent, /ร่วมแรงออกล่า/);
  assert.match(w.box.textContent, /1,012 \/ 1,200/);
  assert.doesNotMatch(w.box.textContent, /เควสใหม่ให้รับ/);
  w.panel.progress({
    level: 1,
    exp: 100,
    totalExp: 100,
    capacity: 10,
    quests: quests(card({ count: 1200, state: "done" }), card({ id: "d:map:meadow-01:700", kind: "map", mapId: "meadow-01", count: 0, goal: 700, state: "offered" })),
  });
  assert.match(w.box.textContent, /100 Guild EXP.*สำเร็จแล้ว/);
  assert.doesNotMatch(w.box.textContent, /ออกล่าที่/, "a card on offer stays on the board");
});

test("G11.22 the roster stays where it was scrolled when members, numbers or tabs change, and a search starts at the top", (t) => {
  const many = (level: number) => [...three(), ...Array.from({ length: 9 }, (_, i) => member(`Member${i}`, "member", { level }))];
  const w = open(t, block(many(5), { capacity: 12 }));
  w.press("สมาชิก");
  const list = () => w.box.querySelector(".gd-list")!;
  list().scrollTop = 180;
  const same = list();
  w.panel.update(block(many(6), { capacity: 12 }));
  assert.equal(list(), same, "written in place");
  assert.match(list().textContent, /Lv\. 6/);
  assert.equal(list().scrollTop, 180);
  w.panel.result({ ok: false, reason: "full" });
  assert.notEqual(list(), same, "drawn again after an answer");
  assert.equal(list().scrollTop, 180);
  w.press("เควสกิลด์");
  w.press("สมาชิก");
  assert.equal(list().scrollTop, 180);
  const search = w.field("search");
  search.value = "Member3";
  search.fire("input");
  assert.equal(w.field("search"), search, "typing does not rebuild the field");
  assert.equal(w.box.querySelectorAll(".gd-member").length, 1);
  assert.equal(list().scrollTop, 0);
});

test("G11.22 the invite form opens on demand, sends once however often it is pressed, and closes when it worked", (t) => {
  const w = open(t, block(three()));
  w.press("สมาชิก");
  assert.equal(w.field("invite"), undefined);
  w.press("+ เชิญสมาชิก");
  const type = (name: string) => {
    w.field("invite").value = name;
    w.field("invite").fire("input");
  };
  type("ผู้กล้าแห่งทุ่งหญ้าเขียว");
  assert.ok((w.field("invite") as any).maxLength >= 24, "long Thai names fit");
  w.press("ส่งคำเชิญ");
  w.press("ส่งคำเชิญ");
  const asked = () => w.sent.filter((a) => a.action === "invite");
  assert.deepEqual(asked(), [{ action: "invite", name: "ผู้กล้าแห่งทุ่งหญ้าเขียว" }]);
  w.panel.result({ ok: false, reason: "not-online" });
  assert.equal(w.field("invite").value, "ผู้กล้าแห่งทุ่งหญ้าเขียว", "kept to correct it");
  w.press("ส่งคำเชิญ");
  w.panel.result({ ok: true });
  assert.equal(asked().length, 2);
  assert.equal(w.field("invite"), undefined);
});

test("G11.7 only the leader sees row menus and only leader and officers can invite", (t) => {
  const as = (role: GuildMember["role"]) => {
    const w = open(
      t,
      block([
        member("me", role),
        member("Mira", role === "leader" ? "officer" : "leader"),
      ]),
    );
    w.press("สมาชิก");
    return [
      w.box.querySelectorAll(".gd-member-menu").length,
      w.box
        .querySelectorAll("button")
        .some((b) => b.textContent === "+ เชิญสมาชิก"),
    ];
  };
  assert.deepEqual(
    [as("leader"), as("officer"), as("member")],
    [
      [1, true],
      [0, true],
      [0, false],
    ],
  );
});

test("G11.127 a guild whose name is not allowed: its leader gets a number and only the page for a new name, the others read whom it waits for", (t) => {
  const owed = { ...guild, name: GUILD_NAME_WAITING, mustRename: true as const };
  const w = open(t, block(three(), { guild: owed }));
  t.after(() => w.panel.destroy());
  assert.equal(w.badges[0], 1);
  assert.equal(w.box.querySelectorAll(".gd-rename").length, 1);
  assert.equal(w.box.querySelectorAll(".gd-tabs").length, 0);
  w.press("ยืนยันชื่อใหม่");
  assert.deepEqual(w.sent.filter((a) => a.action === "rename"), [], "an empty box sends nothing");
  const box = w.field("rename");
  box.value = "สายลมเหนือ";
  (box as unknown as { oninput?(): void }).oninput?.();
  w.press("ยืนยันชื่อใหม่");
  assert.deepEqual(w.sent.at(-1), { action: "rename", name: "สายลมเหนือ" });
  w.panel.result({ ok: false, reason: "name-taken" });
  assert.equal(w.field("rename").value, "สายลมเหนือ", "a refused name stays to be changed");
  assert.match(w.box.querySelectorAll(".gd-name-said")[0]!.textContent, /ชื่อ/);
  w.press("ยืนยันชื่อใหม่");
  w.panel.result({ ok: true });
  w.panel.update(block(three(), { guild: { ...guild, name: "สายลมเหนือ" } }));
  assert.equal(w.badges.at(-1), 0);
  assert.equal(w.box.querySelectorAll(".gd-rename").length, 0);
  assert.equal(w.box.querySelectorAll(".gd-tabs").length, 1);
  const m = open(t, block([member("me", "member")], { guild: owed }));
  t.after(() => m.panel.destroy());
  assert.equal(m.badges[0], 0);
  assert.equal(m.box.querySelectorAll(".gd-rename").length, 0);
  assert.match(m.box.querySelectorAll(".gov-rename")[0]!.textContent, /รอหัวหน้ากิลด์ตั้งชื่อใหม่/);
});

test("G11.7 every refusal of the server has its own words", (t) => {
  for (const reason of [
    "name-empty",
    "name-too-short",
    "name-too-long",
    "name-bad-chars",
    "name-taken",
    "name-not-allowed",
    "name-settled",
    "text-too-long",
    "text-not-allowed",
    "note-too-long",
    "note-not-allowed",
    "level-low",
    "recruitment-closed",
    "rate-limited",
    "bad-input",
    "already-member",
    "no-permission",
    "full",
    "expired",
    "not-online",
    "no-guild",
    "unavailable",
    "server-error",
  ]) {
    const w = open(t, block(three()));
    w.panel.result({ ok: false, reason });
    const said = w.box.querySelectorAll(".gd-status").at(-1)!.textContent;
    assert.ok(said && said !== "ทำรายการไม่สำเร็จ", reason);
  }
});
test("G11.81 weekly tab shows correct completion, and progress updates its existing row", (t) => {
  const weekly = card({ id: "weekly:pack", kind: "pack", period: "weekly", count: 12, goal: 2200 });
  const w = open(t, block(three(), { quests: quests(card(), weekly) }));
  t.after(() => w.panel.destroy());
  w.press("เควสกิลด์");
  w.press("รายสัปดาห์");
  assert.match(w.box.textContent, /พิชิตฝูงมอนสเตอร์/);
  assert.match(w.box.textContent, /0 \/ 3 ภารกิจ/);
  const row = w.box.querySelector(".gqv-card");
  w.panel.progress({ level: 1, exp: 0, totalExp: 0, capacity: 10, quests: quests(card(), { ...weekly, count: 30 }) });
  assert.equal(w.box.querySelector(".gqv-card"), row);
  assert.match(w.box.textContent, /30 \/ 2,200/);
  w.panel.progress({ level: 1, exp: 200, totalExp: 200, capacity: 10, quests: quests(card(), { ...weekly, count: 2200, state: "done" }) });
  assert.match(w.box.textContent, /1 \/ 3 ภารกิจ/);
});

test("G11.100 inviting from the menu on a player: leader and officers only, the window stays closed, the answer is a notice", (t) => {
  doc.body.replaceChildren();
  const sent: GuildAction[] = [], notices: string[] = [];
  let online = true;
  const panel = new GuildPanel({
    send: (a) => (online && sent.push(a), online), chat() {}, mapName: (id) => id, notice: (text) => notices.push(text),
    membership() {}, badge() {}, boardOpen: () => false,
  });
  assert.equal(panel.canInvite, false, "nothing known yet");
  panel.update({ selfId: "me", members: [], invites: [], ranking: [] });
  assert.equal(panel.canInvite, false, "no guild");
  for (const [role, may] of [["member", false], ["officer", true], ["leader", true]] as const) {
    panel.update(block([member("me", role), member("Mira", "leader")]));
    assert.equal(panel.canInvite, may, role);
  }

  panel.invitePlayer("Guena");
  assert.deepEqual(sent, [{ action: "invite", name: "Guena" }]);
  assert.equal(panel.isOpen, false);
  assert.deepEqual(notices, []);
  panel.invitePlayer("Theo");
  assert.equal(sent.length, 1, "one at a time");
  assert.equal(notices.length, 1, "and it says so");
  panel.result({ ok: true });
  assert.equal(notices.at(-1), "ส่งคำเชิญเข้ากิลด์ให้ Guena แล้ว");
  panel.invitePlayer("Theo");
  panel.result({ ok: false, reason: "already-member" });
  assert.equal(notices.at(-1), "ผู้เล่นนี้มีกิลด์อยู่แล้ว");
  const said = notices.length;
  panel.result({ ok: false, reason: "full" });
  assert.equal(notices.length, said, "an answer to the town board is not about an invitation");
  online = false;
  panel.invitePlayer("Theo");
  assert.equal(notices.at(-1), "ยังไม่ได้เชื่อมต่อ");
  online = true;
  panel.invitePlayer("Theo");
  assert.equal(sent.length, 3, "free again");
  panel.destroy();
});

test("G11.100 the invited player reads who invites and to which guild, once", (t) => {
  doc.body.replaceChildren();
  const notices: string[] = [];
  const panel = new GuildPanel({
    send: () => true, chat() {}, mapName: (id) => id, notice: (text) => notices.push(text), membership() {}, badge() {},
  });
  const invite = { guildId: "g", name: "Leafbound", emblem: "leaf", color: "#23574a", fromName: "Mira", expiresAt: 1 };
  const alone = (...invites: (typeof invite)[]): GuildSnapshot => ({ selfId: "me", members: [], invites, ranking: [] });
  panel.update(alone(invite));
  panel.update(alone({ ...invite, expiresAt: 2 }));
  assert.deepEqual(notices, ["Mira ชวนเข้ากิลด์ Leafbound · ตอบได้ในหน้ากิลด์"]);
  panel.destroy();
});
