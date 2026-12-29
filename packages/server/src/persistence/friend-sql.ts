// เพื่อนและคำขอบน SQLite (ฐานข้อมูลรุ่น 11 · G11.17 G11.19 G11.21 · แชมป์ ทีม E 16 ธ.ค. 2026)
// SqliteSaveBackend เรียกฟังก์ชันเหล่านี้ภายใน #transaction ของตัวเอง (synchronous ทั้งหมด) · ตารางดู schema.ts รุ่น 11
import type { DatabaseSync, StatementSync } from "node:sqlite";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { decideFriend, type FriendStep } from "@upclass/shared/rules/friends.ts";
import { FRIENDS } from "@upclass/shared/data/friends.ts";
import type { FriendFailReason, FriendOutcome } from "@upclass/shared";
import { avatarText } from "@upclass/shared/avatar.ts";
import { noviceClassOf } from "@upclass/shared/rules/novice.ts";
import { liveSql } from "./deleted-character.ts";
import { linkedFor, type BlockEntry, type FriendCommit, type FriendGraph, type NameLookup, type PlayerCard } from "../social/friend-ledger.ts";

type Row = Record<string, unknown>;

export interface FriendStatements {
  link: StatementSync;
  links: StatementSync;
  countLinks: StatementSync;
  request: StatementSync;
  outgoing: StatementSync;
  incoming: StatementSync;
  countOut: StatementSync;
  countIn: StatementSync;
  insertLink: StatementSync;
  deleteLinks: StatementSync;
  insertRequest: StatementSync;
  deleteRequest: StatementSync;
  setStar: StatementSync;
  card: StatementSync;
  worn: StatementSync;
  byKey: StatementSync;
  byName: StatementSync;
  blocks: StatementSync;
  blockEither: StatementSync;
  insertBlock: StatementSync;
  deleteBlock: StatementSync;
  result: StatementSync;
  putResult: StatementSync;
  pruneResults: StatementSync;
  pruneBlocks: StatementSync;
}

