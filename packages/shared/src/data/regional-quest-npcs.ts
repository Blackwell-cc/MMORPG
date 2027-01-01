// Expedition contacts are standing characters at fixed, walkable locations near map spawns.
export type RegionalNpcArt = "hunter" | "traveler" | "healer" | "gate-guard" | "merchant";
export interface RegionalQuestNpc {
  id: string;
  name: string;
  speaker: string;
  mapId: string;
  x: number;
  y: number;
  art: RegionalNpcArt;
}
const contacts: readonly [string, string, string, number, number, RegionalNpcArt][] = [
  ["crystal-cavern-01", "ริน", "นักสำรวจผลึก", 2589, 1910, "hunter"],
  ["pollen-bells-01", "มิลลี่", "นักพฤกษศาสตร์", 3321, 1677, "healer"],
  ["wind-rise-01", "เฟย์", "ผู้นำทาง", 3449, 1807, "traveler"],
  ["bell-pines-01", "สน", "ผู้ดูแลป่า", 3787, 2332, "hunter"],
  ["moon-mirror-01", "มูน่า", "นักสำรวจทะเลสาบ", 4678, 2181, "healer"],
  ["plum-ridge-01", "เหมย", "คนดูแลเส้นทาง", 4415, 2343, "merchant"],
  ["sun-ruins-01", "โซล", "นักสำรวจซากโบราณ", 3118, 2038, "traveler"],
  ["wildwood-01", "ใบชา", "ผู้พิทักษ์ป่า", 4198, 3254, "hunter"],
  ["thunder-plateau-01", "เรย์", "เจ้าหน้าที่สำรวจ", 3548, 662, "gate-guard"],
  ["embercliff-flats-01", "เพลิน", "ผู้นำทาง", 6993, 2070, "traveler"],
  ["ironwhorl-quarry-01", "โบลต์", "คนดูแลเหมือง", 3872, 648, "merchant"],
  ["spirit-wreck-01", "นาวา", "นักสำรวจซากเรือ", 3864, 647, "hunter"],
  ["frostglass-basin-01", "สโนว์", "เจ้าหน้าที่สำรวจ", 872, 2432, "healer"],
  ["shadowveil-pavilion-01", "นิล", "ยามศาลา", 4710, 4403, "gate-guard"],
  ["winterstorm-pass-01","วิน","ผู้นำทาง",5028,4132,"hunter"],
  ["cloudwing-ridge-01","ฟ้า","นักสำรวจสันเขา",6371,6124,"traveler"],
  ["jadecrag-valley-01","หยก","เจ้าหน้าที่สำรวจ",868,2228,"merchant"],
  ["whitecrown-glacier-01","ไอวี่","นักสำรวจธารน้ำแข็ง",6559,6269,"healer"],
];
export const REGIONAL_QUEST_NPCS: readonly RegionalQuestNpc[] = contacts.map(([mapId, speaker, job, x, y, art]) => ({
  id: "quest-guide-" + mapId, name: speaker + " · " + job, speaker, mapId, x, y, art,
}));
export function regionalQuestNpc(mapId: string): RegionalQuestNpc | undefined {
  return REGIONAL_QUEST_NPCS.find(npc => npc.mapId === mapId);
}
