// (G6.93 25 ธ.ค. 2026) มอนช่วยกันสู้และเข้าตีก่อน ฝั่งห้อง · ค่าต่อแมพ: shared/src/data/monster-pack.ts
// สมองมอน (monsters.ts) ถามเรื่องระยะและเขตพักจากที่นี่ และเรียกเพื่อนผ่าน callHelp ตอนโดนตีครั้งแรกของการต่อสู้

import type { MapLayout } from "@upclass/shared/data/maps.ts";
import { MAIN_QUEST_DATA, MAIN_QUEST_POINTS } from "@upclass/shared/data/main-quests.ts";
import { SURVEY_PLACES } from "@upclass/shared/data/survey-places.ts";
import { regionalQuestNpc } from "@upclass/shared/data/regional-quest-npcs.ts";
import { PACK_HAVEN, attackTurnsAt, type AttackTurnBand, type MonsterPackRule } from "@upclass/shared/data/monster-pack.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import type { MonsterBrain, PackSense, TurnSense } from "./monsters.ts";

interface Circle extends Point {
  r: number;
}

/**
 * (G10.76) จุดสำรวจหลังล่าของเควสตั้งแต่ตอน 7 อยู่กลางบ้านของฝูงมอน ไม่ใช่ที่ยืนคุย
 * ถ้านับเป็นเขตพัก จะมีวงปลอดภัย 200 px กลางฝูงให้ยืนตีฟรีทุกแมพ
 * (G10.95) จุดที่ย้ายไปริมป่าแล้ว (survey-places.ts) ไม่มีบ้านมอนในวง จึงเป็นเขตพักได้: ยืนสำรวจแล้วไม่โดนรุม
 */
const HUNT_GROUNDS: ReadonlySet<string> = new Set(MAIN_QUEST_DATA
  .filter((q) => q.episode > 6 && q.objectives.some((o) => o.kind === "kill"))
  .flatMap((q) => q.objectives.flatMap((o) => (typeof o.target === "string" ? [o.target] : []))));

/** วงที่มอนไม่เข้าตีก่อน: จุดเกิดของแมพ ประตูทุกบาน (รวมที่ยังไม่เปิด) จุดที่โผล่จากประตู · (G6.102) จุดคุยเควสของแมพ */
export function havensOf(layout: Pick<MapLayout, "spawn" | "links"> & { id?: string }): Circle[] {
  const { spawn, links = [] } = layout;
  // G6.228: Whitecrown's guide stands outside the entry haven. The native
  // spawn layout already reserves the guide's surroundings.
  const contact = (layout.id === "whitecrown-glacier-01" || layout.id === "cloudwing-ridge-01") ? regionalQuestNpc(layout.id) : undefined;
  return [
    { x: spawn.x, y: spawn.y, r: spawn.clearRadius },
    ...(contact ? [{ x: contact.x, y: contact.y, r: PACK_HAVEN.talkRadius }] : []),
    ...links.flatMap((l) => [
      { x: l.x, y: l.y, r: l.radius + PACK_HAVEN.gateMargin },
      { x: l.arrive.x, y: l.arrive.y, r: PACK_HAVEN.arriveRadius },
    ]),
    ...Object.values(MAIN_QUEST_POINTS).filter((q) => q.mapId === layout.id && (!HUNT_GROUNDS.has(q.id) || !!SURVEY_PLACES[q.id])).map((q) => ({ x: q.x, y: q.y, r: PACK_HAVEN.talkRadius })),
  ];
}

/**
 * (G6.96) ผลัดกันตีผู้เล่นเลเวลต่ำ (ค่าต่อแมพ: ATTACK_TURNS_BY_MAP) · ตาว่าง = turns ลบตัวที่ถือตาอยู่
 * ตัวที่รออยู่ก่อนได้ก่อน (มาถึงพร้อมกันเรียงตามรหัส) · ตัวที่เพิ่งจบตาต่อท้ายแถว
 */
export function turnSenseFor(bands: readonly AttackTurnBand[], monsters: () => Iterable<MonsterBrain>): TurnSense {
  return {
    mayStrike(me, sessionId, level, now) {
      const cap = attackTurnsAt(bands, level);
      if (cap <= 0) return true;
      const mine = me.waitingFor(sessionId) ?? now;
      let busy = 0, ahead = 0;
      for (const m of monsters()) {
        if (m === me || !m.alive) continue;
        if (m.holdsTurn(sessionId, now)) busy++;
        else {
          const since = m.waitingFor(sessionId);
          if (since !== undefined && (since < mine || (since === mine && m.id < me.id))) ahead++;
        }
        if (busy + ahead >= cap) return false;
      }
      return true;
    },
  };
}

export function packSenseFor(rule: MonsterPackRule, layout: Pick<MapLayout, "spawn" | "links"> & { id?: string }, world: CollisionWorld, monsters: () => Iterable<MonsterBrain>): PackSense {
  const havens = havensOf(layout);
  // เส้นตรงที่เดินถึงกันได้ (น้ำและกำแพงกั้น = ไม่เห็น): วิ่งไปก็ติด แล้วจะเลิกไล่อยู่ดี
  const reaches = (a: Point, b: Point) => lineOfSight(world, a, b);
  return {
    aggroRadius: rule.aggroRadius,
    calm: rule.calm,
    sightPerLevel: rule.sightPerLevel,
    chasePerLevel: rule.chasePerLevel,
    inHaven: (p) => havens.some((h) => distance(h, p) <= h.r),
    rush: rule.rush ?? 1,
    spares: (p) => !!rule.mercy && p.level <= rule.mercy.upToLevel && p.hp * 100 < p.maxHp * rule.mercy.hpPct,
    crowded(sessionId) {
      const cap = rule.maxAggro ?? 0;
      if (cap <= 0) return false;
      let n = 0;
      for (const m of monsters()) if (m.alive && m.targetSession === sessionId && ++n >= cap) return true;
      return false;
    },
    reaches,
    callHelp(victim, sessionId) {
      let room = rule.maxHelpers;
      const near: { m: MonsterBrain; d: number }[] = [];
      for (const m of monsters()) {
        if (m === victim) continue;
        if (m.helpingAgainst(sessionId)) room--;
        const d = distance(m.state, victim.state);
        if (d <= rule.helpRadius) near.push({ m, d });
      }
      near.sort((a, b) => a.d - b.d);
      for (const { m } of near) {
        if (room <= 0) return;
        if (reaches(victim.state, m.state) && m.joinFight(sessionId)) room--;
      }
    },
  };
}
