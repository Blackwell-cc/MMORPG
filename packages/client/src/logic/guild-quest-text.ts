// (G11.79 G11.87) Words of the guild quest cards, shared by the town board, the guild window and guild chat.
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { FIELD_BOSSES } from "@upclass/shared/data/field-bosses.ts";
import { ELEMENT_NAME } from "@upclass/shared/rules/elements.ts";
import {
  GUILD_QUEST,
  guildMayTake,
  guildPicked,
  guildQuestRule,
  guildRoundOpen,
  type GuildIdentity,
  type GuildPeriod,
  type GuildNotice,
  type GuildQuestCard,
  type GuildSnapshot,
  type GuildSummary,
} from "@upclass/shared/guild.ts";

export const guildNumber = (n: number): string => n.toLocaleString("en-US");

/** (G11.111) Level and members of any guild, for every list of guilds. */
export const guildSizeText = (g: Pick<GuildSummary, "level" | "members" | "capacity">): string =>
  `Lv. ${g.level} · สมาชิก ${g.members}/${g.capacity}`;

/** What a card counts: monsters, people ("members help") or bosses. */
const unit = (card: Pick<GuildQuestCard, "kind">): string => (card.kind === "members" ? "คน" : "ตัว");
/** The bosses a boss card can count on: they come back on a clock (field-bosses.ts). */
const CLOCK_BOSSES = FIELD_BOSSES.filter((b) => b.open && b.everyMs),
  CLOCK_HOURS = Math.round(Math.max(0, ...CLOCK_BOSSES.map((b) => b.everyMs!)) / 3_600_000);

export function guildCardText(
  card: Pick<GuildQuestCard, "kind" | "goal" | "mapId" | "mapId2" | "typeId" | "element" | "each">,
  mapName: (id: string) => string,
): { title: string; objective: string } {
  const goal = `${guildNumber(card.goal)} ${unit(card)}`,
    map = mapName(card.mapId ?? "");
  switch (guildQuestRule(card.kind)) {
    case "hunt":
      return { title: "ร่วมแรงออกล่า", objective: `กำจัดมอนสเตอร์ ${goal} · บอส 1 ตัวนับเป็น ${GUILD_QUEST.bossKills}` };
    case "map": {
      if (!card.mapId2) return { title: `ออกล่าที่${map}`, objective: `กำจัดมอนสเตอร์ใน${map} ${goal}` };
      return { title: "ตะลุยสองดินแดน", objective: `กำจัดมอนสเตอร์ใน${map}หรือ${mapName(card.mapId2)} รวม ${goal}` };
    }
    case "species": {
      const monster = MONSTER_TYPES[card.typeId ?? ""]?.name ?? "มอนสเตอร์";
      return { title: `ล่า${monster}`, objective: `กำจัด${monster} ${goal} · พบมากที่${map}` };
    }
    case "element": {
      const element = `ธาตุ${ELEMENT_NAME[card.element ?? "normal"]}`;
      return { title: `ล่ามอนสเตอร์${element}`, objective: `กำจัดมอนสเตอร์${element} ${goal} แมพไหนก็ได้` };
    }
    case "pack":
      return { title: "พิชิตฝูงมอนสเตอร์", objective: `กำจัดมอนสเตอร์ที่อยู่เป็นฝูง ${goal}` };
    case "high":
      return { title: "ล่ามอนสเตอร์ระดับสูง", objective: `กำจัดมอนสเตอร์เลเวลใกล้เคียงหรือสูงกว่าเรา ${goal}` };
    case "together":
      return { title: "ร่วมมือทำภารกิจ", objective: `กำจัดมอนสเตอร์ตอนอยู่ปาร์ตี้กับเพื่อนกิลด์ ${goal}` };
    case "boss":
      return { title: "ปราบบอสทุ่ง", objective: `ร่วมปราบบอสทุ่ง ${goal}${CLOCK_BOSSES.length ? ` · ${CLOCK_BOSSES.map((b) => b.type.name).join("และ")}เกิดใหม่ทุก ${CLOCK_HOURS} ชั่วโมง` : ""}` };
    case "members":
      return { title: "สมาชิกช่วยกัน", objective: `สมาชิก ${goal} ล่ามอนสเตอร์คนละ ${guildNumber(card.each ?? 0)} ตัว` };
  }
}
/** "405 / 1,200" · on a "members help" card "3 / 7 คน · คุณ 120 / 2,400". */
export const guildCardCount = (card: Pick<GuildQuestCard, "kind" | "count" | "goal" | "each" | "mine">): string =>
  `${guildNumber(card.count)} / ${guildNumber(card.goal)}` +
  (card.kind !== "members" ? "" : ` คน${card.mine === undefined ? "" : ` · คุณ ${guildNumber(card.mine)} / ${guildNumber(card.each ?? 0)}`}`);
