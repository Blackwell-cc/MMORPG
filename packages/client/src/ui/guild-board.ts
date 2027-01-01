// (G11.87) "เควสกิลด์" side of the town's quest board: the leader or an officer takes a card here for the whole guild
// (G11.122: three of the five of a day, and three of the five of a week). (G11.121) Everyone else sees what was taken.
// Shows what the server sent; the server decides everything, also whether we stand at the board.
import {
  GUILD_CAP,
  guildMayTake,
  guildRequiredExp,
  type GuildAction,
  type GuildPeriod,
  type GuildQuestCard,
  type GuildResult,
  type GuildSnapshot,
} from "@upclass/shared/guild.ts";
import { GUILD_CARD_ERRORS, GUILD_TAKE_RULE, guildCardCount, guildCardFill, guildCardsFull, guildCardText, guildNumber, guildTaken, guildTakers, guildTimeLeft, guildWaitText } from "../logic/guild-quest-text.ts";
import { QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import "./guild-board.css";

export interface GuildBoardDeps {
  /** The latest block of the server (kept by the guild window). Undefined = not here yet. */
  state(): GuildSnapshot | undefined;
  send(action: GuildAction): boolean;
  mapName(id: string): string;
  openGuild(): void;
  /** The guild window shows the same block: leaving the board must not stop its updates. */
  windowOpen(): boolean;
  /** (G11.121) The cards are on the screen now: the number on the guild button goes. */
  viewed?(): void;
}
function make<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, host: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  host.append(e);
  return e;
}
function picture(src: string, cls: string, host: HTMLElement): void {
  const i = make("img", cls, host);
  i.alt = "";
  i.draggable = false;
  i.src = src;
}
const ERRORS: Record<string, string> = {
  ...GUILD_CARD_ERRORS,
  "no-guild": "คุณยังไม่มีกิลด์",
  "no-permission": "หัวหน้าหรือรองหัวหน้าเท่านั้นที่รับและทิ้งเควสได้",
  "rate-limited": "กดเร็วเกินไป รอสักครู่แล้วลองอีกครั้ง",
};

export class GuildBoard {
  readonly root: HTMLDivElement;
  private key = "";
  /** Writes new numbers into the rows on the page, so a button being pressed is never replaced. */
  private fill: () => void = () => {};
  private message = "";
  private pending = false;
  /** The card whose "ทิ้งเควส" was pressed once. */
  private dropping?: string;
  private period: GuildPeriod = "daily";
  private clock?: ReturnType<typeof setInterval>;

