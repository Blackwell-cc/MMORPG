// (G15.73) ตัวเลขแจ้งเตือนบนปุ่ม: บันทึกอัปเดต ตลาด รางวัล และผลรวมบนปุ่มเมนูมือถือ
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cleanSettings } from "@upclass/shared/player-settings.ts";
import { newsProblems, UPDATE_NEWS } from "@upclass/shared/update-news.ts";
import { countUnread, DAILY_ASK_MIN_MS, dailyAskIn, GuildRoundSeen, NewsRead, rewardsReady, SoldSeen } from "../src/logic/button-notices.ts";

class Mem {
  readonly map = new Map<string, string>();
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
}
const LIST = ["2027-01-03-c", "2027-01-02-b", "2027-01-02-a", "2027-01-01-z"].map((id) => ({ id, date: id.slice(0, 10) }));
const yes = () => true;

test("unread news: counted from the last one read, never the whole history", () => {
  assert.deepEqual(LIST.map((n) => countUnread(n.id, LIST)), [0, 1, 2, 3]);
  assert.equal(countUnread(undefined, LIST), 1);
  assert.equal(countUnread(undefined, []), 0);
  // ถอยไปรุ่นก่อน: รหัสที่อ่านใหม่กว่าทุกอย่างในหน้านี้
  assert.equal(countUnread("2027-01-09-x", LIST), 0);
  assert.equal(countUnread("2027-01-03-zz", LIST), 0);
  // รายการเก่าถูกเอาออกจากไฟล์
  assert.equal(countUnread("2026-12-31-old", LIST), 4);
  assert.equal(countUnread("odd", LIST), 1);
  assert.deepEqual(newsProblems(), []);
  for (const n of UPDATE_NEWS) assert.equal(cleanSettings({ newsRead: n.id }).newsRead, n.id);
});

test("an old account starts at 1, a new character at 0, and opening the log clears it for good", () => {
  const old = new Mem(), a = new NewsRead(old, yes, LIST);
  assert.equal(a.unread, undefined);
  assert.equal(a.begin(23), true);
  assert.equal(a.unread, 1);
  assert.equal(a.begin(23), false, "counted once per page");
  // ไม่เปิดอ่าน แล้วมีอัปเดตเพิ่ม: สะสม ไม่ค้างที่ 1
  const more = [{ id: "2027-01-05-d", date: "2027-01-05" }, ...LIST], b = new NewsRead(old, yes, more);
  b.begin(23); assert.equal(b.unread, 2);
  b.readAll(); assert.equal(b.unread, 0);
  const c = new NewsRead(old, yes, more); c.begin(23); assert.equal(c.unread, 0);
  // ถอยรุ่นแล้วเปิดอ่าน: ไม่ทับค่าที่ใหม่กว่า
  const back = new NewsRead(old, yes, LIST); back.begin(23); assert.equal(back.unread, 0); back.readAll();
  const again = new NewsRead(old, yes, more); again.begin(23); assert.equal(again.unread, 0);

  const fresh = new Mem(), n = new NewsRead(fresh, yes, LIST);
  n.begin(1); assert.equal(n.unread, 0);
  const later = new NewsRead(fresh, yes, LIST); later.begin(12); assert.equal(later.unread, 0, "levelling up does not bring old news");
});

test("nothing is counted or written before the account answers", () => {
  const mem = new Mem(); let ready = false;
  const n = new NewsRead(mem, () => ready, LIST);
  assert.equal(n.begin(20), false); assert.equal(n.unread, undefined); assert.equal(mem.map.size, 0);
  n.readAll();
  ready = true; n.begin(20);
  assert.equal(n.unread, 0, "opened while waiting counts as read");
  const s = new SoldSeen(() => "main", mem, () => false);
  s.receive([{ side: "sell", at: 5 }]); assert.equal(s.unseen, 0); s.view();
  assert.equal(mem.map.size, 1);
});

test("a browser that cannot store anything still clears the number on this page", () => {
  const n = new NewsRead({ getItem: () => null, setItem: () => { throw new Error("full"); } }, yes, LIST);
  n.begin(9); assert.equal(n.unread, 1); n.readAll(); assert.equal(n.unread, 0);
});

