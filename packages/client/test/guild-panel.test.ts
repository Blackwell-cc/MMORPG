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
const { GuildPanel } = await import("../src/ui/guild-panel.ts");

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

test("G11.7 letters and digits typed in the guild window never reach the game", (t) => {
  const w = open(t, { selfId: "me", members: [], invites: [], ranking: [] });
  for (const key of ["w", "a", "s", "d", "e", "3", "Shift", "Enter"])
    assert.equal(
      w.field("name").fire("keydown", { key }).defaultPrevented,
      false,
      `${key} is typed`,
    );
  assert.deepEqual(w.keys, []);
  w.field("name").fire("keydown", { key: "Escape" });
  assert.equal(w.box.open, false);
  assert.deepEqual(w.keys, [], "and Escape closes only this window");
});

test("G11.7 opening asks to be kept up to date, closing stops it, reconnecting asks again and frees the buttons", (t) => {
  const w = open(t, block(three()));
  assert.deepEqual(w.sent, [{ action: "sync", watch: true }]);
  w.press("ตั้งค่า");
  w.press("บันทึกตำแหน่ง");
  w.press("บันทึกตำแหน่ง");
  assert.equal(
    w.sent.filter((a) => a.action === "roles").length,
    1,
    "a second press waits for the answer",
  );
  w.panel.resync();
  assert.deepEqual(w.sent.at(-1), { action: "sync", watch: true });
  w.press("บันทึกตำแหน่ง");
  assert.equal(
    w.sent.filter((a) => a.action === "roles").length,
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
  assert.equal(
    w.box.querySelector(".gd-about")!.textContent,
    "มารวมทีมกัน",
    "the text written when creating is shown",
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
  assert.match(w.box.textContent, /รับที่กระดาน/);
});

test("G11.22 the roster stays where it was scrolled when members, numbers or tabs change, and a search starts at the top", (t) => {
  const many = (level: number) => [...three(), ...Array.from({ length: 9 }, (_, i) => member(`Member${i}`, "member", { level }))];
  const w = open(t, block(many(5), { capacity: 12 }));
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

test("G11.7 every refusal of the server has its own words", (t) => {
  for (const reason of [
    "name-empty",
    "name-too-short",
    "name-too-long",
    "name-bad-chars",
    "name-taken",
    "name-not-allowed",
    "text-too-long",
    "text-not-allowed",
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
  assert.match(w.box.textContent, /0 \/ 1 ภารกิจ/);
  const row = w.box.querySelector(".gqv-card");
  w.panel.progress({ level: 1, exp: 0, totalExp: 0, capacity: 10, quests: quests(card(), { ...weekly, count: 30 }) });
  assert.equal(w.box.querySelector(".gqv-card"), row);
  assert.match(w.box.textContent, /30 \/ 2,200/);
  w.panel.progress({ level: 1, exp: 200, totalExp: 200, capacity: 10, quests: quests(card(), { ...weekly, count: 2200, state: "done" }) });
  assert.match(w.box.textContent, /1 \/ 1 ภารกิจ/);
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
