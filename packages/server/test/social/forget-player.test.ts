// (G1.28 แชมป์ ทีม H 23 ธ.ค. 2026) ลบตัวละครแล้วเพื่อนที่ออนไลน์ไม่เห็นชื่อค้าง (SocialService.forgetPlayer)
// - รายชื่อของเพื่อน คำขอเข้า คำขอออก ตัดชื่อที่ลบในรอบส่งถัดไป โดยไม่ต้องเข้าเกมใหม่
// - ขอเป็นเพื่อน (ด้วยรหัสหรือชื่อ) และดูโปรไฟล์ = not-found · โหลดที่ค้างอยู่ตอนลบไม่ทำให้ชื่อกลับมา
// - คำขอที่ชนกับการลบทั้งสองลำดับไม่เหลือแถวในบันทึก (ตัวบันทึกปฏิเสธในรายการเดียวกัน)
// - ขั้นนี้ล้ม = การลบยังสำเร็จ (บันทึก log)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { S2C, type FriendResult, type FriendsSnapshot, type ProfileResult } from "@upclass/shared";
import { Accounts } from "../../src/auth/accounts.ts";
import { CharacterEntry } from "../../src/auth/character-entry.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import type { PartyRoomLink, SeatView } from "../../src/party/party-service.ts";
import type { FriendLedger } from "../../src/social/friend-ledger.ts";
import { SocialService } from "../../src/social/social-service.ts";
import { PresenceBoard } from "../../src/world/presence.ts";

const fastDerive = async (password: string, salt: string) => createHash("sha512").update(salt + "\0" + password).digest();
type Row = Record<string, unknown>;
let seq = 0;
const rid = () => `r-${++seq}`;

