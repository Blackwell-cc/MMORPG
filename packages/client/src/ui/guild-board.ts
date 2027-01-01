// (G11.87) "เควสกิลด์" side of the town's quest board: the leader or an officer takes a card here for the whole guild
// (G11.107: up to three at a time); everyone else sees who can.
// Shows what the server sent; the server decides everything, also whether we stand at the board.
import {
  GUILD_CAP,
  guildMayTake,
  guildRequiredExp,
  type GuildAction,
  type GuildQuestCard,
  type GuildResult,
  type GuildSnapshot,
} from "@upclass/shared/guild.ts";
import { GUILD_CARD_ERRORS, GUILD_TAKE_RULE, guildCardCount, guildCardFill, guildCardsFull, guildCardText, guildNumber, guildTaken, guildTakers } from "../logic/guild-quest-text.ts";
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
    this.sync();
    this.update();
  }
  hide(): void {
    if (!this.open) return;
    this.root.hidden = true;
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
      snap ? (snap.guild?.id ?? "no guild") : "loading", snap?.guild?.officerName, role, this.message, this.pending, this.dropping,
      cards.map((c) => [c.id, c.state, c.takenBy]),
    ]);
    if (key === this.key) return this.fill();
    this.key = key;
    const top = this.root.scrollTop;
    this.root.replaceChildren();
    this.fill = () => {};
    if (!snap) make("p", "tboard-empty", this.root, "กำลังโหลดเควสกิลด์…");
    else if (!snap.guild) this.invitation();
    else this.cards(cards, guildMayTake(role));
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
  private cards(cards: readonly GuildQuestCard[], mayManage: boolean): void {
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
    const guild = this.deps.state()?.guild,
      full = guildCardsFull(cards),
      rule = make("p", "gq-rule", this.root, `${GUILD_TAKE_RULE} · `);
    make("b", "", rule, guildTaken(cards));
    rule.append(" · ");
    make("span", "", rule, `คนรับ: ${guildTakers(guild)}`);
    if (this.message) make("p", "gq-message", this.root, this.message).setAttribute("role", "status");
    for (const period of ["daily", "weekly"] as const) {
      const available = cards.filter(c => c.period === period);
      if (!available.length) continue;
      make("h4", "gq-head", this.root, period === "daily" ? "เควสรายวัน" : "เควสรายสัปดาห์");
      for (const card of available) writers.push(this.row(card, mayManage, full));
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
      if (!mayManage) {
        make("em", "gq-wait", side, `ให้${guildTakers(this.deps.state()?.guild)}รับ`);
        return () => {};
      }
      const take = make("button", "tdlg-act gq-button", side, full ? "รับครบแล้ว" : "รับเควส");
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