test("market: only sales made after the last look, per character", () => {
  const mem = new Mem(); let slot = "main";
  const s = new SoldSeen(() => slot, mem, yes);
  assert.equal(s.unseen, 0);
  s.receive([{ side: "sell", at: 100 }, { side: "buy", at: 200 }]);
  assert.equal(s.unseen, 0, "sales from before this feature are not news");
  s.receive([{ side: "sell", at: 300 }, { side: "sell", at: 250 }, { side: "buy", at: 400 }, { side: "sell", at: 100 }]);
  assert.equal(s.unseen, 2);
  const reload = new SoldSeen(() => slot, mem, yes);
  reload.receive([{ side: "sell", at: 300 }, { side: "sell", at: 250 }, { side: "sell", at: 100 }]);
  assert.equal(reload.unseen, 2, "still waiting after a refresh");
  reload.view(); assert.equal(reload.unseen, 0);
  slot = "extra";
  const other = new SoldSeen(() => slot, mem, yes);
  other.receive([]); assert.equal(other.unseen, 0);
  other.receive([{ side: "sell", at: 50 }]); assert.equal(other.unseen, 1, "a first sale counts");
});

test("G11.121 guild quests: a day and a week nothing was picked for, per character, never before the account answers", () => {
  const mem = new Mem(), end = Date.UTC(2027, 0, 4, 17), day = 86_400_000;
  let slot = "main", ready = true;
  const s = new GuildRoundSeen(() => slot, mem, () => ready);
  const snap = (role: "leader" | "officer" | "member", ids: [string, "daily" | "weekly"][] = [], later = 0) => ({
    selfId: "me", members: [{ playerId: "me", name: "me", level: 9, role, online: true, lastSeenAt: 0 }],
    quests: { cards: ids.map(([id, period]) => ({ id, period, kind: "hunt" as const, count: 0, goal: 9, exp: 1, state: "active" as const })), dailyEndsAt: end + later * day, weeklyEndsAt: end + 6 * day },
  });
  assert.deepEqual([s.unseen(snap("leader")), s.unseen(snap("officer")), s.unseen(snap("member"))], [2, 2, 0]);
  assert.equal(s.unseen(snap("leader", [["2027-01-04:hunt", "daily"]])), 1, "today is picked");
  assert.equal(s.unseen(snap("leader", [["2027-01-03:hunt", "daily"]])), 2, "a card left from yesterday is not today's pick");
  assert.equal(s.unseen(snap("leader", ["a", "b", "c"].map((x) => [`2027-01-03:${x}`, "daily"]))), 1, "three left over: no place, nothing to pick");
  ready = false;
  s.view(snap("leader"));
  assert.equal(s.unseen(snap("leader")), 0);
  ready = true;
  s.view(snap("member"));
  assert.equal(s.unseen(snap("leader")), 2, "looked at as a member, then made an officer");
  s.view(snap("leader"));
  assert.equal(s.unseen(snap("leader")), 0);
  assert.equal(new GuildRoundSeen(() => slot, mem, yes).unseen(snap("leader", [], 1)), 1, "the next day, also after a refresh");
  slot = "extra";
  assert.equal(s.unseen(snap("leader")), 2);
});

test("rewards: one while today's reward can be taken; the next question comes after midnight and never often", () => {
  const day = (claimDay: number | null) => ({ claimed: true, daily: { claimed: 1, claimDay, nextResetAt: 0 } });
  assert.equal(rewardsReady(day(2)), 1);
  assert.equal(rewardsReady(day(null)), 0);
  assert.equal(rewardsReady({ claimed: false }), 1);
  assert.equal(rewardsReady({ claimed: true }), 0);
  assert.equal(dailyAskIn(1_000_000_000, 0, 0), 1_000_005_000);
  assert.equal(dailyAskIn(1000, 9_000_000, 0), DAILY_ASK_MIN_MS, "a fast clock does not ask again and again");
  assert.ok(dailyAskIn(1e15, 0, 1) < 2 ** 31);
});

test("bad stored values are dropped", () => {
  assert.deepEqual(cleanSettings({ newsRead: "<b>", soldSeen: -1 }), {});
  assert.deepEqual(cleanSettings({ newsRead: "a".repeat(41), soldSeen: 1.5 }), {});
  assert.deepEqual(cleanSettings({ newsRead: 5, soldSeen: "9" }), {});
  assert.deepEqual(cleanSettings({ newsRead: "2027-01-01-a", soldSeen: 0 }), { newsRead: "2027-01-01-a", soldSeen: 0 });
});

test("the HUD opens the log and the market through the functions that clear the numbers", () => {
  const hud = readFileSync(new URL("../src/art/hud/art-hud.ts", import.meta.url), "utf8");
  assert.equal(hud.match(/patchNotes\.open\(\)/g)?.length, 1);
  assert.equal(hud.match(/market\?\.open\(access\)/g)?.length, 1);
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /this\.hud\.unreadNews\?\.\(me\.level\)/);
});
