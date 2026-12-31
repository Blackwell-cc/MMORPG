// (G11.79 G11.87) Words of the guild quest cards, shared by the town board, the guild window and guild chat.
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { GUILD_QUEST, guildActiveCards, type GuildIdentity, type GuildNotice, type GuildQuestCard, type GuildSummary } from "@upclass/shared/guild.ts";

export const guildNumber = (n: number): string => n.toLocaleString("en-US");

/** (G11.111) Level and members of any guild, for every list of guilds. */
export const guildSizeText = (g: Pick<GuildSummary, "level" | "members" | "capacity">): string =>
  `Lv. ${g.level} · สมาชิก ${g.members}/${g.capacity}`;

export function guildCardText(
  card: Pick<GuildQuestCard, "kind" | "goal" | "mapId" | "typeId">,
  mapName: (id: string) => string,
): { title: string; objective: string } {
  const goal = `${guildNumber(card.goal)} ตัว`,
    map = mapName(card.mapId ?? "");
  switch (card.kind) {
    case "hunt":
      return { title: "ร่วมแรงออกล่า", objective: `กำจัดมอนสเตอร์ ${goal} · บอส 1 ตัวนับเป็น ${GUILD_QUEST.bossKills}` };
    case "map":
      return { title: `ออกล่าที่${map}`, objective: `กำจัดมอนสเตอร์ใน${map} ${goal}` };
    case "species": {
      const monster = MONSTER_TYPES[card.typeId ?? ""]?.name ?? "มอนสเตอร์";
      return { title: `ล่า${monster}`, objective: `กำจัด${monster} ${goal} · พบมากที่${map}` };
    }
    case "pack":
      return { title: "พิชิตฝูงมอนสเตอร์", objective: `กำจัดมอนสเตอร์ที่อยู่เป็นฝูง ${goal}` };
    case "high":
      return { title: "ล่ามอนสเตอร์ระดับสูง", objective: `กำจัดมอนสเตอร์เลเวลใกล้เคียงหรือสูงกว่าเรา ${goal}` };
    case "together":
      return { title: "ร่วมมือทำภารกิจ", objective: `กำจัดมอนสเตอร์ตอนอยู่ปาร์ตี้กับเพื่อนกิลด์ ${goal}` };
  }
}
export const guildCardCount = (card: Pick<GuildQuestCard, "count" | "goal">): string =>
  `${guildNumber(card.count)} / ${guildNumber(card.goal)}`;
export const guildCardFill = (card: Pick<GuildQuestCard, "count" | "goal">): string =>
  `${Math.min(100, (100 * card.count) / card.goal)}%`;
/** Guild chat line when a member takes a card: "Aster รับเควสกิลด์ ล่ากอบลินฝึกหัด 300 ตัว". */
export const guildNoticeText = (e: Pick<GuildNotice, "by" | "card">, mapName: (id: string) => string): string =>
  `${e.by} รับเควสกิลด์ ${guildCardText(e.card, mapName).title} ${guildNumber(e.card.goal)} ตัว`;
/** (G11.107) How many cards, where, and who takes them. Said to everyone, in the guild window and at the town board. */
export const GUILD_TAKE_RULE = `เลือกรับได้พร้อมกัน ${GUILD_QUEST.activeMax} ภารกิจ ที่กระดานภารกิจกลางเมือง`;
export const guildTakers = (guild: Pick<GuildIdentity, "officerName"> | undefined): string =>
  `หัวหน้ากิลด์หรือ${guild?.officerName || "รองหัวหน้า"}`;
export const guildTaken = (cards: readonly GuildQuestCard[]): string =>
  `รับแล้ว ${guildActiveCards(cards)}/${GUILD_QUEST.activeMax}`;
export const guildCardsFull = (cards: readonly GuildQuestCard[]): boolean => guildActiveCards(cards) >= GUILD_QUEST.activeMax;
/** Refusals of taking or dropping a card. */
export const GUILD_CARD_ERRORS: Readonly<Record<string, string>> = {
  "card-taken": "เพื่อนในกิลด์รับใบนี้ไปแล้ว",
  "card-gone": "ใบนี้เปลี่ยนแล้ว ลองเลือกใหม่อีกครั้ง",
  "too-far": "เข้าใกล้กระดานภารกิจก่อน",
  "quest-limit": `กิลด์รับครบ ${GUILD_QUEST.activeMax} ภารกิจแล้ว ทำให้สำเร็จก่อนจึงรับใบใหม่ได้`,
};
