// ปาร์ตี้ฝั่งเครื่องผู้เล่น (G11.2 G11.12 แชมป์ ทีม E): แถวสมาชิก สถานะ ทิศ ระยะ เมนู ข้อความ ของดรอปของปาร์ตี้
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isPartyListing, type PartyMemberView, type PartyView } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import {
  arrowFor,
  barText,
  memberActions,
  hudRows,
  levelGapText,
  memberRows,
  metersBetween,
  PARTY_GIFT_BOTTOM,
  PARTY_HUD,
  PARTY_TH,
  partyEventText,
  partyFailText,
  partyFramePlace,
  pct,
  reviveSeconds,
  seatsTaken,
  sharingExample,
  sharingNext,
  type RowContext,
} from "../src/logic/party.ts";
import { blockRects, hudLayout } from "../src/art/hud/v34-layout.ts";
import { dropClaim, dropHidden } from "../src/logic/world-rules.ts";

const member = (playerId: string, over: Partial<PartyMemberView> = {}): PartyMemberView => ({
  playerId,
  name: playerId.toUpperCase(),
  level: 5,
  jobLevel: 1,
  hp: 100,
  maxHp: 100,
  mp: 50,
  maxMp: 50,
  mapId: "meadow-01",
  online: true,
  down: false,
  downAt: 0,
  leader: false,
  following: "",
  joinedAt: 0,
  ...over,
});

const party = (members: PartyMemberView[], leaderId = members[0]!.playerId): PartyView => ({
  partyId: "p1",
  leaderId,
  max: 5,
  rules: { exp: "equal", loot: "personal", version: 1 },
  members: members.map((m) => ({ ...m, leader: m.playerId === leaderId })),
  pending: [],
});

const ctx = (over: Partial<RowContext> = {}): RowContext => ({
  selfId: "a",
  mapId: "meadow-01",
  serverNow: 10_000,
  selfPos: { x: 0, y: 0 },
  posOf: () => ({ x: 300, y: 400 }),
  mapName: (id) => (id === "town-01" ? "เมือง" : id),
  ...over,
});

test("rows keep join order and mark self, leader, range from room positions", () => {
  const rows = memberRows(party([member("a"), member("b"), member("c")], "b"), ctx());
  assert.deepEqual(
    rows.map((r) => r.playerId),
    ["a", "b", "c"],
  );
  assert.equal(rows[0]!.self, true);
  assert.equal(rows[0]!.range, undefined, "no arrow for ourselves");
  assert.equal(rows[1]!.leader, true);
  assert.equal(rows[1]!.state.kind, "leader");
  // 300,400 = 500 หน่วย = 10 ม. ลงขวา
  assert.deepEqual(rows[2]!.range, { arrow: "↘", meters: 500 / PARTY_HUD.unitsPerMeter });
});

test("state priority: offline > down > away > low > leader > following", () => {
  const view = party(
    [
      member("a"),
      member("off", { online: false, hp: 1 }),
      member("down", { down: true, downAt: 9_000, hp: 0 }),
      member("away", { mapId: "town-01", hp: 1 }),
      member("low", { hp: 30 }),
    ],
    "low",
  );
  const kinds = memberRows(view, ctx()).map((r) => r.state.kind);
  assert.deepEqual(kinds, ["none", "offline", "down", "away", "low"]);
  const rows = memberRows(view, ctx());
  assert.equal(rows[3]!.state.text, "เมือง");
  assert.equal(rows[3]!.range, undefined, "no distance across maps");
  assert.equal(rows[1]!.range, undefined, "no distance for offline members");
});

test("following shows when nothing more urgent", () => {
  const rows = memberRows(party([member("a"), member("b", { following: "a" })]), ctx());
  assert.equal(rows[1]!.state.kind, "following");
});

test("revive countdown uses downAt + DEATH.autoTownMs (G3.7)", () => {
  assert.equal(reviveSeconds(0, 5_000), 0);
  assert.equal(reviveSeconds(10_000, 10_000), Math.ceil(DEATH.autoTownMs / 1000));
  assert.equal(reviveSeconds(10_000, 10_000 + DEATH.autoTownMs + 1), 0);
  // เลย 3 วินาทีของกติกาเดิมแล้วยังเลือกอยู่ = ยังนับ · ครบ 30 วินาที = กำลังกลับเมือง
  assert.equal(PARTY_TH.reviving(reviveSeconds(10_000, 10_000 + 3_001)), "รอฟื้น 27 วิ");
  assert.equal(PARTY_TH.reviving(reviveSeconds(10_000, 10_000 + DEATH.autoTownMs)), "กำลังกลับเมือง…");
});

test("arrows cover 8 directions with screen y pointing down", () => {
  assert.equal(arrowFor(1, 0), "→");
  assert.equal(arrowFor(0, 1), "↓");
  assert.equal(arrowFor(-1, 0), "←");
  assert.equal(arrowFor(0, -1), "↑");
  assert.equal(arrowFor(1, -1), "↗");
  assert.equal(arrowFor(-1, 1), "↙");
  assert.equal(arrowFor(0, 0), "•");
  assert.equal(metersBetween({ x: 0, y: 0 }, { x: 3, y: 4 }), 0);
});

