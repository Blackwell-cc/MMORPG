// เพื่อนและคำขอในหน่วยความจำ (G11.17 · แชมป์ ทีม E 16 ธ.ค. 2026) · ใช้ทดสอบและเปิดเล่นในเครื่อง ปิดเซิร์ฟเวอร์แล้วหาย
// ตัดสินด้วย decideFriend ชุดเดียวกับ SQLite (persistence/friend-sql.ts) ผลจึงตรงกัน
import { decideFriend, type FriendStep } from "@upclass/shared/rules/friends.ts";
import { FRIENDS } from "@upclass/shared/data/friends.ts";
import { linkedFor } from "../social/friend-ledger.ts";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import type { BlockEntry, FriendCommit, FriendGraph, FriendLedger, NameLookup, PlayerCard } from "../social/friend-ledger.ts";

export interface MemoryPlayers {
  /** ตัวละครที่มีจริง: ชื่อ เลเวล · ไม่มี = undefined */
  card(playerId: string): { name: string; level: number; avatar?: string } | undefined;
  /** ทุกตัวละคร (ค้นชื่อ) */
  all(): Iterable<{ playerId: string; name: string }>;
  /** กุญแจชื่อที่ตั้งเอง (G1.2) */
  chosenKey(playerId: string): string | undefined;
}

