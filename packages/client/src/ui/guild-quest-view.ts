import {
  GUILD_CAP,
  GUILD_LEVEL_EMBLEMS,
  GUILD_LEVEL_GIFT,
  GUILD_QUEST,
  guildCapacity,
  guildMayTake,
  guildQuestRule,
  type GuildAction,
  type GuildPeriod,
  type GuildQuestCard,
  type GuildQuestRule,
  type GuildSnapshot,
} from "@upclass/shared/guild.ts";
import { BOOSTS } from "@upclass/shared/boosts.ts";
import {
  GUILD_TAKE_RULE,
  guildCardCount,
  guildCardFill,
  guildCardText,
  guildTaken,
  guildTakers,
  guildTimeLeft,
  guildWaitText,
  guildNumber,
} from "../logic/guild-quest-text.ts";
import { HUD_ASSETS } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import { hoverItem, itemTip } from "./item-hover.ts";
import { itemIcon } from "./item-icon.ts";
import "./guild-quest-view.css";

export type GuildQuestTab = GuildPeriod | "rewards";
interface Deps {
  mapName(id: string): string;
  send(action: GuildAction): void;
  emblem(host: HTMLElement, id: string): void;
  select(tab: GuildQuestTab): void;
  /** (G11.121) Walks to the town board. Absent where nothing can walk. */
  goToBoard?(): void;
}
function element<K extends keyof HTMLElementTagNameMap>(
  host: HTMLElement,
  tag: K,
  cls: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  el.className = cls;
  if (text !== undefined) el.textContent = text;
  host.append(el);
  return el;
}
function icon(host: HTMLElement, id: number): void {
  const el = element(host, "i", "gqv-icon");
  el.style.backgroundImage = `url(${HUD_ASSETS.icons.url})`;
  el.style.backgroundPosition = `${(id % 5) * 25}% ${Math.floor(id / 5) * 25}%`;
  el.setAttribute("aria-hidden", "true");
}
const labels: Record<GuildQuestTab, string> = {
  daily: "รายวัน",
  weekly: "รายสัปดาห์",
  rewards: "รางวัลเลเวล",
};
const questIcons: Record<GuildQuestRule, number> = {
  hunt: ICON.crossedSwords,
  map: ICON.map,
  species: ICON.huntBook,
  element: ICON.huntBook,
  pack: ICON.crossedSwords,
  high: ICON.huntBook,
  together: ICON.party,
  boss: ICON.crossedSwords,
  members: ICON.party,
};

/** (G11.121) The cards the guild has taken; what is on offer stays on the town board. Progress updates write into the existing rows and keep selection/scroll. */
export class GuildQuestView {
  private readonly list: HTMLElement;
  private readonly resetText: HTMLElement;
  private readonly remainingText: HTMLElement;
  /** (G11.107 G11.122) How many cards the guild may pick, how many it has of this period, and who picks them. */
  private readonly rule: HTMLElement;
  private readonly ruleTaken: HTMLElement;
  private readonly ruleWho: HTMLElement;
  private readonly summaryText: HTMLElement;
  private readonly summaryTrack: HTMLElement;
  private readonly summaryFill: HTMLElement;
  private readonly summaryCount: HTMLElement;
  private readonly tabs: HTMLButtonElement[] = [];
  private snapshot?: GuildSnapshot;
  private key = "";
  private refreshRows: (() => void)[] = [];
  private timer: ReturnType<typeof setInterval>;

  constructor(
    host: HTMLElement,
    private tab: GuildQuestTab,
    private readonly deps: Deps,
    private readonly scroll: Map<GuildQuestTab, number>,
  ) {
    const nav = element(host, "nav", "gqv-tabs");
    nav.setAttribute("aria-label", "ประเภทภารกิจกิลด์");
    for (const id of ["daily", "weekly", "rewards"] as const) {
      const b = element(nav, "button", "", labels[id]);
      b.type = "button";
      this.tabs.push(b);
      b.onclick = () => {
        this.scroll.set(this.tab, this.list.scrollTop);
        this.tab = id;
        this.deps.select(id);
        if (this.snapshot) this.update(this.snapshot);
      };
    }
    const header = element(host, "div", "gqv-header");
    this.resetText = element(header, "span", "");
    this.resetText.title =
      "ใบใหม่เข้ากระดานเมื่อถึงเวลา ใบที่รับแล้วทำต่อได้จนสำเร็จ";
    this.remainingText = element(header, "span", "gqv-remaining");
    this.rule = element(host, "div", "gqv-rule");
    element(this.rule, "span", "", GUILD_TAKE_RULE);
    this.ruleTaken = element(this.rule, "strong", "");
    this.ruleWho = element(this.rule, "small", "");
    this.list = element(host, "div", "gqv-list");
    this.list.tabIndex = 0;
    this.list.setAttribute("role", "region");
    const foot = element(host, "div", "gqv-summary");
    this.summaryText = element(foot, "span", "");
    this.summaryTrack = element(foot, "div", "gqv-track");
    this.summaryFill = element(this.summaryTrack, "i", "");
    this.summaryCount = element(foot, "strong", "");
    this.timer = setInterval(() => this.refreshSummary(), 1000);
    (this.timer as unknown as { unref?: () => void }).unref?.();
  }
  destroy(): void {
    this.scroll.set(this.tab, this.list.scrollTop);
    clearInterval(this.timer);
    if (this.tab === "rewards") itemTip().hide();
  }

