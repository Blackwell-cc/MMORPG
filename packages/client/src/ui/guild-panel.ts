import { jobAndLevel } from "@upclass/shared/avatar.ts";
import {
  GUILD_ABOUT_MAX,
  GUILD_CAP,
  GUILD_COLORS,
  GUILD_EMBLEMS,
  GUILD_LEVEL_EMBLEMS,
  GUILD_NAME_MIN,
  GUILD_TEXT_MAX,
  guildCapacity,
  guildRequiredExp,
  type GuildAction,
  type GuildIdentity,
  type GuildMember,
  type GuildProgress,
  type GuildResult,
  type GuildSnapshot,
} from "@upclass/shared/guild.ts";
import { MAX_LEVEL } from "@upclass/shared/data/progression.ts";
import {
  PLAYER_NAME_MAX,
  PLAYER_NAME_MAX_CODE_POINTS,
} from "@upclass/shared/rules/player-name.ts";
import { guildNumber, guildSizeText } from "../logic/guild-quest-text.ts";
import { guildHelpRows, type GuildHelpSpan } from "../logic/guild-help.ts";
import { drawGuildOverview, overviewKey } from "./guild-overview.ts";
import { GuildQuestView, type GuildQuestTab } from "./guild-quest-view.ts";
import { nameErrorText } from "../logic/player-name.ts";
import { portraitInto } from "./class-portrait.ts";
import { HUD_ASSETS } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import "./guild-panel.css";
import { drawGuildDirectory, drawGuildApplication, drawGuildInbox } from "./guild-recruitment-view.ts";
import type { GuildDirectoryEntry } from "@upclass/shared/guild-recruitment.ts";

