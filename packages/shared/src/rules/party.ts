// กติกาแบ่ง EXP และของในปาร์ตี้ (G11.3) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ฟังก์ชันล้วน: เซิร์ฟเวอร์เรียกตอนมอนตาย ทดสอบได้โดยไม่เปิดห้อง · ตัวเลขอยู่ใน data/party.ts (ค่าทดลอง)
//
// ขั้นที่ 1 รวมดาเมจเป็นกลุ่ม: สมาชิกปาร์ตี้เดียวกันรวมเป็นกลุ่มเดียว คนไม่มีปาร์ตี้เป็นกลุ่มของตัวเอง
// ขั้นที่ 2 แบ่ง EXP ของมอนให้แต่ละกลุ่มตามสัดส่วนดาเมจ (กติกาเดิมของโลกเปิด คนนอกปาร์ตี้ได้ส่วนของตัวเองเหมือนเดิม)
// ขั้นที่ 3 ส่วนของปาร์ตี้คูณกองกลาง แล้วแบ่งให้สมาชิกที่มีสิทธิ์ (อยู่ห้องเดียวกันและเชื่อมต่ออยู่) ตามกติกา EXP ของปาร์ตี้
// ของดรอป: กลุ่มที่ทำดาเมจรวมมากที่สุดได้สิทธิ์ · กลุ่มเดี่ยว = แบบเดิม (คนทำดาเมจมากสุดเก็บก่อน) · ปาร์ตี้ = ตามกติกาของ
import { byPartySize, PARTY, partySharePct, type PartyExpMode, type PartyLootMode } from "../data/party.ts";
import type { DropChance } from "../data/slime.ts";
import type { DropSpec } from "../services.ts";
import { DROP_BOOST, rollDrops, splitExpByDamage, type DamageShare } from "./combat.ts";
import type { Rng } from "./random.ts";

/** ข้อมูลปาร์ตี้ของผู้เล่นคนหนึ่ง ณ ตอนมอนตาย (เซิร์ฟเวอร์สร้างให้) */
export interface KillParty {
  partyId: string;
  exp: PartyExpMode;
  loot: PartyLootMode;
  /** สมาชิกที่มีสิทธิ์รับส่วนแบ่ง (อยู่ห้องนี้และเชื่อมต่ออยู่) เรียงตามลำดับเข้า */
  eligible: readonly string[];
  /** (G11.117) เลเวลของสมาชิก · ไม่รู้ = ไม่ลดส่วนแบ่ง */
  levelOf?(playerId: string): number | undefined;
  /**
   * คิวแบ่งของ (แบ่งเท่ากัน): คืนสมาชิกคนถัดไปจาก eligible แล้วเลื่อนคิว · เซิร์ฟเวอร์เก็บตำแหน่งคิวไว้กับปาร์ตี้
   * แยกคิวต่อชนิดของ (key) ไม่อย่างนั้นสองคนที่ฆ่ามอนตารางเดิมซ้ำ คนหนึ่งจะได้เศษเยลลี่ อีกคนได้ดาบทุกครั้ง
   */
  turn(eligible: readonly string[], key: string): string;
}

export type PartyOf = (playerId: string) => KillParty | undefined;

export interface DamageGroup {
  /** "party:<id>" หรือ "solo:<playerId>" */
  key: string;
  party?: KillParty;
  damage: number;
  /** ดาเมจรายคนในกลุ่ม (เรียงตามลำดับที่ตีครั้งแรก) */
  shares: DamageShare[];
}

