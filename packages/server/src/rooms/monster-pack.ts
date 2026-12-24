// (G6.93 25 ธ.ค. 2026) มอนช่วยกันสู้และเข้าตีก่อน ฝั่งห้อง · ค่าต่อแมพ: shared/src/data/monster-pack.ts
// สมองมอน (monsters.ts) ถามเรื่องระยะและเขตพักจากที่นี่ และเรียกเพื่อนผ่าน callHelp ตอนโดนตีครั้งแรกของการต่อสู้

import type { MapLayout } from "@upclass/shared/data/maps.ts";
import { PACK_HAVEN, type MonsterPackRule } from "@upclass/shared/data/monster-pack.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import type { MonsterBrain, PackSense } from "./monsters.ts";

interface Circle extends Point {
  r: number;
}

/** วงที่มอนไม่เข้าตีก่อน: จุดเกิดของแมพ ประตูทุกบาน (รวมที่ยังไม่เปิด) และจุดที่โผล่จากประตู */
export function havensOf(layout: Pick<MapLayout, "spawn" | "links">): Circle[] {
  const { spawn, links = [] } = layout;
  return [
    { x: spawn.x, y: spawn.y, r: spawn.clearRadius },
    ...links.flatMap((l) => [
      { x: l.x, y: l.y, r: l.radius + PACK_HAVEN.gateMargin },
      { x: l.arrive.x, y: l.arrive.y, r: PACK_HAVEN.arriveRadius },
    ]),
  ];
}

export function packSenseFor(rule: MonsterPackRule, layout: Pick<MapLayout, "spawn" | "links">, world: CollisionWorld, monsters: () => Iterable<MonsterBrain>): PackSense {
  const havens = havensOf(layout);
  // เส้นตรงที่เดินถึงกันได้ (น้ำและกำแพงกั้น = ไม่เห็น): วิ่งไปก็ติด แล้วจะเลิกไล่อยู่ดี
  const reaches = (a: Point, b: Point) => lineOfSight(world, a, b);
  return {
    aggroRadius: rule.aggroRadius,
    inHaven: (p) => havens.some((h) => distance(h, p) <= h.r),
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