  update(s: GuildSnapshot): void {
    this.snapshot = s;
    (["daily", "weekly", "rewards"] as const).forEach((id, i) => {
      this.tabs[i]!.classList.toggle("active", id === this.tab);
      this.tabs[i]!.setAttribute("aria-pressed", String(id === this.tab));
    });
    this.list.setAttribute("aria-label", labels[this.tab]);
    const cards = this.taken(s);
    const key =
      this.tab === "rewards"
        ? JSON.stringify([
            this.tab,
            s.guild?.level,
            s.guild?.emblem,
            s.levelGiftClaimed,
            s.members.find((m) => m.playerId === s.selfId)?.role,
          ])
        : JSON.stringify([
            this.tab,
            !s.quests,
            cards.map((c) => [c.id, c.state, c.goal, c.exp]),
            guildWaitText(s),
          ]);
    if (key !== this.key) {
      const top = this.key.startsWith(`["${this.tab}"`)
        ? this.list.scrollTop
        : (this.scroll.get(this.tab) ?? 0);
      this.key = key;
      this.refreshRows = [];
      this.list.replaceChildren();
      if (this.tab === "rewards") this.rewards(s);
      else if (!s.quests)
        element(this.list, "p", "gqv-empty", "กำลังโหลดภารกิจ");
      else if (cards.length === 0) this.nothing(s);
      else for (const c of cards) this.card(c);
      this.list.scrollTop = top;
    }
    this.refreshRows.forEach((fn) => fn());
    this.refreshSummary();
  }

  private taken(s: GuildSnapshot): GuildQuestCard[] {
    return s.quests?.cards.filter((c) => c.period === this.tab && c.state !== "offered") ?? [];
  }
  private nothing(s: GuildSnapshot): void {
    const box = element(this.list, "div", "gqv-none");
    element(box, "strong", "", "ยังไม่ได้รับเควส");
    element(box, "span", "", guildWaitText(s));
    const role = s.members.find((m) => m.playerId === s.selfId)?.role;
    if (!this.deps.goToBoard || !guildMayTake(role)) return;
    const go = element(box, "button", "gd-gold", "นำทางไปกระดาน");
    go.type = "button";
    go.onclick = () => this.deps.goToBoard!();
  }

  private card(c: GuildQuestCard): void {
    const row = element(this.list, "article", "gqv-card");
    row.classList.toggle("gqv-done", c.state === "done");
    const picture = element(row, "div", "gqv-picture");
    icon(picture, questIcons[guildQuestRule(c.kind)]);
    const body = element(row, "div", "gqv-body");
    const words = guildCardText(c, this.deps.mapName);
    element(body, "strong", "gqv-title", words.title);
    element(body, "small", "gqv-objective", words.objective);
    const track = element(body, "div", "gqv-track");
    const fill = element(track, "i", "");
    const count = element(track, "span", "");
    const reward = element(row, "div", "gqv-reward");
    icon(reward, ICON.guild);
    const detail = element(reward, "div", "");
    element(detail, "small", "", "รางวัล");
    element(detail, "strong", "", `${guildNumber(c.exp)} Guild EXP`);
    const state = element(detail, "small", "gqv-state");
    reward.title = `ได้รับ ${guildNumber(c.exp)} Guild EXP อัตโนมัติเมื่อภารกิจสำเร็จ`;
    this.refreshRows.push(() => {
      const all = this.snapshot?.quests?.cards ?? [];
      const current = all.find((x) => x.id === c.id) ?? c;
      state.textContent = c.state === "done" ? "✓ สำเร็จแล้ว" : "กำลังทำ";
      fill.style.width = guildCardFill(current);
      count.textContent = guildCardCount(current);
      track.setAttribute("aria-label", guildCardCount(current));
    });
  }