/** รวมดาเมจเป็นกลุ่ม เรียงตามคนแรกที่ตีของแต่ละกลุ่ม */
export function groupDamage(shares: readonly DamageShare[], partyOf: PartyOf): DamageGroup[] {
  const groups = new Map<string, DamageGroup>();
  for (const s of shares) {
    if (!(s.damage > 0)) continue;
    const party = partyOf(s.playerId);
    const key = party ? `party:${party.partyId}` : `solo:${s.playerId}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { key, damage: 0, shares: [], ...(party ? { party } : {}) }));
    g.damage += s.damage;
    g.shares.push({ playerId: s.playerId, damage: s.damage });
  }
  return [...groups.values()];
}

/**
 * แบ่ง total ตามน้ำหนัก (เศษที่เหลือให้คนที่เศษมากสุด เสมอกันให้คนที่อยู่ก่อนในรายการ) · ผลรวมเท่า total พอดี
 * น้ำหนักรวมเป็น 0 = แบ่งเท่ากัน
 */
export function splitByWeight(total: number, rows: readonly { playerId: string; weight: number }[]): { playerId: string; exp: number }[] {
  if (rows.length === 0) return [];
  const sum = rows.reduce((t, r) => t + Math.max(0, r.weight), 0);
  const even = sum <= 0;
  // splitExpByDamage กรองน้ำหนัก 0 ออก จึงคืนคนที่ได้ 0 กลับเข้ารายการเองตามลำดับเดิม
  const got = new Map(splitExpByDamage(total, rows.map((r) => ({ playerId: r.playerId, damage: even ? 1 : Math.max(0, r.weight) }))).map((r) => [r.playerId, r.exp]));
  return rows.map((r) => ({ playerId: r.playerId, exp: got.get(r.playerId) ?? 0 }));
}

/**
 * ส่วนของปาร์ตี้ (หลังคูณกองกลาง) แบ่งให้สมาชิกที่มีสิทธิ์ตามกติกา EXP
 * (G11.117) คิดแยกตามคนที่ตี: ส่วนที่แต่ละคนตีมาแบ่งให้เพื่อนตามเลเวลที่ห่างจากคนนั้น (partySharePct)
 * ส่วนที่ถูกลดกลับไปเป็นของคนที่ตี จึงไม่มีใครเสีย EXP เพราะมีเพื่อนเลเวลห่างอยู่ด้วย
 */
export function splitPartyPortion(amount: number, group: DamageGroup, killerId: string | undefined): { playerId: string; exp: number }[] {
  const party = group.party;
  if (!party || party.eligible.length === 0 || !(amount > 0)) return [];
  const eligible = party.eligible;
  if (party.levelOf && eligible.length > 1) {
    const rate = (from: string, to: string): number => {
      const a = party.levelOf!(from);
      const b = party.levelOf!(to);
      return from === to || a === undefined || b === undefined ? 1 : partySharePct(a, b) / 100;
    };
    if (eligible.some((from) => eligible.some((to) => rate(from, to) < 1))) return splitByLevelGap(amount, group, party, killerId, rate);
  }
  const pool = Math.floor(amount * byPartySize(PARTY.exp.poolBonus, eligible.length));
  const dealt = (id: string): number => group.shares.find((s) => s.playerId === id)?.damage ?? 0;
  switch (party.exp) {
    case "contribution":
      // ส่วนร่วม = ดาเมจที่ทำกับมอนตัวนี้ (รวมดาเมจที่โล่รับ) · การป้องกันและการช่วยเพื่อนยังไม่มีข้อมูลให้นับ (งานต่อ)
      return splitByWeight(pool, eligible.map((playerId) => ({ playerId, weight: dealt(playerId) })));
    case "killer": {
      // ผู้สังหารได้ทั้งหมด · ผู้สังหารไม่ใช่สมาชิกที่มีสิทธิ์ (คนนอกปาร์ตี้ตีปิด หรือออกไปแล้ว) = คนที่ทำดาเมจมากสุดในทีม
      let to = killerId !== undefined && eligible.includes(killerId) ? killerId : undefined;
      if (to === undefined) {
        let best = 0;
        for (const id of eligible) if (dealt(id) > best) [best, to] = [dealt(id), id];
      }
      if (to === undefined) return splitByWeight(pool, eligible.map((playerId) => ({ playerId, weight: 1 })));
      return eligible.map((playerId) => ({ playerId, exp: playerId === to ? pool : 0 }));
    }
    case "equal":
    default:
      // เศษให้คนที่ทำดาเมจมากกว่าก่อน (น้ำหนักเท่ากันทุกคน ลำดับรองตามดาเมจ)
      return splitByWeight(pool, [...eligible].sort((a, b) => dealt(b) - dealt(a)).map((playerId) => ({ playerId, weight: 1 })));
  }
}

/** (G11.117) แบ่งแบบมีคนเลเวลห่าง: ไล่ทีละคนที่ตี แล้วรวมเป็นยอดต่อคน */
function splitByLevelGap(amount: number, group: DamageGroup, party: KillParty, killerId: string | undefined, rate: (from: string, to: string) => number): { playerId: string; exp: number }[] {
  const eligible = party.eligible;
  const got = new Map(eligible.map((id) => [id, 0]));
  const add = (id: string, exp: number) => got.set(id, got.get(id)! + exp);
  const bonus = (members: number) => byPartySize(PARTY.exp.poolBonus, members);
  const hitters = group.shares.filter((s) => got.has(s.playerId));
  const dealt = hitters.reduce((sum, s) => sum + s.damage, 0);
  const best = hitters.reduce<DamageShare | undefined>((top, s) => (!top || s.damage > top.damage ? s : top), undefined)?.playerId;
  const closer = killerId !== undefined && got.has(killerId) ? killerId : best;
  for (const { playerId: from, damage } of hitters) {
    const portion = (amount * damage) / group.damage;
    const mates = eligible.filter((to) => rate(from, to) > 0);
    const pool = portion * bonus(mates.length);
    if (party.exp === "contribution") add(from, pool);
    else if (party.exp === "killer") {
      add(closer!, pool * rate(from, closer!));
      add(from, pool * (1 - rate(from, closer!)));
    } else {
      const each = pool / mates.length;
      for (const to of mates) {
        add(to, each * rate(from, to));
        add(from, each * (1 - rate(from, to)));
      }
    }
  }
  // คนที่ตีแล้วออกจากห้องไป: ส่วนนั้นเป็นของสมาชิกที่ยังอยู่เท่ากัน (แบบเดิม)
  const left = (amount * (group.damage - dealt)) / group.damage;
  if (left > 0) for (const to of eligible) add(to, (left * bonus(eligible.length)) / eligible.length);
  const total = Math.floor([...got.values()].reduce((sum, exp) => sum + exp, 0) + 1e-6);
  return splitByWeight(total, eligible.map((playerId) => ({ playerId, weight: got.get(playerId)! })));
}

/**
 * EXP ของมอน 1 ตัวต่อคน (ใช้ทั้ง Base EXP และ Job EXP) · คนเดียวไม่มีปาร์ตี้ = แบ่งตามดาเมจแบบเดิมทุกประการ
 * ห้องข้ามแถวของคนที่ไม่อยู่ในห้องแล้วเอง (กติกาเดิม) · ปาร์ตี้แบ่งเฉพาะสมาชิกที่มีสิทธิ์อยู่แล้ว
 * byDamage = คนนี้ได้แถวนี้เพราะตีมอนตัวนี้เอง (ดาเมจ > 0 หรือเป็นคนตีปิด) · false = ได้เพราะเป็นสมาชิกปาร์ตี้อย่างเดียว
 *   (ทีม ก G10.2: บทเรียนนับการฆ่าเฉพาะ byDamage ตาม V110 "นับเมื่อตัวละครนี้ได้เครดิต")
 */
export function splitKillExp(totalExp: number, shares: readonly DamageShare[], partyOf: PartyOf, killerId?: string): KillExpRow[] {
  const hit = new Set(shares.filter((s) => s.damage > 0).map((s) => s.playerId));
  if (killerId) hit.add(killerId);
  const mark = (r: { playerId: string; exp: number }): KillExpRow => ({ playerId: r.playerId, exp: r.exp, byDamage: hit.has(r.playerId) });
  const groups = groupDamage(shares, partyOf);
  if (!groups.some((g) => g.party)) return splitExpByDamage(totalExp, shares).map(mark);
  const portions = new Map(splitExpByDamage(totalExp, groups.map((g) => ({ playerId: g.key, damage: g.damage }))).map((r) => [r.playerId, r.exp]));
  const out: KillExpRow[] = [];
  for (const g of groups) {
    const amount = portions.get(g.key) ?? 0;
    if (g.party) out.push(...splitPartyPortion(amount, g, killerId).map(mark));
    else out.push(mark({ playerId: g.shares[0]!.playerId, exp: amount }));
  }
  return out;
}

/** แถว EXP ต่อคนของมอน 1 ตัว (ดู splitKillExp) */
export interface KillExpRow {
  playerId: string;
  exp: number;
  byDamage: boolean;
}

/** ของ 1 กองที่จะวางบนพื้นพร้อมสิทธิ์เก็บ (ส่งต่อ LootService.spawnDrops) */
export type DropGrant = Omit<DropSpec, "x" | "y">;

export interface KillDropInput {
  boosted?: (playerId: string) => boolean;
  /** (G11.118) บัฟปาร์ตี้: โอกาสดรอปเพิ่มกี่เปอร์เซ็นต์ของคนนี้ */
  bonusPct?: (playerId: string) => number;
  /** (G4.44) เลเวลห่าง: ผู้เล่นคนนี้ได้ของจากมอนตัวนี้กี่เปอร์เซ็นต์ (0 = ไม่ได้เลย) · ไม่ส่ง = เต็ม */
  dropPct?: (playerId: string) => number;
  table: readonly DropChance[];
  /** เลเวลมอนตัวนี้ (G6.109 เพดานโอกาสอุปกรณ์) */
  level: number | undefined;
  shares: readonly DamageShare[];
  partyOf: PartyOf;
  rng: Rng;
  /** จำนวนสูงสุดต่อกองของชนิดนี้ (1 = ของชิ้นเดียว ให้วนคิว) */
  stackCap(itemTypeId: string): number;
}

/** กลุ่มที่ทำดาเมจรวมมากที่สุด เสมอกันให้กลุ่มที่ตีก่อน */
function topGroup(groups: readonly DamageGroup[]): DamageGroup | undefined {
  let best: DamageGroup | undefined;
  for (const g of groups) if (!best || g.damage > best.damage) best = g;
  return best;
}

function topShare(shares: readonly DamageShare[]): string | null {
  let best: DamageShare | undefined;
  for (const s of shares) if (s.damage > 0 && (!best || s.damage > best.damage)) best = s;
  return best?.playerId ?? null;
}

/**
 * ของดรอปของมอน 1 ตัวพร้อมสิทธิ์เก็บ
 * - กลุ่มเดี่ยวหรือไม่มีใครมีสิทธิ์: สุ่มครั้งเดียว คนทำดาเมจมากสุดเก็บก่อน (แบบเดิม)
 * - ของใครของมัน: สมาชิกแต่ละคนสุ่มของตัวเอง (โอกาส × PARTY.loot.personalChance) เป็นของคนนั้นจนหมดเวลา คนอื่นไม่เห็น
 * - ใครเก็บก่อนได้ก่อน: สุ่มครั้งเดียว สมาชิกที่มีสิทธิ์ทุกคนเก็บได้ในช่วงเก็บก่อน
 * - สุ่มผู้รับ: สุ่มครั้งเดียว แต่ละกองสุ่มผู้รับ 1 คน เป็นของคนนั้นจนหมดเวลา
 * - แบ่งเท่ากัน: ของที่ซ้อนได้หารเท่ากัน เศษและของชิ้นเดียววนคิว เป็นของผู้รับจนหมดเวลา
 */
export function planKillDrops(input: KillDropInput): DropGrant[] {
  const { table, level, shares, partyOf, rng, stackCap } = input;
  const groups = groupDamage(shares, partyOf);
  const top = topGroup(groups);
  const party = top?.party;
  // Shared loot gets one boost at most, from the highest eligible contributor.
  const lead = top && topShare(top.shares.filter(s => !party?.eligible.length || party.eligible.includes(s.playerId)));
  /** (G4.44) ผ่านด่านเลเวลห่างก่อนสุ่ม: ทุกแถวลดเท่ากัน · 100% ไม่ใช้ rng เพิ่ม */
  const gapPass = (playerId: string | null | undefined): boolean => {
    const pct = playerId ? input.dropPct?.(playerId) ?? 100 : 100;
    return pct >= 100 || (pct > 0 && rng() * 100 < pct);
  };
  const rate = (playerId: string): number => (input.boosted?.(playerId) ? DROP_BOOST : 1) * (1 + (input.bonusPct?.(playerId) ?? 0) / 100);
  // ของที่สุ่มร่วมกันใช้เลเวลของคนที่ทำดาเมจมากสุด · ของใครของมันคิดรายคน
  const sharedRoll = () => (gapPass(lead) ? rollDrops(table, rng, level, table, lead ? rate(lead) : 1) : []);
  const solo = (): DropGrant[] => {
    const owner = top ? topShare(top.shares) : null;
    return sharedRoll().map((d) => ({ ...d, ownerId: owner }));
  };
  if (!top || !party || party.eligible.length === 0) return solo();
  const eligible = party.eligible;
  switch (party.loot) {
    case "personal": {
      const factor = byPartySize(PARTY.loot.personalChance, eligible.length);
      const scaled = table.map((r) => ({ ...r, chance: r.chance * factor }));
      return eligible.flatMap((playerId) =>
        (gapPass(playerId) ? rollDrops(scaled, rng, level, table, rate(playerId)) : []).map((d): DropGrant => ({ ...d, ownerId: playerId, ownerForLife: true, personal: true, partyId: party.partyId })),
      );
    }
    case "first-come": {
      const owner = topShare(top.shares.filter((s) => eligible.includes(s.playerId))) ?? eligible[0]!;
      return sharedRoll().map((d): DropGrant => ({ ...d, ownerId: owner, partyId: party.partyId, sharedWith: [...eligible] }));
    }
    case "random":
      return sharedRoll().map((d): DropGrant => {
        const to = eligible[Math.min(eligible.length - 1, Math.floor(rng() * eligible.length))]!;
        return { ...d, ownerId: to, ownerForLife: true, partyId: party.partyId };
      });
    case "equal":
    default: {
      const out: DropGrant[] = [];
      for (const d of sharedRoll()) {
        if (stackCap(d.itemTypeId) <= 1) {
          out.push({ ...d, ownerId: party.turn(eligible, d.itemTypeId), ownerForLife: true, partyId: party.partyId });
          continue;
        }
        const n = eligible.length;
        const parts = new Map(eligible.map((id) => [id, Math.floor(d.qty / n)]));
        for (let left = d.qty % n; left > 0; left--) {
          const to = party.turn(eligible, d.itemTypeId);
          parts.set(to, (parts.get(to) ?? 0) + 1);
        }
        for (const [playerId, qty] of parts) {
          if (qty > 0) out.push({ itemTypeId: d.itemTypeId, qty, ownerId: playerId, ownerForLife: true, partyId: party.partyId });
        }
      }
      return out;
    }
  }
}