test("bars show server values, unknown shows a dash", () => {
  assert.equal(barText(200, 215), "200/215");
  assert.equal(barText(-1, -1), "—");
  assert.equal(pct(0.5), "50%");
  assert.equal(pct(-1), "—");
  const rows = memberRows(party([member("a"), member("b", { hp: -1, maxHp: -1 })]), ctx());
  assert.equal(rows[1]!.hpFrac, -1);
});

test("member menu: leader can lead/kick, others only follow; follow needs same map", () => {
  const view = party([member("a"), member("b"), member("c", { mapId: "town-01" })], "a");
  const rows = memberRows(view, ctx());
  assert.deepEqual(memberActions(view, "a", rows[1]!), { follow: true, unfollow: false, lead: true, kick: true });
  assert.deepEqual(memberActions(view, "a", rows[2]!), { follow: false, unfollow: false, lead: true, kick: true });
  const asB = memberRows(view, ctx({ selfId: "b" }));
  assert.deepEqual(memberActions(view, "b", asB[0]!), { follow: true, unfollow: false, lead: false, kick: false });
  const following = party([member("a"), member("b", { following: "a" })], "a");
  const fr = memberRows(following, ctx({ selfId: "b" }));
  assert.deepEqual(memberActions(following, "b", fr[0]!), { follow: false, unfollow: true, lead: false, kick: false });
  const off = party([member("a"), member("b", { online: false })], "a");
  assert.equal(memberActions(off, "a", memberRows(off, ctx())[1]!).lead, false, "cannot hand lead to an offline member");
});

test("G11.115 ออฟไลน์เกิน 10 นาที: กรอบบนจอไม่แสดง หน้าต่างปาร์ตี้ยังมีแถว และที่นั่งนับเป็นที่ว่าง", () => {
  const view = party([member("a"), member("b"), member("c", { online: false }), member("d", { online: false, longOffline: true }), member("e", { mapId: "town-01" })]);
  const rows = memberRows(view, ctx());
  assert.deepEqual(rows.map((r) => r.playerId), ["a", "b", "c", "d", "e"]);
  assert.deepEqual(rows[3]!.state, { kind: "offline", text: PARTY_TH.offline });
  assert.deepEqual(hudRows(rows).map((r) => r.playerId), ["b", "c", "e"]);
  assert.equal(seatsTaken(view), 4);
});

test("G11.116 ค้นหาปาร์ตี้: ช่วงเลเวล ปุ่มตามที่หัวหน้าเลือก และทุกตัวเลือกมีข้อความบอกผล", () => {
  assert.equal(PARTY_TH.levels(24, 24), "สมาชิก Lv. 24");
  assert.equal(PARTY_TH.levels(12, 50), "สมาชิก Lv. 12–50");
  assert.deepEqual([PARTY_TH.join.ask, PARTY_TH.join.open], ["ขอเข้าร่วม", "เข้าร่วมเลย"]);
  for (const l of ["closed", "ask", "open"] as const) {
    assert.equal(isPartyListing(l), true);
    assert.ok(PARTY_TH.listing[l] && PARTY_TH.listingSet[l]);
  }
  for (const l of [undefined, "", "toString", 1]) assert.equal(isPartyListing(l), false);
});

test("G11.116 รายชื่อปาร์ตี้เตือนเมื่อเลเวลห่างจากหัวหน้าจนแบ่ง EXP ได้น้อยลง ตามกติกา G11.117", () => {
  const at = (mine: number | undefined, leaderLevel: number, exp: "equal" | "contribution" | "killer" = "equal") => levelGapText(mine, { leaderLevel, exp });
  assert.equal(at(20, 25), "");
  assert.match(at(20, 29), /เหลือ 60%/);
  assert.match(at(29, 20, "killer"), /เหลือ 60%/);
  assert.match(at(20, 35), /ไม่ได้ EXP/);
  assert.equal(at(20, 50, "contribution"), "", "each keeps what they dealt");
  assert.equal(at(undefined, 50), "");
});

test("texts: every fail reason and event has Thai text", () => {
  for (const r of ["not-leader", "full", "not-online", "rules-changed", "invite-expired"] as const) {
    assert.ok(partyFailText(r).length > 0);
    assert.notEqual(partyFailText(r), partyFailText(undefined), r);
  }
  assert.notEqual(partyFailText("not-listed"), partyFailText(undefined));
  assert.match(partyEventText({ kind: "joined", name: "B" }), /B/);
  assert.match(partyEventText({ kind: "kicked", name: "A", you: true }), /คุณ/);
  for (const exp of ["equal", "contribution", "killer"] as const)
    for (const loot of ["personal", "first-come", "random", "equal"] as const) assert.match(sharingExample(exp, loot), /\n/);
});