export const guildCardFill = (card: Pick<GuildQuestCard, "count" | "goal">): string =>
  `${Math.min(100, (100 * card.count) / card.goal)}%`;
/** Guild chat line when a member takes a card: "Aster รับเควสกิลด์ ล่ากอบลินฝึกหัด 300 ตัว". */
export const guildNoticeText = (e: Pick<GuildNotice, "by" | "card">, mapName: (id: string) => string): string =>
  `${e.by} รับเควสกิลด์ ${guildCardText(e.card, mapName).title} ${guildNumber(e.card.goal)} ${unit(e.card)}`;
/** (G11.107 G11.122) How many cards, where, and who takes them. Said to everyone, in the guild window and at the town board. */
export const GUILD_TAKE_RULE = `มีให้เลือก ${GUILD_QUEST.offers} ใบ รับได้ ${GUILD_QUEST.picks} ใบ ที่กระดานภารกิจกลางเมือง`;
export const guildTakers = (guild: Pick<GuildIdentity, "officerName"> | undefined): string =>
  `หัวหน้ากิลด์หรือ${guild?.officerName || "รองหัวหน้า"}`;
export const guildTaken = (cards: readonly GuildQuestCard[], period: GuildPeriod): string =>
  `เลือกแล้ว ${guildPicked(cards, period)}/${GUILD_QUEST.picks}`;
export const guildCardsFull = (cards: readonly GuildQuestCard[], period: GuildPeriod): boolean => guildPicked(cards, period) >= GUILD_QUEST.picks;
/** "2 วัน 5 ชม." until the next cards, by the clock of this device. */
export function guildTimeLeft(end: number | undefined, now = Date.now()): string {
  const seconds = Math.max(0, Math.ceil(((end ?? now) - now) / 1000)),
    minutes = Math.floor(seconds / 60);
  return seconds >= 86400
    ? `${Math.floor(seconds / 86400)} วัน ${Math.floor(seconds / 3600) % 24} ชม.`
    : seconds >= 3600
      ? `${Math.floor(seconds / 3600)} ชม. ${minutes % 60} นาที`
      : `${minutes} นาที ${seconds % 60} วิ`;
}
/** (G11.121) What everyone without a card is told: whom it waits for, or where the one who chooses has to go. */
export const guildWaitText = (s: Pick<GuildSnapshot, "selfId" | "members" | "guild">): string =>
  guildMayTake(s.members.find((m) => m.playerId === s.selfId)?.role) ? "ไปเลือกที่กระดานกลางเมือง" : `รอ${guildTakers(s.guild)}เลือกเควส`;
/** (G11.121) The reminder on the guild's first page. "" = something was picked for today and for this week. */
export function guildRoundNotice(s: Pick<GuildSnapshot, "selfId" | "members" | "guild" | "quests">): string {
  const open = ([["daily", "วันนี้"], ["weekly", "สัปดาห์นี้"]] as const).filter(([period]) => guildRoundOpen(s.quests, period)).map(([, name]) => name);
  return open.length ? `${open.join("และ")}ยังไม่ได้รับเควส · ${guildWaitText(s)}` : "";
}
/** Refusals of taking or dropping a card. */
export const GUILD_CARD_ERRORS: Readonly<Record<string, string>> = {
  "card-taken": "เพื่อนในกิลด์รับใบนี้ไปแล้ว",
  "card-gone": "ใบนี้เปลี่ยนแล้ว ลองเลือกใหม่อีกครั้ง",
  "too-far": "เข้าใกล้กระดานภารกิจก่อน",
  "quest-limit": `เลือกครบ ${GUILD_QUEST.picks} ใบของรอบนี้แล้ว ใบใหม่เลือกได้เมื่อถึงรอบหน้า`,
};