export function prepareFriendStatements(db: DatabaseSync): FriendStatements {
  return {
    link: db.prepare("SELECT favorite, created_at FROM friend_links WHERE player_id = ? AND friend_id = ?"),
    links: db.prepare("SELECT friend_id, favorite, created_at FROM friend_links WHERE player_id = ? ORDER BY created_at, friend_id"),
    countLinks: db.prepare("SELECT COUNT(*) AS n FROM friend_links WHERE player_id = ?"),
    request: db.prepare("SELECT created_at FROM friend_requests WHERE from_id = ? AND to_id = ?"),
    outgoing: db.prepare("SELECT to_id AS other, created_at FROM friend_requests WHERE from_id = ? ORDER BY created_at, to_id"),
    incoming: db.prepare("SELECT from_id AS other, created_at FROM friend_requests WHERE to_id = ? ORDER BY created_at, from_id"),
    countOut: db.prepare("SELECT COUNT(*) AS n FROM friend_requests WHERE from_id = ?"),
    countIn: db.prepare("SELECT COUNT(*) AS n FROM friend_requests WHERE to_id = ?"),
    // แถวฝั่งเดียว (แก้ไฟล์มือเท่านั้น) ไม่ทำให้เป็นเพื่อนพัง: link เติมฝั่งที่ขาด คงแถวเดิม
    insertLink: db.prepare("INSERT INTO friend_links (player_id, friend_id, favorite, created_at) VALUES (?, ?, 0, ?) ON CONFLICT DO NOTHING"),
    deleteLinks: db.prepare("DELETE FROM friend_links WHERE (player_id = ? AND friend_id = ?) OR (player_id = ? AND friend_id = ?)"),
    insertRequest: db.prepare("INSERT INTO friend_requests (from_id, to_id, created_at) VALUES (?, ?, ?)"),
    deleteRequest: db.prepare("DELETE FROM friend_requests WHERE from_id = ? AND to_id = ?"),
    setStar: db.prepare("UPDATE friend_links SET favorite = ? WHERE player_id = ? AND friend_id = ?"),
    // (G1.28 แชมป์ ทีม H) ตัวละครที่ลบแล้ว (deleted-character.ts) ไม่มีบัตร ค้นชื่อไม่เจอ และไม่อยู่ในรายการบล็อก (แถวยังอยู่ในเซฟ)
    card: db.prepare(`SELECT player_id, name, level, updated_at, job_id, (SELECT look FROM player_appearance a WHERE a.player_id = players.player_id) AS look FROM players WHERE player_id = ? AND ${liveSql()}`),
    // (G11.61) ของที่สวมอยู่ ใช้วาดภาพตัวจริงของคนที่ออฟไลน์
    worn: db.prepare("SELECT slot, item_type_id FROM equipped_items WHERE player_id = ?"),
    byKey: db.prepare("SELECT player_id FROM players WHERE name_key = ?"),
    byName: db.prepare(`SELECT player_id FROM players WHERE name = ? AND ${liveSql()} LIMIT 2`),
    blocks: db.prepare(
      `SELECT b.blocked_id, p.name, b.created_at FROM chat_blocks b JOIN players p ON p.player_id = b.blocked_id WHERE b.blocker_id = ? AND ${liveSql("p")} ORDER BY b.created_at, b.blocked_id`,
    ),
    blockEither: db.prepare("SELECT 1 FROM chat_blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?) LIMIT 1"),
    insertBlock: db.prepare("INSERT INTO chat_blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING"),
    deleteBlock: db.prepare("DELETE FROM chat_blocks WHERE blocker_id = ? AND blocked_id = ?"),
    result: db.prepare("SELECT ok, outcome, reason FROM friend_results WHERE player_id = ? AND request_id = ?"),
    putResult: db.prepare(
      "INSERT INTO friend_results (player_id, request_id, action, target_id, ok, outcome, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ),
    pruneResults: db.prepare(
      "DELETE FROM friend_results WHERE player_id = ? AND rowid NOT IN (SELECT rowid FROM friend_results WHERE player_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?)",
    ),
    pruneBlocks: db.prepare(
      "DELETE FROM chat_blocks WHERE blocker_id = ? AND rowid NOT IN (SELECT rowid FROM chat_blocks WHERE blocker_id = ? ORDER BY (blocked_id = ?) DESC, created_at DESC, rowid DESC LIMIT ?)",
    ),
  };
}

const n = (row: Row | undefined, key: string): number => Number(row?.[key] ?? 0);
const s = (row: Row, key: string): string => String(row[key]);

export function readFriendGraph(q: FriendStatements, playerId: string): FriendGraph {
  return {
    friends: (q.links.all(playerId) as Row[]).map((r) => ({ friendId: s(r, "friend_id"), favorite: n(r, "favorite") === 1, since: n(r, "created_at") })),
    incoming: (q.incoming.all(playerId) as Row[]).map((r) => ({ playerId: s(r, "other"), at: n(r, "created_at") })),
    outgoing: (q.outgoing.all(playerId) as Row[]).map((r) => ({ playerId: s(r, "other"), at: n(r, "created_at") })),
  };
}

/** อ่านคู่ ตัดสิน เขียน · ต้องเรียกใน BEGIN IMMEDIATE ของตัวบันทึก */
export function commitFriendSql(q: FriendStatements, input: FriendCommit): FriendStep {
  const { playerId: a, requestId } = input;
  if (requestId) {
    const prior = q.result.get(a, requestId) as Row | undefined;
    if (prior) return n(prior, "ok") === 1 ? { ok: true, outcome: prior.outcome as FriendOutcome, ops: [] } : { ok: false, reason: prior.reason as FriendFailReason };
  }
  const step = decideAndApply(q, input);
  if (requestId && q.card.get(a)) {
    q.putResult.run(a, requestId, input.action, input.targetId, step.ok ? 1 : 0, step.ok ? step.outcome : null, step.ok ? null : step.reason, input.now);
    q.pruneResults.run(a, a, FRIENDS.requestMemory);
  }
  return step;
}

function decideAndApply(q: FriendStatements, input: FriendCommit): FriendStep {
  const { playerId: a, targetId: b, now } = input;
  if (a === b) return { ok: false, reason: "self" };
  if (!q.card.get(a) || !q.card.get(b)) return { ok: false, reason: "not-found" };
  const step = decideFriend(
    input.action,
    {
      linked: linkedFor(input.action, q.link.get(a, b) !== undefined, q.link.get(b, a) !== undefined),
      aSent: q.request.get(a, b) !== undefined,
      bSent: q.request.get(b, a) !== undefined,
      aFriends: n(q.countLinks.get(a) as Row, "n"),
      bFriends: n(q.countLinks.get(b) as Row, "n"),
      aOutgoing: n(q.countOut.get(a) as Row, "n"),
      bIncoming: n(q.countIn.get(b) as Row, "n"),
    },
    input.blocked || q.blockEither.get(a, b, b, a) !== undefined,
    input.on ?? true,
  );
  if (!step.ok) return step;
  for (const op of step.ops) {
    switch (op.op) {
      case "link":
        q.insertLink.run(a, b, now);
        q.insertLink.run(b, a, now);
        break;
      case "unlink":
        q.deleteLinks.run(a, b, b, a);
        break;
      case "send":
        q.insertRequest.run(a, b, now);
        break;
      case "drop":
        if (op.from === "a") q.deleteRequest.run(a, b);
        else q.deleteRequest.run(b, a);
        break;
      case "star":
        q.setStar.run(op.on ? 1 : 0, a, b);
        break;
    }
  }
  return step;
}

export function playerCardsSql(q: FriendStatements, ids: readonly string[]): PlayerCard[] {
  const out: PlayerCard[] = [];
  for (const id of new Set(ids)) {
    const r = q.card.get(id) as Row | undefined;
    if (!r) continue;
    const worn = new Map((q.worn.all(id) as Row[]).map((w) => [s(w, "slot"), s(w, "item_type_id")]));
    const avatar = avatarText(noviceClassOf(s(r, "job_id")), r.look, (slot) => worn.get(slot));
    out.push({ playerId: s(r, "player_id"), name: s(r, "name"), level: n(r, "level"), avatar, lastActiveAt: n(r, "updated_at") });
  }
  return out;
}

export function findPlayerByNameSql(q: FriendStatements, name: string): NameLookup {
  const raw = name.trim();
  if (!raw) return undefined;
  const chosen = q.byKey.get(playerNameKey(raw)) as Row | undefined;
  if (chosen) return { playerId: s(chosen, "player_id") };
  const plain = q.byName.all(raw) as Row[];
  if (plain.length > 1) return "ambiguous";
  return plain.length === 1 ? { playerId: s(plain[0]!, "player_id") } : undefined;
}

export function blockListSql(q: FriendStatements, playerId: string): BlockEntry[] {
  return (q.blocks.all(playerId) as Row[]).map((r) => ({ playerId: s(r, "blocked_id"), name: s(r, "name"), at: n(r, "created_at") }));
}

/** ต้องเรียกใน BEGIN IMMEDIATE ของตัวบันทึก */
/** keep = บล็อกได้สูงสุดกี่คน (เต็มแล้วตัดคนเก่าสุดในรายการเดียวกัน คนที่เพิ่งบล็อกไม่ถูกตัด) · ไม่ส่ง = ไม่จำกัด */
export function setBlockSql(q: FriendStatements, blockerId: string, blockedId: string, on: boolean, now: number, keep?: number): boolean {
  if (blockerId === blockedId) return false;
  if (!q.card.get(blockerId) || !q.card.get(blockedId)) return false;
  if (!on) {
    q.deleteBlock.run(blockerId, blockedId);
    return true;
  }
  q.insertBlock.run(blockerId, blockedId, now);
  if (keep !== undefined) q.pruneBlocks.run(blockerId, blockerId, blockedId, Math.max(1, Math.floor(keep)));
  return true;
}