test("drops: party first-come counts as mine, others' personal drops are hidden", () => {
  const shared = { priorityOwnerId: "b", priorityUntil: 20_000, priorityParty: "p1" };
  assert.equal(dropClaim(shared, "a", 10_000, "p1"), "mine");
  assert.equal(dropClaim(shared, "z", 10_000, "p2"), "other");
  assert.equal(dropClaim(shared, "z", 10_000), "other");
  assert.equal(dropClaim(shared, "z", 20_000), "free");
  assert.equal(dropClaim({ priorityOwnerId: "a", priorityUntil: 20_000 }, "a", 10_000), "mine");
  assert.equal(dropHidden({ priorityOwnerId: "b", personal: true }, "a"), true);
  assert.equal(dropHidden({ priorityOwnerId: "a", personal: true }, "a"), false);
  assert.equal(dropHidden({ priorityOwnerId: "b" }, "a"), false);
});

test("(G11.64) กรอบปาร์ตี้อยู่ใต้ปุ่มรับชุดบัฟเมื่อยังไม่กดรับ และไม่ทับแชท", () => {
  const css = readFileSync(new URL("../src/ui/boost-strip.css", import.meta.url), "utf8"), strip = readFileSync(new URL("../src/ui/boost-strip.ts", import.meta.url), "utf8");
  const top = Number(/giftSlot\.style\.top="(\d+)px"/.exec(strip)?.[1]), tall = Number(/\.boost-gift \{[^}]*height: (\d+)px/.exec(css)?.[1]);
  assert.ok(PARTY_GIFT_BOTTOM >= top + tall + 6, `ปุ่มจบที่ ${top + tall}`);
  for (const [w, h] of [[1366, 650], [1366, 768], [1920, 1080]] as const) for (const percent of [50, 85, 110]) for (let n = 1; n <= 4; n++) {
    const p = partyFramePlace(w, h, percent, n, true), r = blockRects(w, h, percent), s = hudLayout(w, h, percent).canvas;
    assert.ok(p.y >= Math.round(r.status.y + (top + tall) * s), `${w}×${h} ${percent}% ใต้ปุ่ม`);
    if (h >= 768) assert.ok(p.bottom <= p.chatTop, `${w}×${h} ${percent}% ${n} ไม่ทับแชท`);
    assert.ok(p.y >= partyFramePlace(w, h, percent, n).y);
  }
});

test("กรอบ HUD C ซ้าย: ตรงภาพที่ 85% บน 1920×1080 และไม่ทับแชททุกขนาด HUD 50–110% (ทีม ข ลดขั้นต่ำเป็น 50)", () => {
  const spec = partyFramePlace(1920, 1080, 85, 1);
  assert.deepEqual([spec.x, spec.y, spec.scale], [25, 231, 1], "C-left.jpg: x 25 y 231 กว้าง 296 ที่ HUD 85%");
  for (const [w, h] of [[1366, 768], [1920, 1080]] as const) {
    for (const percent of [50, 60, 75, 85, 100, 110]) {
      for (let n = 1; n <= 4; n++) {
        const p = partyFramePlace(w, h, percent, n);
        const at = `${w}×${h} HUD ${percent}% ${n} แถว`;
        assert.ok(p.y >= p.statusBottom, `${at}: อยู่ใต้กรอบตัวละคร`);
        assert.ok(p.bottom <= p.chatTop, `${at}: ไม่ทับแชท (ล่าง ${p.bottom.toFixed(0)} แชท ${p.chatTop.toFixed(0)})`);
        assert.ok(p.fit >= 1 && p.fit <= n, `${at}: แสดงอย่างน้อย 1 แถว`);
      }
    }
  }
  // HUD เล็กลง = กรอบเล็กลงตาม และ 4 แถวเต็มพอที่บนจอ 1366 (ไม่ต้องย่อ)
  const small = partyFramePlace(1366, 768, 50, 4);
  assert.ok(small.scale < 0.6 && !small.compact && small.fit === 4);
  // ทุกแถวพอที่แล้ว ไม่ต้องเผื่อบรรทัด +N (เคยซ่อนแถวสุดท้ายทั้งที่พอ)
  assert.equal(partyFramePlace(1920, 1080, 85, 4).fit, 4);
});

test("G11.65 ลูกปาร์ตี้เปิดกล่องแบ่ง EXP และของดรอปแล้วกล่องไม่ปิดเองตอนข้อมูลใหม่มา · หัวหน้ากำลังเลือกไม่ถูกทับ", () => {
  assert.equal(sharingNext(false, true, false), "show");
  assert.equal(sharingNext(true, true, true), "keep");
  assert.equal(sharingNext(false, true, true), "close", "ได้เป็นหัวหน้าระหว่างเปิด");
  assert.equal(sharingNext(true, true, false), "close", "โอนหัวหน้าไปแล้ว");
  assert.equal(sharingNext(false, false, false), "close", "ออกจากปาร์ตี้");
  const ui = readFileSync(new URL("../src/ui/party-ui.ts", import.meta.url), "utf8");
  assert.doesNotMatch(ui, /leaderId !== selfId\) this\.sharing\.close/);
});