export function createMemoryFriendLedger(players: MemoryPlayers): FriendLedger {
  /** a|b → ดาวของ a และเวลาเป็นเพื่อน */
  const links = new Map<string, { favorite: boolean; since: number }>();
  /** from|to → เวลาส่ง */
  const requests = new Map<string, number>();
  const seen = new Map<string, number>();
  /** ผู้บล็อก|ผู้ถูกบล็อก → เวลา */
  const blocks = new Map<string, number>();
  /** ผู้เล่น → requestId → ผลแรก (เหมือน friend_results) */
  const results = new Map<string, Map<string, FriendStep>>();
  const pair = (a: string, b: string) => `${a}|${b}`;
  const count = <V>(map: Map<string, V>, side: 0 | 1, id: string) => [...map.keys()].filter((k) => k.split("|")[side] === id).length;
  const touch = (id: string, now: number) => seen.set(id, now);

  /** ตัดสินและเขียน (ไม่จำผล) */
  const commit = (input: FriendCommit): FriendStep => {
    const { playerId: a, targetId: b, now } = input;
    if (a === b) return { ok: false, reason: "self" };
    if (!players.card(a) || !players.card(b)) return { ok: false, reason: "not-found" };
    const step = decideFriend(
      input.action,
      {
        linked: linkedFor(input.action, links.has(pair(a, b)), links.has(pair(b, a))),
        aSent: requests.has(pair(a, b)),
        bSent: requests.has(pair(b, a)),
        aFriends: count(links, 0, a),
        bFriends: count(links, 0, b),
        aOutgoing: count(requests, 0, a),
        bIncoming: count(requests, 1, b),
      },
      input.blocked || blocks.has(pair(a, b)) || blocks.has(pair(b, a)),
      input.on ?? true,
    );
    if (!step.ok) return step;
    for (const op of step.ops) {
      if (op.op === "link") {
        // แถวฝั่งเดียว (เหมือน ON CONFLICT DO NOTHING ของ SQLite) เติมฝั่งที่ขาด คงแถวเดิม
        if (!links.has(pair(a, b))) links.set(pair(a, b), { favorite: false, since: now });
        if (!links.has(pair(b, a))) links.set(pair(b, a), { favorite: false, since: now });
      } else if (op.op === "unlink") {
        links.delete(pair(a, b));
        links.delete(pair(b, a));
      } else if (op.op === "send") requests.set(pair(a, b), now);
      else if (op.op === "drop") requests.delete(op.from === "a" ? pair(a, b) : pair(b, a));
      else if (op.op === "star") {
        const link = links.get(pair(a, b));
        if (link) link.favorite = op.on;
      }
    }
    touch(a, now);
    return step;
  };

  return {
    async friendGraph(playerId): Promise<FriendGraph> {
      const friends = [...links].filter(([k]) => k.split("|")[0] === playerId).map(([k, v]) => ({ friendId: k.split("|")[1]!, favorite: v.favorite, since: v.since }));
      const incoming = [...requests].filter(([k]) => k.split("|")[1] === playerId).map(([k, at]) => ({ playerId: k.split("|")[0]!, at }));
      const outgoing = [...requests].filter(([k]) => k.split("|")[0] === playerId).map(([k, at]) => ({ playerId: k.split("|")[1]!, at }));
      const order = <T extends { since?: number; at?: number }>(list: T[]) => list.sort((x, y) => (x.since ?? x.at ?? 0) - (y.since ?? y.at ?? 0));
      return { friends: order(friends), incoming: order(incoming), outgoing: order(outgoing) };
    },
    async commitFriend(input: FriendCommit): Promise<FriendStep> {
      const mine = input.requestId ? results.get(input.playerId) : undefined;
      const prior = input.requestId ? mine?.get(input.requestId) : undefined;
      if (prior) return prior.ok ? { ok: true, outcome: prior.outcome, ops: [] } : prior;
      const step = commit(input);
      if (input.requestId && players.card(input.playerId)) {
        const memo = mine ?? new Map<string, FriendStep>();
        results.set(input.playerId, memo);
        memo.set(input.requestId, step);
        while (memo.size > FRIENDS.requestMemory) memo.delete(memo.keys().next().value!);
      }
      return step;
    },
    async playerCards(ids): Promise<PlayerCard[]> {
      const out: PlayerCard[] = [];
      for (const id of new Set(ids)) {
        const c = players.card(id);
        if (c) out.push({ playerId: id, name: c.name, level: c.level, ...(c.avatar ? { avatar: c.avatar } : {}), lastActiveAt: seen.get(id) ?? 0 });
      }
      return out;
    },
    async findPlayerByName(name): Promise<NameLookup> {
      const raw = name.trim();
      if (!raw) return undefined;
      const key = playerNameKey(raw);
      const all = [...players.all()];
      const chosen = all.find((p) => players.chosenKey(p.playerId) === key);
      if (chosen) return { playerId: chosen.playerId };
      const plain = all.filter((p) => p.name === raw);
      if (plain.length > 1) return "ambiguous";
      return plain[0] ? { playerId: plain[0].playerId } : undefined;
    },
    async blockList(playerId): Promise<BlockEntry[]> {
      const out: BlockEntry[] = [];
      for (const [k, at] of blocks) {
        const [from, to] = k.split("|") as [string, string];
        const c = from === playerId ? players.card(to) : undefined;
        if (c) out.push({ playerId: to, name: c.name, at });
      }
      return out.sort((x, y) => x.at - y.at || (x.playerId < y.playerId ? -1 : 1));
    },
    async setBlock(blockerId, blockedId, on, now, keep): Promise<boolean> {
      if (blockerId === blockedId || !players.card(blockerId) || !players.card(blockedId)) return false;
      if (!on) blocks.delete(pair(blockerId, blockedId));
      else if (!blocks.has(pair(blockerId, blockedId))) blocks.set(pair(blockerId, blockedId), now);
      if (on && keep !== undefined) {
        // เหมือน pruneBlocks: คนที่เพิ่งบล็อกอยู่เสมอ ที่เหลือเรียงใหม่ไปเก่า (เวลาเท่ากัน = ลำดับที่ใส่)
        const mine = [...blocks].filter(([k]) => k.startsWith(blockerId + "|") && k !== pair(blockerId, blockedId)).map(([k, at], i) => ({ k, at, i }));
        mine.sort((x, y) => y.at - x.at || y.i - x.i);
        for (const x of mine.slice(Math.max(1, Math.floor(keep)) - 1)) blocks.delete(x.k);
      }
      return true;
    },
  };
}