const LABELS = [
  "ใบไม้",
  "หมาป่า",
  "ดาว",
  "ปีก",
  "ดาบ",
  "จันทร์",
  "อาทิตย์",
  "ต้นไม้",
  "มงกุฎ",
  "ดอกไม้",
  "หอคอย",
  "ไฟ",
  "อัญมณี",
  "อุ้งเท้า",
  "ตำรา",
  "ภูเขา",
];
const ERRORS: Record<string, string> = {
  "level-low": "เลเวลของคุณยังไม่ถึงที่กิลด์นี้กำหนด",
  "note-too-long": "เงื่อนไขรับสมัครยาวเกินไป",
  "note-not-allowed": "เงื่อนไขรับสมัครมีคำที่ใช้ไม่ได้",
  "recruitment-closed": "กิลด์นี้ปิดรับสมัครแล้ว",
  "already-applied": "ส่งใบสมัครไปแล้ว",
  "application-missing": "ไม่พบใบสมัครนี้",
  "bad-input": "ตรวจสอบข้อมูลที่กรอกอีกครั้ง",
  "name-taken": "ชื่อกิลด์นี้ถูกใช้แล้ว",
  "already-member": "ผู้เล่นนี้มีกิลด์อยู่แล้ว",
  "no-permission": "คุณไม่มีสิทธิ์ทำรายการนี้",
  full: "สมาชิกกิลด์เต็มแล้ว",
  expired: "คำเชิญหมดอายุ",
  "not-online": "ไม่พบผู้เล่นที่ออนไลน์",
  "no-guild": "คุณยังไม่มีกิลด์",
  unavailable: "ระบบกิลด์ยังไม่พร้อม",
  "server-error": "ดำเนินการไม่สำเร็จ ลองอีกครั้ง",
  "rate-limited": "กดเร็วเกินไป รอสักครู่แล้วลองอีกครั้ง",
  "name-empty": nameErrorText("empty"),
  "name-too-short": `ชื่อสั้นเกินไป ใช้อย่างน้อย ${GUILD_NAME_MIN} ตัว`,
  "name-too-long": "ชื่อยาวเกินไป",
  "name-bad-chars": nameErrorText("bad-chars"),
  "name-not-allowed": nameErrorText("not-allowed"),
  "name-settled": "กิลด์นี้ตั้งชื่อใหม่แล้ว",
  "text-too-long": "คำอธิบายกิลด์ยาวเกินไป",
  "text-not-allowed": "คำอธิบายกิลด์มีคำที่ใช้ไม่ได้",
  "level-locked": "ยังไม่ถึงเลเวลที่กำหนด",
  "already-claimed": "บัญชีนี้รับรางวัลแล้ว",
  "bag-full": "กระเป๋าหรือน้ำหนักเต็ม ลองใหม่เมื่อมีพื้นที่",
};
function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls: string,
  host: HTMLElement,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  host.append(e);
  return e;
}
function button(
  host: HTMLElement,
  label: string,
  fn: () => void,
  gold = false,
): HTMLButtonElement {
  const b = make("button", gold ? "gd-gold" : "gd-button", host, label);
  b.type = "button";
  b.onclick = fn;
  return b;
}
const ART = `${import.meta.env.BASE_URL}art/guild/`;
function colorPosition(color: string): string {
  const index = Math.max(
    0,
    GUILD_COLORS.indexOf(color as (typeof GUILD_COLORS)[number]),
  );
  return `${((index % 4) * 100) / 3}% ${Math.floor(index / 4) * 50}%`;
}
function symbol(host: HTMLElement, emblem: string, cls = ""): HTMLElement {
  const mark = make("i", `gd-symbol ${cls}`, host);
  const unlocked = GUILD_LEVEL_EMBLEMS.findIndex((e) => e.id === emblem);
  if (unlocked >= 0) {
    mark.style.backgroundSize = "200% 200%";
    mark.style.backgroundPosition = `${(unlocked % 2) * 100}% ${Math.floor(unlocked / 2) * 100}%`;
    mark.style.backgroundImage = `url(${ART}level-emblems.webp)`;
  } else {
    const index = Math.max(
      0,
      GUILD_EMBLEMS.indexOf(emblem as (typeof GUILD_EMBLEMS)[number]),
    );
    mark.style.backgroundPosition = `${((index % 4) * 100) / 3}% ${(Math.floor(index / 4) * 100) / 3}%`;
    mark.style.backgroundImage = `url(${ART}emblems.webp)`;
  }
  mark.setAttribute("aria-hidden", "true");
  return mark;
}
function badge(
  host: HTMLElement,
  emblem: string,
  color: string,
  cls = "",
): HTMLElement {
  const shield = make("span", `gd-crest ${cls}`, host);
  shield.style.backgroundPosition = colorPosition(color);
  shield.style.backgroundImage = `url(${ART}crests.webp)`;
  symbol(shield, emblem);
  return shield;
}
function icon(host: HTMLElement, index: number): void {
  const mark = document.createElement("i");
  mark.className = "gd-icon";
  mark.style.backgroundImage = `url(${HUD_ASSETS.icons.url})`;
  mark.style.backgroundPosition = `${(index % 5) * 25}% ${Math.floor(index / 5) * 25}%`;
  mark.setAttribute("aria-hidden", "true");
  host.prepend(mark);
}
/** What the settings page starts from. */
const profileOf = (s: GuildSnapshot | undefined): ProfileDraft => ({
  description: s?.guild?.description ?? "",
  joinNote: s?.recruitment?.joinNote ?? "",
  minLevel: s?.recruitment?.minLevel ?? 1,
  open: s?.recruitment?.open ?? true,
});
interface Deps {
  send(action: GuildAction): boolean;
  chat(): void;
  mapName(id: string): string;
  notice(text: string): void;
  membership(id: string | undefined): void;
  badge(count: number): void;
  /** (G11.121) New days and weeks of guild quests the leader or an officer has not looked at (button-notices.ts). */
  rounds?: { unseen(s: GuildSnapshot): number; view(s: GuildSnapshot): void };
  /** (G11.121) Walks to the town's quest board. */
  goToBoard?(): void;
  /** The town's quest board shows the same block: closing this window must not stop its updates. */
  boardOpen?(): boolean;
}
type GuildTab = "overview" | "members" | "quests" | "ranking" | "applications" | "settings";
type ProfileDraft = Omit<Extract<GuildAction, { action: "profile" }>, "action">;
export class GuildPanel {
  readonly dialog: HTMLDialogElement;
  private body: HTMLElement;
  private title: HTMLElement;
  private snap?: GuildSnapshot;
  private tab: GuildTab = "overview";
  private guestPage: "directory" | "create" | "application" = "directory";
  private directorySearch = "";
  private applicationGuild?: GuildDirectoryEntry;
  private applicationMessage = "";
  private name = "";
  private description = "";
  /** (G11.127) The new guild name as it is being written. */
  private newName = "";
  private emblem: string = GUILD_EMBLEMS[0];
  private color: string = GUILD_COLORS[0];
  private search = "";
  private questTab: GuildQuestTab = "daily";
  /** (G11.106) */
  private rankTab: "members" | "guilds" = "members";
  private helpSpan: GuildHelpSpan = "total";
  private readonly questScroll = new Map<GuildQuestTab, number>();
  private questView?: GuildQuestView;
  private scrollPositions = new Map<string, number>();
  private inviteName = "";
  private inviteOpen = false;
  private roleFilter = "all";
  /** (G11.125) The settings page as it is being written, until it is saved. */
  private draft?: ProfileDraft;
  private confirmation?: { text: string; action: GuildAction };
  private message = "";
  private pending = false;
  private pendingAction?: GuildAction["action"];
  /** (G11.100) Whom the invitation being sent from the menu on a player is for. */
  private invited?: string;
  /** Parts of the open page that new numbers are written into, so nothing being typed or picked is rebuilt. */
  private hero?: () => void;
  private quest?: () => void;
  private fill?: () => void;
  private late = false;
  /** The latest block with the latest numbers, also while the window is closed. */
  get state(): GuildSnapshot | undefined {
    return this.snap;
  }
  get isOpen(): boolean {
    return this.dialog.open;
  }
  /** (G11.100) The leader and officers may invite. Only decides what is offered: the server checks again. */
  get canInvite(): boolean {
    const role = this.snap?.guild && this.snap.members.find((m) => m.playerId === this.snap?.selfId)?.role;
    return role === "leader" || role === "officer";
  }
  /** (G11.100) An invitation from the menu on a player: this window stays closed and the answer comes as a notice. */
  invitePlayer(name: string): void {
    if (this.pending) return this.deps.notice("รอผลรายการกิลด์ก่อนหน้าสักครู่");
    this.send({ action: "invite", name });
    if (this.pending) this.invited = name;
    else this.deps.notice(this.message);
  }
  constructor(private deps: Deps) {
    this.dialog = make("dialog", "gd-window", document.body);
    this.dialog.setAttribute("aria-label", "กิลด์");
    const head = make("header", "gd-header", this.dialog);
    const heading = make("div", "gd-header-title", head);
    icon(heading, ICON.guild);
    this.title = make("h2", "", heading, "กิลด์");
    const close = button(head, "×", () => this.close());
    close.setAttribute("aria-label", "ปิดกิลด์");
    this.body = make("div", "gd-body", this.dialog);
    this.dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      this.escape();
    });
    // Keys typed here must not reach the game: it walks on WASD, uses the bar on 1–0 and swallows those letters.
    // keyup goes through, so a direction held while opening the window is let go (as in auto-window.ts).
    this.dialog.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key !== "Escape" || e.isComposing) return;
      e.preventDefault();
      this.escape();
    });
    for (const type of [
      "keypress",
      "pointerdown",
      "mousedown",
      "pointerup",
      "mouseup",
      "click",
      "dblclick",
      "wheel",
      "touchstart",
      "contextmenu",
    ])
      this.dialog.addEventListener(type, (e) => e.stopPropagation(), {
        passive: true,
      });
    this.dialog.addEventListener("close", () => {
      if (!this.deps.boardOpen?.()) this.deps.send({ action: "unwatch" });
    });
    // A row's menu was open when the list changed: show the change once the menu is left.
    this.dialog.addEventListener("focusout", () => {
      if (this.late) setTimeout(() => this.late && this.refill(), 250);
    });
  }
  private escape(): void {
    if (!this.confirmation) {
      if (!this.snap?.guild && this.guestPage !== "directory") {
        this.guestPage = "directory";
        this.render();
        return;
      }
      return this.close();
    }
    this.confirmation = undefined;
    this.render();
  }
  /** Asks for everything again: after opening, reconnecting or changing maps (an answer may have been lost). */
  resync(): void {
    this.pending = false;
    this.invited = undefined;
    this.deps.send(
      this.dialog.open || this.deps.boardOpen?.()
        ? { action: "sync", watch: true }
        : { action: "sync" },
    );
  }
  toggle(): void {
    if (this.dialog.open) this.close();
    else {
      this.message = "";
      if (!this.snap?.guild) {
        this.guestPage = "directory";
        this.directorySearch = "";
        this.applicationGuild = undefined;
      }
      this.render();
      this.dialog.showModal();
      this.resync();
      this.roundsViewed();
    }
  }
  /** (G11.121) This window or the town board was looked at: the number for new guild quests goes. */
  roundsViewed(): void {
    if (!this.snap) return;
    this.deps.rounds?.view(this.snap);
    this.showBadge(this.snap);
  }
  private showBadge(s: GuildSnapshot): void {
    if (this.dialog.open || this.deps.boardOpen?.()) this.deps.rounds?.view(s);
    this.deps.badge((this.owesName(s) ? 1 : 0) + s.invites.length + (s.recruitment?.pendingCount ?? 0) + (this.deps.rounds?.unseen(s) ?? 0));
  }
  /** (G11.127) The guild's name is not allowed, and this player is the one who can change it. */
  private owesName(s: GuildSnapshot): boolean {
    return !!s.guild?.mustRename && this.leads(s);
  }
  close(): void {
    this.questView?.destroy();
    this.questView = undefined;
    this.confirmation = undefined;
    if (this.dialog.open) this.dialog.close();
  }
  destroy(): void {
    this.close();
    this.dialog.remove();
  }
  update(next: GuildSnapshot): void {
    const prior = this.snap;
    this.snap = next;
    this.deps.membership(next.guild?.id);
    const pendingCount = next.recruitment?.pendingCount ?? 0;
    this.showBadge(next);
    if (pendingCount > (prior?.recruitment?.pendingCount ?? 0))
      this.deps.notice("มีใบสมัครเข้ากิลด์ใหม่");
    for (const app of next.recruitment?.outgoing ?? []) {
      if (app.status === "declined" && prior?.recruitment?.outgoing?.some(a => a.guildId === app.guildId && a.status === "pending"))
        this.deps.notice(`กิลด์ ${app.guildName} ปฏิเสธใบสมัคร`);
    }
    if (next.guild && !prior?.guild && prior?.recruitment?.outgoing?.some(a => a.guildId === next.guild?.id && a.status === "pending"))
      this.deps.notice(`เข้าร่วมกิลด์ ${next.guild.name} แล้ว`);
    if (this.owesName(next) && !(prior && this.owesName(prior)))
      this.deps.notice("ชื่อกิลด์ไม่เหมาะสมกับเกม เปิดหน้ากิลด์เพื่อตั้งชื่อใหม่");
    const invite = next.invites.find(
      (i) => !prior?.invites.some((p) => p.guildId === i.guildId),
    );
    if (invite)
      this.deps.notice(`${invite.fromName} ชวนเข้ากิลด์ ${invite.name} · ตอบได้ในหน้ากิลด์`);
    if (prior?.guild?.id !== next.guild?.id) {
      this.tab = "overview";
      this.guestPage = "directory";
      this.directorySearch = "";
      this.applicationGuild = undefined;
      this.applicationMessage = "";
      this.questView?.destroy();
      this.questView = undefined;
      this.questScroll.clear();
      this.questTab = "daily";
      this.rankTab = "members";
      this.helpSpan = "total";
      this.search = "";
      this.roleFilter = "all";
      const oldScroll = this.scrollElement();
      if (oldScroll) delete oldScroll.dataset.gdScroll;
      this.inviteOpen = false;
      this.inviteName = "";
      this.scrollPositions.clear();
      this.draft = undefined;
    }
    if (!this.dialog.open) return;
    if ((this.tab === "applications" && !this.canInvite) || (this.tab === "settings" && !this.leads(next))) this.tab = "overview";
    const applicationBadge = this.body.querySelector<HTMLElement>("[data-gd-applications]");
    if (applicationBadge) {
      applicationBadge.textContent = String(pendingCount);
      applicationBadge.hidden = pendingCount === 0;
    }
    const role = (s?: GuildSnapshot) =>
      s?.members.find((m) => m.playerId === s.selfId)?.role;
    if (
      !next.guild ||
      prior?.guild?.id !== next.guild.id ||
      prior?.guild?.emblem !== next.guild.emblem ||
      prior?.guild?.name !== next.guild.name ||
      prior?.guild?.mustRename !== next.guild.mustRename ||
      role(prior) !== role(next) ||
      this.tab === "applications" ||
      (this.tab === "settings" && JSON.stringify(profileOf(prior)) !== JSON.stringify(profileOf(next))) ||
      (this.tab === "ranking" && this.rankTab === "guilds")
    )
      return this.render();
    this.hero?.();
    this.quest?.();
    this.refill();
  }
  /** Quest counts and guild EXP while the window or the quest board is open. */
  progress(e: GuildProgress): void {
    if (!this.snap?.guild) return;
    const { level, exp, totalExp, capacity, quests, help, rankPoints, standing } = e,
      { ranking } = this.snap;
    this.snap = {
      ...this.snap,
      guild: { ...this.snap.guild, level, exp, totalExp },
      capacity,
      quests,
      help,
      standing,
      // (G11.111) In the order of the last block, which comes again when the order changes.
      ranking: rankPoints?.length === ranking.length ? ranking.map((r, i) => ({ ...r, points: rankPoints[i]! })) : ranking,
    };
    if (!this.dialog.open) return;
    this.hero?.();
    this.quest?.();
    if (this.tab === "ranking" || this.tab === "overview") this.fill?.();
  }
  private refill(): void {
    const at = document.activeElement;
    this.late = !!at?.closest(".gd-member-menu") && this.dialog.contains(at);
    if (!this.late) this.fill?.();
  }
  result(e: GuildResult): void {
    this.pending = false;
    this.message = e.ok ? "" : (ERRORS[e.reason ?? ""] ?? "ทำรายการไม่สำเร็จ");
    if (this.invited !== undefined) this.deps.notice(e.ok ? `ส่งคำเชิญเข้ากิลด์ให้ ${this.invited} แล้ว` : this.message);
    this.invited = undefined;
    if (e.ok) {
      if (this.pendingAction === "claimLevelGift")
        this.message = "รับคัมภีร์ดาวรุ่งแล้ว";
      if (this.pendingAction === "apply") {
        this.message = "ส่งใบสมัครแล้ว";
        this.guestPage = "directory";
        this.applicationGuild = undefined;
        this.applicationMessage = "";
      }
      if (this.pendingAction === "withdrawApplication") this.message = "ลบใบสมัครแล้ว";
      if (this.pendingAction === "reviewApplication") this.message = "จัดการใบสมัครแล้ว";
      if (this.pendingAction === "profile") {
        this.message = "บันทึกข้อมูลกิลด์แล้ว";
        this.draft = undefined;
      }
      if (this.pendingAction === "rename") {
        this.message = "ตั้งชื่อกิลด์ใหม่แล้ว";
        this.newName = "";
      }
      if (this.pendingAction === "emblem") this.message = "บันทึกตรากิลด์แล้ว";
      this.confirmation = undefined;
      if (this.pendingAction === "invite") {
        this.inviteOpen = false;
        this.inviteName = "";
      }
    }
    this.pendingAction = undefined;
    if (this.dialog.open) this.render();
  }
  private send(action: GuildAction): void {
    if (this.pending) return;
    this.pending = true;
    this.pendingAction = action.action;
    this.message = "";
    if (!this.deps.send(action)) {
      this.pending = false;
      this.pendingAction = undefined;
      this.message = "ยังไม่ได้เชื่อมต่อ";
    }
    if (this.dialog.open) this.render();
  }
  private render(): void {
    this.questView?.destroy();
    this.questView = undefined;
    const active = document.activeElement as HTMLInputElement | null;
    const field = active?.dataset.gdField,
      start = active?.selectionStart ?? undefined;
    const previousScroll = this.scrollElement();
    if (previousScroll?.dataset.gdScroll)
      this.scrollPositions.set(
        previousScroll.dataset.gdScroll,
        previousScroll.scrollTop,
      );
    const top = this.body.scrollTop;
    this.hero = this.quest = this.fill = undefined;
    this.late = false;
    this.body.replaceChildren();
    const snap = this.snap,
      g = snap?.guild;
    this.title.textContent = g
      ? {
          overview: "ภาพรวมกิลด์",
          members: "สมาชิกกิลด์",
          quests: "เควสกิลด์",
          ranking: "อันดับ",
          applications: "ใบสมัครเข้ากิลด์",
          settings: "ตั้งค่ากิลด์",
        }[this.tab]
      : { directory: "ค้นหากิลด์", create: "สร้างกิลด์", application: "สมัครเข้ากิลด์" }[this.guestPage];
    this.dialog.classList.toggle("gd-roster", !!g);
    this.dialog.classList.toggle("gd-renaming", !!snap && this.owesName(snap));
    this.dialog.classList.toggle("gd-create", !g && this.guestPage === "create");
    this.dialog.classList.toggle("gd-directory", !g && this.guestPage === "directory");
    this.dialog.classList.toggle("gd-apply", !g && this.guestPage === "application");
    if (!snap) {
      make("p", "gd-status", this.body, "กำลังโหลดข้อมูลกิลด์…");
      return;
    }
    if (g) this.roster(g, snap);
    else if (this.guestPage === "create") this.create();
    else if (this.guestPage === "application" && this.applicationGuild)
      drawGuildApplication(this.body, {
        ...this.recruitmentControls(),
        // As it is now: the leader may have changed what the guild asks for meanwhile.
        guild: snap.recruitment?.directory?.guilds.find((x) => x.id === this.applicationGuild!.id) ?? this.applicationGuild,
        selfLevel: snap.recruitment?.selfLevel,
        message: this.applicationMessage,
        editMessage: value => { this.applicationMessage = value; },
        back: () => this.showDirectory(),
      });
    else drawGuildDirectory(this.body, {
      ...this.recruitmentControls(),
      view: snap.recruitment,
      invites: snap.invites,
      search: this.directorySearch,
      editSearch: value => { this.directorySearch = value; },
      browse: filter => {
        if (this.pending) return;
        this.directorySearch = filter.query;
        this.scrollPositions.set("recruit-directory", 0);
        const list = this.scrollElement();
        if (list) list.scrollTop = 0;
        if (!this.deps.send({ action: "browse", filter })) {
          this.message = "ยังไม่ได้เชื่อมต่อ";
          this.render();
        }
      },
      apply: guild => {
        this.guestPage = "application";
        this.applicationGuild = guild;
        this.applicationMessage = "";
        this.message = "";
        this.render();
      },
      create: () => {
        this.guestPage = "create";
        this.message = "";
        this.render();
      },
    });
    if (this.confirmation) {
      const c = make("div", "gd-confirm", this.body);
      make("span", "", c, this.confirmation.text);
      button(c, "ยกเลิก", () => {
        this.confirmation = undefined;
        this.render();
      });
      button(c, "ยืนยัน", () => this.send(this.confirmation!.action), true);
    }
    // On the settings page beside its button, on the rename page under its box: below the window's foot it is out of sight on a phone held sideways.
    if (this.message || this.pending)
      make(
        "div",
        "gd-status",
        this.body.querySelector<HTMLElement>(".gd-set-said,.gd-name-said") ?? this.body,
        this.pending ? "กำลังบันทึก…" : this.message,
      );
    this.body.scrollTop = top;
    if (field) {
      const next = this.body.querySelector<HTMLInputElement>(
        `[data-gd-field="${field}"]`,
      );
      if (next) {
        next.focus({ preventScroll: true });
        if (start !== undefined)
          try {
            next.setSelectionRange(start, start);
          } catch {}
      }
    }
    const scroll = this.scrollElement();
    if (scroll?.dataset.gdScroll)
      scroll.scrollTop = this.scrollPositions.get(scroll.dataset.gdScroll) ?? 0;
  }
  private input(
    host: HTMLElement,
    label: string,
    value: string,
    max: number,
    field: string,
    change: (v: string) => void,
  ): HTMLInputElement {
    const wrap = make("label", "gd-field", host);
    make("span", "gd-field-label", wrap, label);
    const i = make("input", "", wrap);
    i.value = value;
    i.maxLength = max;
    i.dataset.gdField = field;
    i.oninput = () => change(i.value);
    return i;
  }
  private recruitmentControls() {
    return { badge, button, send: (action: GuildAction) => this.send(action), pending: this.pending };
  }
  private showDirectory(): void {
    this.guestPage = "directory";
    this.message = "";
    this.render();
  }
  private create(): void {
    const columns = make("div", "gd-create-options", this.body),
      flag = make("div", "gd-flag", columns);
    const pennant = make("div", "gd-pennant", flag);
    pennant.style.backgroundImage = `url(${ART}pennants.webp)`;
    pennant.style.backgroundPosition = colorPosition(this.color);
    pennant.setAttribute("aria-label", "ตัวอย่างตรากิลด์");
    badge(pennant, this.emblem, this.color, "gd-large");
    const opts = make("section", "gd-emblem-options", columns);
    make("strong", "gd-leaf-label", opts, "เลือกตรากิลด์");
    const grid = make("div", "gd-symbols", opts);
    GUILD_EMBLEMS.forEach((emblem, i) => {
      const b = button(grid, "", () => {
        this.emblem = emblem;
        this.render();
      });
      b.title = LABELS[i]!;
      b.setAttribute("aria-label", LABELS[i]!);
      b.classList.toggle("gd-selected", emblem === this.emblem);
      b.setAttribute("aria-pressed", String(emblem === this.emblem));
      symbol(b, emblem, "gd-symbol-swatch");
    });
    make("strong", "gd-leaf-label", opts, "เลือกสีพื้นตรา");
    const colors = make("div", "gd-colors", opts);
    GUILD_COLORS.forEach((color, i) => {
      const b = button(colors, "", () => {
        this.color = color;
        this.render();
      });
      b.style.background = color;
      b.classList.toggle("gd-selected", color === this.color);
      b.setAttribute("aria-label", `สีตรา ${i + 1}`);
      b.setAttribute("aria-pressed", String(color === this.color));
    });
    make("div", "gd-divider", this.body).setAttribute("aria-hidden", "true");
    this.input(
      this.body,
      `ชื่อกิลด์ (ไม่เกิน ${PLAYER_NAME_MAX} ตัว)`,
      this.name,
      PLAYER_NAME_MAX_CODE_POINTS,
      "name",
      (v) => (this.name = v),
    );
    const label = make("label", "gd-field", this.body);
    make("span", "gd-field-label", label, "คำอธิบายกิลด์ (ไม่บังคับ)");
    const area = make("textarea", "", label);
    area.value = this.description;
    area.maxLength = GUILD_ABOUT_MAX;
    area.dataset.gdField = "description";
    area.oninput = () => (this.description = area.value);
    const fee = make("div", "gd-fee", this.body);
    make("strong", "gd-leaf-label", fee, "ค่าธรรมเนียม");
    icon(fee, ICON.coin);
    make("span", "", fee, "ฟรีช่วงเบต้า");
    const foot = make("footer", "gd-actions", this.body);
    button(foot, "ยกเลิก", () => this.showDirectory());
    const createButton = button(
      foot,
      "สร้างกิลด์",
      () =>
        this.send({
          action: "create",
          name: this.name,
          description: this.description,
          emblem: this.emblem,
          color: this.color,
        }),
      true,
    );
    icon(createButton, ICON.guild);
  }
  /** (G11.127) All the leader sees of the window until the guild has a name that is allowed. */
  private rename(): void {
    const page = make("section", "gd-rename", this.body);
    make("h3", "", page, "ตั้งชื่อกิลด์ใหม่");
    make("p", "", page, "ชื่อกิลด์นี้ไม่เหมาะสมกับเกม กรุณาตั้งชื่อใหม่");
    make("p", "", page, "ไม่เสียค่าใช้จ่าย เลเวล แต้ม เควส และสมาชิกอยู่ครบเหมือนเดิม");
    const save = () => {
      if (this.newName.trim()) this.send({ action: "rename", name: this.newName });
    };
    const field = this.input(page, `ชื่อกิลด์ใหม่ (ไม่เกิน ${PLAYER_NAME_MAX} ตัว)`, this.newName, PLAYER_NAME_MAX_CODE_POINTS, "rename", (v) => {
      this.newName = v;
      confirm.disabled = this.pending || !v.trim();
    });
    field.autocomplete = "off";
    field.enterKeyHint = "done";
    field.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      save();
    });
    make("div", "gd-name-said", page).setAttribute("role", "status");
    const confirm = button(make("footer", "gd-actions", page), "ยืนยันชื่อใหม่", save, true);
    confirm.disabled = this.pending || !this.newName.trim();
  }
  private roster(g: GuildIdentity, s: GuildSnapshot): void {
    const leader = this.leads(s),
      canInvite = this.canInvite;
    const hero = make("div", "gd-hero", this.body);
    badge(hero, g.emblem, g.color, "gd-brand");
    const title = make("div", "gd-hero-text", hero);
    make("h2", "", title, g.name);
    const size = make("small", "gd-level", title),
      bar = make("i", "", make("div", "gd-xp", title)),
      exp = make("small", "", title),
      here = make("span", "gd-online", hero);
    this.hero = () => {
      const { guild: now = g, members, capacity } = this.snap!,
        top = now.level === GUILD_CAP,
        need = guildRequiredExp(now.level);
      size.textContent = `กิลด์ Lv. ${now.level} · สมาชิก ${members.length} / ${capacity}`;
      bar.style.width = `${top ? 100 : Math.min(100, (100 * now.exp) / need)}%`;
      exp.textContent = top
        ? "เลเวลสูงสุด"
        : `${guildNumber(now.exp)} / ${guildNumber(need)} Guild EXP`;
      here.textContent = `● ออนไลน์ ${members.filter((m) => m.online).length} / ${members.length}`;
    };
    if (this.owesName(s)) {
      this.hero();
      this.rename();
      return;
    }
    const layout = make("div", "gd-roster-layout", this.body);
    const tabs = make("nav", "gd-tabs", layout);
    tabs.setAttribute("aria-label", "เมนูกิลด์");
    for (const [id, text, mark] of [
      ["overview", "ภาพรวม", ICON.guild],
      ["members", "สมาชิก", ICON.party],
      ["quests", "เควสกิลด์", ICON.scroll],
      ["ranking", "อันดับ", ICON.trophy],
      ["applications", "ใบสมัคร", ICON.mail],
      ["settings", "ตั้งค่า", ICON.settings],
    ] as const) {
      if ((id === "applications" && !canInvite) || (id === "settings" && !leader)) continue;
      const b = button(tabs, text, () => {
        this.tab = id;
        this.message = "";
        this.render();
      });
      icon(b, mark);
      if (id === "applications") {
        const count = s.recruitment?.pendingCount ?? 0;
        const badge = make("span", "gd-recruit-badge", b, String(count));
        badge.dataset.gdApplications = "true";
        badge.hidden = count === 0;
      }
      b.classList.toggle("gd-tab-active", id === this.tab);
      b.setAttribute("aria-pressed", String(id === this.tab));
    }
    this.hero();
    const content = make("section", "gd-roster-content", layout);
    content.dataset.tab = this.tab;
    if (this.tab === "overview" || this.tab === "quests" || this.tab === "settings") {
      content.dataset.gdScroll = this.tab;
      content.tabIndex = 0;
      content.setAttribute("aria-label", this.title.textContent ?? "กิลด์");
    }
    if (this.tab === "overview") {
      const go = (tab: GuildTab, then?: () => void) => () => {
        this.tab = tab;
        this.message = "";
        then?.();
        this.render();
      };
      let shown = "";
      this.fill = () => {
        const now = this.snap!, key = overviewKey(now);
        if (key === shown) return;
        shown = key;
        const top = content.scrollTop;
        content.replaceChildren();
        drawGuildOverview(content, now, {
          quests: go("quests"),
          ranking: go("ranking", () => { this.rankTab = "members"; this.helpSpan = "week"; }),
          ...(leader ? { edit: go("settings") } : { leave: () => this.askLeave() }),
        });
        content.scrollTop = top;
      };
      this.fill();
    } else if (this.tab === "members") {
      const filter = make("div", "gd-filter", content);
      const search = this.input(
        filter,
        "ค้นหาสมาชิก",
        this.search,
        PLAYER_NAME_MAX_CODE_POINTS,
        "search",
        (v) => {
          this.search = v;
          this.resetMemberScroll();
          this.fill?.();
        },
      );
      search.placeholder = "ค้นหาชื่อสมาชิก";
      const select = make("select", "", filter);
      for (const [val, text] of [
        ["all", "ทุกตำแหน่ง"],
        ["leader", "หัวหน้ากิลด์"],
        ["officer", g.officerName],
        ["member", g.memberName],
      ] as const) {
        const opt = make("option", "", select, text);
        opt.value = val;
      }
      select.value = this.roleFilter;
      select.onchange = () => {
        this.roleFilter = select.value;
        this.resetMemberScroll();
        this.fill?.();
      };
      const list = make("div", "gd-list", content);
      list.dataset.gdScroll = this.tab;
      list.tabIndex = 0;
      list.setAttribute("role", "region");
      list.setAttribute("aria-label", this.title.textContent ?? "กิลด์");
      let shown = "";
      this.fill = () => {
        const { guild: now = g, members } = this.snap!;
        const rows = members
          .filter(
            (m) =>
              m.name
                .toLocaleLowerCase()
                .includes(this.search.toLocaleLowerCase()) &&
              (this.roleFilter === "all" || m.role === this.roleFilter),
          )
          .sort((a, b) => Number(b.online) - Number(a.online));
        const key = JSON.stringify([rows, now.officerName, now.memberName]);
        if (key === shown) return;
        shown = key;
        const top = list.scrollTop;
        list.replaceChildren();
        for (const m of rows) this.row(list, m, now, s.selfId, leader);
        if (!rows.length) make("p", "gd-status", list, "ไม่พบสมาชิก");
        list.scrollTop = top;
      };
      this.fill();
      if (canInvite && this.inviteOpen) {
        const invite = make("div", "gd-invite-form", content);
        this.input(
          invite,
          "เชิญสมาชิกออนไลน์",
          this.inviteName,
          PLAYER_NAME_MAX_CODE_POINTS,
          "invite",
          (v) => (this.inviteName = v),
        );
        button(
          invite,
          "ส่งคำเชิญ",
          () => this.send({ action: "invite", name: this.inviteName }),
          true,
        );
      }
    } else if (this.tab === "quests") {
      const view = new GuildQuestView(
        content,
        this.questTab,
        {
          mapName: (id) => this.deps.mapName(id),
          send: (action) => this.send(action),
          emblem: (host, id) => symbol(host, id),
          select: (tab) => {
            this.questTab = tab;
          },
          ...(this.deps.goToBoard && {
            goToBoard: () => {
              this.close();
              this.deps.goToBoard!();
            },
          }),
        },
        this.questScroll,
      );
      this.questView = view;
      this.quest = () => view.update(this.snap!);
      this.quest();
    } else if (this.tab === "ranking") {
      const nav = make("nav", "gqv-tabs gd-rank-tabs", content);
      nav.setAttribute("aria-label", "ประเภทอันดับ");
      for (const [id, text] of [
        ["members", "อันดับสมาชิก"],
        ["guilds", "อันดับกิลด์"],
      ] as const) {
        const b = make("button", id === this.rankTab ? "active" : "", nav, text);
        b.type = "button";
        b.setAttribute("aria-pressed", String(id === this.rankTab));
        b.onclick = () => {
          this.rankTab = id;
          this.render();
        };
      }
      if (this.rankTab === "members") this.helpers(content, g, s.selfId);
      else this.guilds(content, g, s);
    } else if (this.tab === "applications") {
      const ask = s.recruitment;
      make("p", "gd-ask", content, [
        ask?.open === false ? "ปิดรับสมัครอยู่" : "เปิดรับสมัคร",
        (ask?.minLevel ?? 1) > 1 ? `Lv. ${ask!.minLevel} ขึ้นไป` : "ไม่จำกัดเลเวล",
        ...(ask?.joinNote ? [ask.joinNote] : []),
      ].join(" · "));
      drawGuildInbox(content, s.recruitment, s.members.length >= (s.capacity ?? guildCapacity(g.level)), this.recruitmentControls());
    } else this.settings(content, s);
    const foot = make("footer", "gd-actions", this.body);
    if (canInvite && this.tab === "members") {
      const invite = button(foot, "+ เชิญสมาชิก", () => {
        this.inviteOpen = !this.inviteOpen;
        this.render();
        if (this.inviteOpen)
          this.body
            .querySelector<HTMLInputElement>('[data-gd-field="invite"]')
            ?.focus();
      });
      invite.classList.add("gd-invite-button");
    }
    const chat = button(
      foot,
      "แชทกิลด์",
      () => {
        this.close();
        this.deps.chat();
      },
      true,
    );
    icon(chat, ICON.mail);
  }
  private leads(s: GuildSnapshot | undefined): boolean {
    return s?.members.find((m) => m.playerId === s.selfId)?.role === "leader";
  }
  private askLeave(): void {
    this.confirmation = {
      text:
        (this.snap?.members.length ?? 0) <= 1
          ? "คุณเป็นสมาชิกคนสุดท้าย ออกแล้วกิลด์จะถูกลบ ออกเลยไหม?"
          : this.leads(this.snap)
            ? "ออกจากกิลด์และส่งต่อหัวหน้าให้อัตโนมัติ?"
            : "ออกจากกิลด์?",
      action: { action: "leave" },
    };
    this.render();
  }
  /** (G11.124 G11.125 G11.126) The leader writes everything here and saves it once. */
  private settings(content: HTMLElement, s: GuildSnapshot): void {
    const draft = this.draft ?? profileOf(s);
    const edit = (change: Partial<ProfileDraft>) => { this.draft = { ...(this.draft ?? draft), ...change }; };
    const text = (label: string, field: "description" | "joinNote", max: number, hint: string) => {
      const wrap = make("label", "gd-field", content);
      const head = make("span", "gd-set-head", wrap);
      make("span", "gd-field-label", head, label);
      const count = make("span", "gd-recruit-count", head, `${draft[field].length} / ${max}`);
      const area = make("textarea", "", wrap);
      area.value = draft[field];
      area.maxLength = max;
      area.placeholder = hint;
      area.dataset.gdField = field;
      area.oninput = () => {
        edit({ [field]: area.value });
        count.textContent = `${area.value.length} / ${max}`;
      };
    };
    text("วิสัยทัศน์ / คำอธิบายกิลด์", "description", GUILD_ABOUT_MAX, "สมาชิกทุกคนเห็นในหน้าภาพรวม และคนที่กำลังหากิลด์ก็เห็น");
    text("เงื่อนไขรับสมัคร (ไม่บังคับ)", "joinNote", GUILD_TEXT_MAX, "เช่น เล่นทุกวัน ช่วยกันทำเควสกิลด์");
    const row = make("div", "gd-set-row", content);
    const open = make("label", "gd-set-open", row), box = make("input", "", open);
    box.type = "checkbox";
    box.checked = draft.open;
    box.onchange = () => edit({ open: box.checked });
    make("span", "", open, "เปิดรับสมัครสมาชิก");
    const wrap = make("label", "gd-field", row);
    make("span", "gd-field-label", wrap, "เลเวลขั้นต่ำ");
    const level = make("select", "", wrap);
    for (let n = 1; n <= MAX_LEVEL; n++) make("option", "", level, n === 1 ? "ไม่จำกัด" : `Lv. ${n} ขึ้นไป`).value = String(n);
    level.value = String(draft.minLevel);
    level.onchange = () => edit({ minLevel: Number(level.value) });
    const foot = make("div", "gd-set-buttons", content);
    button(foot, "ออกจากกิลด์", () => this.askLeave());
    make("div", "gd-set-said", foot);
    button(foot, "บันทึก", () => this.send({ action: "profile", ...(this.draft ?? draft) }), true);
  }
  /** (G11.106) Who helped the guild's quests most. New points are written in while the page is open. */
  private helpers(content: HTMLElement, g: GuildIdentity, self: string): void {
    const bar = make("div", "gd-filter gd-help-bar", content);
    make("span", "", bar, "แต้มช่วยกิลด์ = มอนที่นับเข้าเควสกิลด์");
    const select = make("select", "", bar);
    for (const [val, text] of [
      ["total", "ทั้งหมด"],
      ["week", "สัปดาห์นี้"],
    ] as const)
      make("option", "", select, text).value = val;
    select.value = this.helpSpan;
    select.setAttribute("aria-label", "ช่วงเวลาที่นับแต้ม");
    const list = make("div", "gd-list", content);
    list.dataset.gdScroll = "ranking-members";
    list.tabIndex = 0;
    list.setAttribute("role", "region");
    list.setAttribute("aria-label", "อันดับสมาชิก");
    let shown = "";
    this.fill = () => {
      const { guild: now = g, members, help } = this.snap!;
      const rows = guildHelpRows(members, help, this.helpSpan);
      const key = JSON.stringify([
        this.helpSpan,
        rows.map(({ member: m, points }) => [m.playerId, m.name, m.avatar, m.level, m.role, points]),
        now.officerName,
        now.memberName,
      ]);
      if (key === shown) return;
      shown = key;
      const top = list.scrollTop;
      list.replaceChildren();
      if (!rows.some((r) => r.points))
        make(
          "p",
          "gd-status",
          list,
          `${this.helpSpan === "week" ? "สัปดาห์นี้ยัง" : "ยัง"}ไม่มีใครได้แต้ม · เริ่มนับจากการล่ามอนให้เควสกิลด์`,
        );
      else
        for (const { member: m, points, place } of rows) {
          const row = make("article", "gd-member gd-help", list);
          row.classList.toggle("gd-own-member", m.playerId === self);
          row.dataset.role = m.role;
          make("strong", "gd-place", row, place ? String(place) : "–");
          portraitInto(make("div", "gd-avatar", row), m.avatar);
          this.who(row, m, self);
          this.rank(row, m, now);
          const score = make("div", "gd-points", row);
          make("strong", "", score, guildNumber(points));
          make("small", "", score, "แต้ม");
        }
      list.scrollTop = top;
    };
    select.onchange = () => {
      this.helpSpan = select.value === "week" ? "week" : "total";
      this.fill?.();
      list.scrollTop = 0;
    };
    this.fill();
  }
  /** (G11.108 G11.111) The server's order. New points are written in while the page is open. */
  private guilds(content: HTMLElement, g: GuildIdentity, s: GuildSnapshot): void {
    const bar = make("div", "gd-filter gd-help-bar gd-rank-note", content);
    make("span", "", bar, "เรียงตามเลเวล แล้วแต้มผลงาน");
    make("span", "", bar, "แต้ม = มอนที่นับเข้าเควสกิลด์");
    const list = make("div", "gd-list", content);
    list.dataset.gdScroll = "ranking-guilds";
    list.tabIndex = 0;
    list.setAttribute("role", "region");
    list.setAttribute("aria-label", "อันดับกิลด์");
    const points = s.ranking.map((entry, i) => {
      const row = make("div", "gd-rank", list);
      row.classList.toggle("gd-own-rank", entry.id === g.id);
      make("strong", "gd-place", row, String(i + 1));
      badge(row, entry.emblem, entry.color);
      const who = make("div", "gd-who", row);
      make("strong", "", who, entry.name);
      make("small", "", who, guildSizeText(entry));
      const score = make("div", "gd-points", row),
        number = make("strong", "", score, guildNumber(entry.points));
      make("small", "", score, "แต้มผลงาน");
      return number;
    });
    this.fill = () =>
      this.snap!.ranking.forEach((entry, i) => {
        const text = guildNumber(entry.points);
        if (points[i] && points[i].textContent !== text) points[i].textContent = text;
      });
  }
  private scrollElement(): HTMLElement | null {
    const list = this.body.querySelector<HTMLElement>(".gd-recruit-list, .gd-list");
    const content = this.body.querySelector<HTMLElement>(".gd-roster-content");
    return list ?? content;
  }
  private resetMemberScroll(): void {
    this.scrollPositions.set("members", 0);
    const list = this.body.querySelector<HTMLElement>(".gd-list");
    if (list) list.scrollTop = 0;
  }
  private who(row: HTMLElement, m: GuildMember, self: string): void {
    const who = make("div", "gd-who", row);
    make("strong", "", who, m.name + (m.playerId === self ? " (คุณ)" : ""));
    make("small", "", who, jobAndLevel(m.avatar, m.level));
    who.title = m.name;
  }
  private rank(row: HTMLElement, m: GuildMember, g: GuildIdentity): void {
    make(
      "span",
      "gd-role",
      row,
      m.role === "leader"
        ? "หัวหน้า"
        : m.role === "officer"
          ? g.officerName
          : g.memberName,
    );
  }
  private row(
    list: HTMLElement,
    m: GuildMember,
    g: GuildIdentity,
    self: string,
    leader: boolean,
  ): void {
    const row = make("article", "gd-member", list);
    row.classList.toggle("gd-own-member", m.playerId === self);
    row.dataset.role = m.role;
    row.classList.toggle("gd-offline", !m.online);
    const pic = make("div", "gd-avatar", row);
    portraitInto(pic, m.avatar);
    this.who(row, m, self);
    this.rank(row, m, g);
    const status = make("div", "gd-presence", row);
    make("strong", "", status, m.online ? "● ออนไลน์" : "○ ออฟไลน์");
    const detail = make(
      "small",
      "",
      status,
      m.online
        ? this.deps.mapName(m.mapId ?? "")
        : m.lastSeenAt
          ? new Date(m.lastSeenAt).toLocaleString("th-TH", {
              dateStyle: "short",
              timeStyle: "short",
            })
          : "-",
    );
    detail.title = detail.textContent ?? "";
    if (leader && m.playerId !== self) {
      const menu = make("select", "gd-member-menu", row);
      const blank = make("option", "", menu, "···");
      blank.value = "";
      for (const [id, text] of [
        ["role", m.role === "officer" ? "ลดตำแหน่ง" : "แต่งตั้งรอง"],
        ["transfer", "ส่งต่อหัวหน้า"],
        ["kick", "นำออกจากกิลด์"],
      ]) {
        const opt = make("option", "", menu, text);
        opt.value = id!;
      }
      menu.setAttribute("aria-label", `จัดการ ${m.name}`);
      menu.onchange = () => {
        const action = menu.value;
        if (action === "role")
          this.send({
            action: "role",
            playerId: m.playerId,
            role: m.role === "officer" ? "member" : "officer",
          });
        else if (action === "transfer" || action === "kick") {
          this.confirmation = {
            text: `${action === "transfer" ? "ส่งต่อหัวหน้าให้" : "นำออก"} ${m.name}?`,
            action: { action, playerId: m.playerId },
          };
          this.render();
        }
      };
    } else make("span", "gd-member-placeholder", row);
  }
}