async function world(t: { after: (fn: () => unknown) => void }, opts: { ledger?: (real: FriendLedger) => FriendLedger; social?: () => { forgetPlayer(id: string): unknown } } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "g128-friends-"));
  const file = join(dir, "game.sqlite");
  const durable = createDurableServices(file, { sqlite: { checkpointWorker: false } });
  const accounts = new Accounts(file, Date.now, { derive: fastDerive });
  const ledger = opts.ledger ? opts.ledger(durable.save) : durable.save;
  const social = new SocialService({ ledger: () => ledger, autoPump: false, partyOf: () => null });
  const entry = new CharacterEntry(accounts, durable.save, { presence: () => new PresenceBoard(), social: opts.social ?? (() => social) });
  t.after(async () => {
    social.stop();
    accounts.close();
    await durable.save.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const a = accounts.session((await accounts.register("ownerone", "Test12345")).token)!.id;
  const b = accounts.session((await accounts.register("ownertwo", "Test12345")).token)!.id;
  for (const [acc, slot, name] of [[a, "main", "Aster"], [b, "main", "Bryn"], [b, "extra", "Cato"], [b, "third", "Dawn"]] as const) {
    assert.equal((await entry.create(acc, { slot, name, appearance: "F05:9:2" })).ok, true);
  }
  const id = (acc: string, slot: string) => (entry.named(accounts.slotKey(acc, slot)) as { player_id: string }).player_id;
  const ids = { aster: id(a, "main"), bryn: id(b, "main"), cato: id(b, "extra"), dawn: id(b, "third") };
  const sent: { sessionId: string; type: string; payload: any }[] = [];
  const seats: SeatView[] = [];
  const room: PartyRoomLink = { roomId: "room-1", mapId: () => "meadow-01", seats: () => seats, mp: () => undefined, send: (sessionId, type, payload) => void sent.push({ sessionId, type, payload }) };
  social.addRoom(room);
  const sit = (name: keyof typeof ids) => seats.push({ sessionId: "s-" + name, playerId: ids[name], name, level: 1, jobLevel: 1, hp: 1, maxHp: 1, disconnected: false, downAt: 0, x: 0, y: 0 });
  const last = <T>(name: string, type: string) => sent.filter((m) => m.sessionId === "s-" + name && m.type === type).at(-1)?.payload as T | undefined;
  const list = (name: string) => {
    const snap = last<FriendsSnapshot>(name, S2C.friends);
    return snap && { friends: snap.friends.map((f) => f.name), incoming: snap.incoming.map((r) => r.name), outgoing: snap.outgoing.map((r) => r.name) };
  };
  const friend = async (name: string, raw: Record<string, unknown>) => {
    await social.handleFriend(room, "s-" + name, { requestId: rid(), ...raw });
    return last<FriendResult>(name, S2C.friendResult)!;
  };
  const profile = async (name: string, raw: Record<string, unknown>) => {
    await social.handleProfile(room, "s-" + name, { requestId: rid(), ...raw });
    return last<ProfileResult>(name, S2C.profileResult)!;
  };
  const commit = (playerId: string, targetId: string, action: "request" | "accept") => durable.save.commitFriend({ playerId, targetId, action, blocked: false, now: Date.now() });
  const rowsWith = (playerId: string) =>
    Number((accounts.db.prepare("SELECT (SELECT COUNT(*) FROM friend_links WHERE player_id = ?1 OR friend_id = ?1) + (SELECT COUNT(*) FROM friend_requests WHERE from_id = ?1 OR to_id = ?1) AS n").get(playerId) as Row).n);
  const pump = async () => {
    await social.pump();
    await social.pump();
  };
  const remove = () => entry.delete(a, { slot: "main", name: "Aster" });
  const oldName = (name: string) => void accounts.db.prepare("UPDATE players SET name=?,name_key=? WHERE player_id=?").run(name, name, ids.aster);
  return { owner: a, oldName, last, durable, social, entry, ids, sit, list, friend, profile, commit, rowsWith, pump, remove, sent };
}

test("G1.28 an online friend's list drops the deleted name without relogging; requests by id and by name get not-found", async (t) => {
  const w = await world(t);
  const { aster, bryn, cato, dawn } = w.ids;
  assert.equal((await w.commit(aster, bryn, "request")).ok, true);
  assert.equal((await w.commit(bryn, aster, "accept")).ok, true);
  assert.equal((await w.commit(aster, cato, "request")).ok, true);
  assert.equal((await w.commit(dawn, aster, "request")).ok, true);
  w.sit("bryn");
  w.sit("cato");
  w.sit("dawn");
  await w.pump();
  assert.deepEqual(w.list("bryn"), { friends: ["Aster"], incoming: [], outgoing: [] });
  assert.deepEqual(w.list("cato"), { friends: [], incoming: ["Aster"], outgoing: [] });
  assert.deepEqual(w.list("dawn"), { friends: [], incoming: [], outgoing: ["Aster"] });
  assert.equal((await w.profile("dawn", { targetId: aster })).ok, true, "ก่อนลบ ดูโปรไฟล์ได้");

  assert.equal((await w.remove()).ok, true);
  // ไม่มีใครออกจากห้องหรือเข้าใหม่: รอบส่งถัดไปได้รายชื่อใหม่
  await w.pump();
  assert.deepEqual(w.list("bryn"), { friends: [], incoming: [], outgoing: [] });
  assert.deepEqual(w.list("cato"), { friends: [], incoming: [], outgoing: [] });
  assert.deepEqual(w.list("dawn"), { friends: [], incoming: [], outgoing: [] });
  assert.equal(w.social.snapshotOf(bryn)!.friends.length, 0);

  // ด้วยรหัสเดิม (บัตรที่เคยจำไว้) และด้วยชื่อ = not-found · ดูโปรไฟล์ = not-found · ไม่มีแถวใหม่ในบันทึก
  assert.equal((await w.friend("bryn", { action: "request", targetId: aster })).reason, "not-found");
  assert.equal((await w.friend("dawn", { action: "request", targetName: "Aster" })).reason, "not-found");
  assert.equal((await w.friend("cato", { action: "accept", targetId: aster })).reason, "not-found");
  assert.equal((await w.profile("dawn", { targetId: aster })).reason, "not-found");
  assert.equal(w.rowsWith(aster), 0);
});

test("G1.48 a name changed by the forced rename reaches friends, requests and profiles without anyone relogging", async (t) => {
  const w = await world(t);
  const { aster, bryn, cato } = w.ids;
  await w.commit(aster, bryn, "request");
  await w.commit(bryn, aster, "accept");
  await w.commit(aster, cato, "request");
  w.sit("bryn");
  w.sit("cato");
  await w.pump();
  assert.deepEqual(w.list("bryn")!.friends, ["Aster"]);
  w.oldName("ไอ้ควายดำ");
  assert.equal((await w.entry.rename(w.owner, { slot: "main", name: "Mira" })).ok, true);
  await w.pump();
  assert.deepEqual(w.list("bryn")!.friends, ["Mira"]);
  assert.deepEqual(w.list("cato")!.incoming, ["Mira"]);
  assert.equal((await w.profile("bryn", { targetId: aster })).ok, true);
  assert.doesNotMatch(JSON.stringify(w.last("bryn", S2C.profileResult)), /Aster|ควาย/);
});

test("G1.28 a graph load or card fetch in flight at the delete does not bring the name back", async (t) => {
  const held: { graphs: boolean; cards: boolean; release: (() => void)[] } = { graphs: false, cards: false, release: [] };
  const hold = <T>(on: boolean, value: Promise<T>): Promise<T> => (on ? new Promise<T>((r) => held.release.push(() => r(value))) : value);
  const w = await world(t, {
    ledger: (real) =>
      new Proxy(real, {
        get(target, prop, receiver) {
          const value = Reflect.get(target, prop, receiver);
          // ผลอ่านจากบันทึกตอนเรียก (ก่อนลบ) แต่ส่งถึงบริการทีหลัง
          if (prop === "friendGraph") return (id: string) => hold(held.graphs, target.friendGraph(id));
          if (prop === "playerCards") return (list: string[]) => hold(held.cards, target.playerCards(list));
          return typeof value === "function" ? value.bind(target) : value;
        },
      }),
  });
  const { aster, bryn, cato } = w.ids;
  assert.equal((await w.commit(aster, bryn, "request")).ok, true);
  assert.equal((await w.commit(bryn, aster, "accept")).ok, true);
  assert.equal((await w.commit(aster, cato, "request")).ok, true);

  // รายชื่อของ Bryn กำลังโหลด (ข้อมูลก่อนลบ) ตอนลบ
  held.graphs = true;
  w.sit("bryn");
  const first = w.social.pump();
  assert.equal(held.release.length, 1);
  const forgotten = (await w.remove()).ok;
  assert.equal(forgotten, true);
  held.graphs = false;
  for (const go of held.release.splice(0)) go();
  await first;
  await w.pump();
  assert.deepEqual(w.list("bryn"), { friends: [], incoming: [], outgoing: [] });

  // ชื่อของคนในรายชื่อกำลังโหลด (บัตรก่อนลบ) ตอนลบ: ใช้ Cato กับคำขอของตัวละครอีกตัว
  const w2 = await world(t, {
    ledger: (real) =>
      new Proxy(real, {
        get(target, prop, receiver) {
          const value = Reflect.get(target, prop, receiver);
          if (prop === "playerCards") return (list: string[]) => hold(held.cards, target.playerCards(list));
          return typeof value === "function" ? value.bind(target) : value;
        },
      }),
  });
  assert.equal((await w2.commit(w2.ids.aster, w2.ids.cato, "request")).ok, true);
  held.cards = true;
  w2.sit("cato");
  const loading = w2.social.pump();
  await new Promise((r) => setImmediate(r));
  assert.equal(held.release.length, 1, "กำลังโหลดชื่อ");
  assert.equal((await w2.remove()).ok, true);
  held.cards = false;
  for (const go of held.release.splice(0)) go();
  await loading;
  await w2.pump();
  assert.deepEqual(w2.list("cato"), { friends: [], incoming: [], outgoing: [] });
  assert.equal((await w2.profile("cato", { targetId: w2.ids.aster })).reason, "not-found", "บัตรที่มาทีหลังไม่ทำให้ดูโปรไฟล์ได้อีก");
});

test("G1.28 a friend request racing the delete leaves no row, in both orders", async (t) => {
  const w = await world(t);
  const { aster, bryn, dawn } = w.ids;
  w.sit("bryn");
  w.sit("dawn");
  await w.pump();
  // คำขอลงบันทึกก่อน แล้วจึงลบ: การลบล้างแถวของคำขอนั้น
  assert.equal((await w.friend("bryn", { action: "request", targetName: "Aster" })).outcome, "sent");
  assert.equal(w.rowsWith(aster), 1);
  // Dawn จำบัตรของ Aster ไว้แล้ว (ดูโปรไฟล์) · ลบเกิดหลังหาเป้าหมาย ก่อนบันทึกคำขอ: ตัวบันทึกปฏิเสธในรายการเดียวกัน
  assert.equal((await w.profile("dawn", { targetId: aster })).ok, true);
  const racing = w.friend("dawn", { action: "request", targetId: aster });
  const deleting = w.remove();
  assert.equal((await deleting).ok, true);
  assert.equal((await racing).reason, "not-found");
  assert.equal(w.rowsWith(aster), 0);
  await w.pump();
  assert.deepEqual(w.list("bryn"), { friends: [], incoming: [], outgoing: [] });

  // ตัวบันทึกเอง: ขอถึง ขอจาก และตอบรับคำขอจากตัวละครที่ลบ = not-found ไม่เขียนแถว
  assert.deepEqual(await w.commit(bryn, aster, "request"), { ok: false, reason: "not-found" });
  assert.deepEqual(await w.commit(aster, dawn, "request"), { ok: false, reason: "not-found" });
  assert.deepEqual(await w.commit(dawn, aster, "accept"), { ok: false, reason: "not-found" });
  assert.equal(w.rowsWith(aster), 0);
});

test("G1.28 a failure while forgetting never turns a successful delete into an error", async (t) => {
  const errors: unknown[][] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => void errors.push(args);
  t.after(() => (console.error = original));
  const thrown = await world(t, { social: () => ({ forgetPlayer: () => { throw new Error("boom"); } }) });
  assert.equal((await thrown.remove()).ok, true);
  const rejected = await world(t, { social: () => ({ forgetPlayer: () => Promise.reject(new Error("later")) }) });
  assert.equal((await rejected.remove()).ok, true);
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(errors.filter((e) => String(e[0]).startsWith("[delete-character]")).map((e) => (e[1] as Error).message), ["boom", "later"]);
});