  constructor(host: HTMLElement, private readonly deps: GuildBoardDeps) {
    this.root = make("div", "tboard-list gq-list", host);
    this.root.hidden = true;
  }
  get open(): boolean {
    return !this.root.hidden;
  }
  show(): void {
    if (this.open) return;
    this.root.hidden = false;
    this.message = "";
    this.pending = false;
    this.dropping = undefined;
    this.key = "";
    this.clock = setInterval(() => this.fill(), 1000);
    (this.clock as unknown as { unref?: () => void }).unref?.();
    this.sync();
    this.update();
    this.deps.viewed?.();
  }
  hide(): void {
    if (!this.open) return;
    this.root.hidden = true;
    clearInterval(this.clock);
    if (!this.deps.windowOpen()) this.deps.send({ action: "unwatch" });
  }
  /** The connection came back: an answer that was on its way is lost. The guild window asks for the new block. */
  reconnected(): void {
    this.pending = false;
    this.update();
  }
  private sync(): void {
    this.deps.send({ action: "sync", watch: true });
  }
  result(e: GuildResult): void {
    if (!this.open || !this.pending) return;
    this.pending = false;
    this.dropping = undefined;
    this.message = e.ok ? "" : (ERRORS[e.reason ?? ""] ?? "ทำรายการไม่สำเร็จ ลองอีกครั้ง");
    if (!e.ok) this.sync();
    this.update();
  }
  private act(action: "takeQuest" | "dropQuest", id: string): void {
    if (this.pending) return;
    this.pending = this.deps.send({ action, id });
    this.message = this.pending ? "" : "ยังไม่ได้เชื่อมต่อ";
    this.update();
  }
  update(): void {
    if (!this.open) return;
    const snap = this.deps.state(),
      cards = snap?.quests?.cards ?? [],
      role = snap?.members.find((m) => m.playerId === snap.selfId)?.role;
    const key = JSON.stringify([
      snap ? (snap.guild?.id ?? "no guild") : "loading", snap?.guild?.officerName, role, this.message, this.pending, this.dropping, this.period,
      cards.map((c) => [c.id, c.state, c.takenBy]),
    ]);
    if (key === this.key) return this.fill();
    this.key = key;
    const top = this.root.scrollTop;
    this.root.replaceChildren();
    this.fill = () => {};
    if (!snap) make("p", "tboard-empty", this.root, "กำลังโหลดเควสกิลด์…");
    else if (!snap.guild) this.invitation();
    else this.cards(cards, guildMayTake(role), snap);
    this.root.scrollTop = top;
  }
  private invitation(): void {
    const box = make("div", "gq-none", this.root);
    make("b", "", box, "เควสกิลด์ทำด้วยกันทั้งกิลด์");
    make("p", "", box, "คุณยังไม่มีกิลด์ สร้างกิลด์ใหม่ หรือให้เพื่อนเชิญเข้ากิลด์ แล้วกลับมารับเควสที่กระดานนี้");
    const go = make("button", "tdlg-act gq-button", box, "สร้างหรือเข้ากิลด์");
    go.type = "button";
    go.onclick = () => this.deps.openGuild();
  }
  private cards(all: readonly GuildQuestCard[], mayManage: boolean, snap: GuildSnapshot): void {
    const head = make("p", "gq-head", this.root),
      writers: (() => void)[] = [
        () => {
          const g = this.deps.state()?.guild;
          if (!g) return;
          head.textContent =
            `${g.name} · Lv. ${g.level} · ` +
            (g.level >= GUILD_CAP ? "เลเวลสูงสุด" : `${guildNumber(g.exp)} / ${guildNumber(guildRequiredExp(g.level))} EXP กิลด์`);
        },
      ];
    const tabs = make("div", "tboard-tabs gq-tabs", this.root);
    tabs.setAttribute("role", "tablist");
    for (const [period, label] of [["daily", "รายวัน"], ["weekly", "รายสัปดาห์"]] as const) {
      const tab = make("button", "", tabs, label);
      tab.type = "button";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(period === this.period));
      tab.onclick = () => {
        this.period = period;
        this.message = "";
        this.dropping = undefined;
        this.root.scrollTop = 0;
        this.update();
      };
    }
    const cards = all.filter((c) => c.period === this.period && (mayManage || c.state !== "offered")),
      full = guildCardsFull(all, this.period),
      rule = make("p", "gq-rule", this.root);
    make("b", "", rule, guildTaken(all, this.period));
    const left = make("span", "", rule);
    make("span", "", rule, `คนรับ: ${guildTakers(snap.guild)}`);
    rule.title = GUILD_TAKE_RULE;
    writers.push(() => {
      const quests = this.deps.state()?.quests;
      left.textContent = `ชุดใหม่ในอีก ${guildTimeLeft(this.period === "daily" ? quests?.dailyEndsAt : quests?.weeklyEndsAt)}`;
    });
    if (this.message) make("p", "gq-message", this.root, this.message).setAttribute("role", "status");
    for (const card of cards) writers.push(this.row(card, mayManage, full));
    if (!cards.length) {
      const none = make("div", "gq-none", this.root);
      make("b", "", none, "ยังไม่ได้รับเควส");
      make("p", "", none, mayManage ? "ยังไม่มีเควสให้เลือกในรอบนี้" : guildWaitText(snap));
    }
    this.fill = () => writers.forEach((write) => write());
    this.fill();
  }
  private row(card: GuildQuestCard, mayManage: boolean, full: boolean): () => void {
    const row = make("div", `gq-row ${card.state}`, this.root),
      words = guildCardText(card, this.deps.mapName);
    row.dataset.card = card.kind;
    picture(questArt(card.state === "done" ? QUEST_UI.stamp : QUEST_UI.notice), "tboard-notice", row);
    const text = make("div", "gq-text", row);
    make("b", "", text, words.title);
    make("span", "", text, words.objective);
    const side = make("div", "gq-side", row);
    make("strong", "", side, `+${guildNumber(card.exp)} EXP กิลด์`);
    if (card.state === "offered") {
      const take = make("button", "tdlg-act gq-button", side, full ? "เลือกครบแล้ว" : "รับเควส");
      take.type = "button";
      take.disabled = this.pending || full;
      take.setAttribute("aria-label", `${take.textContent} ${words.title}`);
      take.onclick = () => this.act("takeQuest", card.id);
      return () => {};
    }
    make("small", "", side, card.state === "done" ? "สำเร็จแล้ว" : "กำลังทำ");
    const bar = make("i", "", make("div", "gq-bar", text)),
      line = make("small", "", text);
    if (mayManage && card.state === "active") {
      const sure = this.dropping === card.id,
        drop = make("button", "gq-drop", side, sure ? "ยืนยันทิ้ง" : "ทิ้งเควส");
      drop.type = "button";
      drop.disabled = this.pending;
      drop.title = "ความคืบหน้าของใบนี้จะหายไป";
      drop.onclick = () => {
        if (sure) return this.act("dropQuest", card.id);
        this.dropping = card.id;
        this.message = "ทิ้งแล้วความคืบหน้าของใบนี้จะหายไป กดยืนยันอีกครั้ง";
        this.update();
      };
    }
    return () => {
      const now = this.deps.state()?.quests?.cards.find((c) => c.id === card.id) ?? card;
      bar.style.width = guildCardFill(now);
      line.textContent = `${guildCardCount(now)} · รับโดย ${now.takenBy ?? "-"}`;
    };
  }
}
