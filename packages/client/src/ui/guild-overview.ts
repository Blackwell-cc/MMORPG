// (G11.124) The first page of the guild window, the same for every member: how far the guild is, its place among the
// guilds, its quests, who helped most this week, and what it stands for in the leader's words.
import { GUILD_CAP, GUILD_QUEST, guildPicked, guildRequiredExp, type GuildPeriod, type GuildSnapshot } from "@upclass/shared/guild.ts";
import { guildHelpRows } from "../logic/guild-help.ts";
import { guildNumber, guildRoundNotice } from "../logic/guild-quest-text.ts";
import { portraitInto } from "./class-portrait.ts";
import "./guild-overview.css";

export const GUILD_TOP_HELPERS = 3;
interface Deps {
  quests(): void;
  ranking(): void;
  /** Absent for everyone but the leader. */
  edit?(): void;
  /** Absent for the leader, who leaves from the settings page. */
  leave?(): void;
}
function make<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, host: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  host.append(e);
  return e;
}
function button(host: HTMLElement, label: string, fn: () => void, cls = "gd-button"): void {
  const b = make("button", cls, host, label);
  b.type = "button";
  b.onclick = fn;
}
/** "ขาดอีก", "300 EXP", "ถึง Lv. 2" */
export function guildNextLevel(guild: { level: number; exp: number }): [string, string, string] {
  return guild.level >= GUILD_CAP
    ? ["เลเวลกิลด์", "สูงสุดแล้ว", `Lv. ${guild.level}`]
    : ["ขาดอีก", `${guildNumber(Math.max(0, guildRequiredExp(guild.level) - guild.exp))} EXP`, `ถึง Lv. ${guild.level + 1}`];
}
/** "กำลังทำ 2 · เสร็จ 1 จาก 3 ใบ" */
export function guildRoundText(s: Pick<GuildSnapshot, "quests">, period: GuildPeriod): string {
  const cards = s.quests?.cards ?? [], done = cards.filter((c) => c.period === period && c.state === "done").length, picked = guildPicked(cards, period);
  return picked ? `กำลังทำ ${picked - done} · เสร็จ ${done} จาก ${GUILD_QUEST.picks} ใบ` : "ยังไม่ได้รับเควส";
}

/** Everything that decides what the page shows: drawn again only when this changes. */
export const overviewKey = (s: GuildSnapshot): string =>
  JSON.stringify([
    s.guild?.level, s.guild?.mustRename, s.guild?.exp, s.guild?.description, s.standing, s.capacity, s.members.length, s.members.filter((m) => m.online).length,
    guildRoundNotice(s), guildRoundText(s, "daily"), guildRoundText(s, "weekly"),
    top(s).map(({ member: m, points }) => [m.name, m.avatar, points]),
  ]);
const top = (s: GuildSnapshot) => guildHelpRows(s.members, s.help, "week").filter((r) => r.points > 0).slice(0, GUILD_TOP_HELPERS);

export function drawGuildOverview(host: HTMLElement, s: GuildSnapshot, deps: Deps): void {
  const guild = s.guild;
  if (!guild) return;
  if (guild.mustRename) make("p", "gov-card gov-rename", host, "ชื่อกิลด์เดิมไม่เหมาะสมกับเกม รอหัวหน้ากิลด์ตั้งชื่อใหม่");
  const facts = make("div", "gov-facts", host);
  const fact = (label: string, value: string, more: string) => {
    const box = make("section", "gov-card gov-fact", facts);
    make("span", "", box, label);
    make("strong", "", box, value);
    make("small", "", box, more);
  };
  fact(...guildNextLevel(guild));
  fact("อันดับกิลด์", s.standing ? `อันดับ ${s.standing.place}` : "…", s.standing ? `จาก ${guildNumber(s.standing.of)} กิลด์ · ${guildNumber(s.standing.points)} แต้ม` : "");
  fact("สมาชิก", `${s.members.length} / ${s.capacity ?? s.members.length}`, `ออนไลน์ ${s.members.filter((m) => m.online).length} คน`);

  const quests = make("section", "gov-card gov-quests", host);
  const questHead = make("header", "", quests);
  make("h3", "", questHead, "เควสกิลด์");
  button(questHead, "ดูเควส", deps.quests);
  const wait = guildRoundNotice(s);
  if (wait) make("strong", "gd-round", quests, wait);
  for (const [period, label] of [["daily", "รายวัน"], ["weekly", "รายสัปดาห์"]] as const) {
    const line = make("p", "gov-line", quests);
    make("span", "", line, label);
    make("b", "", line, guildRoundText(s, period));
  }

  const help = make("section", "gov-card gov-help", host);
  const helpHead = make("header", "", help);
  make("h3", "", helpHead, "ช่วยกิลด์มากสุดสัปดาห์นี้");
  button(helpHead, "ดูอันดับ", deps.ranking);
  const rows = top(s);
  if (!rows.length) make("p", "gov-empty", help, "ยังไม่มีใครได้แต้มสัปดาห์นี้");
  for (const { member: m, points, place } of rows) {
    const line = make("p", "gov-line", help);
    make("i", "gov-place", line, String(place));
    portraitInto(make("div", "gd-avatar", line), m.avatar);
    make("span", "", line, m.name).title = m.name;
    make("b", "", line, `${guildNumber(points)} แต้ม`);
  }

  const about = make("section", "gov-card gov-about", host);
  const aboutHead = make("header", "", about);
  make("h3", "", aboutHead, "วิสัยทัศน์ของกิลด์");
  if (deps.edit) button(aboutHead, "แก้ไข", deps.edit);
  make("p", guild.description ? "" : "gov-empty", about,
    guild.description || (deps.edit ? "เขียนบอกสมาชิกได้ว่ากิลด์ของเราอยากไปทางไหน" : "หัวหน้ากิลด์ยังไม่ได้เขียน"));
  if (deps.leave) button(host, "ออกจากกิลด์", deps.leave, "gd-button gov-leave");
}
