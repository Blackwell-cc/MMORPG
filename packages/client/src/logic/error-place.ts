// (G9.124) แมพ อาชีพ และชื่อที่ต้องลบออกจากข้อความ ณ ตอนที่หน้าเกมพัง · ห้องอาจยังไม่ครบ (นั่นคือเหตุของ G9.123) จึงไม่เชื่อว่ามีช่องใด
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import type { GameLink } from "../net/link.ts";
import type { ErrorPlace } from "./client-errors.ts";

export function errorPlace(link: Pick<GameLink, "state" | "sessionId">): ErrorPlace {
  const state = link.state;
  const me = state?.players?.get(link.sessionId);
  const names: string[] = [];
  state?.players?.forEach((p) => {
    if (p.name) names.push(p.name);
  });
  return { map: state?.mapId, job: me ? equipmentClassOf(me) : undefined, names };
}
