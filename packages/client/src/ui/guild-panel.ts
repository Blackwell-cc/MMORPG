import { jobAndLevel } from "@upclass/shared/avatar.ts";
import {
  GUILD_CAP,
  GUILD_COLORS,
  GUILD_EMBLEMS,
  guildCapacity,
  guildRequiredExp,
  type GuildAction,
  type GuildIdentity,
  type GuildMember,
  type GuildResult,
  type GuildSnapshot,
} from "@upclass/shared/guild.ts";
import { portraitInto } from "./class-portrait.ts";
import { HUD_ASSETS } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import "./guild-panel.css";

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
  const index = Math.max(
    0,
    GUILD_EMBLEMS.indexOf(emblem as (typeof GUILD_EMBLEMS)[number]),
  );
  mark.style.backgroundPosition = `${((index % 4) * 100) / 3}% ${(Math.floor(index / 4) * 100) / 3}%`;
  mark.style.backgroundImage = `url(${ART}emblems.webp)`;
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
interface Deps {
  send(action: GuildAction): boolean;
  chat(): void;
  mapName(id: string): string;
  notice(text: string): void;
  membership(id: string | undefined): void;
  badge(count: number): void;
}
export class GuildPanel {
  readonly dialog: HTMLDialogElement;
  private body: HTMLElement;
  private title: HTMLElement;
  private snap?: GuildSnapshot;
  private tab: "members" | "quests" | "ranking" | "settings" = "members";
  private name = "";
  private description = "";
  private emblem: string = GUILD_EMBLEMS[0];
  private color: string = GUILD_COLORS[0];
  private search = "";
  private scrollPositions = new Map<string, number>();
  private inviteName = "";
  private inviteOpen = false;
  private roleFilter = "all";
  private officerDraft?: string;
  private memberDraft?: string;
  private confirmation?: { text: string; action: GuildAction };
  private message = "";
  private pending = false;
  private pendingAction?: GuildAction["action"];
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
    this.dialog.addEventListener("cancel", () => {
      this.confirmation = undefined;
    });
  }
  toggle(): void {
    if (this.dialog.open) this.close();
    else {
      this.message = "";
      this.render();
      this.dialog.showModal();
      this.deps.send({ action: "sync" });
    }
  }
  close(): void {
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
    this.pending = false;
    this.deps.membership(next.guild?.id);
    this.deps.badge(next.invites.length);
    if (
      next.invites.some(
        (i) => !prior?.invites.some((p) => p.guildId === i.guildId),
      )
    )
      this.deps.notice("มีคำเชิญเข้ากิลด์ใหม่");
    if (prior?.guild?.id !== next.guild?.id) {
      this.tab = "members";
      this.search = "";
      this.roleFilter = "all";
      this.body
        .querySelector("[data-gd-scroll]")
        ?.removeAttribute("data-gd-scroll");
      this.scrollPositions.clear();
      this.officerDraft = undefined;
      this.memberDraft = undefined;
    }
    if (this.dialog.open) this.render();
  }
  result(e: GuildResult): void {
    this.pending = false;
    this.message = e.ok ? "" : (ERRORS[e.reason ?? ""] ?? "ทำรายการไม่สำเร็จ");
    if (e.ok) {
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
    this.render();
  }
  private render(): void {
    const active = document.activeElement as HTMLInputElement | null;
    const field = active?.dataset.gdField,
      start = active?.selectionStart ?? undefined;
    const previousScroll =
      this.body.querySelector<HTMLElement>("[data-gd-scroll]");
    if (previousScroll?.dataset.gdScroll)
      this.scrollPositions.set(
        previousScroll.dataset.gdScroll,
        previousScroll.scrollTop,
      );
    this.body.replaceChildren();
    const snap = this.snap,
      g = snap?.guild;
    this.title.textContent = g
      ? {
          members: "สมาชิกกิลด์",
          quests: "เควสกิลด์",
          ranking: "อันดับกิลด์",
          settings: "ตั้งค่ากิลด์",
        }[this.tab]
      : "สร้างกิลด์";
    this.dialog.classList.toggle("gd-roster", !!g);
    this.dialog.classList.toggle("gd-create", !g);
    if (!snap) {
      make("p", "gd-status", this.body, "กำลังโหลดข้อมูลกิลด์…");
      return;
    }
    if (g) this.roster(g, snap);
    else this.create(snap);
    if (this.confirmation) {
      const c = make("div", "gd-confirm", this.body);
      make("span", "", c, this.confirmation.text);
      button(c, "ยกเลิก", () => {
        this.confirmation = undefined;
        this.render();
      });
      button(c, "ยืนยัน", () => this.send(this.confirmation!.action), true);
    }
    if (this.message || this.pending)
      make(
        "div",
        "gd-status",
        this.body,
        this.pending ? "กำลังบันทึก…" : this.message,
      );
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
    const scroll = this.body.querySelector<HTMLElement>("[data-gd-scroll]");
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
  private create(s: GuildSnapshot): void {
    if (s.invites.length) {
      const incoming = make("section", "gd-invites", this.body);
      make("h3", "", incoming, "คำเชิญเข้ากิลด์");
      for (const i of s.invites) {
        const row = make("div", "gd-invite", incoming);
        badge(row, i.emblem, i.color);
        make("strong", "", row, i.name + " · " + i.fromName);
        button(row, "ปฏิเสธ", () =>
          this.send({ action: "answer", guildId: i.guildId, accept: false }),
        );
        button(
          row,
          "เข้าร่วม",
          () =>
            this.send({ action: "answer", guildId: i.guildId, accept: true }),
          true,
        );
      }
    }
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
      "ชื่อกิลด์",
      this.name,
      20,
      "name",
      (v) => (this.name = v),
    );
    const label = make("label", "gd-field", this.body);
    make("span", "gd-field-label", label, "คำอธิบายกิลด์ (ไม่บังคับ)");
    const area = make("textarea", "", label);
    area.value = this.description;
    area.maxLength = 160;
    area.dataset.gdField = "description";
    area.oninput = () => (this.description = area.value);
    const fee = make("div", "gd-fee", this.body);
    make("strong", "gd-leaf-label", fee, "ค่าธรรมเนียม");
    icon(fee, ICON.coin);
    make("span", "", fee, "ฟรีช่วงเบต้า");
    const foot = make("footer", "gd-actions", this.body);
    button(foot, "ยกเลิก", () => this.close());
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
  private roster(g: GuildIdentity, s: GuildSnapshot): void {
    const leader =
        s.members.find((m) => m.playerId === s.selfId)?.role === "leader",
      canInvite =
        s.members.find((m) => m.playerId === s.selfId)?.role !== "member";
    const hero = make("div", "gd-hero", this.body);
    badge(hero, g.emblem, g.color, "gd-brand");
    const title = make("div", "gd-hero-text", hero);
    make("h2", "", title, g.name);
    make(
      "small",
      "gd-level",
      title,
      `กิลด์ Lv. ${g.level} · สมาชิก ${s.members.length} / ${s.capacity}`,
    );
    const progress = make("div", "gd-xp", title);
    const bar = make("i", "", progress);
    bar.style.width = `${g.level === GUILD_CAP ? 100 : Math.min(100, (100 * g.exp) / guildRequiredExp(g.level))}%`;
    make(
      "small",
      "",
      title,
      g.level === GUILD_CAP
        ? "เลเวลสูงสุด"
        : `${g.exp} / ${guildRequiredExp(g.level)} Guild EXP`,
    );
    make(
      "span",
      "gd-online",
      hero,
      `● ออนไลน์ ${s.members.filter((m) => m.online).length} / ${s.members.length}`,
    );
    const layout = make("div", "gd-roster-layout", this.body);
    const tabs = make("nav", "gd-tabs", layout);
    tabs.setAttribute("aria-label", "เมนูกิลด์");
    for (const [id, text, mark] of [
      ["members", "สมาชิก", ICON.party],
      ["quests", "เควสกิลด์", ICON.scroll],
      ["ranking", "อันดับ", ICON.trophy],
      ["settings", "ตั้งค่า", ICON.settings],
    ] as const) {
      const b = button(tabs, text, () => {
        this.tab = id;
        this.render();
      });
      icon(b, mark);
      b.classList.toggle("gd-tab-active", id === this.tab);
      b.setAttribute("aria-pressed", String(id === this.tab));
    }
    const content = make("section", "gd-roster-content", layout);
    content.dataset.tab = this.tab;
    if (this.tab === "quests" || this.tab === "settings") {
      content.dataset.gdScroll = this.tab;
      content.tabIndex = 0;
      content.setAttribute("aria-label", this.title.textContent ?? "กิลด์");
    }
    if (this.tab === "members") {
      const filter = make("div", "gd-filter", content);
      const search = this.input(
        filter,
        "ค้นหาสมาชิก",
        this.search,
        30,
        "search",
        (v) => {
          this.search = v;
          this.resetMemberScroll();
          this.render();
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
        this.render();
      };
      const list = make("div", "gd-list", content);
      list.dataset.gdScroll = this.tab;
      list.tabIndex = 0;
      list.setAttribute("role", "region");
      list.setAttribute("aria-label", this.title.textContent ?? "กิลด์");
      const rows = s.members
        .filter(
          (m) =>
            m.name
              .toLocaleLowerCase()
              .includes(this.search.toLocaleLowerCase()) &&
            (this.roleFilter === "all" || m.role === this.roleFilter),
        )
        .sort((a, b) => Number(b.online) - Number(a.online));
      for (const m of rows) this.row(list, m, g, s.selfId, leader);
      if (!rows.length) make("p", "gd-status", list, "ไม่พบสมาชิก");
      if (canInvite && this.inviteOpen) {
        const invite = make("div", "gd-invite-form", content);
        this.input(
          invite,
          "เชิญสมาชิกออนไลน์",
          this.inviteName,
          20,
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
      const q = s.quest;
      if (q) {
        const box = make("section", "gd-quest", content);
        make("h3", "", box, "ร่วมแรงออกล่า");
        make("p", "", box, `กำจัดมอนสเตอร์ร่วมกัน ${q.count} / ${q.goal} ตัว`);
        const p = make("div", "gd-xp", box);
        make("i", "", p).style.width =
          `${Math.min(100, (100 * q.count) / q.goal)}%`;
        make(
          "p",
          "",
          box,
          q.count >= q.goal
            ? `สำเร็จแล้ว · ได้ ${q.exp} Guild EXP`
            : `รางวัลเมื่อสำเร็จ ${q.exp} Guild EXP`,
        );
        make("small", "", box, "รีเซ็ตทุกวันเวลา 00:00 น. (ไทย)");
      }
      const unlock = make("section", "gd-quest", content);
      make("h3", "", unlock, "รางวัลเลเวลกิลด์");
      make(
        "p",
        "",
        unlock,
        g.level < GUILD_CAP
          ? `Lv. ${g.level + 1} · เพิ่มจำนวนสมาชิกเป็น ${guildCapacity(g.level + 1)} คน`
          : `ปลดล็อกครบ · ${guildCapacity(GUILD_CAP)} คน`,
      );
    } else if (this.tab === "ranking") {
      const list = make("div", "gd-list", content);
      list.dataset.gdScroll = this.tab;
      list.tabIndex = 0;
      list.setAttribute("role", "region");
      list.setAttribute("aria-label", this.title.textContent ?? "กิลด์");
      s.ranking.forEach((entry, i) => {
        const row = make("div", "gd-rank", list);
        make("strong", "", row, String(i + 1));
        badge(row, entry.emblem, entry.color);
        make("strong", "", row, entry.name);
        make("span", "", row, `Lv. ${entry.level} · ${entry.totalExp} EXP`);
      });
    } else {
      if (leader) {
        this.input(
          content,
          "ชื่อตำแหน่งรองหัวหน้า",
          this.officerDraft ?? g.officerName,
          15,
          "officer",
          (v) => (this.officerDraft = v),
        );
        this.input(
          content,
          "ชื่อตำแหน่งสมาชิก",
          this.memberDraft ?? g.memberName,
          15,
          "member",
          (v) => (this.memberDraft = v),
        );
        button(
          content,
          "บันทึกตำแหน่ง",
          () =>
            this.send({
              action: "roles",
              officerName: this.officerDraft ?? g.officerName,
              memberName: this.memberDraft ?? g.memberName,
            }),
          true,
        );
      }
      button(content, "ออกจากกิลด์", () => {
        this.confirmation = {
          text: leader
            ? "ออกจากกิลด์และส่งต่อหัวหน้าให้อัตโนมัติ?"
            : "ออกจากกิลด์?",
          action: { action: "leave" },
        };
        this.render();
      });
    }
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
  private resetMemberScroll(): void {
    this.scrollPositions.set("members", 0);
    const list = this.body.querySelector<HTMLElement>(
      '[data-gd-scroll="members"]',
    );
    if (list) list.scrollTop = 0;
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
    const who = make("div", "gd-who", row);
    make("strong", "", who, m.name + (m.playerId === self ? " (คุณ)" : ""));
    make("small", "", who, jobAndLevel(m.avatar, m.level));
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
    who.title = m.name;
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