  private rewards(s: GuildSnapshot): void {
    const guild = s.guild;
    if (!guild) return;
    const leader =
      s.members.find((m) => m.playerId === s.selfId)?.role === "leader";
    for (let level = 1; level <= GUILD_CAP; level++) {
      const reached = guild.level >= level;
      const row = element(this.list, "article", "gqv-level");
      row.classList.toggle("gqv-unlocked", reached);
      element(row, "span", "gqv-level-shield", `Lv. ${level}`).title = reached
        ? "ปลดล็อกแล้ว"
        : "ยังไม่ปลดล็อก";
      element(
        row,
        "strong",
        "gqv-capacity",
        `สมาชิก ${guildCapacity(level)} คน`,
      );
      const extra = element(row, "div", "gqv-extra");
      const emblems = GUILD_LEVEL_EMBLEMS.filter((e) => e.level === level);
      if (emblems.length) {
        element(
          extra,
          "small",
          "",
          level === 10 ? "ตราเกียรติยศ" : "ตรากิลด์เพิ่มเติม",
        );
        const picks = element(extra, "div", "gqv-emblem-picks");
        for (const e of emblems) {
          const pick = element(picks, "div", "gqv-emblem-pick");
          const b = element(pick, "button", "gqv-emblem-btn");
          b.type = "button";
          b.title = e.name;
          b.setAttribute("aria-label", e.name);
          b.disabled = !reached || !leader;
          b.classList.toggle("selected", guild.emblem === e.id);
          this.deps.emblem(b, e.id);
          b.onclick = () => this.deps.send({ action: "emblem", emblem: e.id });
          if (reached && guild.emblem === e.id) element(pick, "small", "gqv-emblem-worn", "ใช้อยู่");
          else if (reached && leader) this.wear(pick, "ใช้ตรานี้", e.id);
        }
      } else if (level === GUILD_LEVEL_GIFT.level) {
        const item = element(extra, "button", "gqv-gift");
        item.type = "button";
        itemIcon(GUILD_LEVEL_GIFT.itemTypeId, item, 34);
        const line = {
          itemTypeId: GUILD_LEVEL_GIFT.itemTypeId,
          name: BOOSTS.base.name,
          qty: GUILD_LEVEL_GIFT.qty,
        };
        hoverItem(item, () => line);
        item.onclick = () => itemTip().show(item, line);
        item.title = "คัมภีร์ดาวรุ่งติดตัว ×1 · 1 ชั่วโมง";
        element(extra, "small", "", "คัมภีร์ดาวรุ่ง ×1");
      } else
        element(
          extra,
          "small",
          "",
          level === 1 ? "เริ่มต้นกิลด์" : "เพิ่มความจุสมาชิก",
        );
      if (level === 1 && leader && guild.firstEmblem) this.wear(extra, "ใช้ตราเดิม", guild.firstEmblem);
      const state = element(row, "div", "gqv-level-state");
      if (level === GUILD_LEVEL_GIFT.level && reached && !s.levelGiftClaimed) {
        const claim = element(state, "button", "gd-gold", "รับรางวัล");
        claim.type = "button";
        claim.onclick = () => this.deps.send({ action: "claimLevelGift" });
      } else
        element(
          state,
          "span",
          reached ? "gqv-check" : "gqv-locked",
          level === GUILD_LEVEL_GIFT.level && s.levelGiftClaimed
            ? "✓ รับแล้ว"
            : reached
              ? "✓ ปลดล็อกแล้ว"
              : "🔒",
        );
    }
  }

  /** (G11.126) The only place an emblem is changed after the guild is made. */
  private wear(host: HTMLElement, label: string, emblem: string): void {
    const b = element(host, "button", "gd-button gqv-wear", label);
    b.type = "button";
    b.onclick = () => this.deps.send({ action: "emblem", emblem });
  }

  private refreshSummary(): void {
    const s = this.snapshot;
    if (!s?.guild) return;
    this.rule.hidden = this.tab === "rewards";
    this.ruleWho.textContent = `คนรับ: ${guildTakers(s.guild)}`;
    if (this.tab === "rewards") {
      this.resetText.textContent =
        s.guild.level < GUILD_CAP
          ? `เลเวลถัดไป Lv. ${s.guild.level + 1} · สมาชิก ${guildCapacity(s.guild.level + 1)} คน`
          : "ปลดล็อกครบทุกเลเวล";
      this.remainingText.hidden = true;
      this.summaryTrack.hidden = true;
      this.summaryCount.hidden = true;
      this.summaryText.textContent =
        "หัวหน้ากด “ใช้ตรานี้” เพื่อเปลี่ยนตรา · คัมภีร์รับได้ครั้งเดียวต่อบัญชี";
      return;
    }
    this.ruleTaken.textContent = guildTaken(s.quests?.cards ?? [], this.tab);
    this.remainingText.hidden = false;
    this.summaryTrack.hidden = false;
    this.summaryCount.hidden = false;
    const end =
      this.tab === "daily" ? s.quests?.dailyEndsAt : s.quests?.weeklyEndsAt;
    this.resetText.textContent = `รีเซ็ต${this.tab === "daily" ? "ทุกวัน" : "วันจันทร์"} 00:00 น. (ไทย)`;
    this.remainingText.textContent = `เหลือ ${guildTimeLeft(end)}`;
    const cards = this.taken(s);
    const done = cards.filter((c) => c.state === "done").length;
    this.summaryText.textContent =
      "สำเร็จราย" + (this.tab === "daily" ? "วัน" : "สัปดาห์");
    this.summaryFill.style.width = `${Math.min(100, (done / GUILD_QUEST.picks) * 100)}%`;
    this.summaryCount.textContent = `${done} / ${GUILD_QUEST.picks} ภารกิจ`;
    this.summaryCount.title = "รับใบใหม่ที่กระดานกลางเมือง";
  }
}
